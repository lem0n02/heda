import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { 
  User, 
  SocialAccount, 
  MediaMetadata, 
  Post, 
  PublishAttemptLog, 
  AppSettings, 
  DashboardStats, 
  PlatformType,
  GoogleDriveAccount
} from '../../src/types/index';

export interface DatabaseSchema {
  owner: User;
  socialAccounts: Record<PlatformType, SocialAccount>;
  googleDrive?: GoogleDriveAccount;
  media: Record<string, MediaMetadata>;
  posts: Record<string, Post>;
  publishAttempts: PublishAttemptLog[];
  settings: AppSettings;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'socialflow.json');

const DEFAULT_SETTINGS: AppSettings = {
  appName: 'SocialFlow Personal',
  ownerEmail: process.env.OWNER_EMAIL || (process.env.NODE_ENV === 'production' ? '' : 'owner@socialflow.local'),
  timezone: 'Asia/Dhaka',
  defaultSchedulingMode: 'same_time',
  geminiModel: 'gemini-3.7-flash',
  defaultLanguage: 'en',
  captionStyle: 'engaging',
  maxRetries: 3,
  retryDelayMinutes: 5
};

function getInitialDatabase(): DatabaseSchema {
  const isProd = process.env.NODE_ENV === 'production';
  const configuredPassword = process.env.OWNER_PASSWORD?.trim();
  const initialPassword = configuredPassword || (isProd ? '' : 'socialflow123');
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = initialPassword ? bcrypt.hashSync(initialPassword, salt) : '';
  const now = new Date().toISOString();

  return {
    owner: {
      id: 'owner-1',
      email: process.env.OWNER_EMAIL?.trim() || (isProd ? '' : 'owner@socialflow.local'),
      passwordHash,
      name: 'Channel Owner',
      createdAt: now,
      updatedAt: now
    },
    socialAccounts: {
      youtube: {
        id: 'acc-youtube',
        platform: 'youtube',
        accountName: 'YouTube Creator Channel',
        accountHandle: '@CreatorOfficial',
        isConnected: false,
        isTestMode: true,
        status: 'disconnected',
        createdAt: now,
        updatedAt: now
      },
      instagram: {
        id: 'acc-instagram',
        platform: 'instagram',
        accountName: 'Instagram Professional / Creator',
        accountHandle: '@creator_reels',
        isConnected: false,
        isTestMode: true,
        status: 'disconnected',
        createdAt: now,
        updatedAt: now
      },
      facebook: {
        id: 'acc-facebook',
        platform: 'facebook',
        accountName: 'Official Facebook Page',
        accountHandle: 'CreatorPageOfficial',
        isConnected: false,
        isTestMode: true,
        status: 'disconnected',
        createdAt: now,
        updatedAt: now
      },
      tiktok: {
        id: 'acc-tiktok',
        platform: 'tiktok',
        accountName: 'TikTok Creator Hub',
        accountHandle: '@creator_tok',
        isConnected: false,
        isTestMode: true,
        status: 'disconnected',
        createdAt: now,
        updatedAt: now
      }
    },
    googleDrive: {
      isConnected: false,
      folderName: 'SocialFlow_Videos',
      lastSyncedAt: now
    },
    media: {},
    posts: {},
    publishAttempts: [],
    settings: DEFAULT_SETTINGS
  };
}

class JsonDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDirectory();
    this.data = this.load();
  }

  private ensureDirectory() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(fileContent);
        // Merge in any missing defaults
        return {
          ...getInitialDatabase(),
          ...parsed,
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          socialAccounts: {
            ...getInitialDatabase().socialAccounts,
            ...(parsed.socialAccounts || {})
          }
        };
      }
    } catch (err) {
      console.error('Error reading database file, initializing clean database:', err);
    }
    const initial = getInitialDatabase();
    this.saveDirect(initial);
    return initial;
  }

  private saveDirect(data: DatabaseSchema) {
    try {
      this.ensureDirectory();
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving database to file:', err);
    }
  }

  public persist() {
    this.saveDirect(this.data);
  }

  // Owner methods
  public getOwner(): User {
    return this.data.owner;
  }

  public updateOwnerPassword(newPasswordHash: string, newEmail?: string): User {
    this.data.owner.passwordHash = newPasswordHash;
    if (newEmail) this.data.owner.email = newEmail;
    this.data.owner.updatedAt = new Date().toISOString();
    this.persist();
    return this.data.owner;
  }

  // Settings
  public getSettings(): AppSettings {
    return this.data.settings;
  }

  public updateSettings(updates: Partial<AppSettings>): AppSettings {
    this.data.settings = {
      ...this.data.settings,
      ...updates
    };
    this.persist();
    return this.data.settings;
  }

  // Social Accounts
  public getSocialAccounts(): SocialAccount[] {
    return Object.values(this.data.socialAccounts);
  }

  public getSocialAccount(platform: PlatformType): SocialAccount | undefined {
    return this.data.socialAccounts[platform];
  }

  public updateSocialAccount(platform: PlatformType, updates: Partial<SocialAccount>): SocialAccount {
    const existing = this.data.socialAccounts[platform] || {
      id: `acc-${platform}`,
      platform,
      accountName: platform.toUpperCase(),
      isConnected: false,
      status: 'disconnected',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updated: SocialAccount = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.data.socialAccounts[platform] = updated;
    this.persist();
    return updated;
  }

  // Google Drive Storage
  public getGoogleDriveAccount(): GoogleDriveAccount {
    if (!this.data.googleDrive) {
      this.data.googleDrive = {
        isConnected: false,
        folderName: 'SocialFlow_Videos',
        lastSyncedAt: new Date().toISOString()
      };
      this.persist();
    }
    return this.data.googleDrive;
  }

  public updateGoogleDriveAccount(updates: Partial<GoogleDriveAccount>): GoogleDriveAccount {
    this.data.googleDrive = {
      ...(this.getGoogleDriveAccount()),
      ...updates,
      lastSyncedAt: new Date().toISOString()
    };
    this.persist();
    return this.data.googleDrive;
  }

  // Media
  public saveMedia(media: MediaMetadata): MediaMetadata {
    this.data.media[media.id] = media;
    this.persist();
    return media;
  }

  public getMedia(id: string): MediaMetadata | undefined {
    return this.data.media[id];
  }

  public getAllMedia(): MediaMetadata[] {
    return Object.values(this.data.media);
  }

  public deleteMedia(id: string): boolean {
    if (this.data.media[id]) {
      delete this.data.media[id];
      this.persist();
      return true;
    }
    return false;
  }

  // Posts
  public getPosts(): Post[] {
    const posts = Object.values(this.data.posts);
    return posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getPost(id: string): Post | undefined {
    const post = this.data.posts[id];
    if (post && post.mediaId && !post.media) {
      post.media = this.getMedia(post.mediaId);
    }
    return post;
  }

  public savePost(post: Post): Post {
    post.updatedAt = new Date().toISOString();
    this.data.posts[post.id] = post;
    this.persist();
    return post;
  }

  public deletePost(id: string): boolean {
    if (this.data.posts[id]) {
      delete this.data.posts[id];
      this.persist();
      return true;
    }
    return false;
  }

  // Scheduler: Get all posts due for publishing
  public getDuePosts(nowIso: string): Post[] {
    const nowTime = new Date(nowIso).getTime();
    const posts = this.getPosts();

    return posts.filter(post => {
      if (post.status !== 'scheduled' && post.status !== 'processing') {
        return false;
      }

      // Check same_time mode
      if (post.schedulingMode === 'same_time' && post.globalScheduledAt) {
        const schedTime = new Date(post.globalScheduledAt).getTime();
        return schedTime <= nowTime;
      }

      // Check custom_time mode: if any platform's scheduledAt is due
      if (post.schedulingMode === 'custom_time') {
        const platforms = Object.values(post.platforms || {});
        return platforms.some(p => {
          if (!p || p.status !== 'scheduled' || !p.scheduledAt) return false;
          return new Date(p.scheduledAt).getTime() <= nowTime;
        });
      }

      return false;
    });
  }

  // Publish Attempts Log
  public logPublishAttempt(attempt: PublishAttemptLog): PublishAttemptLog {
    this.data.publishAttempts.unshift(attempt);
    if (this.data.publishAttempts.length > 500) {
      this.data.publishAttempts = this.data.publishAttempts.slice(0, 500);
    }
    this.persist();
    return attempt;
  }

  public getPublishAttempts(postId?: string): PublishAttemptLog[] {
    if (postId) {
      return this.data.publishAttempts.filter(a => a.postId === postId);
    }
    return this.data.publishAttempts;
  }

  // Dashboard Stats
  public getStats(): DashboardStats {
    const posts = Object.values(this.data.posts);
    const today = new Date().toISOString().slice(0, 10);

    const scheduled = posts.filter(p => p.status === 'scheduled');
    const failed = posts.filter(p => p.status === 'failed');
    const published = posts.filter(p => p.status === 'published' || p.status === 'partially_published');
    
    const publishedToday = posts.filter(p => {
      if (p.status !== 'published' && p.status !== 'partially_published') return false;
      return p.updatedAt.startsWith(today);
    });

    const accounts = Object.values(this.data.socialAccounts);
    const connected = accounts.filter(a => a.isConnected);

    // Find next upcoming scheduled post
    const upcoming = scheduled
      .filter(p => p.globalScheduledAt || Object.values(p.platforms).some(pl => pl?.scheduledAt))
      .sort((a, b) => {
        const timeA = new Date(a.globalScheduledAt || Object.values(a.platforms)[0]?.scheduledAt || '').getTime();
        const timeB = new Date(b.globalScheduledAt || Object.values(b.platforms)[0]?.scheduledAt || '').getTime();
        return timeA - timeB;
      });

    return {
      scheduledPostsCount: scheduled.length,
      publishedTodayCount: publishedToday.length,
      totalPublishedCount: published.length,
      failedPostsCount: failed.length,
      connectedPlatformsCount: connected.length,
      totalPlatformsCount: accounts.length,
      nextScheduledPost: upcoming[0]
    };
  }
}

export const db = new JsonDatabase();
