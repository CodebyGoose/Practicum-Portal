const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance between two coordinates, in meters. */
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

export interface FenceCheck {
  distance: number;
  withinFence: boolean;
}

/**
 * Checks a coordinate against a site's geofence. The reported GPS accuracy
 * is folded into the radius so a student standing just on the edge with a
 * coarse fix isn't unfairly flagged.
 */
export function isWithinFence(
  lat: number,
  lng: number,
  site: { lat: number; lng: number; radiusMeters: number },
  accuracyMeters: number
): FenceCheck {
  const distance = haversineMeters(lat, lng, site.lat, site.lng);
  return { distance, withinFence: distance <= site.radiusMeters + accuracyMeters };
}