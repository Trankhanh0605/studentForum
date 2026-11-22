const express = require('express');
const router = express.Router();

// [Member 1 - Trần Nguyễn Khánh]
// Student Authentication (RBNN 1 Email Domain & RBNN 4 Age Verification)
// - POST /register
// - POST /login

router.post('/register', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'register stub' });
});

router.post('/login', async (req, res, next) => {
  res.status(501).json({ success: false, message: 'login stub' });
});

module.exports = router;
