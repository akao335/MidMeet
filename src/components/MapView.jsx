// Results map: A/B start pins, numbered place pins, synced with the list.
// OpenStreetMap tiles need no key; the attribution is required by their policy.
import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatMiles, formatMinutes } from '../places.js';

const isPoint = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const startIcon = (person) =>
  L.divIcon({
    className: 'map-icon',
    html: `<span class="person-mark map-start person-${person.toLowerCase()}">${person}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
const START_ICONS = { A: startIcon('A'), B: startIcon('B') };

// Cached so a re-render doesn't rebuild every pin (which also drops focus).
const placeIcons = new Map();
function placeIcon(rank, selected) {
  const key = `${rank}-${selected}`;
  if (!placeIcons.has(key)) {
    placeIcons.set(key, L.divIcon({
      className: 'map-icon',
      html: `<span class="map-pin-icon${selected ? ' selected' : ''}">${escapeHtml(rank)}</span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    }));
  }
  return placeIcons.get(key);
}

// Zoom to fit both people and every place when the results first load.
function FitAll({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 15 });
  }, [map, points]);
  return null;
}

// Keep the selected place in view when it is picked from the list.
function FollowSelected({ place }) {
  const map = useMap();
  useEffect(() => {
    if (place && !map.getBounds().pad(-0.1).contains([place.lat, place.lng])) {
      map.panTo([place.lat, place.lng]);
    }
  }, [map, place]);
  return null;
}

export default function MapView({ starts = {}, places = [], selectedId, onSelect }) {
  const shown = useMemo(() => places.filter(isPoint), [places]);
  const startPins = useMemo(
    () => [['A', starts.a], ['B', starts.b]].filter(([, p]) => isPoint(p)),
    [starts],
  );
  const allPoints = useMemo(() => [...startPins.map(([, p]) => p), ...shown], [startPins, shown]);
  const selected = shown.find((p) => p.id === selectedId);
  const center = allPoints[0] ?? { lat: 32.8, lng: -96.8 };

  return (
    <MapContainer className="map" center={[center.lat, center.lng]} zoom={11} scrollWheelZoom>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <FitAll points={allPoints} />
      <FollowSelected place={selected} />

      {startPins.map(([person, p]) => (
        <Marker key={person} position={[p.lat, p.lng]} icon={START_ICONS[person]} title={`Person ${person}`} zIndexOffset={500} />
      ))}

      {places.map((p, i) =>
        isPoint(p) ? (
          <Marker
            key={p.id}
            position={[p.lat, p.lng]}
            icon={placeIcon(i + 1, p.id === selectedId)}
            title={`${i + 1}. ${p.name}`}
            zIndexOffset={p.id === selectedId ? 1000 : 0}
            eventHandlers={{ click: () => onSelect?.(p.id) }}
          >
            <Popup>
              <div className="map-popup">
                <b>{p.name}</b>
                <span>A: {formatMinutes(p, 'a')} · {formatMiles(p, 'a')}</span>
                <span>B: {formatMinutes(p, 'b')} · {formatMiles(p, 'b')}</span>
              </div>
            </Popup>
          </Marker>
        ) : null,
      )}
    </MapContainer>
  );
}
