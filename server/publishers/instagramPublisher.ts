import { PlatformPublisher, PublishRequest, PublishResult } from './types';
import { SocialAccount } from '../../src/types/index';

export class InstagramPublisher implements PlatformPublisher {
  public platform: 'instagram' = 'instagram';

  public validateAccount(account: SocialAccount): { valid: boolean; message?: string } {
    if (!account.isConnected && !account.isTestMode) {
      return { valid: false, message: 'Instagram Creator/Business account is not connected.' };
    }
    if (!account.isTestMode && !account.accessToken) {
      return { valid: false, message: 'Missing Instagram User Access Token.' };
    }
    return { valid: true };
  }

  public async publish(request: PublishRequest): Promise<PublishResult> {
    const { account, media, content } = request;

    // Sandbox / Test mode simulator
    if (account.isTestMode || !account.accessToken) {
      console.log(`[InstagramPublisher] Processing in sandbox/test mode for post ${request.postId}`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      const simulatedMediaId = `ig_reel_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      return {
        success: true,
        externalPostId: simulatedMediaId,
        externalUrl: `https://www.instagram.com/reel/${simulatedMediaId}/`,
        rawResponse: {
          id: simulatedMediaId,
          status_code: 'FINISHED'
        }
      };
    }

    try {
      const hashtagsStr = (content.hashtags || []).map(h => (h.startsWith('#') ? h : `#${h}`)).join(' ');
      const fullCaption = `${content.caption || ''}\n\n${hashtagsStr}`.trim();
      const igUserId = account.platformUserId || 'me';

      // Step 1: Create IG Container for Reels
      // POST https://graph.facebook.com/v21.0/{ig-user-id}/media
      const videoSourceUrl = media.blobUrl || media.storageUrl;
      const createUrl = new URL(`https://graph.facebook.com/v21.0/${igUserId}/media`);
      createUrl.searchParams.append('media_type', 'REELS');
      if (videoSourceUrl) {
        createUrl.searchParams.append('video_url', videoSourceUrl);
      }
      createUrl.searchParams.append('caption', fullCaption);
      createUrl.searchParams.append('access_token', account.accessToken);

      const createRes = await fetch(createUrl.toString(), { method: 'POST' });
      const createData: any = await createRes.json();

      if (!createRes.ok || !createData.id) {
        if (createData?.error?.code === 190) {
          return {
            success: false,
            errorMessage: 'Instagram access token expired. Please reconnect your account in Settings.',
            requiresReauth: true
          };
        }
        return {
          success: false,
          errorMessage: `Instagram Container creation failed: ${createData?.error?.message || JSON.stringify(createData)}`
        };
      }

      const containerId = createData.id;

      // Step 2: Poll container status until FINISHED
      let isReady = false;
      let attempts = 0;
      const maxAttempts = 15;

      while (!isReady && attempts < maxAttempts) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 3000));

        const statusRes = await fetch(
          `https://graph.facebook.com/v21.0/${containerId}?fields=status_code,status&access_token=${account.accessToken}`
        );
        const statusData: any = await statusRes.json();

        if (statusData.status_code === 'FINISHED') {
          isReady = true;
          break;
        } else if (statusData.status_code === 'ERROR') {
          return {
            success: false,
            errorMessage: `Instagram video processing failed: ${statusData.status || 'Encoding error'}`
          };
        }
      }

      if (!isReady) {
        return {
          success: false,
          errorMessage: 'Instagram video encoding timed out. Post queued for retry.'
        };
      }

      // Step 3: Publish container
      // POST https://graph.facebook.com/v21.0/{ig-user-id}/media_publish
      const publishUrl = new URL(`https://graph.facebook.com/v21.0/${igUserId}/media_publish`);
      publishUrl.searchParams.append('creation_id', containerId);
      publishUrl.searchParams.append('access_token', account.accessToken);

      const publishRes = await fetch(publishUrl.toString(), { method: 'POST' });
      const publishData: any = await publishRes.json();

      if (!publishRes.ok || !publishData.id) {
        return {
          success: false,
          errorMessage: `Instagram publishing failed: ${publishData?.error?.message || JSON.stringify(publishData)}`
        };
      }

      return {
        success: true,
        externalPostId: publishData.id,
        externalUrl: `https://www.instagram.com/reel/${publishData.id}/`,
        rawResponse: publishData
      };
    } catch (err: any) {
      console.error('[InstagramPublisher] Exception:', err);
      return {
        success: false,
        errorMessage: err?.message || 'Unexpected error publishing to Instagram'
      };
    }
  }
}

export const instagramPublisher = new InstagramPublisher();
