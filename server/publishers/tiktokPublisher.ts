import { PlatformPublisher, PublishRequest, PublishResult } from './types';
import { SocialAccount } from '../../src/types/index';

export class TikTokPublisher implements PlatformPublisher {
  public platform: 'tiktok' = 'tiktok';

  public validateAccount(account: SocialAccount): { valid: boolean; message?: string } {
    if (!account.isConnected && !account.isTestMode) {
      return { valid: false, message: 'TikTok account is not connected.' };
    }
    if (!account.isTestMode && !account.accessToken) {
      return { valid: false, message: 'Missing TikTok Creator access token.' };
    }
    return { valid: true };
  }

  public async publish(request: PublishRequest): Promise<PublishResult> {
    const { account, media, content } = request;

    // Sandbox / Test mode simulator
    if (account.isTestMode || !account.accessToken) {
      console.log(`[TikTokPublisher] Processing in sandbox/test mode for post ${request.postId}`);
      await new Promise(resolve => setTimeout(resolve, 1500));
      const simulatedPublishId = `tt_publish_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      return {
        success: true,
        externalPostId: simulatedPublishId,
        externalUrl: `https://www.tiktok.com/@${account.accountHandle || 'creator'}/video/${simulatedPublishId}`,
        rawResponse: {
          publish_id: simulatedPublishId,
          status: 'SUCCESS'
        }
      };
    }

    try {
      const hashtagsStr = (content.hashtags || []).map(h => (h.startsWith('#') ? h : `#${h}`)).join(' ');
      const fullTitle = `${content.caption || ''} ${hashtagsStr}`.trim().slice(0, 2200);

      // TikTok Content Posting API v2: Direct Post via Video URL
      // POST https://open.tiktokapis.com/v2/post/publish/video/init/
      const initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${account.accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8'
        },
        body: JSON.stringify({
          post_info: {
            title: fullTitle,
            privacy_level: 'PUBLIC_TO_EVERYONE',
            disable_duet: false,
            disable_comment: false,
            disable_stitch: false,
            video_cover_timestamp_ms: 1000
          },
          source_info: {
            source: 'PULL_FROM_URL',
            video_url: media.blobUrl || media.storageUrl
          }
        })
      });

      const initData: any = await initRes.json();

      if (!initRes.ok || initData?.error?.code !== 'ok') {
        if (initData?.error?.code === 'access_token_invalid' || initData?.error?.code === 'token_expired') {
          return {
            success: false,
            errorMessage: 'TikTok access token expired. Please reconnect your account.',
            requiresReauth: true
          };
        }
        return {
          success: false,
          errorMessage: `TikTok API error: ${initData?.error?.message || JSON.stringify(initData)}`
        };
      }

      const publishId = initData?.data?.publish_id;
      return {
        success: true,
        externalPostId: publishId,
        externalUrl: `https://www.tiktok.com`,
        rawResponse: initData
      };
    } catch (err: any) {
      console.error('[TikTokPublisher] Exception:', err);
      return {
        success: false,
        errorMessage: err?.message || 'Unexpected error publishing to TikTok'
      };
    }
  }
}

export const tiktokPublisher = new TikTokPublisher();
