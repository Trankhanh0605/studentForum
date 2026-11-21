const express = require('express');
const router = express.Router();

// [Member 4 - Lê Mai Nam]
// Analytics Dashboard Procedures & Functions (Mục 2.3, 2.4 & Màn hình 3.3)
// - GET /top-authors             -> CALL sp_GetActiveAuthorsStats(...)
// - GET /reputation/:user_id     -> SELECT fn_CalculateUserReputation(...)
// - GET /moderation-eligibility  -> SELECT fn_CheckStudentModerationEligibility(...)

router.get('/top-authors', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'sp_GetActiveAuthorsStats stub' });
});

router.get('/reputation/:user_id', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'fn_CalculateUserReputation stub' });
});

router.get('/moderation-eligibility', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'fn_CheckStudentModerationEligibility stub' });
});

module.exports = router;
