import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Image, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import GymMapLeaflet from '../components/map/GymMapLeaflet';
import { gymProfilesApi } from '../api/api';

const GymDashboard = () => {
  const { user } = useApp();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    logoUrl: '',
    galleryUrls: [],
    address: '',
    latitude: '',
    longitude: '',
    contactNumber: '',
    openingHours: ''
  });

  useEffect(() => {
    if (user?.role !== 'gym_owner') {
      setLoading(false);
      return;
    }
    gymProfilesApi
      .getMyProfile()
      .then((data) => {
        setProfile(data);
        setForm({
          name: data.name || '',
          description: data.description || '',
          logoUrl: data.logoUrl || '',
          galleryUrls: Array.isArray(data.galleryUrls) ? data.galleryUrls : [],
          address: data.address || '',
          latitude: data.latitude != null ? String(data.latitude) : '',
          longitude: data.longitude != null ? String(data.longitude) : '',
          contactNumber: data.contactNumber || '',
          openingHours: data.openingHours || ''
        });
      })
      .catch(() => setMessage('Failed to load gym profile'))
      .finally(() => setLoading(false));
  }, [user?.role]);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    gymProfilesApi
      .updateMyProfile({
        name: form.name.trim() || 'My Gym',
        description: form.description.trim(),
        logoUrl: form.logoUrl.trim() || undefined,
        galleryUrls: form.galleryUrls.filter(Boolean),
        address: form.address.trim(),
        latitude: form.latitude !== '' ? Number(form.latitude) : undefined,
        longitude: form.longitude !== '' ? Number(form.longitude) : undefined,
        contactNumber: form.contactNumber.trim(),
        openingHours: form.openingHours.trim()
      })
      .then((data) => {
        setProfile(data);
        setMessage('Profile saved.');
        setTimeout(() => setMessage(null), 3000);
      })
      .catch((err) => setMessage(err.message || 'Save failed'))
      .finally(() => setSaving(false));
  };

  const addGalleryUrl = () => {
    setForm((f) => ({ ...f, galleryUrls: [...f.galleryUrls, ''] }));
  };
  const updateGalleryUrl = (index, value) => {
    setForm((f) => {
      const next = [...f.galleryUrls];
      next[index] = value;
      return { ...f, galleryUrls: next };
    });
  };
  const removeGalleryUrl = (index) => {
    setForm((f) => ({ ...f, galleryUrls: f.galleryUrls.filter((_, i) => i !== index) }));
  };

  if (user?.role !== 'gym_owner') {
    return (
      <div className="min-h-screen bg-flex-dark text-white flex flex-col items-center justify-center px-4">
        <p className="text-gray-500">Gym owner access only.</p>
        <Link to="/" className="text-flex-blue font-bold hover:underline mt-4">← Back to Home</Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-flex-dark text-white flex items-center justify-center">
        <p className="text-gray-500">Loading…</p>
      </div>
    );
  }

  const mapLocations = form.latitude && form.longitude
    ? [{ id: 'my-gym', name: form.name || 'My Gym', address: form.address, lat: Number(form.latitude), lng: Number(form.longitude) }]
    : [];

  return (
    <div className="p-6 md:p-8 bg-flex-dark min-h-screen text-white">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-10">
          <Link to="/" className="text-4xl font-black italic hover:opacity-90">
            GYM MANAGEMENT
          </Link>
        </div>

        {message && (
          <div className="mb-6 p-4 rounded-2xl bg-flex-blue/20 border border-flex-blue text-flex-blue">
            {message}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-8">
          <div className="bg-flex-card p-6 rounded-[2.5rem] border border-gray-800">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Image className="w-5 h-5 text-flex-blue" />
              Logo & gallery
            </h2>
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-1">Logo URL</label>
              <input
                type="url"
                value={form.logoUrl}
                onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                placeholder="https://..."
                className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
              />
              {form.logoUrl && (
                <img src={form.logoUrl} alt="Logo" className="mt-2 h-16 object-contain" onError={(e) => { e.target.style.display = 'none'; }} />
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-gray-400">Gallery image URLs</label>
                <button type="button" onClick={addGalleryUrl} className="text-flex-blue font-bold text-sm hover:underline">
                  + Add image
                </button>
              </div>
              {form.galleryUrls.map((url, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => updateGalleryUrl(i, e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-black border border-gray-700 rounded-xl py-2 px-4 text-sm"
                  />
                  <button type="button" onClick={() => removeGalleryUrl(i)} className="text-red-400 hover:bg-red-500/20 px-2 rounded">Remove</button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-flex-card p-6 rounded-[2.5rem] border border-gray-800">
            <h2 className="text-xl font-bold mb-4">Facility details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-400 mb-1">Gym name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-400 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={3}
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Contact number</label>
                <input
                  type="text"
                  value={form.contactNumber}
                  onChange={(e) => setForm((f) => ({ ...f, contactNumber: e.target.value }))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Opening hours</label>
                <input
                  type="text"
                  value={form.openingHours}
                  onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
                  placeholder="e.g. 6AM - 11PM"
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              </div>
            </div>
          </div>

          <div className="bg-flex-card p-6 rounded-[2.5rem] border border-gray-800">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-flex-blue" />
              Location (for map)
            </h2>
            <p className="text-sm text-gray-500 mb-4">Address and coordinates for Leaflet/OSM map. Get lat/lng from Google Maps or similar.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-400 mb-1">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Street, city"
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                  placeholder="e.g. 29.9602"
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                  placeholder="e.g. 31.2569"
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              </div>
            </div>
            {mapLocations.length > 0 && (
              <div className="mt-4 rounded-2xl overflow-hidden border border-gray-800">
                <GymMapLeaflet locations={mapLocations} height={280} />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 w-full sm:w-auto bg-flex-blue text-white py-4 px-8 rounded-2xl font-bold hover:opacity-90 disabled:opacity-60"
          >
            <Save size={20} /> {saving ? 'Saving…' : 'Save gym profile'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default GymDashboard;
