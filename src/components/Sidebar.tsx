import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  PlusCircle, 
  CalendarDays, 
  CalendarRange, 
  FileEdit, 
  History, 
  Share2, 
  Settings 
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { currentTab, setCurrentTab, t, stats, posts } = useApp();

  const scheduledCount = stats?.scheduledPostsCount ?? posts.filter(p => p.status === 'scheduled').length;
  const draftsCount = posts.filter(p => p.status === 'draft').length;
  const historyCount = posts.filter(p => p.status === 'published' || p.status === 'partially_published' || p.status === 'failed').length;

  const navItems = [
    {
      id: 'dashboard',
      label: t('nav_dashboard'),
      icon: LayoutDashboard,
    },
    {
      id: 'create',
      label: t('nav_create'),
      icon: PlusCircle,
      highlight: true
    },
    {
      id: 'scheduled',
      label: t('nav_scheduled'),
      icon: CalendarDays,
      badge: scheduledCount > 0 ? scheduledCount : undefined,
      badgeColor: 'bg-blue-950/80 text-blue-300 border-blue-800/60'
    },
    {
      id: 'calendar',
      label: t('nav_calendar'),
      icon: CalendarRange,
    },
    {
      id: 'drafts',
      label: t('nav_drafts'),
      icon: FileEdit,
      badge: draftsCount > 0 ? draftsCount : undefined,
      badgeColor: 'bg-[#27272a] text-[#a1a1aa] border-[#3f3f46]'
    },
    {
      id: 'history',
      label: t('nav_history'),
      icon: History,
      badge: historyCount > 0 ? historyCount : undefined,
      badgeColor: 'bg-[#27272a] text-[#a1a1aa] border-[#3f3f46]'
    },
    {
      id: 'accounts',
      label: t('nav_accounts'),
      icon: Share2,
    },
    {
      id: 'settings',
      label: t('nav_settings'),
      icon: Settings,
    }
  ];

  return (
    <aside className="w-full md:w-64 shrink-0 bg-[#09090b] border-b md:border-b-0 md:border-r border-[#27272a] p-3 md:p-5 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-y-auto">
      {navItems.map(item => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        
        let buttonStyle = 'text-[#71717a] hover:text-[#fafafa] hover:bg-[#18181b]';
        if (isActive) {
          buttonStyle = 'bg-[#27272a] text-blue-400 font-semibold border border-[#3f3f46]/50 shadow-sm';
        }
        if (item.highlight && !isActive) {
          buttonStyle = 'bg-blue-600/10 text-blue-400 border border-blue-500/20 hover:bg-blue-600/20 font-semibold';
        }

        return (
          <button
            key={item.id}
            id={`nav-item-${item.id}`}
            onClick={() => setCurrentTab(item.id)}
            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap ${buttonStyle}`}
          >
            <div className="flex items-center gap-3">
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : item.highlight ? 'text-blue-400' : 'text-[#71717a]'}`} />
              <span>{item.label}</span>
            </div>
            {item.badge !== undefined && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-mono font-medium border ${item.badgeColor}`}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </aside>
  );
};
