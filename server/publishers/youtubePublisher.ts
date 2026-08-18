import fs from 'fs';
import { PlatformPublisher, PublishRequest, PublishResult } from './types';
import { SocialAccount } from '../../src/types/index';

export class YouTubePublisher implements PlatformPublisher {
  public platform: 'youtube' = 'youtube';

  public validateAccount(account: SocialAccount): { valid: boolean; message?: string } {
    if (!account.isConnected && !account.isTestMode) {
      return { valid: false, message: 'YouTube account is not connected. Please authenticate via Google OAuth.' };
    }
    if (!account.isTestMode && !account.accessToken) {
      return { valid: false, message: 'Missing YouTube OAuth access token. Please reconnect your account.' };
    }
    return { valid: true };
  }

  public async publish(request: PublishRequest): Promise<PublishResult> {
    const { account, media, content } = request;

    // Sandbox / Test mode simulator
    if (account.isTestMode || !account.accessToken) {
      console.log(`[YouTubePublisher] Processing in sandbox/test mode for post ${request.postId}`);
      // Simulate real short processing latency
      await new Promise(resolve => setTimeout(resolve, 1500));
      const simulatedVideoId = `yt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      return {
        success: true,
        externalPostId: simulatedVideoId,
        externalUrl: `https://www.youtube.com/shorts/${simulatedVideoId}`,
        rawResponse: {
          kind: 'youtube#video',
          id: simulatedVideoId,
          status: { uploadStatus: 'processed', privacyStatus: 'public' }
        }
      };
    }

    try {
      // Live YouTube Data API v3 Upload
      const fullTitle = `${content.title || media.fileName} #Shorts`.slice(0, 100);
      const hashtagsStr = (content.hashtags || []).map(h => (h.startsWith('#') ? h : `#${h}`)).join(' ');
      const fullDescription = `${content.description || ''}\n\n${hashtagsStr}`.trim();

      const metadata = {
        snippet: {
          title: fullTitle,
          description: fullDescription,
          tags: (content.hashtags || []).map(h => h.replace(/^#/, '')),
          categoryId: '22' // People & Blogs
        },
        status: {
          privacyStatus: 'public',
          selfDeclaredMadeForKids: false
        }
      };

      // In production with live tokens, call YouTube Resumable Upload
      // POST https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status
      const initResponse = await fetch(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${account.accessToken}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Type': media.mimeType || 'video/mp4'
          },
          body: JSON.stringify(metadata)
        }
      );

      if (!initResponse.ok) {
        const errorBody = await initResponse.text();
        if (initResponse.status === 401) {
          return {
            success: false,
            errorMessage: 'YouTube authentication expired. Please reconnect your Google account.',
            requiresReauth: true
          };
        }
        return {
          success: false,
          errorMessage: `YouTube API Error (${initResponse.status}): ${errorBody}`
        };
      }

      const uploadUrl = initResponse.headers.get('location');
      if (!uploadUrl) {
        return {
          success: false,
          errorMessage: 'Failed to obtain YouTube resumable upload location URL.'
        };
      }

      // Read file binary from local disk or cloud Blob URL and stream to uploadUrl
      let fileBuffer: Buffer | null = null;

      if (media.storagePath && fs.existsSync(media.storagePath)) {
        fileBuffer = fs.readFileSync(media.storagePath);
      } else if (media.storageUrl && (media.storageUrl.startsWith('http://') || media.storageUrl.startsWith('https://'))) {
        const fetchRes = await fetch(media.storageUrl);
        if (!fetchRes.ok) {
          return {
            success: false,
            errorMessage: `Failed to download video from storage URL (${fetchRes.status} ${fetchRes.statusText})`
          };
        }
        fileBuffer = Buffer.from(await fetchRes.arrayBuffer());
      } else if (media.blobUrl) {
        const fetchRes = await fetch(media.blobUrl);
        if (!fetchRes.ok) {
          return {
            success: false,
            errorMessage: `Failed to download video from Vercel Blob (${fetchRes.status} ${fetchRes.statusText})`
          };
        }
        fileBuffer = Buffer.from(await fetchRes.arrayBuffer());
      }

      if (!fileBuffer) {
        return {
          success: false,
          errorMessage: `Video file not accessible from storage path or cloud storage URL.`
        };
      }
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': media.mimeType || 'video/mp4',
          'Content-Length': fileBuffer.length.toString()
        },
        body: fileBuffer
      });

      if (!uploadResponse.ok) {
        const errText = await uploadResponse.text();
        return {
          success: false,
          errorMessage: `YouTube video chunk upload failed: ${errText}`
        };
      }

      const videoData: any = await uploadResponse.json();
      return {
        success: true,
        externalPostId: videoData.id,
        externalUrl: `https://www.youtube.com/shorts/${videoData.id}`,
        rawResponse: videoData
      };
    } catch (err: any) {
      console.error('[YouTubePublisher] Exception:', err);
      return {
        success: false,
        errorMessage: err?.message || 'Unexpected error occurred during YouTube upload'
      };
    }
  }
}

export const youtubePublisher = new YouTubePublisher();
