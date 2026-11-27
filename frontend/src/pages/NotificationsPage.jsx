import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp, CornerUpLeft, Disc, Pencil } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { uiStore } from '../services/mockUiStore';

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

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(() => uiStore.getNotifications());

  // Đồng bộ số lượng thông báo chưa đọc với badge đỏ trên NavBar qua sf_ui_store_changed
  useEffect(() => {
    const syncStore = () => setNotifications(uiStore.getNotifications());
    window.addEventListener('sf_ui_store_changed', syncStore);
    return () => window.removeEventListener('sf_ui_store_changed', syncStore);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllAsRead = () => {
    const updated = uiStore.markAllNotificationsRead();
    setNotifications(updated);
  };

  // Khi mở thông báo sẽ tự động đánh dấu đã đọc rồi chuyển sang bài thảo luận tương ứng
  const handleOpenNotification = (item) => {
    if (!item.read) {
      uiStore.markNotificationRead(item.id);
    }
    navigate(item.target || '/posts/1');
  };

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
              Activity related to posts, comments, forums, and subscriptions.
            </p>
          </div>

          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={handleMarkAllAsRead}
            className="bg-white hover:bg-[#f5f8fb] disabled:opacity-50 disabled:cursor-default border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold rounded-[8px] px-4 py-2.5 min-w-[140px] inline-flex items-center justify-center text-center transition cursor-pointer"
          >
            Mark all as read
          </button>
        </div>

        <div className="mt-5 space-y-3.5 max-w-[840px]">
          {notifications.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#e1e8ef] rounded-[12px] px-5 py-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                {renderNotificationIcon(item.type)}
                <div className="min-w-0">
                  <h2 className="text-[13px] font-bold text-[#182433] truncate">{item.title}</h2>
                  <p className="text-[11px] text-[#667789] mt-0.5 truncate">{item.context}</p>
                </div>
              </div>

              <div className="relative shrink-0 pr-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenNotification(item)}
                  className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold rounded-[8px] px-4 py-2 min-w-[92px] inline-flex items-center justify-center text-center transition cursor-pointer"
                >
                  Open
                </button>
                {!item.read && (
                  <span
                    className="w-2 h-2 rounded-full bg-[#4d8dba] absolute -top-0.5 right-0"
                    aria-label="Unread notification"
                  />
                )}
              </div>
            </article>
          ))}
        </div>

        <p className="mt-5 max-w-[840px] text-center text-[11px] text-[#667789]">
          Notification types include replies, votes, edits, and activity related to subscriptions.
          Opening a notification marks it as read.
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => navigate('/posts/1')}
            className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold rounded-[8px] px-5 py-2.5 min-w-[156px] inline-flex items-center justify-center text-center transition cursor-pointer"
          >
            Back to discussion
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
