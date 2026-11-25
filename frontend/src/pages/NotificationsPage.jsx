import React from 'react';
import AppLayout from '../components/AppLayout';

export default function NotificationsPage() {
  return (
    <AppLayout>
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">NotificationsPage (Owner: Phạm Gia Huy)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /notifications — Figma Screen 8 (Danh sách thông báo &amp; Mark all as read).
        </p>
      </div>
    </AppLayout>
  );
}
