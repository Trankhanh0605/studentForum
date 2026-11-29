const express = require('express');
const { pool } = require('../config/db');

const notificationRouter = express.Router();
const subscriptionRouter = express.Router();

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
 * Infer notification icon category from content text and target item type.
 * @param {string} content
 * @param {string | null} itemType
 * @returns {'upvote' | 'edit' | 'forum' | 'reply'}
 */
function inferNotificationType(content, itemType) {
  const lower = String(content || '').toLowerCase();
  if (lower.includes('upvote') || lower.includes('vote')) {
    return 'upvote';
  }
  if (lower.includes('chỉnh sửa') || lower.includes('edit')) {
    return 'edit';
  }
  if (itemType === 'FORUM' || lower.includes('diễn đàn') || lower.includes('forum')) {
    return 'forum';
  }
  return 'reply';
}

/**
 * Resolve frontend route path for opening a notification target.
 * @param {{ post_id?: number | null, comm_id?: number | null, forum_name?: string | null }} row
 * @returns {string}
 */
function resolveNotificationTarget(row) {
  if (row.post_id !== null && row.post_id !== undefined) {
    return `/posts/${Number(row.post_id)}`;
  }
  if (row.comm_id !== null && row.comm_id !== undefined && row.forum_name) {
    return `/posts?comm_id=${Number(row.comm_id)}&forum=${encodeURIComponent(row.forum_name)}`;
  }
  if (row.comm_id !== null && row.comm_id !== undefined) {
    return `/posts?comm_id=${Number(row.comm_id)}`;
  }
  return '/posts';
}

// =====================================================================
// NOTIFICATIONS ROUTES (/api/notifications)
// =====================================================================

/**
 * GET /api/notifications?user_id=<id>&unread_only=true|false
 * Returns notifications for a user joined with discussion target metadata.
 */
notificationRouter.get('/', async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.query?.user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required query param: user_id'
      });
    }

    const unreadOnly = String(req.query?.unread_only || '').toLowerCase() === 'true';

    const [rows] = await pool.query(
      `SELECT
         n.id,
         n.content,
         n.noti_date,
         n.read_status,
         n.discussion_item_id,
         n.user_id,
         d.type AS item_type,
         COALESCE(p.id, c.post_id) AS post_id,
         COALESCE(p.comm_id, cp.comm_id, f.comm_id) AS comm_id,
         COALESCE(p.forum_name, cp.forum_name, f.forum_name) AS forum_name,
         com.com_name AS community_name
       FROM Notification n
       LEFT JOIN DiscussionItem d ON d.id = n.discussion_item_id
       LEFT JOIN Post p ON p.discussion_item_id = n.discussion_item_id
       LEFT JOIN Comment c ON c.discussion_item_id = n.discussion_item_id
       LEFT JOIN Post cp ON cp.id = c.post_id
       LEFT JOIN Forum f ON f.discussion_item_id = n.discussion_item_id
       LEFT JOIN Community com ON com.id = COALESCE(p.comm_id, cp.comm_id, f.comm_id)
       WHERE n.user_id = ?
       ORDER BY n.noti_date DESC, n.id DESC`,
      [userId]
    );

    const mapped = (rows || []).map((row) => {
      const readStatus = Boolean(row.read_status);
      return {
        id: Number(row.id),
        user_id: Number(row.user_id),
        content: row.content,
        noti_date: row.noti_date,
        read_status: readStatus,
        discussion_item_id: Number(row.discussion_item_id),
        item_type: row.item_type || null,
        type: inferNotificationType(row.content, row.item_type),
        post_id: row.post_id !== null && row.post_id !== undefined ? Number(row.post_id) : null,
        comm_id: row.comm_id !== null && row.comm_id !== undefined ? Number(row.comm_id) : null,
        forum_name: row.forum_name || null,
        community_name: row.community_name || null,
        target: resolveNotificationTarget(row)
      };
    });

    const unreadCount = mapped.filter((item) => !item.read_status).length;
    const data = unreadOnly ? mapped.filter((item) => !item.read_status) : mapped;

    return res.status(200).json({
      success: true,
      data,
      unread_count: unreadCount
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications as read for the specified user.
 * (Registered before /:notification_id/read to avoid route param collision.)
 */
notificationRouter.patch('/read-all', async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.body?.user_id ?? req.query?.user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const [result] = await pool.query(
      'UPDATE Notification SET read_status = TRUE WHERE user_id = ? AND read_status = FALSE',
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: {
        user_id: userId,
        updated_count: Number(result?.affectedRows ?? 0)
      }
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/notifications/:notification_id/read
 * Marks a single notification as read for its owner.
 */
notificationRouter.patch('/:notification_id/read', async (req, res, next) => {
  try {
    const notificationId = parsePositiveInt(req.params.notification_id);
    if (!notificationId) {
      return res.status(400).json({
        success: false,
        error: 'Invalid path param: notification_id'
      });
    }

    const userId = parsePositiveInt(req.body?.user_id ?? req.query?.user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const [existingRows] = await pool.query(
      'SELECT id, user_id, read_status FROM Notification WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );
    if (!existingRows || existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Thông báo không tồn tại trong hệ thống!'
      });
    }

    await pool.query(
      'UPDATE Notification SET read_status = TRUE WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );

    return res.status(200).json({
      success: true,
      data: {
        id: notificationId,
        user_id: userId,
        read_status: true
      }
    });
  } catch (err) {
    return next(err);
  }
});

// =====================================================================
// SUBSCRIPTIONS ROUTES (/api/subscriptions)
// =====================================================================

/**
 * GET /api/subscriptions?user_id=<id>
 * Lists all DiscussionItem subscriptions for a user.
 */
subscriptionRouter.get('/', async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.query?.user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required query param: user_id'
      });
    }

    const [rows] = await pool.query(
      `SELECT
         s.discussion_item_id,
         d.type AS item_type,
         p.id AS post_id,
         COALESCE(p.comm_id, f.comm_id) AS comm_id,
         COALESCE(p.forum_name, f.forum_name) AS forum_name
       FROM SubscribeNotificationTo s
       JOIN DiscussionItem d ON d.id = s.discussion_item_id
       LEFT JOIN Post p ON p.discussion_item_id = s.discussion_item_id
       LEFT JOIN Forum f ON f.discussion_item_id = s.discussion_item_id
       WHERE s.user_id = ?
       ORDER BY s.discussion_item_id ASC`,
      [userId]
    );

    const mapped = (rows || []).map((row) => ({
      discussion_item_id: Number(row.discussion_item_id),
      item_type: row.item_type,
      post_id: row.post_id !== null && row.post_id !== undefined ? Number(row.post_id) : null,
      comm_id: row.comm_id !== null && row.comm_id !== undefined ? Number(row.comm_id) : null,
      forum_name: row.forum_name || null
    }));

    return res.status(200).json({
      success: true,
      data: mapped
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/subscriptions/toggle
 * Toggles a user's subscription to a DiscussionItem (by discussion_item_id or comm_id + forum_name).
 */
subscriptionRouter.post('/toggle', async (req, res, next) => {
  try {
    const { user_id, discussion_item_id, comm_id, forum_name } = req.body || {};

    const userId = parsePositiveInt(user_id);
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid required field: user_id'
      });
    }

    const [userRows] = await pool.query('SELECT id FROM AppUser WHERE id = ?', [userId]);
    if (!userRows || userRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Người dùng không tồn tại trong hệ thống!'
      });
    }

    let targetItemId = parsePositiveInt(discussion_item_id);

    if (!targetItemId) {
      const parsedCommId = parsePositiveInt(comm_id);
      const cleanForum = typeof forum_name === 'string' ? forum_name.trim() : '';
      if (!parsedCommId || !cleanForum) {
        return res.status(400).json({
          success: false,
          error: 'Missing discussion_item_id or (comm_id and forum_name)'
        });
      }

      const [forumRows] = await pool.query(
        'SELECT discussion_item_id FROM Forum WHERE comm_id = ? AND forum_name = ?',
        [parsedCommId, cleanForum]
      );
      if (!forumRows || forumRows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Diễn đàn không tồn tại trong cộng đồng!'
        });
      }
      targetItemId = Number(forumRows[0].discussion_item_id);
    } else {
      const [itemRows] = await pool.query(
        'SELECT id FROM DiscussionItem WHERE id = ?',
        [targetItemId]
      );
      if (!itemRows || itemRows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Mục thảo luận không tồn tại trong hệ thống!'
        });
      }
    }

    const [subRows] = await pool.query(
      'SELECT 1 FROM SubscribeNotificationTo WHERE user_id = ? AND discussion_item_id = ?',
      [userId, targetItemId]
    );

    if (subRows && subRows.length > 0) {
      await pool.query(
        'DELETE FROM SubscribeNotificationTo WHERE user_id = ? AND discussion_item_id = ?',
        [userId, targetItemId]
      );
      return res.status(200).json({
        success: true,
        data: {
          user_id: userId,
          discussion_item_id: targetItemId,
          subscribed: false
        }
      });
    }

    await pool.query(
      'INSERT INTO SubscribeNotificationTo (user_id, discussion_item_id) VALUES (?, ?)',
      [userId, targetItemId]
    );

    return res.status(200).json({
      success: true,
      data: {
        user_id: userId,
        discussion_item_id: targetItemId,
        subscribed: true
      }
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = {
  notificationRouter,
  subscriptionRouter
};
