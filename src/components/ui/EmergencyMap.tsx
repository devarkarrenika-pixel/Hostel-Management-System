import { useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPinOff } from 'lucide-react';
import type { EmergencyAlert } from '../../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

function CameraFocus({
  targetId,
  lat,
  lng,
  zoom = 17,
}: {
  targetId: string;
  lat: number;
  lng: number;
  zoom?: number;
}) {
  const map = useMap();
  const [lastFocused, setLastFocused] = useState<string | null>(null);
  useEffect(() => {
    if (!map || lastFocused === targetId) return;
    map.panTo({ lat, lng });
    map.setZoom(zoom);
    setLastFocused(targetId);
  }, [map, targetId, lat, lng, zoom, lastFocused]);
  return null;
}

function SosPinMarker({
  alert,
  selected,
  onSelect,
}: {
  alert: EmergencyAlert;
  selected: boolean;
  onSelect: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const loc = alert.liveLocation;
  if (!loc) return null;

  const isActive = alert.status !== 'Resolved';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: loc.lat, lng: loc.lng }}
        onClick={onSelect}
        title={`${alert.studentName} (${alert.status})`}
      >
        <Pin
          background={isActive ? '#B91C1C' : '#15803D'}
          borderColor={isActive ? '#7F1D1D' : '#14532D'}
          glyphColor="#FFFFFF"
          scale={selected ? 1.25 : 1.05}
        />
      </AdvancedMarker>
      {selected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => onSelect()}>
          <div className="p-1 text-[#1C2421] space-y-1.5">
            <p className="text-xs font-semibold text-[#1C2421]">
              {alert.studentName} <span className="font-mono text-[#5C6763]">({alert.id})</span>
            </p>
            <p className="text-[11px] text-[#5C6763]">
              Room {alert.room} · {alert.block} · {alert.status}
            </p>
            <p className="text-[11px] font-mono text-[#1C2421] tabular-nums">
              {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}
              {typeof loc.accuracy === 'number' ? ` (±${Math.round(loc.accuracy)}m)` : ''}
            </p>
            <p className="text-[11px] text-[#5C6763]">
              {loc.isSharing ? 'Live tracking active' : 'Last known position'} · {loc.updatedAt}
            </p>
            <a
              href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A382B] hover:text-[#9A3412] hover:underline pt-0.5"
            >
              Open in Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

/** Interactive single-position preview map for student SOS confirmation modal */
export function SingleLocationMap({
  lat,
  lng,
  accuracy,
  heightClass = 'h-48',
}: {
  lat: number;
  lng: number;
  accuracy?: number;
  heightClass?: string;
}) {
  if (!MAPS_API_KEY) {
    return (
      <div className={`${heightClass} w-full rounded-[2px] border border-[#E6E2D8] bg-[#FAF8F5] flex flex-col items-center justify-center px-4 text-center`}>
        <p className="text-xs font-mono text-[#1C2421] tabular-nums">
          {lat.toFixed(6)}, {lng.toFixed(6)}
          {typeof accuracy === 'number' ? ` (±${Math.round(accuracy)}m)` : ''}
        </p>
        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1A382B] hover:text-[#9A3412] hover:underline"
        >
          Preview on Google Maps
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    );
  }

  return (
    <div className={`${heightClass} w-full rounded-[2px] overflow-hidden border border-[#E6E2D8]`}>
      <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat, lng }}
          defaultZoom={17}
          gestureHandling="cooperative"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <CameraFocus targetId={`${lat.toFixed(4)},${lng.toFixed(4)}`} lat={lat} lng={lng} zoom={17} />
          <AdvancedMarker position={{ lat, lng }} title="Your Live Emergency Location">
            <Pin background="#B91C1C" borderColor="#7F1D1D" glyphColor="#FFFFFF" scale={1.15} />
          </AdvancedMarker>
        </GoogleMap>
      </APIProvider>
    </div>
  );
}

/** Multi-alert live Google Map panel for Warden & Security Emergency Hubs */
export function EmergencyOverviewMap({
  alerts,
  focusedAlertId,
  onSelectAlert,
  heightClass = 'h-[320px]',
}: {
  alerts: EmergencyAlert[];
  focusedAlertId?: string | null;
  onSelectAlert?: (id: string | null) => void;
  heightClass?: string;
}) {
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const selectedId = focusedAlertId !== undefined ? focusedAlertId : internalSelected;
  const setSelectedId = (id: string | null) => {
    setInternalSelected(id);
    onSelectAlert?.(id);
  };

  const geoAlerts = alerts.filter((a) => a.liveLocation);

  if (geoAlerts.length === 0) {
    return (
      <div className="bg-white border border-dashed border-[#D5CEBF] rounded-[3px] px-6 py-10 text-center">
        <MapPinOff className="h-7 w-7 text-[#5C6763] mx-auto" />
        <h4 className="mt-2.5 font-display text-xl font-bold text-[#1A382B]">No Live GPS Coordinates Yet</h4>
        <p className="mt-1 text-xs text-[#5C6763] max-w-md mx-auto">
          When a student triggers an Emergency SOS with live location enabled, their real-time GPS pin will appear on this map for rapid campus response.
        </p>
      </div>
    );
  }

  const focusAlert =
    geoAlerts.find((a) => a.id === selectedId) ||
    geoAlerts.find((a) => a.status !== 'Resolved') ||
    geoAlerts[0];
  const center = { lat: focusAlert.liveLocation!.lat, lng: focusAlert.liveLocation!.lng };

  if (!MAPS_API_KEY) {
    return (
      <div className="bg-white border border-[#E6E2D8] rounded-[3px] p-6 space-y-3">
        <p className="font-display text-xl font-bold text-[#1A382B]">Live GPS Coordinates Available</p>
        <p className="text-xs text-[#5C6763]">
          Google Maps key is not configured in this environment. Use the direct links below to open each live pin.
        </p>
        <div className="divide-y divide-[#E6E2D8]">
          {geoAlerts.map((a) => (
            <div key={a.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <span className="font-medium text-[#1C2421]">
                {a.studentName}{' '}
                <span className="font-mono text-[#5C6763] tabular-nums">
                  {a.liveLocation!.lat.toFixed(5)}, {a.liveLocation!.lng.toFixed(5)}
                </span>
              </span>
              <a
                href={`https://www.google.com/maps?q=${a.liveLocation!.lat},${a.liveLocation!.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1A382B] hover:text-[#9A3412] hover:underline"
              >
                Open Map
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E6E2D8] rounded-[3px] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#E6E2D8] bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold text-[#1A382B]">Live Emergency SOS Map</h3>
          <p className="text-xs text-[#5C6763]">
            Showing {geoAlerts.length} alert{geoAlerts.length === 1 ? '' : 's'} with GPS coordinates (red: active, green: resolved).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {geoAlerts.slice(0, 3).map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedId(a.id)}
              className={`px-2.5 py-1 text-xs font-mono rounded-[2px] border transition-colors whitespace-nowrap ${
                selectedId === a.id
                  ? 'border-[#1A382B] bg-[#1A382B]/10 text-[#1A382B] font-bold'
                  : 'border-[#DED8CA] bg-white text-[#5C6763] hover:bg-[#F1EDE4] hover:text-[#1C2421]'
              }`}
            >
              {a.id}
            </button>
          ))}
        </div>
      </div>
      <div className={`${heightClass} w-full`}>
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={center}
            defaultZoom={16}
            gestureHandling="greedy"
            streetViewControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <CameraFocus targetId={focusAlert.id} lat={center.lat} lng={center.lng} zoom={17} />
            {geoAlerts.map((alert) => (
              <SosPinMarker
                key={alert.id}
                alert={alert}
                selected={selectedId === alert.id}
                onSelect={() => setSelectedId(selectedId === alert.id ? null : alert.id)}
              />
            ))}
          </GoogleMap>
        </APIProvider>
      </div>
    </div>
  );
}
