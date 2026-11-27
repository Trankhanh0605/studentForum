import { useEffect, useState } from 'react';
import { Check, PencilLine, PlusCircle, X } from 'lucide-react';
import ErrorAlert from './ErrorAlert';
import { communityService, extractApiError, postService, tagService } from '../services/api';

const MIN_CONTENT = 10;

export default function PostFormModal({
  isOpen,
  onClose,
  onSaved,
  mode = 'create',
  post = null,
  currentUser,
  defaultCommId = 1,
  defaultForumName = '',
}) {
  const isEdit = mode === 'edit';

  const [communities, setCommunities] = useState([]);
  const [forums, setForums] = useState([]);
  const [tags, setTags] = useState([]);
  const [commId, setCommId] = useState(Number(defaultCommId) || 1);
  const [forumName, setForumName] = useState(defaultForumName || '');
  const [content, setContent] = useState(isEdit ? post?.content || '' : '');
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [pendingTagNames, setPendingTagNames] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || isEdit) return undefined;
    let alive = true;
    communityService
      .getAll()
      .then((rows) => alive && setCommunities(rows))
      .catch((err) => alive && setError(extractApiError(err)));
    tagService
      .getAll()
      .then((rows) => alive && setTags(rows))
      .catch((err) => alive && setError(extractApiError(err)));
    return () => {
      alive = false;
    };
  }, [isOpen, isEdit]);

  useEffect(() => {
    if (!isOpen || isEdit || !commId) return undefined;
    let alive = true;
    communityService
      .getForums(commId)
      .then((rows) => {
        if (!alive) return;
        setForums(rows);
        setForumName((prev) =>
          rows.some((f) => f.forum_name === prev) ? prev : rows[0]?.forum_name || ''
        );
      })
      .catch((err) => alive && setError(extractApiError(err)));
    return () => {
      alive = false;
    };
  }, [isOpen, isEdit, commId]);

  if (!isOpen) return null;

  const trimmedLength = content.trim().length;
  const contentOk = trimmedLength >= MIN_CONTENT;
  const tagsOk = isEdit || selectedTagIds.length + pendingTagNames.length >= 1;
  const forumOk = isEdit || Boolean(forumName);
  const unchanged = isEdit && content.trim() === (post?.content || '').trim();
  const canSubmit = contentOk && tagsOk && forumOk && !unchanged && !submitting;

  const toggleTag = (tagId) => {
    const idNum = Number(tagId);
    setSelectedTagIds((prev) =>
      prev.includes(idNum) ? prev.filter((id) => id !== idNum) : [...prev, idNum]
    );
  };

  const handleAddPendingTag = () => {
    const clean = tagInput.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    if (clean.length < 2 || clean.length > 50) {
      setError('Tên tag phải có độ dài từ 2 đến 50 ký tự!');
      return;
    }
    setError('');
    const existing = tags.find((t) => t.tag_name.toLowerCase() === clean.toLowerCase());
    if (existing) {
      const existingId = Number(existing.tag_id);
      setSelectedTagIds((prev) => (prev.includes(existingId) ? prev : [...prev, existingId]));
      setPendingTagNames((prev) => prev.filter((n) => n.toLowerCase() !== clean.toLowerCase()));
    } else if (!pendingTagNames.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      setPendingTagNames((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleClose = () => {
    if (!submitting) onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!canSubmit) return;
    if (!currentUser?.user_id) {
      setError('Please sign in before creating or editing a post.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let res;
      if (isEdit) {
        res = await postService.updatePost(post.post_id, {
          user_id: currentUser.user_id,
          new_content: content,
        });
      } else {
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

        res = await postService.createPost({
          user_id: currentUser.user_id,
          comm_id: commId,
          forum_name: forumName,
          content,
          tag_ids: resolvedIds,
        });
      }
      onSaved?.(res?.data);
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, isEdit ? 'Unable to update post.' : 'Unable to create post.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] text-[#182433] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9]';
  const labelClass = 'block text-[12px] font-semibold text-[#182433] mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#182433]/40 flex items-center justify-center p-4"
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="bg-white border border-[#e1e8ef] rounded-[12px] w-full max-w-[620px] max-h-[90vh] overflow-y-auto shadow-[0_8px_24px_rgba(24,36,51,0.12)]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e1e8ef]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-[#eaf3f9] flex items-center justify-center">
              {isEdit ? (
                <PencilLine className="w-4 h-4 text-[#2e6f9f]" />
              ) : (
                <PlusCircle className="w-4 h-4 text-[#2e6f9f]" />
              )}
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#182433]">
                {isEdit ? `Edit post #${post?.post_id}` : 'Create a new post'}
              </h2>
              <p className="text-[11px] text-[#667789]">
                {isEdit
                  ? 'Update your discussion content'
                  : 'Share a question or discussion with your community'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-[#667789] hover:text-[#182433] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {isEdit ? (
            <div className="bg-[#f5f8fb] border border-[#e1e8ef] rounded-[8px] px-3 py-2.5 text-[12px] text-[#667789]">
              <span className="font-semibold text-[#182433]">{post?.community_name}</span>
              {' / '}
              <span className="font-semibold text-[#182433]">{post?.forum_name}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-comm" className={labelClass}>
                  Community
                </label>
                <select
                  id="pf-comm"
                  className={inputClass}
                  value={commId}
                  onChange={(e) => setCommId(Number(e.target.value))}
                >
                  {communities.length === 0 && <option value={commId}>Loading...</option>}
                  {communities.map((c) => (
                    <option key={c.comm_id} value={c.comm_id}>
                      {c.com_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pf-forum" className={labelClass}>
                  Forum
                </label>
                <select
                  id="pf-forum"
                  className={inputClass}
                  value={forumName}
                  onChange={(e) => setForumName(e.target.value)}
                >
                  {forums.length === 0 && <option value="">No forums available</option>}
                  {forums.map((f) => (
                    <option key={f.forum_name} value={f.forum_name}>
                      {f.forum_name}
                    </option>
                  ))}
                </select>
                {touched && !forumOk && (
                  <p className="text-[11px] text-[#c04b4b] mt-1">Please select a forum.</p>
                )}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="pf-content" className={labelClass}>
              Content
            </label>
            <textarea
              id="pf-content"
              rows={6}
              className={`${inputClass} resize-y leading-relaxed`}
              placeholder="Describe the problem, add context, and explain what you have tried..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={() => setTouched(true)}
            />
            {touched && !contentOk && (
              <p className="text-[11px] text-[#c04b4b] mt-1.5">
                Content must be at least {MIN_CONTENT} characters.
              </p>
            )}
            {unchanged && touched && (
              <p className="text-[11px] text-[#b7791f] mt-1">
                Updated content must differ from the current content.
              </p>
            )}
          </div>

          {!isEdit && (
            <div>
              <span className={labelClass}>
                Tags <span className="text-[#667789] font-normal">· at least one required</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const active = selectedTagIds.includes(Number(t.tag_id));
                  return (
                    <button
                      key={t.tag_id}
                      type="button"
                      title={t.description}
                      onClick={() => toggleTag(t.tag_id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                        active
                          ? 'bg-[#eaf3f9] border-[#4d8dba] text-[#2e6f9f]'
                          : 'bg-white border-[#e1e8ef] text-[#667789] hover:border-[#4d8dba]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {t.tag_name}
                    </button>
                  );
                })}
                {pendingTagNames.map((name) => (
                  <span
                    key={`pending-${name.toLowerCase()}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border border-dashed border-[#4d8dba] bg-[#eaf3f9] text-[#2e6f9f]"
                  >
                    <span>{name}</span>
                    <span className="text-[9px] uppercase tracking-wide px-1 rounded-full bg-white text-[#2e6f9f]">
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
              </div>
              <div className="flex items-center gap-2 mt-2.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPendingTag();
                    }
                  }}
                  placeholder="Add a new tag..."
                  className="bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-1.5 text-[11px] text-[#182433] placeholder-[#667789] w-[200px] focus:outline-none focus:border-[#4d8dba]"
                />
                <button
                  type="button"
                  onClick={handleAddPendingTag}
                  className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#2e6f9f] text-[11px] font-semibold px-3 py-1.5 rounded-[8px] transition cursor-pointer"
                >
                  + Add
                </button>
              </div>
              {touched && !tagsOk && (
                <p className="text-[11px] text-[#c04b4b] mt-1.5">
                  Add at least one tag before publishing.
                </p>
              )}
            </div>
          )}

          <ErrorAlert error={error} onClose={() => setError('')} />
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-[#e1e8ef] bg-[#f5f8fb] rounded-b-[12px]">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="bg-white border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#f5f8fb] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Publish post'}
          </button>
        </div>
      </form>
    </div>
  );
}
