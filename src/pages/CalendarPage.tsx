import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  CalendarRange, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Youtube, 
  Instagram, 
  Facebook, 
  Plus
} from 'lucide-react';
import { PlatformType, Post } from '../types';

export const CalendarPage: React.FC = () => {
  const { posts, t, setCurrentTab, setEditingPost } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayPosts, setSelectedDayPosts] = useState<Post[] | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDayPosts(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDayPosts(null);
  };

  const getPostsForDay = (day: number): Post[] => {
    return posts.filter(post => {
      const scheduled = post.globalScheduledAt ? new Date(post.globalScheduledAt) : null;
      if (!scheduled) return false;
      return (
        scheduled.getFullYear() === year &&
        scheduled.getMonth() === month &&
        scheduled.getDate() === day
      );
    });
  };

  const daysArray: (number | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    daysArray.push(i);
  }

  const getPlatformBadge = (plat: PlatformType) => {
    switch (plat) {
      case 'youtube':
        return <span key={plat} className="w-2 h-2 rounded-full bg-red-500 inline-block" title="YouTube" />;
      case 'instagram':
        return <span key={plat} className="w-2 h-2 rounded-full bg-pink-500 inline-block" title="Instagram" />;
      case 'facebook':
        return <span key={plat} className="w-2 h-2 rounded-full bg-blue-500 inline-block" title="Facebook" />;
      case 'tiktok':
        return <span key={plat} className="w-2 h-2 rounded-full bg-white inline-block" title="TikTok" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#27272a] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#fafafa] flex items-center gap-2.5">
            <CalendarRange className="w-6 h-6 text-blue-500" />
            Publishing Calendar
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">
            Visual overview of scheduled video distributions by day and time slot.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#18181b] border border-[#27272a] p-1 rounded-xl">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-[#27272a] text-[#a1a1aa] hover:text-[#fafafa] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-[#fafafa] px-3 font-mono">
              {monthNames[month]} {year}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-[#27272a] text-[#a1a1aa] hover:text-[#fafafa] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => {
              setEditingPost(null);
              setCurrentTab('create');
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-lg shadow-blue-950/40 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Post</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid Container */}
      <div className="bg-[#18181b] border border-[#27272a] rounded-2xl overflow-hidden shadow-xl">
        {/* Day Header Row */}
        <div className="grid grid-cols-7 border-b border-[#27272a] bg-[#1c1c1f] text-center text-[11px] font-bold text-[#a1a1aa] py-3">
          <div>SUN</div>
          <div>MON</div>
          <div>TUE</div>
          <div>WED</div>
          <div>THU</div>
          <div>FRI</div>
          <div>SAT</div>
        </div>

        {/* Days Matrix */}
        <div className="grid grid-cols-7 divide-x divide-y divide-[#27272a]">
          {daysArray.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="h-28 sm:h-32 bg-[#09090b]/40 p-2" />;
            }

            const dayPosts = getPostsForDay(day);
            const isToday =
              new Date().getDate() === day &&
              new Date().getMonth() === month &&
              new Date().getFullYear() === year;

            return (
              <div
                key={`day-${day}`}
                onClick={() => setSelectedDayPosts(dayPosts.length > 0 ? dayPosts : null)}
                className={`h-28 sm:h-32 p-2 relative flex flex-col justify-between cursor-pointer transition-colors ${
                  isToday ? 'bg-blue-950/20' : 'hover:bg-[#27272a]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      isToday
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-950/50'
                        : 'text-[#a1a1aa]'
                    }`}
                  >
                    {day}
                  </span>
                  {dayPosts.length > 0 && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#27272a] text-blue-400 font-mono font-semibold border border-[#3f3f46]">
                      {dayPosts.length}
                    </span>
                  )}
                </div>

                {/* Day events badges */}
                <div className="space-y-1 overflow-hidden my-1">
                  {dayPosts.slice(0, 2).map(p => (
                    <div
                      key={p.id}
                      className="px-1.5 py-0.5 rounded bg-[#27272a] border border-[#3f3f46] text-[10px] truncate text-[#fafafa] flex items-center gap-1 font-sans"
                    >
                      <div className="flex gap-0.5">
                        {(Object.keys(p.platforms) as PlatformType[]).map(plat => getPlatformBadge(plat))}
                      </div>
                      <span className="truncate">{p.title}</span>
                    </div>
                  ))}
                  {dayPosts.length > 2 && (
                    <p className="text-[9px] text-[#71717a] font-mono pl-1">
                      +{dayPosts.length - 2} more
                    </p>
                  )}
                </div>

                <div className="h-1" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Modal Drawer */}
      {selectedDayPosts && (
        <div className="p-6 rounded-2xl bg-[#18181b] border border-[#27272a] space-y-4">
          <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
            <h3 className="text-sm font-bold text-[#fafafa] flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              Scheduled for this Day ({selectedDayPosts.length} posts)
            </h3>
            <button
              onClick={() => setSelectedDayPosts(null)}
              className="text-xs text-[#a1a1aa] hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {selectedDayPosts.map(p => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#fafafa] truncate">{p.title}</p>
                  <p className="text-[11px] text-[#a1a1aa] font-mono">
                    {p.globalScheduledAt ? new Date(p.globalScheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Custom'} ({p.timezone})
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPost(p);
                    setCurrentTab('create');
                  }}
                  className="px-3 py-1 rounded-lg bg-[#27272a] hover:bg-[#3f3f46] text-xs text-[#fafafa] font-semibold"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
