import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  CalendarClock, 
  Trash2, 
  FileEdit, 
  Send, 
  XCircle, 
  Youtube, 
  Instagram, 
  Facebook, 
  Clock, 
  Calendar,
  Search
} from 'lucide-react';
import { PlatformType, Post } from '../types';

export const ScheduledPage: React.FC = () => {
  const { posts, t, refreshPosts, refreshStats, addToast, setCurrentTab, setEditingPost, setViewingPost } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [reschedulePost, setReschedulePost] = useState<Post | null>(null);
  const [newRescheduleDate, setNewRescheduleDate] = useState<string>('');

  const scheduledList = posts.filter(p => p.status === 'scheduled');
  const filteredList = scheduledList.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    Object.keys(p.platforms).some(plat => plat.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getPlatformIcon = (plat: PlatformType) => {
    switch (plat) {
      case 'youtube':
        return <Youtube className="w-4 h-4 text-red-500" />;
      case 'instagram':
        return <Instagram className="w-4 h-4 text-pink-500" />;
      case 'facebook':
        return <Facebook className="w-4 h-4 text-blue-500" />;
      case 'tiktok':
        return <span className="w-4 h-4 font-bold text-xs bg-black text-white rounded flex items-center justify-center">TT</span>;
    }
  };

  const handleCancelPost = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this scheduled post?')) return;
    try {
      const res = await fetch(`/api/posts/${id}/cancel`, { method: 'POST' });
      if (res.ok) {
        addToast('success', 'Scheduled post cancelled');
        refreshPosts();
        refreshStats();
      }
    } catch (e) {
      addToast('error', 'Failed to cancel post');
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm('Permanently delete this scheduled post?')) return;
    try {
      const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        addToast('success', 'Post deleted');
        refreshPosts();
        refreshStats();
      }
    } catch (e) {
      addToast('error', 'Failed to delete post');
    }
  };

  const handlePublishNow = async (id: string) => {
    try {
      addToast('info', 'Publishing triggered immediately...');
      const res = await fetch(`/api/posts/${id}/publish-now`, { method: 'POST' });
      if (res.ok) {
        addToast('success', 'Publishing completed', 'Review status in History');
        refreshPosts();
        refreshStats();
      }
    } catch (e) {
      addToast('error', 'Error publishing post');
    }
  };

  const handleSaveReschedule = async () => {
    if (!reschedulePost || !newRescheduleDate) return;
    try {
      const res = await fetch(`/api/posts/${reschedulePost.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          globalScheduledAt: new Date(newRescheduleDate).toISOString()
        })
      });
      if (res.ok) {
        addToast('success', 'Post rescheduled successfully');
        setReschedulePost(null);
        refreshPosts();
        refreshStats();
      }
    } catch (e) {
      addToast('error', 'Failed to reschedule post');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <CalendarClock className="w-6 h-6 text-blue-500" />
            Scheduled Posts
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Automated server-side publishing queue. Posts trigger automatically at the exact scheduled timestamp.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingPost(null);
            setCurrentTab('create');
          }}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-lg shadow-blue-950/40 transition-all"
        >
          Create New Post
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 bg-[#18181b] border border-[#27272a] p-2.5 rounded-xl max-w-md">
        <Search className="w-4 h-4 text-[#71717a] ml-1" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter scheduled posts by title or platform..."
          className="bg-transparent border-none outline-none text-xs text-[#fafafa] w-full placeholder-[#71717a]"
        />
      </div>

      {/* Bento Posts List */}
      {filteredList.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#18181b]/50 border border-dashed border-[#27272a] text-center space-y-3">
          <CalendarClock className="w-8 h-8 text-[#71717a] mx-auto" />
          <p className="text-sm font-medium text-[#a1a1aa]">
            {searchQuery ? 'No scheduled posts matching your filter.' : 'No posts currently scheduled.'}
          </p>
          <button
            onClick={() => setCurrentTab('create')}
            className="px-4 py-2 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa]"
          >
            Create New Post
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredList.map(post => {
            const targetPlatforms = Object.keys(post.platforms) as PlatformType[];
            const targetDate = post.globalScheduledAt ? new Date(post.globalScheduledAt) : null;
            const formattedTime = targetDate ? targetDate.toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) : 'Custom Timestamps';

            return (
              <div
                key={post.id}
                className="p-4 rounded-2xl bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                {/* Media & Details */}
                <div className="flex items-center gap-4 min-w-0">
                  {post.media?.previewFrameUrl ? (
                    <img
                      src={post.media.previewFrameUrl}
                      alt="video"
                      className="w-16 h-16 rounded-xl object-cover bg-black border border-[#27272a] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#09090b] flex items-center justify-center text-[#71717a] shrink-0 font-mono text-xs border border-[#27272a]">
                      9:16
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <p className="font-semibold text-sm text-[#fafafa] truncate">
                      {post.title}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-[#a1a1aa] font-mono">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span>{formattedTime}</span>
                      <span className="text-[#71717a]">({post.timezone})</span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      {targetPlatforms.map(plat => (
                        <span key={plat} className="p-1 rounded bg-[#27272a] border border-[#3f3f46]/50" title={plat}>
                          {getPlatformIcon(plat)}
                        </span>
                      ))}
                      <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-blue-950/70 text-blue-400 border border-blue-800/50 font-mono font-semibold uppercase">
                        {post.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 self-end md:self-center">
                  <button
                    onClick={() => setViewingPost(post)}
                    className="px-3 py-1.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-blue-400 border border-[#3f3f46] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    View Details
                  </button>

                  <button
                    onClick={() => handlePublishNow(post.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa] border border-[#3f3f46] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3 h-3 text-blue-400" />
                    Publish Now
                  </button>

                  <button
                    onClick={() => {
                      setReschedulePost(post);
                      setNewRescheduleDate(post.globalScheduledAt ? new Date(post.globalScheduledAt).toISOString().slice(0, 16) : '');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Calendar className="w-3 h-3 text-[#a1a1aa]" />
                    Reschedule
                  </button>

                  <button
                    onClick={() => {
                      setEditingPost(post);
                      setCurrentTab('create');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <FileEdit className="w-3 h-3 text-[#a1a1aa]" />
                    Edit
                  </button>

                  <button
                    onClick={() => handleCancelPost(post.id)}
                    className="p-2 rounded-xl bg-[#27272a] hover:bg-amber-950/60 text-[#a1a1aa] hover:text-amber-400 transition-colors"
                    title="Cancel"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeletePost(post.id)}
                    className="p-2 rounded-xl bg-[#27272a] hover:bg-rose-950/60 text-[#a1a1aa] hover:text-rose-400 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule Modal */}
      {reschedulePost && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-[#fafafa] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              Reschedule Post
            </h3>
            <p className="text-xs text-[#a1a1aa] truncate">
              {reschedulePost.title}
            </p>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#fafafa]">New Publish Date & Time</label>
              <input
                type="datetime-local"
                value={newRescheduleDate}
                onChange={(e) => setNewRescheduleDate(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setReschedulePost(null)}
                className="px-4 py-2 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#a1a1aa]"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveReschedule}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
              >
                Save New Time
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
