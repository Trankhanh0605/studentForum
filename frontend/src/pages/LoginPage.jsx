import React from 'react';
import { Link } from 'react-router-dom';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#f5f8fb] flex items-center justify-center p-6">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-8 max-w-md w-full text-center space-y-3">
        <h1 className="text-[20px] font-bold text-[#182433]">LoginPage (Owner: Phạm Gia Huy)</h1>
        <p className="text-[12px] text-[#667789]">Route /login — Chưa triển khai.</p>
        <Link to="/posts" className="inline-block text-[12px] font-semibold text-[#2e6f9f] hover:underline">
          Vào trang chính &rarr;
        </Link>
      </div>
    </div>
  );
}
