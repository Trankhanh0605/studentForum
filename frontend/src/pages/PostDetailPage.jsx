import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Heart, PencilLine, Trash2 } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import PostFormModal from '../components/PostFormModal';
import ConfirmModal from '../components/ConfirmModal';
import {
  communityService,
  getCurrentSession,
  postService,
} from '../services/api';
import { uiStore } from '../services/mockUiStore';

const FALLBACK_POST = {
  post_id: 1,
  comm_id: 1,
  community_name: 'HCMUT Community',
  forum_name: 'Computer Science',
  author_fullname: 'Tran Khanh',
  author_username: 'khanh.tran',
  created_time_label: '2 hours ago',
  title: 'How should I structure a full-stack project?',
  body: 'Our team is building a student forum and I want a clean separation between the frontend, backend API, and database. How do you recommend structuring the repository and team workflow?',
  content:
    'How should I structure a full-stack project?\n\nOur team is building a student forum and I want a clean separation between the frontend, backend API, and database. How do you recommend structuring the repository and team workflow?',
  tags: ['Web Development', 'Database', 'Team Project'],
  base_votes: 24,
};

const splitContent = (post) => {
  if (!post) return { title: '', body: '' };
  if (post.title && post.body) return { title: post.title, body: post.body };
  const content = post.content || '';
  const idx = content.indexOf('\n\n');
  if (idx > 0 && idx <= 150) {
    return { title: content.slice(0, idx).trim(), body: content.slice(idx + 2).trim() };
  }
  const qIdx = content.indexOf('?');
  if (qIdx > 10 && qIdx <= 120) {
    return {
      title: content.slice(0, qIdx + 1).trim(),
      body: content.slice(qIdx + 1).trim() || content,
    };
  }
  return { title: content, body: '' };
};

const getPostTags = (post) => {
  if (!post) return ['Web Development', 'Database', 'Team Project'];
  if (Array.isArray(post.tags) && post.tags.length > 0) return post.tags;
  if (typeof post.tags === 'string' && post.tags.trim()) {
    return post.tags.split(',').map((s) => s.trim());
  }
  return ['Web Development', 'Database', 'Team Project'];
};

const readStore = (postId, version) => ({
  v: version,
  comments: uiStore.getComments(postId),
  votes: uiStore.getVotes(),
  subscriptions: uiStore.getSubscriptions(),
});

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
        .catch(() => [])
    )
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
  const [post, setPost] = useState(FALLBACK_POST);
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
        if (found) {
          setPost(found);
        } else {
          setPost({ ...FALLBACK_POST, post_id: Number(postId) || 1 });
        }
      })
      .catch(() => {
        if (!alive) return;
        setPost({ ...FALLBACK_POST, post_id: Number(postId) || 1 });
      });
    return () => {
      alive = false;
    };
  }, [postId, hintCommId, reloadKey]);

  const { comments, votes, subscriptions } = readStore(postId, version);
  const voteKey = `post:${postId}`;
  const myVote = votes[voteKey] || 0;
  const baseVotes = post?.base_votes ?? 24;
  const displayVotes = baseVotes + myVote;

  const forumKey = post ? `forum:${post.forum_name}` : 'forum:Computer Science';
  const postSubKey = `post:${postId}`;
  const forumSubscribed = subscriptions.includes(forumKey);
  const postSubscribed = subscriptions.includes(postSubKey);

  const topLevel = comments
    .filter((c) => !c.parentId)
    .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
  const repliesOf = (id) => comments.filter((c) => c.parentId === id);

  const handleAddComment = (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    uiStore.addComment(postId, {
      author: currentUser?.displayName || currentUser?.username || 'Tran Khanh',
      content: text,
      parentId: replyTo?.id || null,
    });
    setCommentText('');
    setReplyTo(null);
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const { title, body } = splitContent(post);
  const tags = getPostTags(post);
  const displayCommentCount = Math.max(8, comments.length + 6);

  const renderCommentCard = (c, isReply = false) => (
    <div key={c.id} className="space-y-3">
      <div className={`${card} p-4 ${isReply ? 'ml-8' : ''}`}>
        <div className="text-[11px] font-semibold text-[#2e6f9f]">
          {c.author} · {c.time}
        </div>
        <p className="text-[12px] text-[#182433] leading-relaxed mt-1.5 whitespace-pre-line">
          {c.content}
        </p>
        <div className="flex items-center gap-3 mt-3 text-[11px] text-[#667789] font-medium">
          <span>▲ {c.upvotes || 0}</span>
          <span>▼</span>
          <button
            type="button"
            onClick={() => setReplyTo(c)}
            className="hover:text-[#2e6f9f] cursor-pointer"
          >
            Reply
          </button>
          {c.edited && <span>Edit history</span>}
        </div>
      </div>
      {repliesOf(c.id).map((r) => renderCommentCard(r, true))}
    </div>
  );

  return (
    <AppLayout activeNav="home" showAdminSection>
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full space-y-3.5">
          <div className="text-[11px] text-[#667789] font-medium">
            <Link
              to={post ? `/posts?comm_id=${post.comm_id || 1}` : '/posts'}
              className="hover:text-[#2e6f9f]"
            >
              {post?.community_name || 'HCMUT Community'}
            </Link>
            {' / '}
            <Link
              to={
                post
                  ? `/posts?comm_id=${post.comm_id || 1}&forum=${encodeURIComponent(
                      post.forum_name || 'Computer Science'
                    )}`
                  : '/posts'
              }
              className="hover:text-[#2e6f9f]"
            >
              {post?.forum_name || 'Computer Science'}
            </Link>
            {' / '}
            <span className="text-[#667789]">Discussion</span>
          </div>

          {notice && (
            <div className="bg-[#e6f5ee] border border-[#b9e3d2] text-[#16856b] text-[12px] rounded-[8px] px-4 py-3">
              {notice}
            </div>
          )}
          <ErrorAlert error={error} onClose={() => setError('')} />

          {post && (
            <>
              <article className={`${card} p-6`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-[#eaf3f9] text-[#2e6f9f] text-[11px] font-semibold px-3 py-1 rounded-full">
                    Question
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowEdit(true)}
                      className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#2e6f9f] border border-[#e1e8ef] px-2.5 py-1 rounded-[6px] hover:bg-[#eaf3f9] cursor-pointer"
                    >
                      <PencilLine className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDelete(true)}
                      className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#c04b4b] border border-[#e1e8ef] px-2.5 py-1 rounded-[6px] hover:bg-[#fde8e8] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>

                <h1 className="text-[24px] font-bold text-[#182433] mt-3 leading-snug tracking-tight">
                  {title || body}
                </h1>

                <div className="text-[11px] text-[#667789] mt-1.5">
                  {post.author_fullname || 'Tran Khanh'} ·{' '}
                  {post.created_time_label || '2 hours ago'}
                </div>

                {body && (
                  <p className="text-[13px] text-[#182433] leading-relaxed mt-3.5 whitespace-pre-line">
                    {body}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 mt-4">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="bg-[#eaf3f9] text-[#2e6f9f] text-[11px] font-semibold px-3 py-1 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="text-[11px] text-[#2e6f9f] mt-2">Edited · View history</div>
              </article>

              <div className={`${card} px-4 py-3 flex items-center justify-between gap-4 flex-wrap`}>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => uiStore.setVote(voteKey, 1)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] text-[12px] font-semibold text-center transition cursor-pointer ${
                      myVote >= 0
                        ? 'bg-[#eaf3f9] text-[#2e6f9f]'
                        : 'bg-white border border-[#e1e8ef] text-[#182433] hover:bg-[#f5f8fb]'
                    }`}
                  >
                    <span>▲ Upvote</span>
                  </button>

                  <span className="text-[13px] font-bold text-[#182433] min-w-[24px] text-center">
                    {displayVotes}
                  </span>

                  <button
                    type="button"
                    onClick={() => uiStore.setVote(voteKey, -1)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] text-[12px] font-semibold text-center transition cursor-pointer ${
                      myVote === -1
                        ? 'bg-[#fde8e8] text-[#c04b4b]'
                        : 'bg-white border border-[#e1e8ef] text-[#182433] hover:bg-[#f5f8fb]'
                    }`}
                  >
                    <span>▼ Downvote</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => uiStore.toggleSubscription(postSubKey)}
                  className={`inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-[8px] text-[12px] font-semibold border text-center transition cursor-pointer ${
                    postSubscribed
                      ? 'bg-[#eaf3f9] border-[#d3e5f2] text-[#2e6f9f]'
                      : 'bg-white border-[#e1e8ef] text-[#2e6f9f] hover:bg-[#f5f8fb]'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${postSubscribed ? 'fill-current' : ''}`} />
                  <span>{postSubscribed ? 'Subscribed' : 'Subscribe'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-2">
                <h2 className="text-[18px] font-bold text-[#182433]">
                  {displayCommentCount} comments
                </h2>
                <div className="bg-white border border-[#e1e8ef] rounded-[8px] px-3.5 py-2 text-[11px] font-semibold text-[#182433]">
                  Sort: Most upvoted ▾
                </div>
              </div>

              <div className="space-y-3">
                {topLevel.map((c) => renderCommentCard(c, false))}
              </div>

              <form onSubmit={handleAddComment} className={`${card} p-5`}>
                <label
                  htmlFor="pd-comment"
                  className="block text-[12px] font-bold text-[#182433] mb-2.5"
                >
                  {replyTo ? `Replying to ${replyTo.author}` : 'Add to the discussion'}
                </label>
                <textarea
                  id="pd-comment"
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a helpful reply..."
                  className="w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3.5 py-2.5 text-[12px] text-[#182433] placeholder-[#667789] focus:outline-none focus:border-[#4d8dba] resize-y"
                />
                <div className="flex justify-end gap-2 mt-3">
                  {replyTo && (
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      className="text-[12px] font-semibold text-[#667789] px-3 py-2 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-6 py-2.5 rounded-[8px] min-w-[132px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    Post comment
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        <aside className="w-full xl:w-[260px] shrink-0 space-y-4 xl:sticky xl:top-[96px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-bold text-[#182433]">About this forum</h3>
            <p className="text-[12px] text-[#667789] mt-2 leading-relaxed">
              {post?.forum_name || 'Computer Science'}
              <br />
              Questions, projects, and learning resources for CS students.
            </p>
            <p className="text-[11px] text-[#667789] mt-3">Forum admins: 3</p>
            <button
              type="button"
              onClick={() => uiStore.toggleSubscription(forumKey)}
              className={`w-full mt-3.5 text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer ${
                forumSubscribed
                  ? 'bg-[#eaf3f9] text-[#2e6f9f] border border-[#d3e5f2]'
                  : 'bg-white border border-[#e1e8ef] text-[#2e6f9f] hover:bg-[#f5f8fb]'
              }`}
            >
              {forumSubscribed ? 'Subscribed to forum' : 'Subscribe to forum'}
            </button>
          </div>

          <div className="bg-[#eaf3f9] rounded-[12px] p-5">
            <h3 className="text-[14px] font-bold text-[#182433]">Stay updated</h3>
            <p className="text-[11px] text-[#2e6f9f] mt-1.5 leading-relaxed">
              Subscribe to posts, comments, or forums. Notifications can cover replies, votes,
              edits, and subscription-related activity.
            </p>
            <Link
              to="/notifications"
              className="w-full mt-3.5 bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition"
            >
              View notifications
            </Link>
          </div>

          <Link
            to="/posts/new"
            className="w-full bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition"
          >
            Create a post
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
            setNotice(
              `Post updated${data?.edit_count ? ` (edit #${data.edit_count})` : ''}.`
            );
          }}
        />
      )}
      {showDelete && post && (
        <ConfirmModal
          isOpen
          preview={title || body}
          onClose={() => setShowDelete(false)}
          onConfirm={async () => {
            await postService.deletePost(post.post_id, currentUser?.user_id || 2);
            navigate(`/posts?comm_id=${post.comm_id || 1}`);
          }}
        />
      )}
    </AppLayout>
  );
}
