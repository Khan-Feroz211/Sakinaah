// Masjids module: PostGIS geospatial search, Musafir geofence detection, verified Jamaat schedules
export interface VerifiedMasjid {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  verifiedByOrgId?: string;
}
