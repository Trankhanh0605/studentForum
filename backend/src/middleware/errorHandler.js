/**
 * Centralized Error Handling Middleware for Express.
 * Catches MySQL Stored Procedure / Trigger business-rule violations (SQLSTATE 45000),
 * unique constraint violations, and unexpected server errors.
 */

const errorHandler = (err, req, res, next) => {
  // MySQL SQLSTATE 45000 — Business rule violation raised via SIGNAL SQLSTATE '45000'
  if (err.sqlState === '45000') {
    return res.status(422).json({
      success: false,
      error: err.sqlMessage || err.message
    });
  }

  // MySQL ER_DUP_ENTRY (1062) — Unique constraint violation
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      error: 'Dữ liệu đã tồn tại trong hệ thống (trùng lặp khóa hoặc thông tin)!'
    });
  }

  // MySQL Foreign Key constraint failure
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({
      success: false,
      error: 'Dữ liệu tham chiếu không tồn tại trong hệ thống (lỗi khóa ngoại)!'
    });
  }

  // General server / database error logging
  console.error('[Error Handler]', err);

  return res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Lỗi máy chủ nội bộ'
  });
};

module.exports = errorHandler;
