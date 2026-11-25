import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Bell, Database, Eye, EyeOff, ShieldAlert, Trash2 } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import ConfirmModal from '../components/ConfirmModal';
import { communityService, extractApiError, getCurrentSession, postService } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const COMM_ID = 1;
const DEFAULT_FORUM = 'Hỏi đáp học tập';

const firstLine = (content = '') => {
  const line = content.split('\n')[0].trim();
  return line.length > 90 ? `${line.slice(0, 90)}…` : line;
};

const STATUS_BADGE = {
  visible: { label: 'Visible', cls: 'bg-[#e6f5ee] text-[#16856b]' },
  flagged: { label: 'Flagged', cls: 'bg-[#fff4df] text-[#b7791f]' },
  hidden: { label: 'Hidden', cls: 'bg-[#eef1f4] text-[#667789]' },
};

export default function ForumModerationPage() {
  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [queue, setQueue] = useState(() => uiStore.getModerationQueue());
  const [forums, setForums] = useState([]);
  const [forumName, setForumName] = useState(DEFAULT_FORUM);
  const [realPosts, setRealPosts] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [overrides, setOverrides] = useState({}); // trạng thái hide/ban cho bài thật không có trong uiStore
  const [selectedId, setSelectedId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    const syncStore = () => setQueue(uiStore.getModerationQueue());
    window.addEventListener('sf_session_changed', syncSession);
    window.addEventListener('sf_ui_store_changed', syncStore);
    return () => {
      window.removeEventListener('sf_session_changed', syncSession);
      window.removeEventListener('sf_ui_store_changed', syncStore);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    communityService
      .getForums(COMM_ID)
      .then((rows) => alive && setForums(rows))
      .catch(() => alive && setForums([]));
    return () => {
      alive = false;
    };
  }, []);

  // Gộp bài thật của forum (sp_GetPostsByForum) vào hàng đợi kiểm duyệt
  useEffect(() => {
    let alive = true;
    postService
      .searchPosts({ comm_id: COMM_ID, forum_name: forumName })
      .then((rows) => alive && setRealPosts(rows))
      .catch((err) => {
        if (!alive) return;
        setRealPosts([]);
        setError(extractApiError(err));
      });
    return () => {
      alive = false;
    };
  }, [forumName, reloadKey]);

  const realById = new Map(realPosts.map((p) => [Number(p.post_id), p]));
  const storeItems = queue.map((item) => {
    const real = item.post_id ? realById.get(Number(item.post_id)) : null;
    return {
      ...item,
      fromStore: true,
      title: real ? firstLine(real.content) : item.title,
      author: real ? real.author_fullname : item.author,
      summary: real ? `Bài viết #${real.post_id} trong CSDL.` : item.summary,
      inDb: Boolean(real),
    };
  });
  const storePostIds = new Set(queue.filter((q) => q.post_id).map((q) => Number(q.post_id)));
  const dbItems = realPosts
    .filter((p) => !storePostIds.has(Number(p.post_id)))
    .map((p) => ({
      id: `db-${p.post_id}`,
      post_id: Number(p.post_id),
      title: firstLine(p.content),
      author: p.author_fullname,
      time: new Date(p.created_time).toLocaleDateString('vi-VN'),
      summary: `Bài viết #${p.post_id} trong CSDL.`,
      status: 'visible',
      bannedDays: 0,
      fromStore: false,
      inDb: true,
      ...overrides[`db-${p.post_id}`],
    }));
  const items = [...storeItems, ...dbItems];
  const selected = items.find((i) => i.id === selectedId) || items[0] || null;

  const patchItem = (item, patch) => {
    if (item.fromStore) uiStore.updateModerationItem(item.id, patch);
    else setOverrides((prev) => ({ ...prev, [item.id]: { ...prev[item.id], ...patch } }));
  };

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleToggleHide = () => {
    const hidden = selected.status === 'hidden';
    patchItem(selected, { status: hidden ? 'visible' : 'hidden' });
    flash(hidden ? 'Đã hiển thị lại nội dung.' : 'Đã ẩn nội dung khỏi diễn đàn.');
  };

  const handleBan = () => {
    patchItem(selected, { bannedDays: 10 });
    flash(`Đã cấm ${selected.author} 10 ngày trong diễn đàn này.`);
  };

  // Delete permanently: nếu là bài thật thì gọi sp_DeletePost (CSDL kiểm tra quyền Manage/CommunityAdmin)
  const handleDelete = async () => {
    if (selected.post_id && selected.inDb) {
      await postService.deletePost(selected.post_id, currentUser.user_id);
      setReloadKey((k) => k + 1);
    }
    if (selected.fromStore) uiStore.updateModerationItem(selected.id, { deleted: true });
    setSelectedId(null);
    flash('Đã xóa vĩnh viễn nội dung.');
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';

  return (
    <AppLayout sidebarMode="forum-admin">
      <div className="flex flex-col xl:flex-row gap-6 items-stretch xl:items-start">
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-[11px] text-[#667789]">
                HCMUT Community / {forumName} / <span className="text-[#182433] font-medium">Moderation</span>
              </div>
              <h1 className="text-[28px] font-bold text-[#182433] mt-1">Posts & comments</h1>
            </div>
            <select
              aria-label="Chọn diễn đàn"
              value={forumName}
              onChange={(e) => {
                setForumName(e.target.value);
                setSelectedId(null);
              }}
              className="bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] focus:outline-none focus:border-[#4d8dba]"
            >
              {forums.length === 0 && <option value={forumName}>{forumName}</option>}
              {forums.map((f) => (
                <option key={f.forum_name} value={f.forum_name}>{f.forum_name}</option>
              ))}
            </select>
          </div>

          {notice && <div className="bg-[#e6f5ee] text-[#16856b] text-[12px] rounded-[8px] px-4 py-3">{notice}</div>}
          <ErrorAlert error={error} onClose={() => setError('')} />

          <div className={`${card} divide-y divide-[#e1e8ef]`}>
            {items.length === 0 && <div className="p-6 text-[12px] text-[#667789]">Không có nội dung cần kiểm duyệt.</div>}
            {items.map((item) => {
              const badge = STATUS_BADGE[item.status] || STATUS_BADGE.visible;
              const active = selected?.id === item.id;
              return (
                <div key={item.id} className={`flex items-start justify-between gap-4 p-4 ${active ? 'bg-[#f5f8fb]' : ''}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
                      {item.inDb && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2e6f9f]">
                          <Database className="w-3 h-3" /> #{item.post_id}
                        </span>
                      )}
                      {item.bannedDays > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fde8e8] text-[#c04b4b]">Banned {item.bannedDays}d</span>
                      )}
                    </div>
                    <p className={`text-[13px] font-semibold mt-1.5 ${item.status === 'hidden' ? 'text-[#667789] line-through' : 'text-[#182433]'}`}>{item.title}</p>
                    <p className="text-[11px] text-[#667789] mt-0.5">{item.author} · {item.summary}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {item.inDb && (
                      <Link
                        to={`/posts/${item.post_id}`}
                        state={{ comm_id: COMM_ID }}
                        className="text-[11px] font-semibold text-[#2e6f9f] border border-[#e1e8ef] bg-white px-2.5 py-1.5 rounded-[6px] hover:bg-[#eaf3f9]"
                      >
                        Review
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-[6px] cursor-pointer ${active ? 'bg-[#4d8dba] text-white' : 'text-[#2e6f9f] border border-[#e1e8ef] bg-white hover:bg-[#eaf3f9]'}`}
                    >
                      Actions
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="w-full xl:w-[300px] shrink-0 space-y-4 xl:sticky xl:top-[96px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-semibold text-[#182433] inline-flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#2e6f9f]" /> Moderation actions
            </h3>
            {!selected ? (
              <p className="text-[12px] text-[#667789] mt-2">Chọn một mục để xử lý.</p>
            ) : (
              <>
                <p className="text-[12px] text-[#182433] font-medium mt-2 line-clamp-2">{selected.title}</p>
                <p className="text-[11px] text-[#667789]">by {selected.author}</p>

                <div className="space-y-2 mt-4">
                  <button
                    type="button"
                    onClick={handleToggleHide}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-white border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#f5f8fb] cursor-pointer"
                  >
                    {selected.status === 'hidden' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {selected.status === 'hidden' ? 'Unhide content' : 'Hide content'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-[#c04b4b] hover:bg-[#a83f3f] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete permanently
                  </button>
                  <p className="text-[11px] text-[#c04b4b]">
                    {selected.inDb ? 'Xóa khỏi CSDL qua sp_DeletePost, không thể hoàn tác.' : 'This action cannot be undone.'}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#e1e8ef]">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#182433]">Ban user from this forum</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fff4df] text-[#b7791f]">10 days</span>
                  </div>
                  <button
                    type="button"
                    disabled={selected.bannedDays > 0}
                    onClick={handleBan}
                    className="w-full mt-2 inline-flex items-center justify-center gap-1.5 bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-50 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" /> {selected.bannedDays > 0 ? 'Ban applied' : 'Apply 10-day ban'}
                  </button>
                </div>
              </>
            )}
          </div>
          <Link
            to="/notifications"
            className="flex items-center justify-center gap-1.5 bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2.5 rounded-[8px] hover:bg-[#eaf3f9]"
          >
            <Bell className="w-3.5 h-3.5" /> View notifications
          </Link>
        </aside>
      </div>

      {confirmDelete && selected && (
        <ConfirmModal
          isOpen
          title="Delete permanently?"
          message={
            selected.inDb
              ? `Bài viết #${selected.post_id} sẽ bị xóa khỏi CSDL cùng bình luận và vote liên quan. CSDL sẽ kiểm tra bạn có quyền quản trị diễn đàn/cộng đồng hay không.`
              : 'Nội dung sẽ bị xóa khỏi hàng đợi kiểm duyệt.'
          }
          confirmLabel="Delete permanently"
          preview={selected.title}
          onClose={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </AppLayout>
  );
}
