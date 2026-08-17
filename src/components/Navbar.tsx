import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Sparkles, 
  Globe, 
  Activity, 
  LogOut, 
  Clock, 
  ShieldCheck
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, lang, setLang, t, stats, settings, logout } = useApp();

  const isWorkerLive = stats?.worker?.isRunning ?? true;

  return (
    <header className="sticky top-0 z-40 bg-[#09090b]/95 backdrop-blur border-b border-[#27272a] text-[#fafafa]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left: Brand / Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-blue-950/40">
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-[#fafafa]">
                SocialFlow Personal
              </span>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#18181b] text-blue-400 border border-[#27272a]">
                {t('owner_badge')}
              </span>
            </div>
            <p className="text-xs text-[#a1a1aa] hidden sm:block">
              {t('tagline')}
            </p>
          </div>
        </div>

        {/* Right: Background Worker Heartbeat, Timezone, Language Switcher, User Menu */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Background scheduler heartbeat indicator */}
          <div 
            id="scheduler-heartbeat-badge"
            title={isWorkerLive ? 'Background publishing worker active & checking queue' : 'Scheduler worker inactive'}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#18181b] border border-[#27272a] text-xs"
          >
            <span className="relative flex h-2 w-2">
              {isWorkerLive && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${isWorkerLive ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span className="text-[#a1a1aa] font-medium text-xs hidden md:inline">
              Scheduler Active
            </span>
            <Activity className="w-3.5 h-3.5 text-blue-400" />
          </div>

          {/* Timezone indicator */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#18181b] border border-[#27272a] text-[#a1a1aa] text-xs font-mono">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>{settings?.timezone || 'Asia/Dhaka'}</span>
          </div>

          {/* Language Toggle (EN / BN) */}
          <button
            id="btn-toggle-lang"
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] text-xs font-semibold text-[#fafafa] transition-colors"
            title="Switch Language / ভাষা পরিবর্তন করুন"
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
          </button>

          {/* Owner Profile / Logout */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-[#27272a]">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-[#fafafa]">{user?.name || 'Owner'}</p>
              <p className="text-[11px] text-[#a1a1aa] flex items-center justify-end gap-1 font-mono">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> Single-Owner
              </p>
            </div>
            <button
              id="btn-navbar-logout"
              onClick={logout}
              title={t('nav_logout')}
              className="p-2 rounded-xl text-[#71717a] hover:text-rose-400 hover:bg-[#18181b] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
