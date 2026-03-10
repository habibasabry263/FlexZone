import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Settings,
  Camera,
  Shield,
  Bell,
  LogOut,
  ChevronRight,
  Edit3,
  Lock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { twoFaApi } from '../api/api.js';

const ProfileMenuItem = ({ icon, label, value, to }) => {
  const content = (
    <div className="flex items-center justify-between p-6 hover:bg-black/40 cursor-pointer transition border-b border-gray-800/50 last:border-0 group">
      <div className="flex items-center gap-4">
        <div className="text-gray-400 group-hover:text-flex-blue transition">{icon}</div>
        <div>
          <p className="font-bold">{label}</p>
          <p className="text-xs text-gray-500">{value}</p>
        </div>
      </div>
      <ChevronRight size={20} className="text-gray-700 group-hover:text-white transition group-hover:translate-x-1" />
    </div>
  );
  if (to) {
    return <Link to={to}>{content}</Link>;
  }
  return <div className="cursor-pointer">{content}</div>;
};

const MyProfile = () => {
  const navigate = useNavigate();
  const { user, setUser } = useApp();
  const displayName = (user?.name || 'Habiba Sabry').toUpperCase();
  const [twoFaEnabled, setTwoFaEnabled] = useState(false);
  const [twoFaLoading, setTwoFaLoading] = useState(false);
  const [twoFaStep, setTwoFaStep] = useState(null);
  const [twoFaQr, setTwoFaQr] = useState('');
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaDisablePass, setTwoFaDisablePass] = useState('');
  const [twoFaDisableCode, setTwoFaDisableCode] = useState('');
  const [twoFaError, setTwoFaError] = useState('');

  useEffect(() => {
    twoFaApi.status().then((r) => setTwoFaEnabled(!!r.enabled)).catch(() => setTwoFaEnabled(false));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/');
  };

  const handle2FASetup = () => {
    setTwoFaError('');
    setTwoFaLoading(true);
    twoFaApi.setup().then((r) => {
      setTwoFaQr(r.qrDataUrl || '');
      setTwoFaStep('verify');
    }).catch((e) => setTwoFaError(e.message)).finally(() => setTwoFaLoading(false));
  };

  const handle2FAVerify = () => {
    if (!twoFaCode.trim() || twoFaCode.length !== 6) { setTwoFaError('Enter 6-digit code'); return; }
    setTwoFaError('');
    setTwoFaLoading(true);
    twoFaApi.verify(twoFaCode).then(() => {
      setTwoFaEnabled(true);
      setTwoFaStep(null);
      setTwoFaQr('');
      setTwoFaCode('');
    }).catch((e) => setTwoFaError(e.message)).finally(() => setTwoFaLoading(false));
  };

  const handle2FADisable = () => {
    if (!twoFaDisablePass || !twoFaDisableCode.trim()) { setTwoFaError('Password and code required'); return; }
    setTwoFaError('');
    setTwoFaLoading(true);
    twoFaApi.disable(twoFaDisablePass, twoFaDisableCode.trim()).then(() => {
      setTwoFaEnabled(false);
      setTwoFaStep(null);
      setTwoFaDisablePass('');
      setTwoFaDisableCode('');
    }).catch((e) => setTwoFaError(e.message)).finally(() => setTwoFaLoading(false));
  };

  return (
    <div className="min-h-screen bg-flex-dark text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Profile Header - Edit Profile */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative group cursor-pointer">
            <div className="w-32 h-32 bg-flex-card rounded-full border-4 border-flex-blue overflow-hidden shadow-[0_0_20px_rgba(0,71,255,0.3)]">
              <img
                src="https://via.placeholder.com/150"
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute bottom-0 right-0 bg-white text-black p-2 rounded-full shadow-lg group-hover:bg-flex-blue group-hover:text-white transition">
              <Camera size={18} />
            </div>
          </div>
          <h2 className="text-3xl font-black mt-4 italic">{displayName}</h2>
          <p className="text-flex-blue font-bold uppercase tracking-widest text-sm">Premium Member</p>
        </div>

        {/* Account Settings Sections */}
        <div className="space-y-4">
          {/* Section 1: Personal Info */}
          <div className="bg-flex-card border border-gray-800 rounded-[2rem] overflow-hidden">
            <ProfileMenuItem icon={<Edit3 size={20} />} label="Edit Personal Data" value="Weight, Height, Goals" />
            <ProfileMenuItem icon={<Bell size={20} />} label="Notifications" value="Enabled" />
            <ProfileMenuItem icon={<Shield size={20} />} label="Privacy & Security" value="Strong" />
          </div>

          <h3 className="text-gray-500 font-bold ml-6 mt-8 mb-2 text-xs uppercase tracking-widest">Security</h3>
          <div className="bg-flex-card border border-gray-800 rounded-[2rem] p-6">
            <div className="flex items-center gap-4 mb-4">
              <Lock className="w-6 h-6 text-flex-blue" />
              <div>
                <p className="font-bold">Two-Factor Authentication (2FA)</p>
                <p className="text-sm text-gray-500">
                  {twoFaEnabled ? 'Enabled — extra security for your account' : 'Add a second step when signing in'}
                </p>
              </div>
            </div>
            {twoFaError && <p className="text-amber-500 text-sm mb-3">{twoFaError}</p>}
            {twoFaStep === 'verify' && twoFaQr && (
              <div className="mb-4 p-4 bg-black/40 rounded-xl">
                <p className="text-sm text-gray-400 mb-2">Scan with Google Authenticator or similar app, then enter the code below.</p>
                <img src={twoFaQr} alt="QR Code" className="w-40 h-40 mx-auto my-3" />
                <input
                  type="text"
                  placeholder="000000"
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4 text-center tracking-widest"
                  maxLength={6}
                />
                <div className="flex gap-2 mt-3">
                  <button type="button" onClick={handle2FAVerify} disabled={twoFaLoading || twoFaCode.length !== 6} className="bg-flex-blue px-4 py-2 rounded-xl font-bold text-sm disabled:opacity-60">Verify & Enable</button>
                  <button type="button" onClick={() => { setTwoFaStep(null); setTwoFaQr(''); setTwoFaCode(''); setTwoFaError(''); }} className="border border-gray-600 px-4 py-2 rounded-xl text-sm">Cancel</button>
                </div>
              </div>
            )}
            {twoFaStep === 'disable' && (
              <div className="mb-4 p-4 bg-black/40 rounded-xl space-y-3">
                <input type="password" placeholder="Your password" value={twoFaDisablePass} onChange={(e) => setTwoFaDisablePass(e.target.value)} className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4" />
                <input type="text" placeholder="6-digit code" value={twoFaDisableCode} onChange={(e) => setTwoFaDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="w-full bg-black border border-gray-700 rounded-xl py-3 px-4" maxLength={6} />
                <div className="flex gap-2">
                  <button type="button" onClick={handle2FADisable} disabled={twoFaLoading} className="bg-red-600/20 text-red-500 px-4 py-2 rounded-xl font-bold text-sm">Disable 2FA</button>
                  <button type="button" onClick={() => { setTwoFaStep(null); setTwoFaError(''); }} className="border border-gray-600 px-4 py-2 rounded-xl text-sm">Cancel</button>
                </div>
              </div>
            )}
            {!twoFaStep && (
              <>
                {twoFaEnabled ? (
                  <button type="button" onClick={() => setTwoFaStep('disable')} className="border border-amber-600/50 text-amber-500 px-4 py-2 rounded-xl font-bold text-sm hover:bg-amber-600/10">Disable 2FA</button>
                ) : (
                  <button type="button" onClick={handle2FASetup} disabled={twoFaLoading} className="bg-flex-blue px-4 py-2 rounded-xl font-bold text-sm disabled:opacity-60">Enable 2FA</button>
                )}
              </>
            )}
          </div>

          {/* Section 2: Membership & Payments */}
          <h3 className="text-gray-500 font-bold ml-6 mt-8 mb-2 text-xs uppercase tracking-widest">
            Subscription
          </h3>
          <div className="bg-flex-card border border-gray-800 rounded-[2rem] overflow-hidden">
            <div className="p-6 flex justify-between items-center border-b border-gray-800/50">
              <div>
                <p className="font-bold">Active Plan</p>
                <p className="text-sm text-gray-400">Monthly Pro Coaching</p>
              </div>
              <span className="bg-flex-blue/20 text-flex-blue px-3 py-1 rounded-lg font-black text-xs italic">
                RENEW IN 12 DAYS
              </span>
            </div>
            <ProfileMenuItem icon={<Settings size={20} />} label="Payment Methods" value="Visa **** 4432" />
          </div>

          {/* Section 3: Logout & Dangerous Actions */}
          <div className="mt-10 space-y-2">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-between p-6 bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-3xl border border-red-900/30 transition group"
            >
              <div className="flex items-center gap-4">
                <LogOut size={20} />
                <span className="font-bold">Logout</span>
              </div>
              <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              className="w-full py-4 text-gray-600 text-sm font-medium hover:text-red-500 transition"
            >
              Delete Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
