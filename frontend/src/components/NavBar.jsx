import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, LogOut, Users, Shield, MessageSquareWarning, BarChart3, Home } from 'lucide-react';
import {
  DEMO_USERS,
  getCurrentSession,
  setCurrentSession,
  clearSession,
  notificationService,
} from '../services/api';

export default function NavBar({
  searchValue = '',
  onSearchChange,
  onSearchCompositionStart,
  onSearchCompositionEnd,
  onSearchCommit,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [menuOpen, setMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('sf_session_changed', syncSession);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('sf_session_changed', syncSession);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const loadUnread = () => {
      const uid = currentUser?.user_id;
      if (!uid) {
        Promise.resolve().then(() => alive && setUnreadCount(0));
        return;
      }
      notificationService
        .getAll(uid)
        .then(({ unreadCount: count }) => {
          if (alive) setUnreadCount(Number(count ?? 0));
        })
        .catch(() => {
          if (alive) setUnreadCount(0);
        });
    };

    loadUnread();
    window.addEventListener('sf_notifications_changed', loadUnread);
    return () => {
      alive = false;
      window.removeEventListener('sf_notifications_changed', loadUnread);
    };
  }, [currentUser?.user_id, location.pathname]);

  const displayName =
    currentUser?.displayName ||
    `${currentUser?.lname || ''} ${currentUser?.fname || ''}`.trim() ||
    currentUser?.username ||
    'Tran Khanh';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const roles = Array.isArray(currentUser?.roles) ? currentUser.roles : [];
  const roleBadge =
    currentUser?.badge ||
    (roles.includes('STUDENT') && roles.includes('COMMUNITY_ADMIN')
      ? 'Student + Admin'
      : currentUser?.role === 'COMMUNITY_ADMIN'
        ? 'Community Admin'
        : 'Student + Admin');

  const handleSelectDemoUser = (user) => {
    setCurrentSession(user);
    setMenuOpen(false);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    clearSession();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#e1e8ef] h-[76px]">
      <div className="max-w-[1440px] mx-auto h-full px-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8 flex-1 min-w-0">
          <Link to="/posts" className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#4d8dba] flex items-center justify-center text-white font-bold text-[13px]">
              SF
            </div>
            <span className="font-bold text-[20px] text-[#182433] tracking-tight">StudentForum</span>
          </Link>

          <div className="hidden md:block w-full max-w-[460px]">
            <input
              type="text"
              value={onSearchChange ? searchValue : localSearch}
              onCompositionStart={onSearchCompositionStart}
              onCompositionEnd={(e) => onSearchCompositionEnd?.(e.currentTarget.value)}
              onChange={(e) => {
                if (onSearchChange) {
                  onSearchChange(e.target.value, Boolean(e.nativeEvent?.isComposing));
                } else {
                  setLocalSearch(e.target.value);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent?.isComposing) {
                  if (location.pathname !== '/posts') {
                    navigate(`/posts?q=${encodeURIComponent(e.currentTarget.value)}`);
                  } else {
                    onSearchCommit?.(e.currentTarget.value);
                  }
                }
              }}
              placeholder="Search posts, tags, forums, communities..."
              className="w-full bg-[#f5f8fb] border border-[#e1e8ef] rounded-[10px] px-4 py-2.5 text-[12px] text-[#182433] placeholder-[#667789] focus:outline-none focus:bg-white focus:border-[#4d8dba] transition"
            />
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <Link
            to="/posts"
            className={`text-[12px] font-medium transition ${
              location.pathname === '/posts' ? 'text-[#2e6f9f] font-semibold' : 'text-[#4d8dba] hover:text-[#2e6f9f]'
            }`}
          >
            Communities
          </Link>

          <Link
            to="/notifications"
            className={`relative inline-flex items-center text-[12px] font-medium transition pr-2 ${
              location.pathname === '/notifications' ? 'text-[#2e6f9f] font-semibold' : 'text-[#667789] hover:text-[#182433]'
            }`}
          >
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="-top-2 -right-2 absolute min-w-[18px] h-[18px] px-1 rounded-full bg-[#d64545] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#eaf3f9] text-[#2e6f9f] font-bold text-[11px] flex items-center justify-center">
              {initials}
            </div>
            <span className="hidden lg:inline text-[12px] font-semibold text-[#182433]">
              {displayName}
            </span>
          </div>

          <span className="hidden sm:inline-block bg-[#e6f5ee] text-[#16856b] text-[11px] font-semibold px-3 py-1 rounded-full">
            {roleBadge}
          </span>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold rounded-[10px] px-3.5 py-2 transition cursor-pointer"
            >
              Switch view
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-[310px] bg-white border border-[#e1e8ef] rounded-[12px] shadow-lg p-2 z-50 text-left">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667789]">
                  Switch Workspace View
                </div>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); navigate('/posts'); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] text-[#182433] hover:bg-[#f5f8fb] cursor-pointer"
                >
                  <Home className="w-4 h-4 text-[#4d8dba]" />
                  <span>Student View (Communities &amp; Posts)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); navigate('/admin/community'); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] text-[#182433] hover:bg-[#f5f8fb] cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#6d28d9]" />
                  <span>Community Admin (Forum Requests)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); navigate('/admin/forum'); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] text-[#182433] hover:bg-[#f5f8fb] cursor-pointer"
                >
                  <MessageSquareWarning className="w-4 h-4 text-[#16856b]" />
                  <span>Forum Admin (Content Moderation)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); navigate('/analytics'); }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] text-[#182433] hover:bg-[#f5f8fb] cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 text-[#2e6f9f]" />
                  <span>Analytics &amp; Reputation (BTL2 3.3)</span>
                </button>

                <div className="my-1.5 border-t border-[#e1e8ef]" />

                <div className="px-2.5 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667789]">
                  <Users className="w-3.5 h-3.5 text-[#4d8dba]" />
                  <span>Demo Quick-Switcher (Seed Users)</span>
                </div>
                <div className="max-h-[210px] overflow-y-auto space-y-0.5">
                  {DEMO_USERS.map((u) => {
                    const active = currentUser?.user_id === u.user_id;
                    return (
                      <button
                        key={u.user_id}
                        type="button"
                        onClick={() => handleSelectDemoUser(u)}
                        className={`w-full flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-[8px] text-left transition cursor-pointer ${
                          active ? 'bg-[#eaf3f9] text-[#2e6f9f]' : 'hover:bg-[#f5f8fb] text-[#182433]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold truncate">
                            #{u.user_id} {u.fullName} (@{u.username})
                          </div>
                          <div className="text-[10px] text-[#667789] truncate">{u.demoNote}</div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#2e6f9f]" />}
                      </button>
                    );
                  })}
                </div>

                <div className="my-1.5 border-t border-[#e1e8ef]" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12px] font-medium text-[#c04b4b] hover:bg-[#fde8e8]/60 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out (/login)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
