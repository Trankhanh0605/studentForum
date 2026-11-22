const express = require('express');
const router = express.Router();

// [Member 1 - Trần Nguyễn Khánh]
// Metadata Endpoints for UI Dropdowns & Selects (Màn hình 3.1 & 3.2)
// - GET /tags
// - GET /communities
// - GET /communities/:comm_id/forums

router.get('/tags', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'tags stub' });
});

router.get('/communities', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'communities stub' });
});

router.get('/communities/:comm_id/forums', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'community forums stub' });
});

module.exports = router;
