import { 
  User, 
  SocialAccount, 
  Post, 
  AppSettings, 
  DashboardStats, 
  PlatformType, 
  MediaMetadata, 
  PublishAttemptLog,
  GoogleDriveAccount
} from '../types/index';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

async function request<T = any>(
  endpoint: string, 
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string; status: number }> {
  try {
    const headers = new Headers(options.headers || {});
    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(endpoint, {
      ...options,
      headers
    });

    let json: any = {};
    try {
      json = await res.json();
    } catch (e) {
      json = {};
    }

    if (!res.ok) {
      const errorMsg = json?.error || json?.message || `Request failed (${res.status})`;
      return {
        success: false,
        error: errorMsg,
        status: res.status
      };
    }

    return {
      success: true,
      data: json,
      status: res.status
    };
  } catch (err: any) {
    console.error(`API Request Error [${endpoint}]:`, err);
    return {
      success: false,
      error: err?.message || 'Network error or server unreachable',
      status: 0
    };
  }
}

export const api = {
  // Auth
  auth: {
    async login(email: string, password: string): Promise<ApiResponse<{ token: string; user: User }>> {
      const res = await request<{ success: boolean; token: string; user: User; error?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res.success && res.data) {
        const payload = (res.data as any).data || res.data;
        return { success: true, data: payload as any };
      }
      return { success: false, error: res.error || 'Invalid email or password.' };
    },

    async getMe(): Promise<ApiResponse<User>> {
      const res = await request<{ success: boolean; data?: User; id?: string; email?: string; name?: string }>('/api/auth/me');
      if (res.success && res.data) {
        const userData = (res.data as any).data || res.data;
        return { success: true, data: userData as User };
      }
      return { success: false, error: res.error };
    },

    async logout(): Promise<ApiResponse> {
      const res = await request('/api/auth/logout', { method: 'POST' });
      return { success: res.success, error: res.error };
    },

    async changePassword(currentPassword: string, newPassword: string, newEmail?: string): Promise<ApiResponse> {
      const res = await request('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, newEmail })
      });
      return { success: res.success, message: res.data?.message, error: res.error };
    }
  },

  // Media & Storage
  media: {
    async uploadVideo(
      file: File,
      metadata?: {
        duration?: number;
        width?: number;
        height?: number;
        aspectRatio?: string;
        previewFrameBase64?: string;
      }
    ): Promise<ApiResponse<{ media: MediaMetadata; storageStatus?: { isStoredInDrive: boolean; driveFileId?: string; message: string } }>> {
      const formData = new FormData();
      formData.append('video', file);
      if (metadata?.duration) formData.append('duration', metadata.duration.toString());
      if (metadata?.width) formData.append('width', metadata.width.toString());
      if (metadata?.height) formData.append('height', metadata.height.toString());
      if (metadata?.aspectRatio) formData.append('aspectRatio', metadata.aspectRatio);
      if (metadata?.previewFrameBase64) formData.append('previewFrameBase64', metadata.previewFrameBase64);

      const res = await request<{ success: boolean; media: MediaMetadata; storageStatus?: any }>('/api/media/upload', {
        method: 'POST',
        body: formData
      });
      return { success: res.success, data: res.data, error: res.error };
    },

    async getMedia(id: string): Promise<ApiResponse<MediaMetadata>> {
      const res = await request<{ success: boolean; media: MediaMetadata }>(`/api/media/${id}`);
      return { success: res.success, data: res.data?.media, error: res.error };
    },

    async getGoogleDriveStatus(): Promise<ApiResponse<GoogleDriveAccount & { isConfigured: boolean }>> {
      const res = await request<{ success: boolean; storage: any }>('/api/storage/google-drive');
      return { success: res.success, data: res.data?.storage, error: res.error };
    },

    async connectGoogleDrive(params: {
      accountEmail?: string;
      clientId?: string;
      clientSecret?: string;
      accessToken?: string;
      refreshToken?: string;
    }): Promise<ApiResponse<GoogleDriveAccount>> {
      const res = await request<{ success: boolean; storage: GoogleDriveAccount }>('/api/storage/google-drive/connect', {
        method: 'POST',
        body: JSON.stringify(params)
      });
      return { success: res.success, data: res.data?.storage, error: res.error };
    },

    async disconnectGoogleDrive(): Promise<ApiResponse<GoogleDriveAccount>> {
      const res = await request<{ success: boolean; storage: GoogleDriveAccount }>('/api/storage/google-drive/disconnect', {
        method: 'POST'
      });
      return { success: res.success, data: res.data?.storage, error: res.error };
    }
  },

  // AI Generation (Gemini with free-first policy)
  ai: {
    async generateContent(params: {
      fileName: string;
      duration?: number;
      resolution?: string;
      aspectRatio?: string;
      contextPrompt?: string;
      previewFrameBase64?: string;
      language?: 'en' | 'bn';
      tone?: string;
    }): Promise<ApiResponse<{ content: any; model: string; isFallback?: boolean; note?: string }>> {
      const res = await request<{ success: boolean; content: any; model: string; isFallback?: boolean; note?: string; error?: string }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify(params)
      });
      return {
        success: res.success,
        data: res.data,
        error: res.error
      };
    },

    async regeneratePlatform(params: {
      platform: PlatformType;
      customInstructions?: string;
      currentContent?: any;
      videoInput?: {
        fileName: string;
        contextPrompt?: string;
      };
    }): Promise<ApiResponse<{ content: any }>> {
      const res = await request<{ success: boolean; content: any; error?: string }>('/api/ai/regenerate', {
        method: 'POST',
        body: JSON.stringify(params)
      });
      return {
        success: res.success,
        data: res.data,
        error: res.error
      };
    }
  },

  // Posts CRUD & Workflow
  posts: {
    async getPosts(status?: string): Promise<ApiResponse<Post[]>> {
      const url = status ? `/api/posts?status=${status}` : '/api/posts';
      const res = await request<{ success?: boolean; posts: Post[] }>(url);
      return { success: res.success, data: res.data?.posts || [], error: res.error };
    },

    async getPostById(id: string): Promise<ApiResponse<{ post: Post; attempts: PublishAttemptLog[] }>> {
      const res = await request<{ success?: boolean; post: Post; attempts: PublishAttemptLog[] }>(`/api/posts/${id}`);
      return {
        success: res.success,
        data: res.data,
        error: res.error
      };
    },

    async createPost(payload: Partial<Post>): Promise<ApiResponse<Post>> {
      const res = await request<{ success: boolean; post: Post }>('/api/posts', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      return { success: res.success, data: res.data?.post, error: res.error };
    },

    async updatePost(id: string, payload: Partial<Post>): Promise<ApiResponse<Post>> {
      const res = await request<{ success: boolean; post: Post }>(`/api/posts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      return { success: res.success, data: res.data?.post, error: res.error };
    },

    async deletePost(id: string): Promise<ApiResponse> {
      const res = await request(`/api/posts/${id}`, { method: 'DELETE' });
      return { success: res.success, error: res.error };
    },

    async publishNow(id: string, platform?: PlatformType): Promise<ApiResponse<{ results?: any; post?: Post }>> {
      const res = await request<{ success: boolean; results?: any; post?: Post }>(`/api/posts/${id}/publish-now`, {
        method: 'POST',
        body: JSON.stringify({ platform })
      });
      return { success: res.success, data: res.data, error: res.error };
    },

    async retryPost(id: string, platform?: PlatformType): Promise<ApiResponse<{ post?: Post }>> {
      const res = await request<{ success: boolean; post?: Post }>(`/api/posts/${id}/retry`, {
        method: 'POST',
        body: JSON.stringify({ platform })
      });
      return { success: res.success, data: res.data, error: res.error };
    },

    async cancelPost(id: string): Promise<ApiResponse<{ post?: Post }>> {
      const res = await request<{ success: boolean; post?: Post }>(`/api/posts/${id}/cancel`, {
        method: 'POST'
      });
      return { success: res.success, data: res.data, error: res.error };
    }
  },

  // Social Accounts
  accounts: {
    async getAccounts(): Promise<ApiResponse<SocialAccount[]>> {
      const res = await request<{ success?: boolean; accounts: SocialAccount[] }>('/api/social-accounts');
      return { success: res.success, data: res.data?.accounts || [], error: res.error };
    },

    async updateAccount(platform: PlatformType, updates: Partial<SocialAccount>): Promise<ApiResponse<SocialAccount>> {
      const res = await request<{ success: boolean; account: SocialAccount }>(`/api/social-accounts/${platform}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      return { success: res.success, data: res.data?.account, error: res.error };
    },

    async connectAccount(
      platform: PlatformType, 
      details: { accountName?: string; accountHandle?: string; isTestMode?: boolean; accessToken?: string; refreshToken?: string }
    ): Promise<ApiResponse<SocialAccount>> {
      const res = await request<{ success: boolean; account: SocialAccount }>(`/api/social-accounts/${platform}/connect`, {
        method: 'POST',
        body: JSON.stringify(details)
      });
      return { success: res.success, data: res.data?.account, error: res.error };
    },

    async disconnectAccount(platform: PlatformType): Promise<ApiResponse<SocialAccount>> {
      const res = await request<{ success: boolean; account: SocialAccount }>(`/api/social-accounts/${platform}/disconnect`, {
        method: 'POST'
      });
      return { success: res.success, data: res.data?.account, error: res.error };
    },

    async testAccount(platform: PlatformType): Promise<ApiResponse<{ message: string }>> {
      const res = await request<{ success: boolean; message: string }>(`/api/social-accounts/${platform}/test`, {
        method: 'POST'
      });
      return { success: res.success, message: res.data?.message, error: res.error };
    }
  },

  // Dashboard & Logs
  dashboard: {
    async getStats(): Promise<ApiResponse<DashboardStats & { worker?: any }>> {
      const res = await request<DashboardStats & { worker?: any }>('/api/dashboard/stats');
      return { success: res.success, data: res.data, error: res.error };
    },

    async getHistory(): Promise<ApiResponse<{ posts: Post[]; attempts: PublishAttemptLog[] }>> {
      const res = await request<{ success?: boolean; posts: Post[]; attempts: PublishAttemptLog[] }>('/api/history');
      return { success: res.success, data: res.data, error: res.error };
    },

    async getHistoryLogs(postId?: string): Promise<ApiResponse<PublishAttemptLog[]>> {
      const url = postId ? `/api/history/logs?postId=${postId}` : '/api/history/logs';
      const res = await request<{ success?: boolean; attempts: PublishAttemptLog[] }>(url);
      return { success: res.success, data: res.data?.attempts || [], error: res.error };
    },

    async getCalendar(): Promise<ApiResponse<Post[]>> {
      const res = await request<{ success?: boolean; posts: Post[] }>('/api/calendar');
      return { success: res.success, data: res.data?.posts || [], error: res.error };
    }
  },

  // Settings
  settings: {
    async getSettings(): Promise<ApiResponse<AppSettings>> {
      const res = await request<{ success?: boolean; settings: AppSettings }>('/api/settings');
      return { success: res.success, data: res.data?.settings, error: res.error };
    },

    async updateSettings(settings: Partial<AppSettings>): Promise<ApiResponse<AppSettings>> {
      const res = await request<{ success: boolean; settings: AppSettings }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      return { success: res.success, data: res.data?.settings, error: res.error };
    }
  }
};
