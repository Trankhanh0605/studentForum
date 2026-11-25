import React from 'react';
import AppLayout from '../components/AppLayout';

export default function CommunityAdminPage() {
  return (
    <AppLayout sidebarMode="community-admin">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">CommunityAdminPage (Owner: Phạm Gia Huy)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /admin/community — Figma Screen 6 (Forum creation requests: Approve / Reject).
        </p>
      </div>
    </AppLayout>
  );
}
