import React from 'react';

export default function PostFormModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6 max-w-lg w-full space-y-3">
        <h2 className="text-[16px] font-bold text-[#182433]">PostFormModal (Owner: Đặng Mai)</h2>
        <p className="text-[12px] text-[#667789]">Màn hình 3.1 — Thêm / Sửa bài viết (sp_InsertPost, sp_UpdatePost).</p>
        <button
          type="button"
          onClick={onClose}
          className="bg-[#4d8dba] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px]"
        >
          Đóng
        </button>
      </div>
    </div>
  );
}
