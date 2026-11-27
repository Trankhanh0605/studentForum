/**
 * Automated Test Suite for Member 1 - Trần Nguyễn Khánh
 * Covers endpoints:
 * - auth.js: POST /api/auth/register, POST /api/auth/login
 * - meta.js: GET /api/tags, GET /api/communities, GET /api/communities/:comm_id/forums
 * - posts.js: POST /api/posts, PUT /api/posts/:post_id, DELETE /api/posts/:post_id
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

const mockForums = [
  { comm_id: 1, forum_name: 'Hỏi đáp học tập', description: 'Diễn đàn hỏi đáp các vấn đề học tập', creation_date: '2026-08-20T10:00:00' },
  { comm_id: 1, forum_name: 'Góc giải trí', description: 'Chia sẻ tin tức, giải trí', creation_date: '2026-08-21T08:00:00' },
  { comm_id: 2, forum_name: 'HUTECH Chung', description: 'Góc thảo luận chung HUTECH', creation_date: '2026-08-22T08:00:00' }
];

const mockTags = [
  { tag_id: 1, tag_name: 'Database', description: 'Chủ đề cơ sở dữ liệu' },
  { tag_id: 2, tag_name: 'Algorithm', description: 'Giải thuật và lập trình' },
  { tag_id: 3, tag_name: 'Network', description: 'Mạng máy tính' }
];

const mockUsers = [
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
  { user_id: 2, uni_id: 1, program: 'Chính quy' },
  { user_id: 9, uni_id: 4, program: 'Chính quy' }
];

const mockCommunityAdmins = [
  { user_id: 9, community_id: 4, uni_id: 4 },
  { user_id: 11, community_id: 1, uni_id: 1 }
];

let nextUserId = 100;
let customQueryOverride = null;
let customConnOverride = null;

function handleMockQuery(sql, params = []) {
  const normalizedSql = sql.trim().replace(/\s+/g, ' ');

  // 1. University by uni_id
  if (normalizedSql.includes('FROM University WHERE uni_id = ?')) {
    const uni = mockUniversities.find((u) => u.uni_id === params[0]);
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

  // 4. AppUser by email
  if (normalizedSql.includes('FROM AppUser WHERE email = ?')) {
    const emailToFind = String(params[0] || '').toLowerCase();
    const user = mockUsers.find((u) => u.email.toLowerCase() === emailToFind);
    return user ? [[user]] : [[]];
  }

  // 5. Student by user_id
  if (normalizedSql.includes('FROM Student WHERE user_id = ?')) {
    const stu = mockStudents.find((s) => s.user_id === params[0]);
    return stu ? [[stu]] : [[]];
  }

  // 6. CommunityAdmin by user_id
  if (normalizedSql.includes('FROM CommunityAdmin ca') && normalizedSql.includes('WHERE ca.user_id = ?')) {
    const admin = mockCommunityAdmins.find((a) => a.user_id === params[0]);
    return admin ? [[{ community_id: admin.community_id, uni_id: admin.uni_id }]] : [[]];
  }

  // 7. Tags
  if (normalizedSql.includes('FROM Tag ORDER BY tag_id ASC')) {
    return [mockTags];
  }

  // 8. Communities
  if (normalizedSql.includes('FROM Community')) {
    if (params.length > 0) {
      return [mockCommunities.filter((c) => c.uni_id === params[0])];
    }
    return [mockCommunities];
  }

  // 9. Forums
  if (normalizedSql.includes('FROM Forum WHERE comm_id = ?')) {
    return [mockForums.filter((f) => f.comm_id === params[0])];
  }

  // 10. Posts CRUD Stored Procedures
  if (normalizedSql.includes('sp_InsertPost')) {
    return [[[{ post_id: 101, discussion_item_id: 201 }]]];
  }
  if (normalizedSql.includes('sp_UpdatePost')) {
    return [[[{ post_id: params[0], edit_count: 1 }]]];
  }
  if (normalizedSql.includes('sp_DeletePost')) {
    return [[[{ deleted_post_id: params[0] }]]];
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
  // Reset overrides before each test
  customQueryOverride = null;
  customConnOverride = null;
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
