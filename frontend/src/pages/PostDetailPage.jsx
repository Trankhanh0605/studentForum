import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bell, ChevronDown, ChevronUp, Heart, MessageSquare, PencilLine, Plus, Reply, Trash2 } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import PostFormModal from '../components/PostFormModal';
import ConfirmModal from '../components/ConfirmModal';
import { communityService, extractApiError, getCurrentSession, postService } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const formatTime = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value || '')
    : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const splitContent = (content = '') => {
  const idx = content.indexOf('\n\n');
  if (idx > 0 && idx <= 150) return { title: content.slice(0, idx).trim(), body: content.slice(idx + 2).trim() };
  return { title: '', body: content };
};

// Đọc uiStore theo version để tính lại khi store đổi
const readStore = (postId, version) => ({
  v: version,
  comments: uiStore.getComments(postId),
  votes: uiStore.getVotes(),
  subscriptions: uiStore.getSubscriptions(),
});

// sp_GetPostsByForum bắt buộc comm_id -> nếu không biết comm_id thì tìm lần lượt trong các cộng đồng
async function findPost(postId, hintCommId) {
  const id = Number(postId);
  if (hintCommId) {
    const rows = await postService.searchPosts({ comm_id: hintCommId });
    const hit = rows.find((r) => Number(r.post_id) === id);
    if (hit) return { ...hit, comm_id: Number(hintCommId) };
  }
  const communities = await communityService.getAll();
  const results = await Promise.all(
    communities.map((c) =>
      postService
        .searchPosts({ comm_id: c.comm_id })
        .then((rows) => rows.map((r) => ({ ...r, comm_id: Number(c.comm_id) })))
        .catch(() => []),
    ),
  );
  return results.flat().find((r) => Number(r.post_id) === id) || null;
}

export default function PostDetailPage() {
  const { postId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const hintCommId = location.state?.comm_id;

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [version, setVersion] = useState(0);
  const [post, setPost] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | notfound | error
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    const syncStore = () => setVersion((v) => v + 1);
    window.addEventListener('sf_session_changed', syncSession);
    window.addEventListener('sf_ui_store_changed', syncStore);
    return () => {
      window.removeEventListener('sf_session_changed', syncSession);
      window.removeEventListener('sf_ui_store_changed', syncStore);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    findPost(postId, hintCommId)
      .then((found) => {
        if (!alive) return;
        setPost(found);
        setStatus(found ? 'ready' : 'notfound');
      })
      .catch((err) => {
        if (!alive) return;
        setError(extractApiError(err, 'Không thể tải bài viết.'));
        setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [postId, hintCommId, reloadKey]);

  const { comments, votes, subscriptions } = readStore(postId, version);
  const voteKey = `post:${postId}`;
  const myVote = votes[voteKey] || 0;
  const forumKey = post ? `forum:${post.forum_name}` : '';
  const postSubKey = `post:${postId}`;
  const forumSubscribed = subscriptions.includes(forumKey);
  const postSubscribed = subscriptions.includes(postSubKey);

  const topLevel = comments.filter((c) => !c.parentId).sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
  const repliesOf = (id) => comments.filter((c) => c.parentId === id);

  const handleAddComment = (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    uiStore.addComment(postId, {
      author: currentUser?.displayName || currentUser?.username || 'Student',
      content: text,
      parentId: replyTo?.id || null,
    });
    setCommentText('');
    setReplyTo(null);
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const { title, body } = splitContent(post?.content || '');
  const isOwner = post && currentUser?.username === post.author_username;

  const renderComment = (c, depth = 0) => (
    <div key={c.id} className={depth > 0 ? 'ml-8 pl-4 border-l-2 border-[#e1e8ef]' : ''}>
      <div className="py-3">
        <div className="flex items-center gap-2 text-[11px] text-[#667789]">
          <div className="w-6 h-6 rounded-full bg-[#eaf3f9] text-[#2e6f9f] font-bold text-[10px] flex items-center justify-center uppercase">
            {(c.author || '?').slice(0, 2)}
          </div>
          <span className="font-semibold text-[#182433]">{c.author}</span>
          <span>· {c.time}</span>
          {c.edited && <span className="text-[#b7791f]">· Edited</span>}
        </div>
        <p className="text-[12px] text-[#182433] leading-relaxed mt-1.5 whitespace-pre-line">{c.content}</p>
        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#667789]">
          <span className="inline-flex items-center gap-1"><ChevronUp className="w-3.5 h-3.5" /> {c.upvotes || 0}</span>
          <button
            type="button"
            onClick={() => setReplyTo(c)}
            className="inline-flex items-center gap-1 font-semibold hover:text-[#2e6f9f] cursor-pointer"
          >
            <Reply className="w-3.5 h-3.5" /> Reply
          </button>
        </div>
      </div>
      {repliesOf(c.id).map((r) => renderComment(r, depth + 1))}
    </div>
  );

  return (
    <AppLayout activeNav="home" showAdminSection>
      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0 space-y-4">
          <div className="text-[11px] text-[#667789]">
            <Link to={post ? `/posts?comm_id=${post.comm_id}` : '/posts'} className="hover:text-[#2e6f9f]">
              {post?.community_name || 'Community'}
            </Link>
            {' / '}
            <Link to={post ? `/posts?comm_id=${post.comm_id}&forum=${encodeURIComponent(post.forum_name)}` : '/posts'} className="hover:text-[#2e6f9f]">
              {post?.forum_name || 'Forum'}
            </Link>
            {' / '}
            <span className="text-[#182433] font-medium">Post #{postId}</span>
          </div>

          {notice && <div className="bg-[#e6f5ee] text-[#16856b] text-[12px] rounded-[8px] px-4 py-3">{notice}</div>}
          <ErrorAlert error={error} onClose={() => setError('')} />

          {status === 'loading' && <div className={`${card} p-6 text-[12px] text-[#667789]`}>Đang tải bài viết...</div>}
          {status === 'notfound' && (
            <div className={`${card} p-10 text-center`}>
              <p className="text-[14px] font-semibold text-[#182433]">Không tìm thấy bài viết #{postId}</p>
              <p className="text-[12px] text-[#667789] mt-1">Bài viết có thể đã bị xóa.</p>
              <Link to="/posts" className="inline-block mt-4 text-[12px] font-semibold text-[#2e6f9f] hover:underline">← Quay lại danh sách</Link>
            </div>
          )}

          {status === 'ready' && post && (
            <>
              <article className={`${card} p-6`}>
                <span className="bg-[#eaf3f9] text-[#2e6f9f] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">Question</span>
                {/* Bài seed không có tiêu đề riêng -> hiển thị nội dung làm tiêu đề, không lặp lại phần thân */}
                <h1 className={`font-bold text-[#182433] mt-3 leading-snug ${title ? 'text-[22px]' : 'text-[17px] whitespace-pre-line'}`}>
                  {title || body}
                </h1>
                <div className="flex items-center gap-2 mt-2 text-[11px] text-[#667789]">
                  <span className="font-semibold text-[#182433]">{post.author_fullname}</span>
                  <span>@{post.author_username}</span>
                  <span>·</span>
                  <span>{formatTime(post.created_time)}</span>
                </div>
                {title && <p className="text-[13px] text-[#182433] leading-relaxed mt-4 whitespace-pre-line">{body}</p>}

                <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-[#e1e8ef] flex-wrap">
                  <div className="flex items-center gap-1">
                    {/* Vote/Subscribe là tính năng UI mở rộng (uiStore), chưa có API */}
                    <button
                      type="button"
                      onClick={() => uiStore.setVote(voteKey, 1)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-[12px] font-semibold cursor-pointer ${myVote === 1 ? 'bg-[#e6f5ee] text-[#16856b]' : 'text-[#667789] hover:bg-[#f5f8fb]'}`}
                    >
                      <ChevronUp className="w-4 h-4" /> Upvote
                    </button>
                    <span className="text-[13px] font-bold text-[#182433] w-6 text-center">{myVote}</span>
                    <button
                      type="button"
                      onClick={() => uiStore.setVote(voteKey, -1)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-[12px] font-semibold cursor-pointer ${myVote === -1 ? 'bg-[#fde8e8] text-[#c04b4b]' : 'text-[#667789] hover:bg-[#f5f8fb]'}`}
                    >
                      <ChevronDown className="w-4 h-4" /> Downvote
                    </button>
                    <button
                      type="button"
                      onClick={() => uiStore.toggleSubscription(postSubKey)}
                      className={`inline-flex items-center gap-1 ml-2 px-2.5 py-1.5 rounded-[6px] text-[12px] font-semibold cursor-pointer ${postSubscribed ? 'text-[#c04b4b]' : 'text-[#667789] hover:bg-[#f5f8fb]'}`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${postSubscribed ? 'fill-current' : ''}`} /> {postSubscribed ? 'Subscribed' : 'Subscribe'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEdit(true)}
                      title={isOwner ? 'Sửa bài viết' : 'Không phải bài của bạn — CSDL sẽ kiểm tra RBNN 11'}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2e6f9f] border border-[#e1e8ef] px-2.5 py-1.5 rounded-[6px] hover:bg-[#eaf3f9] cursor-pointer"
                    >
                      <PencilLine className="w-3.5 h-3.5" /> Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDelete(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#c04b4b] border border-[#e1e8ef] px-2.5 py-1.5 rounded-[6px] hover:bg-[#fde8e8] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xóa
                    </button>
                  </div>
                </div>
              </article>

              <section className={`${card} p-6`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[16px] font-bold text-[#182433] inline-flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#667789]" /> {comments.length} comments
                  </h2>
                  <span className="text-[11px] text-[#667789]">Sort: Most upvoted</span>
                </div>
                <div className="divide-y divide-[#e1e8ef] mt-2">{topLevel.map((c) => renderComment(c))}</div>

                <form onSubmit={handleAddComment} className="mt-4 pt-4 border-t border-[#e1e8ef]">
                  <label htmlFor="pd-comment" className="block text-[12px] font-semibold text-[#182433] mb-1.5">
                    {replyTo ? `Replying to ${replyTo.author}` : 'Add to the discussion'}
                  </label>
                  <textarea
                    id="pd-comment"
                    rows={3}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Share your answer or thoughts..."
                    className="w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] focus:outline-none focus:border-[#4d8dba] resize-y"
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    {replyTo && (
                      <button
                        type="button"
                        onClick={() => setReplyTo(null)}
                        className="text-[12px] font-semibold text-[#667789] px-3 py-2 cursor-pointer"
                      >
                        Cancel reply
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={!commentText.trim()}
                      className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-50 cursor-pointer"
                    >
                      Post comment
                    </button>
                  </div>
                </form>
              </section>
            </>
          )}
        </div>

        <aside className="hidden xl:block w-[280px] shrink-0 space-y-4 sticky top-[96px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-semibold text-[#182433]">About this forum</h3>
            <p className="text-[12px] text-[#667789] mt-1.5">{post?.forum_name || '—'}</p>
            <p className="text-[11px] text-[#667789]">{post?.community_name}</p>
            <button
              type="button"
              disabled={!post}
              onClick={() => uiStore.toggleSubscription(forumKey)}
              className={`w-full mt-4 text-[12px] font-semibold px-4 py-2 rounded-[8px] cursor-pointer ${
                forumSubscribed ? 'bg-[#eaf3f9] text-[#2e6f9f] border border-[#d3e5f2]' : 'bg-white border border-[#e1e8ef] text-[#2e6f9f] hover:bg-[#eaf3f9]'
              }`}
            >
              {forumSubscribed ? 'Subscribed to forum ✓' : 'Subscribe to forum'}
            </button>
          </div>
          <div className="bg-[#eaf3f9] border border-[#d3e5f2] rounded-[12px] p-5">
            <h3 className="text-[14px] font-semibold text-[#182433] inline-flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#2e6f9f]" /> Stay updated
            </h3>
            <p className="text-[12px] text-[#667789] mt-1.5">Get notified about replies and edits in discussions you follow.</p>
            <Link to="/notifications" className="inline-block mt-3 text-[12px] font-semibold text-[#2e6f9f] hover:underline">
              View notifications →
            </Link>
          </div>
          <Link
            to="/posts/new"
            className="flex items-center justify-center gap-1.5 bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2.5 rounded-[8px]"
          >
            <Plus className="w-3.5 h-3.5" /> Create a post
          </Link>
        </aside>
      </div>

      {showEdit && post && (
        <PostFormModal
          isOpen
          mode="edit"
          post={post}
          currentUser={currentUser}
          onClose={() => setShowEdit(false)}
          onSaved={(data) => {
            setReloadKey((k) => k + 1);
            setNotice(`Đã cập nhật bài viết${data?.edit_count ? ` (lần sửa thứ ${data.edit_count})` : ''}.`);
          }}
        />
      )}
      {showDelete && post && (
        <ConfirmModal
          isOpen
          preview={title || body}
          onClose={() => setShowDelete(false)}
          onConfirm={async () => {
            await postService.deletePost(post.post_id, currentUser.user_id);
            navigate(`/posts?comm_id=${post.comm_id}`);
          }}
        />
      )}
    </AppLayout>
  );
}
