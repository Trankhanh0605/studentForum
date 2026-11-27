const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

// [Member 1 - Trần Nguyễn Khánh]
// Metadata Endpoints for UI Dropdowns & Selects (Màn hình 3.1 & 3.2)
// - GET /tags
// - POST /tags
// - GET /communities
// - GET /communities/:comm_id/forums
// - POST /communities/:comm_id/forums
// - GET /communities/:comm_id/members
// - POST /communities/:comm_id/join
// - DELETE /communities/:comm_id/leave

function parsePositiveInt(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

/**
 * GET /api/tags
 * Returns all tags ordered by tag_id ASC
 */
router.get('/tags', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT tag_id, tag_name, description FROM Tag ORDER BY tag_id ASC;'
    );
    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/tags
 * Idempotently creates a new tag (or returns the existing one by case-insensitive name).
 */
router.post('/tags', async (req, res, next) => {
  try {
    const { tag_name, description } = req.body || {};

    if (typeof tag_name !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Tên tag phải có độ dài từ 2 đến 50 ký tự!'
      });
    }

    const cleanName = tag_name.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2 || cleanName.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Tên tag phải có độ dài từ 2 đến 50 ký tự!'
      });
    }

    const cleanDesc =
      typeof description === 'string' && description.trim() ? description.trim() : null;

    const [existing] = await pool.query(
      'SELECT tag_id, tag_name, description FROM Tag WHERE LOWER(tag_name) = LOWER(?) LIMIT 1;',
      [cleanName]
    );
    if (existing && existing.length > 0) {
      return res.status(200).json({
        success: true,
        data: { ...existing[0], created: false }
      });
    }

    try {
      const [result] = await pool.query(
        'INSERT INTO Tag (tag_name, description) VALUES (?, ?);',
        [cleanName, cleanDesc]
      );
      return res.status(201).json({
        success: true,
        data: {
          tag_id: result.insertId,
          tag_name: cleanName,
          description: cleanDesc,
          created: true
        }
      });
    } catch (insertErr) {
      if (insertErr.code === 'ER_DUP_ENTRY') {
        const [dupRows] = await pool.query(
          'SELECT tag_id, tag_name, description FROM Tag WHERE tag_name = ? LIMIT 1;',
          [cleanName]
        );
        if (dupRows && dupRows.length > 0) {
          return res.status(200).json({
            success: true,
            data: { ...dupRows[0], created: false }
          });
        }
      }
      throw insertErr;
    }
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/communities
 * Returns all communities ordered by id ASC (with optional uni_id query filter)
 */
router.get('/communities', async (req, res, next) => {
  try {
    const { uni_id } = req.query;
    let sql = 'SELECT id AS comm_id, com_name, com_description, creation_date, num_participants, uni_id FROM Community';
    const params = [];
    if (uni_id !== undefined && uni_id !== null && String(uni_id).trim() !== '') {
      sql += ' WHERE uni_id = ?';
      params.push(Number(uni_id));
    }
    sql += ' ORDER BY id ASC;';

    try {
      const [rows] = await pool.query(sql, params);
      return res.status(200).json({
        success: true,
        data: rows
      });
    } catch (dbErr) {
      // Fallback if num_participants column is not physically in the table
      if (
        dbErr.code === 'ER_BAD_FIELD_ERROR' ||
        (dbErr.message && dbErr.message.includes('num_participants'))
      ) {
        let fallbackSql =
          'SELECT id AS comm_id, com_name, com_description, creation_date, (SELECT COUNT(*) FROM MemberOf WHERE comm_id = Community.id) AS num_participants, uni_id FROM Community';
        if (params.length > 0) {
          fallbackSql += ' WHERE uni_id = ?';
        }
        fallbackSql += ' ORDER BY id ASC;';
        const [rows] = await pool.query(fallbackSql, params);
        return res.status(200).json({
          success: true,
          data: rows
        });
      }
      throw dbErr;
    }
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/communities/:comm_id/forums
 * Returns all forums within a community ordered by forum_name ASC
 */
router.get('/communities/:comm_id/forums', async (req, res, next) => {
  try {
    const commId = Number(req.params.comm_id);
    if (!Number.isInteger(commId) || commId <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: comm_id'
      });
    }

    const [rows] = await pool.query(
      'SELECT comm_id, forum_name, description, creation_date FROM Forum WHERE comm_id = ? ORDER BY forum_name ASC;',
      [commId]
    );

    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/communities/:comm_id/members
 * Returns members of a community from MemberOf joined with AppUser & Student.
 */
router.get('/communities/:comm_id/members', async (req, res, next) => {
  try {
    const commId = parsePositiveInt(req.params.comm_id);
    if (!commId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: comm_id'
      });
    }

    const [communities] = await pool.query(
      'SELECT id FROM Community WHERE id = ?',
      [commId]
    );
    if (!communities || communities.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Cộng đồng không tồn tại.'
      });
    }

    const [rows] = await pool.query(
      `SELECT m.user_id, u.username, u.fname, u.mname, u.lname, s.uni_id
         FROM MemberOf m
         JOIN AppUser u ON u.id = m.user_id
         LEFT JOIN Student s ON s.user_id = m.user_id
        WHERE m.comm_id = ?
        ORDER BY m.user_id ASC;`,
      [commId]
    );

    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/communities/:comm_id/join
 * Adds a student to MemberOf for the given community.
 */
router.post('/communities/:comm_id/join', async (req, res, next) => {
  try {
    const commId = parsePositiveInt(req.params.comm_id);
    if (!commId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: comm_id'
      });
    }

    const userId = parsePositiveInt(req.body?.user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const [communities] = await pool.query(
      'SELECT id FROM Community WHERE id = ?',
      [commId]
    );
    if (!communities || communities.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Cộng đồng không tồn tại.'
      });
    }

    const [students] = await pool.query(
      'SELECT user_id FROM Student WHERE user_id = ?',
      [userId]
    );
    if (!students || students.length === 0) {
      return res.status(422).json({
        success: false,
        error: 'Chỉ tài khoản sinh viên mới có thể tham gia cộng đồng.'
      });
    }

    await pool.query(
      'INSERT IGNORE INTO MemberOf (user_id, comm_id) VALUES (?, ?)',
      [userId, commId]
    );

    return res.status(201).json({
      success: true,
      data: {
        comm_id: commId,
        user_id: userId,
        joined: true,
        message: 'Tham gia cộng đồng thành công!'
      }
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/communities/:comm_id/leave
 * Removes a student from MemberOf for the given community.
 */
router.delete('/communities/:comm_id/leave', async (req, res, next) => {
  try {
    const commId = parsePositiveInt(req.params.comm_id);
    if (!commId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: comm_id'
      });
    }

    const userId = parsePositiveInt(req.body?.user_id ?? req.query?.user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const [communities] = await pool.query(
      'SELECT id FROM Community WHERE id = ?',
      [commId]
    );
    if (!communities || communities.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Cộng đồng không tồn tại.'
      });
    }

    await pool.query(
      'DELETE FROM MemberOf WHERE user_id = ? AND comm_id = ?',
      [userId, commId]
    );

    return res.status(200).json({
      success: true,
      data: {
        comm_id: commId,
        user_id: userId,
        left: true,
        message: 'Rời khỏi cộng đồng thành công!'
      }
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/communities/:comm_id/forums
 * Creates a new DiscussionItem ('FORUM') + Forum row and assigns proposer to Manage if Student.
 */
router.post('/communities/:comm_id/forums', async (req, res, next) => {
  try {
    const commId = parsePositiveInt(req.params.comm_id);
    if (!commId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: comm_id'
      });
    }

    const { forum_name, description, proposer_user_id, proposer_username } = req.body || {};
    const trimmedName = typeof forum_name === 'string' ? forum_name.trim() : '';
    if (trimmedName.length < 3 || trimmedName.length > 150) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: forum_name'
      });
    }

    const trimmedDesc =
      typeof description === 'string' && description.trim() ? description.trim() : null;

    const [communities] = await pool.query(
      'SELECT id FROM Community WHERE id = ?',
      [commId]
    );
    if (!communities || communities.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Cộng đồng không tồn tại.'
      });
    }

    const [existing] = await pool.query(
      'SELECT forum_name FROM Forum WHERE comm_id = ? AND forum_name = ?',
      [commId, trimmedName]
    );
    if (existing && existing.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Diễn đàn này đã tồn tại trong cộng đồng.'
      });
    }

    let studentUserId = null;
    const proposerId = parsePositiveInt(proposer_user_id);
    if (proposerId) {
      const [stuRows] = await pool.query(
        'SELECT user_id FROM Student WHERE user_id = ?',
        [proposerId]
      );
      if (stuRows && stuRows.length > 0) {
        studentUserId = stuRows[0].user_id;
      }
    } else if (typeof proposer_username === 'string' && proposer_username.trim()) {
      const [stuRows] = await pool.query(
        `SELECT s.user_id
           FROM Student s
           JOIN AppUser u ON u.id = s.user_id
          WHERE u.username = ?`,
        [proposer_username.trim()]
      );
      if (stuRows && stuRows.length > 0) {
        studentUserId = stuRows[0].user_id;
      }
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [diResult] = await conn.query(
        "INSERT INTO DiscussionItem (type) VALUES ('FORUM')"
      );
      const discussionItemId = diResult.insertId;

      await conn.query(
        'INSERT INTO Forum (comm_id, forum_name, description, discussion_item_id) VALUES (?, ?, ?, ?)',
        [commId, trimmedName, trimmedDesc, discussionItemId]
      );

      if (studentUserId) {
        await conn.query(
          'INSERT IGNORE INTO Manage (user_id, comm_id, forum_name) VALUES (?, ?, ?)',
          [studentUserId, commId, trimmedName]
        );
      }

      await conn.commit();

      return res.status(201).json({
        success: true,
        data: {
          comm_id: commId,
          forum_name: trimmedName,
          description: trimmedDesc,
          discussion_item_id: discussionItemId,
          manager_user_id: studentUserId,
          message: 'Tạo diễn đàn mới thành công!'
        }
      });
    } catch (err) {
      await conn.rollback();
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          error: 'Diễn đàn này đã tồn tại trong cộng đồng.'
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

module.exports = router;
