import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, PencilLine, Trash2 } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import PostFormModal from '../components/PostFormModal';
import ConfirmModal from '../components/ConfirmModal';
import {
  extractApiError,
  getCurrentSession,
  postService,
  subscriptionService,
} from '../services/api';

const FALLBACK_POST = {
  post_id: 1,
  comm_id: 1,
  community_name: 'HCMUT Community',
  forum_name: 'Computer Science',
  author_fullname: 'Tran Khanh',
  author_username: 'khanh.tran',
  created_time: '2026-10-08T10:00:00Z',
  title: 'How should I structure a full-stack project?',
  body: 'Our team is building a student forum and I want a clean separation between the frontend, backend API, and database. How do you recommend structuring the repository and team workflow?',
  content:
    'How should I structure a full-stack project?\n\nOur team is building a student forum and I want a clean separation between the frontend, backend API, and database. How do you recommend structuring the repository and team workflow?',
  tags: ['Web Development', 'Database', 'Team Project'],
  votes_count: 24,
  upvotes: 24,
  downvotes: 0,
  user_vote: 0,
  edit_count: 0,
};

const formatDateTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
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
  if (!post) return [];
  if (Array.isArray(post.tags)) {
    return post.tags
      .map((t) => (typeof t === 'string' ? t : t?.tag_name || ''))
      .filter(Boolean);
  }
  if (typeof post.tags === 'string' && post.tags.trim()) {
    return post.tags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscribingTarget, setSubscribingTarget] = useState('');
  const [post, setPost] = useState(null);
  const [loadedPostKey, setLoadedPostKey] = useState('');
  const [comments, setComments] = useState([]);
  const [loadedCommentsKey, setLoadedCommentsKey] = useState('');
  const [commentSort, setCommentSort] = useState('upvotes');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [votingCommentId, setVotingCommentId] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const loadKey = `${postId}:${currentUser?.user_id ?? ''}:${reloadKey}`;
  const postLoading = loadedPostKey !== loadKey;
  const commentsLoading = loadedCommentsKey !== loadKey;

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    window.addEventListener('sf_session_changed', syncSession);
    return () => {
      window.removeEventListener('sf_session_changed', syncSession);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!currentUser?.user_id) {
      Promise.resolve().then(() => alive && setSubscriptions([]));
      return () => {
        alive = false;
      };
    }
    subscriptionService
      .getAll(currentUser.user_id)
      .then((rows) => {
        if (alive) setSubscriptions(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (alive) setSubscriptions([]);
      });
    return () => {
      alive = false;
    };
  }, [currentUser?.user_id]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => {
      if (!alive) return;
      setReplyTo(null);
      setError('');
    });
    return () => {
      alive = false;
    };
  }, [postId]);

  useEffect(() => {
    let alive = true;

    postService
      .getPostDetail(postId, currentUser?.user_id)
      .then((data) => {
        if (!alive) return;
        setPost(data || null);
        setError('');
      })
      .catch((err) => {
        if (!alive) return;
        if (!err?.response) {
          setPost({ ...FALLBACK_POST, post_id: Number(postId) || 1 });
        } else {
          setPost(null);
        }
        setError(extractApiError(err));
      })
      .finally(() => {
        if (alive) setLoadedPostKey(loadKey);
      });

    postService
      .getComments(postId, currentUser?.user_id)
      .then((rows) => {
        if (!alive) return;
        setComments(Array.isArray(rows) ? rows : []);
      })
      .catch((err) => {
        if (!alive) return;
        setComments([]);
        if (err?.response?.status !== 404) {
          setError((prev) => prev || extractApiError(err));
        }
      })
      .finally(() => {
        if (alive) setLoadedCommentsKey(loadKey);
      });

    return () => {
      alive = false;
    };
  }, [postId, currentUser?.user_id, reloadKey, loadKey]);

  const userVote = Number(post?.user_vote ?? 0);
  const displayVotes = Number(post?.votes_count ?? 0);

  const postSubscribed = Boolean(
    post?.discussion_item_id &&
      subscriptions.some(
        (s) => Number(s.discussion_item_id) === Number(post.discussion_item_id)
      )
  );
  const forumSubscribed = Boolean(
    post?.comm_id &&
      post?.forum_name &&
      subscriptions.some(
        (s) =>
          s.item_type === 'FORUM' &&
          Number(s.comm_id) === Number(post.comm_id) &&
          s.forum_name === post.forum_name
      )
  );

  const handleTogglePostSubscribe = async () => {
    if (!post?.discussion_item_id || !currentUser?.user_id || subscribingTarget) return;
    setSubscribingTarget('post');
    setError('');
    try {
      await subscriptionService.toggle({
        user_id: currentUser.user_id,
        discussion_item_id: post.discussion_item_id,
      });
      const updated = await subscriptionService.getAll(currentUser.user_id);
      setSubscriptions(Array.isArray(updated) ? updated : []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubscribingTarget('');
    }
  };

  const handleToggleForumSubscribe = async () => {
    if (!post?.comm_id || !post?.forum_name || !currentUser?.user_id || subscribingTarget) return;
    setSubscribingTarget('forum');
    setError('');
    try {
      await subscriptionService.toggle({
        user_id: currentUser.user_id,
        comm_id: post.comm_id,
        forum_name: post.forum_name,
      });
      const updated = await subscriptionService.getAll(currentUser.user_id);
      setSubscriptions(Array.isArray(updated) ? updated : []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubscribingTarget('');
    }
  };

  const sortTopLevel = (list) => {
    const arr = [...list];
    if (commentSort === 'newest') {
      return arr.sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0));
    }
    if (commentSort === 'oldest') {
      return arr.sort((a, b) => new Date(a.created_date || 0) - new Date(b.created_date || 0));
    }
    return arr.sort((a, b) => {
      const scoreDiff =
        Number(b.votes_count ?? Number(b.upvotes ?? 0) - Number(b.downvotes ?? 0)) -
        Number(a.votes_count ?? Number(a.upvotes ?? 0) - Number(a.downvotes ?? 0));
      if (scoreDiff !== 0) return scoreDiff;
      return Number(b.upvotes ?? 0) - Number(a.upvotes ?? 0);
    });
  };

  const topLevel = sortTopLevel(comments.filter((c) => c.parent_id == null));
  const repliesOf = (id) =>
    comments
      .filter((c) => Number(c.parent_id) === Number(id))
      .sort((a, b) => new Date(a.created_date || 0) - new Date(b.created_date || 0));

  const handleVote = async (direction) => {
    if (!post || voting) return;
    setVoting(true);
    setError('');
    try {
      const result = await postService.votePost(postId, {
        user_id: currentUser?.user_id,
        direction,
      });
      setPost((prev) =>
        prev
          ? {
              ...prev,
              votes_count: result?.votes_count ?? prev.votes_count,
              upvotes: result?.upvotes ?? prev.upvotes,
              downvotes: result?.downvotes ?? prev.downvotes,
              user_vote: result?.user_vote ?? 0,
            }
          : prev
      );
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setVoting(false);
    }
  };

  const handleCommentVote = async (commentId, direction) => {
    if (votingCommentId === commentId) return;
    setVotingCommentId(commentId);
    setError('');
    try {
      const result = await postService.voteComment(postId, commentId, {
        user_id: currentUser?.user_id,
        direction,
      });
      setComments((prev) =>
        prev.map((item) =>
          Number(item.comment_id) === Number(commentId)
            ? {
                ...item,
                upvotes: result?.upvotes ?? item.upvotes,
                downvotes: result?.downvotes ?? item.downvotes,
                votes_count: result?.votes_count ?? item.votes_count,
                user_vote: result?.user_vote ?? 0,
              }
            : item
        )
      );
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setVotingCommentId(null);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || commentSubmitting) return;
    setCommentSubmitting(true);
    setError('');
    try {
      const created = await postService.createComment(postId, {
        user_id: currentUser?.user_id,
        content: text,
        parent_id: replyTo?.comment_id ?? null,
      });
      if (created) {
        setComments((prev) => [...prev, created]);
      }
      setCommentText('');
      setReplyTo(null);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setCommentSubmitting(false);
    }
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const { title, body } = splitContent(post);
  const tags = getPostTags(post);
  const indentClasses = ['', 'ml-6', 'ml-12', 'ml-16'];

  const renderCommentCard = (c, depth = 0) => {
    const indentClass = indentClasses[Math.min(depth, 3)];
    const authorName = c.author_fullname || c.author_username || 'Unknown';
    const createdLabel = formatDateTime(c.created_date);

    return (
      <div key={c.comment_id} className="space-y-3">
        <div className={`${card} p-4 ${indentClass}`}>
          <div className="text-[11px] font-semibold text-[#2e6f9f]">
            {authorName}
            {createdLabel ? ` · ${createdLabel}` : ''}
          </div>
          <p className="text-[12px] text-[#182433] leading-relaxed mt-1.5 whitespace-pre-line">
            {c.content}
          </p>
          <div className="flex items-center gap-2.5 mt-3 text-[11px] text-[#667789] font-medium">
            <button
              type="button"
              disabled={votingCommentId === c.comment_id}
              onClick={() => handleCommentVote(c.comment_id, 1)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] transition cursor-pointer disabled:opacity-60 ${
                Number(c.user_vote) === 1
                  ? 'bg-[#eaf3f9] text-[#2e6f9f] font-semibold'
                  : 'hover:bg-[#f5f8fb] hover:text-[#2e6f9f]'
              }`}
              title="Upvote comment"
            >
              <span>▲ {c.upvotes ?? 0}</span>
            </button>
            <button
              type="button"
              disabled={votingCommentId === c.comment_id}
              onClick={() => handleCommentVote(c.comment_id, -1)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] transition cursor-pointer disabled:opacity-60 ${
                Number(c.user_vote) === -1
                  ? 'bg-[#fde8e8] text-[#c04b4b] font-semibold'
                  : 'hover:bg-[#f5f8fb] hover:text-[#c04b4b]'
              }`}
              title="Downvote comment"
            >
              <span>▼ {c.downvotes ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={() => setReplyTo(c)}
              className="hover:text-[#2e6f9f] cursor-pointer"
            >
              Reply
            </button>
            {Number(c.edit_count) > 0 && <span>Edited ({c.edit_count})</span>}
          </div>
        </div>
        {repliesOf(c.comment_id).map((r) => renderCommentCard(r, depth + 1))}
      </div>
    );
  };

  return (
    <AppLayout activeNav="home" showAdminSection>
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full space-y-3.5">
          <div className="text-[11px] text-[#667789] font-medium">
            <Link
              to={post ? `/posts?comm_id=${post.comm_id || 1}` : '/posts'}
              className="hover:text-[#2e6f9f]"
            >
              {post?.community_name || post?.com_name || 'HCMUT Community'}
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

          {postLoading && !post && (
            <div className={`${card} p-6 text-[12px] text-[#667789]`}>Loading post...</div>
          )}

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
                  {post.author_fullname || post.author_username || 'Unknown'}
                  {post.created_time ? ` · ${formatDateTime(post.created_time)}` : ''}
                </div>

                {body && (
                  <p className="text-[13px] text-[#182433] leading-relaxed mt-3.5 whitespace-pre-line">
                    {body}
                  </p>
                )}

                {tags.length > 0 && (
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
                )}

                {Number(post.edit_count) > 0 && (
                  <div className="text-[11px] text-[#2e6f9f] mt-2">
                    Edited · {post.edit_count} {Number(post.edit_count) === 1 ? 'edit' : 'edits'}
                  </div>
                )}
              </article>

              <div className={`${card} px-4 py-3 flex items-center justify-between gap-4 flex-wrap`}>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={voting}
                    onClick={() => handleVote(1)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] text-[12px] font-semibold text-center transition cursor-pointer disabled:opacity-60 ${
                      userVote === 1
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
                    disabled={voting}
                    onClick={() => handleVote(-1)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] text-[12px] font-semibold text-center transition cursor-pointer disabled:opacity-60 ${
                      userVote === -1
                        ? 'bg-[#fde8e8] text-[#c04b4b]'
                        : 'bg-white border border-[#e1e8ef] text-[#182433] hover:bg-[#f5f8fb]'
                    }`}
                  >
                    <span>▼ Downvote</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={subscribingTarget === 'post' || !post?.discussion_item_id}
                  onClick={handleTogglePostSubscribe}
                  className={`inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-[8px] text-[12px] font-semibold border text-center transition cursor-pointer disabled:opacity-60 ${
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
                  {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
                </h2>
                <label className="inline-flex items-center gap-1.5 bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-1.5 text-[11px] font-semibold text-[#182433]">
                  <span className="text-[#667789]">Sort:</span>
                  <select
                    aria-label="Sort comments"
                    value={commentSort}
                    onChange={(e) => setCommentSort(e.target.value)}
                    className="bg-transparent text-[11px] font-semibold text-[#182433] focus:outline-none cursor-pointer"
                  >
                    <option value="upvotes">Most upvoted</option>
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                  </select>
                </label>
              </div>

              {commentsLoading ? (
                <div className={`${card} p-5 text-[12px] text-[#667789]`}>
                  Loading comments...
                </div>
              ) : comments.length === 0 ? (
                <div className={`${card} p-5 text-[12px] text-[#667789]`}>
                  No comments yet. Be the first to share your thoughts.
                </div>
              ) : (
                <div className="space-y-3">
                  {topLevel.map((c) => renderCommentCard(c, 0))}
                </div>
              )}

              <form onSubmit={handleAddComment} className={`${card} p-5`}>
                <label
                  htmlFor="pd-comment"
                  className="block text-[12px] font-bold text-[#182433] mb-2.5"
                >
                  {replyTo
                    ? `Replying to ${replyTo.author_fullname || replyTo.author_username}`
                    : 'Add to the discussion'}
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
                    disabled={commentSubmitting || !commentText.trim()}
                    className="bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold px-6 py-2.5 rounded-[8px] min-w-[132px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    {commentSubmitting ? 'Posting...' : 'Post comment'}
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
              disabled={subscribingTarget === 'forum' || !post?.forum_name}
              onClick={handleToggleForumSubscribe}
              className={`w-full mt-3.5 text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer disabled:opacity-60 ${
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
            to={
              post?.comm_id
                ? `/posts/new?comm_id=${post.comm_id}${post.forum_name ? `&forum=${encodeURIComponent(post.forum_name)}` : ''}`
                : '/posts/new'
            }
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
