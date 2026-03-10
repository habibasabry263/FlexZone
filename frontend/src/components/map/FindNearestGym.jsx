import React, { useState, useMemo } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import GymMapLeaflet from './GymMapLeaflet.jsx';
import { GYM_BRANCHES, distanceKm } from '../../data/gymBranches.js';

const RADIUS_OPTIONS = [
  { value: null, label: 'All branches' },
  { value: 5, label: 'Within 5 km' },
  { value: 10, label: 'Within 10 km' },
  { value: 25, label: 'Within 25 km' }
];

/**
 * قسم "أقرب جيم" — بمجرد تحديد الموقع يُرتب الفروع بالأقرب ويُمكن الفلترة بالمسافة.
 */
export default function FindNearestGym() {
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [radiusKm, setRadiusKm] = useState(null);

  const handleUseMyLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocationError('Could not get your location. Check permissions or try again.')
    );
  };

  const branchesWithDistance = useMemo(() => {
    return GYM_BRANCHES.map((gym) => {
      const km = userLocation ? distanceKm(userLocation, gym) : null;
      return { ...gym, distanceKm: km };
    }).sort((a, b) => {
      if (a.distanceKm == null && b.distanceKm == null) return 0;
      if (a.distanceKm == null) return 1;
      if (b.distanceKm == null) return -1;
      return a.distanceKm - b.distanceKm;
    });
  }, [userLocation]);

  const filteredBranches = useMemo(() => {
    if (radiusKm == null) return branchesWithDistance;
    return branchesWithDistance.filter((g) => g.distanceKm != null && g.distanceKm <= radiusKm);
  }, [branchesWithDistance, radiusKm]);

  const listToShow = userLocation ? filteredBranches : GYM_BRANCHES;

  return (
    <section id="find-gym" className="py-16 px-4 bg-fz-surface/50 border-t border-fz-border">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl font-black text-center mb-2">
          Find Your <span className="text-fz-primary">Nearest Gym</span>
        </h2>
        <p className="text-fz-muted text-center mb-8 max-w-xl mx-auto">
          Set your location to see branches sorted by distance and filter by radius.
        </p>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-2 bg-fz-primary hover:bg-fz-primary/90 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition"
            >
              <Navigation size={18} />
              Use my location
            </button>
            {userLocation && (
              <select
                value={radiusKm ?? ''}
                onChange={(e) => setRadiusKm(e.target.value === '' ? null : Number(e.target.value))}
                className="bg-fz-bg border border-fz-border rounded-xl px-4 py-2.5 text-white text-sm font-medium focus:border-fz-primary outline-none"
              >
                {RADIUS_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value ?? ''}>{opt.label}</option>
                ))}
              </select>
            )}
            {locationError && <span className="text-amber-500 text-sm">{locationError}</span>}
          </div>
          <GymMapLeaflet
            locations={filteredBranches}
            userLocation={userLocation}
            height={360}
            className="w-full"
          />
        </div>

        {userLocation && (
          <p className="text-fz-muted text-sm mt-3 text-center">
            Sorted by distance. Blue marker = you. Filter by radius above.
          </p>
        )}

        <h3 className="font-bold text-white mt-10 mb-4">
          {userLocation ? 'Nearest to you' : 'Our branches'}
        </h3>
        <ul className="space-y-4">
          {listToShow.length === 0 ? (
            <li className="p-6 rounded-xl bg-fz-bg/50 border border-fz-border text-fz-muted text-center">
              No branches within this radius. Try a larger range or view all.
            </li>
          ) : (
            listToShow.map((gym) => (
              <li
                key={gym.id}
                className="flex items-center gap-4 p-4 rounded-xl bg-fz-bg/50 border border-fz-border hover:border-fz-primary/50 transition"
              >
                <div className="p-2 rounded-lg bg-fz-primary/20 shrink-0">
                  <MapPin className="w-5 h-5 text-fz-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white">{gym.name}</p>
                  <p className="text-sm text-fz-muted">{gym.address}</p>
                </div>
                {gym.distanceKm != null && (
                  <span className="shrink-0 bg-fz-primary/20 text-fz-primary px-3 py-1.5 rounded-lg text-sm font-bold">
                    {gym.distanceKm < 1 ? `${(gym.distanceKm * 1000).toFixed(0)} m` : `${gym.distanceKm.toFixed(1)} km`}
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  );
}
