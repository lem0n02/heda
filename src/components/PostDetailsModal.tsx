import React, { useState, useEffect } from 'react';
import { 
  X, 
  Youtube, 
  Instagram, 
  Facebook, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  ExternalLink, 
  RotateCw, 
  FileEdit,
  ShieldCheck,
  HardDrive
} from 'lucide-react';
import { Post, PlatformType, PublishAttemptLog } from '../types';
import { api } from '../services/api';

interface PostDetailsModalProps {
  post: Post | null;
  onClose: () => void;
  onEdit?: (post: Post) => void;
  onRetry?: (postId: string, platform?: PlatformType) => void;
}

export const PostDetailsModal: React.FC<PostDetailsModalProps> = ({
  post,
  onClose,
  onEdit,
  onRetry
}) => {
  const [activePlatformTab, setActivePlatformTab] = useState<PlatformType | 'overview'>('overview');
  const [attempts, setAttempts] = useState<PublishAttemptLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);

  useEffect(() => {
    if (post) {
      setLoadingLogs(true);
      api.dashboard.getHistoryLogs(post.id)
        .then(res => {
          if (res.success && res.data) {
            setAttempts(res.data);
          }
        })
        .finally(() => setLoadingLogs(false));
    }
  }, [post]);

  if (!post) return null;

  const platforms = Object.keys(post.platforms) as PlatformType[];

  const getPlatformIcon = (plat: PlatformType) => {
    switch (plat) {
      case 'youtube':
        return <Youtube className="w-4 h-4 text-red-500" />;
      case 'instagram':
        return <Instagram className="w-4 h-4 text-pink-500" />;
      case 'facebook':
        return <Facebook className="w-4 h-4 text-blue-500" />;
      case 'tiktok':
        return <span className="w-4 h-4 font-bold text-[10px] bg-black text-white rounded flex items-center justify-center">TT</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" /> Published
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Clock className="w-3.5 h-3.5" /> Scheduled
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle className="w-3.5 h-3.5" /> Failed
          </span>
        );
      case 'partially_published':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle className="w-3.5 h-3.5" /> Partial
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-neutral-800 text-[#a1a1aa] border border-neutral-700">
            Draft
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-neutral-800 text-[#a1a1aa] border border-neutral-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        id="modal-post-details"
        className="bg-[#18181b] border border-[#27272a] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#27272a]">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-[#fafafa] truncate max-w-md">
              {post.title}
            </h2>
            {getStatusBadge(post.status)}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#71717a] hover:text-[#fafafa] hover:bg-[#27272a] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Main 2-column info */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left: Video preview & Storage Metadata */}
            <div className="md:col-span-5 space-y-4">
              <div className="aspect-[9/16] max-h-72 rounded-xl bg-black border border-[#27272a] overflow-hidden flex items-center justify-center mx-auto">
                {post.media?.storageUrl ? (
                  <video
                    src={post.media.storageUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#71717a]">No video preview</span>
                )}
              </div>

              {/* Video & Storage Details */}
              <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#a1a1aa]">
                  <span>Storage:</span>
                  <span className="font-mono text-[#fafafa] flex items-center gap-1">
                    {post.media?.isStoredInDrive ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <HardDrive className="w-3.5 h-3.5" /> Google Drive
                      </span>
                    ) : (
                      <span className="text-blue-400 flex items-center gap-1">
                        <HardDrive className="w-3.5 h-3.5" /> Server Disk
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#a1a1aa]">
                  <span>Duration:</span>
                  <span className="font-mono text-[#fafafa]">
                    {post.media?.duration ? `${Math.round(post.media.duration)}s` : 'Short'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#a1a1aa]">
                  <span>Ratio:</span>
                  <span className="font-mono text-[#fafafa]">
                    {post.media?.aspectRatio || '9:16'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#a1a1aa]">
                  <span>Created:</span>
                  <span className="font-mono text-[#fafafa]">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Platform Tabs & Details */}
            <div className="md:col-span-7 space-y-4">
              {/* Platform Filter Tabs */}
              <div className="flex items-center gap-2 border-b border-[#27272a] pb-3 overflow-x-auto">
                <button
                  onClick={() => setActivePlatformTab('overview')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    activePlatformTab === 'overview'
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#09090b] text-[#a1a1aa] hover:text-[#fafafa]'
                  }`}
                >
                  Overview
                </button>
                {platforms.map(plat => (
                  <button
                    key={plat}
                    onClick={() => setActivePlatformTab(plat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      activePlatformTab === plat
                        ? 'bg-[#27272a] text-[#fafafa] border border-[#3f3f46]'
                        : 'bg-[#09090b] text-[#a1a1aa] hover:text-[#fafafa]'
                    }`}
                  >
                    {getPlatformIcon(plat)}
                    <span className="capitalize">{plat}</span>
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              {activePlatformTab === 'overview' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#71717a]">
                      Target Platforms ({platforms.length})
                    </span>
                    <div className="grid grid-cols-1 gap-2.5">
                      {platforms.map(plat => {
                        const pData = post.platforms[plat];
                        return (
                          <div
                            key={plat}
                            className="bg-[#09090b] border border-[#27272a] rounded-xl p-3 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2.5">
                              {getPlatformIcon(plat)}
                              <div>
                                <h4 className="text-xs font-semibold text-[#fafafa] capitalize">
                                  {plat}
                                </h4>
                                <span className="text-[11px] text-[#71717a] font-mono">
                                  {pData?.scheduledAt ? new Date(pData.scheduledAt).toLocaleString() : 'Scheduled with global time'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {getStatusBadge(pData?.status || 'pending')}
                              {pData?.externalUrl && (
                                <a
                                  href={pData.externalUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 rounded-lg bg-[#18181b] hover:bg-[#27272a] text-blue-400 hover:text-blue-300"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {post.notes && (
                    <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-3 text-xs space-y-1">
                      <span className="text-[#71717a] font-mono uppercase">Notes / Instructions:</span>
                      <p className="text-[#fafafa]">{post.notes}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-4 space-y-3">
                  {(() => {
                    const pData = post.platforms[activePlatformTab];
                    if (!pData) return <p className="text-xs text-[#71717a]">Platform not configured.</p>;

                    return (
                      <>
                        <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
                          <div className="flex items-center gap-2">
                            {getPlatformIcon(activePlatformTab)}
                            <h4 className="text-xs font-bold text-[#fafafa] uppercase font-mono">
                              {activePlatformTab} Content
                            </h4>
                          </div>
                          {getStatusBadge(pData.status)}
                        </div>

                        {pData.title && (
                          <div>
                            <span className="text-[11px] font-mono text-[#71717a]">Title:</span>
                            <p className="text-xs font-semibold text-[#fafafa] mt-0.5">{pData.title}</p>
                          </div>
                        )}

                        {pData.description && (
                          <div>
                            <span className="text-[11px] font-mono text-[#71717a]">Description:</span>
                            <p className="text-xs text-[#d4d4d8] whitespace-pre-line mt-0.5">{pData.description}</p>
                          </div>
                        )}

                        {pData.caption && (
                          <div>
                            <span className="text-[11px] font-mono text-[#71717a]">Caption:</span>
                            <p className="text-xs text-[#d4d4d8] whitespace-pre-line mt-0.5">{pData.caption}</p>
                          </div>
                        )}

                        {pData.hashtags && pData.hashtags.length > 0 && (
                          <div>
                            <span className="text-[11px] font-mono text-[#71717a]">Hashtags:</span>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {pData.hashtags.map((tag, idx) => (
                                <span key={idx} className="text-[11px] font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {pData.errorMessage && (
                          <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                            <span className="font-bold">Error:</span> {pData.errorMessage}
                          </div>
                        )}

                        {pData.status === 'failed' && onRetry && (
                          <button
                            onClick={() => onRetry(post.id, activePlatformTab)}
                            className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            Retry {activePlatformTab.toUpperCase()}
                          </button>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Audit Logs Section */}
          <div className="border-t border-[#27272a] pt-4 space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#a1a1aa]">
              Publishing Audit Trail ({attempts.length})
            </h3>
            {attempts.length === 0 ? (
              <p className="text-xs text-[#71717a] italic">No publishing attempts executed yet.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {attempts.map(att => (
                  <div
                    key={att.id}
                    className="p-2.5 rounded-lg bg-[#09090b] border border-[#27272a] flex items-center justify-between text-xs font-mono"
                  >
                    <div className="flex items-center gap-2">
                      {att.status === 'success' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                      )}
                      <span className="font-bold text-[#fafafa] uppercase">{att.platform}</span>
                      <span className="text-[#71717a]">Attempt #{att.attemptNumber}</span>
                      {att.errorMessage && (
                        <span className="text-rose-400 truncate max-w-xs">- {att.errorMessage}</span>
                      )}
                    </div>
                    <span className="text-[#71717a]">
                      {new Date(att.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-[#27272a] bg-[#09090b] flex items-center justify-between">
          <div className="text-xs text-[#71717a] font-mono">
            ID: {post.id}
          </div>
          <div className="flex items-center gap-3">
            {onEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit(post);
                }}
                className="px-4 py-2 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa] flex items-center gap-1.5"
              >
                <FileEdit className="w-3.5 h-3.5" />
                Edit / Reschedule
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
