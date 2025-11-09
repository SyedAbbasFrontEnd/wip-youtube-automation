const express = require('express');
const router = express.Router();
const trendingService = require('../services/trendingService');
const geminiService = require('../services/geminiService');
const logger = require('../utils/logger');

// Use global state shared with videos routes
global.scriptsDB = global.scriptsDB || [];
global.scheduledVideos = global.scheduledVideos || [];

let automationState = {
  isRunning: false,
  currentCycle: null,
  stats: {
    videosGenerated: 0,
    scheduled: 0,
    published: 0
  }
};

router.post('/start', async (req, res) => {
  try {
    const { niche } = req.body;
    
    automationState.isRunning = true;
    logger.success('Automation started');

    runAutomationCycle(niche || 'Technology');

    res.json({
      success: true,
      message: 'Automation started',
      state: automationState
    });

  } catch (error) {
    logger.error(`Start automation failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

router.post('/stop', (req, res) => {
  automationState.isRunning = false;
  logger.warning('Automation stopped');

  res.json({
    success: true,
    message: 'Automation stopped'
  });
});

router.get('/status', (req, res) => {
  res.json({
    isRunning: automationState.isRunning,
    stats: automationState.stats,
    currentCycle: automationState.currentCycle
  });
});

async function runAutomationCycle(niche) {
  if (!automationState.isRunning) return;

  try {
    automationState.currentCycle = {
      startTime: new Date(),
      phase: 'Research'
    };

    logger.info('=== Starting Automation Cycle ===');

    logger.info('Phase 1: Researching topics...');
    const topics = await trendingService.researchTopics(niche);
    
    logger.info('Phase 2: Generating scripts...');
    const scripts = [];
    
    for (let i = 0; i < Math.min(3, topics.length); i++) {
      const topic = topics[i];
      
      logger.info(`  Generating script ${i + 1}/3: ${topic.title}`);
      
      const scriptContent = await geminiService.generateScript(topic);
      const seo = await geminiService.generateSEO(topic.title, scriptContent);
      const thumbnailDesign = await geminiService.designThumbnail(topic.title);
      
      const script = {
        id: `script_${Date.now()}_${i}`,
        topic,
        content: scriptContent,
        seo,
        thumbnailDesign,
        status: 'draft',
        createdAt: new Date().toISOString()
      };
      
      // Add to GLOBAL database so videos route can see it
      global.scriptsDB.push(script);
      scripts.push(script);
      automationState.stats.videosGenerated++;
      
      logger.info(`  ✓ Script saved to database: ${script.id}`);
      
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    automationState.currentCycle.scripts = scripts;
    logger.success(`Generated ${scripts.length} scripts (Total in DB: ${global.scriptsDB.length})`);

    logger.info('Phase 3: Queuing video generation...');
    for (const script of scripts) {
      logger.info(`  Queued: ${script.topic.title}`);
    }

    automationState.currentCycle.phase = 'Complete';
    automationState.currentCycle.endTime = new Date();

    logger.success('=== Automation Cycle Complete ===');

    if (automationState.isRunning) {
      setTimeout(() => runAutomationCycle(niche), 6 * 60 * 60 * 1000);
    }

  } catch (error) {
    logger.error(`Automation cycle failed: ${error.message}`);
    automationState.currentCycle.error = error.message;
  }
}

module.exports = router;