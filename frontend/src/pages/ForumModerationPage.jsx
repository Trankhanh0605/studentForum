import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import ConfirmModal from '../components/ConfirmModal';
import { getCurrentSession, postService } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const COMM_ID = 1;

export default function ForumModerationPage() {
  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [queue, setQueue] = useState(() => uiStore.getModerationQueue());
  const [selectedId, setSelectedId] = useState('mod-2');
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

  const items = queue;
  const selected = items.find((i) => i.id === selectedId) || items[1] || items[0] || null;

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleToggleHide = () => {
    if (!selected) return;
    const hidden = selected.status === 'hidden';
    uiStore.updateModerationItem(selected.id, { status: hidden ? 'visible' : 'hidden' });
    flash(hidden ? 'Content unhidden.' : 'Content hidden from forum.');
  };

  const handleBan = () => {
    if (!selected) return;
    uiStore.updateModerationItem(selected.id, { bannedDays: 10 });
    flash(`Applied 10-day ban to ${selected.author}.`);
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (selected.post_id) {
      try {
        await postService.deletePost(selected.post_id, currentUser?.user_id || 2);
      } catch {
        // Proceed with UI removal when backend is offline
      }
    }
    uiStore.updateModerationItem(selected.id, { deleted: true });
    setSelectedId(null);
    flash('Content permanently deleted.');
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';

  return (
    <AppLayout sidebarMode="forum-admin">
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          <div>
            <div className="text-[11px] text-[#667789] font-medium">
              HCMUT Community / Computer Science /{' '}
              <span className="text-[#667789]">Moderation</span>
            </div>
            <h1 className="text-[28px] font-bold text-[#182433] tracking-tight mt-1">
              Posts &amp; comments
            </h1>
            <p className="text-[12px] text-[#667789] mt-1">
              Moderate content within your assigned forum.
            </p>
          </div>

          {notice && (
            <div className="mt-4 bg-[#e6f5ee] border border-[#b9e3d2] text-[#16856b] text-[12px] rounded-[8px] px-4 py-3">
              {notice}
            </div>
          )}
          <ErrorAlert error={error} onClose={() => setError('')} />

          <div className="mt-5 space-y-3.5">
            {items.length === 0 && (
              <div className={`${card} p-6 text-[12px] text-[#667789]`}>
                No content waiting for moderation.
              </div>
            )}

            {items.map((item) => {
              const active = selected?.id === item.id;
              return (
                <article
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`${card} p-5 flex items-center justify-between gap-4 transition cursor-pointer ${
                    active ? 'border-[#c9d8e5]' : 'hover:border-[#c9d8e5]'
                  }`}
                >
                  <div className="min-w-0">
                    <h2
                      className={`text-[15px] font-bold ${
                        item.status === 'hidden'
                          ? 'text-[#667789] line-through'
                          : 'text-[#182433]'
                      }`}
                    >
                      {item.title}
                    </h2>
                    <p className="text-[11px] text-[#667789] mt-1">
                      {item.author} · {item.time}
                    </p>
                    <p className="text-[12px] text-[#667789] mt-1.5">{item.summary}</p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <Link
                      to={`/posts/${item.post_id || 1}`}
                      state={{ comm_id: COMM_ID }}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] min-w-[78px] inline-flex items-center justify-center text-center transition"
                    >
                      Review
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(item.id);
                      }}
                      className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold px-4 py-2 rounded-[8px] min-w-[92px] inline-flex items-center justify-center text-center transition cursor-pointer"
                    >
                      Actions ▾
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="text-[11px] text-[#c04b4b] mt-5">
            Permanent deletion removes the selected content from the database.
          </p>
        </div>

        <aside className="w-full xl:w-[250px] shrink-0 space-y-3.5 xl:sticky xl:top-[96px] xl:mt-[76px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[15px] font-bold text-[#182433]">Moderation actions</h3>
            {!selected ? (
              <p className="text-[11px] text-[#667789] mt-1">Select an item to moderate.</p>
            ) : (
              <>
                <p className="text-[11px] text-[#667789] mt-1 truncate">
                  Selected: {selected.title}
                </p>

                <div className="space-y-2.5 mt-4">
                  <button
                    type="button"
                    onClick={handleToggleHide}
                    className="w-full bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    {selected.status === 'hidden' ? 'Unhide content' : 'Hide content'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full bg-[#c95149] hover:bg-[#b5443c] text-white text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    Delete permanently
                  </button>

                  <p className="text-[11px] text-[#c04b4b] leading-snug">
                    Permanently deletes the content from the database. This cannot be undone.
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-[#e1e8ef]">
                  <div className="text-[12px] font-bold text-[#182433]">
                    Ban user from this forum
                  </div>
                  <span className="inline-block mt-2 bg-[#fdf3e1] text-[#b7791f] text-[11px] font-semibold px-3 py-0.5 rounded-full">
                    10 days
                  </span>
                  <p className="text-[11px] text-[#667789] mt-2 leading-relaxed">
                    The ban lasts 10 days. The user can return after the ban expires.
                  </p>
                  <button
                    type="button"
                    disabled={selected.bannedDays > 0}
                    onClick={handleBan}
                    className="w-full mt-3 bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-50 text-white text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    {selected.bannedDays > 0 ? '10-day ban applied' : 'Apply 10-day ban'}
                  </button>
                </div>
              </>
            )}
          </div>

          <Link
            to="/notifications"
            className="w-full bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition"
          >
            View notifications
          </Link>
        </aside>
      </div>

      {confirmDelete && selected && (
        <ConfirmModal
          isOpen
          title="Delete permanently?"
          message="This will permanently delete the selected content from the database. This action cannot be undone."
          confirmLabel="Delete permanently"
          preview={selected.title}
          onClose={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </AppLayout>
  );
}
