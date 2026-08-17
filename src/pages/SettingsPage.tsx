import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Settings as SettingsIcon, 
  Shield, 
  Sparkles, 
  Clock, 
  Key, 
  Save, 
  Globe, 
  RefreshCw,
  Sliders,
  HardDrive,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, addToast, user, googleDrive, refreshGoogleDrive, t } = useApp();

  // General Settings State
  const [appName, setAppName] = useState(settings?.appName || 'SocialFlow Personal');
  const [timezone, setTimezone] = useState(settings?.timezone || 'Asia/Dhaka');
  const [defaultLanguage, setDefaultLanguage] = useState(settings?.defaultLanguage || 'en');
  const [geminiModel, setGeminiModel] = useState(settings?.geminiModel || 'gemini-3.7-flash');
  const [captionStyle, setCaptionStyle] = useState(settings?.captionStyle || 'engaging');
  const [maxRetries, setMaxRetries] = useState(settings?.maxRetries ?? 3);
  const [retryDelayMinutes, setRetryDelayMinutes] = useState(settings?.retryDelayMinutes ?? 5);

  // Google Drive state
  const [driveEmail, setDriveEmail] = useState('');
  const [driveAccessToken, setDriveAccessToken] = useState('');
  const [isUpdatingDrive, setIsUpdatingDrive] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const handleSaveGeneralSettings = async () => {
    setIsSavingSettings(true);
    await updateSettings({
      appName,
      timezone,
      defaultLanguage: defaultLanguage as any,
      geminiModel,
      captionStyle,
      maxRetries: Number(maxRetries),
      retryDelayMinutes: Number(retryDelayMinutes)
    });
    setIsSavingSettings(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      addToast('error', 'New password must be at least 6 characters');
      return;
    }

    setIsChangingPass(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          newEmail
        })
      });

      if (res.ok) {
        addToast('success', 'Security credentials updated');
        setCurrentPassword('');
        setNewPassword('');
      } else {
        const data = await res.json();
        addToast('error', data.error || 'Failed to update password');
      }
    } catch (err) {
      addToast('error', 'Error updating password');
    } finally {
      setIsChangingPass(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <SettingsIcon className="w-6 h-6 text-blue-500" />
            {t('nav_settings')}
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Configure application defaults, Gemini AI models, scheduler policies, and security credentials.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Section 1: General & Localization Settings */}
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-5">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-bold text-[#fafafa]">General & Localization</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Application Name</label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Default Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              >
                <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Default Language</label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা (Bengali)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Gemini AI Settings */}
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-bold text-[#fafafa]">Gemini AI Configuration</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Gemini Model</label>
              <select
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              >
                <option value="gemini-3.7-flash">gemini-3.7-flash (Recommended, Ultra-Fast)</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro (Deep Analysis)</option>
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Default Caption Style / Tone</label>
              <select
                value={captionStyle}
                onChange={(e) => setCaptionStyle(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none"
              >
                <option value="engaging">Engaging & Viral Hooks</option>
                <option value="educational">Educational & Informative</option>
                <option value="humorous">Humorous & Casual</option>
                <option value="storytelling">Storytelling & Cinematic</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Background Scheduler & Retry Policy */}
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-5">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-[#fafafa]">Background Scheduler & Auto-Retry</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Max Auto-Retry Attempts</label>
              <input
                type="number"
                min="0"
                max="10"
                value={maxRetries}
                onChange={(e) => setMaxRetries(parseInt(e.target.value, 10))}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Retry Delay (Minutes)</label>
              <input
                type="number"
                min="1"
                max="60"
                value={retryDelayMinutes}
                onChange={(e) => setRetryDelayMinutes(parseInt(e.target.value, 10))}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSaveGeneralSettings}
              disabled={isSavingSettings}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-950/40 flex items-center gap-2 transition-all"
            >
              {isSavingSettings ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save All Settings
            </button>
          </div>
        </div>

        {/* Section 4: Google Drive Primary Storage */}
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-base font-bold text-[#fafafa]">Google Drive Video Storage</h2>
                <p className="text-xs text-[#a1a1aa]">Primary persistent storage for uploaded source short videos</p>
              </div>
            </div>
            {googleDrive?.isConnected ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-neutral-800 text-[#a1a1aa] border border-neutral-700">
                Local Fallback Active
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#09090b] border border-[#27272a] space-y-3 text-xs">
            <div className="flex justify-between items-center text-[#a1a1aa]">
              <span>Storage Mode:</span>
              <span className="font-mono text-[#fafafa]">
                {googleDrive?.isConnected ? 'Google Drive Cloud (Production)' : 'Local Server Storage (.data/uploads)'}
              </span>
            </div>
            {googleDrive?.accountEmail && (
              <div className="flex justify-between items-center text-[#a1a1aa]">
                <span>Account:</span>
                <span className="font-mono text-emerald-400 font-semibold">{googleDrive.accountEmail}</span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {googleDrive?.isConnected ? (
              <button
                onClick={async () => {
                  setIsUpdatingDrive(true);
                  await api.media.disconnectGoogleDrive();
                  await refreshGoogleDrive();
                  addToast('info', 'Google Drive Disconnected', 'App will store files in local server storage.');
                  setIsUpdatingDrive(false);
                }}
                disabled={isUpdatingDrive}
                className="px-4 py-2 rounded-xl bg-[#27272a] hover:bg-rose-950/60 text-[#a1a1aa] hover:text-rose-400 text-xs font-semibold"
              >
                Disconnect Drive
              </button>
            ) : (
              <button
                onClick={async () => {
                  setIsUpdatingDrive(true);
                  await api.media.connectGoogleDrive({
                    accountEmail: user?.email || 'Owner Google Drive'
                  });
                  await refreshGoogleDrive();
                  addToast('success', 'Google Drive Connected', 'Uploaded videos will now be stored in Google Drive.');
                  setIsUpdatingDrive(false);
                }}
                disabled={isUpdatingDrive}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2"
              >
                <HardDrive className="w-3.5 h-3.5" />
                Connect Google Drive
              </button>
            )}
          </div>
        </div>

        {/* Section 5: Security & Owner Credentials */}
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-5">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-rose-400" />
            <h2 className="text-base font-bold text-[#fafafa]">Owner Security & Password</h2>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#a1a1aa]">Owner Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#a1a1aa]">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-[#a1a1aa]">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isChangingPass || !currentPassword || !newPassword}
                className="px-5 py-2.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] disabled:opacity-50 text-[#fafafa] font-bold text-xs flex items-center gap-2 transition-colors"
              >
                {isChangingPass ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
