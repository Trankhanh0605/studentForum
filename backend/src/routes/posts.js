const express = require('express');
const router = express.Router();

// [Member 1 - Trần Nguyễn Khánh]
// CRUD Post Stored Procedures (Mục 2.1 & Màn hình 3.1)
// - POST /          -> CALL sp_InsertPost(...)
// - PUT /:post_id   -> CALL sp_UpdatePost(...)
// - DELETE /:post_id -> CALL sp_DeletePost(...)

router.post('/', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'sp_InsertPost stub' });
});

router.put('/:post_id', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'sp_UpdatePost stub' });
});

router.delete('/:post_id', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'sp_DeletePost stub' });
});

module.exports = router;
