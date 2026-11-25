import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, FileText, HelpCircle, MessagesSquare, Paperclip, Plus, X } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import { communityService, extractApiError, getCurrentSession, postService, tagService } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const MIN_CONTENT = 10;
const MAX_TITLE = 150;

export default function CreatePostPage() {
  const navigate = useNavigate();
  const [draft] = useState(() => uiStore.getPostDraft());

  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [communities, setCommunities] = useState([]);
  const [forums, setForums] = useState([]);
  const [tags, setTags] = useState([]);

  const [postType, setPostType] = useState(draft?.postType || 'Question');
  const [commId, setCommId] = useState(Number(draft?.comm_id) || 1);
  const [forumName, setForumName] = useState(draft?.forum_name || '');
  const [title, setTitle] = useState(draft?.title || '');
  const [content, setContent] = useState(draft?.content || '');
  const [selectedTagIds, setSelectedTagIds] = useState(draft?.tag_ids || []);
  const [attachments, setAttachments] = useState(draft?.attachments || []);

  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(draft ? 'Đã khôi phục bản nháp đã lưu.' : '');

  useEffect(() => {
    const sync = () => setCurrentUser(getCurrentSession());
    window.addEventListener('sf_session_changed', sync);
    return () => window.removeEventListener('sf_session_changed', sync);
  }, []);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    let alive = true;
    communityService
      .getForums(commId)
      .then((rows) => {
        if (!alive) return;
        setForums(rows);
        setForumName((prev) => (rows.some((f) => f.forum_name === prev) ? prev : rows[0]?.forum_name || ''));
      })
      .catch((err) => alive && setError(extractApiError(err)));
    return () => {
      alive = false;
    };
  }, [commId]);

  const communityName = communities.find((c) => Number(c.comm_id) === commId)?.com_name || 'Community';
  const titleOk = title.trim().length > 0 && title.trim().length <= MAX_TITLE;
  const contentLength = content.trim().length;
  const contentOk = contentLength >= MIN_CONTENT; // RBNN 5
  const tagsOk = selectedTagIds.length >= 1;
  const forumOk = Boolean(forumName);
  const canPublish = titleOk && contentOk && tagsOk && forumOk && !submitting;

  const selectedTags = tags.filter((t) => selectedTagIds.includes(t.tag_id));
  const availableTags = tags.filter((t) => !selectedTagIds.includes(t.tag_id));

  const handleSaveDraft = () => {
    uiStore.savePostDraft({
      postType,
      comm_id: commId,
      forum_name: forumName,
      title,
      content,
      tag_ids: selectedTagIds,
      attachments,
    });
    setNotice('Đã lưu bản nháp trên trình duyệt này.');
  };

  const handleAttach = (e) => {
    const names = Array.from(e.target.files || []).map((f) => f.name);
    setAttachments((prev) => [...prev, ...names.filter((n) => !prev.includes(n))]);
    e.target.value = '';
  };

  // Publish -> sp_InsertPost. Bảng Post chỉ có cột content nên ghép "Title\n\nContent".
  const handlePublish = async () => {
    setTouched(true);
    if (!canPublish) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await postService.createPost({
        user_id: currentUser.user_id,
        comm_id: commId,
        forum_name: forumName,
        content: `${title.trim()}\n\n${content.trim()}`,
        tag_ids: selectedTagIds,
      });
      uiStore.clearPostDraft();
      const newId = res?.data?.post_id;
      navigate(newId ? `/posts/${newId}` : `/posts?comm_id=${commId}`, { state: { comm_id: commId } });
    } catch (err) {
      setError(extractApiError(err, 'Không thể đăng bài viết.'));
    } finally {
      setSubmitting(false);
    }
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] text-[#182433] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9]';
  const labelClass = 'block text-[12px] font-semibold text-[#182433] mb-1.5';

  return (
    <AppLayout activeNav="communities">
      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0 space-y-4">
          <div>
            <div className="text-[11px] text-[#667789]">
              <Link to={`/posts?comm_id=${commId}`} className="hover:text-[#2e6f9f]">{communityName}</Link>
              {' / '}
              {forumName || 'Forum'}
              {' / '}
              <span className="text-[#182433] font-medium">New post</span>
            </div>
            <h1 className="text-[28px] font-bold text-[#182433] mt-1">Create a post</h1>
          </div>

          <div className={`${card} p-6 space-y-5`}>
            <div>
              <span className={labelClass}>Post type</span>
              <div className="inline-flex bg-[#f5f8fb] border border-[#e1e8ef] rounded-[8px] p-1">
                {[
                  { key: 'Question', icon: HelpCircle },
                  { key: 'Discussion', icon: MessagesSquare },
                ].map(({ key, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPostType(key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[6px] text-[12px] font-semibold transition cursor-pointer ${
                      postType === key ? 'bg-white text-[#2e6f9f] shadow-sm' : 'text-[#667789]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cp-comm" className={labelClass}>Community</label>
                <select id="cp-comm" className={inputClass} value={commId} onChange={(e) => setCommId(Number(e.target.value))}>
                  {communities.length === 0 && <option value={commId}>Đang tải...</option>}
                  {communities.map((c) => (
                    <option key={c.comm_id} value={c.comm_id}>{c.com_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cp-forum" className={labelClass}>Forum</label>
                <select id="cp-forum" className={inputClass} value={forumName} onChange={(e) => setForumName(e.target.value)}>
                  {forums.length === 0 && <option value="">Không có diễn đàn</option>}
                  {forums.map((f) => (
                    <option key={f.forum_name} value={f.forum_name}>{f.forum_name}</option>
                  ))}
                </select>
                {touched && !forumOk && <p className="text-[11px] text-[#c04b4b] mt-1">Vui lòng chọn diễn đàn.</p>}
              </div>
            </div>

            <div>
              <label htmlFor="cp-title" className={labelClass}>Title</label>
              <input
                id="cp-title"
                className={inputClass}
                value={title}
                maxLength={MAX_TITLE}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={postType === 'Question' ? 'What do you want to ask?' : 'What do you want to discuss?'}
              />
              <div className="flex justify-between mt-1 text-[11px]">
                <span className="text-[#c04b4b]">{touched && !titleOk ? 'Tiêu đề không được để trống.' : ''}</span>
                <span className="text-[#667789]">{title.trim().length} / {MAX_TITLE}</span>
              </div>
            </div>

            <div>
              <label htmlFor="cp-content" className={labelClass}>Content</label>
              <textarea
                id="cp-content"
                rows={8}
                className={`${inputClass} resize-y leading-relaxed`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe your question with enough context for others to help..."
              />
              <div className="flex justify-between mt-1 text-[11px]">
                <span className={contentOk ? 'text-[#16856b]' : touched ? 'text-[#c04b4b]' : 'text-[#667789]'}>
                  {contentOk ? 'RBNN 5 đạt yêu cầu ✓' : `Ít nhất ${MIN_CONTENT} ký tự (RBNN 5)`}
                </span>
                <span className="text-[#667789]">{contentLength} / {MIN_CONTENT}</span>
              </div>
            </div>

            <div>
              <span className={labelClass}>
                Tags <span className="text-[#667789] font-normal">· at least one required</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {selectedTags.map((t) => (
                  <span key={t.tag_id} className="inline-flex items-center gap-1 bg-[#eaf3f9] text-[#2e6f9f] text-[11px] font-semibold pl-2.5 pr-1.5 py-1 rounded-full">
                    {t.tag_name}
                    <button
                      type="button"
                      aria-label={`Bỏ tag ${t.tag_name}`}
                      onClick={() => setSelectedTagIds((prev) => prev.filter((id) => id !== t.tag_id))}
                      className="hover:text-[#c04b4b] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {availableTags.length > 0 && (
                  <select
                    aria-label="Thêm tag"
                    className="bg-white border border-dashed border-[#c9d8e5] rounded-full px-2.5 py-1 text-[11px] text-[#2e6f9f] focus:outline-none"
                    value=""
                    onChange={(e) => e.target.value && setSelectedTagIds((prev) => [...prev, Number(e.target.value)])}
                  >
                    <option value="">+ Add tag</option>
                    {availableTags.map((t) => (
                      <option key={t.tag_id} value={t.tag_id}>{t.tag_name}</option>
                    ))}
                  </select>
                )}
              </div>
              {touched && !tagsOk && <p className="text-[11px] text-[#c04b4b] mt-1.5">Bài viết bắt buộc phải gắn ít nhất 1 tag.</p>}
            </div>

            <div>
              <span className={labelClass}>
                Attachments <span className="text-[#667789] font-normal">(optional)</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {attachments.map((name) => (
                  <span key={name} className="inline-flex items-center gap-1.5 bg-[#f5f8fb] border border-[#e1e8ef] text-[11px] text-[#182433] px-2.5 py-1 rounded-[6px]">
                    <FileText className="w-3 h-3 text-[#667789]" /> {name}
                    <button
                      type="button"
                      aria-label={`Bỏ ${name}`}
                      onClick={() => setAttachments((prev) => prev.filter((n) => n !== name))}
                      className="text-[#667789] hover:text-[#c04b4b] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2e6f9f] border border-[#e1e8ef] px-2.5 py-1 rounded-[6px] hover:bg-[#eaf3f9] cursor-pointer">
                  <Paperclip className="w-3 h-3" /> Add attachment
                  <input type="file" multiple className="hidden" onChange={handleAttach} />
                </label>
              </div>
              <p className="text-[10px] text-[#667789] mt-1">Tệp đính kèm chỉ minh họa UI, chưa được lưu vào CSDL.</p>
            </div>

            {notice && <div className="text-[12px] text-[#16856b] bg-[#e6f5ee] rounded-[8px] px-3 py-2">{notice}</div>}
            <ErrorAlert error={error} onClose={() => setError('')} />

            <div className="flex items-center justify-between gap-2 pt-4 border-t border-[#e1e8ef] flex-wrap">
              <Link to="/forums/propose" className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2e6f9f] hover:underline">
                <Plus className="w-3.5 h-3.5" /> Propose a forum
              </Link>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#f5f8fb] cursor-pointer"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={submitting}
                  className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Publishing...' : 'Publish post'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <aside className="hidden xl:block w-[280px] shrink-0 sticky top-[96px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-semibold text-[#182433]">A helpful post</h3>
            <ul className="mt-3 space-y-2.5">
              {[
                'Use a clear, specific title.',
                'Explain what you have already tried.',
                'Add at least one relevant tag.',
                'Be respectful and stay on topic.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-[12px] text-[#667789] leading-relaxed">
                  <Check className="w-3.5 h-3.5 text-[#16856b] mt-0.5 shrink-0" /> {tip}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}
