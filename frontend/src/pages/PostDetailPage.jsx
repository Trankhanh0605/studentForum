import React from 'react';
import { useParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';

export default function PostDetailPage() {
  const { postId } = useParams();

  return (
    <AppLayout>
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">PostDetailPage #{postId} (Owner: Đặng Mai)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /posts/:postId — Figma Screen 3 (Discussion, Upvote/Downvote, Nested comments, Right rail).
        </p>
      </div>
    </AppLayout>
  );
}
