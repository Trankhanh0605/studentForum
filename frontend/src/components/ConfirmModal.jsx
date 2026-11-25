import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import ErrorAlert from './ErrorAlert';
import { extractApiError } from '../services/api';

// Màn hình 3.1 — Xác nhận xóa. onConfirm là hàm async (vd: gọi postService.deletePost -> sp_DeletePost).
// Nếu MySQL ném SQLSTATE 45000 (HTTP 422: RBNN 11 / Bảo toàn tri thức), modal giữ nguyên và hiện lỗi.
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Xóa bài viết?',
  message = 'Bạn có chắc chắn muốn xóa bài viết này? Hành động này sẽ tự động dọn dẹp toàn bộ bình luận con, phiếu vote và thảo luận liên quan trong CSDL.',
  confirmLabel = 'Xóa bài viết',
  preview,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    setError('');
    onClose?.();
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setError('');
    try {
      await onConfirm?.();
      setError('');
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa bài viết.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#182433]/40 flex items-center justify-center p-4"
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white border border-[#e1e8ef] rounded-[12px] p-6 max-w-md w-full shadow-[0_8px_24px_rgba(24,36,51,0.12)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-[#fde8e8] flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4 text-[#c04b4b]" />
            </div>
            <h2 className="text-[16px] font-bold text-[#182433]">{title}</h2>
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

        <p className="text-[12px] text-[#667789] leading-relaxed mt-3">{message}</p>

        {preview && (
          <div className="mt-3 bg-[#f5f8fb] border border-[#e1e8ef] rounded-[8px] p-3 text-[12px] text-[#182433] line-clamp-3">
            {preview}
          </div>
        )}

        <ErrorAlert error={error} onClose={() => setError('')} />

        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#f5f8fb] disabled:opacity-60 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="bg-[#c04b4b] hover:bg-[#a83f3f] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Đang xóa...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
