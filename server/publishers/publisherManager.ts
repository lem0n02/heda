import { db } from '../db/database';
import { youtubePublisher } from './youtubePublisher';
import { instagramPublisher } from './instagramPublisher';
import { facebookPublisher } from './facebookPublisher';
import { tiktokPublisher } from './tiktokPublisher';
import { PlatformPublisher, PublishResult } from './types';
import { PlatformType, Post, PublishAttemptLog, PlatformPostStatus, PostStatus } from '../../src/types/index';

class PublisherManager {
  private publishers: Record<PlatformType, PlatformPublisher> = {
    youtube: youtubePublisher,
    instagram: instagramPublisher,
    facebook: facebookPublisher,
    tiktok: tiktokPublisher
  };

  public getPublisher(platform: PlatformType): PlatformPublisher {
    return this.publishers[platform];
  }

  public async publishPlatformPost(postId: string, platform: PlatformType): Promise<PublishResult> {
    const post = db.getPost(postId);
    if (!post) {
      return { success: false, errorMessage: `Post not found: ${postId}` };
    }

    const platformContent = post.platforms[platform];
    if (!platformContent) {
      return { success: false, errorMessage: `Platform ${platform} not configured for post ${postId}` };
    }

    const media = db.getMedia(post.mediaId);
    if (!media) {
      return { success: false, errorMessage: `Associated media file not found for post ${postId}` };
    }

    const account = db.getSocialAccount(platform);
    if (!account) {
      return { success: false, errorMessage: `Social account profile not configured for ${platform}` };
    }

    const publisher = this.publishers[platform];
    const validation = publisher.validateAccount(account);
    if (!validation.valid) {
      const errorLog: PublishAttemptLog = {
        id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        postId,
        platform,
        attemptNumber: (platformContent.publishAttempts || 0) + 1,
        status: 'failed',
        errorMessage: validation.message || 'Account validation failed',
        createdAt: new Date().toISOString()
      };
      db.logPublishAttempt(errorLog);

      platformContent.status = 'failed';
      platformContent.errorMessage = validation.message;
      platformContent.publishAttempts = (platformContent.publishAttempts || 0) + 1;
      this.recalculatePostStatus(post);
      db.savePost(post);

      return { success: false, errorMessage: validation.message };
    }

    // Set platform status to publishing
    platformContent.status = 'publishing';
    post.status = 'publishing';
    db.savePost(post);

    const attemptNumber = (platformContent.publishAttempts || 0) + 1;
    console.log(`[PublisherManager] Publishing post ${postId} to ${platform} (attempt ${attemptNumber})...`);

    const result = await publisher.publish({
      postId,
      platform,
      account,
      media,
      content: platformContent
    });

    // Log the attempt
    const attemptLog: PublishAttemptLog = {
      id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      postId,
      platform,
      attemptNumber,
      status: result.success ? 'success' : 'failed',
      errorMessage: result.errorMessage,
      responseSummary: result.rawResponse ? JSON.stringify(result.rawResponse).slice(0, 300) : undefined,
      createdAt: new Date().toISOString()
    };
    db.logPublishAttempt(attemptLog);

    platformContent.publishAttempts = attemptNumber;

    if (result.success) {
      platformContent.status = 'published';
      platformContent.publishedAt = new Date().toISOString();
      platformContent.externalPostId = result.externalPostId;
      platformContent.externalUrl = result.externalUrl;
      platformContent.errorMessage = undefined;
    } else {
      platformContent.status = 'failed';
      platformContent.errorMessage = result.errorMessage;
      if (result.requiresReauth) {
        db.updateSocialAccount(platform, {
          status: 'expired',
          lastError: result.errorMessage
        });
      }
    }

    this.recalculatePostStatus(post);
    db.savePost(post);

    return result;
  }

  public async publishDuePlatformsForPost(post: Post, nowIso: string = new Date().toISOString()): Promise<void> {
    const nowTime = new Date(nowIso).getTime();
    const platformsToPublish: PlatformType[] = [];

    if (post.schedulingMode === 'same_time') {
      const schedTime = post.globalScheduledAt ? new Date(post.globalScheduledAt).getTime() : 0;
      if (schedTime <= nowTime) {
        (Object.keys(post.platforms) as PlatformType[]).forEach(platform => {
          const p = post.platforms[platform];
          if (p && (p.status === 'scheduled' || p.status === 'pending')) {
            platformsToPublish.push(platform);
          }
        });
      }
    } else {
      (Object.keys(post.platforms) as PlatformType[]).forEach(platform => {
        const p = post.platforms[platform];
        if (p && (p.status === 'scheduled' || p.status === 'pending') && p.scheduledAt) {
          const pTime = new Date(p.scheduledAt).getTime();
          if (pTime <= nowTime) {
            platformsToPublish.push(platform);
          }
        }
      });
    }

    if (platformsToPublish.length > 0) {
      console.log(`[PublisherManager] Executing ${platformsToPublish.length} platform publishers for post: ${post.title || post.id}`);
      for (const platform of platformsToPublish) {
        await this.publishPlatformPost(post.id, platform);
      }
    }
  }

  public recalculatePostStatus(post: Post) {
    const platforms = Object.values(post.platforms).filter(Boolean);
    if (platforms.length === 0) {
      return;
    }

    const allPublished = platforms.every(p => p.status === 'published');
    const somePublished = platforms.some(p => p.status === 'published');
    const allFailed = platforms.every(p => p.status === 'failed');
    const anyPublishing = platforms.some(p => p.status === 'publishing');
    const anyScheduled = platforms.some(p => p.status === 'scheduled' || p.status === 'pending');

    if (allPublished) {
      post.status = 'published';
    } else if (anyPublishing) {
      post.status = 'publishing';
    } else if (somePublished && (allFailed || !anyScheduled)) {
      post.status = 'partially_published';
    } else if (allFailed) {
      post.status = 'failed';
    } else if (anyScheduled) {
      post.status = 'scheduled';
    }
  }
}

export const publisherManager = new PublisherManager();
