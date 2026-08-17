import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Share2, 
  Youtube, 
  Instagram, 
  Facebook, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Key, 
  ExternalLink,
  ShieldCheck,
  Unlink
} from 'lucide-react';
import { PlatformType, ConnectedAccount } from '../types';

export const ConnectedAccountsPage: React.FC = () => {
  const { accounts, refreshAccounts, addToast, t } = useApp();
  const [testingPlatform, setTestingPlatform] = useState<PlatformType | null>(null);
  const [connectingPlatform, setConnectingPlatform] = useState<PlatformType | null>(null);
  const [activeTab, setActiveTab] = useState<'status' | 'credentials'>('status');

  // Credential input state
  const [selectedCredPlatform, setSelectedCredPlatform] = useState<PlatformType>('youtube');
  const [credClientId, setCredClientId] = useState('');
  const [credClientSecret, setCredClientSecret] = useState('');
  const [credAccessToken, setCredAccessToken] = useState('');
  const [credPageId, setCredPageId] = useState('');
  const [isSavingCreds, setIsSavingCreds] = useState(false);

  const getPlatformAccount = (platform: PlatformType): ConnectedAccount | undefined => {
    return accounts.find(a => a.platform === platform);
  };

  const handleTestConnection = async (platform: PlatformType) => {
    setTestingPlatform(platform);
    try {
      const res = await fetch(`/api/accounts/${platform}/test`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast('success', `${platform.toUpperCase()} Test Successful`, data.message || 'API connection verified');
        refreshAccounts();
      } else {
        addToast('error', `${platform.toUpperCase()} Test Failed`, data.error || 'Check API credentials');
      }
    } catch (e) {
      addToast('error', 'Test connection request failed');
    } finally {
      setTestingPlatform(null);
    }
  };

  const handleDisconnect = async (platform: PlatformType) => {
    if (!confirm(`Disconnect ${platform.toUpperCase()} account?`)) return;
    try {
      const res = await fetch(`/api/accounts/${platform}/disconnect`, { method: 'POST' });
      if (res.ok) {
        addToast('success', `Disconnected ${platform.toUpperCase()}`);
        refreshAccounts();
      }
    } catch (e) {
      addToast('error', 'Failed to disconnect');
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCreds(true);
    try {
      const res = await fetch(`/api/accounts/${selectedCredPlatform}/credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: credClientId,
          clientSecret: credClientSecret,
          accessToken: credAccessToken,
          pageId: credPageId
        })
      });

      if (res.ok) {
        addToast('success', 'Credentials saved & encrypted');
        setCredClientId('');
        setCredClientSecret('');
        setCredAccessToken('');
        setCredPageId('');
        refreshAccounts();
      } else {
        addToast('error', 'Failed to save credentials');
      }
    } catch (e) {
      addToast('error', 'Error updating credentials');
    } finally {
      setIsSavingCreds(false);
    }
  };

  const platforms: {
    id: PlatformType;
    name: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    docUrl: string;
  }[] = [
    {
      id: 'youtube',
      name: 'YouTube Shorts',
      description: 'Publishes vertical shorts directly into your YouTube channel with custom titles, descriptions, and hashtags.',
      icon: <Youtube className="w-5 h-5 text-white" />,
      color: 'bg-red-600',
      docUrl: 'https://developers.google.com/youtube/v3'
    },
    {
      id: 'instagram',
      name: 'Instagram Reels',
      description: 'Uploads and publishes video reels directly to your Instagram Creator or Professional Business account.',
      icon: <Instagram className="w-5 h-5 text-white" />,
      color: 'bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600',
      docUrl: 'https://developers.facebook.com/docs/instagram-api'
    },
    {
      id: 'facebook',
      name: 'Facebook Reels',
      description: 'Publishes video reels directly to your managed Facebook Page feed and reels gallery.',
      icon: <Facebook className="w-5 h-5 text-white" />,
      color: 'bg-blue-600',
      docUrl: 'https://developers.facebook.com/docs/video-api'
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      description: 'Distributes vertical short videos directly into your personal or creator TikTok profile.',
      icon: <span className="w-5 h-5 font-bold text-xs flex items-center justify-center text-white">TT</span>,
      color: 'bg-black border border-[#3f3f46]',
      docUrl: 'https://developers.tiktok.com'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <Share2 className="w-6 h-6 text-blue-500" />
            Connected Accounts & APIs
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Manage single-owner social accounts, official OAuth connections, and API developer credentials.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl bg-[#18181b] p-1 border border-[#27272a] self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('status')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'status' ? 'bg-[#27272a] text-white shadow-sm' : 'text-[#a1a1aa] hover:text-white'
            }`}
          >
            Accounts Status
          </button>
          <button
            onClick={() => setActiveTab('credentials')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'credentials' ? 'bg-[#27272a] text-white shadow-sm' : 'text-[#a1a1aa] hover:text-white'
            }`}
          >
            Custom API Keys & OAuth
          </button>
        </div>
      </div>

      {activeTab === 'status' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {platforms.map(plat => {
            const acc = getPlatformAccount(plat.id);
            const isConnected = acc?.isConnected ?? true;
            const isTesting = testingPlatform === plat.id;

            return (
              <div
                key={plat.id}
                className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] transition-all flex flex-col justify-between space-y-5 shadow-sm"
              >
                <div className="space-y-4">
                  {/* Top row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-md ${plat.color}`}>
                        {plat.icon}
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-[#fafafa]">{plat.name}</h3>
                        <p className="text-xs text-[#a1a1aa] font-mono">{acc?.accountHandle || '@owner_account'}</p>
                      </div>
                    </div>

                    <span className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full ${
                      isConnected
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-neutral-800 text-[#a1a1aa] border border-neutral-700'
                    }`}>
                      {isConnected ? 'Active & Ready' : 'Disconnected'}
                    </span>
                  </div>

                  <p className="text-xs text-[#a1a1aa] leading-relaxed">
                    {plat.description}
                  </p>

                  <div className="p-3 rounded-xl bg-[#09090b] border border-[#27272a] text-xs font-mono space-y-1">
                    <div className="flex justify-between text-[#71717a]">
                      <span>Account Name:</span>
                      <span className="text-[#fafafa] font-semibold">{acc?.accountName || 'Primary Owner'}</span>
                    </div>
                    <div className="flex justify-between text-[#71717a]">
                      <span>Publishing Mode:</span>
                      <span className="text-blue-400 font-semibold">Direct API Sandbox / Live</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-[#27272a]">
                  <a
                    href={plat.docUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#71717a] hover:text-[#a1a1aa] flex items-center gap-1 font-mono"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>API Docs</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTestConnection(plat.id)}
                      disabled={isTesting}
                      className="px-3 py-1.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      {isTesting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <ShieldCheck className="w-3 h-3 text-emerald-400" />}
                      <span>Test API</span>
                    </button>

                    {isConnected ? (
                      <button
                        onClick={() => handleDisconnect(plat.id)}
                        className="p-1.5 rounded-xl bg-[#27272a] hover:bg-rose-950/60 text-[#a1a1aa] hover:text-rose-400 transition-colors"
                        title="Disconnect"
                      >
                        <Unlink className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleTestConnection(plat.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                      >
                        Connect
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Credentials Management Tab */
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-6 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <Key className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[#fafafa]">Configure Developer OAuth & Secrets</h2>
              <p className="text-xs text-[#a1a1aa] mt-0.5">
                Saved credentials are encrypted locally on the server for automated background token renewals.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveCredentials} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Select Platform</label>
              <select
                value={selectedCredPlatform}
                onChange={(e) => setSelectedCredPlatform(e.target.value as PlatformType)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              >
                <option value="youtube">YouTube Shorts (Google Cloud Console OAuth)</option>
                <option value="instagram">Instagram Reels (Meta Graph API)</option>
                <option value="facebook">Facebook Page (Meta App ID & Secret)</option>
                <option value="tiktok">TikTok (TikTok for Developers App)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Client ID / App ID</label>
              <input
                type="text"
                value={credClientId}
                onChange={(e) => setCredClientId(e.target.value)}
                placeholder="e.g. 123456789.apps.googleusercontent.com"
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Client Secret / App Secret</label>
              <input
                type="password"
                value={credClientSecret}
                onChange={(e) => setCredClientSecret(e.target.value)}
                placeholder="Enter client secret"
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#a1a1aa]">Long-Lived Access Token / User Token (Optional)</label>
              <input
                type="password"
                value={credAccessToken}
                onChange={(e) => setCredAccessToken(e.target.value)}
                placeholder="Optional manual token"
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              />
            </div>

            {selectedCredPlatform === 'facebook' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#a1a1aa]">Facebook Page ID</label>
                <input
                  type="text"
                  value={credPageId}
                  onChange={(e) => setCredPageId(e.target.value)}
                  placeholder="e.g. 1092837465019"
                  className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                />
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSavingCreds}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-950/40"
              >
                {isSavingCreds ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                Save & Encrypt Credentials
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
