import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp, BellOff, CornerUpLeft, Disc, Loader2, Pencil } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import {
  extractApiError,
  getCurrentSession,
  notificationService,
} from '../services/api';

function renderNotificationIcon(type) {
  if (type === 'upvote') {
    return (
      <div className="w-10 h-10 rounded-[10px] bg-[#e6f5ee] text-[#16856b] flex items-center justify-center shrink-0">
        <ArrowUp className="w-4 h-4 stroke-[2.5]" />
      </div>
    );
  }
  if (type === 'edit') {
    return (
      <div className="w-10 h-10 rounded-[10px] bg-[#fff4df] text-[#b7791f] flex items-center justify-center shrink-0">
        <Pencil className="w-4 h-4" />
      </div>
    );
  }
  if (type === 'forum') {
    return (
      <div className="w-10 h-10 rounded-[10px] bg-[#eaf3f9] text-[#2e6f9f] flex items-center justify-center shrink-0">
        <Disc className="w-4 h-4" />
      </div>
    );
  }
  return (
    <div className="w-10 h-10 rounded-[10px] bg-[#eaf3f9] text-[#2e6f9f] flex items-center justify-center shrink-0">
      <CornerUpLeft className="w-4 h-4" />
    </div>
  );
}

function formatNotiDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function buildContextLine(item) {
  const locationLabel = item.forum_name || item.community_name || 'StudentForum';
  const timeLabel = formatNotiDate(item.noti_date);
  return timeLabel ? `${locationLabel} · ${timeLabel}` : locationLabel;
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    window.addEventListener('sf_session_changed', syncSession);
    return () => window.removeEventListener('sf_session_changed', syncSession);
  }, []);

  useEffect(() => {
    let alive = true;
    const userId = currentUser?.user_id;

    Promise.resolve().then(() => {
      if (!alive) return;
      if (!userId) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      notificationService
        .getAll(userId)
        .then(({ items, unreadCount: count }) => {
          if (!alive) return;
          setNotifications(items);
          setUnreadCount(count);
        })
        .catch((err) => {
          if (!alive) return;
          setNotifications([]);
          setUnreadCount(0);
          setError(extractApiError(err, 'Không thể tải danh sách thông báo từ CSDL.'));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    });

    return () => {
      alive = false;
    };
  }, [currentUser?.user_id]);

  const handleMarkAllAsRead = async () => {
    if (!currentUser?.user_id || unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    setError('');
    try {
      await notificationService.markAllRead(currentUser.user_id);
      setNotifications((prev) => prev.map((n) => ({ ...n, read_status: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(extractApiError(err, 'Không thể đánh dấu tất cả thông báo đã đọc.'));
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpenNotification = async (item) => {
    if (!item) return;
    if (!item.read_status && currentUser?.user_id) {
      setBusyId(item.id);
      setError('');
      try {
        await notificationService.markRead(item.id, currentUser.user_id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read_status: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        setError(extractApiError(err, 'Không thể cập nhật trạng thái thông báo.'));
        setBusyId(null);
        return;
      } finally {
        setBusyId(null);
      }
    }
    navigate(item.target || '/posts');
  };

  const visibleNotifications =
    filter === 'unread'
      ? notifications.filter((n) => !n.read_status)
      : notifications;

  return (
    <AppLayout sidebarMode="student" activeNav="subscriptions">
      <div className="max-w-[920px]">
        <div className="text-[11px] text-[#667789] font-medium">
          <Link to="/posts" className="hover:text-[#2e6f9f]">
            Home
          </Link>{' '}
          / <span className="text-[#182433]">Notifications</span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-start justify-between gap-4 max-w-[840px]">
          <div>
            <h1 className="text-[28px] font-bold text-[#182433] tracking-tight">Notifications</h1>
            <p className="mt-1 text-[12px] text-[#667789]">
              Activity related to posts, comments, forums, and subscriptions for{' '}
              <span className="font-semibold text-[#182433]">
                @{currentUser?.username || 'user'}
              </span>
              .
            </p>
          </div>

          <button
            type="button"
            disabled={unreadCount === 0 || markingAll || loading}
            onClick={handleMarkAllAsRead}
            className="bg-white hover:bg-[#f5f8fb] disabled:opacity-50 disabled:cursor-default border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold rounded-[8px] px-4 py-2.5 min-w-[140px] inline-flex items-center justify-center gap-1.5 text-center transition cursor-pointer"
          >
            {markingAll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Mark all as read</span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 max-w-[840px]">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`text-[11px] font-semibold px-3.5 py-1.5 rounded-full border transition cursor-pointer ${
              filter === 'all'
                ? 'bg-[#eaf3f9] text-[#2e6f9f] border-[#4d8dba]'
                : 'bg-white text-[#667789] border-[#e1e8ef] hover:text-[#182433]'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`text-[11px] font-semibold px-3.5 py-1.5 rounded-full border transition cursor-pointer ${
              filter === 'unread'
                ? 'bg-[#eaf3f9] text-[#2e6f9f] border-[#4d8dba]'
                : 'bg-white text-[#667789] border-[#e1e8ef] hover:text-[#182433]'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <div className="mt-3 max-w-[840px]">
          <ErrorAlert error={error} onClose={() => setError('')} />
        </div>

        <div className="mt-4 space-y-3.5 max-w-[840px]">
          {loading ? (
            <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-8 text-center text-[12px] text-[#667789]">
              <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-[#4d8dba]" />
              Loading notifications from MySQL...
            </div>
          ) : visibleNotifications.length === 0 ? (
            <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-10 text-center">
              <BellOff className="w-7 h-7 text-[#667789] mx-auto mb-2.5 opacity-70" />
              <p className="text-[14px] font-semibold text-[#182433]">
                {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              </p>
              <p className="text-[12px] text-[#667789] mt-1">
                {filter === 'unread'
                  ? 'All notifications for this account have been read.'
                  : 'Replies, upvotes, edits, and forum updates will appear here.'}
              </p>
            </div>
          ) : (
            visibleNotifications.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#e1e8ef] rounded-[12px] px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {renderNotificationIcon(item.type)}
                  <div className="min-w-0">
                    <h2 className="text-[13px] font-bold text-[#182433] truncate">
                      {item.content}
                    </h2>
                    <p className="text-[11px] text-[#667789] mt-0.5 truncate">
                      {buildContextLine(item)}
                    </p>
                  </div>
                </div>

                <div className="relative shrink-0 pr-2.5">
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleOpenNotification(item)}
                    className="bg-white hover:bg-[#f5f8fb] disabled:opacity-60 border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold rounded-[8px] px-4 py-2 min-w-[92px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    {busyId === item.id ? 'Opening...' : 'Open'}
                  </button>
                  {!item.read_status && (
                    <span
                      className="w-2 h-2 rounded-full bg-[#4d8dba] absolute -top-0.5 right-0"
                      aria-label="Unread notification"
                    />
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        <p className="mt-5 max-w-[840px] text-center text-[11px] text-[#667789]">
          Notification types include replies, votes, edits, and activity related to subscriptions.
          Opening a notification marks it as read.
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => navigate('/posts')}
            className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold rounded-[8px] px-5 py-2.5 min-w-[156px] inline-flex items-center justify-center text-center transition cursor-pointer"
          >
            Back to discussion
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
