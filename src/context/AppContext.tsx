import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  User, 
  SocialAccount, 
  Post, 
  AppSettings, 
  DashboardStats, 
  PlatformType,
  GoogleDriveAccount
} from '../types/index';
import { Language, TranslationKey, t as translateHelper } from '../translations/index';
import { api } from '../services/api';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface AppContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string>) => string;
  accounts: SocialAccount[];
  posts: Post[];
  stats: (DashboardStats & { worker?: { isRunning: boolean; lastTickTime: string | null; processedJobsCount: number } }) | null;
  settings: AppSettings | null;
  googleDrive: (GoogleDriveAccount & { isConfigured?: boolean }) | null;
  toasts: ToastMessage[];
  addToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  removeToast: (id: string) => void;
  login: (user: User) => void;
  logout: () => Promise<void>;
  refreshAll: () => Promise<void>;
  refreshPosts: () => Promise<void>;
  refreshAccounts: () => Promise<void>;
  refreshStats: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshGoogleDrive: () => Promise<void>;
  updateSettings: (newSettings: Partial<AppSettings>) => Promise<boolean>;
  editingPost: Post | null;
  setEditingPost: (post: Post | null) => void;
  viewingPost: Post | null;
  setViewingPost: (post: Post | null) => void;
  editPost: (post: Post) => void;
  publishPostNow: (id: string, platform?: PlatformType) => Promise<boolean>;
  retryPost: (id: string, platform?: PlatformType) => Promise<boolean>;
  cancelPost: (id: string) => Promise<boolean>;
  deletePost: (id: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [lang, setLangState] = useState<Language>('en');
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [googleDrive, setGoogleDrive] = useState<any>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [viewingPost, setViewingPost] = useState<Post | null>(null);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('socialflow_lang', newLang);
  };

  const addToast = useCallback((type: 'success' | 'error' | 'info', title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const t = useCallback((key: TranslationKey, params?: Record<string, string>) => {
    return translateHelper(key, lang, params);
  }, [lang]);

  const refreshAccounts = useCallback(async () => {
    const res = await api.accounts.getAccounts();
    if (res.success && res.data) {
      setAccounts(res.data);
    }
  }, []);

  const refreshPosts = useCallback(async () => {
    const res = await api.posts.getPosts();
    if (res.success && res.data) {
      setPosts(res.data);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    const res = await api.dashboard.getStats();
    if (res.success && res.data) {
      setStats(res.data);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    const res = await api.settings.getSettings();
    if (res.success && res.data) {
      setSettings(res.data);
      if (res.data.defaultLanguage) {
        const savedLang = localStorage.getItem('socialflow_lang') as Language;
        if (!savedLang) {
          setLangState(res.data.defaultLanguage);
        }
      }
    }
  }, []);

  const refreshGoogleDrive = useCallback(async () => {
    const res = await api.media.getGoogleDriveStatus();
    if (res.success && res.data) {
      setGoogleDrive(res.data);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      refreshAccounts(),
      refreshPosts(),
      refreshStats(),
      refreshSettings(),
      refreshGoogleDrive()
    ]);
  }, [refreshAccounts, refreshPosts, refreshStats, refreshSettings, refreshGoogleDrive]);

  const updateSettings = async (newSettings: Partial<AppSettings>): Promise<boolean> => {
    const res = await api.settings.updateSettings(newSettings);
    if (res.success && res.data) {
      setSettings(res.data);
      addToast('success', 'Settings updated successfully');
      return true;
    }
    addToast('error', 'Failed to save settings', res.error);
    return false;
  };

  const login = (userData: User) => {
    setUser(userData);
    setIsAuthenticated(true);
    setCurrentTab('dashboard');
    refreshAll();
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } catch (e) {
      // Continue client cleanup
    }
    setUser(null);
    setIsAuthenticated(false);
    setCurrentTab('dashboard');
  };

  const editPost = (post: Post) => {
    setEditingPost(post);
    setViewingPost(null);
    setCurrentTab('create');
  };

  const publishPostNow = async (id: string, platform?: PlatformType): Promise<boolean> => {
    addToast('info', 'Publishing triggered...', 'Connecting to social API services');
    const res = await api.posts.publishNow(id, platform);
    if (res.success) {
      addToast('success', 'Publishing executed', 'Check post logs in History.');
      refreshPosts();
      refreshStats();
      return true;
    }
    addToast('error', 'Publishing failed', res.error);
    return false;
  };

  const retryPost = async (id: string, platform?: PlatformType): Promise<boolean> => {
    addToast('info', 'Retrying post distribution...');
    const res = await api.posts.retryPost(id, platform);
    if (res.success) {
      addToast('success', 'Retry completed');
      refreshPosts();
      refreshStats();
      return true;
    }
    addToast('error', 'Retry failed', res.error);
    return false;
  };

  const cancelPost = async (id: string): Promise<boolean> => {
    const res = await api.posts.cancelPost(id);
    if (res.success) {
      addToast('success', 'Scheduled post cancelled');
      refreshPosts();
      refreshStats();
      return true;
    }
    addToast('error', 'Failed to cancel post', res.error);
    return false;
  };

  const deletePost = async (id: string): Promise<boolean> => {
    const res = await api.posts.deletePost(id);
    if (res.success) {
      addToast('success', 'Post removed');
      refreshPosts();
      refreshStats();
      return true;
    }
    addToast('error', 'Failed to delete post', res.error);
    return false;
  };

  // Initial load
  useEffect(() => {
    const savedLang = localStorage.getItem('socialflow_lang') as Language;
    if (savedLang) {
      setLangState(savedLang);
    }

    const checkAuth = async () => {
      try {
        const res = await api.auth.getMe();
        if (res.success && res.data) {
          setUser(res.data);
          setIsAuthenticated(true);
        }
      } catch (err) {
        console.error('Auth check error:', err);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    checkAuth();
    refreshAll();

    // Auto-poll stats every 15s to keep dashboard and background worker live
    const interval = setInterval(() => {
      refreshStats();
      refreshPosts();
    }, 15000);

    return () => clearInterval(interval);
  }, [refreshAll, refreshStats, refreshPosts]);

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoadingAuth,
        currentTab,
        setCurrentTab,
        lang,
        setLang,
        t,
        accounts,
        posts,
        stats,
        settings,
        googleDrive,
        toasts,
        addToast,
        removeToast,
        login,
        logout,
        refreshAll,
        refreshPosts,
        refreshAccounts,
        refreshStats,
        refreshSettings,
        refreshGoogleDrive,
        updateSettings,
        editingPost,
        setEditingPost,
        viewingPost,
        setViewingPost,
        editPost,
        publishPostNow,
        retryPost,
        cancelPost,
        deletePost
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
