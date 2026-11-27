const express = require('express');
const crypto = require('crypto');
const { pool } = require('../config/db');

const router = express.Router();

/**
 * Hash password using SHA-256 algorithm to match MySQL SHA2(..., 256).
 * @param {string} password
 * @returns {string} 64-char hex string
 */
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * Check if email suffix matches the university domain (RBNN 1).
 * Matches both @domain (e.g. user@hcmut.edu.vn) and .domain (e.g. user@cse.hcmut.edu.vn).
 * @param {string} email
 * @param {string} domain
 * @returns {boolean}
 */
function matchesEmailDomain(email, domain) {
  if (!email || !domain) return false;
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedDomain = domain.trim().toLowerCase();
  return (
    normalizedEmail.endsWith('@' + normalizedDomain) ||
    normalizedEmail.endsWith('.' + normalizedDomain)
  );
}

// [Member 1 - Trần Nguyễn Khánh]
// Student Authentication (RBNN 1 Email Domain & RBNN 4 Age Verification)
// - POST /register
// - POST /login

/**
 * POST /api/auth/register
 * Register a new student account with RBNN 1 and RBNN 4 checks wrapped in a transaction.
 */
router.post('/register', async (req, res, next) => {
  try {
    const {
      username,
      email,
      password,
      fname,
      mname,
      lname,
      date_of_birth,
      gender,
      uni_id,
      program
    } = req.body || {};

    // Validate required fields
    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ success: false, error: 'Missing required field: username' });
    }
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Missing required field: email' });
    }
    if (!password || typeof password !== 'string' || !password.trim()) {
      return res.status(400).json({ success: false, error: 'Missing required field: password' });
    }
    if (!fname || typeof fname !== 'string' || !fname.trim()) {
      return res.status(400).json({ success: false, error: 'Missing required field: fname' });
    }
    if (!lname || typeof lname !== 'string' || !lname.trim()) {
      return res.status(400).json({ success: false, error: 'Missing required field: lname' });
    }
    if (!date_of_birth || typeof date_of_birth !== 'string' || !date_of_birth.trim()) {
      return res.status(400).json({ success: false, error: 'Missing required field: date_of_birth' });
    }
    if (!gender || (gender !== 'M' && gender !== 'F')) {
      return res.status(400).json({ success: false, error: 'Missing required field: gender' });
    }
    if (uni_id === undefined || uni_id === null || uni_id === '') {
      return res.status(400).json({ success: false, error: 'Missing required field: uni_id' });
    }

    const parsedUniId = Number(uni_id);
    if (!Number.isInteger(parsedUniId) || parsedUniId <= 0) {
      return res.status(400).json({ success: false, error: 'Missing required field: uni_id' });
    }

    // RBNN 4: date_of_birth <= '2008-10-09' (>= 18 tuổi tính đến 09/10/2026)
    const dobStr = date_of_birth.trim();
    if (dobStr > '2008-10-09') {
      return res.status(422).json({
        success: false,
        error: 'Lỗi đăng ký: Sinh viên phải từ 18 tuổi trở lên tính đến ngày 09/10/2026 (RBNN 4)!'
      });
    }

    // RBNN 1: Truy vấn University theo uni_id, lấy email_domain
    const [unis] = await pool.query(
      'SELECT email_domain FROM University WHERE uni_id = ?',
      [parsedUniId]
    );

    if (!unis || unis.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Trường đại học không tồn tại trong hệ thống.'
      });
    }

    const { email_domain } = unis[0];
    if (!matchesEmailDomain(email, email_domain)) {
      return res.status(422).json({
        success: false,
        error: 'Lỗi đăng ký: Email phải thuộc tên miền của trường đại học bạn đã chọn (RBNN 1)!'
      });
    }

    // Transaction: INSERT INTO AppUser then INSERT INTO Student
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const passwordHash = hashPassword(password);
      const [userResult] = await conn.query(
        `INSERT INTO AppUser (username, email, lname, mname, fname, date_of_birth, gender, password_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          username.trim(),
          email.trim().toLowerCase(),
          lname.trim(),
          mname && typeof mname === 'string' && mname.trim() ? mname.trim() : null,
          fname.trim(),
          dobStr,
          gender,
          passwordHash
        ]
      );

      const newUserId = userResult.insertId;

      await conn.query(
        `INSERT INTO Student (user_id, program, uni_id) VALUES (?, ?, ?)`,
        [
          newUserId,
          program && typeof program === 'string' && program.trim() ? program.trim() : null,
          parsedUniId
        ]
      );

      await conn.commit();

      return res.status(201).json({
        success: true,
        data: {
          user_id: newUserId,
          username: username.trim(),
          role: 'STUDENT'
        }
      });
    } catch (err) {
      await conn.rollback();
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          error: 'Username or email already exists'
        });
      }
      return next(err);
    } finally {
      if (conn && typeof conn.release === 'function') {
        conn.release();
      }
    }
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Authenticates user credentials and resolves role / roles / uni_id hierarchy.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: email'
      });
    }
    if (!password || typeof password !== 'string' || !password.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: password'
      });
    }

    const passwordHash = hashPassword(password);
    const [users] = await pool.query(
      `SELECT id, username, email, fname, mname, lname, password_hash
       FROM AppUser
       WHERE email = ?`,
      [email.trim().toLowerCase()]
    );

    if (!users || users.length === 0 || users[0].password_hash !== passwordHash) {
      return res.status(401).json({
        success: false,
        error: 'Email hoặc mật khẩu không đúng.'
      });
    }

    const user = users[0];

    // Query CommunityAdmin and Student to determine roles and uni_id
    const [studentRows] = await pool.query(
      'SELECT uni_id, program FROM Student WHERE user_id = ?',
      [user.id]
    );

    const [adminRows] = await pool.query(
      `SELECT ca.community_id, c.uni_id
       FROM CommunityAdmin ca
       LEFT JOIN Community c ON ca.community_id = c.id
       WHERE ca.user_id = ?`,
      [user.id]
    );

    const roles = [];
    if (studentRows && studentRows.length > 0) {
      roles.push('STUDENT');
    }
    if (adminRows && adminRows.length > 0) {
      roles.push('COMMUNITY_ADMIN');
    }

    // Role priority: COMMUNITY_ADMIN if present, else STUDENT
    let primaryRole = 'STUDENT';
    if (adminRows && adminRows.length > 0) {
      primaryRole = 'COMMUNITY_ADMIN';
    } else if (studentRows && studentRows.length > 0) {
      primaryRole = 'STUDENT';
    }

    // Resolve uni_id
    let resolvedUniId = null;
    if (studentRows && studentRows.length > 0) {
      resolvedUniId = studentRows[0].uni_id;
    } else if (adminRows && adminRows.length > 0) {
      resolvedUniId = adminRows[0].uni_id ?? null;
    }

    return res.status(200).json({
      success: true,
      data: {
        user_id: user.id,
        username: user.username,
        fname: user.fname,
        lname: user.lname,
        role: primaryRole,
        roles,
        uni_id: resolvedUniId
      }
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
