const express = require('express');
const router = express.Router();
const youtubeService = require('../services/youtubeService');
const geminiService = require('../services/geminiService');
const config = require('../config/config');
const logger = require('../utils/logger');

router.get('/channel', async (req, res) => {
  try {
    logger.info('Fetching channel analytics...');

    if (!config.youtube.refreshToken) {
      return res.status(400).json({ 
        error: 'YouTube not configured',
        message: 'Please add YouTube credentials to .env file'
      });
    }

    const channelStats = await youtubeService.getChannelStats();
    const recentVideos = await youtubeService.getRecentVideos(10);

    const performanceData = {
      channel: {
        subscriberCount: channelStats.statistics.subscriberCount,
        viewCount: channelStats.statistics.viewCount,
        videoCount: channelStats.statistics.videoCount
      },
      recentVideos: recentVideos.map(v => ({
        title: v.snippet.title,
        publishedAt: v.snippet.publishedAt,
        views: v.statistics.viewCount,
        likes: v.statistics.likeCount,
        comments: v.statistics.commentCount,
        duration: v.contentDetails.duration
      }))
    };

    let insights = null;
    if (recentVideos.length > 0) {
      try {
        insights = await geminiService.analyzePerformance(performanceData);
      } catch (error) {
        logger.warning('AI analysis failed, continuing without insights');
      }
    }

    res.json({
      channel: channelStats,
      recentVideos,
      insights,
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    logger.error(`Analytics fetch failed: ${error.message}`);
    
    if (error.message.includes('invalid_grant')) {
      res.status(401).json({ 
        error: 'Authentication failed',
        message: 'Your YouTube token is invalid. Please regenerate it.'
      });
    } else if (error.message.includes('quotaExceeded')) {
      res.status(429).json({ 
        error: 'Quota exceeded',
        message: 'YouTube API quota exceeded. Try again tomorrow.'
      });
    } else {
      res.status(500).json({ 
        error: error.message,
        message: 'Failed to fetch analytics'
      });
    }
  }
});

router.get('/trends/:niche', async (req, res) => {
  try {
    const { niche } = req.params;
    
    const trendingVideos = await youtubeService.getTrendingVideos();
    const searchResults = await youtubeService.searchVideos(niche, 20);

    const trends = {
      trending: trendingVideos.slice(0, 10),
      searchResults,
      analyzedAt: new Date().toISOString()
    };

    res.json(trends);

  } catch (error) {
    logger.error(`Trends fetch failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

router.get('/video/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params;

    const response = await youtubeService.youtube.videos.list({
      part: 'snippet,statistics,contentDetails',
      id: videoId
    });

    if (response.data.items.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json(response.data.items[0]);

  } catch (error) {
    logger.error(`Video stats fetch failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;