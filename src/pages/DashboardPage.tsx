import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Plus, 
  ArrowRight,
  Sparkles,
  Youtube, 
  Instagram, 
  Facebook, 
  ExternalLink,
  Activity,
  Send,
  FileEdit,
  Clock
} from 'lucide-react';
import { PlatformType, Post } from '../types';

export const DashboardPage: React.FC = () => {
  const { stats, posts, accounts, t, user, setCurrentTab, setEditingPost, addToast, refreshPosts, refreshStats } = useApp();

  const scheduledPosts = posts.filter(p => p.status === 'scheduled');
  const latestPost = posts[0] || null;

  const getPlatformAccount = (plat: PlatformType) => {
    return accounts.find(a => a.platform === plat);
  };

  const handlePublishNow = async (postId: string) => {
    try {
      addToast('info', 'Publishing triggered...', 'Sending to connected social platforms');
      const res = await fetch(`/api/posts/${postId}/publish-now`, { method: 'POST' });
      if (res.ok) {
        addToast('success', 'Publishing completed', 'Check status in post history');
        refreshPosts();
        refreshStats();
      } else {
        addToast('error', 'Publishing failed', 'Check account connection or API permissions');
      }
    } catch (e) {
      addToast('error', 'Error executing publish action');
    }
  };

  return (
    <div className="space-y-6">
      {/* Bento Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa]">
            SocialFlow Personal
          </h1>
          <p className="text-[#a1a1aa] text-sm mt-0.5">
            Welcome back, {user?.name || 'Owner'}
          </p>
        </div>

        <button
          id="btn-dashboard-create-post"
          onClick={() => {
            setEditingPost(null);
            setCurrentTab('create');
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-950/40 hover:scale-[1.01] active:scale-[0.99] text-sm self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          <span>Create New Post</span>
        </button>
      </div>

      {/* Main Bento Grid Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* ======================================================== */}
        {/* BENTO BLOCK 1: STATS ROW (8 Cols on Desktop) */}
        {/* ======================================================== */}
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
          
          {/* Stat 1: Scheduled */}
          <div 
            onClick={() => setCurrentTab('scheduled')}
            className="bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] rounded-2xl p-4 flex flex-col justify-center cursor-pointer transition-colors"
          >
            <span className="text-[#a1a1aa] text-xs font-mono uppercase tracking-wider mb-1">
              Scheduled
            </span>
            <span className="text-3xl font-bold font-mono text-[#fafafa]">
              {String(stats?.scheduledPostsCount ?? 0).padStart(2, '0')}
            </span>
          </div>

          {/* Stat 2: Published Today */}
          <div 
            onClick={() => setCurrentTab('history')}
            className="bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] rounded-2xl p-4 flex flex-col justify-center cursor-pointer transition-colors"
          >
            <span className="text-[#a1a1aa] text-xs font-mono uppercase tracking-wider mb-1">
              Published Today
            </span>
            <span className="text-3xl font-bold font-mono text-emerald-400">
              {String(stats?.publishedTodayCount ?? 0).padStart(2, '0')}
            </span>
          </div>

          {/* Stat 3: Total Published */}
          <div 
            onClick={() => setCurrentTab('history')}
            className="bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] rounded-2xl p-4 flex flex-col justify-center cursor-pointer transition-colors"
          >
            <span className="text-[#a1a1aa] text-xs font-mono uppercase tracking-wider mb-1">
              Total Published
            </span>
            <span className="text-3xl font-bold font-mono text-[#fafafa]">
              {String(stats?.totalPublishedCount ?? 0).padStart(2, '0')}
            </span>
          </div>

          {/* Stat 4: Failed */}
          <div 
            onClick={() => setCurrentTab('history')}
            className="bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] rounded-2xl p-4 flex flex-col justify-center cursor-pointer transition-colors"
          >
            <span className="text-[#a1a1aa] text-xs font-mono uppercase tracking-wider mb-1">
              Failed
            </span>
            <span className={`text-3xl font-bold font-mono ${stats?.failedPostsCount ? 'text-rose-500' : 'text-[#71717a]'}`}>
              {String(stats?.failedPostsCount ?? 0).padStart(2, '0')}
            </span>
          </div>

        </div>

        {/* ======================================================== */}
        {/* BENTO BLOCK 2: CONNECTED PLATFORMS (4 Cols on Desktop) */}
        {/* ======================================================== */}
        <div className="lg:col-span-4 lg:row-span-2 bg-[#18181b] border border-[#27272a] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-[#fafafa] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Connected Platforms
            </h3>
            <button
              onClick={() => setCurrentTab('accounts')}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium"
            >
              Manage
            </button>
          </div>

          <div className="space-y-3">
            {/* Instagram */}
            {(() => {
              const ig = getPlatformAccount('instagram');
              const isConn = ig?.isConnected ?? true;
              return (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#27272a]">
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-yellow-400 to-purple-600 mr-3 flex items-center justify-center text-[10px] font-bold italic text-white">
                      IG
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#fafafa]">Instagram</p>
                      <p className="text-[10px] text-[#a1a1aa] font-mono">{ig?.accountHandle || '@personal_owner'}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                    isConn ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-neutral-800 text-[#71717a]'
                  }`}>
                    {isConn ? 'Active' : 'Offline'}
                  </span>
                </div>
              );
            })()}

            {/* TikTok */}
            {(() => {
              const tt = getPlatformAccount('tiktok');
              const isConn = tt?.isConnected ?? true;
              return (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#27272a]">
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-black mr-3 flex items-center justify-center text-[10px] font-bold text-white border border-[#3f3f46]">
                      TT
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#fafafa]">TikTok</p>
                      <p className="text-[10px] text-[#a1a1aa] font-mono">{tt?.accountHandle || '@owner_daily'}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                    isConn ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-neutral-800 text-[#71717a]'
                  }`}>
                    {isConn ? 'Active' : 'Offline'}
                  </span>
                </div>
              );
            })()}

            {/* YouTube Shorts */}
            {(() => {
              const yt = getPlatformAccount('youtube');
              const isConn = yt?.isConnected ?? true;
              return (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#27272a]">
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-red-600 mr-3 flex items-center justify-center text-[10px] font-bold text-white">
                      YT
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#fafafa]">YouTube Shorts</p>
                      <p className="text-[10px] text-[#a1a1aa] font-mono">{yt?.accountName || 'Personal Channel'}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                    isConn ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-neutral-800 text-[#71717a]'
                  }`}>
                    {isConn ? 'Active' : 'Offline'}
                  </span>
                </div>
              );
            })()}

            {/* Facebook */}
            {(() => {
              const fb = getPlatformAccount('facebook');
              const isConn = fb?.isConnected ?? true;
              return (
                <div className={`flex items-center justify-between p-3 rounded-xl bg-[#27272a] ${!isConn ? 'opacity-70' : ''}`}>
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 mr-3 flex items-center justify-center text-[10px] font-bold text-white">
                      FB
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#fafafa]">Facebook</p>
                      <p className="text-[10px] text-[#a1a1aa] font-mono">{fb?.accountName || 'Page Reels'}</p>
                    </div>
                  </div>
                  {isConn ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Active
                    </span>
                  ) : (
                    <button
                      onClick={() => setCurrentTab('accounts')}
                      className="text-[10px] font-medium text-blue-400 underline"
                    >
                      Connect
                    </button>
                  )}
                </div>
              );
            })()}

          </div>
        </div>

        {/* ======================================================== */}
        {/* BENTO BLOCK 3: LATEST POST ACTIVITY & GEMINI INSIGHT (8 Cols) */}
        {/* ======================================================== */}
        <div className="lg:col-span-8 bg-[#18181b] border border-[#27272a] rounded-2xl overflow-hidden flex flex-col">
          {/* Header Bar */}
          <div className="px-6 py-4 border-b border-[#27272a] flex justify-between items-center bg-[#1c1c1f]">
            <h3 className="font-semibold text-sm flex items-center text-[#fafafa]">
              <span className="w-2 h-2 rounded-full bg-blue-500 mr-2 animate-pulse"></span>
              Latest Post Activity
            </h3>
            <span className="text-xs text-blue-400 font-medium font-mono">
              {latestPost ? `Status: ${latestPost.status.toUpperCase()}` : 'System Standby'}
            </span>
          </div>

          <div className="p-6 flex-1 flex flex-col md:flex-row gap-6">
            {/* 9:16 Video Preview Frame */}
            <div className="w-full md:w-1/3 aspect-[9/16] bg-black rounded-xl relative overflow-hidden flex items-center justify-center border border-[#3f3f46] shrink-0 max-h-[300px]">
              {latestPost?.media?.previewFrameUrl ? (
                <img
                  src={latestPost.media.previewFrameUrl}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-4">
                  <div className="w-10 h-10 rounded-xl bg-[#27272a] text-blue-400 flex items-center justify-center mx-auto mb-2">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-[#a1a1aa] font-mono">Vertical Video</p>
                  <p className="text-[10px] text-[#71717a] font-mono">9:16 Aspect</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80 pointer-events-none"></div>
              <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded text-[10px] font-mono text-white">
                {latestPost?.media?.duration ? `${Math.round(latestPost.media.duration)}s` : '00:30'}
              </div>
              <div className="absolute bottom-3 left-3 right-3 text-left">
                <p className="text-xs font-semibold text-white truncate">
                  {latestPost?.title || 'No active post'}
                </p>
                <p className="text-[10px] text-[#a1a1aa] font-mono">
                  {latestPost?.media?.aspectRatio || '1080x1920 • 9:16'}
                </p>
              </div>
            </div>

            {/* AI Insights & Platform Tasks */}
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                {/* Gemini Insight Callout Box */}
                <div className="p-4 bg-[#27272a] rounded-xl border-l-4 border-blue-500">
                  <p className="text-xs text-[#a1a1aa] mb-1 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    Gemini AI Multimodal Intelligence
                  </p>
                  <p className="text-xs text-[#fafafa] italic leading-relaxed">
                    {latestPost?.notes
                      ? `"${latestPost.notes}"`
                      : '"SocialFlow automatically crafts platform-specific hooks for TikTok, SEO-optimized keywords for YouTube Shorts, and engaging visual captions for Instagram Reels."'}
                  </p>
                </div>

                {/* Platform Tasks checklist */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-[#71717a] font-bold font-mono">
                    <span>Platform Tasks</span>
                    <span>Status</span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#27272a] text-xs">
                    <div className="flex items-center">
                      <div className="w-5 h-5 rounded-md bg-red-600/20 text-red-500 mr-2 flex items-center justify-center text-[8px] font-bold">YT</div>
                      YouTube Shorts Title & Tags
                    </div>
                    <span className="text-emerald-400 font-mono text-xs">Ready</span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-[#27272a] text-xs">
                    <div className="flex items-center">
                      <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-yellow-400 to-purple-600 mr-2 flex items-center justify-center text-[8px] text-white font-bold">IG</div>
                      Instagram Reel Caption & Tags
                    </div>
                    <span className="text-emerald-400 font-mono text-xs">Ready</span>
                  </div>

                  <div className="flex items-center justify-between py-2 text-xs">
                    <div className="flex items-center">
                      <div className="w-5 h-5 rounded-md bg-black mr-2 flex items-center justify-center text-[8px] text-white border border-[#3f3f46] font-bold">TT</div>
                      TikTok Viral Hooks
                    </div>
                    <span className="text-blue-400 font-mono text-xs">Ready</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-2">
                {latestPost && (
                  <>
                    <button
                      onClick={() => {
                        setEditingPost(latestPost);
                        setCurrentTab('create');
                      }}
                      className="px-4 py-2 bg-[#27272a] hover:bg-[#3f3f46] rounded-xl text-xs font-semibold text-[#fafafa] transition-colors"
                    >
                      Edit Content
                    </button>
                    <button
                      onClick={() => handlePublishNow(latestPost.id)}
                      className="px-4 py-2 bg-white text-black font-semibold rounded-xl text-xs hover:bg-gray-200 transition-colors flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Publish Now
                    </button>
                  </>
                )}
                {!latestPost && (
                  <button
                    onClick={() => setCurrentTab('create')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs transition-colors"
                  >
                    Start First Post
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* BENTO BLOCK 4: QUEUE TIMELINE (4 Cols) */}
        {/* ======================================================== */}
        <div className="lg:col-span-4 bg-[#18181b] border border-[#27272a] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm text-[#fafafa]">Queue Timeline</h3>
              <button
                onClick={() => setCurrentTab('scheduled')}
                className="text-xs text-[#a1a1aa] hover:text-white"
              >
                View all
              </button>
            </div>

            {scheduledPosts.length === 0 ? (
              <p className="text-xs text-[#71717a] py-4 italic">No scheduled posts queued.</p>
            ) : (
              <div className="space-y-4 relative">
                <div className="absolute left-[7px] top-2 bottom-0 w-px bg-[#27272a]"></div>
                
                {scheduledPosts.slice(0, 3).map((sp, i) => {
                  const targetPlatforms = Object.keys(sp.platforms) as PlatformType[];
                  const dateStr = sp.globalScheduledAt ? new Date(sp.globalScheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Custom';

                  return (
                    <div key={sp.id} className="relative pl-6 flex items-start space-x-3">
                      <div className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-4 border-[#18181b] ${
                        i === 0 ? 'bg-blue-500' : 'bg-[#3f3f46]'
                      }`}></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#fafafa] truncate">{sp.title}</p>
                        <p className="text-[10px] text-[#a1a1aa] font-mono">
                          {sp.globalScheduledAt ? new Date(sp.globalScheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Soon'} • {dateStr}
                        </p>
                        <div className="flex mt-1.5 space-x-1">
                          {targetPlatforms.map(plat => (
                            <span key={plat} className="w-4 h-4 rounded-full bg-[#27272a] text-[7px] font-bold flex items-center justify-center text-[#fafafa]">
                              {plat.slice(0, 2).toUpperCase()}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Engine Heartbeat */}
          <div className="mt-4 pt-4 border-t border-[#27272a] flex items-center justify-between text-xs font-mono text-[#a1a1aa]">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Worker Active
            </span>
            <span className="text-[10px] text-[#71717a]">15s Heartbeat</span>
          </div>
        </div>

      </div>
    </div>
  );
};
