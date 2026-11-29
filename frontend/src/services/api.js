import axios from 'axios';
import { uiStore } from './mockUiStore';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// Matches 02_seed_data.sql University rows
export const UNIVERSITIES = [
  { uni_id: 1, uni_name: 'Trường Đại học Bách khoa - ĐHQG-HCM', short_name: 'HCMUT', email_domain: 'hcmut.edu.vn' },
  { uni_id: 2, uni_name: 'Trường Đại học Công nghệ TP.HCM', short_name: 'HUTECH', email_domain: 'hutech.edu.vn' },
  { uni_id: 3, uni_name: 'Trường Đại học Công nghệ Thông tin - ĐHQG-HCM', short_name: 'UIT', email_domain: 'uit.edu.vn' },
  { uni_id: 4, uni_name: 'Trường Đại học Kinh tế TP.HCM', short_name: 'UEH', email_domain: 'ueh.edu.vn' },
  { uni_id: 5, uni_name: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM', short_name: 'HCMUTE', email_domain: 'hcmute.edu.vn' },
];

// Matches backend/src/routes/auth.js matchesEmailDomain (RBNN 1)
export const matchesUniversityDomain = (email, domain) => {
  if (!email || !domain) return false;
  const e = email.trim().toLowerCase();
  const d = domain.trim().toLowerCase();
  return e.endsWith(`@${d}`) || e.endsWith(`.${d}`);
};

// Matches 02_seed_data.sql AppUser / Student / Manage / CommunityAdmin rows & passwords
export const DEMO_USERS = [
  {
    user_id: 2,
    username: 'khanh.tran',
    email: 'khanh.tran@hcmut.edu.vn',
    password: 'khanh@2026',
    fname: 'Khánh',
    lname: 'Trần',
    displayName: 'Tran Khanh',
    fullName: 'Trần Nguyễn Khánh',
    role: 'STUDENT',
    roles: ['STUDENT'],
    badge: 'Student + Admin',
    demoNote: 'Forum Admin Hỏi đáp học tập (Tác giả Bài 2, 13)',
    uni_id: 1,
  },
  {
    user_id: 1,
    username: 'mai.dang',
    email: 'mai.dang@hcmut.edu.vn',
    password: 'mai@2026',
    fname: 'Mai',
    lname: 'Đặng',
    displayName: 'Dang Mai',
    fullName: 'Đặng Thị Hoàng Mai',
    role: 'STUDENT',
    roles: ['STUDENT'],
    badge: 'Student + Admin',
    demoNote: 'Tác giả Bài 1 (Đã sửa 5 lần -> Test chặn lần 6 RBNN 10)',
    uni_id: 1,
  },
  {
    user_id: 3,
    username: 'nam.le',
    email: 'nam.le@hcmut.edu.vn',
    password: 'nam@2026',
    fname: 'Nam',
    lname: 'Lê',
    displayName: 'Le Nam',
    fullName: 'Lê Mai Nam',
    role: 'STUDENT',
    roles: ['STUDENT'],
    badge: 'Student + Admin',
    demoNote: 'Top 1 Active Author HCMUT (2 bài, 5 upvotes)',
    uni_id: 1,
  },
  {
    user_id: 4,
    username: 'anh.tran',
    email: 'anh.tran@hcmut.edu.vn',
    password: 'anh@2026',
    fname: 'Anh',
    lname: 'Trần',
    displayName: 'Tran Anh',
    fullName: 'Trần Hồng Anh',
    role: 'STUDENT',
    roles: ['STUDENT'],
    badge: 'Student',
    demoNote: 'Sinh viên thường (Test chặn sửa/xóa bài người khác RBNN 11)',
    uni_id: 1,
  },
  {
    user_id: 5,
    username: 'huy.pham',
    email: 'huy.pham@hutech.edu.vn',
    password: 'huy@2026',
    fname: 'Huy',
    lname: 'Phạm',
    displayName: 'Pham Huy',
    fullName: 'Phạm Gia Huy',
    role: 'STUDENT',
    roles: ['STUDENT'],
    badge: 'Student',
    demoNote: 'SV HUTECH tham gia HCMUT (Test Mod HCMUT = FALSE)',
    uni_id: 2,
  },
  {
    user_id: 9,
    username: 'duc.hoang',
    email: 'duc.hoang@ueh.edu.vn',
    password: 'duc@2026',
    fname: 'Đức',
    lname: 'Hoàng',
    displayName: 'Hoang Duc',
    fullName: 'Hoàng Minh Đức',
    role: 'COMMUNITY_ADMIN',
    roles: ['STUDENT', 'COMMUNITY_ADMIN'],
    badge: 'Student + Admin',
    demoNote: 'Chưa vào HCMUT (Test chặn đăng bài vào HCMUT RBNN 7)',
    uni_id: 4,
  },
  {
    user_id: 11,
    username: 'ctsv.hcmut',
    email: 'ctsv@hcmut.edu.vn',
    password: 'ctsv-hcmut',
    fname: 'Tâm',
    lname: 'Ngô',
    displayName: 'CTSV HCMUT',
    fullName: 'Ngô Văn Tâm',
    role: 'COMMUNITY_ADMIN',
    roles: ['COMMUNITY_ADMIN'],
    badge: 'Community Admin',
    demoNote: 'Quản trị cộng đồng HCMUT (Toàn quyền xóa bài)',
    uni_id: 1,
  },
];

// mysql2 pool.query('CALL sp_...') in queries.js & stats.js returns [rowsArray, ResultSetHeader]
const unwrapProcedureRows = (payload) => {
  if (Array.isArray(payload) && Array.isArray(payload[0])) {
    return payload[0];
  }
  return Array.isArray(payload) ? payload : [];
};

export const getCurrentSession = () => {
  const raw = localStorage.getItem('sf_session');
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      localStorage.removeItem('sf_session');
    }
  }
  return DEMO_USERS[0];
};

export const setCurrentSession = (userObj) => {
  localStorage.setItem('sf_session', JSON.stringify(userObj));
  window.dispatchEvent(new Event('sf_session_changed'));
};

export const clearSession = () => {
  localStorage.removeItem('sf_session');
  window.dispatchEvent(new Event('sf_session_changed'));
};

export const notifyNotificationsChanged = () => {
  window.dispatchEvent(new Event('sf_notifications_changed'));
};

export const extractApiError = (err, fallback = 'Đã xảy ra lỗi khi xử lý yêu cầu.') => {
  if (!err?.response) {
    return 'Lỗi kết nối CSDL: Không thể kết nối tới Backend API (port 3001) hoặc MySQL Server.';
  }
  return err.response.data?.error || err.response.data?.message || fallback;
};

export const authService = {
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
};

export const communityService = {
  getAll: async (uniId = null) => {
    const params = uniId ? { uni_id: uniId } : {};
    const res = await api.get('/communities', { params });
    const rows = res.data.data || [];
    return rows.map((c) => ({
      ...c,
      num_participants: Number(c.num_participants ?? 0) + uiStore.getMembershipDelta(c.comm_id),
    }));
  },
  getForums: async (commId) => {
    const res = await api.get(`/communities/${commId}/forums`);
    return res.data.data || [];
  },
  createForum: async (commId, { forum_name, description, proposer_user_id, proposer_username }) => {
    const res = await api.post(`/communities/${commId}/forums`, {
      forum_name,
      description,
      proposer_user_id,
      proposer_username,
    });
    return res.data;
  },
  // meta.js currently implements GET /tags, /communities, /communities/:id/forums.
  // For /members, /join, /leave we call the real endpoint first and fall back to uiStore only if 404.
  getMembers: async (commId) => {
    try {
      const res = await api.get(`/communities/${commId}/members`);
      const rows = res.data.data || [];
      uiStore.syncCommunityMembers(
        commId,
        rows.map((r) => Number(r.user_id ?? r.id)).filter(Boolean)
      );
      return rows;
    } catch (err) {
      if (err?.response?.status === 404) {
        return uiStore.getCommunityMemberIds(commId).map((uid) => ({ user_id: uid }));
      }
      throw err;
    }
  },
  isMember: (commId, userId) => uiStore.isCommunityMember(commId, userId),
  join: async (commId, userId) => {
    try {
      const res = await api.post(`/communities/${commId}/join`, { user_id: userId });
      uiStore.joinCommunityLocal(commId, userId, false);
      return res.data;
    } catch (err) {
      if (err?.response?.status === 404) {
        uiStore.joinCommunityLocal(commId, userId, true);
        return { success: true, data: { comm_id: Number(commId), user_id: Number(userId) } };
      }
      throw err;
    }
  },
  leave: async (commId, userId) => {
    try {
      const res = await api.delete(`/communities/${commId}/leave`, { data: { user_id: userId } });
      uiStore.leaveCommunityLocal(commId, userId, false);
      return res.data;
    } catch (err) {
      if (err?.response?.status === 404) {
        uiStore.leaveCommunityLocal(commId, userId, true);
        return { success: true, data: { comm_id: Number(commId), user_id: Number(userId) } };
      }
      throw err;
    }
  },
};

export const tagService = {
  getAll: async () => {
    const res = await api.get('/tags');
    return res.data.data || [];
  },
  create: async (tagName, description = null) => {
    const payload = { tag_name: tagName };
    if (description !== null && description !== undefined && String(description).trim() !== '') {
      payload.description = String(description).trim();
    }
    const res = await api.post('/tags', payload);
    return res.data.data;
  },
};

export const postService = {
  searchPosts: async ({ comm_id, forum_name, keyword }) => {
    const params = { comm_id };
    if (forum_name) params.forum_name = forum_name;
    if (keyword && keyword.trim()) params.keyword = keyword.trim();
    const res = await api.get('/posts/search', { params });
    return unwrapProcedureRows(res.data.data);
  },
  getPostDetail: async (postId, userId = null) => {
    const params = userId ? { user_id: userId } : {};
    const res = await api.get(`/posts/${postId}`, { params });
    return res.data.data;
  },
  votePost: async (postId, { user_id, direction }) => {
    const res = await api.post(`/posts/${postId}/vote`, { user_id, direction });
    return res.data.data;
  },
  getComments: async (postId, userId = null) => {
    const params = userId ? { user_id: userId } : {};
    const res = await api.get(`/posts/${postId}/comments`, { params });
    return res.data.data || [];
  },
  createComment: async (postId, { user_id, content, parent_id = null }) => {
    const res = await api.post(`/posts/${postId}/comments`, { user_id, content, parent_id });
    return res.data.data;
  },
  voteComment: async (postId, commentId, { user_id, direction }) => {
    const res = await api.post(`/posts/${postId}/comments/${commentId}/vote`, {
      user_id,
      direction,
    });
    return res.data.data;
  },
  createPost: async ({ user_id, comm_id, forum_name, content, tag_ids }) => {
    const res = await api.post('/posts', { user_id, comm_id, forum_name, content, tag_ids });
    return res.data;
  },
  updatePost: async (postId, { user_id, new_content }) => {
    const res = await api.put(`/posts/${postId}`, { user_id, new_content });
    return res.data;
  },
  deletePost: async (postId, userId) => {
    const res = await api.delete(`/posts/${postId}`, {
      data: { user_id: userId },
      params: { user_id: userId },
    });
    return res.data;
  },
};

export const statsService = {
  getTopAuthors: async ({ comm_id, from_date, min_posts = 1, min_upvotes = 0 }) => {
    const params = { comm_id, min_posts, min_upvotes };
    if (from_date) params.from_date = from_date;
    const res = await api.get('/stats/top-authors', { params });
    return unwrapProcedureRows(res.data.data);
  },
  getUserReputation: async (userId) => {
    const res = await api.get(`/stats/reputation/${userId}`);
    return res.data.data;
  },
  checkModerationEligibility: async (userId, commId) => {
    const res = await api.get('/stats/moderation-eligibility', {
      params: { user_id: userId, comm_id: commId },
    });
    return res.data.data;
  },
};

export const notificationService = {
  getAll: async (userId, unreadOnly = false) => {
    const params = { user_id: userId };
    if (unreadOnly) params.unread_only = true;
    const res = await api.get('/notifications', { params });
    return {
      items: res.data.data || [],
      unreadCount: Number(res.data.unread_count ?? 0),
    };
  },
  markRead: async (notificationId, userId) => {
    const res = await api.patch(`/notifications/${notificationId}/read`, { user_id: userId });
    notifyNotificationsChanged();
    return res.data.data;
  },
  markAllRead: async (userId) => {
    const res = await api.patch('/notifications/read-all', { user_id: userId });
    notifyNotificationsChanged();
    return res.data.data;
  },
};

export const subscriptionService = {
  getAll: async (userId) => {
    const res = await api.get('/subscriptions', { params: { user_id: userId } });
    return res.data.data || [];
  },
  toggle: async ({ user_id, discussion_item_id, comm_id, forum_name }) => {
    const payload = { user_id };
    if (discussion_item_id) payload.discussion_item_id = discussion_item_id;
    if (comm_id) payload.comm_id = comm_id;
    if (forum_name) payload.forum_name = forum_name;
    const res = await api.post('/subscriptions/toggle', payload);
    return res.data.data;
  },
};

export default api;
