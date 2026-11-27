const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

// [Member 1 - Trần Nguyễn Khánh]
// Metadata Endpoints for UI Dropdowns & Selects (Màn hình 3.1 & 3.2)
// - GET /tags
// - GET /communities
// - GET /communities/:comm_id/forums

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

module.exports = router;
