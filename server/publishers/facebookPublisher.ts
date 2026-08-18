import fs from 'fs';
import { PlatformPublisher, PublishRequest, PublishResult } from './types';
import { SocialAccount } from '../../src/types/index';

export class FacebookPublisher implements PlatformPublisher {
  public platform: 'facebook' = 'facebook';

  public validateAccount(account: SocialAccount): { valid: boolean; message?: string } {
    if (!account.isConnected && !account.isTestMode) {
      return { valid: false, message: 'Facebook Page account is not connected.' };
    }
    if (!account.isTestMode && !account.accessToken) {
      return { valid: false, message: 'Missing Facebook Page access token.' };
    }
    return { valid: true };
  }

  public async publish(request: PublishRequest): Promise<PublishResult> {
    const { account, media, content } = request;

    // Sandbox / Test mode simulator
    if (account.isTestMode || !account.accessToken) {
      console.log(`[FacebookPublisher] Processing in sandbox/test mode for post ${request.postId}`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      const simulatedReelId = `fb_reel_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      return {
        success: true,
        externalPostId: simulatedReelId,
        externalUrl: `https://www.facebook.com/reel/${simulatedReelId}/`,
        rawResponse: {
          video_id: simulatedReelId,
          success: true
        }
      };
    }

    try {
      const hashtagsStr = (content.hashtags || []).map(h => (h.startsWith('#') ? h : `#${h}`)).join(' ');
      const fullDescription = `${content.caption || ''}\n\n${hashtagsStr}`.trim();
      const pageId = account.platformUserId || 'me';

      // Step 1: Initialize upload session for Facebook Video Reels
      // POST https://graph.facebook.com/v21.0/{page-id}/video_reels
      const initUrl = new URL(`https://graph.facebook.com/v21.0/${pageId}/video_reels`);
      initUrl.searchParams.append('upload_phase', 'start');
      initUrl.searchParams.append('access_token', account.accessToken);

      const initRes = await fetch(initUrl.toString(), { method: 'POST' });
      const initData: any = await initRes.json();

      if (!initRes.ok || !initData.video_id) {
        if (initData?.error?.code === 190) {
          return {
            success: false,
            errorMessage: 'Facebook Page token expired. Please reconnect your Facebook account.',
            requiresReauth: true
          };
        }
        return {
          success: false,
          errorMessage: `Facebook Reel session init failed: ${initData?.error?.message || JSON.stringify(initData)}`
        };
      }

      const videoId = initData.video_id;
      const uploadUrl = initData.upload_url;

      // Step 1.5: Upload video binary to Facebook upload_url if provided
      if (uploadUrl) {
        let fileBuffer: Buffer | null = null;
        if (media.storagePath && fs.existsSync(media.storagePath)) {
          fileBuffer = fs.readFileSync(media.storagePath);
        } else if (media.blobUrl || (media.storageUrl && (media.storageUrl.startsWith('http://') || media.storageUrl.startsWith('https://')))) {
          const fetchRes = await fetch(media.blobUrl || media.storageUrl!);
          if (fetchRes.ok) {
            fileBuffer = Buffer.from(await fetchRes.arrayBuffer());
          }
        }

        if (fileBuffer) {
          await fetch(uploadUrl, {
            method: 'POST',
            headers: {
              'Authorization': `OAuth ${account.accessToken}`,
              'offset': '0',
              'file_size': fileBuffer.length.toString()
            },
            body: fileBuffer
          });
        }
      }

      // Step 2: Publish / Finish reel
      // POST https://graph.facebook.com/v21.0/{page-id}/video_reels
      const finishUrl = new URL(`https://graph.facebook.com/v21.0/${pageId}/video_reels`);
      finishUrl.searchParams.append('upload_phase', 'finish');
      finishUrl.searchParams.append('video_id', videoId);
      finishUrl.searchParams.append('video_state', 'PUBLISHED');
      finishUrl.searchParams.append('description', fullDescription);
      finishUrl.searchParams.append('access_token', account.accessToken);

      const finishRes = await fetch(finishUrl.toString(), { method: 'POST' });
      const finishData: any = await finishRes.json();

      if (!finishRes.ok || finishData.success === false) {
        return {
          success: false,
          errorMessage: `Facebook Reel publish failed: ${finishData?.error?.message || JSON.stringify(finishData)}`
        };
      }

      return {
        success: true,
        externalPostId: videoId,
        externalUrl: `https://www.facebook.com/reel/${videoId}/`,
        rawResponse: finishData
      };
    } catch (err: any) {
      console.error('[FacebookPublisher] Exception:', err);
      return {
        success: false,
        errorMessage: err?.message || 'Unexpected error publishing to Facebook'
      };
    }
  }
}

export const facebookPublisher = new FacebookPublisher();
