const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

// [Member 4 - Lê Mai Nam]
// Search Posts Procedure (Mục 2.3 & Màn hình 3.2)
// - GET / (mounted at /api/posts/search and /api/queries) -> CALL sp_GetPostsByForum(...)

router.get('/', async (req, res, next) => {
  try {
    const commId = Number(req.query.comm_id);
    if (!Number.isInteger(commId)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query param: comm_id'
      });
    }

    const [communities] = await pool.query(
      'SELECT id FROM Community WHERE id = ?',
      [commId]
    );
    if (communities.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Cộng đồng không tồn tại.'
      });
    }

    const forumName = req.query.forum_name || null;
    const keyword = req.query.keyword || null;
    const [rows] = await pool.query(
      'CALL sp_GetPostsByForum(?, ?, ?)',
      [commId, forumName, keyword]
    );

    if (Array.isArray(rows?.[0]) && rows[0].length > 0) {
      const postIds = rows[0].map((r) => Number(r.post_id));
      const placeholders = postIds.map(() => '?').join(',');

      const [[tagRows], [voteRows], [commentRows]] = await Promise.all([
        pool.query(
          `SELECT a.post_id, t.tag_id, t.tag_name
           FROM Attach a
           JOIN Tag t ON t.tag_id = a.tag_id
           WHERE a.post_id IN (${placeholders})
           ORDER BY t.tag_id ASC`,
          postIds
        ),
        pool.query(
          `SELECT
             p.id AS post_id,
             COALESCE(SUM(CASE WHEN v.upvote = 1 THEN 1 ELSE 0 END), 0) AS upvotes,
             COALESCE(SUM(CASE WHEN v.upvote = 0 THEN 1 ELSE 0 END), 0) AS downvotes
           FROM Post p
           LEFT JOIN Votes v ON v.discussion_item_id = p.discussion_item_id
           WHERE p.id IN (${placeholders})
           GROUP BY p.id`,
          postIds
        ),
        pool.query(
          `SELECT post_id, COUNT(*) AS comments_count
           FROM Comment
           WHERE post_id IN (${placeholders})
           GROUP BY post_id`,
          postIds
        )
      ]);

      const tagsMap = new Map();
      const tagIdsMap = new Map();
      for (const tr of tagRows) {
        const pid = Number(tr.post_id);
        if (!tagsMap.has(pid)) {
          tagsMap.set(pid, []);
          tagIdsMap.set(pid, []);
        }
        tagsMap.get(pid).push(tr.tag_name);
        tagIdsMap.get(pid).push(Number(tr.tag_id));
      }

      const votesMap = new Map();
      for (const vr of voteRows) {
        votesMap.set(Number(vr.post_id), {
          upvotes: Number(vr.upvotes),
          downvotes: Number(vr.downvotes)
        });
      }

      const commentsMap = new Map();
      for (const cr of commentRows) {
        commentsMap.set(Number(cr.post_id), Number(cr.comments_count));
      }

      for (const row of rows[0]) {
        const pid = Number(row.post_id);
        const votes = votesMap.get(pid) || { upvotes: 0, downvotes: 0 };
        const commentsCount = commentsMap.get(pid) || 0;

        row.comm_id = commId;
        row.tags = tagsMap.get(pid) || [];
        row.tag_ids = tagIdsMap.get(pid) || [];
        row.upvotes = votes.upvotes;
        row.downvotes = votes.downvotes;
        row.votes_count = votes.upvotes - votes.downvotes;
        row.comments_count = commentsCount;
      }
    }

    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
