const express = require('express');
const router = express.Router();

const { pool } = require('../config/db')

router.get('/top-authors', async (req, res, next) => {
  try {
    const commId = Number(req.query.comm_id);
    if (!Number.isInteger(commId)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query param: comm_id'
      });
    }

    const minPosts = req.query.min_posts === undefined ? 1 : Number(req.query.min_posts);
    const minUpvotes = req.query.min_upvotes === undefined ? 0 : Number(req.query.min_upvotes);
    if (!Number.isInteger(minPosts) || !Number.isInteger(minUpvotes)) {
      return res.status(400).json({
        success: false,
        error: 'min_posts and min_upvotes must be integers'
      });
    }

    const [rows] = await pool.query(
      'CALL sp_GetActiveAuthorsStats(?, ?, ?, ?)',
      [commId, req.query.from_date || null, minPosts, minUpvotes]
    );

    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/reputation/:user_id', async (req, res, next) => {
  try {
    const userId = Number(req.params.user_id);
    if (!Number.isInteger(userId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user_id'
      });
    }

    const [rows] = await pool.query(
      `SELECT u.id AS user_id, u.username,
              fn_CalculateUserReputation(u.id) AS reputation
         FROM AppUser u
        WHERE u.id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Người dùng không tồn tại.'
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/moderation-eligibility', async (req, res, next) => {
  try {
    if (req.query.user_id === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required param: user_id'
      });
    }
    if (req.query.comm_id === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required param: comm_id'
      });
    }

    const userId = Number(req.query.user_id);
    const commId = Number(req.query.comm_id);
    if (!Number.isInteger(userId) || !Number.isInteger(commId)) {
      return res.status(400).json({
        success: false,
        error: 'user_id and comm_id must be integers'
      });
    }

    const [rows] = await pool.query(
      'SELECT fn_CheckStudentModerationEligibility(?, ?) AS eligible',
      [userId, commId]
    );
    const eligible = Boolean(rows[0]?.eligible);

    return res.status(200).json({
      success: true,
      data: {
        user_id: userId,
        comm_id: commId,
        eligible,
        message: eligible
          ? 'Sinh viên đủ tư cách làm quản trị diễn đàn trong cộng đồng này.'
          : 'Sinh viên chưa đủ tư cách. Cần ít nhất 2 bài viết tương tác cao và điểm uy tín >= 30.'
      }
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
