import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Upload, 
  Sparkles, 
  RefreshCw, 
  Check, 
  Calendar, 
  Clock, 
  Youtube, 
  Instagram, 
  Facebook, 
  Trash2, 
  FileEdit, 
  Save, 
  Send
} from 'lucide-react';
import { PlatformType, Post, PlatformContentData } from '../types';

export const CreatePostPage: React.FC = () => {
  const { 
    t, 
    accounts, 
    settings, 
    addToast, 
    setCurrentTab, 
    refreshPosts, 
    refreshStats,
    editingPost,
    setEditingPost
  } = useApp();

  // Video State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [videoWidth, setVideoWidth] = useState<number | null>(null);
  const [videoHeight, setVideoHeight] = useState<number | null>(null);
  const [aspectRatio, setAspectRatio] = useState<string>('9:16');
  const [previewFrameBase64, setPreviewFrameBase64] = useState<string | null>(null);
  const [framesBase64, setFramesBase64] = useState<string[]>([]);
  const [videoAnalysis, setVideoAnalysis] = useState<{
    summary?: string;
    main_subject?: string;
    main_action?: string;
    emotion?: string;
    tone?: string;
    strongest_moment?: string;
    audience?: string;
  } | null>(null);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState<boolean>(false);
  const [storageProvider, setStorageProvider] = useState<'vercel_blob' | 'google_drive' | 'local' | null>(null);
  const [isStoredInDrive, setIsStoredInDrive] = useState<boolean>(false);
  const [storageMessage, setStorageMessage] = useState<string | null>(null);
  const [videoContextNotes, setVideoContextNotes] = useState<string>('');

  // AI Generation State
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiLoadingPhase, setAiLoadingPhase] = useState<string>('');

  // Platform Content State
  const [youtubeContent, setYoutubeContent] = useState<PlatformContentData>({
    title: '',
    description: '',
    hashtags: ['#shorts', '#viral'],
    status: 'scheduled'
  });
  const [instagramContent, setInstagramContent] = useState<PlatformContentData>({
    caption: '',
    hashtags: ['#reels', '#trending', '#explore'],
    status: 'scheduled'
  });
  const [facebookContent, setFacebookContent] = useState<PlatformContentData>({
    caption: '',
    hashtags: ['#facebookreels', '#viral'],
    status: 'scheduled'
  });
  const [tiktokContent, setTiktokContent] = useState<PlatformContentData>({
    caption: '',
    hashtags: ['#fyp', '#foryou', '#viral'],
    status: 'scheduled'
  });

  // Selected Platforms
  const [selectedPlatforms, setSelectedPlatforms] = useState<Record<PlatformType, boolean>>({
    youtube: true,
    instagram: true,
    facebook: true,
    tiktok: true
  });

  // Scheduling State
  const [schedulingMode, setSchedulingMode] = useState<'same_time' | 'custom_time'>('same_time');
  const [globalDate, setGlobalDate] = useState<string>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [customDates, setCustomDates] = useState<Record<PlatformType, string>>({
    youtube: new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 16),
    instagram: new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 16),
    facebook: new Date(Date.now() + 2.25 * 3600 * 1000).toISOString().slice(0, 16),
    tiktok: new Date(Date.now() + 2.5 * 3600 * 1000).toISOString().slice(0, 16)
  });
  const [timezone, setTimezone] = useState<string>(settings?.timezone || 'Asia/Dhaka');

  // Single Platform Regeneration Modal State
  const [regenModalPlatform, setRegenModalPlatform] = useState<PlatformType | null>(null);
  const [regenInstructions, setRegenInstructions] = useState<string>('');
  const [isRegeneratingSingle, setIsRegeneratingSingle] = useState<boolean>(false);

  // Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Load existing editing post if passed
  useEffect(() => {
    if (editingPost) {
      if (editingPost.media) {
        if (editingPost.media.storageUrl) {
          setPreviewUrl(editingPost.media.storageUrl);
        }
        setMediaId(editingPost.mediaId);
        setVideoDuration(editingPost.media.duration || null);
        setVideoWidth(editingPost.media.width || null);
        setVideoHeight(editingPost.media.height || null);
        setAspectRatio(editingPost.media.aspectRatio || '9:16');
        const prov = editingPost.media.storageProvider || (editingPost.media.blobUrl ? 'vercel_blob' : editingPost.media.isStoredInDrive ? 'google_drive' : 'local');
        setStorageProvider(prov);
        setIsStoredInDrive(prov === 'google_drive');
        setStorageMessage(editingPost.media.storageMessage || null);
      }
      setVideoContextNotes(editingPost.notes || '');
      setSchedulingMode(editingPost.schedulingMode || 'same_time');
      if (editingPost.globalScheduledAt) {
        setGlobalDate(new Date(editingPost.globalScheduledAt).toISOString().slice(0, 16));
      }
      if (editingPost.timezone) {
        setTimezone(editingPost.timezone);
      }

      if (editingPost.platforms.youtube) {
        setYoutubeContent(editingPost.platforms.youtube);
        setSelectedPlatforms(prev => ({ ...prev, youtube: true }));
      }
      if (editingPost.platforms.instagram) {
        setInstagramContent(editingPost.platforms.instagram);
        setSelectedPlatforms(prev => ({ ...prev, instagram: true }));
      }
      if (editingPost.platforms.facebook) {
        setFacebookContent(editingPost.platforms.facebook);
        setSelectedPlatforms(prev => ({ ...prev, facebook: true }));
      }
      if (editingPost.platforms.tiktok) {
        setTiktokContent(editingPost.platforms.tiktok);
        setSelectedPlatforms(prev => ({ ...prev, tiktok: true }));
      }
    }
  }, [editingPost]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      processVideoFile(files[0]);
    }
  };

  const processVideoFile = (file: File) => {
    const validExtensions = ['mp4', 'mov', 'webm', 'mkv'];
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    if (!fileExt || !validExtensions.includes(fileExt)) {
      addToast('error', 'Unsupported video format', 'Please select an MP4, MOV, or WebM short video.');
      return;
    }

    if (file.size > 500 * 1024 * 1024) {
      addToast('error', 'File too large', 'Video file exceeds the 500MB limit.');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    uploadSelectedVideo(file);
  };

  const uploadSelectedVideo = async (file: File) => {
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append('video', file);
      if (videoDuration) formData.append('duration', videoDuration.toString());
      if (videoWidth) formData.append('width', videoWidth.toString());
      if (videoHeight) formData.append('height', videoHeight.toString());
      formData.append('aspectRatio', aspectRatio);
      if (previewFrameBase64) formData.append('previewFrameBase64', previewFrameBase64);

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setMediaId(data.media.id);
        const prov = data.media.storageProvider || (data.media.blobUrl ? 'vercel_blob' : data.media.isStoredInDrive ? 'google_drive' : 'local');
        setStorageProvider(prov);
        setIsStoredInDrive(prov === 'google_drive');
        setStorageMessage(data.media.storageMessage || null);
        const storageLabel = prov === 'vercel_blob' ? 'Vercel Blob' : prov === 'google_drive' ? 'Google Drive' : 'Local Storage';
        addToast('success', 'Video ready for publishing', `Stored securely in ${storageLabel}`);
      } else {
        addToast('error', 'Video upload failed', data.error || 'Could not save video');
      }
    } catch (err: any) {
      console.error('Error uploading video:', err);
      addToast('error', 'Video upload error', err?.message);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleVideoLoadedMetadata = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const duration = video.duration || 0;
    const width = video.videoWidth;
    const height = video.videoHeight;

    setVideoDuration(duration);
    setVideoWidth(width);
    setVideoHeight(height);

    if (width && height) {
      const ratio = width / height;
      if (ratio < 0.7) {
        setAspectRatio('9:16 (Vertical Short)');
      } else if (ratio > 1.4) {
        setAspectRatio('16:9 (Landscape)');
      } else {
        setAspectRatio('1:1 (Square)');
      }
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(width || 720, 720);
      canvas.height = Math.min(height || 1280, 1280);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL('image/jpeg', 0.85);
        setPreviewFrameBase64(base64);
        setFramesBase64([base64]);
      }
    } catch (e) {
      console.log('Frame capture skipped');
    }
  };

  const handleGenerateAiContent = async () => {
    if (!selectedFile && !previewUrl) {
      addToast('error', 'Please upload a video first');
      return;
    }

    setIsGeneratingAi(true);
    setAiLoadingPhase('Analyzing video narrative structure with Gemini 3.7...');

    try {
      setTimeout(() => {
        setAiLoadingPhase('Creating platform-specific captions & tags...');
      }, 1200);

      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile?.name || editingPost?.media?.fileName || 'short_video.mp4',
          duration: videoDuration,
          resolution: videoWidth && videoHeight ? `${videoWidth}x${videoHeight}` : '1080x1920',
          aspectRatio,
          contextPrompt: videoContextNotes,
          previewFrameBase64,
          framesBase64: framesBase64.length > 0 ? framesBase64 : (previewFrameBase64 ? [previewFrameBase64] : []),
          language: settings?.defaultLanguage || 'en',
          tone: settings?.captionStyle || 'engaging'
        })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        const content = data.content;

        if (content.analysis) {
          setVideoAnalysis(content.analysis);
        }

        if (content.youtube) {
          setYoutubeContent({
            title: content.youtube.title,
            description: content.youtube.description,
            hashtags: content.youtube.hashtags,
            status: 'scheduled'
          });
        }
        if (content.instagram) {
          setInstagramContent({
            caption: content.instagram.caption,
            hashtags: content.instagram.hashtags,
            status: 'scheduled'
          });
        }
        if (content.facebook) {
          setFacebookContent({
            caption: content.facebook.caption,
            hashtags: content.facebook.hashtags,
            status: 'scheduled'
          });
        }
        if (content.tiktok) {
          setTiktokContent({
            caption: content.tiktok.caption,
            hashtags: content.tiktok.hashtags,
            status: 'scheduled'
          });
        }

        if (data.isFallback) {
          addToast('info', 'Platform Templates Applied', data.note || 'You can edit all fields manually.');
        } else {
          addToast('success', 'AI Content Generated', 'Grounded in video visual analysis across all 4 platforms.');
        }
      } else {
        if (res.status === 429) {
          addToast('error', 'Gemini Limit Reached', 'Gemini free usage limit has been reached. Please try again later.');
        } else {
          addToast('error', 'AI Generation Failed', data.error || 'Could not complete Gemini generation');
        }
      }
    } catch (err: any) {
      console.error('AI Generation error:', err);
      addToast('error', 'AI Generation Error', err?.message);
    } finally {
      setIsGeneratingAi(false);
      setAiLoadingPhase('');
    }
  };

  const handleRegenerateSinglePlatform = async () => {
    if (!regenModalPlatform) return;
    setIsRegeneratingSingle(true);

    let currentContent: any = {};
    if (regenModalPlatform === 'youtube') currentContent = youtubeContent;
    else if (regenModalPlatform === 'instagram') currentContent = instagramContent;
    else if (regenModalPlatform === 'facebook') currentContent = facebookContent;
    else if (regenModalPlatform === 'tiktok') currentContent = tiktokContent;

    try {
      const res = await fetch('/api/ai/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: regenModalPlatform,
          customInstructions: regenInstructions,
          currentContent,
          videoInput: {
            fileName: selectedFile?.name || editingPost?.media?.fileName || 'short_video.mp4',
            contextPrompt: videoContextNotes
          }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const updated = data.content;

        if (regenModalPlatform === 'youtube') {
          setYoutubeContent(prev => ({
            ...prev,
            title: updated.title || prev.title,
            description: updated.description || prev.description,
            hashtags: updated.hashtags || prev.hashtags
          }));
        } else if (regenModalPlatform === 'instagram') {
          setInstagramContent(prev => ({
            ...prev,
            caption: updated.caption || prev.caption,
            hashtags: updated.hashtags || prev.hashtags
          }));
        } else if (regenModalPlatform === 'facebook') {
          setFacebookContent(prev => ({
            ...prev,
            caption: updated.caption || prev.caption,
            hashtags: updated.hashtags || prev.hashtags
          }));
        } else if (regenModalPlatform === 'tiktok') {
          setTiktokContent(prev => ({
            ...prev,
            caption: updated.caption || prev.caption,
            hashtags: updated.hashtags || prev.hashtags
          }));
        }

        addToast('success', `Regenerated ${regenModalPlatform.toUpperCase()} content`);
        setRegenModalPlatform(null);
        setRegenInstructions('');
      } else {
        addToast('error', 'Regeneration failed');
      }
    } catch (e) {
      addToast('error', 'Regeneration error');
    } finally {
      setIsRegeneratingSingle(false);
    }
  };

  const validateBeforeSchedule = (): boolean => {
    if (!mediaId && !previewUrl) {
      addToast('error', 'Video required', 'Please upload a video before scheduling');
      return false;
    }

    const selectedList = (Object.keys(selectedPlatforms) as PlatformType[]).filter(p => selectedPlatforms[p]);
    if (selectedList.length === 0) {
      addToast('error', 'No platforms selected', 'Select at least one social media platform to schedule');
      return false;
    }

    return true;
  };

  const buildPostPayload = (status: 'draft' | 'scheduled') => {
    const platformsPayload: Record<string, PlatformContentData> = {};

    if (selectedPlatforms.youtube) {
      platformsPayload.youtube = {
        ...youtubeContent,
        scheduledAt: schedulingMode === 'same_time' ? new Date(globalDate).toISOString() : new Date(customDates.youtube).toISOString(),
        status: status === 'scheduled' ? 'scheduled' : 'pending'
      };
    }
    if (selectedPlatforms.instagram) {
      platformsPayload.instagram = {
        ...instagramContent,
        scheduledAt: schedulingMode === 'same_time' ? new Date(globalDate).toISOString() : new Date(customDates.instagram).toISOString(),
        status: status === 'scheduled' ? 'scheduled' : 'pending'
      };
    }
    if (selectedPlatforms.facebook) {
      platformsPayload.facebook = {
        ...facebookContent,
        scheduledAt: schedulingMode === 'same_time' ? new Date(globalDate).toISOString() : new Date(customDates.facebook).toISOString(),
        status: status === 'scheduled' ? 'scheduled' : 'pending'
      };
    }
    if (selectedPlatforms.tiktok) {
      platformsPayload.tiktok = {
        ...tiktokContent,
        scheduledAt: schedulingMode === 'same_time' ? new Date(globalDate).toISOString() : new Date(customDates.tiktok).toISOString(),
        status: status === 'scheduled' ? 'scheduled' : 'pending'
      };
    }

    const title = youtubeContent.title || selectedFile?.name || 'Social Short Video';

    return {
      title,
      mediaId: mediaId || editingPost?.mediaId || 'media-temp',
      status,
      schedulingMode,
      globalScheduledAt: schedulingMode === 'same_time' ? new Date(globalDate).toISOString() : undefined,
      timezone,
      platforms: platformsPayload,
      notes: videoContextNotes
    };
  };

  const handleSaveDraft = async () => {
    if (!mediaId && !previewUrl) {
      addToast('error', 'Please upload a video to save draft');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildPostPayload('draft');
      const url = editingPost ? `/api/posts/${editingPost.id}` : '/api/posts';
      const method = editingPost ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        addToast('success', 'Draft saved successfully');
        refreshPosts();
        refreshStats();
        setEditingPost(null);
        setCurrentTab('drafts');
      } else {
        addToast('error', 'Failed to save draft');
      }
    } catch (e) {
      addToast('error', 'Error saving draft');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmSchedule = async () => {
    setIsSubmitting(true);
    try {
      const payload = buildPostPayload('scheduled');
      const url = editingPost ? `/api/posts/${editingPost.id}` : '/api/posts';
      const method = editingPost ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        addToast('success', 'Post scheduled successfully!', 'Background publisher will handle distribution.');
        refreshPosts();
        refreshStats();
        setShowConfirmModal(false);
        setEditingPost(null);
        setCurrentTab('scheduled');
      } else {
        addToast('error', 'Failed to schedule post');
      }
    } catch (e) {
      addToast('error', 'Error scheduling post');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectPublishNow = async () => {
    if (!validateBeforeSchedule()) return;
    setIsSubmitting(true);
    try {
      const payload = buildPostPayload('scheduled');
      payload.globalScheduledAt = new Date().toISOString();
      
      const saveRes = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (saveRes.ok) {
        const savedData = await saveRes.json();
        addToast('info', 'Publishing triggered immediately...', 'Connecting to social APIs');
        await fetch(`/api/posts/${savedData.post.id}/publish-now`, { method: 'POST' });
        refreshPosts();
        refreshStats();
        setEditingPost(null);
        setCurrentTab('history');
      }
    } catch (e) {
      addToast('error', 'Error executing publish now');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAccountStatus = (plat: PlatformType) => {
    const acc = accounts.find(a => a.platform === plat);
    return {
      connected: !!acc?.isConnected,
      name: acc?.accountName || plat.toUpperCase(),
      handle: acc?.accountHandle || `@${plat}_user`
    };
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <FileEdit className="w-6 h-6 text-blue-500" />
            {editingPost ? 'Edit Post Schedule' : 'Create & Distribute Short Video'}
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Single-video upload to AI multi-platform generation, platform reviews, and scheduled publishing.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleSaveDraft}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-[#18181b] hover:bg-[#27272a] text-[#fafafa] text-xs font-semibold flex items-center gap-2 border border-[#27272a] transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-[#a1a1aa]" />
            Save Draft
          </button>
        </div>
      </div>

      {/* Main 2-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: STEP 1 - VIDEO UPLOAD & LIVE PREVIEW (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#fafafa] flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                Video Upload
              </h2>
              {previewUrl && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#27272a] text-blue-400 border border-[#3f3f46]">
                  {aspectRatio}
                </span>
              )}
            </div>

            {/* Drag and Drop Zone or Video Player */}
            {!previewUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) processVideoFile(e.dataTransfer.files[0]);
                }}
                className="border-2 border-dashed border-[#27272a] hover:border-blue-500 bg-[#09090b] hover:bg-[#121215] p-8 rounded-xl text-center cursor-pointer transition-all space-y-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#18181b] flex items-center justify-center mx-auto text-blue-400 border border-[#27272a]">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#fafafa]">
                    Drag and drop your short video here
                  </p>
                  <p className="text-xs text-[#a1a1aa] mt-1 leading-relaxed max-w-xs mx-auto">
                    Supports MP4, MOV, and WebM (9:16 vertical short videos up to 500MB)
                  </p>
                </div>
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa] border border-[#3f3f46]"
                >
                  Browse Video Files
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden bg-black aspect-[9/16] max-h-[440px] mx-auto border border-[#27272a] shadow-xl flex items-center justify-center">
                  <video
                    ref={videoRef}
                    src={previewUrl}
                    controls
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    className="w-full h-full object-contain"
                  />
                  {uploadingMedia && (
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white">
                      <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
                      <p className="text-xs font-medium">Uploading video to media store...</p>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs space-y-2 font-mono">
                  <div className="flex justify-between text-[#a1a1aa]">
                    <span>File:</span>
                    <span className="text-[#fafafa] truncate max-w-[200px]">
                      {selectedFile?.name || editingPost?.media?.fileName || 'video.mp4'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#a1a1aa]">
                    <span>Storage:</span>
                    <span className={
                      storageProvider === 'vercel_blob' || editingPost?.media?.storageProvider === 'vercel_blob' || editingPost?.media?.blobUrl
                        ? "text-emerald-400 font-semibold"
                        : isStoredInDrive || editingPost?.media?.isStoredInDrive
                        ? "text-blue-400 font-semibold"
                        : "text-amber-400 font-semibold"
                    }>
                      {storageProvider === 'vercel_blob' || editingPost?.media?.storageProvider === 'vercel_blob' || editingPost?.media?.blobUrl
                        ? "Vercel Blob"
                        : isStoredInDrive || editingPost?.media?.isStoredInDrive
                        ? "Google Drive"
                        : "Server Local"}
                    </span>
                  </div>
                  {storageMessage && (
                    <div className="text-[11px] text-[#71717a] font-sans">
                      {storageMessage}
                    </div>
                  )}
                  {videoDuration && (
                    <div className="flex justify-between text-[#a1a1aa]">
                      <span>Duration:</span>
                      <span className="text-[#fafafa]">{Math.round(videoDuration)}s</span>
                    </div>
                  )}
                  {videoWidth && videoHeight && (
                    <div className="flex justify-between text-[#a1a1aa]">
                      <span>Resolution:</span>
                      <span className="text-[#fafafa]">{videoWidth} x {videoHeight}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 py-2 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa] transition-colors"
                  >
                    Replace Video
                  </button>
                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setMediaId(null);
                      setPreviewFrameBase64(null);
                    }}
                    className="p-2 rounded-xl bg-[#27272a] hover:bg-rose-950/60 text-[#a1a1aa] hover:text-rose-400 transition-colors"
                    title="Remove Video"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="space-y-2 pt-2 border-t border-[#27272a]">
              <label className="text-xs font-semibold text-[#fafafa] flex items-center justify-between">
                <span>Optional Video Context / Topic Notes</span>
                <span className="text-[10px] text-[#71717a]">Helps AI capture specific nuance</span>
              </label>
              <textarea
                value={videoContextNotes}
                onChange={(e) => setVideoContextNotes(e.target.value)}
                placeholder="e.g., Quick tutorial showing 3 productivity shortcuts on Mac..."
                rows={2}
                className="w-full p-3 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] placeholder-[#71717a] outline-none resize-none font-sans"
              />
            </div>

            <button
              id="btn-generate-ai-content"
              onClick={handleGenerateAiContent}
              disabled={isGeneratingAi || (!selectedFile && !previewUrl)}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
                isGeneratingAi || (!selectedFile && !previewUrl)
                  ? 'bg-[#27272a] text-[#71717a] cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-950/50 hover:scale-[1.01]'
              }`}
            >
              {isGeneratingAi ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-300" />
                  <span>{aiLoadingPhase || 'Generating AI Content...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-blue-300" />
                  <span>Generate Platform Content with Gemini</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: STEP 2, 3, 4 - PLATFORM CARDS & SCHEDULE (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* AI Video Understanding Card (Stage 1 Result) */}
          {videoAnalysis && (
            <div className="p-4 rounded-2xl bg-[#18181b] border border-blue-900/50 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  Gemini 3.7 Visual Narrative Analysis
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 font-mono">
                  Grounding Verified
                </span>
              </div>
              <p className="text-xs text-[#fafafa] font-medium leading-relaxed">
                {videoAnalysis.summary}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-[#a1a1aa]">
                <div className="p-2 rounded-lg bg-[#09090b] border border-[#27272a]">
                  <span className="text-[#71717a] block text-[9px] uppercase">Subject</span>
                  <span className="text-[#fafafa] truncate block font-sans">{videoAnalysis.main_subject || 'Visual Subject'}</span>
                </div>
                <div className="p-2 rounded-lg bg-[#09090b] border border-[#27272a]">
                  <span className="text-[#71717a] block text-[9px] uppercase">Emotion & Tone</span>
                  <span className="text-[#fafafa] truncate block font-sans">{videoAnalysis.emotion || videoAnalysis.tone || 'Engaging'}</span>
                </div>
                <div className="p-2 rounded-lg bg-[#09090b] border border-[#27272a] col-span-2 sm:col-span-1">
                  <span className="text-[#71717a] block text-[9px] uppercase">Key Payoff</span>
                  <span className="text-[#fafafa] truncate block font-sans">{videoAnalysis.strongest_moment || 'Climax'}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PLATFORM CONTENT CARDS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#fafafa] flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                Platform-Specific Content
              </h2>
              <span className="text-xs text-[#a1a1aa]">
                Custom tailored per social network
              </span>
            </div>

            <div className="space-y-4">
              
              {/* 1. YouTube Shorts */}
              <div className="p-5 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-red-600 text-white">
                      <Youtube className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm text-[#fafafa]">YouTube Shorts</span>
                  </div>
                  <button
                    onClick={() => setRegenModalPlatform('youtube')}
                    className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 rounded-lg hover:bg-[#27272a]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-[#a1a1aa] flex justify-between">
                    <span>Title</span>
                    <span className="font-mono text-[#71717a]">{youtubeContent.title?.length || 0}/90</span>
                  </label>
                  <input
                    type="text"
                    value={youtubeContent.title || ''}
                    onChange={(e) => setYoutubeContent({ ...youtubeContent, title: e.target.value })}
                    placeholder="Short Video Title"
                    className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Description</label>
                  <textarea
                    value={youtubeContent.description || ''}
                    onChange={(e) => setYoutubeContent({ ...youtubeContent, description: e.target.value })}
                    placeholder="YouTube description..."
                    rows={2}
                    className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Hashtags</label>
                  <input
                    type="text"
                    value={youtubeContent.hashtags?.join(', ') || ''}
                    onChange={(e) => setYoutubeContent({
                      ...youtubeContent,
                      hashtags: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    })}
                    placeholder="#shorts, #viral"
                    className="w-full p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                  />
                </div>
              </div>

              {/* 2. Instagram Reels */}
              <div className="p-5 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-gradient-to-tr from-yellow-400 to-purple-600 text-white">
                      <Instagram className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm text-[#fafafa]">Instagram Reels</span>
                  </div>
                  <button
                    onClick={() => setRegenModalPlatform('instagram')}
                    className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 rounded-lg hover:bg-[#27272a]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Caption</label>
                  <textarea
                    value={instagramContent.caption || ''}
                    onChange={(e) => setInstagramContent({ ...instagramContent, caption: e.target.value })}
                    placeholder="Instagram Reel caption..."
                    rows={3}
                    className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Hashtags</label>
                  <input
                    type="text"
                    value={instagramContent.hashtags?.join(', ') || ''}
                    onChange={(e) => setInstagramContent({
                      ...instagramContent,
                      hashtags: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    })}
                    placeholder="#reels, #trending"
                    className="w-full p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                  />
                </div>
              </div>

              {/* 3. Facebook Reels */}
              <div className="p-5 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-blue-600 text-white">
                      <Facebook className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm text-[#fafafa]">Facebook Page Reels</span>
                  </div>
                  <button
                    onClick={() => setRegenModalPlatform('facebook')}
                    className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 rounded-lg hover:bg-[#27272a]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Caption</label>
                  <textarea
                    value={facebookContent.caption || ''}
                    onChange={(e) => setFacebookContent({ ...facebookContent, caption: e.target.value })}
                    placeholder="Facebook reel caption..."
                    rows={2}
                    className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Hashtags</label>
                  <input
                    type="text"
                    value={facebookContent.hashtags?.join(', ') || ''}
                    onChange={(e) => setFacebookContent({
                      ...facebookContent,
                      hashtags: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    })}
                    placeholder="#facebookreels, #viral"
                    className="w-full p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                  />
                </div>
              </div>

              {/* 4. TikTok */}
              <div className="p-5 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-black border border-[#3f3f46] text-white">
                      <span className="w-4 h-4 font-bold text-xs flex items-center justify-center">TT</span>
                    </div>
                    <span className="font-bold text-sm text-[#fafafa]">TikTok</span>
                  </div>
                  <button
                    onClick={() => setRegenModalPlatform('tiktok')}
                    className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors px-2 py-1 rounded-lg hover:bg-[#27272a]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Caption</label>
                  <textarea
                    value={tiktokContent.caption || ''}
                    onChange={(e) => setTiktokContent({ ...tiktokContent, caption: e.target.value })}
                    placeholder="Short punchy TikTok hook..."
                    rows={2}
                    className="w-full p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] focus:border-blue-500 text-xs text-[#fafafa] outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#a1a1aa]">Hashtags</label>
                  <input
                    type="text"
                    value={tiktokContent.hashtags?.join(', ') || ''}
                    onChange={(e) => setTiktokContent({
                      ...tiktokContent,
                      hashtags: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    })}
                    placeholder="#fyp, #foryou"
                    className="w-full p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* STEP 3: TARGET PLATFORMS */}
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl space-y-4">
            <h2 className="text-sm font-bold text-[#fafafa] flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">3</span>
              Target Platforms
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['youtube', 'instagram', 'facebook', 'tiktok'] as PlatformType[]).map(plat => {
                const acc = getAccountStatus(plat);
                const isSelected = selectedPlatforms[plat];

                return (
                  <div
                    key={plat}
                    onClick={() => setSelectedPlatforms({ ...selectedPlatforms, [plat]: !isSelected })}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#27272a] border-blue-500 shadow-sm'
                        : 'bg-[#09090b] border-[#27272a] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-[#3f3f46] bg-[#18181b]'
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className="font-semibold text-xs text-[#fafafa] capitalize">{plat}</p>
                        <p className="text-[10px] text-[#a1a1aa] font-mono">{acc.handle}</p>
                      </div>
                    </div>

                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                      acc.connected ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-neutral-800 text-[#a1a1aa]'
                    }`}>
                      {acc.connected ? 'Active' : 'Sandbox Ready'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* STEP 4: SCHEDULING MODE */}
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl space-y-5">
            <h2 className="text-sm font-bold text-[#fafafa] flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">4</span>
              Scheduling & Drop Time
            </h2>

            <div className="flex rounded-xl bg-[#09090b] p-1 border border-[#27272a]">
              <button
                type="button"
                onClick={() => setSchedulingMode('same_time')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                  schedulingMode === 'same_time'
                    ? 'bg-[#27272a] text-white shadow-sm'
                    : 'text-[#a1a1aa] hover:text-white'
                }`}
              >
                Same Time for All Platforms
              </button>
              <button
                type="button"
                onClick={() => setSchedulingMode('custom_time')}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                  schedulingMode === 'custom_time'
                    ? 'bg-[#27272a] text-white shadow-sm'
                    : 'text-[#a1a1aa] hover:text-white'
                }`}
              >
                Custom Time Per Platform
              </button>
            </div>

            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#09090b] border border-[#27272a]">
              <span className="text-[#a1a1aa] flex items-center gap-1.5 font-mono">
                <Clock className="w-4 h-4 text-blue-400" />
                Timezone:
              </span>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="bg-[#18181b] border border-[#27272a] rounded-lg px-2.5 py-1 text-xs text-[#fafafa] outline-none font-mono"
              >
                <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
              </select>
            </div>

            {schedulingMode === 'same_time' ? (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#fafafa] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  Select Publish Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={globalDate}
                  onChange={(e) => setGlobalDate(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                />
              </div>
            ) : (
              <div className="space-y-3">
                {(Object.keys(selectedPlatforms) as PlatformType[])
                  .filter(p => selectedPlatforms[p])
                  .map(plat => (
                    <div key={plat} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#09090b] border border-[#27272a]">
                      <span className="text-xs font-semibold text-[#fafafa] capitalize">
                        {plat}
                      </span>
                      <input
                        type="datetime-local"
                        value={customDates[plat]}
                        onChange={(e) => setCustomDates({ ...customDates, [plat]: e.target.value })}
                        className="p-2 rounded-lg bg-[#18181b] border border-[#27272a] text-xs text-[#fafafa] outline-none font-mono"
                      />
                    </div>
                  ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                id="btn-confirm-schedule-modal"
                onClick={() => {
                  if (validateBeforeSchedule()) {
                    setShowConfirmModal(true);
                  }
                }}
                disabled={isSubmitting}
                className="w-full sm:flex-1 py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-950/40 transition-all flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                Schedule Posts
              </button>

              <button
                id="btn-publish-direct-now"
                onClick={handleDirectPublishNow}
                disabled={isSubmitting}
                className="w-full sm:w-auto py-3.5 px-4 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa] border border-[#3f3f46] font-bold text-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Publish Right Now
              </button>
            </div>

          </div>

        </div>
      </div>

      {/* SINGLE PLATFORM REGENERATION MODAL */}
      {regenModalPlatform && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-[#fafafa] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              Regenerate {regenModalPlatform.toUpperCase()}
            </h3>
            <p className="text-xs text-[#a1a1aa]">
              Provide custom instructions to refine the caption, hook, or tone.
            </p>
            <textarea
              value={regenInstructions}
              onChange={(e) => setRegenInstructions(e.target.value)}
              placeholder="e.g. Make it more humorous, add 3 trending hashtags, or tailor for Bangla..."
              rows={3}
              className="w-full p-3 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-[#fafafa] outline-none resize-none focus:border-blue-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRegenModalPlatform(null)}
                className="px-4 py-2 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#a1a1aa]"
              >
                Cancel
              </button>
              <button
                onClick={handleRegenerateSinglePlatform}
                disabled={isRegeneratingSingle}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2"
              >
                {isRegeneratingSingle ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Apply AI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE CONFIRMATION SUMMARY MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl max-w-lg w-full space-y-5 shadow-2xl">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#fafafa]">
                Confirm Schedule
              </h3>
              <p className="text-xs text-[#a1a1aa]">
                Review scheduled drop times across your selected social channels.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1 text-xs">
              <span className="text-[#71717a]">Video:</span>
              <p className="font-semibold text-[#fafafa] truncate">
                {selectedFile?.name || editingPost?.media?.fileName || 'Short Video'}
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#a1a1aa]">Target Channels & Timestamps:</span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(Object.keys(selectedPlatforms) as PlatformType[])
                  .filter(p => selectedPlatforms[p])
                  .map(plat => {
                    const timeStr = schedulingMode === 'same_time' ? globalDate : customDates[plat];
                    return (
                      <div key={plat} className="flex items-center justify-between p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs">
                        <span className="font-semibold text-[#fafafa] capitalize">{plat}</span>
                        <span className="font-mono text-[#a1a1aa]">
                          {new Date(timeStr).toLocaleString()} ({timezone})
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#27272a]">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl bg-[#27272a] hover:bg-[#3f3f46] text-xs font-semibold text-[#fafafa]"
              >
                Back to Edit
              </button>
              <button
                onClick={handleConfirmSchedule}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-950/40"
              >
                Confirm & Schedule
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
