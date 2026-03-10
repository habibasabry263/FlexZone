import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import request from '../api/api.js';

const ROLES = [
  { value: 'client', label: 'Client' },
  { value: 'coach', label: 'Coach' },
  { value: 'gym', label: 'Gym' },
  { value: 'shop', label: 'Shop' }
];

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

const SignUpPage = () => {
  const navigate = useNavigate();
  const { setUser } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('client');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [fitnessGoal, setFitnessGoal] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password.trim()) {
      setError('Please enter a password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (role === 'client' && (weight === '' || height === '' || !fitnessGoal.trim())) {
      setError('For client accounts, weight, height, and goal are required.');
      return;
    }

    setLoading(true);
    try {
      const roleMap = { gym: 'gym_owner', shop: 'shop_manager' };
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role: roleMap[role] || role
      };
      if (role === 'client') {
        payload.weight = Number(weight);
        payload.height = Number(height);
        payload.fitnessGoal = fitnessGoal.trim();
      }
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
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
      navigate(ROLE_DASHBOARDS[u.role || role] || '/dashboard');
    } catch (err) {
      setError(err.message || 'Signup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-flex-dark flex flex-col justify-center items-center px-4 py-8">
      <div className="mb-8 text-center">
        <Link to="/" className="inline-block">
          <h1 className="text-4xl font-black italic text-flex-blue tracking-tighter hover:opacity-90">
            FLEX ZONE
          </h1>
        </Link>
        <p className="text-gray-500 mt-2 font-medium">Your AI Fitness Journey Starts Here</p>
      </div>

      <div className="w-full max-w-md bg-flex-card border border-gray-800 p-8 rounded-[2.5rem] shadow-2xl">
        <h2 className="text-2xl font-bold mb-2 text-center">Create Account</h2>
        <p className="text-gray-500 text-sm text-center mb-8">Join FlexZone and choose your role</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-gray-400 text-sm font-medium mb-2">I am a</label>
            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`py-3 px-4 rounded-2xl font-bold text-sm transition border ${
                    role === r.value
                      ? 'bg-flex-blue border-flex-blue text-white'
                      : 'bg-black border-gray-800 text-gray-400 hover:border-gray-600'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative group">
            <User
              className="absolute left-4 top-4 text-gray-500 group-focus-within:text-flex-blue transition pointer-events-none"
              size={20}
            />
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
              autoComplete="name"
            />
          </div>

          {role === 'client' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="1"
                  placeholder="Weight (kg)"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full bg-black border border-gray-800 rounded-2xl py-4 px-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Height (cm)"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="w-full bg-black border border-gray-800 rounded-2xl py-4 px-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
                />
              </div>
              <input
                type="text"
                placeholder="Goal (e.g. weight loss, muscle gain)"
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value)}
                className="w-full bg-black border border-gray-800 rounded-2xl py-4 px-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
              />
            </>
          )}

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
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-500 focus:border-flex-blue outline-none transition"
              autoComplete="new-password"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm text-center font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-flex-blue hover:bg-blue-700 py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
          >
            <span>SIGN UP</span>
            <ArrowRight size={20} />
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-gray-500 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-flex-blue font-bold hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUpPage;
