require('dotenv').config();
const express = require('express');
const cors = require('cors');

const errorHandler = require('./middleware/errorHandler');

// Feature-based Routers
const postRouter = require('./routes/posts');
const queryRouter = require('./routes/queries');
const statsRouter = require('./routes/stats');
const metaRouter = require('./routes/meta');
const authRouter = require('./routes/auth');
const { notificationRouter, subscriptionRouter } = require('./routes/notifications');

const app = express();
const PORT = process.env.PORT || 3001;

// Global Middlewares
app.use(cors());
app.use(express.json());

// Root Healthcheck Endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'StudentForum Backend API is running.',
    timestamp: new Date().toISOString()
  });
});

// Mount API Routes
// Note: /api/posts/search is routed to queryRouter (Member 4 - Lê Mai Nam)
// before /api/posts (Member 1 - Trần Nguyễn Khánh) to maintain 0-conflict separation.
app.use('/api/posts/search', queryRouter);
app.use('/api/posts', postRouter);
app.use('/api/queries', queryRouter);
app.use('/api/stats', statsRouter);
app.use('/api/auth', authRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/subscriptions', subscriptionRouter);
app.use('/api', metaRouter);

// Centralized Error Handler (Must be registered after all route definitions)
app.use(errorHandler);

// Start Server only when executed directly (not when required in tests)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`StudentForum API server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
