import { put, del } from '@vercel/blob';

export interface VercelBlobUploadResult {
  url: string;
  downloadUrl: string;
  pathname: string;
  contentType?: string;
  size?: number;
}

export class VercelBlobService {
  /**
   * Returns true if BLOB_READ_WRITE_TOKEN environment variable is present and non-empty.
   */
  public isConfigured(): boolean {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    return !!token && token.length > 0;
  }

  /**
   * Uploads a video buffer directly to Vercel Blob.
   * Never stores videos permanently in local/server directories.
   */
  public async uploadVideo(
    fileBuffer: Buffer,
    originalFileName: string,
    mimeType: string = 'video/mp4'
  ): Promise<VercelBlobUploadResult> {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) {
      throw new Error('Production video storage is not configured.');
    }

    const cleanName = originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const pathname = `videos/${Date.now()}-${cleanName}`;

    const blob = await put(pathname, fileBuffer, {
      access: 'public',
      token,
      contentType: mimeType
    });

    return {
      url: blob.url,
      downloadUrl: blob.downloadUrl,
      pathname: blob.pathname,
      contentType: blob.contentType,
      size: fileBuffer.length
    };
  }

  /**
   * Deletes a blob object from Vercel Blob safely and idempotently.
   * If the blob is already missing or deletion fails with 404, handles cleanly.
   */
  public async deleteBlob(urlOrPathname: string): Promise<boolean> {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token || !urlOrPathname) {
      return false;
    }

    // Only attempt deletion on actual Vercel Blob URLs or pathnames
    if (!urlOrPathname.includes('blob.vercel-storage.com') && !urlOrPathname.startsWith('videos/')) {
      return false;
    }

    try {
      await del(urlOrPathname, { token });
      return true;
    } catch (err: any) {
      console.warn(`[VercelBlobService] Handled notice during deletion of ${urlOrPathname}:`, err?.message || String(err));
      return false;
    }
  }

  public getStatus() {
    return {
      provider: 'vercel_blob',
      isConfigured: this.isConfigured()
    };
  }
}

export const vercelBlobService = new VercelBlobService();
