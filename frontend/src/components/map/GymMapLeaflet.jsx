import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * خريطة مجانية 100% — Leaflet + OpenStreetMap.
 * لا تحتاج أي مفتاح API.
 * locations: [{ id, name, address, lat, lng }]
 * userLocation: { lat, lng } اختياري
 */
function FitBounds({ locations, userLocation }) {
  const map = useMap();
  const positions = useMemo(() => {
    const points = (locations || []).filter((l) => l.lat != null && l.lng != null).map((l) => [l.lat, l.lng]);
    if (userLocation?.lat != null && userLocation?.lng != null) {
      points.push([userLocation.lat, userLocation.lng]);
    }
    return points;
  }, [locations, userLocation]);

  React.useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], 14);
      return;
    }
    const bounds = L.latLngBounds(positions);
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [map, positions]);

  return null;
}

const gymIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export default function GymMapLeaflet({ locations = [], userLocation = null, height = 320, className = '' }) {
  const validLocations = useMemo(
    () => (locations || []).filter((l) => l.lat != null && l.lng != null),
    [locations]
  );
  const center = useMemo(() => {
    if (validLocations.length) return [validLocations[0].lat, validLocations[0].lng];
    if (userLocation?.lat != null && userLocation?.lng != null) return [userLocation.lat, userLocation.lng];
    return [30.0444, 31.2357];
  }, [validLocations, userLocation]);

  return (
    <div className={`rounded-2xl border border-fz-border overflow-hidden ${className}`} style={{ height }}>
      <MapContainer
        center={center}
        zoom={validLocations.length > 1 || userLocation ? 10 : 14}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds locations={validLocations} userLocation={userLocation} />
        {validLocations.map((loc) => (
          <Marker key={loc.id || loc.lat + loc.lng} position={[loc.lat, loc.lng]} icon={gymIcon}>
            <Popup>
              <strong>{loc.name || 'FlexZone'}</strong>
              {loc.address && <br />}
              {loc.address && <small>{loc.address}</small>}
            </Popup>
          </Marker>
        ))}
        {userLocation?.lat != null && userLocation?.lng != null && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup>Your location</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
