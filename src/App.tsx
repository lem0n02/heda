import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { DashboardPage } from './pages/DashboardPage';
import { CreatePostPage } from './pages/CreatePostPage';
import { ScheduledPage } from './pages/ScheduledPage';
import { CalendarPage } from './pages/CalendarPage';
import { DraftsPage } from './pages/DraftsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ConnectedAccountsPage } from './pages/ConnectedAccountsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { PostDetailsModal } from './components/PostDetailsModal';

const MainLayout: React.FC = () => {
  const { currentTab, isAuthenticated, isLoadingAuth, viewingPost, setViewingPost, editPost, retryPost } = useApp();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center text-[#a1a1aa]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <p className="text-xs font-mono">Initializing SocialFlow Personal...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      <Navbar />

      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 overflow-y-auto">
          {currentTab === 'dashboard' && <DashboardPage />}
          {currentTab === 'create' && <CreatePostPage />}
          {currentTab === 'scheduled' && <ScheduledPage />}
          {currentTab === 'calendar' && <CalendarPage />}
          {currentTab === 'drafts' && <DraftsPage />}
          {currentTab === 'history' && <HistoryPage />}
          {currentTab === 'accounts' && <ConnectedAccountsPage />}
          {currentTab === 'settings' && <SettingsPage />}
        </main>
      </div>

      <PostDetailsModal
        post={viewingPost}
        onClose={() => setViewingPost(null)}
        onEdit={(post) => editPost(post)}
        onRetry={(postId, platform) => retryPost(postId, platform)}
      />

      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
