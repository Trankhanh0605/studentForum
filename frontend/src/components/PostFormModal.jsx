import { useEffect, useState } from 'react';
import { Check, PencilLine, PlusCircle, X } from 'lucide-react';
import ErrorAlert from './ErrorAlert';
import { communityService, extractApiError, postService, tagService } from '../services/api';

const MIN_CONTENT = 10;

// Màn hình 3.1 — Thêm (sp_InsertPost) / Sửa (sp_UpdatePost) bài viết.
// mode="create": chọn cộng đồng, diễn đàn, nội dung, tag. mode="edit": chỉ sửa nội dung (sp_UpdatePost chỉ nhận content).
// Parent nên render kèm key khác nhau mỗi lần mở để form được khởi tạo lại.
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
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Dữ liệu cho dropdown / tag: GET /communities, GET /tags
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

  // GET /communities/:id/forums mỗi khi đổi cộng đồng
  useEffect(() => {
    if (!isOpen || isEdit || !commId) return undefined;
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
  }, [isOpen, isEdit, commId]);

  if (!isOpen) return null;

  // Validate phía client — khớp CHAR_LENGTH(TRIM(content)) >= 10 trong sp_InsertPost/sp_UpdatePost (RBNN 5)
  const trimmedLength = content.trim().length;
  const contentOk = trimmedLength >= MIN_CONTENT;
  const tagsOk = isEdit || selectedTagIds.length >= 1;
  const forumOk = isEdit || Boolean(forumName);
  const unchanged = isEdit && content.trim() === (post?.content || '').trim();
  const canSubmit = contentOk && tagsOk && forumOk && !unchanged && !submitting;

  const toggleTag = (tagId) => {
    setSelectedTagIds((prev) => (prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]));
  };

  const handleClose = () => {
    if (!submitting) onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!canSubmit) return;
    if (!currentUser?.user_id) {
      setError('Bạn cần đăng nhập trước khi đăng hoặc sửa bài viết.');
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
        res = await postService.createPost({
          user_id: currentUser.user_id,
          comm_id: commId,
          forum_name: forumName,
          content,
          tag_ids: selectedTagIds,
        });
      }
      onSaved?.(res?.data);
      onClose?.();
    } catch (err) {
      // HTTP 422 từ SQLSTATE 45000: RBNN 6, 7, 10, 11...
      setError(extractApiError(err, isEdit ? 'Không thể cập nhật bài viết.' : 'Không thể đăng bài viết.'));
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
              {isEdit ? <PencilLine className="w-4 h-4 text-[#2e6f9f]" /> : <PlusCircle className="w-4 h-4 text-[#2e6f9f]" />}
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#182433]">
                {isEdit ? `Chỉnh sửa bài viết #${post?.post_id}` : 'Đăng bài viết mới'}
              </h2>
              <p className="text-[11px] text-[#667789]">
                {isEdit ? 'Gọi thủ tục sp_UpdatePost' : 'Gọi thủ tục sp_InsertPost'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-[#667789] hover:text-[#182433] cursor-pointer"
            aria-label="Đóng"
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
              <span className="block mt-1 text-[11px]">
                Mỗi lần lưu sẽ ghi nội dung cũ vào PostEdit — tối đa 5 lần sửa (RBNN 10).
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-comm" className={labelClass}>
                  Cộng đồng đích <span className="text-[#c04b4b]">*</span>
                </label>
                <select
                  id="pf-comm"
                  className={inputClass}
                  value={commId}
                  onChange={(e) => setCommId(Number(e.target.value))}
                >
                  {communities.length === 0 && <option value={commId}>Đang tải...</option>}
                  {communities.map((c) => (
                    <option key={c.comm_id} value={c.comm_id}>
                      {c.com_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pf-forum" className={labelClass}>
                  Diễn đàn <span className="text-[#c04b4b]">*</span>
                </label>
                <select
                  id="pf-forum"
                  className={inputClass}
                  value={forumName}
                  onChange={(e) => setForumName(e.target.value)}
                >
                  {forums.length === 0 && <option value="">Không có diễn đàn</option>}
                  {forums.map((f) => (
                    <option key={f.forum_name} value={f.forum_name}>
                      {f.forum_name}
                    </option>
                  ))}
                </select>
                {touched && !forumOk && (
                  <p className="text-[11px] text-[#c04b4b] mt-1">Vui lòng chọn diễn đàn.</p>
                )}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="pf-content" className={labelClass}>
              Nội dung bài viết <span className="text-[#c04b4b]">*</span>
            </label>
            <textarea
              id="pf-content"
              rows={6}
              className={`${inputClass} resize-y leading-relaxed`}
              placeholder="Nhập câu hỏi, thắc mắc hoặc nội dung thảo luận..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onBlur={() => setTouched(true)}
            />
            <div className="flex items-center justify-between mt-1.5 text-[11px]">
              <span className={contentOk ? 'text-[#16856b]' : 'text-[#c04b4b]'}>
                {contentOk
                  ? 'RBNN 5 đạt yêu cầu ✓'
                  : `Nội dung phải có ít nhất ${MIN_CONTENT} ký tự (không tính khoảng trắng đầu/cuối) — RBNN 5`}
              </span>
              <span className="text-[#667789]">
                {trimmedLength} / {MIN_CONTENT}
              </span>
            </div>
            {unchanged && touched && (
              <p className="text-[11px] text-[#b7791f] mt-1">Nội dung mới phải khác nội dung hiện tại.</p>
            )}
          </div>

          {!isEdit && (
            <div>
              <span className={labelClass}>
                Tags <span className="text-[#667789] font-normal">· bắt buộc chọn ít nhất 1</span>{' '}
                <span className="text-[#c04b4b]">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const active = selectedTagIds.includes(t.tag_id);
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
                {tags.length === 0 && <span className="text-[11px] text-[#667789]">Đang tải tags...</span>}
              </div>
              {touched && !tagsOk && (
                <p className="text-[11px] text-[#c04b4b] mt-1.5">
                  Bài viết bắt buộc phải gắn ít nhất 1 tag.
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
            className="bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#f5f8fb] cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Đăng bài viết'}
          </button>
        </div>
      </form>
    </div>
  );
}
