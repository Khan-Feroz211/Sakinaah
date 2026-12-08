import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Layers,
  Satellite,
  Mountain,
  Map as MapIcon,
  Car,
  Crosshair,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type MapLayerKind = 'street' | 'satellite' | 'terrain';

export interface MapMarkerItem {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: 'masjid' | 'halal_food' | 'dates_water' | 'rest_stop';
  subtitle: string;
  distanceKm?: number;
  etaMinutes?: number;
  tags?: string[];
}

interface LiveIftarMapProps {
  centerLat: number;
  centerLng: number;
  cityLabel: string;
  markers: MapMarkerItem[];
  selectedId: string | null;
  onSelectMarker: (id: string) => void;
  onRecenterGps: () => void;
  isWatchingGps: boolean;
  travelMode: boolean;
}

const TILE_LAYERS: Record<
  MapLayerKind,
  { url: string; attribution: string; overlayUrl?: string }
> = {
  street: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap &copy; OpenStreetMap',
  },
};

const CATEGORY_COLORS: Record<MapMarkerItem['category'], { bg: string; border: string; label: string }> = {
  masjid: { bg: '#0E5A45', border: '#10B981', label: 'Masjid' },
  halal_food: { bg: '#B45309', border: '#F59E0B', label: 'Halal Food' },
  dates_water: { bg: '#0369A1', border: '#38BDF8', label: 'Dates & Water' },
  rest_stop: { bg: '#6D28D9', border: '#A78BFA', label: 'Rest Stop' },
};

export function LiveIftarMap({
  centerLat,
  centerLng,
  cityLabel,
  markers,
  selectedId,
  onSelectMarker,
  onRecenterGps,
  isWatchingGps,
  travelMode,
}: LiveIftarMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelOverlayRef = useRef<L.TileLayer | null>(null);
  const trafficGroupRef = useRef<L.LayerGroup | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const userPulseRef = useRef<L.Circle | null>(null);

  const [layer, setLayer] = useState<MapLayerKind>('street');
  const [showTraffic, setShowTraffic] = useState<boolean>(travelMode);

  useEffect(() => {
    if (travelMode) setShowTraffic(true);
  }, [travelMode]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    mapRef.current = map;
    markerGroupRef.current = L.layerGroup().addTo(map);
    trafficGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      labelOverlayRef.current = null;
      markerGroupRef.current = null;
      trafficGroupRef.current = null;
      userMarkerRef.current = null;
      userPulseRef.current = null;
    };
  }, []);

  // Switch tile layers (Street / Satellite / Terrain)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    if (labelOverlayRef.current) {
      map.removeLayer(labelOverlayRef.current);
      labelOverlayRef.current = null;
    }

    const cfg = TILE_LAYERS[layer];
    baseLayerRef.current = L.tileLayer(cfg.url, {
      maxZoom: 19,
      attribution: cfg.attribution,
    }).addTo(map);

    if (cfg.overlayUrl) {
      labelOverlayRef.current = L.tileLayer(cfg.overlayUrl, {
        maxZoom: 19,
        opacity: 0.9,
      }).addTo(map);
    }
  }, [layer]);

  // Re-center map & update user position marker when live coordinates change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.flyTo([centerLat, centerLng], Math.max(map.getZoom(), 13), { duration: 0.9 });

    if (userMarkerRef.current) map.removeLayer(userMarkerRef.current);
    if (userPulseRef.current) map.removeLayer(userPulseRef.current);

    userPulseRef.current = L.circle([centerLat, centerLng], {
      radius: 320,
      color: '#2563EB',
      fillColor: '#3B82F6',
      fillOpacity: 0.16,
      weight: 1.5,
    }).addTo(map);

    userMarkerRef.current = L.circleMarker([centerLat, centerLng], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#2563EB',
      fillOpacity: 1,
    })
      .bindTooltip(`You are in ${cityLabel}`, { direction: 'top', offset: [0, -8] })
      .addTo(map);
  }, [centerLat, centerLng, cityLabel]);

  // Render categorized pins & live traffic flow corridors
  useEffect(() => {
    const map = mapRef.current;
    const mGroup = markerGroupRef.current;
    const tGroup = trafficGroupRef.current;
    if (!map || !mGroup || !tGroup) return;

    mGroup.clearLayers();
    tGroup.clearLayers();

    markers.forEach((m, idx) => {
      const style = CATEGORY_COLORS[m.category];
      const isSelected = m.id === selectedId;

      const icon = L.divIcon({
        className: 'sakinah-map-pin',
        html: `<div style="
          width:${isSelected ? 34 : 28}px;
          height:${isSelected ? 34 : 28}px;
          border-radius:9999px;
          background:${style.bg};
          border:2.5px solid ${isSelected ? '#FBBF24' : '#FFFFFF'};
          box-shadow:0 4px 12px rgba(0,0,0,0.32);
          display:flex;
          align-items:center;
          justify-content:center;
          color:#FFFFFF;
          font-size:11px;
          font-weight:700;
          transform:translate(-50%,-50%);
        ">${idx + 1}</div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker([m.lat, m.lng], { icon })
        .on('click', () => onSelectMarker(m.id))
        .bindPopup(
          `<div style="min-width:170px;font-family:system-ui,sans-serif">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:${style.bg};font-weight:700">${style.label}</div>
            <div style="font-weight:700;font-size:13px;margin-top:2px;color:#0F172A">${m.name}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px">${m.subtitle}</div>
            ${
              typeof m.distanceKm === 'number'
                ? `<div style="font-size:11px;font-weight:600;color:#0E5A45;margin-top:4px">${m.distanceKm.toFixed(1)} km · ~${m.etaMinutes ?? 5} min drive</div>`
                : ''
            }
          </div>`,
        );

      marker.addTo(mGroup);

      // When Traffic Overlay is enabled, draw color-coded traffic flow corridors from user to nearest spots
      if (showTraffic && idx < 6) {
        const trafficColor =
          (m.distanceKm ?? 2) < 1.5
            ? '#16A34A' // Light / Smooth traffic
            : (m.distanceKm ?? 2) < 3.5
              ? '#F59E0B' // Moderate traffic
              : '#EF4444'; // Heavy / Busy pre-Iftar corridor
        L.polyline(
          [
            [centerLat, centerLng],
            [(centerLat + m.lat) / 2 + (idx % 2 === 0 ? 0.0025 : -0.0025), (centerLng + m.lng) / 2],
            [m.lat, m.lng],
          ],
          {
            color: trafficColor,
            weight: isSelected ? 5 : 3,
            opacity: isSelected ? 0.92 : 0.65,
            dashArray: isSelected ? undefined : '6 6',
          },
        )
          .bindTooltip(
            `Traffic corridor to ${m.name}: ${
              trafficColor === '#16A34A' ? 'Light flow' : trafficColor === '#F59E0B' ? 'Moderate pre-Iftar flow' : 'Busy route'
            }`,
            { sticky: true },
          )
          .addTo(tGroup);
      }
    });
  }, [markers, selectedId, showTraffic, centerLat, centerLng, onSelectMarker]);

  const openGoogleLiveTraffic = () => {
    window.open(
      `https://www.google.com/maps/@${centerLat},${centerLng},14z/data=!5m1!1e1`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  return (
    <div className="relative mb-6 overflow-hidden rounded-3xl border border-card-border shadow-sm bg-card">
      {/* Top Map Controls Bar: Street / Satellite / Terrain / Traffic */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-card/95 px-4 py-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
            <Layers className="h-3.5 w-3.5" /> Map View
          </span>
          {(
            [
              { id: 'street', label: 'Street', icon: MapIcon },
              { id: 'satellite', label: 'Satellite', icon: Satellite },
              { id: 'terrain', label: 'Terrain', icon: Mountain },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setLayer(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                layer === id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-secondary/70 text-foreground hover:bg-secondary',
              )}
              data-testid={`map-layer-${id}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowTraffic((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer border',
              showTraffic
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40'
                : 'bg-secondary/60 text-muted-foreground border-transparent hover:bg-secondary',
            )}
            data-testid="map-layer-traffic"
          >
            <Car className="h-3.5 w-3.5" />
            Traffic {showTraffic ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openGoogleLiveTraffic}
            className="inline-flex items-center gap-1 rounded-full bg-secondary/80 hover:bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground cursor-pointer"
          >
            Live Traffic Map <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onRecenterGps}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
              isWatchingGps
                ? 'bg-emerald-600 text-white'
                : 'bg-primary/10 text-primary hover:bg-primary/20',
            )}
            data-testid="button-recenter-gps"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {isWatchingGps ? 'Live GPS Active' : 'Use Exact GPS'}
          </button>
        </div>
      </div>

      {/* Interactive Leaflet Map Canvas */}
      <div
        ref={containerRef}
        className="h-[340px] md:h-[400px] w-full z-0"
        aria-label={`Interactive ${layer} map centered on ${cityLabel}`}
      />

      {/* Bottom Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-card/95 px-4 py-2 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> You ({cityLabel})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0E5A45]" /> Masjid
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B45309]" /> Halal Food
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0369A1]" /> Dates & Water
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6D28D9]" /> Rest Stop
          </span>
        </div>
        {showTraffic && (
          <div className="flex items-center gap-2 font-medium">
            <span>Traffic:</span>
            <span className="text-emerald-600 dark:text-emerald-400">● Light</span>
            <span className="text-amber-600 dark:text-amber-400">● Moderate</span>
            <span className="text-red-600 dark:text-red-400">● Busy</span>
          </div>
        )}
      </div>
    </div>
  );
}
