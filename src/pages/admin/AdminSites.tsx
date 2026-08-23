import { useEffect, useRef, useState } from "react";
import { Building2, Plus, MapPin, Locate, CheckCircle2 } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import { EmptyState } from "../../components/ui/EmptyState";
import { useApi } from "../../lib/api";

type Site = {
  _id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  radiusMeters: number;
};

// Default center: Manila / Southeast Asia coordinates or user's position
const DEFAULT_CENTER = { lat: 14.5995, lng: 120.9842 };

export function AdminSites() {
  const api = useApi();
  const [sites, setSites] = useState<Site[]>([]);
  const [form, setForm] = useState({
    name: "",
    address: "",
    lat: "14.5995",
    lng: "120.9842",
    radiusMeters: "100",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  async function load() {
    try {
      const data = await api<{ sites: Site[] }>("/sites");
      setSites(data.sites ?? []);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    void load();
  }, [api]);

  // Initialize Interactive Leaflet Map for Site Pinning
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const lat = parseFloat(form.lat) || DEFAULT_CENTER.lat;
    const lng = parseFloat(form.lng) || DEFAULT_CENTER.lng;
    const radius = parseFloat(form.radiusMeters) || 100;

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    // Custom draggable marker icon
    const pinIcon = L.divIcon({
      className: "custom-admin-pin",
      html: `<div style="background-color: #204b45; color: white; padding: 6px; border-radius: 50%; box-shadow: 0 3px 8px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 2px solid white;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
      </div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    });

    const marker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(map);
    const circle = L.circle([lat, lng], {
      radius,
      color: "#2c6058",
      fillColor: "#2c6058",
      fillOpacity: 0.2,
      weight: 2,
    }).addTo(map);

    marker.on("drag", (e: any) => {
      const pos = e.target.getLatLng();
      circle.setLatLng(pos);
      setForm((prev) => ({
        ...prev,
        lat: pos.lat.toFixed(6),
        lng: pos.lng.toFixed(6),
      }));
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat: clickLat, lng: clickLng } = e.latlng;
      marker.setLatLng([clickLat, clickLng]);
      circle.setLatLng([clickLat, clickLng]);
      setForm((prev) => ({
        ...prev,
        lat: clickLat.toFixed(6),
        lng: clickLng.toFixed(6),
      }));
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    // Try detecting admin's current location to center the map nicely
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const userLat = pos.coords.latitude;
          const userLng = pos.coords.longitude;
          map.setView([userLat, userLng], 15);
          marker.setLatLng([userLat, userLng]);
          circle.setLatLng([userLat, userLng]);
          setForm((prev) => ({
            ...prev,
            lat: userLat.toFixed(6),
            lng: userLng.toFixed(6),
          }));
        },
        () => {},
        { timeout: 5000 }
      );
    }

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  // Update circle radius live on map when radius input changes
  const handleRadiusChange = (newRadius: string) => {
    setForm((prev) => ({ ...prev, radiusMeters: newRadius }));
    const radNum = parseFloat(newRadius);
    if (!isNaN(radNum) && circleRef.current) {
      circleRef.current.setRadius(radNum);
    }
  };

  // Update pin when manual lat/lng typed
  const handleCoordChange = (newLat: string, newLng: string) => {
    setForm((prev) => ({ ...prev, lat: newLat, lng: newLng }));
    const latNum = parseFloat(newLat);
    const lngNum = parseFloat(newLng);
    if (!isNaN(latNum) && !isNaN(lngNum) && mapRef.current && markerRef.current && circleRef.current) {
      markerRef.current.setLatLng([latNum, lngNum]);
      circleRef.current.setLatLng([latNum, lngNum]);
      mapRef.current.panTo([latNum, lngNum]);
    }
  };

  const centerOnMyLocation = () => {
    if (navigator.geolocation && mapRef.current && markerRef.current && circleRef.current) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        mapRef.current!.setView([userLat, userLng], 16);
        markerRef.current!.setLatLng([userLat, userLng]);
        circleRef.current!.setLatLng([userLat, userLng]);
        setForm((prev) => ({
          ...prev,
          lat: userLat.toFixed(6),
          lng: userLng.toFixed(6),
        }));
      });
    }
  };

  const focusSiteOnMap = (site: Site) => {
    if (mapRef.current && markerRef.current && circleRef.current) {
      mapRef.current.setView([site.lat, site.lng], 16);
      markerRef.current.setLatLng([site.lat, site.lng]);
      circleRef.current.setLatLng([site.lat, site.lng]);
      circleRef.current.setRadius(site.radiusMeters);
      setForm({
        name: site.name,
        address: site.address,
        lat: site.lat.toFixed(6),
        lng: site.lng.toFixed(6),
        radiusMeters: site.radiusMeters.toString(),
      });
    }
  };

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await api("/sites", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          address: form.address,
          lat: parseFloat(form.lat),
          lng: parseFloat(form.lng),
          radiusMeters: parseFloat(form.radiusMeters),
        }),
      });
      setSuccess(`Practicum site "${form.name}" registered successfully!`);
      setForm({ name: "", address: "", lat: form.lat, lng: form.lng, radiusMeters: "100" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create site");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-medium text-ink-900">Practicum Sites</h2>
        <p className="text-sm text-ink-500 mt-0.5">
          Register host company sites and configure their geofence. Click anywhere on the map or drag the pin to set coordinates.
        </p>
      </div>

      <div className="border border-border rounded bg-surface overflow-hidden">
        {/* Interactive Map */}
        <div className="relative">
          <div ref={mapContainerRef} className="h-80 w-full bg-background z-0" />
          <button
            type="button"
            onClick={centerOnMyLocation}
            className="absolute top-3 right-3 z-[400] bg-surface text-ink-700 hover:text-ink-900 px-3 py-1.5 rounded shadow-md text-xs font-medium flex items-center gap-1.5 border border-border"
          >
            <Locate className="h-3.5 w-3.5" /> Use My Current Location
          </button>
          <div className="absolute bottom-3 left-3 z-[400] bg-surface/95 backdrop-blur px-3 py-1 rounded shadow text-xs text-ink-600 border border-border">
            💡 Click map or drag pin to position site
          </div>
        </div>

        {/* Site Form */}
        <form onSubmit={create} className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Company / Site Name">
              <Input
                placeholder="e.g. Acme Tech Corporation"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Address">
              <Input
                placeholder="e.g. 123 Innovation Drive, Building 4"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                required
              />
            </Field>
            <Field label="Latitude (from map pin)">
              <Input
                value={form.lat}
                onChange={(e) => handleCoordChange(e.target.value, form.lng)}
                required
              />
            </Field>
            <Field label="Longitude (from map pin)">
              <Input
                value={form.lng}
                onChange={(e) => handleCoordChange(form.lat, e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="border-t border-border pt-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-sm">
                <Field label={`Geofence Radius: ${form.radiusMeters} meters`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="30"
                      max="1000"
                      step="10"
                      value={form.radiusMeters}
                      onChange={(e) => handleRadiusChange(e.target.value)}
                      className="w-full accent-primary-500"
                    />
                    <span className="text-xs font-mono font-medium text-ink-700 shrink-0 w-14 text-right">
                      {form.radiusMeters} m
                    </span>
                  </div>
                </Field>
              </div>

              <Button type="submit" loading={busy} className="self-end">
                <Plus className="h-4 w-4" /> Save Practicum Site
              </Button>
            </div>
          </div>
        </form>
      </div>

      {success && (
        <p className="text-sm text-success-700 bg-success-50 border border-success-200 rounded p-3 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
        </p>
      )}

      {error && <p className="text-sm text-danger-700 bg-danger-50 border border-danger-200 rounded p-3">{error}</p>}

      {/* Existing Sites List */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ink-900">Registered Sites ({sites.length})</h3>
        {sites.length === 0 ? (
          <EmptyState icon={Building2} title="No sites registered yet" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sites.map((s) => (
              <div
                key={s._id}
                onClick={() => focusSiteOnMap(s)}
                className="border border-border rounded bg-surface p-4 hover:border-primary-400 cursor-pointer transition flex items-start justify-between group"
              >
                <div>
                  <p className="text-sm font-medium text-ink-900 group-hover:text-primary-700">{s.name}</p>
                  <p className="text-xs text-ink-500 mt-0.5">{s.address}</p>
                  <p className="text-xs text-ink-400 font-mono mt-2 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-primary-500" />
                    {s.lat.toFixed(5)}, {s.lng.toFixed(5)} · <span className="font-semibold text-ink-600">{s.radiusMeters}m</span> geofence
                  </p>
                </div>
                <span className="text-xs text-primary-600 font-medium opacity-0 group-hover:opacity-100 transition shrink-0 ml-2">
                  View on map ↗
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}