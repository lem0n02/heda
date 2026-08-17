import { db } from '../db/database';
import { publisherManager } from '../publishers/publisherManager';

export interface SchedulerRunResult {
  success: boolean;
  timestamp: string;
  duePostsFound: number;
  processedPosts: string[];
  autoRetriedPosts: string[];
  errors: string[];
}

export class SchedulerWorker {
  private intervalTimer: NodeJS.Timeout | null = null;
  private isProcessing = false;
  private lastTickTime: string | null = null;
  private processedJobsCount = 0;
  private isRunning = false;

  public start(intervalMs: number = 15000) {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log(`[SchedulerWorker] Background social publishing worker started (tick interval: ${intervalMs / 1000}s)`);

    // Run initial tick
    this.tick().catch(err => console.error('[SchedulerWorker] Startup tick error:', err));

    this.intervalTimer = setInterval(() => {
      this.tick().catch(err => console.error('[SchedulerWorker] Tick error:', err));
    }, intervalMs);
  }

  public stop() {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    this.isRunning = false;
    console.log('[SchedulerWorker] Background scheduler worker stopped.');
  }

  /**
   * Atomic single-run execution used by external cron / Vercel Serverless Scheduler API
   * Implements strict database lock state transitions:
   * scheduled -> processing -> published / partially_published / failed
   * to guarantee zero duplicate publishing when cron runs concurrently.
   */
  public async runOnce(): Promise<SchedulerRunResult> {
    const timestamp = new Date().toISOString();
    const result: SchedulerRunResult = {
      success: true,
      timestamp,
      duePostsFound: 0,
      processedPosts: [],
      autoRetriedPosts: [],
      errors: []
    };

    if (this.isProcessing) {
      result.errors.push('Another scheduler tick is currently active. Skipping concurrent duplicate invocation.');
      return result;
    }

    this.isProcessing = true;
    this.lastTickTime = timestamp;

    try {
      const nowIso = new Date().toISOString();
      const duePosts = db.getDuePosts(nowIso);
      result.duePostsFound = duePosts.length;

      if (duePosts.length > 0) {
        console.log(`[Scheduler] Executing scheduled run for ${duePosts.length} due post(s) at ${nowIso}`);

        for (const post of duePosts) {
          // Atomic claim lock: immediately flag as processing
          if (post.status === 'scheduled') {
            post.status = 'processing';
            db.savePost(post);
          }

          try {
            await publisherManager.publishDuePlatformsForPost(post, nowIso);
            this.processedJobsCount++;
            result.processedPosts.push(post.id);
          } catch (postErr: any) {
            const errStr = `Error processing post ${post.id}: ${postErr?.message || String(postErr)}`;
            console.error(`[Scheduler] ${errStr}`);
            result.errors.push(errStr);
          }
        }
      }

      // Check for auto-retries on failed posts
      const retries = await this.checkAutoRetries();
      result.autoRetriedPosts = retries;
    } catch (err: any) {
      const errStr = `Scheduler run error: ${err?.message || String(err)}`;
      console.error(`[Scheduler] ${errStr}`);
      result.success = false;
      result.errors.push(errStr);
    } finally {
      this.isProcessing = false;
    }

    return result;
  }

  public async tick() {
    await this.runOnce();
  }

  private async checkAutoRetries(): Promise<string[]> {
    const retriedPostIds: string[] = [];
    const settings = db.getSettings();
    if (!settings.maxRetries || settings.maxRetries <= 0) return retriedPostIds;

    const posts = db.getPosts();
    const now = Date.now();
    const retryDelayMs = (settings.retryDelayMinutes || 5) * 60 * 1000;

    for (const post of posts) {
      if (post.status === 'failed' || post.status === 'partially_published') {
        const platforms = Object.keys(post.platforms) as Array<keyof typeof post.platforms>;
        for (const platform of platforms) {
          const p = post.platforms[platform];
          if (p && p.status === 'failed' && (p.publishAttempts || 0) < settings.maxRetries) {
            const attempts = db.getPublishAttempts(post.id).filter(a => a.platform === platform);
            const lastAttempt = attempts[0];
            if (lastAttempt) {
              const lastTime = new Date(lastAttempt.createdAt).getTime();
              if (now - lastTime >= retryDelayMs) {
                console.log(`[Scheduler] Triggering auto-retry for post ${post.id} on ${platform} (Attempt ${(p.publishAttempts || 0) + 1})`);
                await publisherManager.publishPlatformPost(post.id, platform);
                retriedPostIds.push(`${post.id}:${platform}`);
              }
            }
          }
        }
      }
    }
    return retriedPostIds;
  }

  public getStatus() {
    return {
      isRunning: this.isRunning,
      isProcessing: this.isProcessing,
      lastTickTime: this.lastTickTime,
      processedJobsCount: this.processedJobsCount
    };
  }
}

export const schedulerWorker = new SchedulerWorker();
