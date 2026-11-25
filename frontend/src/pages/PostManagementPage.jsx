import React from 'react';
import AppLayout from '../components/AppLayout';

export default function PostManagementPage() {
  return (
    <AppLayout>
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">PostManagementPage (Owner: Đặng Mai)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /posts — Màn hình 3.2 (sp_GetPostsByForum, Filter/Search/Sort, Join/Leave Community) + Figma Screen 2.
        </p>
      </div>
    </AppLayout>
  );
}
