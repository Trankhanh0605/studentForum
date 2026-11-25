// Client-side UI store for Figma features that have no dedicated backend API yet in backend/src/routes/*.js.
// Core BTL2 screens (Auth, Post CRUD, Post Search, Analytics) always call services/api.js.

const KEYS = {
  FORUM_REQUESTS: 'sf_ui_forum_requests',
  NOTIFICATIONS: 'sf_ui_notifications',
  MODERATION_QUEUE: 'sf_ui_moderation_queue',
  SAVED_POSTS: 'sf_ui_saved_posts',
  SUBSCRIPTIONS: 'sf_ui_subscriptions',
  COMMENTS: 'sf_ui_comments',
  VOTES: 'sf_ui_votes',
  DRAFTS: 'sf_ui_post_draft',
  MEMBERSHIPS: 'sf_ui_memberships',
  MEMBER_DELTAS: 'sf_ui_member_deltas',
};

// Matches 02_seed_data.sql MemberOf table (comm_id -> [user_ids])
const DEFAULT_MEMBERSHIPS = {
  1: [1, 2, 3, 4, 5],
  2: [3, 4, 5, 6],
  3: [1, 2, 7, 8],
  4: [2, 6, 9],
  5: [4, 8, 10],
};

const DEFAULT_FORUM_REQUESTS = [
  {
    id: 'req-1',
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'Game Net Clubs near HCMUT',
    description: 'A community for students to share nearby gaming cafés and clubs.',
    proposed_by: 'student',
    author_username: 'khanh.tran',
    status: 'Pending',
    submitted_at: 'Submitted 2 hours ago',
  },
  {
    id: 'req-2',
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'Campus Food Reviews',
    description: 'Share affordable meals and food spots around campus.',
    proposed_by: 'student',
    author_username: 'nam.le',
    status: 'Pending',
    submitted_at: 'Submitted 5 hours ago',
  },
  {
    id: 'req-3',
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'Internship Roadmap',
    description: 'Resources and experiences for internship preparation.',
    proposed_by: 'student',
    author_username: 'huy.pham',
    status: 'Pending',
    submitted_at: 'Submitted 1 day ago',
  },
  {
    id: 'req-4',
    comm_id: 1,
    community_name: 'HCMUT Community',
    forum_name: 'Campus Deals',
    description: 'Student discounts and secondhand textbooks.',
    proposed_by: 'student',
    author_username: 'khanh.tran',
    status: 'Rejected',
    submitted_at: 'Submitted 3 days ago',
  },
];

const DEFAULT_NOTIFICATIONS = [
  { id: 'n-1', type: 'reply', title: 'Linh Pham replied to your comment', context: 'Full-stack project · 5 min ago', target: '/posts/1', read: false },
  { id: 'n-2', type: 'upvote', title: 'Someone upvoted your post', context: 'Database schema design · 18 min ago', target: '/posts/1', read: false },
  { id: 'n-3', type: 'edit', title: 'A discussion you follow was edited', context: 'Computer Science forum · 42 min ago', target: '/posts/1', read: false },
  { id: 'n-4', type: 'forum', title: 'New activity in a forum you subscribe to', context: 'HCMUT Community · 1 hour ago', target: '/posts?comm_id=1', read: true },
  { id: 'n-5', type: 'reply', title: 'Minh Nguyen commented on your post', context: 'Internship preparation · 3 hours ago', target: '/posts/2', read: true },
];

const DEFAULT_MODERATION_QUEUE = [
  { id: 'm-1', post_id: 1, title: 'How should I structure a full-stack project?', author: 'Tran Khanh', time: 'recent', summary: 'Helpful discussion with 8 comments.', status: 'visible', bannedDays: 0 },
  { id: 'm-2', post_id: null, title: 'Spam link posted here', author: 'Anonymous student', time: 'recent', summary: 'Reported by 3 community members.', status: 'flagged', bannedDays: 0 },
  { id: 'm-3', post_id: null, title: 'Off-topic argument', author: 'Minh Nguyen', time: 'recent', summary: 'Review the discussion and choose an appropriate action.', status: 'flagged', bannedDays: 0 },
];

const DEFAULT_COMMENTS = {
  1: [
    {
      id: 'c-1',
      author: 'Minh Nguyen',
      time: '1h ago',
      content: 'Keep the API contract clear first. Agree on request/response formats before splitting tasks.',
      upvotes: 12,
      edited: true,
      parentId: null,
    },
    {
      id: 'c-2',
      author: 'Linh Pham',
      time: '35m ago',
      content: 'Agreed. A small shared API document helps prevent integration surprises.',
      upvotes: 4,
      edited: false,
      parentId: 'c-1',
    },
  ],
};

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event('sf_ui_store_changed'));
}

export const uiStore = {
  getCommunityMemberIds: (commId) => {
    const map = load(KEYS.MEMBERSHIPS, DEFAULT_MEMBERSHIPS);
    return map[Number(commId)] || [];
  },
  isCommunityMember: (commId, userId) => {
    const list = uiStore.getCommunityMemberIds(commId);
    return list.includes(Number(userId));
  },
  getMembershipDelta: (commId) => {
    const deltas = load(KEYS.MEMBER_DELTAS, {});
    return Number(deltas[Number(commId)] || 0);
  },
  joinCommunityLocal: (commId, userId, adjustDelta = false) => {
    const cid = Number(commId);
    const uid = Number(userId);
    const map = load(KEYS.MEMBERSHIPS, DEFAULT_MEMBERSHIPS);
    const current = map[cid] || [];
    if (!current.includes(uid)) {
      map[cid] = [...current, uid];
      if (adjustDelta) {
        const deltas = load(KEYS.MEMBER_DELTAS, {});
        deltas[cid] = Number(deltas[cid] || 0) + 1;
        localStorage.setItem(KEYS.MEMBER_DELTAS, JSON.stringify(deltas));
      }
      save(KEYS.MEMBERSHIPS, map);
    }
  },
  leaveCommunityLocal: (commId, userId, adjustDelta = false) => {
    const cid = Number(commId);
    const uid = Number(userId);
    const map = load(KEYS.MEMBERSHIPS, DEFAULT_MEMBERSHIPS);
    const current = map[cid] || [];
    if (current.includes(uid)) {
      map[cid] = current.filter((x) => x !== uid);
      if (adjustDelta) {
        const deltas = load(KEYS.MEMBER_DELTAS, {});
        deltas[cid] = Number(deltas[cid] || 0) - 1;
        localStorage.setItem(KEYS.MEMBER_DELTAS, JSON.stringify(deltas));
      }
      save(KEYS.MEMBERSHIPS, map);
    }
  },

  getForumRequests: () => load(KEYS.FORUM_REQUESTS, DEFAULT_FORUM_REQUESTS),
  addForumRequest: (req) => {
    const list = load(KEYS.FORUM_REQUESTS, DEFAULT_FORUM_REQUESTS);
    const next = [
      {
        ...req,
        id: `req-${Date.now()}`,
        status: 'Pending',
        submitted_at: 'Submitted just now',
      },
      ...list,
    ];
    save(KEYS.FORUM_REQUESTS, next);
    return next;
  },
  updateForumRequestStatus: (id, status) => {
    const list = load(KEYS.FORUM_REQUESTS, DEFAULT_FORUM_REQUESTS);
    const next = list.map((item) => (item.id === id ? { ...item, status } : item));
    save(KEYS.FORUM_REQUESTS, next);
    return next;
  },

  getNotifications: () => load(KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS),
  markNotificationRead: (id) => {
    const list = load(KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS);
    const next = list.map((n) => (n.id === id ? { ...n, read: true } : n));
    save(KEYS.NOTIFICATIONS, next);
    return next;
  },
  markAllNotificationsRead: () => {
    const list = load(KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS);
    const next = list.map((n) => ({ ...n, read: true }));
    save(KEYS.NOTIFICATIONS, next);
    return next;
  },

  getModerationQueue: () => load(KEYS.MODERATION_QUEUE, DEFAULT_MODERATION_QUEUE),
  updateModerationItem: (id, patch) => {
    const list = load(KEYS.MODERATION_QUEUE, DEFAULT_MODERATION_QUEUE);
    const next = patch?.deleted
      ? list.filter((item) => item.id !== id)
      : list.map((item) => (item.id === id ? { ...item, ...patch } : item));
    save(KEYS.MODERATION_QUEUE, next);
    return next;
  },

  getSavedPostIds: () => load(KEYS.SAVED_POSTS, []),
  toggleSavePost: (postId) => {
    const id = Number(postId);
    const list = load(KEYS.SAVED_POSTS, []);
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    save(KEYS.SAVED_POSTS, next);
    return next;
  },

  getSubscriptions: () => load(KEYS.SUBSCRIPTIONS, ['forum:Hỏi đáp học tập']),
  toggleSubscription: (key) => {
    const list = load(KEYS.SUBSCRIPTIONS, ['forum:Hỏi đáp học tập']);
    const next = list.includes(key) ? list.filter((x) => x !== key) : [...list, key];
    save(KEYS.SUBSCRIPTIONS, next);
    return next;
  },

  getComments: (postId) => {
    const map = load(KEYS.COMMENTS, DEFAULT_COMMENTS);
    return map[postId] || map[1] || [];
  },
  addComment: (postId, { author, content, parentId = null }) => {
    const map = load(KEYS.COMMENTS, DEFAULT_COMMENTS);
    const current = map[postId] || [...(map[1] || [])];
    const nextComment = {
      id: `c-${Date.now()}`,
      author,
      time: 'Just now',
      content,
      upvotes: 1,
      edited: false,
      parentId,
    };
    const nextMap = { ...map, [postId]: [...current, nextComment] };
    save(KEYS.COMMENTS, nextMap);
    return nextMap[postId];
  },

  getVotes: () => load(KEYS.VOTES, {}),
  setVote: (itemKey, direction) => {
    const map = load(KEYS.VOTES, {});
    const next = { ...map, [itemKey]: map[itemKey] === direction ? 0 : direction };
    save(KEYS.VOTES, next);
    return next;
  },

  getPostDraft: () => load(KEYS.DRAFTS, null),
  savePostDraft: (draft) => save(KEYS.DRAFTS, draft),
  clearPostDraft: () => localStorage.removeItem(KEYS.DRAFTS),
};
