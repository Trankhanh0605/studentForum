import React from 'react';
import AppLayout from '../components/AppLayout';

export default function AnalyticsDashboardPage() {
  return (
    <AppLayout activeNav="activity">
      <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-6">
        <h1 className="text-[22px] font-bold text-[#182433]">AnalyticsDashboardPage (Owner: Phạm Gia Huy)</h1>
        <p className="text-[12px] text-[#667789] mt-1">
          Route /analytics — Màn hình 3.3 (sp_GetActiveAuthorsStats, fn_CalculateUserReputation, fn_CheckStudentModerationEligibility).
        </p>
      </div>
    </AppLayout>
  );
}
