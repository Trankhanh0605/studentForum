const express = require('express');
const router = express.Router();

// [Member 4 - Lê Mai Nam]
// Search Posts Procedure (Mục 2.3 & Màn hình 3.2)
// - GET / (mounted at /api/posts/search and /api/queries) -> CALL sp_GetPostsByForum(...)

router.get('/', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'sp_GetPostsByForum stub' });
});

module.exports = router;
