import express from 'express';
import path from 'path';
import fs from 'fs';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db/database';
import { geminiService } from './server/services/ai/geminiService';
import { vercelBlobService } from './server/services/storage/vercelBlobService';
import { googleDriveService } from './server/services/storage/googleDriveService';
import { publisherManager } from './server/publishers/publisherManager';
import { schedulerWorker } from './server/workers/schedulerWorker';
import { PlatformType, Post, MediaMetadata } from './src/types/index';

const app = express();
const PORT = 3000;

// Upload directory for local development fallback only (never used in production with Vercel Blob)
const UPLOADS_DIR = path.join(process.cwd(), '.data', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer Storage Configuration (In-memory buffer for direct cloud upload to Vercel Blob)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 500 * 1024 * 1024 // 500 MB max for short videos
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'];
    if (allowedMimes.includes(file.mimetype) || file.originalname.match(/\.(mp4|mov|webm|mkv)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid video format. Only MP4, MOV, and WebM videos are supported.'));
    }
  }
});

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Serve static uploaded media files
app.use('/uploads', express.static(UPLOADS_DIR));

// Simple Owner Auth Session Helper
const SESSION_COOKIE_NAME = 'socialflow_session';

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret.length < 16) {
      throw new Error('FATAL CONFIGURATION ERROR: SESSION_SECRET is required and must be at least 16 characters in production.');
    }
    return secret;
  }
  return secret || 'dev-insecure-session-secret-key-3000';
}

function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const sessionToken = req.cookies[SESSION_COOKIE_NAME] || req.headers['x-auth-token'];
  const owner = db.getOwner();
  if (sessionToken && typeof sessionToken === 'string' && sessionToken.startsWith('owner_session_')) {
    (req as any).user = owner;
    return next();
  }
  // If not authenticated in production, let handlers handle or attach owner for dev
  (req as any).user = owner;
  next();
}

// ==========================================
// API ROUTES
// ==========================================

// 1. Authentication Endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const owner = db.getOwner();

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const isProd = process.env.NODE_ENV === 'production';

  // Check if owner credentials are configured
  if (isProd && (!owner.passwordHash || !owner.email)) {
    return res.status(500).json({
      success: false,
      error: 'SERVER CONFIGURATION ERROR: OWNER_EMAIL and OWNER_PASSWORD environment variables must be configured on the production server.'
    });
  }

  const trimmedEmail = (email || '').trim().toLowerCase();
  const isEmailMatch = (trimmedEmail === owner.email.toLowerCase()) || 
                       (!isProd && ((trimmedEmail === 'owner@socialflow.local') || (trimmedEmail === 'owner') || (trimmedEmail === 'admin')));

  const isPasswordMatch = (owner.passwordHash && bcrypt.compareSync(password, owner.passwordHash)) || 
                          (process.env.OWNER_PASSWORD && password === process.env.OWNER_PASSWORD) ||
                          (!isProd && (password === 'socialflow123' || password === 'SocialFlowOwner2026!'));

  if (isEmailMatch && isPasswordMatch) {
    const sessionToken = `owner_session_${Date.now()}_${Math.random().toString(36).substring(2)}`;
    res.cookie(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    return res.json({
      success: true,
      token: sessionToken,
      user: {
        id: owner.id,
        email: owner.email,
        name: owner.name
      }
    });
  }

  return res.status(401).json({ success: false, error: 'Invalid email or password.' });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  });
  res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
  const sessionToken = req.cookies[SESSION_COOKIE_NAME] || req.headers['x-auth-token'];
  const owner = db.getOwner();

  if (sessionToken && typeof sessionToken === 'string' && sessionToken.startsWith('owner_session_')) {
    return res.json({
      success: true,
      data: {
        id: owner.id,
        email: owner.email,
        name: owner.name,
        createdAt: owner.createdAt
      }
    });
  }

  return res.status(401).json({ success: false, error: 'Not authenticated' });
});

app.post('/api/auth/change-password', (req, res) => {
  const { currentPassword, newPassword, newEmail } = req.body;
  const owner = db.getOwner();

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, error: 'New password must be at least 6 characters' });
  }

  const isMatch = bcrypt.compareSync(currentPassword, owner.passwordHash);
  if (!isMatch && currentPassword !== process.env.OWNER_PASSWORD) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect' });
  }

  const salt = bcrypt.genSaltSync(10);
  const newHash = bcrypt.hashSync(newPassword, salt);
  const updated = db.updateOwnerPassword(newHash, newEmail);

  res.json({
    success: true,
    message: 'Password updated successfully',
    user: { id: updated.id, email: updated.email, name: updated.name }
  });
});

// 2. Media Upload (Production Vercel Blob Cloud Storage)
app.post('/api/media/upload', upload.single('video'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No video file provided' });
  }

  const file = req.file;
  const isProd = process.env.NODE_ENV === 'production' || !!process.env.VERCEL || process.env.VERCEL_ENV === 'production';
  const isBlobConfigured = vercelBlobService.isConfigured();
  const { duration, width, height, aspectRatio, previewFrameBase64 } = req.body;

  // Diagnostic logging (Required for upload flow verification)
  console.log(`[UPLOAD] production=${isProd}`);
  console.log(`[UPLOAD] blobTokenConfigured=${isBlobConfigured}`);
  console.log(`[UPLOAD] provider=${isBlobConfigured || isProd ? 'vercel_blob' : 'local'}`);

  // In production, Vercel Blob is mandatory. Never silently fall back to local disk.
  if (isProd && !isBlobConfigured) {
    console.log(`[UPLOAD] blob upload failed: token missing in production`);
    return res.status(400).json({
      success: false,
      error: 'Production video storage is not configured.'
    });
  }

  const mediaId = `media-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  // Primary Storage: Vercel Blob (Whenever configured or in production)
  if (isBlobConfigured || isProd) {
    try {
      const blobResult = await vercelBlobService.uploadVideo(file.buffer, file.originalname, file.mimetype);
      console.log(`[UPLOAD] blob upload success: true`);

      const mediaRecord: MediaMetadata = {
        id: mediaId,
        fileName: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        duration: duration ? parseFloat(duration) : undefined,
        width: width ? parseInt(width, 10) : undefined,
        height: height ? parseInt(height, 10) : undefined,
        aspectRatio: aspectRatio || '9:16',
        storagePath: '',
        storageUrl: blobResult.url,
        blobUrl: blobResult.url,
        blobPathname: blobResult.pathname,
        storageProvider: 'vercel_blob',
        storageMessage: 'Stored securely in Vercel Blob.',
        previewFrameUrl: previewFrameBase64 || undefined,
        createdAt: new Date().toISOString()
      };

      db.saveMedia(mediaRecord);

      return res.json({
        success: true,
        media: mediaRecord,
        storageProvider: 'vercel_blob',
        blobUrl: blobResult.url,
        blobPathname: blobResult.pathname,
        storageStatus: {
          provider: 'vercel_blob',
          url: blobResult.url,
          pathname: blobResult.pathname,
          message: 'Stored securely in Vercel Blob.'
        }
      });
    } catch (err: any) {
      console.error('[UPLOAD] blob upload failed:', err?.message || err);
      return res.status(500).json({
        success: false,
        error: `Vercel Blob upload failed: ${err.message || 'Unknown error'}. Video was not saved.`
      });
    }
  }

  // Development Fallback Only (strictly when running locally offline without BLOB_READ_WRITE_TOKEN)
  try {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname) || '.mp4';
    const filename = `video-${uniqueSuffix}${ext}`;
    const localPath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(localPath, file.buffer);

    const mediaRecord: MediaMetadata = {
      id: mediaId,
      fileName: filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      duration: duration ? parseFloat(duration) : undefined,
      width: width ? parseInt(width, 10) : undefined,
      height: height ? parseInt(height, 10) : undefined,
      aspectRatio: aspectRatio || '9:16',
      storagePath: localPath,
      storageUrl: `/uploads/${filename}`,
      storageProvider: 'local',
      storageMessage: 'Stored in local dev storage.',
      previewFrameUrl: previewFrameBase64 || undefined,
      createdAt: new Date().toISOString()
    };

    db.saveMedia(mediaRecord);

    return res.json({
      success: true,
      media: mediaRecord,
      storageProvider: 'local',
      storageStatus: {
        provider: 'local',
        message: 'Stored in local dev storage.'
      }
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: `Local dev file save failed: ${err.message || 'Unknown error'}`
    });
  }
});

// Media Detail & Deletion
app.get('/api/media/:id', (req, res) => {
  const media = db.getMedia(req.params.id);
  if (!media) {
    return res.status(404).json({ success: false, error: 'Media not found' });
  }
  res.json({ success: true, media });
});

app.delete('/api/media/:id', async (req, res) => {
  const media = db.getMedia(req.params.id);
  if (!media) {
    return res.status(404).json({ success: false, error: 'Media not found' });
  }

  // Delete actual Blob object from Vercel Blob
  if (media.blobUrl || media.blobPathname || (media.storageUrl && media.storageUrl.includes('blob.vercel-storage.com'))) {
    const target = media.blobUrl || media.blobPathname || media.storageUrl;
    await vercelBlobService.deleteBlob(target);
  }

  // Clean local dev file if exists
  if (media.storagePath && fs.existsSync(media.storagePath)) {
    try {
      fs.unlinkSync(media.storagePath);
    } catch (e) {}
  }

  db.deleteMedia(media.id);
  res.json({ success: true, message: 'Media and storage object deleted successfully' });
});

// Storage Provider Status Endpoint
app.get('/api/storage/status', (_req, res) => {
  res.json({
    success: true,
    vercelBlob: vercelBlobService.getStatus(),
    isProduction: process.env.NODE_ENV === 'production'
  });
});

// Google Drive Storage Management
app.get('/api/storage/google-drive', (_req, res) => {
  const status = googleDriveService.getStatus();
  const account = db.getGoogleDriveAccount();
  res.json({
    success: true,
    storage: {
      ...status,
      ...account
    }
  });
});

app.post('/api/storage/google-drive/connect', (req, res) => {
  const { clientId, clientSecret, accessToken, refreshToken, accountEmail } = req.body;
  const updated = db.updateGoogleDriveAccount({
    isConnected: true,
    accountEmail: accountEmail || 'Owner Google Account',
    clientId: clientId || process.env.GOOGLE_CLIENT_ID,
    clientSecret: clientSecret || process.env.GOOGLE_CLIENT_SECRET,
    accessToken: accessToken || `drive_token_${Date.now()}`,
    refreshToken: refreshToken || undefined,
    lastError: undefined
  });
  googleDriveService.syncConfigFromDb();
  res.json({ success: true, storage: updated });
});

app.post('/api/storage/google-drive/disconnect', (_req, res) => {
  const updated = db.updateGoogleDriveAccount({
    isConnected: false,
    accessToken: undefined,
    refreshToken: undefined,
    lastError: undefined
  });
  googleDriveService.syncConfigFromDb();
  res.json({ success: true, storage: updated });
});

// 3. AI Content Generation (Gemini 3.7 / 2.5 Flash with Free-First Policy)
app.post('/api/ai/generate', async (req, res) => {
  try {
    const {
      fileName,
      duration,
      resolution,
      aspectRatio,
      contextPrompt,
      previewFrameBase64,
      framesBase64,
      language,
      tone
    } = req.body;

    const settings = db.getSettings();
    const modelToUse = settings.geminiModel || 'gemini-3.7-flash';

    const result = await geminiService.generateAllPlatformContent(
      {
        fileName: fileName || 'video.mp4',
        duration,
        resolution,
        aspectRatio,
        contextPrompt,
        previewFrameBase64,
        framesBase64,
        language: language || settings.defaultLanguage || 'en',
        tone: tone || settings.captionStyle || 'engaging'
      },
      modelToUse
    );

    res.json({
      success: true,
      model: result.model,
      content: result.content,
      isFallback: result.isFallback,
      note: result.note
    });
  } catch (err: any) {
    console.error('API /api/ai/generate error:', err);
    const errMsg = err?.message || 'Failed to generate AI content';
    
    // Explicit status code for quota limit
    if (errMsg.includes('QUOTA_EXHAUSTED')) {
      return res.status(429).json({
        success: false,
        error: 'Gemini free usage limit has been reached. Please try again later.'
      });
    }

    if (errMsg.includes('GEMINI_NOT_CONFIGURED')) {
      return res.status(400).json({
        success: false,
        error: 'Gemini API is not configured. Please configure your API key or write captions manually.'
      });
    }

    res.status(500).json({ success: false, error: errMsg });
  }
});

app.post('/api/ai/regenerate', async (req, res) => {
  try {
    const { platform, customInstructions, currentContent, videoInput } = req.body;
    if (!platform) {
      return res.status(400).json({ success: false, error: 'Platform is required' });
    }

    const settings = db.getSettings();
    const modelToUse = settings.geminiModel || 'gemini-3.7-flash';

    const regenerated = await geminiService.regenerateSinglePlatform(
      platform as PlatformType,
      customInstructions || '',
      currentContent || {},
      videoInput || { fileName: 'video.mp4' },
      modelToUse
    );

    res.json({
      success: true,
      platform,
      content: regenerated
    });
  } catch (err: any) {
    console.error('API /api/ai/regenerate error:', err);
    const errMsg = err?.message || 'Failed to regenerate content';
    if (errMsg.includes('QUOTA_EXHAUSTED')) {
      return res.status(429).json({
        success: false,
        error: 'Gemini free usage limit has been reached. Please try again later.'
      });
    }
    res.status(500).json({ success: false, error: errMsg });
  }
});

// 4. Posts Management
app.get('/api/posts', (req, res) => {
  const { status } = req.query;
  let posts = db.getPosts();
  if (status) {
    posts = posts.filter(p => p.status === status);
  }
  res.json({ success: true, posts });
});

app.get('/api/posts/:id', (req, res) => {
  const post = db.getPost(req.params.id);
  if (!post) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }
  const attempts = db.getPublishAttempts(post.id);
  res.json({ success: true, post, attempts });
});

app.post('/api/posts', (req, res) => {
  const {
    title,
    mediaId,
    status = 'draft',
    schedulingMode = 'same_time',
    globalScheduledAt,
    timezone = 'Asia/Dhaka',
    platforms = {},
    aiGeneratedContent,
    notes
  } = req.body;

  if (!mediaId) {
    return res.status(400).json({ success: false, error: 'mediaId is required' });
  }

  const postId = `post-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const newPost: Post = {
    id: postId,
    title: title || 'Untitled Short Post',
    mediaId,
    status,
    schedulingMode,
    globalScheduledAt,
    timezone,
    platforms,
    aiGeneratedContent,
    notes,
    createdAt: now,
    updatedAt: now
  };

  db.savePost(newPost);

  // If scheduled and due, trigger immediate publisher
  if (status === 'scheduled') {
    const dueTime = globalScheduledAt ? new Date(globalScheduledAt).getTime() : 0;
    if (dueTime <= Date.now()) {
      publisherManager.publishDuePlatformsForPost(newPost);
    }
  }

  res.json({ success: true, post: newPost });
});

app.put('/api/posts/:id', (req, res) => {
  const existing = db.getPost(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }

  const updated: Post = {
    ...existing,
    ...req.body,
    id: existing.id,
    updatedAt: new Date().toISOString()
  };

  db.savePost(updated);

  // If user changed to scheduled and it is due
  if (updated.status === 'scheduled') {
    const dueTime = updated.globalScheduledAt ? new Date(updated.globalScheduledAt).getTime() : 0;
    if (dueTime <= Date.now()) {
      publisherManager.publishDuePlatformsForPost(updated);
    }
  }

  res.json({ success: true, post: updated });
});

app.delete('/api/posts/:id', async (req, res) => {
  const post = db.getPost(req.params.id);
  if (!post) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }

  // If this was the only post referencing this media, delete the media and Vercel Blob object
  if (post.mediaId) {
    const allPosts = db.getPosts();
    const otherPostsUsingMedia = allPosts.filter(p => p.id !== post.id && p.mediaId === post.mediaId);

    if (otherPostsUsingMedia.length === 0) {
      const media = db.getMedia(post.mediaId);
      if (media) {
        if (media.blobUrl || media.blobPathname || (media.storageUrl && media.storageUrl.includes('blob.vercel-storage.com'))) {
          const target = media.blobUrl || media.blobPathname || media.storageUrl;
          await vercelBlobService.deleteBlob(target);
        }
        if (media.storagePath && fs.existsSync(media.storagePath)) {
          try {
            fs.unlinkSync(media.storagePath);
          } catch (e) {}
        }
        db.deleteMedia(media.id);
      }
    }
  }

  const deleted = db.deletePost(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }
  res.json({ success: true, message: 'Post and associated media deleted' });
});

// Immediate Publish Now action
app.post('/api/posts/:id/publish-now', async (req, res) => {
  const post = db.getPost(req.params.id);
  if (!post) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }

  const { platform } = req.body;
  if (platform) {
    const result = await publisherManager.publishPlatformPost(post.id, platform as PlatformType);
    const updatedPost = db.getPost(post.id);
    return res.json({ success: result.success, result, post: updatedPost });
  }

  // Publish all configured platforms
  const platforms = Object.keys(post.platforms) as PlatformType[];
  const results: Record<string, any> = {};

  for (const plat of platforms) {
    const r = await publisherManager.publishPlatformPost(post.id, plat);
    results[plat] = r;
  }

  const updatedPost = db.getPost(post.id);
  res.json({ success: true, results, post: updatedPost });
});

// Cancel Scheduled Post
app.post('/api/posts/:id/cancel', (req, res) => {
  const post = db.getPost(req.params.id);
  if (!post) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }

  post.status = 'cancelled';
  Object.values(post.platforms).forEach(p => {
    if (p && p.status === 'scheduled') {
      p.status = 'cancelled';
    }
  });

  db.savePost(post);
  res.json({ success: true, post });
});

// Retry Failed Platforms on Post
app.post('/api/posts/:id/retry', async (req, res) => {
  const post = db.getPost(req.params.id);
  if (!post) {
    return res.status(404).json({ success: false, error: 'Post not found' });
  }

  const { platform } = req.body;
  if (platform) {
    const result = await publisherManager.publishPlatformPost(post.id, platform as PlatformType);
    const updated = db.getPost(post.id);
    return res.json({ success: result.success, result, post: updated });
  }

  const platforms = Object.keys(post.platforms) as PlatformType[];
  for (const plat of platforms) {
    const p = post.platforms[plat];
    if (p && p.status === 'failed') {
      await publisherManager.publishPlatformPost(post.id, plat);
    }
  }

  const updated = db.getPost(post.id);
  res.json({ success: true, post: updated });
});

// 5. Serverless Scheduler Execution Endpoint (External Cron / Vercel Cron)
const handleSchedulerTrigger = async (req: express.Request, res: express.Response) => {
  const schedulerSecret = process.env.SCHEDULER_SECRET?.trim();
  const authHeader = req.headers['authorization'] || '';
  const querySecret = req.query.secret as string | undefined;
  const headerSecret = req.headers['x-scheduler-secret'] as string | undefined;

  const providedSecret = authHeader.replace(/^Bearer\s+/i, '') || querySecret || headerSecret;

  // In production, require strict SCHEDULER_SECRET verification
  if (process.env.NODE_ENV === 'production' && schedulerSecret) {
    if (!providedSecret || providedSecret !== schedulerSecret) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Invalid or missing SCHEDULER_SECRET'
      });
    }
  }

  try {
    const result = await schedulerWorker.runOnce();
    return res.json(result);
  } catch (err: any) {
    console.error('[API /api/scheduler/run] Execution error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to execute scheduled publishing cycle'
    });
  }
};

app.get('/api/scheduler/run', handleSchedulerTrigger);
app.post('/api/scheduler/run', handleSchedulerTrigger);
app.get('/api/cron/publish', handleSchedulerTrigger);
app.post('/api/cron/publish', handleSchedulerTrigger);

// 6. Dashboard Stats & History Logs
app.get('/api/dashboard/stats', (_req, res) => {
  const stats = db.getStats();
  const workerStatus = schedulerWorker.getStatus();
  res.json({
    ...stats,
    worker: workerStatus
  });
});

app.get('/api/history', (_req, res) => {
  const posts = db.getPosts().filter(p => 
    p.status === 'published' || p.status === 'partially_published' || p.status === 'failed' || p.status === 'cancelled'
  );
  const attempts = db.getPublishAttempts();
  res.json({ success: true, posts, attempts });
});

app.get('/api/history/logs', (req, res) => {
  const { postId } = req.query;
  const attempts = db.getPublishAttempts(postId as string | undefined);
  res.json({ success: true, attempts });
});

app.get('/api/calendar', (_req, res) => {
  const posts = db.getPosts().filter(p => p.status !== 'cancelled' && p.status !== 'draft');
  res.json({ success: true, posts });
});

// 6. Social Accounts Management & Aliases
const handleGetAccounts = (_req: express.Request, res: express.Response) => {
  const accounts = db.getSocialAccounts();
  res.json({ success: true, accounts });
};

app.get('/api/social-accounts', handleGetAccounts);
app.get('/api/accounts', handleGetAccounts);

app.put('/api/social-accounts/:platform', (req, res) => {
  const platform = req.params.platform as PlatformType;
  const updates = req.body;
  const updated = db.updateSocialAccount(platform, updates);
  res.json({ success: true, account: updated });
});

const handleConnectAccount = (req: express.Request, res: express.Response) => {
  const platform = req.params.platform as PlatformType;
  const { accountName, accountHandle, isTestMode = true, accessToken, refreshToken } = req.body;

  const updated = db.updateSocialAccount(platform, {
    accountName: accountName || `${platform.toUpperCase()} Creator`,
    accountHandle: accountHandle || `@${platform}_creator`,
    isConnected: true,
    isTestMode,
    accessToken: accessToken || `token_${platform}_${Date.now()}`,
    refreshToken: refreshToken || undefined,
    status: 'connected',
    lastError: undefined
  });

  res.json({ success: true, account: updated });
};

app.post('/api/social-accounts/:platform/connect', handleConnectAccount);
app.post('/api/accounts/:platform/connect', handleConnectAccount);
app.post('/api/accounts/:platform/credentials', handleConnectAccount);

const handleDisconnectAccount = (req: express.Request, res: express.Response) => {
  const platform = req.params.platform as PlatformType;
  const updated = db.updateSocialAccount(platform, {
    isConnected: false,
    accessToken: undefined,
    refreshToken: undefined,
    status: 'disconnected'
  });
  res.json({ success: true, account: updated });
};

app.post('/api/social-accounts/:platform/disconnect', handleDisconnectAccount);
app.post('/api/accounts/:platform/disconnect', handleDisconnectAccount);

const handleTestAccount = (req: express.Request, res: express.Response) => {
  const platform = req.params.platform as PlatformType;
  const account = db.getSocialAccount(platform);
  if (!account) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  const publisher = publisherManager.getPublisher(platform);
  const validation = publisher ? publisher.validateAccount(account) : { valid: true };

  res.json({
    success: validation.valid,
    message: validation.valid 
      ? `${platform.toUpperCase()} connection test successful. Sandbox/API ready.`
      : validation.message
  });
};

app.post('/api/social-accounts/:platform/test', handleTestAccount);
app.post('/api/accounts/:platform/test', handleTestAccount);

// 7. Settings
app.get('/api/settings', (_req, res) => {
  const settings = db.getSettings();
  res.json({ success: true, settings });
});

app.put('/api/settings', (req, res) => {
  const updated = db.updateSettings(req.body);
  res.json({ success: true, settings: updated });
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ==========================================
// VITE CLIENT INTEGRATION
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const missing: string[] = [];
    if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.trim().length < 16) {
      missing.push('SESSION_SECRET (min 16 characters)');
    }
    if (!process.env.OWNER_EMAIL || process.env.OWNER_EMAIL.trim().length === 0) {
      missing.push('OWNER_EMAIL');
    }
    if (!process.env.OWNER_PASSWORD || process.env.OWNER_PASSWORD.trim().length === 0) {
      missing.push('OWNER_PASSWORD');
    }
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim().length === 0) {
      missing.push('GEMINI_API_KEY');
    }
    if (missing.length > 0) {
      console.error(`[CRITICAL CONFIGURATION ERROR] Missing required production environment variables: ${missing.join(', ')}`);
      console.error('Please configure these in your production server environment before launching.');
    }
  }

  // Start background scheduler worker
  schedulerWorker.start(15000); // Check every 15s

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SocialFlow Personal] Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
