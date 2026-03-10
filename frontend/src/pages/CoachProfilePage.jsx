import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Award, Link2, DollarSign, Save, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { coachesApi } from '../api/api';

const CoachProfilePage = () => {
  const { user } = useApp();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [form, setForm] = useState({
    profileImageUrl: '',
    specialization: '',
    academicCredentials: { fieldsOfStudy: [], degreeOrCert: '' },
    certifications: [],
    socialLinks: { instagram: '', facebook: '', twitter: '', linkedin: '', website: '' },
    planPricing: { month1: '', month3: '', month6: '', month12: '' },
    subscriptionPackages: []
  });

  useEffect(() => {
    coachesApi
      .getById(user?.id)
      .then((data) => {
        setForm({
          profileImageUrl: data.profileImageUrl || '',
          specialization: data.specialization || '',
          academicCredentials: data.academicCredentials
            ? { fieldsOfStudy: data.academicCredentials.fieldsOfStudy || [], degreeOrCert: data.academicCredentials.degreeOrCert || '' }
            : { fieldsOfStudy: [], degreeOrCert: '' },
          certifications: Array.isArray(data.certifications) ? data.certifications : [],
          socialLinks: {
            instagram: data.socialLinks?.instagram ?? '',
            facebook: data.socialLinks?.facebook ?? '',
            twitter: data.socialLinks?.twitter ?? '',
            linkedin: data.socialLinks?.linkedin ?? '',
            website: data.socialLinks?.website ?? ''
          },
          planPricing: {
            month1: data.planPricing?.month1 ?? '',
            month3: data.planPricing?.month3 ?? '',
            month6: data.planPricing?.month6 ?? '',
            month12: data.planPricing?.month12 ?? ''
          },
          subscriptionPackages: Array.isArray(data.subscriptionPackages) ? data.subscriptionPackages.map((p) => ({
            id: p.id,
            name: p.name || '',
            durationLabel: p.durationLabel || '',
            durationWeeks: p.durationWeeks ?? 1,
            price: p.price ?? '',
            description: p.description || ''
          })) : []
        });
      })
      .catch(() => {});
  }, [user?.id]);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const payload = {
      profileImageUrl: form.profileImageUrl || undefined,
      specialization: form.specialization || undefined,
      academicCredentials: form.academicCredentials,
      certifications: form.certifications.filter((c) => c.name?.trim() || c.url?.trim()),
      socialLinks: form.socialLinks,
      planPricing: {
        month1: form.planPricing.month1 !== '' ? Number(form.planPricing.month1) : undefined,
        month3: form.planPricing.month3 !== '' ? Number(form.planPricing.month3) : undefined,
        month6: form.planPricing.month6 !== '' ? Number(form.planPricing.month6) : undefined,
        month12: form.planPricing.month12 !== '' ? Number(form.planPricing.month12) : undefined
      },
      subscriptionPackages: form.subscriptionPackages
        .filter((p) => p.name?.trim() && p.durationLabel != null && p.price != null)
        .map((p) => ({
          name: p.name.trim(),
          durationLabel: String(p.durationLabel).trim(),
          durationWeeks: Number(p.durationWeeks) || 1,
          price: Number(p.price),
          description: p.description ? String(p.description).trim() : ''
        }))
    };
    coachesApi
      .updateProfile(payload)
      .then(() => {
        setMessage('Profile saved.');
        setTimeout(() => setMessage(null), 3000);
      })
      .catch((err) => setMessage(err.message || 'Failed to save'))
      .finally(() => setSaving(false));
  };

  const addCert = () => {
    setForm((f) => ({
      ...f,
      certifications: [...f.certifications, { name: '', url: '' }]
    }));
  };
  const updateCert = (index, field, value) => {
    setForm((f) => {
      const next = [...f.certifications];
      next[index] = { ...next[index], [field]: value };
      return { ...f, certifications: next };
    });
  };
  const removeCert = (index) => {
    setForm((f) => ({
      ...f,
      certifications: f.certifications.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="min-h-screen bg-flex-dark text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link to="/coach" className="inline-block text-flex-blue font-bold hover:underline mb-8">
          ← Back to Coach Dashboard
        </Link>
        <h1 className="text-3xl font-bold mb-2">Coach Profile</h1>
        <p className="text-gray-400 mb-8">Photo, specialization, certifications, social links, and plan pricing.</p>

        <form onSubmit={handleSave} className="space-y-8">
          {message && (
            <p className={`p-4 rounded-2xl ${message.includes('saved') ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
              {message}
            </p>
          )}

          {/* Profile photo URL */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <Camera className="w-6 h-6 text-flex-blue" />
              <h2 className="text-lg font-bold">Profile Photo</h2>
            </div>
            <div className="flex gap-6 items-start">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-800 shrink-0">
                {form.profileImageUrl ? (
                  <img src={form.profileImageUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500">No image</div>
                )}
              </div>
              <input
                type="url"
                placeholder="Image URL (e.g. https://...)"
                value={form.profileImageUrl}
                onChange={(e) => setForm((f) => ({ ...f, profileImageUrl: e.target.value }))}
                className="flex-1 bg-black border border-gray-700 rounded-xl py-3 px-4"
              />
            </div>
          </div>

          {/* Specialization */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold mb-4">Specialization</h2>
            <textarea
              placeholder="e.g. Strength & Conditioning, Weight Loss, Nutrition"
              value={form.specialization}
              onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))}
              rows={2}
              className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
            />
          </div>

          {/* Academic credentials */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold mb-4">Academic Credentials</h2>
            <p className="text-sm text-gray-500 mb-3">Fields of study and degree/certification (e.g. Sports Science, NASM-CPT).</p>
            <input
              type="text"
              placeholder="Degree or certification (e.g. B.S. Sports Science)"
              value={form.academicCredentials.degreeOrCert}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  academicCredentials: { ...f.academicCredentials, degreeOrCert: e.target.value }
                }))
              }
              className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4 mb-3"
            />
            <input
              type="text"
              placeholder="Fields of study (comma-separated)"
              value={(form.academicCredentials.fieldsOfStudy || []).join(', ')}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  academicCredentials: {
                    ...f.academicCredentials,
                    fieldsOfStudy: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                  }
                }))
              }
              className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
            />
          </div>

          {/* Certifications — PDF or image URLs */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Award className="w-5 h-5 text-flex-blue" />
                Certifications
              </h2>
              <button type="button" onClick={addCert} className="flex items-center gap-2 text-flex-blue font-bold text-sm hover:underline">
                <Plus size={18} /> Add
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Add link to PDF or image (e.g. Google Drive, Dropbox, or image URL).</p>
            <div className="space-y-3">
              {form.certifications.map((cert, i) => (
                <div key={i} className="flex gap-2 items-center flex-wrap">
                  <input
                    type="text"
                    placeholder="Name (e.g. NASM-CPT)"
                    value={cert.name}
                    onChange={(e) => updateCert(i, 'name', e.target.value)}
                    className="flex-1 min-w-[120px] bg-black border border-gray-700 rounded-xl py-2 px-3 text-sm"
                  />
                  <input
                    type="url"
                    placeholder="URL (PDF or image)"
                    value={cert.url}
                    onChange={(e) => updateCert(i, 'url', e.target.value)}
                    className="flex-1 min-w-[180px] bg-black border border-gray-700 rounded-xl py-2 px-3 text-sm"
                  />
                  <button type="button" onClick={() => removeCert(i)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Social links */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-flex-blue" />
              Social Media & Website
            </h2>
            <div className="space-y-3">
              {['instagram', 'facebook', 'twitter', 'linkedin', 'website'].map((key) => (
                <input
                  key={key}
                  type="url"
                  placeholder={key === 'website' ? 'Website URL' : `${key.charAt(0).toUpperCase() + key.slice(1)} URL`}
                  value={form.socialLinks[key]}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      socialLinks: { ...f.socialLinks, [key]: e.target.value }
                    }))
                  }
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                />
              ))}
            </div>
          </div>

          {/* Plan pricing — 1, 3, 6, 12 months (legacy) */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-flex-blue" />
              Plan Pricing (EGP) — Monthly tiers
            </h2>
            <p className="text-sm text-gray-500 mb-4">Set your price per duration. You can also add custom packages below (e.g. Weekly).</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { key: 'month1', label: '1 Month' },
                { key: 'month3', label: '3 Months' },
                { key: 'month6', label: '6 Months' },
                { key: 'month12', label: '12 Months' }
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-sm text-gray-400 mb-1">{label}</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={form.planPricing[key]}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        planPricing: { ...f.planPricing, [key]: e.target.value }
                      }))
                    }
                    className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Custom subscription packages (e.g. Weekly, Monthly) */}
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-flex-blue" />
                Custom Packages (Weekly / Monthly etc.)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    subscriptionPackages: [...f.subscriptionPackages, { name: '', durationLabel: '', durationWeeks: 1, price: '', description: '' }]
                  }))
                }
                className="flex items-center gap-2 text-flex-blue font-bold text-sm hover:underline"
              >
                <Plus size={18} /> Add package
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Define custom tiers (e.g. Weekly plan, 4-week plan). Clients will see these when choosing you.</p>
            <div className="space-y-4">
              {form.subscriptionPackages.map((pkg, i) => (
                <div key={i} className="p-4 bg-black/50 rounded-xl border border-gray-800 space-y-2">
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Name (e.g. Weekly)"
                      value={pkg.name}
                      onChange={(e) => {
                        const next = [...form.subscriptionPackages];
                        next[i] = { ...next[i], name: e.target.value };
                        setForm((f) => ({ ...f, subscriptionPackages: next }));
                      }}
                      className="flex-1 min-w-[100px] bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Duration label (e.g. 1 week)"
                      value={pkg.durationLabel}
                      onChange={(e) => {
                        const next = [...form.subscriptionPackages];
                        next[i] = { ...next[i], durationLabel: e.target.value };
                        setForm((f) => ({ ...f, subscriptionPackages: next }));
                      }}
                      className="flex-1 min-w-[100px] bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Weeks"
                      value={pkg.durationWeeks}
                      onChange={(e) => {
                        const next = [...form.subscriptionPackages];
                        next[i] = { ...next[i], durationWeeks: parseInt(e.target.value, 10) || 1 };
                        setForm((f) => ({ ...f, subscriptionPackages: next }));
                      }}
                      className="w-20 bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Price (EGP)"
                      value={pkg.price}
                      onChange={(e) => {
                        const next = [...form.subscriptionPackages];
                        next[i] = { ...next[i], price: e.target.value };
                        setForm((f) => ({ ...f, subscriptionPackages: next }));
                      }}
                      className="w-28 bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, subscriptionPackages: f.subscriptionPackages.filter((_, j) => j !== i) }))}
                      className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Short description (optional)"
                    value={pkg.description}
                    onChange={(e) => {
                      const next = [...form.subscriptionPackages];
                      next[i] = { ...next[i], description: e.target.value };
                      setForm((f) => ({ ...f, subscriptionPackages: next }));
                    }}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl py-2 px-3 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 bg-flex-blue text-white py-4 rounded-2xl font-bold hover:opacity-90 disabled:opacity-60"
          >
            <Save size={20} /> {saving ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CoachProfilePage;
