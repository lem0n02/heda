import { PlatformType, SocialAccount, MediaMetadata, PlatformContentData } from '../../src/types/index';

export interface PublishRequest {
  postId: string;
  platform: PlatformType;
  account: SocialAccount;
  media: MediaMetadata;
  content: PlatformContentData;
}

export interface PublishResult {
  success: boolean;
  externalPostId?: string;
  externalUrl?: string;
  errorMessage?: string;
  errorCode?: string;
  rawResponse?: Record<string, any>;
  requiresReauth?: boolean;
}

export interface PlatformPublisher {
  platform: PlatformType;
  publish(request: PublishRequest): Promise<PublishResult>;
  validateAccount(account: SocialAccount): { valid: boolean; message?: string };
}
