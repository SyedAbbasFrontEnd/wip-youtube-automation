const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const config = require('./config/config');
const logger = require('./utils/logger');

const automationRoutes = require('./routes/automation');
const videoRoutes = require('./routes/videos');
const analyticsRoutes = require('./routes/analytics');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

app.use('/api/automation', automationRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/logs', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  res.json(logger.getLogs(limit));
});

app.get('/api/config', (req, res) => {
  res.json({
    niche: config.automation.defaultNiche,
    interval: config.automation.interval,
    uploadFrequency: config.automation.uploadFrequency
  });
});

app.post('/api/config', (req, res) => {
  const { niche, interval, uploadFrequency } = req.body;
  
  if (niche) config.automation.defaultNiche = niche;
  if (interval) config.automation.interval = interval;
  if (uploadFrequency) config.automation.uploadFrequency = uploadFrequency;

  logger.success('Configuration updated');

  res.json({
    success: true,
    config: {
      niche: config.automation.defaultNiche,
      interval: config.automation.interval,
      uploadFrequency: config.automation.uploadFrequency
    }
  });
});

app.use((err, req, res, next) => {
  logger.error(`Error: ${err.message}`);
  res.status(500).json({
    error: err.message,
    stack: config.server.env === 'development' ? err.stack : undefined
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

cron.schedule('0 * * * *', () => {
  logger.info('Checking scheduled videos...');
});

cron.schedule('0 9 * * 0', () => {
  logger.info('Running weekly performance analysis...');
});

const PORT = config.server.port;

app.listen(PORT, () => {
  logger.success(`🚀 Server running on port ${PORT}`);
  logger.info(`Environment: ${config.server.env}`);
  logger.info(`API: http://localhost:${PORT}/api`);
  console.log('\n=================================');
  console.log('YouTube Automation Backend Ready!');
  console.log('=================================\n');
});

process.on('SIGTERM', () => {
  logger.warning('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.warning('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
