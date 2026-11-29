/**
 * Automated Test Suite for Member 1 - Trần Nguyễn Khánh & Post Detail / Voting / Comments
 * Covers endpoints:
 * - auth.js: POST /api/auth/register, POST /api/auth/login
 * - meta.js: GET /api/tags, GET /api/communities, GET /api/communities/:comm_id/forums
 * - posts.js: POST /api/posts, PUT /api/posts/:post_id, DELETE /api/posts/:post_id,
 *             GET /api/posts/:post_id, POST /api/posts/:post_id/vote,
 *             GET /api/posts/:post_id/comments, POST /api/posts/:post_id/comments
 *
 * Uses mock pool in require.cache to run standalone tests without external DB dependencies.
 */

const path = require('path');
const crypto = require('crypto');

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Mock Seed Data
const mockUniversities = [
  { uni_id: 1, uni_name: 'Trường Đại học Bách khoa - ĐHQG-HCM', email_domain: 'hcmut.edu.vn' },
  { uni_id: 2, uni_name: 'Trường Đại học Công nghệ TP.HCM', email_domain: 'hutech.edu.vn' },
  { uni_id: 3, uni_name: 'Trường Đại học Công nghệ Thông tin - ĐHQG-HCM', email_domain: 'uit.edu.vn' },
  { uni_id: 4, uni_name: 'Trường Đại học Kinh tế TP.HCM', email_domain: 'ueh.edu.vn' }
];

const mockCommunities = [
  { comm_id: 1, com_name: 'HCMUT Community', com_description: 'Cộng đồng Bách Khoa', creation_date: '2026-08-15T08:00:00', num_participants: 4, uni_id: 1 },
  { comm_id: 2, com_name: 'HUTECH Community', com_description: 'Cộng đồng HUTECH', creation_date: '2026-08-16T08:00:00', num_participants: 2, uni_id: 2 },
  { comm_id: 3, com_name: 'UIT Community', com_description: 'Cộng đồng CNTT', creation_date: '2026-08-17T08:00:00', num_participants: 2, uni_id: 3 },
  { comm_id: 4, com_name: 'UEH Community', com_description: 'Cộng đồng Kinh tế', creation_date: '2026-08-18T08:00:00', num_participants: 1, uni_id: 4 }
];

const initialForums = [
  { comm_id: 1, forum_name: 'Hỏi đáp học tập', description: 'Diễn đàn hỏi đáp các vấn đề học tập', creation_date: '2026-08-20T10:00:00', discussion_item_id: 1 },
  { comm_id: 1, forum_name: 'Góc giải trí', description: 'Chia sẻ tin tức, giải trí', creation_date: '2026-08-21T08:00:00', discussion_item_id: 2 },
  { comm_id: 2, forum_name: 'HUTECH Chung', description: 'Góc thảo luận chung HUTECH', creation_date: '2026-08-22T08:00:00', discussion_item_id: 3 },
  { comm_id: 2, forum_name: 'Street Food of HUTECH', description: 'Review quán ăn quanh HUTECH', creation_date: '2026-09-10T08:00:00', discussion_item_id: 4 }
];

const initialTags = [
  { tag_id: 1, tag_name: 'Database', description: 'Chủ đề cơ sở dữ liệu' },
  { tag_id: 2, tag_name: 'Algorithm', description: 'Giải thuật và lập trình' },
  { tag_id: 3, tag_name: 'Network', description: 'Mạng máy tính' }
];

const mockUsers = [
  {
    id: 1,
    username: 'mai.dang',
    email: 'mai.dang@hcmut.edu.vn',
    fname: 'Mai',
    mname: 'Thị Hoàng',
    lname: 'Đặng',
    password_hash: hashPassword('mai@2026')
  },
  {
    id: 2,
    username: 'khanh.tran',
    email: 'khanh.tran@hcmut.edu.vn',
    fname: 'Khánh',
    mname: 'Nguyễn',
    lname: 'Trần',
    password_hash: hashPassword('khanh@2026')
  },
  {
    id: 4,
    username: 'anh.tran',
    email: 'anh.tran@hcmut.edu.vn',
    fname: 'Anh',
    mname: 'Hồng',
    lname: 'Trần',
    password_hash: hashPassword('anh@2026')
  },
  {
    id: 5,
    username: 'huy.pham',
    email: 'huy.pham@hutech.edu.vn',
    fname: 'Huy',
    mname: 'Gia',
    lname: 'Phạm',
    password_hash: hashPassword('huy@2026')
  },
  {
    id: 6,
    username: 'linh.vo',
    email: 'linh.vo@hutech.edu.vn',
    fname: 'Linh',
    mname: 'Khánh',
    lname: 'Võ',
    password_hash: hashPassword('linh@2026')
  },
  {
    id: 9,
    username: 'duc.hoang',
    email: 'duc.hoang@ueh.edu.vn',
    fname: 'Đức',
    mname: 'Minh',
    lname: 'Hoàng',
    password_hash: hashPassword('duc@2026')
  },
  {
    id: 11,
    username: 'ctsv.hcmut',
    email: 'ctsv@hcmut.edu.vn',
    fname: 'Tâm',
    mname: 'Văn',
    lname: 'Ngô',
    password_hash: hashPassword('ctsv-hcmut')
  }
];

const mockStudents = [
  { user_id: 1, uni_id: 1, program: 'Chính quy' },
  { user_id: 2, uni_id: 1, program: 'Chính quy' },
  { user_id: 4, uni_id: 1, program: 'Chính quy' },
  { user_id: 5, uni_id: 2, program: 'Chính quy' },
  { user_id: 6, uni_id: 2, program: 'Chính quy' },
  { user_id: 9, uni_id: 4, program: 'Chính quy' }
];

const mockCommunityAdmins = [
  { user_id: 9, community_id: 4, uni_id: 4 },
  { user_id: 11, community_id: 1, uni_id: 1 }
];

const initialPosts = [
  {
    id: 1,
    content: 'Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu HK261 không ạ? Mình cần gấp phần SQL và chuẩn hóa, cảm ơn mọi người!',
    created_time: '2026-10-01T08:15:00',
    user_id: 1,
    comm_id: 1,
    forum_name: 'Hỏi đáp học tập',
    discussion_item_id: 101
  },
  {
    id: 14,
    content: 'Quán bún bò đối diện cổng chính HUTECH mới mở, có ai ăn thử chưa?',
    created_time: '2026-11-06T12:30:00',
    user_id: 4,
    comm_id: 2,
    forum_name: 'Street Food of HUTECH',
    discussion_item_id: 114
  }
];

const initialMemberOf = [
  { user_id: 1, comm_id: 1 },
  { user_id: 2, comm_id: 1 },
  { user_id: 4, comm_id: 1 },
  { user_id: 5, comm_id: 1 },
  { user_id: 4, comm_id: 2 },
  { user_id: 5, comm_id: 2 },
  { user_id: 6, comm_id: 2 },
  { user_id: 9, comm_id: 4 }
];

const initialComments = [
  {
    post_id: 1,
    comment_id: 1,
    content: 'Mình có bản của năm ngoái, phần SQL vẫn giống, để mình gửi link nha.',
    created_date: '2026-10-01T09:00:00',
    user_id: 2,
    parent_id: null,
    discussion_item_id: 201
  },
  {
    post_id: 14,
    comment_id: 1,
    content: 'Ăn rồi, nước dùng ngon, 35 nghìn một tô.',
    created_date: '2026-11-06T13:00:00',
    user_id: 5,
    parent_id: null,
    discussion_item_id: 233
  },
  {
    post_id: 14,
    comment_id: 2,
    content: 'Buổi tối quán có bán không bạn?',
    created_date: '2026-11-06T18:00:00',
    user_id: 6,
    parent_id: null,
    discussion_item_id: 234
  }
];

const initialVotes = [
  { user_id: 2, discussion_item_id: 101, upvote: 1 },
  { user_id: 4, discussion_item_id: 101, upvote: 1 },
  { user_id: 5, discussion_item_id: 114, upvote: 1 },
  { user_id: 6, discussion_item_id: 114, upvote: 0 },
  { user_id: 6, discussion_item_id: 233, upvote: 1 }
];

const initialAttach = [
  { tag_id: 1, post_id: 1 },
  { tag_id: 2, post_id: 1 },
  { tag_id: 3, post_id: 14 }
];

const initialPostEdit = [
  { post_id: 1, no: 1, old_content: 'Bản cũ 1', edit_time: '2026-10-01T08:20:00' },
  { post_id: 1, no: 2, old_content: 'Bản cũ 2', edit_time: '2026-10-01T08:25:00' }
];

const initialCommentEdit = [
  { post_id: 14, comment_id: 1, no: 1, old_content: 'Ăn rồi, ngon.', edit_time: '2026-11-06T13:05:00' }
];

const initialNotifications = [
  { id: 1, content: 'khanh.tran đã bình luận bài viết của bạn', noti_date: '2026-10-01T09:00:00', read_status: 1, discussion_item_id: 101, user_id: 1 },
  { id: 2, content: 'nam.le đã trả lời bình luận của bạn', noti_date: '2026-10-01T10:05:00', read_status: 0, discussion_item_id: 201, user_id: 1 },
  { id: 3, content: 'huy.pham đã upvote bài viết của bạn', noti_date: '2026-10-02T08:30:00', read_status: 0, discussion_item_id: 101, user_id: 1 },
  { id: 4, content: 'mai.dang đã trả lời bình luận của bạn', noti_date: '2026-10-01T09:20:00', read_status: 0, discussion_item_id: 201, user_id: 2 }
];

const initialSubscriptions = [
  { user_id: 1, discussion_item_id: 101 },
  { user_id: 1, discussion_item_id: 1 },
  { user_id: 2, discussion_item_id: 101 }
];

let mockTags = [];
let mockForums = [];
let mockManage = [];
let mockPosts = [];
let mockMemberOf = [];
let mockComments = [];
let mockVotes = [];
let mockAttach = [];
let mockPostEdit = [];
let mockCommentEdit = [];
let mockNotifications = [];
let mockSubscriptions = [];
let nextUserId = 100;
let nextDiscussionItemId = 300;
let nextNotificationId = 10;
let customQueryOverride = null;
let customConnOverride = null;

function resetMockState() {
  mockTags = initialTags.map((t) => ({ ...t }));
  mockForums = initialForums.map((f) => ({ ...f }));
  mockManage = [];
  mockPosts = initialPosts.map((p) => ({ ...p }));
  mockMemberOf = initialMemberOf.map((m) => ({ ...m }));
  mockComments = initialComments.map((c) => ({ ...c }));
  mockVotes = initialVotes.map((v) => ({ ...v }));
  mockAttach = initialAttach.map((a) => ({ ...a }));
  mockPostEdit = initialPostEdit.map((e) => ({ ...e }));
  mockCommentEdit = initialCommentEdit.map((e) => ({ ...e }));
  mockNotifications = initialNotifications.map((n) => ({ ...n }));
  mockSubscriptions = initialSubscriptions.map((s) => ({ ...s }));
  nextDiscussionItemId = 300;
  nextNotificationId = 10;
}

resetMockState();

function formatFullname(user) {
  if (!user) return '';
  return [user.lname, user.mname, user.fname].filter(Boolean).join(' ');
}

function handleMockQuery(sql, params = []) {
  const normalizedSql = sql.trim().replace(/\s+/g, ' ');

  // 1. University by uni_id
  if (normalizedSql.includes('FROM University WHERE uni_id = ?')) {
    const uni = mockUniversities.find((u) => u.uni_id === Number(params[0]));
    return uni ? [[{ email_domain: uni.email_domain }]] : [[]];
  }

  // 2. Insert AppUser
  if (normalizedSql.startsWith('INSERT INTO AppUser')) {
    const id = nextUserId++;
    return [{ insertId: id, affectedRows: 1 }];
  }

  // 3. Insert Student
  if (normalizedSql.startsWith('INSERT INTO Student')) {
    return [{ affectedRows: 1 }];
  }

  // 4. AppUser by email or id
  if (normalizedSql.includes('FROM AppUser WHERE email = ?')) {
    const emailToFind = String(params[0] || '').toLowerCase();
    const user = mockUsers.find((u) => u.email.toLowerCase() === emailToFind);
    return user ? [[user]] : [[]];
  }
  if (normalizedSql.includes('FROM AppUser WHERE id = ?')) {
    const user = mockUsers.find((u) => u.id === Number(params[0]));
    return user ? [[user]] : [[]];
  }

  // 5. Student by user_id or username
  if (normalizedSql.includes('FROM Student WHERE user_id = ?')) {
    const stu = mockStudents.find((s) => s.user_id === Number(params[0]));
    return stu ? [[stu]] : [[]];
  }
  if (normalizedSql.includes('FROM Student s JOIN AppUser u') && normalizedSql.includes('WHERE u.username = ?')) {
    const uname = String(params[0] || '').trim().toLowerCase();
    const usr = mockUsers.find((u) => u.username.toLowerCase() === uname);
    const stu = usr ? mockStudents.find((s) => s.user_id === usr.id) : null;
    return stu ? [[{ user_id: stu.user_id }]] : [[]];
  }

  // 6. CommunityAdmin by user_id
  if (normalizedSql.includes('FROM CommunityAdmin ca') && normalizedSql.includes('WHERE ca.user_id = ?')) {
    const admin = mockCommunityAdmins.find((a) => a.user_id === Number(params[0]));
    return admin ? [[{ community_id: admin.community_id, uni_id: admin.uni_id }]] : [[]];
  }

  // 7. MemberOf check
  if (normalizedSql.startsWith('SELECT') && normalizedSql.includes('FROM MemberOf WHERE')) {
    const userFirst = normalizedSql.indexOf('user_id') < normalizedSql.indexOf('comm_id');
    const uid = Number(userFirst ? params[0] : params[1]);
    const cid = Number(userFirst ? params[1] : params[0]);
    const mem = mockMemberOf.find((m) => m.user_id === uid && m.comm_id === cid);
    return mem ? [[{ 1: 1 }]] : [[]];
  }

  // 8. Post detail (Post p JOIN Community ...)
  if (normalizedSql.includes('FROM Post p') && normalizedSql.includes('Community') && normalizedSql.includes('WHERE p.id = ?')) {
    const post = mockPosts.find((p) => p.id === Number(params[0]));
    if (!post) return [[]];
    const comm = mockCommunities.find((c) => c.comm_id === post.comm_id);
    const user = mockUsers.find((u) => u.id === post.user_id);
    return [[{
      id: post.id,
      post_id: post.id,
      comm_id: post.comm_id,
      community_name: comm ? comm.com_name : '',
      forum_name: post.forum_name,
      user_id: post.user_id,
      author_username: user ? user.username : '',
      lname: user ? user.lname : '',
      mname: user ? user.mname : '',
      fname: user ? user.fname : '',
      author_fullname: formatFullname(user),
      content: post.content,
      created_time: post.created_time,
      discussion_item_id: post.discussion_item_id
    }]];
  }

  // 9. Simple Post lookup (id, comm_id, user_id, discussion_item_id)
  if (normalizedSql.includes('FROM Post WHERE id = ?')) {
    const post = mockPosts.find((p) => p.id === Number(params[0]));
    return post
      ? [[{ id: post.id, comm_id: post.comm_id, user_id: post.user_id, discussion_item_id: post.discussion_item_id }]]
      : [[]];
  }

  // 10. Tags
  if (normalizedSql.includes('FROM Tag ORDER BY tag_id ASC')) {
    return [mockTags];
  }
  if (
    normalizedSql.includes('FROM Tag WHERE LOWER(tag_name) = LOWER(?)') ||
    normalizedSql.includes('FROM Tag WHERE tag_name = ?')
  ) {
    const targetName = String(params[0] || '').trim().toLowerCase();
    const found = mockTags.find((t) => t.tag_name.toLowerCase() === targetName);
    return found ? [[found]] : [[]];
  }
  if (normalizedSql.startsWith('INSERT INTO Tag')) {
    const [tagName, description] = params;
    const dup = mockTags.find((t) => t.tag_name.toLowerCase() === String(tagName).toLowerCase());
    if (dup) {
      const dupErr = new Error('Duplicate entry for key tag_name');
      dupErr.code = 'ER_DUP_ENTRY';
      throw dupErr;
    }
    const nextId = mockTags.reduce((max, t) => Math.max(max, t.tag_id), 0) + 1;
    mockTags.push({ tag_id: nextId, tag_name: tagName, description: description ?? null });
    return [{ insertId: nextId, affectedRows: 1 }];
  }

  // 11. Attach / Tags for a post
  if (normalizedSql.includes('FROM Attach') && normalizedSql.includes('Tag')) {
    const postId = Number(params[0]);
    const tagIds = mockAttach.filter((a) => a.post_id === postId).map((a) => a.tag_id);
    const rows = tagIds
      .map((tid) => mockTags.find((t) => t.tag_id === tid))
      .filter(Boolean)
      .map((t) => ({ tag_id: t.tag_id, tag_name: t.tag_name }));
    return [rows];
  }

  // 11.5 Community existence check
  if (normalizedSql.includes('SELECT id FROM Community WHERE id = ?')) {
    const comm = mockCommunities.find((c) => c.comm_id === Number(params[0]));
    return comm ? [[{ id: comm.comm_id }]] : [[]];
  }

  // 11.6 Community members (MemberOf)
  if (normalizedSql.includes('FROM MemberOf m')) {
    const rows = mockMemberOf
      .filter((m) => m.comm_id === Number(params[0]))
      .map((m) => {
        const u = mockUsers.find((usr) => usr.id === m.user_id);
        const s = mockStudents.find((stu) => stu.user_id === m.user_id);
        return {
          user_id: m.user_id,
          username: u?.username ?? null,
          fname: u?.fname ?? null,
          mname: u?.mname ?? null,
          lname: u?.lname ?? null,
          uni_id: s?.uni_id ?? null
        };
      });
    return [rows];
  }

  // 11.7 Join community
  if (normalizedSql.startsWith('INSERT IGNORE INTO MemberOf')) {
    const uid = Number(params[0]);
    const cid = Number(params[1]);
    if (!mockMemberOf.some((m) => m.user_id === uid && m.comm_id === cid)) {
      mockMemberOf.push({ user_id: uid, comm_id: cid });
    }
    return [{ affectedRows: 1 }];
  }

  // 11.8 Leave community
  if (normalizedSql.startsWith('DELETE FROM MemberOf')) {
    const uid = Number(params[0]);
    const cid = Number(params[1]);
    const before = mockMemberOf.length;
    mockMemberOf = mockMemberOf.filter((m) => !(m.user_id === uid && m.comm_id === cid));
    return [{ affectedRows: before - mockMemberOf.length }];
  }

  // 12. Communities
  if (normalizedSql.includes('FROM Community')) {
    if (params.length > 0) {
      return [mockCommunities.filter((c) => c.uni_id === Number(params[0]))];
    }
    return [mockCommunities];
  }

  // 13. Forums & Manage
  if (normalizedSql.includes('SELECT forum_name FROM Forum WHERE comm_id = ? AND forum_name = ?')) {
    const cid = Number(params[0]);
    const fname = String(params[1] || '').toLowerCase();
    const found = mockForums.find((f) => f.comm_id === cid && f.forum_name.toLowerCase() === fname);
    return found ? [[{ forum_name: found.forum_name }]] : [[]];
  }

  if (normalizedSql.includes('FROM Forum WHERE comm_id = ?')) {
    return [mockForums.filter((f) => f.comm_id === Number(params[0]))];
  }

  if (normalizedSql.startsWith('INSERT INTO Forum')) {
    const [cid, fname, desc] = params;
    mockForums.push({
      comm_id: Number(cid),
      forum_name: fname,
      description: desc ?? null,
      creation_date: new Date().toISOString()
    });
    return [{ affectedRows: 1 }];
  }

  if (normalizedSql.startsWith('INSERT IGNORE INTO Manage')) {
    const [uid, cid, fname] = params;
    if (!mockManage.some((m) => m.user_id === Number(uid) && m.comm_id === Number(cid) && m.forum_name === fname)) {
      mockManage.push({ user_id: Number(uid), comm_id: Number(cid), forum_name: fname });
    }
    return [{ affectedRows: 1 }];
  }

  // 14. Votes mutations & queries
  if (normalizedSql.startsWith('INSERT INTO Votes')) {
    const uid = Number(params[0]);
    const did = Number(params[1]);
    const upvote = params[2] ? 1 : 0;
    const existing = mockVotes.find((v) => v.user_id === uid && v.discussion_item_id === did);
    if (existing) {
      existing.upvote = upvote;
    } else {
      mockVotes.push({ user_id: uid, discussion_item_id: did, upvote });
    }
    return [{ affectedRows: 1 }];
  }

  if (normalizedSql.startsWith('UPDATE Votes')) {
    const upvote = params[0] ? 1 : 0;
    const userFirst = normalizedSql.indexOf('user_id') < normalizedSql.indexOf('discussion_item_id');
    const uid = Number(userFirst ? params[1] : params[2]);
    const did = Number(userFirst ? params[2] : params[1]);
    const existing = mockVotes.find((v) => v.user_id === uid && v.discussion_item_id === did);
    if (existing) {
      existing.upvote = upvote;
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }

  if (normalizedSql.startsWith('DELETE FROM Votes')) {
    const userFirst = normalizedSql.indexOf('user_id') < normalizedSql.indexOf('discussion_item_id');
    const uid = Number(userFirst ? params[0] : params[1]);
    const did = Number(userFirst ? params[1] : params[0]);
    const before = mockVotes.length;
    mockVotes = mockVotes.filter((v) => !(v.user_id === uid && v.discussion_item_id === did));
    return [{ affectedRows: before - mockVotes.length }];
  }

  if (
    normalizedSql.startsWith('SELECT') &&
    normalizedSql.includes('FROM Votes WHERE') &&
    normalizedSql.includes('user_id = ?') &&
    normalizedSql.includes('discussion_item_id IN (')
  ) {
    const uid = Number(params[0]);
    const itemIds = params.slice(1).map(Number);
    const rows = mockVotes
      .filter((v) => v.user_id === uid && itemIds.includes(v.discussion_item_id))
      .map((v) => ({ discussion_item_id: v.discussion_item_id, upvote: v.upvote }));
    return [rows];
  }

  if (normalizedSql.startsWith('SELECT') && normalizedSql.includes('FROM Votes WHERE') && normalizedSql.includes('user_id = ?')) {
    const userFirst = normalizedSql.indexOf('user_id') < normalizedSql.indexOf('discussion_item_id');
    const uid = Number(userFirst ? params[0] : params[1]);
    const did = Number(userFirst ? params[1] : params[0]);
    const vote = mockVotes.find((v) => v.user_id === uid && v.discussion_item_id === did);
    return vote ? [[{ upvote: vote.upvote }]] : [[]];
  }

  if (normalizedSql.startsWith('SELECT') && normalizedSql.includes('FROM Votes WHERE discussion_item_id = ?')) {
    const did = Number(params[0]);
    const votes = mockVotes.filter((v) => v.discussion_item_id === did);
    if (normalizedSql.includes('SUM(') || normalizedSql.includes('COUNT(') || normalizedSql.includes('upvotes')) {
      const upvotes = votes.filter((v) => v.upvote === 1 || v.upvote === true).length;
      const downvotes = votes.filter((v) => v.upvote === 0 || v.upvote === false).length;
      return [[{ upvotes, downvotes }]];
    }
    return [votes.map((v) => ({ upvote: v.upvote }))];
  }

  // 15. Count queries on Comment and PostEdit
  if (normalizedSql.startsWith('SELECT COUNT(*)') && normalizedSql.includes('FROM Comment WHERE')) {
    const postId = Number(params[0]);
    const cnt = mockComments.filter((c) => c.post_id === postId).length;
    return [[{ comments_count: cnt, count: cnt, cnt, total: cnt }]];
  }

  if (normalizedSql.startsWith('SELECT COUNT(*)') && normalizedSql.includes('FROM PostEdit WHERE')) {
    const postId = Number(params[0]);
    const cnt = mockPostEdit.filter((e) => e.post_id === postId).length;
    return [[{ edit_count: cnt, count: cnt, cnt, total: cnt }]];
  }

  // 16. Comment queries & mutations
  if (normalizedSql.includes('FROM Comment c') && normalizedSql.includes('AppUser')) {
    let matched;
    if (normalizedSql.includes('c.discussion_item_id = ?')) {
      const did = Number(params[0]);
      matched = mockComments.filter((c) => c.discussion_item_id === did);
    } else {
      const postId = Number(params[0]);
      matched = mockComments.filter((c) => c.post_id === postId);
      if (normalizedSql.includes('c.comment_id = ?') || normalizedSql.includes('comment_id = ?')) {
        const commentId = Number(params[1]);
        matched = matched.filter((c) => c.comment_id === commentId);
      }
    }
    const rows = matched
      .slice()
      .sort((a, b) => a.comment_id - b.comment_id)
      .map((c) => {
        const user = mockUsers.find((u) => u.id === c.user_id);
        const upvotes = mockVotes.filter(
          (v) => v.discussion_item_id === c.discussion_item_id && (v.upvote === 1 || v.upvote === true)
        ).length;
        const downvotes = mockVotes.filter(
          (v) => v.discussion_item_id === c.discussion_item_id && (v.upvote === 0 || v.upvote === false)
        ).length;
        const edit_count = mockCommentEdit.filter(
          (e) => e.post_id === c.post_id && e.comment_id === c.comment_id
        ).length;
        return {
          post_id: c.post_id,
          comment_id: c.comment_id,
          content: c.content,
          created_date: c.created_date,
          user_id: c.user_id,
          parent_id: c.parent_id,
          discussion_item_id: c.discussion_item_id,
          author_username: user ? user.username : '',
          lname: user ? user.lname : '',
          mname: user ? user.mname : '',
          fname: user ? user.fname : '',
          author_fullname: formatFullname(user),
          upvotes,
          downvotes,
          edit_count
        };
      });
    return [rows];
  }

  if (normalizedSql.includes('FROM Comment WHERE post_id = ? AND comment_id = ?')) {
    const postId = Number(params[0]);
    const commentId = Number(params[1]);
    const found = mockComments.find((c) => c.post_id === postId && c.comment_id === commentId);
    return found
      ? [[{ post_id: found.post_id, comment_id: found.comment_id, user_id: found.user_id, discussion_item_id: found.discussion_item_id }]]
      : [[]];
  }

  if (normalizedSql.includes('COALESCE(MAX(comment_id), 0) + 1')) {
    const postId = Number(params[0]);
    const maxId = mockComments
      .filter((c) => c.post_id === postId)
      .reduce((max, c) => Math.max(max, c.comment_id), 0);
    const nextId = maxId + 1;
    return [[{ next_comment_id: nextId, next_id: nextId, comment_id: nextId }]];
  }

  if (normalizedSql.startsWith('INSERT INTO DiscussionItem')) {
    const newId = nextDiscussionItemId++;
    return [{ insertId: newId, affectedRows: 1 }];
  }

  if (normalizedSql.startsWith('INSERT INTO Comment')) {
    let postId, commentId, content, createdDate, userId, parentId, discussionItemId;
    if (params.length === 7) {
      [postId, commentId, content, createdDate, userId, parentId, discussionItemId] = params;
    } else {
      [postId, commentId, content, userId, parentId, discussionItemId] = params;
      createdDate = '2026-11-27T12:00:00';
    }
    mockComments.push({
      post_id: Number(postId),
      comment_id: Number(commentId),
      content,
      created_date: createdDate,
      user_id: Number(userId),
      parent_id: parentId === null || parentId === undefined ? null : Number(parentId),
      discussion_item_id: Number(discussionItemId)
    });
    return [{ affectedRows: 1 }];
  }

  // 17. Posts CRUD Stored Procedures
  if (normalizedSql.includes('sp_InsertPost')) {
    return [[[{ post_id: 101, discussion_item_id: 201 }]]];
  }
  if (normalizedSql.includes('sp_UpdatePost')) {
    return [[[{ post_id: params[0], edit_count: 1 }]]];
  }
  if (normalizedSql.includes('sp_DeletePost')) {
    return [[[{ deleted_post_id: params[0] }]]];
  }

  // 18. Notifications & Subscriptions
  if (normalizedSql.includes('FROM Forum WHERE comm_id = ? AND forum_name = ?')) {
    const cid = Number(params[0]);
    const fname = String(params[1] || '').toLowerCase();
    const found = mockForums.find((f) => f.comm_id === cid && f.forum_name.toLowerCase() === fname);
    return found ? [[{ discussion_item_id: found.discussion_item_id, forum_name: found.forum_name }]] : [[]];
  }

  if (normalizedSql.includes('FROM DiscussionItem WHERE id = ?')) {
    const did = Number(params[0]);
    const exists =
      mockPosts.some((p) => p.discussion_item_id === did) ||
      mockComments.some((c) => c.discussion_item_id === did) ||
      mockForums.some((f) => f.discussion_item_id === did);
    return exists ? [[{ id: did }]] : [[]];
  }

  if (normalizedSql.includes('FROM SubscribeNotificationTo s')) {
    const uid = Number(params[0]);
    const rows = mockSubscriptions
      .filter((s) => s.user_id === uid)
      .map((s) => {
        const post = mockPosts.find((p) => p.discussion_item_id === s.discussion_item_id);
        const forum = mockForums.find((f) => f.discussion_item_id === s.discussion_item_id);
        const itemType = post ? 'POST' : forum ? 'FORUM' : 'COMMENT';
        return {
          discussion_item_id: s.discussion_item_id,
          item_type: itemType,
          post_id: post ? post.id : null,
          comm_id: post ? post.comm_id : forum ? forum.comm_id : null,
          forum_name: post ? post.forum_name : forum ? forum.forum_name : null
        };
      });
    return [rows];
  }

  if (normalizedSql.startsWith('SELECT') && normalizedSql.includes('FROM SubscribeNotificationTo WHERE user_id = ? AND discussion_item_id = ?')) {
    const uid = Number(params[0]);
    const did = Number(params[1]);
    const found = mockSubscriptions.find((s) => s.user_id === uid && s.discussion_item_id === did);
    return found ? [[{ 1: 1 }]] : [[]];
  }

  if (normalizedSql.startsWith('SELECT') && normalizedSql.includes('FROM SubscribeNotificationTo WHERE discussion_item_id = ?')) {
    const did = Number(params[0]);
    const rows = mockSubscriptions
      .filter((s) => s.discussion_item_id === did)
      .map((s) => ({ user_id: s.user_id }));
    return [rows];
  }

  if (normalizedSql.startsWith('INSERT INTO SubscribeNotificationTo')) {
    const uid = Number(params[0]);
    const did = Number(params[1]);
    if (!mockSubscriptions.some((s) => s.user_id === uid && s.discussion_item_id === did)) {
      mockSubscriptions.push({ user_id: uid, discussion_item_id: did });
    }
    return [{ affectedRows: 1 }];
  }

  if (normalizedSql.startsWith('DELETE FROM SubscribeNotificationTo')) {
    const uid = Number(params[0]);
    const did = Number(params[1]);
    const before = mockSubscriptions.length;
    mockSubscriptions = mockSubscriptions.filter((s) => !(s.user_id === uid && s.discussion_item_id === did));
    return [{ affectedRows: before - mockSubscriptions.length }];
  }

  if (normalizedSql.startsWith('INSERT INTO Notification')) {
    const [content, discussionItemId, userId] = params;
    const id = nextNotificationId++;
    mockNotifications.push({
      id,
      content,
      noti_date: new Date().toISOString(),
      read_status: 0,
      discussion_item_id: Number(discussionItemId),
      user_id: Number(userId)
    });
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (normalizedSql.includes('FROM Notification n')) {
    const uid = Number(params[0]);
    const rows = mockNotifications
      .filter((n) => n.user_id === uid)
      .slice()
      .sort((a, b) => b.id - a.id)
      .map((n) => {
        const post = mockPosts.find((p) => p.discussion_item_id === n.discussion_item_id);
        const comment = mockComments.find((c) => c.discussion_item_id === n.discussion_item_id);
        const commentPost = comment ? mockPosts.find((p) => p.id === comment.post_id) : null;
        const forum = mockForums.find((f) => f.discussion_item_id === n.discussion_item_id);
        const itemType = post ? 'POST' : comment ? 'COMMENT' : forum ? 'FORUM' : null;
        const postId = post ? post.id : comment ? comment.post_id : null;
        const commId = post ? post.comm_id : commentPost ? commentPost.comm_id : forum ? forum.comm_id : null;
        const forumName = post ? post.forum_name : commentPost ? commentPost.forum_name : forum ? forum.forum_name : null;
        const comm = mockCommunities.find((c) => c.comm_id === commId);
        return {
          id: n.id,
          content: n.content,
          noti_date: n.noti_date,
          read_status: n.read_status,
          discussion_item_id: n.discussion_item_id,
          user_id: n.user_id,
          item_type: itemType,
          post_id: postId,
          comm_id: commId,
          forum_name: forumName,
          community_name: comm ? comm.com_name : null
        };
      });
    return [rows];
  }

  if (normalizedSql.includes('FROM Notification WHERE id = ? AND user_id = ?')) {
    const id = Number(params[0]);
    const uid = Number(params[1]);
    const found = mockNotifications.find((n) => n.id === id && n.user_id === uid);
    return found ? [[{ id: found.id, user_id: found.user_id, read_status: found.read_status }]] : [[]];
  }

  if (normalizedSql.startsWith('UPDATE Notification SET read_status = TRUE WHERE user_id = ?')) {
    const uid = Number(params[0]);
    let changed = 0;
    mockNotifications.forEach((n) => {
      if (n.user_id === uid && !n.read_status) {
        n.read_status = 1;
        changed++;
      }
    });
    return [{ affectedRows: changed }];
  }

  if (normalizedSql.startsWith('UPDATE Notification SET read_status = TRUE WHERE id = ? AND user_id = ?')) {
    const id = Number(params[0]);
    const uid = Number(params[1]);
    const found = mockNotifications.find((n) => n.id === id && n.user_id === uid);
    if (found) {
      found.read_status = 1;
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }

  return [[]];
}

const mockPool = {
  query: async (sql, params = []) => {
    if (customQueryOverride) {
      const res = await customQueryOverride(sql, params);
      if (res !== undefined) return res;
    }
    return handleMockQuery(sql, params);
  },
  getConnection: async () => {
    return {
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
      query: async (sql, params = []) => {
        if (customConnOverride) {
          const res = await customConnOverride(sql, params);
          if (res !== undefined) return res;
        }
        return handleMockQuery(sql, params);
      }
    };
  }
};

// Inject mockPool into require.cache before requiring server
const dbPath = path.resolve(__dirname, 'src/config/db.js');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: { pool: mockPool }
};

// Require server with mocked DB
const app = require('./src/server');

// Test Runner Helpers
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

async function runTest(testName, testFn) {
  totalTests++;
  // Reset overrides and stateful mock tables before each test
  customQueryOverride = null;
  customConnOverride = null;
  resetMockState();
  try {
    await testFn();
    passedTests++;
    console.log(`  ✓ [PASS] ${testName}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✗ [FAIL] ${testName}`);
    console.error(`    -> ${err.message}`);
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message || 'Assertion failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

// Main execution
(async () => {
  console.log('================================================================');
  console.log('   TEST SUITE: Member 1 - Trần Nguyễn Khánh (auth, meta, posts)  ');
  console.log('================================================================\n');

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  async function request(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, body: json };
  }

  try {
    // -------------------------------------------------------------
    // GROUP 1: AUTH - POST /api/auth/register
    // -------------------------------------------------------------
    console.log('[Group 1: POST /api/auth/register]');

    await runTest('1.1. Register successfully with valid payload (HCMUT student, age >= 18)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.new',
          email: 'student.new@hcmut.edu.vn',
          password: 'Password123',
          fname: 'An',
          mname: 'Văn',
          lname: 'Nguyễn',
          date_of_birth: '2006-05-10',
          gender: 'M',
          uni_id: 1,
          program: 'Chính quy'
        })
      });
      assertEqual(res.status, 201, 'Status code should be 201');
      assertEqual(res.body.success, true, 'success should be true');
      assertEqual(res.body.data.username, 'student.new', 'username matches');
      assertEqual(res.body.data.role, 'STUDENT', 'role matches STUDENT');
      assert(typeof res.body.data.user_id === 'number', 'user_id should be number');
    });

    await runTest('1.2. Register boundary age: exactly 18 on 2026-10-09 (DOB 2008-10-09)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.boundary',
          email: 'student.boundary@hcmut.edu.vn',
          password: 'Password123',
          fname: 'Bình',
          lname: 'Lê',
          date_of_birth: '2008-10-09',
          gender: 'F',
          uni_id: 1
        })
      });
      assertEqual(res.status, 201, 'Status code should be 201 for boundary DOB 2008-10-09');
      assertEqual(res.body.success, true);
    });

    await runTest('1.3. Register fails on RBNN 4: age < 18 (DOB 2008-10-10 -> 422)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.underage',
          email: 'student.underage@hcmut.edu.vn',
          password: 'Password123',
          fname: 'Trẻ',
          lname: 'Con',
          date_of_birth: '2008-10-10',
          gender: 'M',
          uni_id: 1
        })
      });
      assertEqual(res.status, 422, 'Status should be 422 for RBNN 4 violation');
      assertEqual(res.body.success, false);
      assert(res.body.error.includes('RBNN 4'), 'Error should mention RBNN 4');
    });

    await runTest('1.4. Register fails when university does not exist (uni_id = 9999 -> 404)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.unknownuni',
          email: 'student@unknown.edu.vn',
          password: 'Password123',
          fname: 'Unknown',
          lname: 'Uni',
          date_of_birth: '2005-01-01',
          gender: 'M',
          uni_id: 9999
        })
      });
      assertEqual(res.status, 404, 'Status should be 404 when uni not found');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Trường đại học không tồn tại trong hệ thống.');
    });

    await runTest('1.5. Register fails on RBNN 1: email domain mismatch (HCMUT selected, @gmail.com used -> 422)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.wrongdomain',
          email: 'student.test@gmail.com',
          password: 'Password123',
          fname: 'Sai',
          lname: 'Domain',
          date_of_birth: '2005-01-01',
          gender: 'M',
          uni_id: 1
        })
      });
      assertEqual(res.status, 422, 'Status should be 422 for RBNN 1 mismatch');
      assertEqual(res.body.success, false);
      assert(res.body.error.includes('RBNN 1'), 'Error should mention RBNN 1');
    });

    await runTest('1.6. Register succeeds with subdomain email (e.g. @cse.hcmut.edu.vn)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.subdomain',
          email: 'student@cse.hcmut.edu.vn',
          password: 'Password123',
          fname: 'Khoa',
          lname: 'Máy Tính',
          date_of_birth: '2005-01-01',
          gender: 'F',
          uni_id: 1
        })
      });
      assertEqual(res.status, 201, 'Status should be 201 for valid subdomain');
      assertEqual(res.body.success, true);
    });

    await runTest('1.7. Register fails on missing required field: email (-> 400)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.noemail',
          password: 'Password123',
          fname: 'No',
          lname: 'Email',
          date_of_birth: '2005-01-01',
          gender: 'M',
          uni_id: 1
        })
      });
      assertEqual(res.status, 400, 'Status should be 400 on missing email');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing required field: email');
    });

    await runTest('1.8. Register fails on missing required field: password (-> 400)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.nopass',
          email: 'student.nopass@hcmut.edu.vn',
          fname: 'No',
          lname: 'Pass',
          date_of_birth: '2005-01-01',
          gender: 'M',
          uni_id: 1
        })
      });
      assertEqual(res.status, 400, 'Status should be 400 on missing password');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing required field: password');
    });

    await runTest('1.9. Register fails on invalid gender (-> 400)', async () => {
      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'student.badgender',
          email: 'student.badgender@hcmut.edu.vn',
          password: 'Password123',
          fname: 'Bad',
          lname: 'Gender',
          date_of_birth: '2005-01-01',
          gender: 'X',
          uni_id: 1
        })
      });
      assertEqual(res.status, 400, 'Status should be 400 on invalid gender');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing required field: gender');
    });

    await runTest('1.10. Register handles ER_DUP_ENTRY duplicate username or email (-> 409)', async () => {
      customConnOverride = (sql) => {
        if (sql.includes('INSERT INTO AppUser')) {
          const dupErr = new Error('Duplicate entry for key username');
          dupErr.code = 'ER_DUP_ENTRY';
          throw dupErr;
        }
      };

      const res = await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: 'khanh.tran',
          email: 'khanh.tran@hcmut.edu.vn',
          password: 'Password123',
          fname: 'Khánh',
          lname: 'Trần',
          date_of_birth: '2006-06-05',
          gender: 'M',
          uni_id: 1
        })
      });
      assertEqual(res.status, 409, 'Status should be 409 for duplicate key');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Username or email already exists');
    });

    // -------------------------------------------------------------
    // GROUP 2: AUTH - POST /api/auth/login
    // -------------------------------------------------------------
    console.log('\n[Group 2: POST /api/auth/login]');

    await runTest('2.1. Login successfully with Student account (user 2: khanh.tran)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'khanh.tran@hcmut.edu.vn',
          password: 'khanh@2026'
        })
      });
      assertEqual(res.status, 200, 'Status should be 200');
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_id, 2);
      assertEqual(res.body.data.username, 'khanh.tran');
      assertEqual(res.body.data.role, 'STUDENT');
      assertEqual(JSON.stringify(res.body.data.roles), JSON.stringify(['STUDENT']));
      assertEqual(res.body.data.uni_id, 1);
    });

    await runTest('2.2. Login successfully with dual-role user (user 9: duc.hoang, student + admin -> COMMUNITY_ADMIN)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'duc.hoang@ueh.edu.vn',
          password: 'duc@2026'
        })
      });
      assertEqual(res.status, 200, 'Status should be 200');
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_id, 9);
      assertEqual(res.body.data.role, 'COMMUNITY_ADMIN', 'Primary role should prioritize COMMUNITY_ADMIN');
      assert(res.body.data.roles.includes('STUDENT'), 'roles includes STUDENT');
      assert(res.body.data.roles.includes('COMMUNITY_ADMIN'), 'roles includes COMMUNITY_ADMIN');
      assertEqual(res.body.data.uni_id, 4);
    });

    await runTest('2.3. Login successfully with community admin only (user 11: ctsv.hcmut -> uni_id resolved from Community)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'ctsv@hcmut.edu.vn',
          password: 'ctsv-hcmut'
        })
      });
      assertEqual(res.status, 200, 'Status should be 200');
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_id, 11);
      assertEqual(res.body.data.role, 'COMMUNITY_ADMIN');
      assertEqual(JSON.stringify(res.body.data.roles), JSON.stringify(['COMMUNITY_ADMIN']));
      assertEqual(res.body.data.uni_id, 1, 'uni_id should be resolved from Community table');
    });

    await runTest('2.4. Login fails with wrong password (-> 401)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'khanh.tran@hcmut.edu.vn',
          password: 'wrongpassword'
        })
      });
      assertEqual(res.status, 401, 'Status should be 401 for wrong credentials');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Email hoặc mật khẩu không đúng.');
    });

    await runTest('2.5. Login fails with non-existent email (-> 401)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'nonexistent@hcmut.edu.vn',
          password: 'anyPassword'
        })
      });
      assertEqual(res.status, 401, 'Status should be 401 for unknown email');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Email hoặc mật khẩu không đúng.');
    });

    await runTest('2.6. Login fails on missing email (-> 400)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          password: 'password123'
        })
      });
      assertEqual(res.status, 400, 'Status should be 400 on missing email');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing required field: email');
    });

    await runTest('2.7. Login fails on missing password (-> 400)', async () => {
      const res = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'khanh.tran@hcmut.edu.vn'
        })
      });
      assertEqual(res.status, 400, 'Status should be 400 on missing password');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing required field: password');
    });

    // -------------------------------------------------------------
    // GROUP 3: META - GET /api/tags, /api/communities, /api/communities/:comm_id/forums
    // -------------------------------------------------------------
    console.log('\n[Group 3: Metadata Endpoints]');

    await runTest('3.1. GET /api/tags returns list of tags ordered by tag_id ASC', async () => {
      const res = await request('/api/tags');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assert(Array.isArray(res.body.data), 'data should be array');
      assertEqual(res.body.data.length, 3);
      assertEqual(res.body.data[0].tag_name, 'Database');
    });

    await runTest('3.1b. POST /api/tags creates a new tag (201) and normalizes whitespace', async () => {
      const res = await request('/api/tags', {
        method: 'POST',
        body: JSON.stringify({ tag_name: '  Mạng   máy tính  ' })
      });
      assertEqual(res.status, 201);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.tag_id, 4);
      assertEqual(res.body.data.tag_name, 'Mạng máy tính');
      assertEqual(res.body.data.description, null);
      assertEqual(res.body.data.created, true);

      const listRes = await request('/api/tags');
      assertEqual(listRes.body.data.length, 4);
      assertEqual(listRes.body.data[3].tag_name, 'Mạng máy tính');
    });

    await runTest('3.1c. POST /api/tags returns existing tag idempotently (200, case-insensitive)', async () => {
      const res = await request('/api/tags', {
        method: 'POST',
        body: JSON.stringify({ tag_name: 'database' })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.tag_id, 1);
      assertEqual(res.body.data.tag_name, 'Database');
      assertEqual(res.body.data.created, false);
    });

    await runTest('3.1d. POST /api/tags recovers from ER_DUP_ENTRY race condition (200)', async () => {
      let selectCalls = 0;
      customQueryOverride = (sql) => {
        if (sql.includes('FROM Tag WHERE LOWER(tag_name) = LOWER(?)')) {
          selectCalls++;
          return [[]];
        }
        if (sql.startsWith('INSERT INTO Tag')) {
          const dupErr = new Error('Duplicate entry');
          dupErr.code = 'ER_DUP_ENTRY';
          throw dupErr;
        }
      };

      const res = await request('/api/tags', {
        method: 'POST',
        body: JSON.stringify({ tag_name: 'Database' })
      });
      assertEqual(selectCalls, 1);
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.tag_id, 1);
      assertEqual(res.body.data.created, false);
    });

    await runTest('3.1e. POST /api/tags rejects invalid tag_name length or missing field (400)', async () => {
      const missingRes = await request('/api/tags', {
        method: 'POST',
        body: JSON.stringify({})
      });
      assertEqual(missingRes.status, 400);
      assertEqual(missingRes.body.success, false);

      const shortRes = await request('/api/tags', {
        method: 'POST',
        body: JSON.stringify({ tag_name: ' A ' })
      });
      assertEqual(shortRes.status, 400);
      assertEqual(shortRes.body.success, false);

      const longRes = await request('/api/tags', {
        method: 'POST',
        body: JSON.stringify({ tag_name: 'x'.repeat(51) })
      });
      assertEqual(longRes.status, 400);
      assertEqual(longRes.body.success, false);
    });

    await runTest('3.2. GET /api/communities returns all communities', async () => {
      const res = await request('/api/communities');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assert(Array.isArray(res.body.data), 'data should be array');
      assertEqual(res.body.data.length, 4);
      assertEqual(res.body.data[0].com_name, 'HCMUT Community');
    });

    await runTest('3.3. GET /api/communities?uni_id=1 returns filtered communities', async () => {
      const res = await request('/api/communities?uni_id=1');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.length, 1);
      assertEqual(res.body.data[0].comm_id, 1);
    });

    await runTest('3.4. GET /api/communities/:comm_id/forums returns forums for valid comm_id', async () => {
      const res = await request('/api/communities/1/forums');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assert(Array.isArray(res.body.data), 'data should be array');
      assertEqual(res.body.data.length, 2);
      assertEqual(res.body.data[0].forum_name, 'Hỏi đáp học tập');
    });

    await runTest('3.5. GET /api/communities/:comm_id/forums rejects invalid comm_id (-> 400)', async () => {
      const res = await request('/api/communities/abc/forums');
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid path param: comm_id');
    });

    await runTest('3.6. GET /api/communities/:comm_id/members returns members from MemberOf', async () => {
      const res = await request('/api/communities/1/members');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assert(Array.isArray(res.body.data), 'data should be array');
      assertEqual(res.body.data.length, 4);
      const khanh = res.body.data.find((m) => m.user_id === 2);
      assert(khanh, 'user 2 should be in community 1 members');
      assertEqual(khanh.username, 'khanh.tran');
    });

    await runTest('3.7. POST /api/communities/:comm_id/join allows student to join community (201)', async () => {
      const res = await request('/api/communities/2/join', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2 })
      });
      assertEqual(res.status, 201);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.joined, true);

      const membersRes = await request('/api/communities/2/members');
      assertEqual(membersRes.status, 200);
      assert(membersRes.body.data.some((m) => m.user_id === 2), 'user 2 should be in community 2 members');
    });

    await runTest('3.8. POST /api/communities/:comm_id/join rejects non-student account (422)', async () => {
      const res = await request('/api/communities/2/join', {
        method: 'POST',
        body: JSON.stringify({ user_id: 11 })
      });
      assertEqual(res.status, 422);
      assertEqual(res.body.success, false);
    });

    await runTest('3.9. DELETE /api/communities/:comm_id/leave removes student from community (200)', async () => {
      const res = await request('/api/communities/2/leave', {
        method: 'DELETE',
        body: JSON.stringify({ user_id: 4 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.left, true);

      const membersRes = await request('/api/communities/2/members');
      assertEqual(membersRes.status, 200);
      assert(!membersRes.body.data.some((m) => m.user_id === 4), 'user 4 should be removed from community 2');
    });

    await runTest('3.10. POST /api/communities/:comm_id/forums creates new forum and assigns proposer to Manage (201)', async () => {
      const res = await request('/api/communities/3/forums', {
        method: 'POST',
        body: JSON.stringify({
          forum_name: 'Võ thuật UIT',
          description: 'Forum dành cho sinh viên yêu thích bộ môn võ',
          proposer_username: 'anh.tran'
        })
      });
      assertEqual(res.status, 201);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.comm_id, 3);
      assertEqual(res.body.data.forum_name, 'Võ thuật UIT');
      assertEqual(res.body.data.manager_user_id, 4);

      const listRes = await request('/api/communities/3/forums');
      assertEqual(listRes.status, 200);
      assert(listRes.body.data.some((f) => f.forum_name === 'Võ thuật UIT'), 'new forum should appear in GET /forums');
    });

    await runTest('3.11. POST /api/communities/:comm_id/forums rejects duplicate forum name (409)', async () => {
      const res = await request('/api/communities/1/forums', {
        method: 'POST',
        body: JSON.stringify({
          forum_name: 'Hỏi đáp học tập',
          description: 'Trùng tên forum hiện có'
        })
      });
      assertEqual(res.status, 409);
      assertEqual(res.body.success, false);
    });

    await runTest('3.12. POST /api/communities/:comm_id/forums returns 404 when community does not exist', async () => {
      const res = await request('/api/communities/999/forums', {
        method: 'POST',
        body: JSON.stringify({
          forum_name: 'Forum Mới',
          description: 'Mô tả hợp lệ'
        })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
    });

    // -------------------------------------------------------------
    // GROUP 4: POSTS - POST /api/posts, PUT /api/posts/:id, DELETE /api/posts/:id
    // -------------------------------------------------------------
    console.log('\n[Group 4: Posts CRUD Endpoints]');

    await runTest('4.1. POST /api/posts creates new post via sp_InsertPost', async () => {
      const res = await request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 2,
          comm_id: 1,
          forum_name: 'Hỏi đáp học tập',
          content: 'Nội dung bài viết hợp lệ trên 10 ký tự',
          tag_ids: [1, 2]
        })
      });
      assertEqual(res.status, 201);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.post_id, 101);
      assertEqual(res.body.data.message, 'Đăng bài viết thành công!');
    });

    await runTest('4.2. POST /api/posts fails when missing tag_ids (-> 400)', async () => {
      const res = await request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 2,
          comm_id: 1,
          forum_name: 'Hỏi đáp học tập',
          content: 'Nội dung bài viết hợp lệ',
          tag_ids: []
        })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!');
    });

    await runTest('4.3. POST /api/posts handles MySQL SIGNAL 45000 business error (-> 422)', async () => {
      customQueryOverride = (sql) => {
        if (sql.includes('sp_InsertPost')) {
          const sigErr = new Error('Lỗi nghiệp vụ: Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn!');
          sigErr.sqlState = '45000';
          sigErr.sqlMessage = sigErr.message;
          throw sigErr;
        }
      };

      const res = await request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 99,
          comm_id: 1,
          forum_name: 'Hỏi đáp học tập',
          content: 'Nội dung bài viết hợp lệ trên 10 ký tự',
          tag_ids: [1]
        })
      });
      assertEqual(res.status, 422, 'Status should be 422 for SQLSTATE 45000');
      assertEqual(res.body.success, false);
      assert(res.body.error.includes('Lỗi nghiệp vụ'), 'Error should contain business message');
    });

    await runTest('4.4. PUT /api/posts/:post_id updates post via sp_UpdatePost', async () => {
      const res = await request('/api/posts/101', {
        method: 'PUT',
        body: JSON.stringify({
          user_id: 2,
          new_content: 'Nội dung mới đã được cập nhật'
        })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.post_id, 101);
      assertEqual(res.body.data.message, 'Chỉnh sửa bài viết thành công!');
    });

    await runTest('4.5. PUT /api/posts/:post_id returns 404 when post does not exist', async () => {
      customQueryOverride = (sql) => {
        if (sql.includes('sp_UpdatePost')) {
          const nfErr = new Error('Bài viết không tồn tại trong hệ thống!');
          nfErr.sqlState = '45000';
          nfErr.sqlMessage = nfErr.message;
          throw nfErr;
        }
      };

      const res = await request('/api/posts/999', {
        method: 'PUT',
        body: JSON.stringify({
          user_id: 2,
          new_content: 'Nội dung cập nhật'
        })
      });
      assertEqual(res.status, 404, 'Status should be 404 for not found post');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bài viết không tồn tại trong hệ thống!');
    });

    await runTest('4.6. DELETE /api/posts/:post_id deletes post via sp_DeletePost', async () => {
      const res = await request('/api/posts/101', {
        method: 'DELETE',
        body: JSON.stringify({
          user_id: 2
        })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.deleted_post_id, 101);
      assertEqual(res.body.data.message, 'Xóa bài viết và dọn dẹp thảo luận thành công!');
    });

    await runTest('4.7. DELETE /api/posts/:post_id returns 404 when post does not exist', async () => {
      customQueryOverride = (sql) => {
        if (sql.includes('sp_DeletePost')) {
          const nfErr = new Error('Bài viết không tồn tại trong hệ thống!');
          nfErr.sqlState = '45000';
          nfErr.sqlMessage = nfErr.message;
          throw nfErr;
        }
      };

      const res = await request('/api/posts/999', {
        method: 'DELETE',
        body: JSON.stringify({
          user_id: 2
        })
      });
      assertEqual(res.status, 404, 'Status should be 404 for not found post');
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bài viết không tồn tại trong hệ thống!');
    });

    // -------------------------------------------------------------
    // GROUP 5: POST DETAIL & VOTING - GET /api/posts/:post_id, POST /api/posts/:post_id/vote
    // -------------------------------------------------------------
    console.log('\n[Group 5: Post Detail & Voting]');

    await runTest('5.1. GET /api/posts/:post_id?user_id=2 returns full post detail (200)', async () => {
      const res = await request('/api/posts/1?user_id=2');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      const d = res.body.data;
      assertEqual(d.post_id, 1);
      assertEqual(d.comm_id, 1);
      assertEqual(d.community_name, 'HCMUT Community');
      assertEqual(d.forum_name, 'Hỏi đáp học tập');
      assertEqual(d.user_id, 1);
      assertEqual(d.author_username, 'mai.dang');
      assert(typeof d.author_fullname === 'string' && d.author_fullname.length > 0, 'author_fullname present');
      assertEqual(d.discussion_item_id, 101);
      assertEqual(JSON.stringify(d.tags), JSON.stringify(['Database', 'Algorithm']));
      assertEqual(JSON.stringify(d.tag_ids), JSON.stringify([1, 2]));
      assertEqual(d.upvotes, 2);
      assertEqual(d.downvotes, 0);
      assertEqual(d.votes_count, 2);
      assertEqual(d.user_vote, 1);
      assertEqual(d.comments_count, 1);
      assertEqual(d.edit_count, 2);
    });

    await runTest('5.2. GET /api/posts/:post_id without user_id returns user_vote = 0 (200)', async () => {
      const res = await request('/api/posts/1');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.post_id, 1);
      assertEqual(res.body.data.user_vote, 0);
    });

    await runTest('5.3. GET /api/posts/:post_id returns 404 when post does not exist', async () => {
      const res = await request('/api/posts/999');
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bài viết không tồn tại trong hệ thống!');
    });

    await runTest('5.4. GET /api/posts/:post_id rejects invalid post_id (400)', async () => {
      const res = await request('/api/posts/abc');
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid path param: post_id');
    });

    await runTest('5.5. POST /api/posts/:post_id/vote adds new upvote (direction = 1 -> 200)', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 5, direction: 1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.post_id, 1);
      assertEqual(res.body.data.user_id, 5);
      assertEqual(res.body.data.user_vote, 1);
      assertEqual(res.body.data.upvotes, 3);
      assertEqual(res.body.data.downvotes, 0);
      assertEqual(res.body.data.votes_count, 3);
    });

    await runTest('5.6. POST /api/posts/:post_id/vote toggles off existing upvote when direction = 1 again (200)', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_vote, 0);
      assertEqual(res.body.data.upvotes, 1);
      assertEqual(res.body.data.downvotes, 0);
      assertEqual(res.body.data.votes_count, 1);
    });

    await runTest('5.7. POST /api/posts/:post_id/vote switches upvote to downvote (direction = -1 -> 200)', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: -1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_vote, -1);
      assertEqual(res.body.data.upvotes, 1);
      assertEqual(res.body.data.downvotes, 1);
      assertEqual(res.body.data.votes_count, 0);
    });

    await runTest('5.8. POST /api/posts/:post_id/vote removes vote when direction = 0 (200)', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 0 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_vote, 0);
      assertEqual(res.body.data.upvotes, 1);
      assertEqual(res.body.data.downvotes, 0);
      assertEqual(res.body.data.votes_count, 1);
    });

    await runTest('5.9. POST /api/posts/:post_id/vote rejects invalid direction (400)', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 2 })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid field: direction must be 1, -1, or 0');
    });

    await runTest('5.10. POST /api/posts/:post_id/vote rejects missing user_id (400)', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ direction: 1 })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing or invalid required field: user_id');
    });

    await runTest('5.11. POST /api/posts/:post_id/vote returns 404 when user does not exist', async () => {
      const res = await request('/api/posts/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 9999, direction: 1 })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Người dùng không tồn tại trong hệ thống!');
    });

    await runTest('5.12. POST /api/posts/:post_id/vote returns 404 when post does not exist', async () => {
      const res = await request('/api/posts/999/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 1 })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bài viết không tồn tại trong hệ thống!');
    });

    // -------------------------------------------------------------
    // GROUP 6: POST COMMENTS - GET & POST /api/posts/:post_id/comments
    // -------------------------------------------------------------
    console.log('\n[Group 6: Post Comments]');

    await runTest('6.1. GET /api/posts/14/comments returns 2 comments for post 14 (200)', async () => {
      const res = await request('/api/posts/14/comments');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assert(Array.isArray(res.body.data), 'data should be array');
      assertEqual(res.body.data.length, 2);
      const first = res.body.data[0];
      assertEqual(first.post_id, 14);
      assertEqual(first.comment_id, 1);
      assertEqual(first.user_id, 5);
      assertEqual(first.author_username, 'huy.pham');
      assertEqual(first.parent_id, null);
      assertEqual(first.discussion_item_id, 233);
      assertEqual(first.upvotes, 1);
      assertEqual(first.downvotes, 0);
      assertEqual(first.edit_count, 1);
    });

    await runTest('6.2. GET /api/posts/:post_id/comments returns 404 when post does not exist', async () => {
      const res = await request('/api/posts/999/comments');
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bài viết không tồn tại trong hệ thống!');
    });

    await runTest('6.3. GET /api/posts/:post_id/comments rejects invalid post_id (400)', async () => {
      const res = await request('/api/posts/abc/comments');
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid path param: post_id');
    });

    await runTest('6.4. POST /api/posts/14/comments creates root comment for community member (201)', async () => {
      const res = await request('/api/posts/14/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 5,
          content: 'Mình cũng mới ghé quán hôm qua, rất đáng thử!'
        })
      });
      assertEqual(res.status, 201);
      assertEqual(res.body.success, true);
      const c = res.body.data;
      assertEqual(c.post_id, 14);
      assertEqual(c.comment_id, 3);
      assertEqual(c.content, 'Mình cũng mới ghé quán hôm qua, rất đáng thử!');
      assertEqual(c.user_id, 5);
      assertEqual(c.parent_id, null);
      assert(typeof c.discussion_item_id === 'number', 'discussion_item_id should be number');
      assertEqual(c.author_username, 'huy.pham');
      assert(typeof c.author_fullname === 'string' && c.author_fullname.length > 0);
      assertEqual(c.upvotes, 0);
      assertEqual(c.downvotes, 0);
      assertEqual(c.edit_count, 0);
    });

    await runTest('6.5. POST /api/posts/14/comments creates reply comment with valid parent_id (201)', async () => {
      const res = await request('/api/posts/14/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 4,
          content: 'Cảm ơn bạn đã review nha!',
          parent_id: 1
        })
      });
      assertEqual(res.status, 201);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.post_id, 14);
      assertEqual(res.body.data.comment_id, 3);
      assertEqual(res.body.data.parent_id, 1);
      assertEqual(res.body.data.user_id, 4);
      assertEqual(res.body.data.author_username, 'anh.tran');
    });

    await runTest('6.6. POST /api/posts/14/comments rejects empty/whitespace content (400)', async () => {
      const res = await request('/api/posts/14/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 5,
          content: '   '
        })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Missing or invalid required field: content');
    });

    await runTest('6.7. POST /api/posts/14/comments rejects invalid parent_id (400)', async () => {
      const res = await request('/api/posts/14/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 5,
          content: 'Reply test',
          parent_id: 'abc'
        })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid field: parent_id');
    });

    await runTest('6.8. POST /api/posts/1/comments rejects non-student user_id=11 (422)', async () => {
      const res = await request('/api/posts/1/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 11,
          content: 'Admin không phải sinh viên'
        })
      });
      assertEqual(res.status, 422);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Từ chối quyền: Người dùng không tồn tại hoặc không phải là sinh viên!');
    });

    await runTest('6.9. POST /api/posts/1/comments rejects non-member student user_id=9 (RBNN 7 -> 422)', async () => {
      const res = await request('/api/posts/1/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 9,
          content: 'Chưa tham gia cộng đồng HCMUT'
        })
      });
      assertEqual(res.status, 422);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể bình luận (RBNN 7)!');
    });

    await runTest('6.10. POST /api/posts/14/comments returns 404 when parent_id does not exist in post', async () => {
      const res = await request('/api/posts/14/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 5,
          content: 'Trả lời bình luận không tồn tại',
          parent_id: 999
        })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bình luận cha không tồn tại trong bài viết này!');
    });

    await runTest('6.11. POST /api/posts/999/comments returns 404 when post does not exist', async () => {
      const res = await request('/api/posts/999/comments', {
        method: 'POST',
        body: JSON.stringify({
          user_id: 5,
          content: 'Bình luận bài không tồn tại'
        })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bài viết không tồn tại trong hệ thống!');
    });

    await runTest('6.12. GET /api/posts/14/comments?user_id=6 returns user_vote and votes_count (200)', async () => {
      const res = await request('/api/posts/14/comments?user_id=6');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.length, 2);
      assertEqual(res.body.data[0].votes_count, 1);
      assertEqual(res.body.data[0].user_vote, 1);
      assertEqual(res.body.data[1].votes_count, 0);
      assertEqual(res.body.data[1].user_vote, 0);
    });

    await runTest('6.13. POST /api/posts/14/comments/1/vote adds new upvote (direction = 1 -> 200)', async () => {
      const res = await request('/api/posts/14/comments/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 5, direction: 1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.post_id, 14);
      assertEqual(res.body.data.comment_id, 1);
      assertEqual(res.body.data.user_id, 5);
      assertEqual(res.body.data.user_vote, 1);
      assertEqual(res.body.data.upvotes, 2);
      assertEqual(res.body.data.downvotes, 0);
      assertEqual(res.body.data.votes_count, 2);
    });

    await runTest('6.14. POST /api/posts/14/comments/1/vote toggles off existing upvote (200)', async () => {
      const res = await request('/api/posts/14/comments/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 6, direction: 1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_vote, 0);
      assertEqual(res.body.data.upvotes, 0);
      assertEqual(res.body.data.downvotes, 0);
      assertEqual(res.body.data.votes_count, 0);
    });

    await runTest('6.15. POST /api/posts/14/comments/1/vote switches upvote to downvote (direction = -1 -> 200)', async () => {
      const res = await request('/api/posts/14/comments/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 6, direction: -1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.user_vote, -1);
      assertEqual(res.body.data.upvotes, 0);
      assertEqual(res.body.data.downvotes, 1);
      assertEqual(res.body.data.votes_count, -1);
    });

    await runTest('6.16. POST /api/posts/14/comments/1/vote rejects invalid direction (400)', async () => {
      const res = await request('/api/posts/14/comments/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 2 })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid field: direction must be 1, -1, or 0');
    });

    await runTest('6.17. POST /api/posts/14/comments/abc/vote rejects invalid comment_id (400)', async () => {
      const res = await request('/api/posts/14/comments/abc/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 1 })
      });
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Invalid path param: comment_id');
    });

    await runTest('6.18. POST /api/posts/14/comments/999/vote returns 404 when comment does not exist', async () => {
      const res = await request('/api/posts/14/comments/999/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 1 })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Bình luận không tồn tại trong bài viết này!');
    });

    await runTest('6.19. POST /api/posts/14/comments/1/vote returns 404 when user does not exist', async () => {
      const res = await request('/api/posts/14/comments/1/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 9999, direction: 1 })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
      assertEqual(res.body.error, 'Người dùng không tồn tại trong hệ thống!');
    });

    // -------------------------------------------------------------
    // GROUP 7: NOTIFICATIONS & SUBSCRIPTIONS
    // -------------------------------------------------------------
    console.log('\n[Group 7: Notifications & Subscriptions Endpoints]');

    await runTest('7.1. GET /api/notifications?user_id=1 returns notifications, unread_count, and target', async () => {
      const res = await request('/api/notifications?user_id=1');
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.unread_count, 2);
      assertEqual(res.body.data.length, 3);
      assertEqual(res.body.data[0].target, '/posts/1');
      assertEqual(res.body.data[0].type, 'upvote');
    });

    await runTest('7.2. GET /api/notifications?user_id=1&unread_only=true filters unread items', async () => {
      const res = await request('/api/notifications?user_id=1&unread_only=true');
      assertEqual(res.status, 200);
      assertEqual(res.body.data.length, 2);
      assertEqual(res.body.unread_count, 2);
      assert(res.body.data.every((n) => n.read_status === false), 'All returned items should be unread');
    });

    await runTest('7.3. GET /api/notifications rejects missing user_id (400)', async () => {
      const res = await request('/api/notifications');
      assertEqual(res.status, 400);
      assertEqual(res.body.success, false);
    });

    await runTest('7.4. PATCH /api/notifications/:id/read marks single notification read and updates unread_count', async () => {
      const res = await request('/api/notifications/2/read', {
        method: 'PATCH',
        body: JSON.stringify({ user_id: 1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.success, true);
      assertEqual(res.body.data.read_status, true);

      const listRes = await request('/api/notifications?user_id=1');
      assertEqual(listRes.body.unread_count, 1);
    });

    await runTest('7.5. PATCH /api/notifications/:id/read returns 404 for wrong owner', async () => {
      const res = await request('/api/notifications/2/read', {
        method: 'PATCH',
        body: JSON.stringify({ user_id: 2 })
      });
      assertEqual(res.status, 404);
      assertEqual(res.body.success, false);
    });

    await runTest('7.6. PATCH /api/notifications/read-all marks all notifications read for user', async () => {
      const res = await request('/api/notifications/read-all', {
        method: 'PATCH',
        body: JSON.stringify({ user_id: 1 })
      });
      assertEqual(res.status, 200);
      assertEqual(res.body.data.updated_count, 2);

      const listRes = await request('/api/notifications?user_id=1');
      assertEqual(listRes.body.unread_count, 0);
    });

    await runTest('7.7. GET /api/subscriptions & POST /api/subscriptions/toggle manage Post and Forum subscriptions', async () => {
      const initialRes = await request('/api/subscriptions?user_id=1');
      assertEqual(initialRes.status, 200);
      assertEqual(initialRes.body.data.length, 2);

      const unsubPost = await request('/api/subscriptions/toggle', {
        method: 'POST',
        body: JSON.stringify({ user_id: 1, discussion_item_id: 101 })
      });
      assertEqual(unsubPost.status, 200);
      assertEqual(unsubPost.body.data.subscribed, false);

      const subPostAgain = await request('/api/subscriptions/toggle', {
        method: 'POST',
        body: JSON.stringify({ user_id: 1, discussion_item_id: 101 })
      });
      assertEqual(subPostAgain.status, 200);
      assertEqual(subPostAgain.body.data.subscribed, true);

      const unsubForum = await request('/api/subscriptions/toggle', {
        method: 'POST',
        body: JSON.stringify({ user_id: 1, comm_id: 1, forum_name: 'Hỏi đáp học tập' })
      });
      assertEqual(unsubForum.status, 200);
      assertEqual(unsubForum.body.data.subscribed, false);
    });

    await runTest('7.8. Auto-notification created on comment, reply, and upvote (and never self-notifies)', async () => {
      // User 4 comments on Post 1 (owned by user 1, subscribed by user 2)
      const commentRes = await request('/api/posts/1/comments', {
        method: 'POST',
        body: JSON.stringify({ user_id: 4, content: 'Thông báo bình luận mới cho bài 1' })
      });
      assertEqual(commentRes.status, 201);

      const u1NotisAfterComment = await request('/api/notifications?user_id=1');
      assert(
        u1NotisAfterComment.body.data.some((n) => n.content.includes('anh.tran đã bình luận bài viết của bạn')),
        'Post author user 1 should receive comment notification'
      );
      const u2NotisAfterComment = await request('/api/notifications?user_id=2');
      assert(
        u2NotisAfterComment.body.data.some((n) => n.content.includes('anh.tran đã bình luận bài viết bạn đang theo dõi')),
        'Subscriber user 2 should receive follower notification'
      );

      // User 4 upvotes Post 14 (owned by user 4 -> self-upvote must NOT notify user 4)
      const selfVoteRes = await request('/api/posts/14/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 4, direction: 1 })
      });
      assertEqual(selfVoteRes.status, 200);
      const u4Notis = await request('/api/notifications?user_id=4');
      assertEqual(u4Notis.body.data.length, 0, 'Self-upvote must not create notification');

      // User 2 upvotes Post 14 (owned by user 4 -> notifies user 4)
      const voteRes = await request('/api/posts/14/vote', {
        method: 'POST',
        body: JSON.stringify({ user_id: 2, direction: 1 })
      });
      assertEqual(voteRes.status, 200);
      const u4NotisAfterVote = await request('/api/notifications?user_id=4');
      assert(
        u4NotisAfterVote.body.data.some((n) => n.content.includes('khanh.tran đã upvote bài viết của bạn')),
        'Post author user 4 should receive upvote notification'
      );
    });

  } finally {
    server.close();
  }

  console.log('\n================================================================');
  console.log(`   TEST SUMMARY: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
  console.log('================================================================');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
})();
