'use client';
import React, { useState } from 'react';
import { LogIn, User, Key, ShieldCheck, Mail, ArrowRight } from 'lucide-react';

export default function AuthView({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('login'); // login, signup, forgot, otp, reset, verified
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [signupName, setSignupName] = useState('');

  // Status message
  const [message, setMessage] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setMessage('Authenticating credentials...');
    setTimeout(() => {
      setMessage('');
      onLoginSuccess({ name: 'Slyth Athlete', email });
    }, 1200);
  };

  const handleSignup = (e) => {
    e.preventDefault();
    if (!email || !signupName) return;
    setMessage('Sending OTP verification code...');
    setTimeout(() => {
      setMessage('');
      setActiveTab('otp');
    }, 1200);
  };

  const handleOtpVerify = (e) => {
    e.preventDefault();
    if (!otp) return;
    setMessage('Verifying authorization token...');
    setTimeout(() => {
      setMessage('');
      setActiveTab('verified');
      setTimeout(() => {
        onLoginSuccess({ name: signupName || 'Slyth Athlete', email });
      }, 2000);
    }, 1200);
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    if (!email) return;
    setMessage('Sending password reset link...');
    setTimeout(() => {
      setMessage('');
      setActiveTab('reset');
    }, 1200);
  };

  const handleResetPassword = (e) => {
    e.preventDefault();
    if (!newPassword) return;
    setMessage('Resetting security credentials...');
    setTimeout(() => {
      setMessage('');
      setActiveTab('login');
      alert('Password updated! Please log in.');
    }, 1200);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 bg-[#050507] flex justify-center">
      <div className="w-full max-w-md rounded-[2.5rem] border border-white/8 bg-[#09090c] p-6 sm:p-8 space-y-6 shadow-[0_20px_80px_rgba(0,0,0,0.5)]">
        
        {/* Logo and title */}
        <div className="text-center">
          <span className="font-cinzel text-[10px] tracking-[0.3em] text-red-400 uppercase font-bold">SLYTH MEMBER ACCESS</span>
          <h3 className="text-2xl font-gothic tracking-wider uppercase text-white mt-2">Built In Silence</h3>
        </div>

        {/* Global loader messaging */}
        {message && (
          <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs text-red-200 text-center animate-pulse">
            {message}
          </div>
        )}

        {/* Auth Subviews */}

        {/* Subview: LOGIN */}
        {activeTab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Password</label>
                  <button type="button" onClick={() => setActiveTab('forgot')} className="text-[10px] text-red-400 hover:text-white uppercase tracking-wider">
                    Forgot?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
            >
              Sign In
            </button>

            <div className="text-center pt-2">
              <span className="text-xs text-zinc-500">
                New to the system?{' '}
                <button type="button" onClick={() => setActiveTab('signup')} className="text-red-400 hover:text-white font-semibold">
                  Register here
                </button>
              </span>
            </div>
          </form>
        )}

        {/* Subview: SIGNUP */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Your Name</label>
                <input
                  type="text"
                  required
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="e.g. Vardaan"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vardaan@slyth.com"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Select Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
            >
              Send OTP Code
            </button>

            <div className="text-center pt-2">
              <span className="text-xs text-zinc-500">
                Already have an account?{' '}
                <button type="button" onClick={() => setActiveTab('login')} className="text-red-400 hover:text-white font-semibold">
                  Log in
                </button>
              </span>
            </div>
          </form>
        )}

        {/* Subview: OTP VERIFY */}
        {activeTab === 'otp' && (
          <form onSubmit={handleOtpVerify} className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <div className="text-center">
                <p className="text-xs text-zinc-400">
                  Enter the 6-digit verification code sent to <strong className="text-white">{email}</strong>.
                </p>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5 font-semibold text-center">Verification Code</label>
                <input
                  type="text"
                  required
                  maxLength="6"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="xxxxxx"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-sm text-white outline-none text-center font-mono tracking-widest"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
            >
              Verify Code
            </button>

            <div className="text-center pt-2">
              <button type="button" onClick={() => setMessage('Resending OTP code...')} className="text-xs text-zinc-500 hover:text-white uppercase tracking-wider font-semibold">
                Resend Code
              </button>
            </div>
          </form>
        )}

        {/* Subview: FORGOT PASSWORD */}
        {activeTab === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <div className="text-center">
                <p className="text-xs text-zinc-400">
                  Enter your email address and we will dispatch a secure link to reset credentials.
                </p>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
            >
              Send Reset Link
            </button>

            <div className="text-center pt-2">
              <button type="button" onClick={() => setActiveTab('login')} className="text-xs text-zinc-500 hover:text-white uppercase tracking-wider font-semibold">
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {/* Subview: RESET PASSWORD */}
        {activeTab === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5 font-semibold">Enter New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
            >
              Update Password
            </button>
          </form>
        )}

        {/* Subview: VERIFIED SUCCESS */}
        {activeTab === 'verified' && (
          <div className="text-center py-6 space-y-4 animate-fade-in">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h4 className="text-lg font-bold text-white uppercase tracking-wider">Account Verified</h4>
            <p className="text-xs text-zinc-500">
              Your security details have been confirmed. Redirecting you to member portal...
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
