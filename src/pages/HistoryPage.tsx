import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  History as HistoryIcon, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  RotateCw, 
  ExternalLink, 
  Clock, 
  Search,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { PlatformType, Post } from '../types';

export const HistoryPage: React.FC = () => {
  const { posts, refreshPosts, refreshStats, addToast, setCurrentTab, setEditingPost } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  const historyPosts = posts.filter(
    p => p.status === 'published' || p.status === 'partially_published' || p.status === 'failed' || p.status === 'cancelled'
  );

  const filteredPosts = historyPosts.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = filterPlatform === 'all' || Object.keys(p.platforms).includes(filterPlatform);
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchesSearch && matchesPlatform && matchesStatus;
  });

  const handleRetryFailed = async (postId: string) => {
    try {
      addToast('info', 'Retrying failed platforms...');
      const res = await fetch(`/api/posts/${postId}/retry`, { method: 'POST' });
      if (res.ok) {
        addToast('success', 'Retry executed', 'Check updated status in history');
        refreshPosts();
        refreshStats();
      }
    } catch (e) {
      addToast('error', 'Error retrying post');
    }
  };

  const getStatusBadge = (status: Post['status']) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" /> Published
          </span>
        );
      case 'partially_published':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3.5 h-3.5" /> Partial
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-neutral-800 text-[#a1a1aa] border border-neutral-700">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <HistoryIcon className="w-6 h-6 text-blue-500" />
            Publishing History & Logs
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Audit logs, platform responses, published links, and error diagnostics for all video drops.
          </p>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 flex items-center gap-3 bg-[#18181b] border border-[#27272a] p-2.5 rounded-xl">
          <Search className="w-4 h-4 text-[#71717a] ml-1" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by post title..."
            className="bg-transparent border-none outline-none text-xs text-[#fafafa] w-full placeholder-[#71717a]"
          />
        </div>

        <select
          value={filterPlatform}
          onChange={(e) => setFilterPlatform(e.target.value)}
          className="p-2.5 rounded-xl bg-[#18181b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
        >
          <option value="all">All Platforms</option>
          <option value="youtube">YouTube Shorts</option>
          <option value="instagram">Instagram Reels</option>
          <option value="facebook">Facebook Reels</option>
          <option value="tiktok">TikTok</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="p-2.5 rounded-xl bg-[#18181b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="partially_published">Partially Published</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* History Items Bento */}
      {filteredPosts.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#18181b]/50 border border-dashed border-[#27272a] text-center space-y-3">
          <HistoryIcon className="w-8 h-8 text-[#71717a] mx-auto" />
          <p className="text-sm font-medium text-[#a1a1aa]">
            No historical records match your filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map(post => {
            const isExpanded = expandedPostId === post.id;
            const targetPlatforms = Object.keys(post.platforms) as PlatformType[];
            const hasFailures = Object.values(post.platforms).some((p: any) => p?.status === 'failed');

            return (
              <div
                key={post.id}
                className="rounded-2xl bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] transition-all overflow-hidden"
              >
                <div className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  
                  {/* Left info */}
                  <div className="flex items-center gap-4 min-w-0">
                    {post.media?.previewFrameUrl ? (
                      <img
                        src={post.media.previewFrameUrl}
                        alt="video"
                        className="w-14 h-14 rounded-xl object-cover bg-black border border-[#27272a] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#09090b] flex items-center justify-center text-[#71717a] shrink-0 font-mono text-xs border border-[#27272a]">
                        9:16
                      </div>
                    )}

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-sm text-[#fafafa] truncate">
                          {post.title}
                        </h3>
                        {getStatusBadge(post.status)}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#a1a1aa] font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-blue-400" />
                          {new Date(post.updatedAt).toLocaleString()}
                        </span>
                        <span>•</span>
                        <span>{targetPlatforms.length} platform{targetPlatforms.length > 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right actions */}
                  <div className="flex items-center gap-2 self-end md:self-center">
                    {hasFailures && (
                      <button
                        onClick={() => handleRetryFailed(post.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/60 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <RotateCw className="w-3 h-3" />
                        Retry Failed
                      </button>
                    )}

                    <button
                      onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'View Audit Details'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details Bento Drawer */}
                {isExpanded && (
                  <div className="p-5 bg-[#09090b] border-t border-[#27272a] space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#a1a1aa] font-mono">
                      Per-Platform Distribution Logs
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {targetPlatforms.map(plat => {
                        const pData = post.platforms[plat];
                        if (!pData) return null;

                        return (
                          <div
                            key={plat}
                            className="p-3.5 rounded-xl bg-[#18181b] border border-[#27272a] space-y-2 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#fafafa] capitalize flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                {plat}
                              </span>
                              <span className={`font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                                pData.status === 'published' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                pData.status === 'failed' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                'bg-neutral-800 text-[#a1a1aa]'
                              }`}>
                                {pData.status}
                              </span>
                            </div>

                            {pData.publishedUrl && (
                              <a
                                href={pData.publishedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-400 hover:text-blue-300 font-mono text-[11px] flex items-center gap-1 truncate"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate">{pData.publishedUrl}</span>
                              </a>
                            )}

                            {pData.errorMessage && (
                              <div className="p-2 rounded-lg bg-rose-950/40 border border-rose-800/40 text-rose-300 text-[11px] font-mono">
                                Error: {pData.errorMessage}
                              </div>
                            )}

                            {pData.publishedAt && (
                              <p className="text-[10px] text-[#71717a] font-mono">
                                Published: {new Date(pData.publishedAt).toLocaleString()}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
