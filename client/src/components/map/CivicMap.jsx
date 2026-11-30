import L from 'leaflet';
import { LocateFixed, MapPin } from 'lucide-react';
import { useState } from 'react';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMapEvents,
} from 'react-leaflet';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  MAP_ATTRIBUTION,
  MAP_TILE_URL,
} from '../../utils/constants.js';

// Fix default marker icon paths cleanly under Vite
const createPinIcon = (color = '#0d9488') =>
  L.divIcon({
    className: 'civic-custom-pin',
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

const PIN_ICONS = {
  selected: createPinIcon('#0d9488'),
  complaint: createPinIcon('#0f2942'),
  facility: createPinIcon('#059669'),
  stop: createPinIcon('#6366f1'),
};

function ClickPicker({ onPick }) {
  useMapEvents({
    click(e) {
      const lng = Number(e.latlng.lng.toFixed(6));
      const lat = Number(e.latlng.lat.toFixed(6));
      onPick([lng, lat]);
    },
  });
  return null;
}

export function CivicMap({
  markers = [],
  selectedCoordinates = null, // [lng, lat]
  onSelectCoordinates = null,
  heightClass = 'h-72',
  center = null,
  zoom = DEFAULT_MAP_ZOOM,
}) {
  const [geoStatus, setGeoStatus] = useState('');
  const [geoError, setGeoError] = useState('');

  const mapCenter = selectedCoordinates
    ? [selectedCoordinates[1], selectedCoordinates[0]]
    : center || DEFAULT_MAP_CENTER;

  const requestCurrentLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Location services are unavailable in this browser. Please click the map to place a pin.');
      return;
    }
    setGeoStatus('Requesting location permission…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [
          Number(pos.coords.longitude.toFixed(6)),
          Number(pos.coords.latitude.toFixed(6)),
        ];
        onSelectCoordinates?.(coords);
        setGeoStatus(`Pinned GPS coordinates (${coords[1]}, ${coords[0]})`);
      },
      (err) => {
        setGeoStatus('');
        setGeoError(
          err.code === 1
            ? 'Location permission was declined. You can click directly on the map or type your landmark.'
            : 'Unable to detect GPS coordinates right now. Please click on the map.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2">
      {onSelectCoordinates && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-slate-700 sm:text-sm">
            <MapPin className="h-4 w-4 text-civic-teal shrink-0" aria-hidden="true" />
            <span>
              {selectedCoordinates
                ? `Selected pin: ${selectedCoordinates[1]}, ${selectedCoordinates[0]}`
                : 'Click anywhere on the map to pin the location, or allow GPS below.'}
            </span>
          </div>
          <button
            type="button"
            onClick={requestCurrentLocation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-civic-teal bg-white px-3 py-1.5 text-xs font-semibold text-civic-teal hover:bg-teal-50"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Use My GPS Location</span>
          </button>
        </div>
      )}

      {geoStatus && <p className="text-xs font-medium text-emerald-700">{geoStatus}</p>}
      {geoError && <p className="text-xs font-medium text-rose-700">{geoError}</p>}

      <div className={`overflow-hidden rounded-2xl border border-slate-300 ${heightClass}`}>
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} />
          {onSelectCoordinates && <ClickPicker onPick={onSelectCoordinates} />}

          {selectedCoordinates && (
            <Marker
              position={[selectedCoordinates[1], selectedCoordinates[0]]}
              icon={PIN_ICONS.selected}
            >
              <Popup>Selected Issue Location</Popup>
            </Marker>
          )}

          {markers.map((m, idx) => {
            if (!m.coordinates || m.coordinates.length !== 2) return null;
            return (
              <Marker
                key={m.id || idx}
                position={[m.coordinates[1], m.coordinates[0]]}
                icon={PIN_ICONS[m.kind || 'complaint'] || PIN_ICONS.complaint}
              >
                <Popup>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-navy-900">{m.title}</p>
                    {m.subtitle && <p className="text-slate-600">{m.subtitle}</p>}
                    {m.badge && (
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-semibold">
                        {m.badge}
                      </span>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
