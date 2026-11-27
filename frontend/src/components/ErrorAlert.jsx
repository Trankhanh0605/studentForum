import React from 'react';
import { AlertCircle, X } from 'lucide-react';

// Matches backend/src/routes/auth.js, posts.js, 03_procedures_crud.sql, and 04_triggers.sql
function classifyErrorBadge(error) {
  const msg = error.toLowerCase();
  if (msg.includes('rbnn 1') || msg.includes('tên miền') || msg.includes('email domain')) return 'RBNN 1 Vi Phạm';
  if (msg.includes('rbnn 4') || msg.includes('18 tuổi') || msg.includes('below 18')) return 'RBNN 4 Vi Phạm';
  if (msg.includes('rbnn 5') || msg.includes('10 ký tự')) return 'RBNN 5 Vi Phạm';
  if (msg.includes('rbnn 6') || msg.includes('ngày tạo diễn đàn') || msg.includes('forum creation date')) return 'RBNN 6 Vi Phạm';
  if (msg.includes('rbnn 7') || msg.includes('chưa tham gia cộng đồng') || msg.includes('thành viên của cộng đồng')) return 'RBNN 7 Vi Phạm';
  if (msg.includes('rbnn 10') || msg.includes('tối đa 5 lần')) return 'RBNN 10 Vi Phạm';
  if (msg.includes('rbnn 11') || msg.includes('chính mình') || msg.includes('không có quyền xóa')) return 'RBNN 11 Vi Phạm';
  if (msg.includes('bảo toàn tri thức') || msg.includes('bình luận hữu ích')) return 'Bảo Toàn Tri Thức';
  if (msg.includes('tag')) return 'Quy Tắc Tag';
  if (msg.includes('already exists') || msg.includes('trùng lặp')) return 'Trùng Dữ Liệu';
  if (msg.includes('khác với nội dung hiện tại')) return 'Chưa Thay Đổi Nội Dung';
  if (msg.includes('kết nối csdl') || msg.includes('mysql')) return 'Lỗi Kết Nối DB';
  return 'Lỗi Nghiệp Vụ';
}

export default function ErrorAlert({ error, onClose }) {
  if (!error) return null;

  const badgeText = classifyErrorBadge(String(error));

  return (
    <div
      role="alert"
      className="bg-[#fde8e8] border border-[#f8b4b4] text-[#c04b4b] rounded-[8px] p-3.5 my-3 flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#c04b4b]" />
        <div className="text-left">
          <span className="inline-block bg-[#c04b4b] text-white text-[10px] font-bold px-2 py-0.5 rounded-[4px] uppercase tracking-wide mr-2">
            {badgeText}
          </span>
          <p className="text-[12px] font-medium leading-relaxed inline">{error}</p>
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-[#c04b4b] hover:text-[#9b1c1c] p-1 transition shrink-0 cursor-pointer"
          aria-label="Đóng thông báo lỗi"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
