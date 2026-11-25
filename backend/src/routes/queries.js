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

    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
