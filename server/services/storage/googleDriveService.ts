import fs from 'fs';
import path from 'path';
import { db } from '../../db/database';
import { MediaMetadata } from '../../../src/types/index';

export interface GoogleDriveConfig {
  clientId?: string;
  clientSecret?: string;
  refreshToken?: string;
  accessToken?: string;
  folderId?: string;
  isConnected: boolean;
  userEmail?: string;
}

export class GoogleDriveService {
  private config: GoogleDriveConfig = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID,
    isConnected: false
  };

  constructor() {
    this.syncConfigFromDb();
  }

  public syncConfigFromDb() {
    const settings = db.getSettings();
    const driveAccount = db.getGoogleDriveAccount();
    this.config = {
      clientId: process.env.GOOGLE_CLIENT_ID || (driveAccount as any)?.clientId,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || (driveAccount as any)?.clientSecret,
      refreshToken: driveAccount?.refreshToken,
      accessToken: driveAccount?.accessToken,
      folderId: driveAccount?.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID,
      isConnected: !!driveAccount?.isConnected,
      userEmail: driveAccount?.accountEmail
    };
  }

  public getStatus() {
    this.syncConfigFromDb();
    const hasClientId = !!(this.config.clientId || process.env.GOOGLE_CLIENT_ID);
    const hasClientSecret = !!(this.config.clientSecret || process.env.GOOGLE_CLIENT_SECRET);
    const hasTokens = !!(this.config.accessToken || this.config.refreshToken);

    return {
      isConfigured: hasClientId && hasClientSecret,
      isConnected: this.config.isConnected || hasTokens,
      userEmail: this.config.userEmail || (this.config.isConnected ? 'Google Account Connected' : undefined),
      folderName: 'SocialFlow_Videos',
      clientIdConfigured: hasClientId
    };
  }

  public async getValidAccessToken(): Promise<string | null> {
    this.syncConfigFromDb();
    if (this.config.accessToken) {
      return this.config.accessToken;
    }

    if (this.config.refreshToken && this.config.clientId && this.config.clientSecret) {
      try {
        const response = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: this.config.clientId,
            client_secret: this.config.clientSecret,
            refresh_token: this.config.refreshToken,
            grant_type: 'refresh_token'
          })
        });

        if (response.ok) {
          const data: any = await response.json();
          this.config.accessToken = data.access_token;
          db.updateGoogleDriveAccount({ accessToken: data.access_token });
          return data.access_token;
        }
      } catch (err) {
        console.error('[GoogleDriveService] Token refresh error:', err);
      }
    }

    return null;
  }

  public async uploadVideo(
    filePath: string,
    originalName: string,
    mimeType: string = 'video/mp4'
  ): Promise<{ driveFileId?: string; webViewLink?: string; isStoredInDrive: boolean; message: string }> {
    const status = this.getStatus();
    const token = await this.getValidAccessToken();

    // If Google Drive API token is not yet configured, save locally and notify user
    if (!token) {
      return {
        isStoredInDrive: false,
        message: status.isConfigured 
          ? 'Google Drive authentication required in Settings → Accounts' 
          : 'Google Drive client credentials not configured. Video stored locally on secure server disk.'
      };
    }

    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Local file not found at ${filePath}`);
      }

      const fileStats = fs.statSync(filePath);
      const metadata = {
        name: `SocialFlow_${Date.now()}_${originalName}`,
        mimeType,
        description: 'Uploaded by SocialFlow Personal Short Video Scheduler'
      };

      // Resumable or multipart upload to Google Drive v3
      const boundary = '-------314159265358979323846';
      const delimiter = `\r\n--${boundary}\r\n`;
      const closeDelimiter = `\r\n--${boundary}--`;

      const fileContent = fs.readFileSync(filePath);

      const multipartBody = Buffer.concat([
        Buffer.from(
          delimiter +
            'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
            JSON.stringify(metadata) +
            delimiter +
            `Content-Type: ${mimeType}\r\n` +
            'Content-Transfer-Encoding: binary\r\n\r\n'
        ),
        fileContent,
        Buffer.from(closeDelimiter)
      ]);

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
          'Content-Length': multipartBody.length.toString()
        },
        body: multipartBody
      });

      if (res.ok) {
        const driveData: any = await res.json();
        return {
          driveFileId: driveData.id,
          webViewLink: driveData.webViewLink,
          isStoredInDrive: true,
          message: 'Stored securely in Google Drive.'
        };
      } else {
        const errorText = await res.text();
        console.error('[GoogleDriveService] Drive API upload error:', errorText);
        return {
          isStoredInDrive: false,
          message: `Drive API returned error (${res.status}). Fallback to local server storage.`
        };
      }
    } catch (err: any) {
      console.error('[GoogleDriveService] Upload failed:', err);
      return {
        isStoredInDrive: false,
        message: `Drive upload error: ${err.message}. Stored in server cache.`
      };
    }
  }

  public async deleteVideo(driveFileId: string): Promise<boolean> {
    const token = await this.getValidAccessToken();
    if (!token || !driveFileId) return false;

    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.ok;
    } catch (err) {
      console.error('[GoogleDriveService] Delete error:', err);
      return false;
    }
  }
}

export const googleDriveService = new GoogleDriveService();
