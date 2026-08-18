import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Lock, Mail, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, addToast, t } = useApp();
  const [email, setEmail] = useState('owner@socialflow.local');
  const [password, setPassword] = useState('socialflow123');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // একটু ফেক লোডিং টাইম (৮০০ মিলিসেকেন্ড) তৈরি করা হলো, যাতে আসল লগ-ইনের মতো ফিল আসে
      await new Promise(resolve => setTimeout(resolve, 800));

      // ব্যাকএন্ডের বদলে আমরা সরাসরি কোডেই ইমেইল আর পাসওয়ার্ড চেক করছি
      if (email === 'owner@socialflow.local' && password === 'socialflow123') {
        const fakeUser = { id: 1, name: 'Owner', email: email };
        login(fakeUser);
        addToast('success', 'Welcome back, Owner', 'SocialFlow Personal is ready');
      } else {
        addToast('error', 'Authentication Failed', 'Invalid email or password');
      }
    } catch (err) {
      addToast('error', 'Error', 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full space-y-8 bg-[#18181b] border border-[#27272a] p-8 rounded-2xl shadow-2xl shadow-black/80">
        
        {/* Brand Icon & Heading */}
        <div className="text-center space-y-3">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-2xl text-white mx-auto shadow-lg shadow-blue-950/40">
            S
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#fafafa]">
              SocialFlow Personal
            </h1>
            <p className="text-xs text-[#a1a1aa] mt-1">
              Private Short Video Multi-Platform Scheduler
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#09090b] border border-[#27272a] text-[11px] text-blue-400 font-mono font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Single-Owner Access
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#a1a1aa] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#71717a]" />
              Owner Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#a1a1aa] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#71717a]" />
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none font-mono"
            />
          </div>

          {/* Quick Default Credential Hint Box */}
          <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] text-[11px] text-[#a1a1aa] space-y-1">
            <p className="font-semibold text-[#fafafa]">Default Owner Access:</p>
            <p className="font-mono text-[#71717a]">Email: owner@socialflow.local</p>
            <p className="font-mono text-[#71717a]">Password: socialflow123</p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-950/40 transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Sign In to SocialFlow</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
