import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Compass,
  Bookmark,
  BellRing,
  Clock,
  Settings,
} from 'lucide-react';
import NavBar from './NavBar';

const COMMUNITIES_SHORTCUT = [
  { id: 1, name: 'HCMUT Community' },
  { id: 2, name: 'HUTECH Community' },
  { id: 3, name: 'UIT Community' },
];

// Matches Figma Left Sidebar across Student (Screens 2,3,4,5,8), Community Admin (Screen 6), and Forum Admin (Screen 7)
export default function AppLayout({
  children,
  sidebarMode = 'student',
  activeNav,
  showAdminSection = true,
  searchValue,
  onSearchChange,
  onSearchCompositionStart,
  onSearchCompositionEnd,
  onSearchCommit,
}) {
  const location = useLocation();
  const currentCommId = new URLSearchParams(location.search).get('comm_id');

  const resolvedActive = activeNav || (() => {
    if (location.pathname === '/posts/new' || location.pathname === '/forums/propose') return 'communities';
    if (location.pathname === '/analytics') return sidebarMode === 'community-admin' ? 'overview' : sidebarMode === 'forum-admin' ? 'forum-overview' : 'activity';
    if (location.pathname === '/notifications') return 'subscriptions';
    if (location.pathname === '/admin/community') {
      if (location.search.includes('tab=members')) return 'community-members';
      if (location.search.includes('tab=settings')) return 'community-settings';
      return 'forum-requests';
    }
    if (location.pathname === '/admin/forum') {
      if (location.search.includes('tab=members')) return 'members';
      if (location.search.includes('tab=settings')) return 'forum-settings';
      return 'posts-comments';
    }
    if (location.pathname === '/posts' && location.search.includes('filter=saved')) return 'saved';
    if (location.pathname === '/posts' && location.search.includes('comm_id')) return 'communities';
    return 'home';
  })();

  const itemClass = (key) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-[8px] text-[12px] transition ${
      resolvedActive === key
        ? 'bg-[#eaf3f9] text-[#2e6f9f] font-semibold'
        : 'text-[#182433] font-medium hover:bg-[#f5f8fb]'
    }`;

  return (
    <div className="min-h-screen bg-[#f5f8fb] text-[#182433] flex flex-col">
      <NavBar
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        onSearchCompositionStart={onSearchCompositionStart}
        onSearchCompositionEnd={onSearchCompositionEnd}
        onSearchCommit={onSearchCommit}
      />

      <div className="w-full max-w-[1440px] mx-auto px-6 py-6 flex gap-6 flex-1 items-start">
        <aside className="hidden lg:flex flex-col justify-between w-[226px] min-h-[760px] shrink-0 bg-white border border-[#e1e8ef] rounded-[14px] p-4 sticky top-[96px]">
          <div>
            {sidebarMode === 'community-admin' && (
              <div className="space-y-1">
                <div className="px-3.5 py-2 text-[10px] font-bold tracking-wider text-[#5b3cc4] uppercase">
                  Community Admin
                </div>
                <Link to="/analytics" className={itemClass('overview')}>
                  <span>Overview</span>
                </Link>
                <Link to="/admin/community" className={itemClass('forum-requests')}>
                  <span>Forum requests</span>
                </Link>
                <Link to="/admin/community?tab=members" className={itemClass('community-members')}>
                  <span>Community members</span>
                </Link>
                <Link to="/admin/community?tab=settings" className={itemClass('community-settings')}>
                  <span>Community settings</span>
                </Link>
              </div>
            )}

            {sidebarMode === 'forum-admin' && (
              <div className="space-y-1">
                <div className="px-3.5 py-2 text-[10px] font-bold tracking-wider text-[#16856b] uppercase">
                  Forum Admin
                </div>
                <Link to="/analytics" className={itemClass('forum-overview')}>
                  <span>Forum overview</span>
                </Link>
                <Link to="/admin/forum" className={itemClass('posts-comments')}>
                  <span>Posts &amp; comments</span>
                </Link>
                <Link to="/admin/forum?tab=members" className={itemClass('members')}>
                  <span>Members</span>
                </Link>
                <Link to="/admin/forum?tab=settings" className={itemClass('forum-settings')}>
                  <span>Forum settings</span>
                </Link>
              </div>
            )}

            {sidebarMode === 'student' && (
              <>
                <nav className="space-y-1">
                  <Link to="/posts" className={itemClass('home')}>
                    <Home className="w-3.5 h-3.5 text-[#667789]" />
                    <span>Home</span>
                  </Link>
                  <Link to="/posts?comm_id=1" className={itemClass('communities')}>
                    <Compass className="w-3.5 h-3.5 text-[#667789]" />
                    <span>My communities</span>
                  </Link>
                  <Link to="/posts?filter=saved" className={itemClass('saved')}>
                    <Bookmark className="w-3.5 h-3.5 text-[#667789]" />
                    <span>Saved posts</span>
                  </Link>
                  <Link to="/notifications" className={itemClass('subscriptions')}>
                    <BellRing className="w-3.5 h-3.5 text-[#667789]" />
                    <span>My subscriptions</span>
                  </Link>
                  <Link to="/analytics" className={itemClass('activity')}>
                    <Clock className="w-3.5 h-3.5 text-[#667789]" />
                    <span>My activity</span>
                  </Link>
                </nav>

                <div className="my-4 border-t border-[#e1e8ef]" />

                <div className="px-2 mb-2 text-[10px] font-bold tracking-wider text-[#667789] uppercase">
                  Your Communities
                </div>
                <div className="space-y-1">
                  {COMMUNITIES_SHORTCUT.map((c) => (
                    <Link
                      key={c.id}
                      to={`/posts?comm_id=${c.id}`}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] font-semibold text-[#182433] hover:bg-[#f5f8fb] transition"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#4d8dba] shrink-0" />
                      <span className="truncate">{c.name}</span>
                    </Link>
                  ))}
                </div>

                <div className="my-4 border-t border-[#e1e8ef]" />

                <Link
                  to={
                    currentCommId
                      ? `/forums/propose?comm_id=${encodeURIComponent(currentCommId)}`
                      : '/forums/propose'
                  }
                  className="block px-2 py-1.5 text-[12px] text-[#667789] hover:text-[#2e6f9f] transition"
                >
                  Have an idea for a forum?
                </Link>
              </>
            )}
          </div>

          {sidebarMode === 'student' && showAdminSection && (
            <div className="pt-6">
              <div className="px-2 mb-2 text-[11px] font-medium text-[#667789]">
                Administration dashboard
              </div>
              <div className="space-y-1">
                <Link
                  to="/admin/community"
                  className="flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-[12px] font-semibold text-[#182433] hover:bg-[#f5f8fb] transition"
                >
                  <Settings className="w-3.5 h-3.5 text-[#667789]" />
                  <span>Assigned Community</span>
                </Link>
                <Link
                  to="/admin/forum"
                  className="flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-[12px] font-semibold text-[#182433] hover:bg-[#f5f8fb] transition"
                >
                  <Settings className="w-3.5 h-3.5 text-[#667789]" />
                  <span>Assigned Forum</span>
                </Link>
              </div>
            </div>
          )}
        </aside>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
