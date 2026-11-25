import React from 'react';
import { Link } from 'react-router-dom';

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-[#f5f8fb] flex items-center justify-center p-6">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-8 max-w-md w-full text-center space-y-3">
        <h1 className="text-[20px] font-bold text-[#182433]">RegisterPage (Owner: Phạm Gia Huy)</h1>
        <p className="text-[12px] text-[#667789]">Route /register — Figma Screen 1 (RBNN 1 &amp; RBNN 4).</p>
        <Link to="/login" className="inline-block text-[12px] font-semibold text-[#2e6f9f] hover:underline">
          Đã có tài khoản? Đăng nhập
        </Link>
      </div>
    </div>
  );
}
