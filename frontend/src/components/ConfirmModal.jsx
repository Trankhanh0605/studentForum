import React from 'react';

export default function ConfirmModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6 max-w-md w-full space-y-4">
        <h2 className="text-[16px] font-bold text-[#182433]">ConfirmModal (Owner: Đặng Mai)</h2>
        <p className="text-[12px] text-[#667789]">Màn hình 3.1 — Xác nhận xóa bài viết (sp_DeletePost).</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="bg-[#c04b4b] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px]"
          >
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}
