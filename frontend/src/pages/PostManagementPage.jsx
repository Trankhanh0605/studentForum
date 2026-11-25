import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  Database,
  Lock,
  LogIn,
  LogOut,
  MessageSquareText,
  PencilLine,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import PostFormModal from '../components/PostFormModal';
import ConfirmModal from '../components/ConfirmModal';
import { communityService, extractApiError, getCurrentSession, postService } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const SORTS = {
  newest: { label: 'Mới nhất', fn: (a, b) => new Date(b.created_time) - new Date(a.created_time) },
  oldest: { label: 'Cũ nhất', fn: (a, b) => new Date(a.created_time) - new Date(b.created_time) },
  author: {
    label: 'Tác giả A–Z',
    fn: (a, b) => (a.author_fullname || a.author_username || '').localeCompare(b.author_fullname || b.author_username || '', 'vi'),
  },
};

const formatTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

// CreatePostPage lưu "Title\n\nContent" vào cột content -> tách lại để hiển thị
const splitContent = (content = '') => {
  const idx = content.indexOf('\n\n');
  if (idx > 0 && idx <= 150) return { title: content.slice(0, idx).trim(), body: content.slice(idx + 2).trim() };
  return { title: '', body: content };
};

// Tham số version chỉ để buộc tính lại khi uiStore thay đổi
const readIsMember = (commId, userId, version) => version >= 0 && uiStore.isCommunityMember(commId, userId);

export default function PostManagementPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Bộ lọc lưu trên URL để ô Search của NavBar (/posts?q=...) dùng chung
  const commId = Number(searchParams.get('comm_id')) || 1;
  const forumName = searchParams.get('forum') || '';
  const keyword = searchParams.get('q') || '';
  const sortKey = SORTS[searchParams.get('sort')] ? searchParams.get('sort') : 'newest';
  const previewParam = searchParams.get('preview') === '1';

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [storeVersion, setStoreVersion] = useState(0);
  const [savedIds, setSavedIds] = useState(() => uiStore.getSavedPostIds());

  const [communities, setCommunities] = useState([]);
  const [forums, setForums] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [listError, setListError] = useState('');
  const [notice, setNotice] = useState('');
  const [joining, setJoining] = useState(false);
  const [showFullFeed, setShowFullFeed] = useState(false);

  const [formState, setFormState] = useState(null); // { mode, post, key }
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    const syncStore = () => {
      setStoreVersion((v) => v + 1);
      setSavedIds(uiStore.getSavedPostIds());
    };
    window.addEventListener('sf_session_changed', syncSession);
    window.addEventListener('sf_ui_store_changed', syncStore);
    return () => {
      window.removeEventListener('sf_session_changed', syncSession);
      window.removeEventListener('sf_ui_store_changed', syncStore);
    };
  }, []);

  // GET /communities (kèm num_participants)
  useEffect(() => {
    let alive = true;
    communityService
      .getAll()
      .then((rows) => alive && setCommunities(rows))
      .catch((err) => alive && setListError(extractApiError(err)));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // GET /communities/:id/forums
  useEffect(() => {
    let alive = true;
    communityService
      .getForums(commId)
      .then((rows) => alive && setForums(rows))
      .catch(() => alive && setForums([]));
    return () => {
      alive = false;
    };
  }, [commId]);

  // Màn hình 3.2: GET /posts/search -> CALL sp_GetPostsByForum(comm_id, forum_name, keyword). Debounce 300ms khi gõ.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      setLoading(true);
      postService
        .searchPosts({ comm_id: commId, forum_name: forumName || null, keyword })
        .then((rows) => {
          if (!alive) return;
          setPosts(rows);
          setListError('');
        })
        .catch((err) => {
          if (!alive) return;
          setPosts([]);
          setListError(extractApiError(err, 'Không thể tải danh sách bài viết.'));
        })
        .finally(() => alive && setLoading(false));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [commId, forumName, keyword, reloadKey]);

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined) next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next, { replace: true });
  };

  const community = communities.find((c) => Number(c.comm_id) === commId);
  const communityName = community?.com_name || posts[0]?.community_name || `Community #${commId}`;
  const isMember = readIsMember(commId, currentUser?.user_id, storeVersion);
  const isCommunityAdmin = (currentUser?.roles || []).includes('COMMUNITY_ADMIN');
  const isPreview = !showFullFeed && (previewParam || (!isMember && !isCommunityAdmin));
  const sortedPosts = [...posts].sort(SORTS[sortKey].fn);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  // Join/Leave -> số thành viên thay đổi (thuộc tính dẫn xuất)
  const handleMembership = async (action) => {
    setJoining(true);
    setListError('');
    try {
      if (action === 'join') await communityService.join(commId, currentUser.user_id);
      else await communityService.leave(commId, currentUser.user_id);
      setReloadKey((k) => k + 1);
      flash(action === 'join' ? `Đã tham gia ${communityName}.` : `Đã rời ${communityName}.`);
      if (action === 'join' && previewParam) updateParams({ preview: '' });
    } catch (err) {
      setListError(extractApiError(err));
    } finally {
      setJoining(false);
    }
  };

  const openCreate = () => setFormState({ mode: 'create', post: null, key: Date.now() });
  const openEdit = (post) => setFormState({ mode: 'edit', post, key: Date.now() });

  const handleSaved = (data) => {
    setReloadKey((k) => k + 1);
    if (formState?.mode === 'edit') {
      flash(`Đã cập nhật bài viết #${data?.post_id ?? formState.post.post_id}${data?.edit_count ? ` (lần sửa thứ ${data.edit_count})` : ''}.`);
    } else {
      flash(`Đã đăng bài viết${data?.post_id ? ` #${data.post_id}` : ''}.`);
    }
  };

  const handleDelete = async () => {
    await postService.deletePost(deleteTarget.post_id, currentUser.user_id);
    setReloadKey((k) => k + 1);
    flash(`Đã xóa bài viết #${deleteTarget.post_id}.`);
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const selectClass =
    'bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] text-[#182433] focus:outline-none focus:border-[#4d8dba]';

  const memberCount = community ? Number(community.num_participants ?? 0) : null;

  const renderMembershipButton = (full = false) =>
    isMember ? (
      <button
        type="button"
        disabled={joining}
        onClick={() => handleMembership('leave')}
        className={`${full ? 'w-full justify-center' : ''} inline-flex items-center gap-1.5 bg-white border border-[#e1e8ef] text-[#c04b4b] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#fde8e8] disabled:opacity-60 cursor-pointer`}
      >
        <LogOut className="w-3.5 h-3.5" /> Leave community
      </button>
    ) : (
      <button
        type="button"
        disabled={joining}
        onClick={() => handleMembership('join')}
        className={`${full ? 'w-full justify-center' : ''} inline-flex items-center gap-1.5 bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-60 cursor-pointer`}
      >
        <LogIn className="w-3.5 h-3.5" /> {full ? 'Join now' : 'Join community'}
      </button>
    );

  const renderPostCard = (post, compact = false) => {
    const { title, body } = splitContent(post.content);
    const isOwner = currentUser?.username && post.author_username === currentUser.username;
    const saved = savedIds.includes(Number(post.post_id));
    return (
      <article key={post.post_id} className={`${card} p-5 hover:border-[#c9d8e5] transition`}>
        <div className="flex items-center justify-between gap-3 text-[11px] text-[#667789]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-[#eaf3f9] text-[#2e6f9f] font-semibold px-2 py-0.5 rounded-full">{post.forum_name}</span>
            <span>#{post.post_id}</span>
            <span>·</span>
            <span>{formatTime(post.created_time)}</span>
          </div>
          {!compact && (
            <button
              type="button"
              onClick={() => uiStore.toggleSavePost(post.post_id)}
              className={`inline-flex items-center gap-1 font-medium cursor-pointer ${saved ? 'text-[#2e6f9f]' : 'text-[#667789] hover:text-[#2e6f9f]'}`}
            >
              {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              {saved ? 'Saved' : 'Save'}
            </button>
          )}
        </div>

        <Link to={`/posts/${post.post_id}`} className="block mt-3 group">
          {title && <h3 className="text-[14px] font-semibold text-[#182433] group-hover:text-[#2e6f9f] mb-1">{title}</h3>}
          <p className={`text-[12px] leading-relaxed ${title ? 'text-[#667789]' : 'text-[#182433] group-hover:text-[#2e6f9f]'} ${compact ? 'line-clamp-2' : 'line-clamp-3'} whitespace-pre-line`}>
            {body}
          </p>
        </Link>

        <div className="flex items-center justify-between gap-3 mt-4 flex-wrap">
          <div className="flex items-center gap-2 text-[11px] text-[#667789]">
            <div className="w-6 h-6 rounded-full bg-[#eaf3f9] text-[#2e6f9f] font-bold text-[10px] flex items-center justify-center uppercase">
              {(post.author_username || '?').slice(0, 2)}
            </div>
            <span className="font-semibold text-[#182433]">{post.author_fullname}</span>
            <span>@{post.author_username}</span>
            {isOwner && <span className="bg-[#e6f5ee] text-[#16856b] font-semibold px-2 py-0.5 rounded-full">Bài của bạn</span>}
          </div>

          {!compact && (
            <div className="flex items-center gap-2">
              <Link
                to={`/posts/${post.post_id}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2e6f9f] px-2.5 py-1.5 rounded-[6px] hover:bg-[#eaf3f9]"
              >
                <MessageSquareText className="w-3.5 h-3.5" /> Thảo luận
              </Link>
              {/* Không chặn ở client: để sp_UpdatePost / sp_DeletePost tự kiểm RBNN 11 và trả lỗi */}
              <button
                type="button"
                onClick={() => openEdit(post)}
                title={isOwner ? 'Sửa bài viết' : 'Không phải bài của bạn — CSDL sẽ kiểm tra RBNN 11'}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2e6f9f] bg-white border border-[#e1e8ef] px-2.5 py-1.5 rounded-[6px] hover:bg-[#eaf3f9] cursor-pointer"
              >
                <PencilLine className="w-3.5 h-3.5" /> Sửa
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(post)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#c04b4b] bg-white border border-[#e1e8ef] px-2.5 py-1.5 rounded-[6px] hover:bg-[#fde8e8] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Xóa
              </button>
            </div>
          )}
        </div>
      </article>
    );
  };

  const communityHeader = (
    <div className={`${card} p-6`}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[11px] text-[#667789] mb-1">Communities / {communityName}</div>
          <h1 className="text-[28px] font-bold text-[#182433] leading-tight">{communityName}</h1>
          <div className="flex items-center gap-2 mt-2 text-[12px] text-[#667789]">
            <span className="bg-[#eaf3f9] text-[#2e6f9f] font-semibold px-2.5 py-0.5 rounded-full text-[11px]">University community</span>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {memberCount === null ? '...' : memberCount} thành viên
            </span>
            {isMember && <span className="text-[#16856b] font-semibold">· Bạn là thành viên</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {renderMembershipButton()}
          {!isPreview && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create a post
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout
      activeNav={searchParams.get('comm_id') ? 'communities' : 'home'}
      searchValue={keyword}
      onSearchChange={(v) => updateParams({ q: v })}
    >
      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0 space-y-4">
          {communityHeader}

          {notice && (
            <div className="bg-[#e6f5ee] border border-[#b9e3d2] text-[#16856b] text-[12px] font-medium rounded-[8px] px-4 py-3">
              {notice}
            </div>
          )}
          <ErrorAlert error={listError} onClose={() => setListError('')} />

          {isPreview ? (
            <>
              <div className={`${card} p-5`}>
                <h2 className="text-[14px] font-semibold text-[#182433]">About this community</h2>
                <p className="text-[12px] text-[#667789] leading-relaxed mt-1.5">
                  {community?.com_description || 'Nơi sinh viên trao đổi học tập, đời sống và hoạt động của trường.'}
                </p>
              </div>
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold text-[#182433]">Preview · {Math.min(3, posts.length)} recent posts</h2>
                <button
                  type="button"
                  onClick={() => setShowFullFeed(true)}
                  className="text-[12px] font-semibold text-[#2e6f9f] hover:underline cursor-pointer"
                >
                  Xem toàn bộ danh sách →
                </button>
              </div>
              {loading && <div className="text-[12px] text-[#667789]">Đang tải...</div>}
              {posts.slice(0, 3).map((p) => (
                renderPostCard(p, true)
              ))}
            </>
          ) : (
            <>
              {/* Bộ lọc -> tham số của sp_GetPostsByForum */}
              <div className={`${card} p-4 space-y-3`}>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_160px] gap-3">
                  <label className="text-[11px] font-semibold text-[#667789]">
                    Cộng đồng
                    <select
                      className={`${selectClass} w-full mt-1`}
                      value={commId}
                      onChange={(e) => {
                        setShowFullFeed(false);
                        updateParams({ comm_id: e.target.value, forum: '' });
                      }}
                    >
                      {communities.length === 0 && <option value={commId}>{communityName}</option>}
                      {communities.map((c) => (
                        <option key={c.comm_id} value={c.comm_id}>
                          {c.com_name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-[#667789]">
                    Diễn đàn
                    <select
                      className={`${selectClass} w-full mt-1`}
                      value={forumName}
                      onChange={(e) => updateParams({ forum: e.target.value })}
                    >
                      <option value="">Tất cả diễn đàn</option>
                      {forums.map((f) => (
                        <option key={f.forum_name} value={f.forum_name}>
                          {f.forum_name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[11px] font-semibold text-[#667789]">
                    <span className="inline-flex items-center gap-1">
                      <ArrowUpDown className="w-3 h-3" /> Sắp xếp
                    </span>
                    <select
                      className={`${selectClass} w-full mt-1`}
                      value={sortKey}
                      onChange={(e) => updateParams({ sort: e.target.value === 'newest' ? '' : e.target.value })}
                    >
                      {Object.entries(SORTS).map(([k, s]) => (
                        <option key={k} value={k}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#667789] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={keyword}
                    maxLength={255}
                    onChange={(e) => updateParams({ q: e.target.value })}
                    placeholder="Tìm theo từ khóa trong nội dung (ví dụ: chuẩn hóa)"
                    className="w-full bg-[#f5f8fb] border border-[#e1e8ef] rounded-[8px] pl-9 pr-3 py-2 text-[12px] focus:outline-none focus:border-[#4d8dba] focus:bg-white"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#667789]">
                  <span>{loading ? 'Đang tải...' : `${sortedPosts.length} bài viết`}</span>
                  {(forumName || keyword || sortKey !== 'newest') && (
                    <button
                      type="button"
                      onClick={() => updateParams({ forum: '', q: '', sort: '' })}
                      className="font-semibold text-[#2e6f9f] hover:underline cursor-pointer"
                    >
                      Xóa bộ lọc
                    </button>
                  )}
                </div>
              </div>

              {!isMember && !isCommunityAdmin && (
                <div className="bg-[#fff4df] border border-[#f3d9a4] text-[#b7791f] text-[12px] rounded-[8px] px-4 py-3">
                  Bạn chưa tham gia {communityName}. Đăng bài vào cộng đồng này sẽ bị CSDL chặn (RBNN 7).
                </div>
              )}

              {!loading && sortedPosts.length === 0 && !listError && (
                <div className={`${card} p-10 text-center`}>
                  <p className="text-[14px] font-semibold text-[#182433]">Không có bài viết phù hợp</p>
                  <p className="text-[12px] text-[#667789] mt-1">Thử đổi diễn đàn hoặc từ khóa tìm kiếm.</p>
                </div>
              )}

              <div className={`space-y-3 ${loading ? 'opacity-60' : ''}`}>
                {sortedPosts.map((p) => (
                  renderPostCard(p)
                ))}
              </div>
            </>
          )}
        </div>

        <aside className="hidden xl:block w-[280px] shrink-0 space-y-4 sticky top-[96px]">
          {isPreview ? (
            <div className={`${card} p-5 text-center`}>
              <div className="w-10 h-10 mx-auto rounded-[10px] bg-[#eaf3f9] flex items-center justify-center">
                <Lock className="w-4 h-4 text-[#2e6f9f]" />
              </div>
              <h3 className="text-[14px] font-semibold text-[#182433] mt-3">Want to join in?</h3>
              <p className="text-[12px] text-[#667789] mt-1 mb-4">
                Tham gia cộng đồng để đăng bài, bình luận và vote.
              </p>
              {renderMembershipButton(true)}
            </div>
          ) : (
            <div className={`${card} p-5`}>
              <h3 className="text-[14px] font-semibold text-[#182433]">About this community</h3>
              <p className="text-[12px] text-[#667789] leading-relaxed mt-1.5">
                {community?.com_description || '—'}
              </p>
              <div className="flex items-center gap-1.5 text-[12px] text-[#182433] font-semibold mt-3">
                <Users className="w-3.5 h-3.5 text-[#667789]" /> {memberCount ?? '...'} thành viên
              </div>
              <button
                type="button"
                onClick={() => navigate('/forums/propose')}
                className="w-full mt-4 bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#eaf3f9] cursor-pointer"
              >
                Propose a forum
              </button>
            </div>
          )}

          {/* Hiển thị câu lệnh đang gọi để minh họa khi vấn đáp */}
          <div className="bg-[#eaf3f9] border border-[#d3e5f2] rounded-[12px] p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2e6f9f] uppercase tracking-wide">
              <Database className="w-3.5 h-3.5" /> Thủ tục 2.3
            </div>
            <code className="block mt-2 text-[11px] text-[#182433] break-words leading-relaxed">
              CALL sp_GetPostsByForum({commId}, {forumName ? `'${forumName}'` : 'NULL'}, {keyword ? `'${keyword}'` : 'NULL'});
            </code>
          </div>
        </aside>
      </div>

      {formState && (
        <PostFormModal
          key={formState.key}
          isOpen
          mode={formState.mode}
          post={formState.post}
          currentUser={currentUser}
          defaultCommId={commId}
          defaultForumName={forumName}
          onClose={() => setFormState(null)}
          onSaved={handleSaved}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          key={deleteTarget.post_id}
          isOpen
          preview={splitContent(deleteTarget.content).title || deleteTarget.content}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </AppLayout>
  );
}
