// AI-Powered Kitchen & Analytics SaaS — JWT & Onboarding Authenticator Modal
// Location: /src/components/AuthModal.tsx

import React, { useState, useEffect } from 'react';
import { LogIn, Shield, Building2, Sparkles, PlusCircle, ArrowLeft, Check, ClipboardList, HelpCircle } from 'lucide-react';
import api from '../services/api';
import { User, Restaurant } from '../types';

interface AuthModalProps {
  onLoginSuccess: (user: User) => void;
  onClose?: () => void;
}

export default function AuthModal({ onLoginSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  
  // Login form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Register form states
  const [restaurantName, setRestaurantName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState('Fine Dining');
  const [address, setAddress] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch active restaurants for display
  const fetchRestaurants = async () => {
    try {
      const response = await api.get('/restaurants');
      if (response.data.success) {
        setRestaurants(response.data.restaurants || []);
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        console.warn("Unauthorized/expired session while loading restaurants. Retrying without token.");
        localStorage.removeItem('saas_restaurant_token');
        localStorage.removeItem('saas_restaurant_user');
        try {
          const retryResponse = await api.get('/restaurants');
          if (retryResponse.data.success) {
            setRestaurants(retryResponse.data.restaurants || []);
          }
        } catch (retryErr) {
          console.error("Failed to load restaurants list after credential reset:", retryErr);
        }
      } else {
        console.error("Failed to load restaurants list:", err);
      }
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [mode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', { username, password });
      if (response.data.success) {
        localStorage.setItem('saas_restaurant_token', response.data.token);
        localStorage.setItem('saas_restaurant_user', JSON.stringify(response.data.user));
        onLoginSuccess(response.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantName.trim() || !regUsername.trim() || !regPassword.trim()) {
      setError('Restaurant name, login username and password are required fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const payload = {
        restaurantName,
        ownerName,
        email,
        phone,
        type,
        address,
        username: regUsername,
        password: regPassword
      };

      const response = await api.post('/auth/register-tenant', payload);
      if (response.data.success) {
        setSuccessMsg(`SaaS Tenant "${restaurantName}" provisioned successfully!`);
        localStorage.setItem('saas_restaurant_token', response.data.token);
        localStorage.setItem('saas_restaurant_user', JSON.stringify(response.data.user));
        
        setTimeout(() => {
          onLoginSuccess(response.data.user);
        }, 1500);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Tenant registration failed. Username may already be in use.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8" id="auth-grid-layout">
      {/* Auth Box Column */}
      <div className="lg:col-span-7 bg-[#0F1219] border border-slate-800 rounded-3xl shadow-2xl p-8 flex flex-col justify-between" id="auth-box">
        <div>
          <div className="flex justify-between items-center mb-6">
            <div className="p-3 bg-emerald-950/60 border border-emerald-900/40 text-emerald-400 rounded-2xl">
              <Building2 className="w-6 h-6" />
            </div>
            
            <button
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
                setSuccessMsg('');
              }}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 bg-emerald-950/25 border border-emerald-900/50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              {mode === 'login' ? (
                <>
                  <PlusCircle className="w-3.5 h-3.5" /> Create Restaurant
                </>
              ) : (
                <>
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </>
              )}
            </button>
          </div>

          <div className="mb-6">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              {mode === 'login' ? 'Sign In' : 'Create Restaurant'}
            </h2>
            <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
              {mode === 'login' 
                ? 'Access your restaurant workspace securely.' 
                : 'Set up a new restaurant profile in minutes.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 bg-rose-950/20 border border-rose-900/50 text-rose-400 rounded-xl text-xs font-semibold">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3 bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-1.5">
              <Check className="w-4 h-4" /> {successMsg}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Username</label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 border border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all bg-slate-950/50 text-white placeholder-slate-600"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Password</label>
                <input
                  type="password"
                  className="w-full px-4 py-2.5 border border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all bg-slate-950/50 text-white placeholder-slate-600"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 bg-emerald-500 text-black rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 focus:outline-none active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                id="btn-login-submit"
              >
                {loading ? 'Signing In...' : 'Sign In'} <LogIn className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Restaurant Name *</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. Premium Bites Central"
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Owner / Manager Name</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. Amit Patel"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Restaurant Type</label>
                <select
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="Fine Dining">Fine Dining</option>
                  <option value="Quick Service (QSR)">Quick Service (QSR)</option>
                  <option value="Café & Bistro">Café & Bistro</option>
                  <option value="Bakery & Pizzeria">Bakery & Pizzeria</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Email Address</label>
                <input
                  type="email"
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="pune@grillai.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Phone Number</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Physical Address</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="742 Residency Road, Pune"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="border-t border-slate-800 md:col-span-2 pt-3 mt-1">
                <h4 className="text-white text-[11px] font-bold uppercase tracking-wider mb-2 text-emerald-400">Admin Account Credentials</h4>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Login Username *</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. pune_admin"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Login Password *</label>
                <input
                  type="password"
                  required
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white focus:outline-none focus:border-emerald-500"
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="md:col-span-2 mt-3 py-3 bg-emerald-500 text-black rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-400 focus:outline-none active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {loading ? 'Creating Restaurant...' : 'Create Restaurant'} <Sparkles className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Directory and Capability Column */}
      <div className="lg:col-span-5 space-y-6" id="auth-info-column">
        {/* Dynamic Tenant Directory */}
        <div className="bg-[#0F1219]/70 border border-slate-800/80 rounded-3xl p-6">
          <h3 className="text-white text-xs font-bold uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-emerald-400" /> Active Restaurant Directory
          </h3>

          <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
            {restaurants.map((r) => (
              <div 
                key={r.id} 
                className="p-3 bg-slate-950/40 border border-slate-800/60 rounded-2xl flex items-center justify-between hover:border-slate-700/80 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-950/40 flex items-center justify-center text-[10px] font-black text-emerald-400 border border-emerald-900/40">
                    {r.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-white text-xs font-bold">{r.name}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{r.type} • {r.address || 'Central ID'}</p>
                  </div>
                </div>
                <span className="bg-emerald-950/40 border border-emerald-900/50 text-[9px] font-bold text-emerald-400 px-2 py-0.5 rounded-full">
                  {r.subscriptionStatus || 'Active'}
                </span>
              </div>
            ))}

            {restaurants.length === 0 && (
              <div className="text-center py-6 text-slate-500 text-xs">
                No restaurants registered yet. Create one to get started.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
