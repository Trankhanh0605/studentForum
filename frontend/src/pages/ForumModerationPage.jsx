import React from 'react';
import AppLayout from '../components/AppLayout';

export default function ForumModerationPage() {
  return (
    <AppLayout sidebarMode="forum-admin">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">ForumModerationPage (Owner: Đặng Mai)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /admin/forum — Figma Screen 7 (Posts &amp; comments moderation, Hide/Delete/Ban 10 days).
        </p>
      </div>
    </AppLayout>
  );
}
