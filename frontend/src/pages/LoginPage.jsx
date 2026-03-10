import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import request, { twoFaApi } from '../api/api.js';

const ROLE_DASHBOARDS = {
  client: '/dashboard',
  coach: '/coach',
  gym: '/gym',
  shop: '/shop',
  gym_owner: '/gym',
  shop_manager: '/shop',
  admin: '/admin'
};

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useApp();
  const from = location.state?.from || null;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('client');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step2FA, setStep2FA] = useState(null);
  const [code2FA, setCode2FA] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!step2FA) {
      if (!email.trim()) { setError('Please enter your email.'); return; }
      if (!validateEmail(email)) { setError('Please enter a valid email address.'); return; }
      if (!password.trim()) { setError('Please enter your password.'); return; }
      if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    }

    setLoading(true);
    setError('');
    try {
      if (step2FA) {
        const data = await twoFaApi.validate(step2FA.tempToken, code2FA.trim());
        if (data.token) localStorage.setItem('token', data.token);
        const u = data.user || {};
        setUser({
          id: u._id,
          email: u.email,
          name: u.name,
          role: u.role || role,
          fitnessGoal: u.fitnessGoal,
          weight: u.weight,
          height: u.height,
          bmi: u.bmi
        });
        navigate(from || ROLE_DASHBOARDS[u.role || role] || '/dashboard', { replace: true });
        return;
      }

      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password })
      });
      if (data.needs2FA && data.tempToken) {
        setStep2FA({ tempToken: data.tempToken });
        setCode2FA('');
        setLoading(false);
        return;
      }
      if (data.token) localStorage.setItem('token', data.token);
      const u = data.user || {};
      setUser({
        id: u._id,
        email: u.email,
        name: u.name,
        role: u.role || role,
        fitnessGoal: u.fitnessGoal,
        weight: u.weight,
        height: u.height,
        bmi: u.bmi
      });
      navigate(from || ROLE_DASHBOARDS[u.role || role] || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-flex-dark flex flex-col justify-center items-center px-4">
      <div className="mb-10 text-center">
        <Link to="/" className="inline-block">
          <h1 className="text-4xl font-black italic text-flex-blue tracking-tighter hover:opacity-90">
            FLEX ZONE
          </h1>
        </Link>
        <p className="text-gray-500 mt-2 font-medium">Your AI Fitness Journey Starts Here</p>
      </div>

      <div className="w-full max-w-md bg-flex-card border border-gray-800 p-8 rounded-[2.5rem] shadow-2xl">
        <h2 className="text-2xl font-bold mb-2 text-center">Welcome Back</h2>
        <p className="text-gray-500 text-sm text-center mb-8">Sign in to your account</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {step2FA ? (
            <>
              <p className="text-gray-400 text-sm text-center">Enter the 6-digit code from your authenticator app.</p>
              <input
                type="text"
                placeholder="000000"
                value={code2FA}
                onChange={(e) => setCode2FA(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full bg-black border border-gray-800 rounded-2xl py-4 px-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition text-center text-2xl tracking-widest"
                maxLength={6}
                autoFocus
              />
              <button
                type="button"
                className="text-sm text-gray-500 hover:text-white"
                onClick={() => { setStep2FA(null); setCode2FA(''); setError(''); }}
              >
                ← Back to password
              </button>
            </>
          ) : (
            <>
          <div className="relative group">
            <Mail
              className="absolute left-4 top-4 text-gray-500 group-focus-within:text-flex-blue transition pointer-events-none"
              size={20}
            />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
              autoComplete="email"
            />
          </div>

          <div className="relative group">
            <Lock
              className="absolute left-4 top-4 text-gray-500 group-focus-within:text-flex-blue transition pointer-events-none"
              size={20}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
              autoComplete="current-password"
            />
          </div>

          {/* Role selector for demo: choose which dashboard to land on */}
          <div>
            <label className="block text-gray-400 text-sm font-medium mb-2">Login as</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-2xl py-3 px-4 text-white focus:border-flex-blue outline-none transition"
            >
              <option value="client">Client</option>
              <option value="coach">Coach</option>
              <option value="gym">Gym</option>
              <option value="shop">Shop</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {error && (
            <p className="text-red-400 text-sm text-center font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-flex-blue hover:bg-blue-700 py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
          >
            <span>LOGIN</span>
            <ArrowRight size={20} />
          </button>
            </>
          )}
          {step2FA && (
            <button
              type="submit"
              disabled={loading || code2FA.length !== 6}
              className="w-full bg-flex-blue hover:bg-blue-700 py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 transition-all disabled:opacity-70"
            >
              Verify & Sign in
            </button>
          )}
        </form>

        <div className="mt-8 text-center">
          <p className="text-gray-500 text-sm">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="text-flex-blue font-bold hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
