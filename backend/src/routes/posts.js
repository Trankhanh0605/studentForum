const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

/**
 * Parse a strictly positive safe integer from number or digit-only string.
 * @param {unknown} value
 * @returns {number | null}
 */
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
 * Normalize tag_ids into a comma-separated string expected by sp_InsertPost.
 * Rejects empty inputs or arrays containing null/undefined/object/boolean values.
 * @param {unknown} tagIds
 * @returns {string | null}
 */
function normalizeTagIds(tagIds) {
  if (Array.isArray(tagIds)) {
    if (tagIds.length === 0) return null;
    const parts = [];
    for (const item of tagIds) {
      if (
        item === null ||
        item === undefined ||
        typeof item === 'object' ||
        typeof item === 'boolean'
      ) {
        return null;
      }
      const str = String(item).trim();
      if (str !== '') {
        parts.push(str);
      }
    }
    return parts.length > 0 ? parts.join(',') : null;
  }
  if (typeof tagIds === 'string') {
    const trimmed = tagIds.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

/**
 * Detect MySQL SIGNAL SQLSTATE '45000' errors indicating a missing target post.
 * @param {unknown} err
 * @returns {boolean}
 */
function isNotFoundSqlError(err) {
  return (
    Boolean(err) &&
    err.sqlState === '45000' &&
    typeof err.sqlMessage === 'string' &&
    err.sqlMessage.includes('không tồn tại')
  );
}

// [Member 1 - Trần Nguyễn Khánh]
// CRUD Post Stored Procedures (Mục 2.1 & Màn hình 3.1)

/**
 * POST /api/posts
 * Create a new post via sp_InsertPost.
 */
router.post('/', async (req, res, next) => {
  try {
    const { user_id, comm_id, forum_name, content, tag_ids } = req.body || {};

    const userId = parsePositiveInt(user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const commId = parsePositiveInt(comm_id);
    if (!commId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: comm_id'
      });
    }

    if (typeof forum_name !== 'string' || !forum_name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: forum_name'
      });
    }

    if (typeof content !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: content'
      });
    }

    const tagStr = normalizeTagIds(tag_ids);
    if (!tagStr) {
      return res.status(400).json({
        success: false,
        error: 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!'
      });
    }

    const [rows] = await pool.query(
      'CALL sp_InsertPost(?, ?, ?, ?, ?, @new_post_id)',
      [userId, commId, forum_name.trim(), content, tagStr]
    );
    const created = rows?.[0]?.[0];

    return res.status(201).json({
      success: true,
      data: {
        post_id: created?.post_id ?? null,
        discussion_item_id: created?.discussion_item_id ?? null,
        message: 'Đăng bài viết thành công!'
      }
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/posts/:post_id
 * Update an existing post's content via sp_UpdatePost.
 */
router.put('/:post_id', async (req, res, next) => {
  try {
    const postId = parsePositiveInt(req.params.post_id);
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: post_id'
      });
    }

    const { user_id, new_content } = req.body || {};

    const userId = parsePositiveInt(user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    if (typeof new_content !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: new_content'
      });
    }

    const [rows] = await pool.query(
      'CALL sp_UpdatePost(?, ?, ?)',
      [postId, userId, new_content]
    );
    const updated = rows?.[0]?.[0];

    return res.json({
      success: true,
      data: {
        post_id: updated?.post_id ?? postId,
        edit_count: updated?.edit_count ?? null,
        message: 'Chỉnh sửa bài viết thành công!'
      }
    });
  } catch (err) {
    if (isNotFoundSqlError(err)) {
      return res.status(404).json({ success: false, error: err.sqlMessage });
    }
    return next(err);
  }
});

/**
 * DELETE /api/posts/:post_id
 * Delete a post and its discussion tree via sp_DeletePost.
 */
router.delete('/:post_id', async (req, res, next) => {
  try {
    const postId = parsePositiveInt(req.params.post_id);
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: post_id'
      });
    }

    const rawUserId = req.body?.user_id ?? req.query?.user_id;
    const userId = parsePositiveInt(rawUserId);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const [rows] = await pool.query(
      'CALL sp_DeletePost(?, ?)',
      [postId, userId]
    );
    const deleted = rows?.[0]?.[0];

    return res.json({
      success: true,
      data: {
        deleted_post_id: deleted?.deleted_post_id ?? postId,
        message: 'Xóa bài viết và dọn dẹp thảo luận thành công!'
      }
    });
  } catch (err) {
    if (isNotFoundSqlError(err)) {
      return res.status(404).json({ success: false, error: err.sqlMessage });
    }
    return next(err);
  }
});

module.exports = router;
