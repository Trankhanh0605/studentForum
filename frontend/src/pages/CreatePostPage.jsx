import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, FileText, X } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import {
  communityService,
  extractApiError,
  getCurrentSession,
  postService,
  tagService,
} from '../services/api';
import { uiStore } from '../services/mockUiStore';

const DEFAULT_TAGS = [
  { tag_id: 1, tag_name: 'Database' },
  { tag_id: 2, tag_name: 'Web Development' },
  { tag_id: 3, tag_name: 'Campus' },
  { tag_id: 4, tag_name: 'Study' },
  { tag_id: 5, tag_name: 'Career' },
  { tag_id: 6, tag_name: 'Internship' },
  { tag_id: 7, tag_name: 'Team Project' },
];

const DEFAULT_FORUMS_BY_COMM = {
  1: [{ forum_name: 'Computer Science' }, { forum_name: 'Hỏi đáp học tập' }, { forum_name: 'Đời sống sinh viên' }],
  2: [{ forum_name: 'Kỹ thuật phần mềm' }, { forum_name: 'Hoạt động CLB' }],
  3: [{ forum_name: 'An toàn thông tin' }, { forum_name: 'Học bổng & Nghiên cứu' }],
};

export default function CreatePostPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft] = useState(() => uiStore.getPostDraft());

  const paramCommId = Number(searchParams.get('comm_id'));
  const paramForum = searchParams.get('forum') || '';
  const initialCommId =
    Number.isInteger(paramCommId) && paramCommId > 0 ? paramCommId : Number(draft?.comm_id) || 1;

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [communities, setCommunities] = useState([]);
  const [forums, setForums] = useState([]);
  const [tags, setTags] = useState(DEFAULT_TAGS);

  const [postType, setPostType] = useState(draft?.postType || 'Question');
  const [commId, setCommId] = useState(initialCommId);
  const [forumName, setForumName] = useState(
    paramForum || (initialCommId === Number(draft?.comm_id) ? draft?.forum_name : '') || ''
  );
  const [title, setTitle] = useState(draft?.title || '');
  const [content, setContent] = useState(draft?.content || '');
  const [selectedTagIds, setSelectedTagIds] = useState(() => {
    if (Array.isArray(draft?.tag_ids) && draft.tag_ids.length > 0) return draft.tag_ids;
    if (Array.isArray(draft?.pending_tag_names) && draft.pending_tag_names.length > 0) return [];
    return [1, 2];
  });
  const [pendingTagNames, setPendingTagNames] = useState(
    Array.isArray(draft?.pending_tag_names) ? draft.pending_tag_names : []
  );
  const [tagQuery, setTagQuery] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [attachments, setAttachments] = useState(draft?.attachments || []);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const sync = () => setCurrentUser(getCurrentSession());
    window.addEventListener('sf_session_changed', sync);
    return () => window.removeEventListener('sf_session_changed', sync);
  }, []);

  useEffect(() => {
    let alive = true;
    communityService
      .getAll()
      .then((rows) => {
        if (alive && Array.isArray(rows) && rows.length > 0) {
          setCommunities(rows);
        }
      })
      .catch(() => {});

    tagService
      .getAll()
      .then((rows) => {
        if (alive && Array.isArray(rows) && rows.length > 0) {
          setTags(rows);
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    communityService
      .getForums(commId)
      .then((rows) => {
        if (!alive) return;
        const list = Array.isArray(rows) ? rows : [];
        setForums(list);
        if (list.length > 0) {
          setForumName((prev) =>
            list.some((f) => f.forum_name === prev) ? prev : list[0].forum_name
          );
        } else {
          setForumName('');
        }
      })
      .catch(() => {
        if (!alive) return;
        const fallback = DEFAULT_FORUMS_BY_COMM[commId] || DEFAULT_FORUMS_BY_COMM[1];
        setForums(fallback);
        setForumName((prev) =>
          fallback.some((f) => f.forum_name === prev) ? prev : fallback[0].forum_name
        );
      });
    return () => {
      alive = false;
    };
  }, [commId]);

  const communityName =
    communities.find((c) => Number(c.comm_id) === commId)?.com_name || `Community #${commId}`;

  const normalizedTagQuery = tagQuery.trim().replace(/\s+/g, ' ');
  const selectedTags = tags.filter((t) => selectedTagIds.includes(Number(t.tag_id)));
  const availableTags = tags.filter(
    (t) =>
      !selectedTagIds.includes(Number(t.tag_id)) &&
      t.tag_name.toLowerCase().includes(normalizedTagQuery.toLowerCase())
  );
  const exactTagMatchExists =
    Boolean(normalizedTagQuery) &&
    (tags.some((t) => t.tag_name.toLowerCase() === normalizedTagQuery.toLowerCase()) ||
      pendingTagNames.some((name) => name.toLowerCase() === normalizedTagQuery.toLowerCase()));

  const handleAddTagByName = (rawName) => {
    const clean = String(rawName || '').trim().replace(/\s+/g, ' ');
    if (!clean) return;
    if (clean.length < 2 || clean.length > 50) {
      setError('Tên tag phải có độ dài từ 2 đến 50 ký tự!');
      return;
    }
    setError('');
    const existing = tags.find((t) => t.tag_name.toLowerCase() === clean.toLowerCase());
    if (existing) {
      const existingId = Number(existing.tag_id);
      if (!selectedTagIds.includes(existingId)) {
        setSelectedTagIds((prev) => [...prev, existingId]);
      }
      setPendingTagNames((prev) =>
        prev.filter((name) => name.toLowerCase() !== clean.toLowerCase())
      );
    } else if (!pendingTagNames.some((name) => name.toLowerCase() === clean.toLowerCase())) {
      setPendingTagNames((prev) => [...prev, clean]);
    }
    setTagQuery('');
    setShowTagDropdown(false);
  };

  const handleSaveDraft = () => {
    uiStore.savePostDraft({
      postType,
      comm_id: commId,
      forum_name: forumName,
      title,
      content,
      tag_ids: selectedTagIds,
      pending_tag_names: pendingTagNames,
      attachments,
    });
    setNotice('Draft saved.');
    setTimeout(() => setNotice(''), 3500);
  };

  const handleAttach = (e) => {
    const names = Array.from(e.target.files || []).map((f) => f.name);
    setAttachments((prev) => [...prev, ...names.filter((n) => !prev.includes(n))]);
    e.target.value = '';
  };

  const handlePublish = async () => {
    setError('');
    if (!forumName) {
      setError('Please select a forum before publishing.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a clear title for your post.');
      return;
    }
    if (content.trim().length < 10) {
      setError('Please provide at least 10 characters of content.');
      return;
    }
    if (selectedTagIds.length + pendingTagNames.length < 1) {
      setError('Add at least one tag before publishing.');
      return;
    }

    setSubmitting(true);
    try {
      let nextTags = [...tags];
      let resolvedIds = [...selectedTagIds];
      let remainingPending = [...pendingTagNames];

      for (const name of pendingTagNames) {
        const createdTag = await tagService.create(name);
        const newId = Number(createdTag.tag_id);
        if (!nextTags.some((t) => Number(t.tag_id) === newId)) {
          nextTags = [
            ...nextTags,
            {
              tag_id: newId,
              tag_name: createdTag.tag_name,
              description: createdTag.description ?? null,
            },
          ];
        }
        if (!resolvedIds.includes(newId)) {
          resolvedIds = [...resolvedIds, newId];
        }
        remainingPending = remainingPending.filter((n) => n !== name);
        setTags(nextTags);
        setSelectedTagIds(resolvedIds);
        setPendingTagNames(remainingPending);
      }

      const res = await postService.createPost({
        user_id: currentUser?.user_id || 2,
        comm_id: commId,
        forum_name: forumName,
        content: `${title.trim()}\n\n${content.trim()}`,
        tag_ids: resolvedIds,
      });
      uiStore.clearPostDraft();
      const newId = res?.data?.post_id;
      navigate(newId ? `/posts/${newId}` : `/posts?comm_id=${commId}`, {
        state: { comm_id: commId },
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to publish post.'));
    } finally {
      setSubmitting(false);
    }
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3.5 py-2.5 text-[12px] text-[#182433] placeholder-[#667789] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9] transition';
  const labelClass = 'block text-[12px] font-bold text-[#182433] mb-2';

  return (
    <AppLayout activeNav="communities">
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          <div>
            <div className="text-[11px] text-[#667789] font-medium">
              <Link to={`/posts?comm_id=${commId}`} className="hover:text-[#2e6f9f]">
                {communityName}
              </Link>
              {' / '}
              <span>{forumName || 'Select forum'}</span>
              {' / '}
              <span className="text-[#182433]">New post</span>
            </div>
            <h1 className="text-[28px] font-bold text-[#182433] tracking-tight mt-1">
              Create a post
            </h1>
            <p className="text-[12px] text-[#667789] mt-1">
              Ask a question, share information, or start a discussion.
            </p>
          </div>

          <div className={`${card} p-6 mt-5 space-y-5`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cp-community" className={labelClass}>
                  Community
                </label>
                <select
                  id="cp-community"
                  className={inputClass}
                  value={commId}
                  onChange={(e) => {
                    const nextCommId = Number(e.target.value);
                    setCommId(nextCommId);
                    setForumName('');
                    setSearchParams({ comm_id: String(nextCommId) }, { replace: true });
                  }}
                >
                  {communities.length === 0 && <option value={commId}>{communityName}</option>}
                  {communities.map((c) => (
                    <option key={c.comm_id} value={c.comm_id}>
                      {c.com_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cp-forum" className={labelClass}>
                  Forum
                </label>
                <select
                  id="cp-forum"
                  className={inputClass}
                  value={forumName}
                  onChange={(e) => {
                    const nextForum = e.target.value;
                    setForumName(nextForum);
                    setSearchParams(
                      { comm_id: String(commId), forum: nextForum },
                      { replace: true }
                    );
                  }}
                >
                  {forums.length === 0 && (
                    <option value="">No forums available</option>
                  )}
                  {forums.map((f) => (
                    <option key={f.forum_name} value={f.forum_name}>
                      {f.forum_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className={labelClass}>Post type</span>
              <div className="inline-flex items-center gap-2">
                {['Question', 'Discussion'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPostType(type)}
                    className={`px-4 py-1.5 rounded-full text-[12px] inline-flex items-center justify-center text-center transition cursor-pointer ${
                      postType === type
                        ? 'bg-[#eaf3f9] text-[#2e6f9f] font-semibold'
                        : 'bg-transparent text-[#667789] hover:text-[#182433] font-medium'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="cp-title" className={labelClass}>
                Title
              </label>
              <input
                id="cp-title"
                className={inputClass}
                value={title}
                maxLength={150}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Be specific and descriptive"
              />
            </div>

            <div>
              <label htmlFor="cp-content" className={labelClass}>
                Content
              </label>
              <textarea
                id="cp-content"
                rows={7}
                className={`${inputClass} resize-y leading-relaxed`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe the problem, add context, and explain what you have tried..."
              />
            </div>

            <div>
              <span className={labelClass}>Tags · at least one required</span>
              <div className="flex flex-wrap items-center gap-2">
                {selectedTags.map((t) => (
                  <span
                    key={t.tag_id}
                    className="inline-flex items-center gap-1.5 bg-[#eaf3f9] text-[#2e6f9f] text-[11px] font-semibold px-3.5 py-1.5 rounded-full"
                  >
                    <span>{t.tag_name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${t.tag_name}`}
                      onClick={() =>
                        setSelectedTagIds((prev) =>
                          prev.filter((id) => Number(id) !== Number(t.tag_id))
                        )
                      }
                      className="hover:text-[#c04b4b] inline-flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}

                {pendingTagNames.map((name) => (
                  <span
                    key={`pending-${name.toLowerCase()}`}
                    className="inline-flex items-center gap-1.5 bg-[#eaf3f9] border border-dashed border-[#4d8dba] text-[#2e6f9f] text-[11px] font-semibold px-3.5 py-1.5 rounded-full"
                  >
                    <span>{name}</span>
                    <span className="text-[9px] uppercase tracking-wide px-1.5 py-0.2 rounded-full bg-white text-[#2e6f9f]">
                      new
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() =>
                        setPendingTagNames((prev) => prev.filter((item) => item !== name))
                      }
                      className="hover:text-[#c04b4b] inline-flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}

                <div className="relative">
                  <input
                    type="text"
                    value={tagQuery}
                    onFocus={() => setShowTagDropdown(true)}
                    onBlur={() => setTimeout(() => setShowTagDropdown(false), 180)}
                    onChange={(e) => {
                      setTagQuery(e.target.value);
                      setShowTagDropdown(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (availableTags.length > 0) {
                          setSelectedTagIds((prev) => [...prev, Number(availableTags[0].tag_id)]);
                          setTagQuery('');
                          setShowTagDropdown(false);
                        } else if (tagQuery.trim()) {
                          handleAddTagByName(tagQuery);
                        }
                      }
                    }}
                    placeholder="Search or add a tag"
                    className="bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-1.5 text-[11px] text-[#182433] placeholder-[#667789] w-[176px] focus:outline-none focus:border-[#4d8dba]"
                  />

                  {showTagDropdown && (availableTags.length > 0 || (normalizedTagQuery && !exactTagMatchExists)) && (
                    <div className="absolute left-0 top-full mt-1 w-[190px] bg-white border border-[#e1e8ef] rounded-[8px] shadow-md py-1 z-20 max-h-44 overflow-y-auto">
                      {availableTags.map((t) => (
                        <button
                          key={t.tag_id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSelectedTagIds((prev) => [...prev, Number(t.tag_id)]);
                            setTagQuery('');
                            setShowTagDropdown(false);
                          }}
                          className="w-full text-left px-3 py-1.5 text-[11px] text-[#182433] hover:bg-[#eaf3f9] hover:text-[#2e6f9f] transition cursor-pointer"
                        >
                          {t.tag_name}
                        </button>
                      ))}
                      {normalizedTagQuery && !exactTagMatchExists && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleAddTagByName(tagQuery);
                          }}
                          className="w-full text-left px-3 py-1.5 text-[11px] font-semibold text-[#2e6f9f] hover:bg-[#eaf3f9] transition cursor-pointer"
                        >
                          + Add &ldquo;{normalizedTagQuery}&rdquo;
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-[#667789] mt-2">
                Add at least one tag before publishing.
              </p>
            </div>

            <div>
              <span className={labelClass}>Attachments (optional)</span>
              <div className="flex flex-wrap items-center gap-2">
                {attachments.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 bg-[#f5f8fb] border border-[#e1e8ef] text-[11px] text-[#182433] px-3 py-1.5 rounded-[8px]"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#667789]" />
                    <span>{name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() => setAttachments((prev) => prev.filter((n) => n !== name))}
                      className="text-[#667789] hover:text-[#c04b4b] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                <label className="inline-flex items-center justify-center bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] min-w-[144px] text-center transition cursor-pointer">
                  <span>+ Add attachment</span>
                  <input type="file" multiple className="hidden" onChange={handleAttach} />
                </label>
              </div>
            </div>

            {notice && (
              <div className="text-[12px] text-[#16856b] bg-[#e6f5ee] border border-[#b9e3d2] rounded-[8px] px-3.5 py-2.5">
                {notice}
              </div>
            )}
            <ErrorAlert error={error} onClose={() => setError('')} />

            <div className="flex justify-end items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold px-5 py-2.5 rounded-[8px] min-w-[96px] inline-flex items-center justify-center text-center transition cursor-pointer"
              >
                Save draft
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={submitting}
                className="bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold px-6 py-2.5 rounded-[8px] min-w-[128px] inline-flex items-center justify-center text-center transition cursor-pointer"
              >
                {submitting ? 'Publishing...' : 'Publish post'}
              </button>
            </div>
          </div>

          <div className="flex justify-end mt-3">
            <Link
              to={`/forums/propose?comm_id=${commId}`}
              className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-5 py-2.5 rounded-[8px] min-w-[128px] inline-flex items-center justify-center text-center transition"
            >
              Propose a forum
            </Link>
          </div>
        </div>

        <aside className="w-full xl:w-[250px] shrink-0 xl:sticky xl:top-[96px] xl:mt-[76px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-bold text-[#182433]">A helpful post</h3>
            <ul className="mt-3.5 space-y-2.5">
              {[
                'Use a clear title',
                'Include useful context',
                'Choose relevant tags',
                'Be respectful',
              ].map((tip) => (
                <li
                  key={tip}
                  className="flex items-center gap-2 text-[12px] text-[#667789] leading-relaxed"
                >
                  <Check className="w-3.5 h-3.5 text-[#667789] shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}
