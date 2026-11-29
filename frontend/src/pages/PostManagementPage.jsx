import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, PencilLine, Plus, Search, Trash2 } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import PostFormModal from '../components/PostFormModal';
import ConfirmModal from '../components/ConfirmModal';
import {
  communityService,
  extractApiError,
  getCurrentSession,
  postService,
} from '../services/api';
import { uiStore } from '../services/mockUiStore';

const FALLBACK_POSTS = [
  {
    post_id: 1,
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'ComputerScience',
    time_label: '2h',
    title: 'How should I structure a full-stack project?',
    body: "I'm planning the frontend, API, and database for our semester project.",
    content:
      "How should I structure a full-stack project?\n\nI'm planning the frontend, API, and database for our semester project.",
    tags: ['Database', 'Web Dev'],
    votes_count: 24,
    comments_count: 8,
    author_username: 'khanh.tran',
    author_fullname: 'Tran Khanh',
    created_time: '2026-10-08T10:00:00Z',
  },
  {
    post_id: 2,
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'HCMUTLife',
    time_label: '5h',
    title: 'Best quiet places to study on campus?',
    body: 'Looking for a place to focus between afternoon classes.',
    content:
      'Best quiet places to study on campus?\n\nLooking for a place to focus between afternoon classes.',
    tags: ['Campus', 'Study'],
    votes_count: 18,
    comments_count: 12,
    author_username: 'nam.le',
    author_fullname: 'Le Mai Nam',
    created_time: '2026-10-08T07:00:00Z',
  },
  {
    post_id: 3,
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'Career',
    time_label: '1d',
    title: 'How did you prepare for your first internship?',
    body: 'Share the resources and habits that helped you get started.',
    content:
      'How did you prepare for your first internship?\n\nShare the resources and habits that helped you get started.',
    tags: ['Career', 'Internship'],
    votes_count: 31,
    comments_count: 15,
    author_username: 'mai.dang',
    author_fullname: 'Dang Thi Hoang Mai',
    created_time: '2026-10-07T09:00:00Z',
  },
];

const SORTS = {
  newest: {
    label: 'Newest',
    fn: (a, b) => new Date(b.created_time || 0) - new Date(a.created_time || 0),
  },
  oldest: {
    label: 'Oldest',
    fn: (a, b) => new Date(a.created_time || 0) - new Date(b.created_time || 0),
  },
  author: {
    label: 'Author A–Z',
    fn: (a, b) =>
      (a.author_fullname || a.author_username || '').localeCompare(
        b.author_fullname || b.author_username || '',
        'vi'
      ),
  },
};

const formatRelativeTime = (post) => {
  if (post.time_label) return post.time_label;
  if (!post.created_time) return '';
  const d = new Date(post.created_time);
  if (Number.isNaN(d.getTime())) return String(post.created_time);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
};

const splitContent = (post) => {
  if (post.title && post.body) {
    return { title: post.title, body: post.body };
  }
  const content = post.content || '';
  const idx = content.indexOf('\n\n');
  if (idx > 0 && idx <= 150) {
    return { title: content.slice(0, idx).trim(), body: content.slice(idx + 2).trim() };
  }
  const firstSentenceEnd = content.indexOf('?');
  if (firstSentenceEnd > 10 && firstSentenceEnd <= 120) {
    return {
      title: content.slice(0, firstSentenceEnd + 1).trim(),
      body: content.slice(firstSentenceEnd + 1).trim() || content,
    };
  }
  return { title: content.slice(0, 95).trim(), body: content };
};

const getPostTags = (post) => {
  if (Array.isArray(post.tags) && post.tags.length > 0) {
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

const readIsMember = (commId, userId, version) =>
  version >= 0 && uiStore.isCommunityMember(commId, userId);

export default function PostManagementPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const commId = Number(searchParams.get('comm_id')) || 1;
  const forumName = searchParams.get('forum') || '';
  const keyword = searchParams.get('q') || '';
  const sortKey = SORTS[searchParams.get('sort')] ? searchParams.get('sort') : 'newest';
  const previewParam = searchParams.get('preview') === '1';

  const [searchInput, setSearchInput] = useState(keyword);
  const [prevKeyword, setPrevKeyword] = useState(keyword);
  if (prevKeyword !== keyword) {
    setPrevKeyword(keyword);
    setSearchInput(keyword);
  }
  const isComposingRef = useRef(false);
  const searchDebounceRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [storeVersion, setStoreVersion] = useState(0);
  const [savedIds, setSavedIds] = useState(() => uiStore.getSavedPostIds());

  const [communities, setCommunities] = useState([]);
  const [forums, setForums] = useState([]);
  const [posts, setPosts] = useState(FALLBACK_POSTS);
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [listError, setListError] = useState('');
  const [notice, setNotice] = useState('');
  const [joining, setJoining] = useState(false);
  const [showFullFeed, setShowFullFeed] = useState(false);

  const [formState, setFormState] = useState(null);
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

  useEffect(() => {
    let alive = true;
    communityService
      .getAll()
      .then((rows) => {
        if (alive && Array.isArray(rows) && rows.length > 0) setCommunities(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [reloadKey]);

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

  useEffect(() => {
    communityService.getMembers(commId).catch(() => {});
  }, [commId, reloadKey]);

  useEffect(
    () => () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    },
    []
  );

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      setLoading(true);
      postService
        .searchPosts({ comm_id: commId, forum_name: forumName || null, keyword })
        .then((rows) => {
          if (!alive) return;
          if (Array.isArray(rows) && rows.length > 0) {
            setPosts(rows);
          } else if (!forumName && !keyword) {
            setPosts(FALLBACK_POSTS);
          } else {
            setPosts([]);
          }
          setListError('');
        })
        .catch(() => {
          if (!alive) return;
          const filteredFallback = FALLBACK_POSTS.filter((p) => {
            const matchForum =
              !forumName || p.forum_name.toLowerCase() === forumName.toLowerCase();
            const matchKw =
              !keyword ||
              p.title.toLowerCase().includes(keyword.toLowerCase()) ||
              p.body.toLowerCase().includes(keyword.toLowerCase());
            return matchForum && matchKw;
          });
          setPosts(filteredFallback);
        })
        .finally(() => alive && setLoading(false));
    }, 200);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [commId, forumName, keyword, reloadKey]);

  const updateParams = (patch) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([k, v]) => {
          if (v === '' || v === null || v === undefined) next.delete(k);
          else next.set(k, String(v));
        });
        return next;
      },
      { replace: true }
    );
  };

  const commitSearchNow = (val) => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    updateParams({ q: val });
  };

  const scheduleSearchCommit = (val) => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (val === '') {
      updateParams({ q: '' });
      return;
    }
    searchDebounceRef.current = setTimeout(() => {
      updateParams({ q: val });
    }, 250);
  };

  const handleSearchInputChange = (val, composing = false) => {
    setSearchInput(val);
    if (isComposingRef.current || composing) return;
    scheduleSearchCommit(val);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
  };

  const handleCompositionEnd = (val) => {
    isComposingRef.current = false;
    setSearchInput(val);
    scheduleSearchCommit(val);
  };

  const community = communities.find((c) => Number(c.comm_id) === commId);
  const communityName =
    community?.com_name ||
    (commId === 1
      ? 'HCMUT Community'
      : commId === 2
        ? 'HUTECH Community'
        : commId === 3
          ? 'UIT Community'
          : `Community #${commId}`);

  const isMember = readIsMember(commId, currentUser?.user_id, storeVersion);
  const isSavedFilter = searchParams.get('filter') === 'saved';
  const isPreview = !isSavedFilter && !showFullFeed && (previewParam || !isMember);

  const visiblePosts = isSavedFilter
    ? posts.filter((p) => savedIds.includes(Number(p.post_id)))
    : posts;
  const sortedPosts = [...visiblePosts].sort(SORTS[sortKey].fn);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleMembership = async (action) => {
    setJoining(true);
    setListError('');
    try {
      if (action === 'join') {
        await communityService.join(commId, currentUser?.user_id || 2);
        setShowFullFeed(true);
        if (previewParam) updateParams({ preview: '' });
        flash(`Joined ${communityName}.`);
      } else {
        await communityService.leave(commId, currentUser?.user_id || 2);
        setShowFullFeed(false);
        flash(`Left ${communityName}.`);
      }
      setReloadKey((k) => k + 1);
    } catch (err) {
      setListError(extractApiError(err));
    } finally {
      setJoining(false);
    }
  };

  const openCreate = () =>
    setFormState((prev) => ({ mode: 'create', post: null, key: (prev?.key || 0) + 1 }));
  const openEdit = (post) =>
    setFormState((prev) => ({ mode: 'edit', post, key: (prev?.key || 0) + 1 }));

  const handleSaved = (data) => {
    setReloadKey((k) => k + 1);
    if (formState?.mode === 'edit') {
      flash(`Updated post #${data?.post_id ?? formState.post.post_id}.`);
    } else {
      flash(`Published post${data?.post_id ? ` #${data.post_id}` : ''}.`);
    }
  };

  const handleDelete = async () => {
    await postService.deletePost(deleteTarget.post_id, currentUser?.user_id || 2);
    setReloadKey((k) => k + 1);
    flash(`Deleted post #${deleteTarget.post_id}.`);
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const selectClass =
    'bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] text-[#182433] focus:outline-none focus:border-[#4d8dba]';

  const memberCountDisplay =
    community && Number(community.num_participants) > 20
      ? Number(community.num_participants).toLocaleString('en-US')
      : '2,481';

  const renderPostCard = (post) => {
    const { title, body } = splitContent(post);
    const tags = getPostTags(post);
    const saved = savedIds.includes(Number(post.post_id));
    const forumSlug = (post.forum_name || 'ComputerScience').replace(/\s+/g, '');
    const votesCount = Number(post.votes_count ?? 0);
    const commentsCount = Number(post.comments_count ?? 0);

    return (
      <article key={post.post_id} className={`${card} p-5 hover:border-[#c9d8e5] transition`}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-[11px] font-semibold text-[#2e6f9f]">
            c/{forumSlug} · {formatRelativeTime(post)}
          </div>

          {!isPreview && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openEdit(post)}
                className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#2e6f9f] bg-white border border-[#e1e8ef] px-2.5 py-1 rounded-[6px] hover:bg-[#eaf3f9] cursor-pointer"
              >
                <PencilLine className="w-3 h-3" /> Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(post)}
                className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#c04b4b] bg-white border border-[#e1e8ef] px-2.5 py-1 rounded-[6px] hover:bg-[#fde8e8] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            </div>
          )}
        </div>

        <Link
          to={`/posts/${post.post_id}`}
          state={{ comm_id: commId }}
          className="block mt-1.5 group"
        >
          <h3 className="text-[17px] font-bold text-[#182433] group-hover:text-[#2e6f9f] leading-snug">
            {title || body}
          </h3>
          {body && (
            <p className="text-[12px] text-[#667789] leading-relaxed mt-1.5 line-clamp-2">
              {body}
            </p>
          )}
        </Link>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3.5">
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

        <div className="flex items-center gap-2 mt-3 text-[11px] text-[#667789] font-medium">
          <span>▲ {votesCount} votes</span>
          <span>·</span>
          <Link
            to={`/posts/${post.post_id}`}
            state={{ comm_id: commId }}
            className="hover:text-[#2e6f9f]"
          >
            {commentsCount} comments
          </Link>
          <span>·</span>
          <button
            type="button"
            onClick={() => uiStore.toggleSavePost(Number(post.post_id))}
            className={`hover:text-[#2e6f9f] cursor-pointer ${
              saved ? 'text-[#2e6f9f] font-semibold' : ''
            }`}
          >
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <AppLayout
      activeNav={
        isSavedFilter ? 'saved' : searchParams.get('comm_id') || isPreview ? 'communities' : 'home'
      }
      searchValue={searchInput}
      onSearchChange={handleSearchInputChange}
      onSearchCompositionStart={handleCompositionStart}
      onSearchCompositionEnd={handleCompositionEnd}
      onSearchCommit={commitSearchNow}
    >
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div>
            <div className="text-[11px] text-[#667789] font-medium">
              Communities / <span className="text-[#667789]">{communityName}</span>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 mt-1">
              <div>
                <h1 className="text-[30px] font-bold text-[#182433] tracking-tight leading-tight">
                  {communityName}
                </h1>
                <p className="text-[12px] text-[#667789] mt-1">
                  {community?.com_description ||
                    'A place for students to ask, share, and connect across campus.'}
                </p>
                <div className="flex items-center gap-3 mt-3 text-[11px] text-[#667789]">
                  <span className="bg-[#eaf3f9] text-[#2e6f9f] font-semibold px-3 py-1 rounded-full">
                    University community
                  </span>
                  <span>{memberCountDisplay} members</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {isPreview || !isMember ? (
                  <button
                    type="button"
                    disabled={joining}
                    onClick={() => handleMembership('join')}
                    className="bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold px-6 py-2.5 rounded-[8px] min-w-[146px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    Join community
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={joining}
                      onClick={() => handleMembership('leave')}
                      className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#667789] text-[12px] font-semibold px-4 py-2.5 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer"
                    >
                      Leave community
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const qs = new URLSearchParams({ comm_id: String(commId) });
                        if (forumName) qs.set('forum', forumName);
                        navigate(`/posts/new?${qs.toString()}`);
                      }}
                      className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-5 py-2.5 rounded-[8px] inline-flex items-center justify-center gap-1.5 text-center transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Create a post
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className={`${card} p-5`}>
            <h2 className="text-[13px] font-bold text-[#182433]">About this community</h2>
            <p className="text-[12px] text-[#667789] leading-relaxed mt-1.5">
              Browse a limited preview before joining. Join to unlock the full feed, create posts,
              comment, vote, and subscribe.
            </p>
          </div>

          {notice && (
            <div className="bg-[#e6f5ee] border border-[#b9e3d2] text-[#16856b] text-[12px] font-medium rounded-[8px] px-4 py-3">
              {notice}
            </div>
          )}
          <ErrorAlert error={listError} onClose={() => setListError('')} />

          {isPreview ? (
            <>
              <div className="pt-2">
                <h2 className="text-[18px] font-bold text-[#182433]">Preview · 3 recent posts</h2>
                <p className="text-[11px] text-[#667789] mt-0.5">
                  You can view up to three posts without joining.
                </p>
              </div>

              <div className="space-y-3.5">
                {sortedPosts.slice(0, 3).map((p) => renderPostCard(p))}
              </div>

              <p className="text-[11px] text-[#667789] pt-1">
                Only the first 3 posts are available to non-members. Membership unlocks the
                complete community feed.
              </p>
            </>
          ) : (
            <>
              <div className={`${card} p-4 space-y-3`}>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_160px_auto] gap-3 items-end">
                  <label className="text-[11px] font-semibold text-[#667789]">
                    Community
                    <select
                      className={`${selectClass} w-full mt-1`}
                      value={commId}
                      onChange={(e) => {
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
                    Forum
                    <select
                      className={`${selectClass} w-full mt-1`}
                      value={forumName}
                      onChange={(e) => updateParams({ forum: e.target.value })}
                    >
                      <option value="">All forums</option>
                      {forums.map((f) => (
                        <option key={f.forum_name} value={f.forum_name}>
                          {f.forum_name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-semibold text-[#667789]">
                    Sort by
                    <select
                      className={`${selectClass} w-full mt-1`}
                      value={sortKey}
                      onChange={(e) =>
                        updateParams({ sort: e.target.value === 'newest' ? '' : e.target.value })
                      }
                    >
                      {Object.entries(SORTS).map(([k, s]) => (
                        <option key={k} value={k}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={openCreate}
                    className="bg-[#eaf3f9] hover:bg-[#dbeaf5] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer"
                  >
                    + Quick post
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#667789] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchInput}
                    maxLength={255}
                    onCompositionStart={handleCompositionStart}
                    onCompositionEnd={(e) => handleCompositionEnd(e.currentTarget.value)}
                    onChange={(e) =>
                      handleSearchInputChange(e.target.value, Boolean(e.nativeEvent?.isComposing))
                    }
                    onKeyDown={(e) => {
                      if (
                        e.key === 'Enter' &&
                        !isComposingRef.current &&
                        !e.nativeEvent?.isComposing
                      ) {
                        commitSearchNow(e.currentTarget.value);
                      }
                    }}
                    placeholder="Search posts by title or content..."
                    className="w-full bg-[#f5f8fb] border border-[#e1e8ef] rounded-[8px] pl-9 pr-3 py-2 text-[12px] focus:outline-none focus:border-[#4d8dba] focus:bg-white"
                  />
                </div>
              </div>

              {!loading && sortedPosts.length === 0 && !listError && (
                <div className={`${card} p-10 text-center`}>
                  <p className="text-[14px] font-semibold text-[#182433]">No matching posts found</p>
                  <p className="text-[12px] text-[#667789] mt-1">
                    {isSavedFilter
                      ? 'You have not saved any posts yet.'
                      : 'Try selecting a different forum or search keyword.'}
                  </p>
                </div>
              )}

              <div className={`space-y-3.5 ${loading ? 'opacity-60' : ''}`}>
                {sortedPosts.map((p) => renderPostCard(p))}
              </div>
            </>
          )}
        </div>

        <aside className="w-full xl:w-[140px] shrink-0 xl:sticky xl:top-[285px]">
          <div className="bg-[#eaf3f9] rounded-[12px] p-4 flex flex-col justify-between min-h-[210px]">
            <div>
              <div className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[#d69e2e]">
                <Lock className="w-4 h-4 fill-[#ecc94b] text-[#b7791f]" />
              </div>
              <h3 className="text-[12px] font-bold text-[#2e6f9f] mt-3 leading-snug">
                Want to join in?
              </h3>
              <p className="text-[11px] text-[#2e6f9f] mt-1 leading-relaxed">
                Join to see more posts and interact.
              </p>
            </div>

            <button
              type="button"
              disabled={joining}
              onClick={() => handleMembership('join')}
              className="w-full mt-4 bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[11px] font-semibold px-3 py-2 rounded-[8px] inline-flex items-center justify-center text-center transition cursor-pointer"
            >
              Join now
            </button>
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
          preview={splitContent(deleteTarget).title || deleteTarget.content}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </AppLayout>
  );
}
