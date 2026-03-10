import React, { useEffect, useRef, useState } from 'react';

/**
 * عرض مواقع الصالات على Google Maps.
 * يتطلب VITE_GOOGLE_MAPS_API_KEY في .env
 * locations: [{ id, name, address, lat, lng }]
 */
export default function GymMap({ locations = [], height = 320, className = '', userLocation = null }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey) {
      setError('Google Maps API key not configured (VITE_GOOGLE_MAPS_API_KEY)');
      return;
    }
    if (window.google?.maps) {
      setLoaded(true);
      return;
    }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setLoaded(true);
    script.onerror = () => setError('Failed to load Google Maps');
    document.head.appendChild(script);
    return () => {
      const el = document.querySelector(`script[src*="maps.googleapis.com"]`);
      if (el) el.remove();
    };
  }, [apiKey]);

  useEffect(() => {
    if (!loaded || !window.google?.maps || !mapRef.current) return;

    const validLocations = locations.filter((l) => l.lat != null && l.lng != null);
    const defaultCenter = validLocations.length
      ? { lat: validLocations[0].lat, lng: validLocations[0].lng }
      : { lat: 30.0444, lng: 31.2357 };

    const map = new window.google.maps.Map(mapRef.current, {
      center: defaultCenter,
      zoom: validLocations.length > 1 ? 11 : 14,
      mapTypeControl: true,
      streetViewControl: false,
      fullscreenControl: true,
      styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }]
    });

    const bounds = new window.google.maps.LatLngBounds();

    if (userLocation?.lat != null && userLocation?.lng != null) {
      const userMarker = new window.google.maps.Marker({
        position: { lat: Number(userLocation.lat), lng: Number(userLocation.lng) },
        map,
        title: 'Your location',
        icon: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'
      });
      bounds.extend(userMarker.getPosition());
    }

    validLocations.forEach((loc) => {
      const marker = new window.google.maps.Marker({
        position: { lat: Number(loc.lat), lng: Number(loc.lng) },
        map,
        title: loc.name || loc.address
      });
      if (loc.name || loc.address) {
        const infoWindow = new window.google.maps.InfoWindow({
          content: `<div class="p-2"><strong>${loc.name || 'Branch'}</strong>${loc.address ? `<br/><small>${loc.address}</small>` : ''}</div>`
        });
        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });
      }
      bounds.extend(marker.getPosition());
    });

    if (bounds.getNorthEast().lat() !== bounds.getSouthWest().lat() || bounds.getNorthEast().lng() !== bounds.getSouthWest().lng()) {
      map.fitBounds(bounds, { top: 40, right: 40, bottom: 40, left: 40 });
    } else if (validLocations.length > 1) {
      map.fitBounds(bounds);
    }
    mapInstanceRef.current = map;
  }, [loaded, locations, userLocation]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border border-gray-700 bg-black/40 text-gray-400 ${className}`}
        style={{ height }}
      >
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div ref={mapRef} style={{ height }} className="w-full rounded-2xl border border-gray-800 overflow-hidden" />
      {!loaded && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-2xl border border-gray-800 text-gray-500"
          style={{ height }}
        >
          Loading map…
        </div>
      )}
    </div>
  );
}
