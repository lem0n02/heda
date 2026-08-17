import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileEdit, 
  Trash2, 
  ArrowRight, 
  Sparkles, 
  Clock, 
  Plus
} from 'lucide-react';
import { PlatformType } from '../types';

export const DraftsPage: React.FC = () => {
  const { posts, refreshPosts, refreshStats, addToast, setCurrentTab, setEditingPost } = useApp();

  const drafts = posts.filter(p => p.status === 'draft');

  const handleDeleteDraft = async (id: string) => {
    if (!confirm('Delete this draft?')) return;
    try {
      const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        addToast('success', 'Draft deleted');
        refreshPosts();
        refreshStats();
      }
    } catch (e) {
      addToast('error', 'Error deleting draft');
    }
  };

  const handleResumeEditing = (post: any) => {
    setEditingPost(post);
    setCurrentTab('create');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <FileEdit className="w-6 h-6 text-blue-500" />
            Drafts & Works in Progress
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Saved videos and generated captions waiting for review, timing adjustment, or scheduling.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingPost(null);
            setCurrentTab('create');
          }}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-lg shadow-blue-950/40 transition-all flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Post</span>
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#18181b]/50 border border-dashed border-[#27272a] text-center space-y-3">
          <FileEdit className="w-8 h-8 text-[#71717a] mx-auto" />
          <p className="text-sm font-medium text-[#a1a1aa]">
            No saved drafts in your workspace.
          </p>
          <button
            onClick={() => setCurrentTab('create')}
            className="px-4 py-2 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa]"
          >
            Create Your First Post
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {drafts.map(draft => {
            const targetPlatforms = Object.keys(draft.platforms) as PlatformType[];
            const updatedDate = new Date(draft.updatedAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric'
            });

            return (
              <div
                key={draft.id}
                className="p-5 rounded-2xl bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider font-mono font-semibold px-2 py-0.5 rounded-full bg-[#27272a] text-[#a1a1aa] border border-[#3f3f46]">
                      Draft
                    </span>
                    <span className="text-xs text-[#71717a] font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {updatedDate}
                    </span>
                  </div>

                  <div className="flex gap-3 items-center">
                    {draft.media?.previewFrameUrl ? (
                      <img
                        src={draft.media.previewFrameUrl}
                        alt="thumb"
                        className="w-12 h-12 rounded-xl object-cover bg-black border border-[#27272a] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#09090b] flex items-center justify-center text-[#71717a] font-mono text-[10px] border border-[#27272a] shrink-0">
                        9:16
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#fafafa] truncate">
                        {draft.title}
                      </h3>
                      <p className="text-[11px] text-[#a1a1aa] truncate mt-0.5">
                        {draft.notes || 'No custom notes'}
                      </p>
                    </div>
                  </div>

                  {/* Platforms */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {targetPlatforms.map(plat => (
                      <span key={plat} className="text-[10px] font-mono capitalize px-2 py-0.5 rounded-md bg-[#27272a] text-[#fafafa]">
                        {plat}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#27272a]">
                  <button
                    onClick={() => handleDeleteDraft(draft.id)}
                    className="p-2 rounded-xl bg-[#27272a] hover:bg-rose-950/60 text-[#a1a1aa] hover:text-rose-400 transition-colors"
                    title="Delete Draft"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleResumeEditing(draft)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-blue-950/40 transition-all"
                  >
                    <span>Resume</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
