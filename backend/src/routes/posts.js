const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const {
  notifyNewPost,
  notifyPostEdited,
  notifyPostUpvoted,
  notifyCommentUpvoted,
  notifyNewComment
} = require('../services/notificationHelper');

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
 * Parse a vote direction strictly from 1, -1, or 0 (number or numeric string).
 * @param {unknown} value
 * @returns {1 | -1 | 0 | null}
 */
function parseVoteDirection(value) {
  if (typeof value === 'number') {
    return value === 1 || value === -1 || value === 0 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '1') return 1;
    if (trimmed === '-1') return -1;
    if (trimmed === '0') return 0;
  }
  return null;
}

/**
 * Build display full name from AppUser name parts.
 * @param {{ lname?: string | null, mname?: string | null, fname?: string | null }} row
 * @returns {string}
 */
function buildFullName(row) {
  return [row?.lname, row?.mname, row?.fname]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(' ');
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

    try {
      await notifyNewPost({
        actorUserId: userId,
        commId,
        forumName: forum_name.trim(),
        postDiscussionItemId: created?.discussion_item_id
      });
    } catch (notiErr) {
      console.error('[Notification] notifyNewPost failed:', notiErr.message);
    }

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

    try {
      await notifyPostEdited({ actorUserId: userId, postId });
    } catch (notiErr) {
      console.error('[Notification] notifyPostEdited failed:', notiErr.message);
    }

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

/**
 * Toggle, switch, or remove a vote on a DiscussionItem in the Votes table.
 * @param {number} userId
 * @param {number} discussionItemId
 * @param {1 | -1 | 0} parsedDirection
 * @returns {Promise<{ user_vote: number, upvotes: number, downvotes: number, votes_count: number }>}
 */
async function applyVoteToggle(userId, discussionItemId, parsedDirection) {
  const [existingVotes] = await pool.query(
    'SELECT upvote FROM Votes WHERE user_id = ? AND discussion_item_id = ?',
    [userId, discussionItemId]
  );
  const existing = existingVotes[0];

  let newUserVote = 0;
  if (
    parsedDirection === 0 ||
    (existing && (Number(existing.upvote) === 1 ? 1 : -1) === parsedDirection)
  ) {
    await pool.query(
      'DELETE FROM Votes WHERE user_id = ? AND discussion_item_id = ?',
      [userId, discussionItemId]
    );
    newUserVote = 0;
  } else if (existing) {
    await pool.query(
      'UPDATE Votes SET upvote = ?, last_vote_date = CURRENT_TIMESTAMP WHERE user_id = ? AND discussion_item_id = ?',
      [parsedDirection === 1 ? 1 : 0, userId, discussionItemId]
    );
    newUserVote = parsedDirection;
  } else {
    await pool.query(
      'INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
      [userId, discussionItemId, parsedDirection === 1 ? 1 : 0]
    );
    newUserVote = parsedDirection;
  }

  const [voteTotals] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN upvote = 1 THEN 1 ELSE 0 END), 0) AS upvotes,
       COALESCE(SUM(CASE WHEN upvote = 0 THEN 1 ELSE 0 END), 0) AS downvotes
     FROM Votes
     WHERE discussion_item_id = ?`,
    [discussionItemId]
  );
  const upvotes = Number(voteTotals[0]?.upvotes ?? 0);
  const downvotes = Number(voteTotals[0]?.downvotes ?? 0);

  return {
    user_vote: newUserVote,
    upvotes,
    downvotes,
    votes_count: upvotes - downvotes
  };
}

/**
 * POST /api/posts/:post_id/vote
 * Toggle or switch an upvote/downvote on a post.
 */
router.post('/:post_id/vote', async (req, res, next) => {
  try {
    const postId = parsePositiveInt(req.params.post_id);
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: post_id'
      });
    }

    const { user_id, direction } = req.body || {};

    const userId = parsePositiveInt(user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const parsedDirection = parseVoteDirection(direction);
    if (parsedDirection === null) {
      return res.status(400).json({
        success: false,
        error: 'Invalid field: direction must be 1, -1, or 0'
      });
    }

    const [postRows] = await pool.query(
      'SELECT id, user_id, discussion_item_id FROM Post WHERE id = ?',
      [postId]
    );
    if (postRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Bài viết không tồn tại trong hệ thống!'
      });
    }
    const postAuthorId = Number(postRows[0].user_id);
    const discussionItemId = Number(postRows[0].discussion_item_id);

    const [userRows] = await pool.query(
      'SELECT id FROM AppUser WHERE id = ?',
      [userId]
    );
    if (userRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Người dùng không tồn tại trong hệ thống!'
      });
    }

    const voteResult = await applyVoteToggle(userId, discussionItemId, parsedDirection);

    if (voteResult.user_vote === 1) {
      try {
        await notifyPostUpvoted({
          actorUserId: userId,
          postAuthorId,
          discussionItemId
        });
      } catch (notiErr) {
        console.error('[Notification] notifyPostUpvoted failed:', notiErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        post_id: postId,
        user_id: userId,
        ...voteResult
      }
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/posts/:post_id/comments/:comment_id/vote
 * Toggle or switch an upvote/downvote on a comment.
 */
router.post('/:post_id/comments/:comment_id/vote', async (req, res, next) => {
  try {
    const postId = parsePositiveInt(req.params.post_id);
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: post_id'
      });
    }

    const commentId = parsePositiveInt(req.params.comment_id);
    if (!commentId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: comment_id'
      });
    }

    const { user_id, direction } = req.body || {};

    const userId = parsePositiveInt(user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const parsedDirection = parseVoteDirection(direction);
    if (parsedDirection === null) {
      return res.status(400).json({
        success: false,
        error: 'Invalid field: direction must be 1, -1, or 0'
      });
    }

    const [commentRows] = await pool.query(
      'SELECT post_id, comment_id, user_id, discussion_item_id FROM Comment WHERE post_id = ? AND comment_id = ?',
      [postId, commentId]
    );
    if (commentRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Bình luận không tồn tại trong bài viết này!'
      });
    }
    const commentAuthorId = Number(commentRows[0].user_id);
    const discussionItemId = Number(commentRows[0].discussion_item_id);

    const [userRows] = await pool.query(
      'SELECT id FROM AppUser WHERE id = ?',
      [userId]
    );
    if (userRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Người dùng không tồn tại trong hệ thống!'
      });
    }

    const voteResult = await applyVoteToggle(userId, discussionItemId, parsedDirection);

    if (voteResult.user_vote === 1) {
      try {
        await notifyCommentUpvoted({
          actorUserId: userId,
          commentAuthorId,
          discussionItemId
        });
      } catch (notiErr) {
        console.error('[Notification] notifyCommentUpvoted failed:', notiErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        post_id: postId,
        comment_id: commentId,
        user_id: userId,
        ...voteResult
      }
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/posts/:post_id/comments
 * List comments of a post with vote counts, optional user_vote, and edit counts.
 */
router.get('/:post_id/comments', async (req, res, next) => {
  try {
    const postId = parsePositiveInt(req.params.post_id);
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: post_id'
      });
    }

    const [postRows] = await pool.query(
      'SELECT id FROM Post WHERE id = ?',
      [postId]
    );
    if (postRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Bài viết không tồn tại trong hệ thống!'
      });
    }

    const [commentRows] = await pool.query(
      `SELECT
         c.post_id,
         c.comment_id,
         c.content,
         c.created_date,
         c.user_id,
         c.parent_id,
         c.discussion_item_id,
         u.username AS author_username,
         u.lname,
         u.mname,
         u.fname,
         COALESCE(SUM(CASE WHEN v.upvote = 1 THEN 1 ELSE 0 END), 0) AS upvotes,
         COALESCE(SUM(CASE WHEN v.upvote = 0 THEN 1 ELSE 0 END), 0) AS downvotes,
         (SELECT COUNT(*) FROM CommentEdit ce WHERE ce.post_id = c.post_id AND ce.comment_id = c.comment_id) AS edit_count
       FROM Comment c
       JOIN AppUser u ON u.id = c.user_id
       LEFT JOIN Votes v ON v.discussion_item_id = c.discussion_item_id
       WHERE c.post_id = ?
       GROUP BY c.post_id, c.comment_id, c.content, c.created_date, c.user_id, c.parent_id, c.discussion_item_id, u.username, u.lname, u.mname, u.fname
       ORDER BY c.created_date ASC, c.comment_id ASC`,
      [postId]
    );

    const queryUserId = parsePositiveInt(req.query?.user_id);
    const userVotesMap = new Map();
    if (queryUserId && commentRows.length > 0) {
      const itemIds = commentRows.map((row) => Number(row.discussion_item_id));
      const placeholders = itemIds.map(() => '?').join(',');
      const [userVoteRows] = await pool.query(
        `SELECT discussion_item_id, upvote
         FROM Votes
         WHERE user_id = ? AND discussion_item_id IN (${placeholders})`,
        [queryUserId, ...itemIds]
      );
      for (const vr of userVoteRows) {
        userVotesMap.set(Number(vr.discussion_item_id), Number(vr.upvote) === 1 ? 1 : -1);
      }
    }

    const mappedRows = commentRows.map((row) => {
      const discussionItemId = Number(row.discussion_item_id);
      const upvotes = Number(row.upvotes);
      const downvotes = Number(row.downvotes);
      return {
        post_id: Number(row.post_id),
        comment_id: Number(row.comment_id),
        content: row.content,
        created_date: row.created_date,
        user_id: Number(row.user_id),
        parent_id: row.parent_id !== null ? Number(row.parent_id) : null,
        discussion_item_id: discussionItemId,
        author_username: row.author_username,
        author_fullname: buildFullName(row),
        upvotes,
        downvotes,
        votes_count: upvotes - downvotes,
        user_vote: userVotesMap.get(discussionItemId) ?? 0,
        edit_count: Number(row.edit_count)
      };
    });

    return res.status(200).json({
      success: true,
      data: mappedRows
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/posts/:post_id/comments
 * Create a comment (or reply) on a post inside a transaction.
 */
router.post('/:post_id/comments', async (req, res, next) => {
  const postId = parsePositiveInt(req.params.post_id);
  if (!postId) {
    return res.status(400).json({
      success: false,
      error: 'Invalid path param: post_id'
    });
  }

  const { user_id, content, parent_id } = req.body || {};

  const userId = parsePositiveInt(user_id);
  if (!userId) {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid required field: user_id'
    });
  }

  if (typeof content !== 'string' || content.trim().length < 1) {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid required field: content'
    });
  }

  let parentId = null;
  if (parent_id !== undefined && parent_id !== null && parent_id !== '') {
    parentId = parsePositiveInt(parent_id);
    if (!parentId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid field: parent_id'
      });
    }
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [postRows] = await conn.query(
      'SELECT id, comm_id, user_id, discussion_item_id FROM Post WHERE id = ? FOR UPDATE',
      [postId]
    );
    if (postRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        error: 'Bài viết không tồn tại trong hệ thống!'
      });
    }
    const postCommId = Number(postRows[0].comm_id);
    const postAuthorId = Number(postRows[0].user_id);
    const postDiscussionItemId = Number(postRows[0].discussion_item_id);

    const [studentRows] = await conn.query(
      'SELECT user_id FROM Student WHERE user_id = ?',
      [userId]
    );
    if (studentRows.length === 0) {
      await conn.rollback();
      return res.status(422).json({
        success: false,
        error: 'Từ chối quyền: Người dùng không tồn tại hoặc không phải là sinh viên!'
      });
    }

    const [memberRows] = await conn.query(
      'SELECT 1 FROM MemberOf WHERE user_id = ? AND comm_id = ?',
      [userId, postCommId]
    );
    if (memberRows.length === 0) {
      await conn.rollback();
      return res.status(422).json({
        success: false,
        error: 'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể bình luận (RBNN 7)!'
      });
    }

    let parentCommentAuthorId = null;
    if (parentId !== null) {
      const [parentRows] = await conn.query(
        'SELECT comment_id, user_id FROM Comment WHERE post_id = ? AND comment_id = ?',
        [postId, parentId]
      );
      if (parentRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({
          success: false,
          error: 'Bình luận cha không tồn tại trong bài viết này!'
        });
      }
      parentCommentAuthorId = Number(parentRows[0].user_id);
    }

    const [discRes] = await conn.query(
      "INSERT INTO DiscussionItem (type) VALUES ('COMMENT')"
    );
    const discussionItemId = discRes.insertId;

    const [maxRows] = await conn.query(
      'SELECT COALESCE(MAX(comment_id), 0) + 1 AS next_id FROM Comment WHERE post_id = ?',
      [postId]
    );
    const nextCommentId = Number(maxRows[0].next_id);

    await conn.query(
      'INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id) VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?)',
      [postId, nextCommentId, content, userId, parentId, discussionItemId]
    );

    const [createdRows] = await conn.query(
      `SELECT
         c.post_id,
         c.comment_id,
         c.content,
         c.created_date,
         c.user_id,
         c.parent_id,
         c.discussion_item_id,
         u.username AS author_username,
         u.lname,
         u.mname,
         u.fname
       FROM Comment c
       JOIN AppUser u ON u.id = c.user_id
       WHERE c.post_id = ? AND c.comment_id = ?`,
      [postId, nextCommentId]
    );

    await conn.commit();

    try {
      await notifyNewComment({
        actorUserId: userId,
        postAuthorId,
        postDiscussionItemId,
        parentCommentAuthorId,
        commentDiscussionItemId: discussionItemId
      });
    } catch (notiErr) {
      console.error('[Notification] notifyNewComment failed:', notiErr.message);
    }

    const row = createdRows[0];
    return res.status(201).json({
      success: true,
      data: {
        post_id: Number(row.post_id),
        comment_id: Number(row.comment_id),
        content: row.content,
        created_date: row.created_date,
        user_id: Number(row.user_id),
        parent_id: row.parent_id !== null ? Number(row.parent_id) : null,
        discussion_item_id: Number(row.discussion_item_id),
        author_username: row.author_username,
        author_fullname: buildFullName(row),
        upvotes: 0,
        downvotes: 0,
        votes_count: 0,
        user_vote: 0,
        edit_count: 0
      }
    });
  } catch (err) {
    if (conn) {
      await conn.rollback().catch(() => {});
    }
    return next(err);
  } finally {
    if (conn && typeof conn.release === 'function') {
      conn.release();
    }
  }
});

/**
 * GET /api/posts/:post_id
 * Get detailed post info including tags, vote counts, optional user_vote, comment count, and edit count.
 */
router.get('/:post_id', async (req, res, next) => {
  try {
    const postId = parsePositiveInt(req.params.post_id);
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: post_id'
      });
    }

    const [postRows] = await pool.query(
      `SELECT
         p.id,
         p.comm_id,
         c.com_name AS community_name,
         p.forum_name,
         p.user_id,
         u.username AS author_username,
         u.lname,
         u.mname,
         u.fname,
         p.content,
         p.created_time,
         p.discussion_item_id
       FROM Post p
       JOIN Community c ON c.id = p.comm_id
       JOIN AppUser u ON u.id = p.user_id
       WHERE p.id = ?`,
      [postId]
    );
    if (postRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Bài viết không tồn tại trong hệ thống!'
      });
    }
    const post = postRows[0];
    const discussionItemId = Number(post.discussion_item_id);

    const queryUserId = parsePositiveInt(req.query?.user_id);

    const [
      [tagRows],
      [voteRows],
      [commentCountRows],
      [editCountRows],
      userVoteResult
    ] = await Promise.all([
      pool.query(
        'SELECT t.tag_id, t.tag_name FROM Attach a JOIN Tag t ON t.tag_id = a.tag_id WHERE a.post_id = ? ORDER BY t.tag_id ASC',
        [postId]
      ),
      pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN upvote = 1 THEN 1 ELSE 0 END), 0) AS upvotes,
           COALESCE(SUM(CASE WHEN upvote = 0 THEN 1 ELSE 0 END), 0) AS downvotes
         FROM Votes
         WHERE discussion_item_id = ?`,
        [discussionItemId]
      ),
      pool.query(
        'SELECT COUNT(*) AS cnt FROM Comment WHERE post_id = ?',
        [postId]
      ),
      pool.query(
        'SELECT COUNT(*) AS cnt FROM PostEdit WHERE post_id = ?',
        [postId]
      ),
      queryUserId
        ? pool.query(
            'SELECT upvote FROM Votes WHERE user_id = ? AND discussion_item_id = ?',
            [queryUserId, discussionItemId]
          )
        : Promise.resolve([[]])
    ]);

    const tags = tagRows.map((t) => t.tag_name);
    const tagIds = tagRows.map((t) => Number(t.tag_id));

    const upvotes = Number(voteRows[0]?.upvotes ?? 0);
    const downvotes = Number(voteRows[0]?.downvotes ?? 0);

    let userVote = 0;
    const userVoteRows = userVoteResult[0];
    if (userVoteRows.length > 0) {
      userVote = Number(userVoteRows[0].upvote) === 1 ? 1 : -1;
    }

    return res.status(200).json({
      success: true,
      data: {
        post_id: Number(post.id),
        comm_id: Number(post.comm_id),
        community_name: post.community_name,
        forum_name: post.forum_name,
        user_id: Number(post.user_id),
        author_username: post.author_username,
        author_fullname: buildFullName(post),
        content: post.content,
        created_time: post.created_time,
        discussion_item_id: discussionItemId,
        tags,
        tag_ids: tagIds,
        upvotes,
        downvotes,
        votes_count: upvotes - downvotes,
        user_vote: userVote,
        comments_count: Number(commentCountRows[0]?.cnt ?? 0),
        edit_count: Number(editCountRows[0]?.cnt ?? 0)
      }
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
