import React from 'react';
import AppLayout from '../components/AppLayout';

export default function CreatePostPage() {
  return (
    <AppLayout>
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">CreatePostPage (Owner: Đặng Mai)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /posts/new — Figma Screen 4 (Create a post, Tags &ge; 1, RBNN 5, gọi POST /api/posts).
        </p>
      </div>
    </AppLayout>
  );
}
