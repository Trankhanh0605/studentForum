import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PostManagementPage from './pages/PostManagementPage';
import CreatePostPage from './pages/CreatePostPage';
import PostDetailPage from './pages/PostDetailPage';
import AnalyticsDashboardPage from './pages/AnalyticsDashboardPage';
import ProposeForumPage from './pages/ProposeForumPage';
import CommunityAdminPage from './pages/CommunityAdminPage';
import ForumModerationPage from './pages/ForumModerationPage';
import NotificationsPage from './pages/NotificationsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/posts" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/posts" element={<PostManagementPage />} />
      <Route path="/posts/new" element={<CreatePostPage />} />
      <Route path="/posts/:postId" element={<PostDetailPage />} />

      <Route path="/analytics" element={<AnalyticsDashboardPage />} />
      <Route path="/forums/propose" element={<ProposeForumPage />} />
      <Route path="/admin/community" element={<CommunityAdminPage />} />
      <Route path="/admin/forum" element={<ForumModerationPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />

      <Route path="*" element={<Navigate to="/posts" replace />} />
    </Routes>
  );
}
