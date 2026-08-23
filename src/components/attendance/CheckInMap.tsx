import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin, CircleCheck, CircleAlert, LogIn, LogOut, Navigation } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "../ui/Button";
import { useApi } from "../../lib/api";

type Site = { name: string; lat: number; lng: number; radiusMeters: number };
type OpenSession = { checkIn: { at: string } } | null;

/**
 * Renders the student's live position and the practicum site's geofence
 * using OpenStreetMap and Leaflet (100% free, no paid Maps API required).
 * Live device position is retrieved via the browser's built-in HTML5 Geolocation API.
 */
export function CheckInMap({
  site,
  openSession,
  onChanged,
}: {
  site: Site;
  openSession: OpenSession;
  onChanged?: () => void;
}) {
  const api = useApi();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const siteMarkerRef = useRef<L.Marker | null>(null);
  const siteCircleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const userAccuracyCircleRef = useRef<L.Circle | null>(null);

  const [position, setPosition] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ withinFence: boolean; distance: number } | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [site.lat, site.lng],
        zoom: 16,
        zoomControl: true,
      });

      // Free OpenStreetMap tile layer
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
    }

    const map = mapRef.current;

    // Site Pin / Icon
    const siteIcon = L.divIcon({
      className: "custom-site-pin",
      html: `<div style="background-color: #204b45; color: white; padding: 6px; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
      </div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    if (siteMarkerRef.current) {
      siteMarkerRef.current.setLatLng([site.lat, site.lng]);
    } else {
      siteMarkerRef.current = L.marker([site.lat, site.lng], { icon: siteIcon })
        .addTo(map)
        .bindPopup(`<b>${site.name}</b><br>Geofence: ${site.radiusMeters}m`);
    }

    // Geofence Circle
    if (siteCircleRef.current) {
      siteCircleRef.current.setLatLng([site.lat, site.lng]);
      siteCircleRef.current.setRadius(site.radiusMeters);
    } else {
      siteCircleRef.current = L.circle([site.lat, site.lng], {
        radius: site.radiusMeters,
        color: "#2c6058",
        fillColor: "#2c6058",
        fillOpacity: 0.15,
        weight: 2,
      }).addTo(map);
    }

    map.setView([site.lat, site.lng], 16);

    return () => {
      // Cleanup on unmount
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        siteMarkerRef.current = null;
        siteCircleRef.current = null;
        userMarkerRef.current = null;
        userAccuracyCircleRef.current = null;
      }
    };
  }, [site]);

  // HTML5 Built-in Geolocation API (Free & Native to all devices/browsers)
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setError(null);
      },
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError("Location permission denied. Please allow location access in your browser to check in.");
            break;
          case err.POSITION_UNAVAILABLE:
            setError("Location information is unavailable. Check your device GPS / network.");
            break;
          case err.TIMEOUT:
            setError("Location request timed out. Retrying...");
            break;
          default:
            setError(err.message);
        }
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Update live user marker on the map
  useEffect(() => {
    if (!position || !mapRef.current) return;
    const map = mapRef.current;

    // User live location blue dot
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([position.lat, position.lng]);
    } else {
      userMarkerRef.current = L.circleMarker([position.lat, position.lng], {
        radius: 8,
        color: "#ffffff",
        fillColor: "#2563eb",
        fillOpacity: 1,
        weight: 3,
      }).addTo(map);
    }

    // User accuracy circle
    if (userAccuracyCircleRef.current) {
      userAccuracyCircleRef.current.setLatLng([position.lat, position.lng]);
      userAccuracyCircleRef.current.setRadius(position.accuracy);
    } else {
      userAccuracyCircleRef.current = L.circle([position.lat, position.lng], {
        radius: position.accuracy,
        color: "#3b82f6",
        fillColor: "#3b82f6",
        fillOpacity: 0.1,
        weight: 1,
      }).addTo(map);
    }
  }, [position]);

  const recenterOnUser = () => {
    if (position && mapRef.current) {
      mapRef.current.panTo([position.lat, position.lng]);
    }
  };

  const submit = useCallback(
    async (kind: "check-in" | "check-out") => {
      if (!position) return;
      setBusy(true);
      setError(null);
      try {
        const data = await api<{ attendance: any; withinFence?: boolean; distance?: number }>(
          `/attendance/${kind}`,
          {
            method: "POST",
            body: JSON.stringify({
              lat: position.lat,
              lng: position.lng,
              accuracyMeters: position.accuracy,
            }),
          }
        );
        setResult({
          withinFence: data.withinFence ?? data.attendance?.checkOut?.withinFence,
          distance: data.distance ?? data.attendance?.checkOut?.distanceFromSiteMeters,
        });
        onChanged?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setBusy(false);
      }
    },
    [position, api, onChanged]
  );

  return (
    <div className="border border-border rounded bg-surface overflow-hidden">
      <div className="relative">
        <div ref={mapContainerRef} className="h-72 w-full bg-background z-0" />
        {position && (
          <button
            type="button"
            onClick={recenterOnUser}
            className="absolute bottom-3 right-3 z-[400] bg-surface text-ink-700 hover:text-ink-900 px-3 py-1.5 rounded shadow text-xs font-medium flex items-center gap-1.5 border border-border"
          >
            <Navigation className="h-3.5 w-3.5" /> Re-center
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm text-ink-700">
          <MapPin className="h-4 w-4 text-ink-500" />
          <span>{site.name}</span>
        </div>

        {error && (
          <p className="flex items-center gap-2 text-sm text-danger-700">
            <CircleAlert className="h-4 w-4" /> {error}
          </p>
        )}

        {position ? (
          <p className="text-xs text-ink-500">
            Location accuracy: ±{Math.round(position.accuracy)} m (via device GPS/network)
          </p>
        ) : (
          !error && (
            <p className="text-xs text-ink-500 animate-pulse">
              Waiting for device GPS signal...
            </p>
          )
        )}

        {result && (
          <p
            className={`flex items-center gap-2 text-sm ${result.withinFence ? "text-success-700" : "text-warning-700"}`}
          >
            <CircleCheck className="h-4 w-4" />
            {result.withinFence
              ? `Confirmed at the site (${result.distance} m from center).`
              : `Recorded ${result.distance} m from the site — outside the required radius.`}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          {!openSession ? (
            <Button onClick={() => submit("check-in")} loading={busy} disabled={!position}>
              <LogIn className="h-4 w-4" /> Check in
            </Button>
          ) : (
            <Button onClick={() => submit("check-out")} loading={busy} disabled={!position} variant="secondary">
              <LogOut className="h-4 w-4" /> Check out
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}