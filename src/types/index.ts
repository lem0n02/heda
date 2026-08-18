export type PlatformType = 'youtube' | 'instagram' | 'facebook' | 'tiktok';

export type PostStatus = 
  | 'draft'
  | 'scheduled'
  | 'processing'
  | 'publishing'
  | 'published'
  | 'partially_published'
  | 'failed'
  | 'cancelled';

export type PlatformPostStatus =
  | 'pending'
  | 'scheduled'
  | 'publishing'
  | 'published'
  | 'failed'
  | 'cancelled';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialAccount {
  id: string;
  platform: PlatformType;
  platformUserId?: string;
  accountName: string;
  accountHandle?: string;
  avatarUrl?: string;
  isConnected: boolean;
  isTestMode?: boolean; // Sandbox/simulator mode for pre-approval testing
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt?: string;
  scopes?: string[];
  status: 'connected' | 'disconnected' | 'expired' | 'error';
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export type ConnectedAccount = SocialAccount;

export interface GoogleDriveAccount {
  isConnected: boolean;
  accountEmail?: string;
  folderId?: string;
  folderName?: string;
  accessToken?: string;
  refreshToken?: string;
  clientId?: string;
  clientSecret?: string;
  lastSyncedAt?: string;
  lastError?: string;
}

export interface MediaMetadata {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  duration?: number; // seconds
  width?: number;
  height?: number;
  aspectRatio?: string; // e.g. "9:16"
  storagePath: string;
  storageUrl: string;
  blobUrl?: string;
  blobPathname?: string;
  storageProvider?: 'vercel_blob' | 'google_drive' | 'local';
  driveFileId?: string;
  isStoredInDrive?: boolean;
  storageMessage?: string;
  previewFrameUrl?: string;
  createdAt: string;
}

export interface PlatformContentData {
  title?: string; // primarily for YouTube Shorts
  description?: string; // for YouTube Shorts
  caption?: string; // for IG, FB, TikTok
  hashtags: string[];
  scheduledAt?: string; // ISO string
  status: PlatformPostStatus;
  externalPostId?: string;
  externalUrl?: string;
  publishedAt?: string;
  errorMessage?: string;
  publishAttempts?: number;
}

export interface Post {
  id: string;
  title: string; // Internal title / video reference
  mediaId: string;
  media?: MediaMetadata;
  status: PostStatus;
  schedulingMode: 'same_time' | 'custom_time';
  globalScheduledAt?: string; // ISO string if same_time
  timezone: string;
  platforms: {
    youtube?: PlatformContentData;
    instagram?: PlatformContentData;
    facebook?: PlatformContentData;
    tiktok?: PlatformContentData;
  };
  aiGeneratedContent?: {
    model: string;
    generatedAt: string;
    raw: Record<string, any>;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublishAttemptLog {
  id: string;
  postId: string;
  platform: PlatformType;
  attemptNumber: number;
  status: 'success' | 'failed' | 'retry_scheduled';
  requestSummary?: string;
  responseSummary?: string;
  errorMessage?: string;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  ownerEmail: string;
  timezone: string; // default "Asia/Dhaka"
  defaultSchedulingMode: 'same_time' | 'custom_time';
  geminiModel: string; // default "gemini-3.7-flash"
  defaultLanguage: 'en' | 'bn';
  captionStyle: 'engaging' | 'casual' | 'cinematic' | 'humorous' | 'informative';
  maxRetries: number;
  retryDelayMinutes: number;
}

export interface DashboardStats {
  scheduledPostsCount: number;
  publishedTodayCount: number;
  totalPublishedCount: number;
  failedPostsCount: number;
  connectedPlatformsCount: number;
  totalPlatformsCount: number;
  nextScheduledPost?: Post;
}
