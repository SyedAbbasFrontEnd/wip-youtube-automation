const express = require('express');
const router = express.Router();
const geminiService = require('../services/geminiService');
const youtubeService = require('../services/youtubeService');
const socialMediaService = require('../services/socialMediaService');
const VideoGenerator = require('../videoGeneratorSimple');
const logger = require('../utils/logger');

const videoGenerator = new VideoGenerator();

// Use a module-level variable that automation can access
global.scriptsDB = global.scriptsDB || [];
global.scheduledVideos = global.scheduledVideos || [];

router.get('/scripts', (req, res) => {
  logger.info(`Fetching scripts: ${global.scriptsDB.length} found`);
  res.json(global.scriptsDB);
});

router.post('/scripts/generate', async (req, res) => {
  try {
    const { topic } = req.body;

    logger.info(`Manual script generation: ${topic.title}`);

    const scriptContent = await geminiService.generateScript(topic);
    const seo = await geminiService.generateSEO(topic.title, scriptContent);
    const thumbnailDesign = await geminiService.designThumbnail(topic.title);

    const script = {
      id: `script_${Date.now()}`,
      topic,
      content: scriptContent,
      seo,
      thumbnailDesign,
      status: 'draft',
      createdAt: new Date().toISOString()
    };

    global.scriptsDB.push(script);
    logger.success(`Script created: ${script.id}`);

    res.json(script);

  } catch (error) {
    logger.error(`Script generation failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

// router.post('/generate', async (req, res) => {
//   try {
//     const { scriptId } = req.body;
    
//     const script = global.scriptsDB.find(s => s.id === scriptId);
//     if (!script) {
//       return res.status(404).json({ error: 'Script not found' });
//     }

//     logger.info(`Generating video for: ${script.topic.title}`);

//     videoGenerator.generateVideo(script, {
//       useStockImages: false,
//       addIntro: true,
//       addOutro: true
//     }).then(videoPath => {
//       script.videoPath = videoPath;
//       script.status = 'video_ready';
//       logger.success(`Video generated: ${videoPath}`);
//     }).catch(error => {
//       logger.error(`Video generation failed: ${error.message}`);
//       script.status = 'video_failed';
//       script.error = error.message;
//     });

//     res.json({
//       success: true,
//       message: 'Video generation started',
//       scriptId: script.id
//     });

//   } catch (error) {
//     logger.error(`Video generation request failed: ${error.message}`);
//     res.status(500).json({ error: error.message });
//   }
// });

// Add this to your routes/videos.js file
// Replace the existing /generate route with this improved version

router.post('/generate', async (req, res) => {
  try {
    const { scriptId } = req.body;
    
    const script = global.scriptsDB.find(s => s.id === scriptId);
    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    logger.info(`Generating video for: ${script.topic.title}`);

    // Return immediately to not block the request
    res.json({
      success: true,
      message: 'Video generation started in background',
      scriptId: script.id,
      estimatedTime: '2-3 minutes'
    });

    // Start video generation in background
    (async () => {
      try {
        // Update status to generating
        script.status = 'generating';
        script.progress = 0;

        const videoPath = await videoGenerator.generateVideo(script, {
          useStockImages: false,
          addIntro: true,
          addOutro: true
        });

        // Update script with video info
        script.videoPath = videoPath;
        script.status = 'video_ready';
        script.progress = 100;
        
        // Generate thumbnail
        try {
          const thumbnailPath = await videoGenerator.generateThumbnail(script);
          script.thumbnailPath = thumbnailPath;
        } catch (thumbError) {
          logger.warning('Thumbnail generation failed:', thumbError.message);
        }

        logger.success(`Video generated successfully: ${videoPath}`);

      } catch (error) {
        logger.error(`Video generation failed: ${error.message}`);
        logger.error('Stack:', error.stack);
        
        script.status = 'video_failed';
        script.error = error.message;
        script.errorDetails = {
          message: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString()
        };

        // Check for specific FFmpeg errors
        if (error.message.includes('ffmpeg')) {
          script.error = 'FFmpeg error: ' + error.message;
          script.helpText = 'Make sure FFmpeg is installed and in your system PATH';
        } else if (error.message.includes('lavfi')) {
          script.error = 'FFmpeg lavfi format not available';
          script.helpText = 'Try updating FFmpeg to the latest version';
        }
      }
    })();

  } catch (error) {
    logger.error(`Video generation request failed: ${error.message}`);
    res.status(500).json({ 
      error: error.message,
      help: 'Check server logs for details'
    });
  }
});

// Add a new route to check video generation status
router.get('/status/:scriptId', (req, res) => {
  const { scriptId } = req.params;
  const script = global.scriptsDB.find(s => s.id === scriptId);
  
  if (!script) {
    return res.status(404).json({ error: 'Script not found' });
  }

  res.json({
    id: script.id,
    status: script.status,
    progress: script.progress || 0,
    videoPath: script.videoPath,
    error: script.error,
    errorDetails: script.errorDetails,
    helpText: script.helpText
  });
});

router.post('/schedule', async (req, res) => {
  try {
    const { scriptId, publishAt } = req.body;

    const script = global.scriptsDB.find(s => s.id === scriptId);
    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    const scheduled = {
      id: `scheduled_${Date.now()}`,
      script,
      publishAt: new Date(publishAt),
      status: 'scheduled',
      createdAt: new Date()
    };

    global.scheduledVideos.push(scheduled);
    logger.success(`Video scheduled for: ${publishAt}`);

    res.json(scheduled);

  } catch (error) {
    logger.error(`Scheduling failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

router.get('/scheduled', (req, res) => {
  res.json(global.scheduledVideos);
});

router.post('/upload', async (req, res) => {
  try {
    const { scriptId } = req.body;

    const script = global.scriptsDB.find(s => s.id === scriptId);
    
    if (!script || !script.videoPath) {
      return res.status(400).json({ error: 'Video not ready for upload' });
    }

    const metadata = {
      title: script.topic.title,
      description: script.seo.description,
      tags: script.seo.tags,
      categoryId: '28',
      privacyStatus: 'private'
    };

    const uploadedVideo = await youtubeService.uploadVideo(
      script.videoPath,
      metadata
    );

    const socialPosts = await socialMediaService.generatePosts({
      id: uploadedVideo.id,
      title: script.topic.title,
      description: script.seo.description
    });

    script.youtubeId = uploadedVideo.id;
    script.status = 'published';
    script.socialPosts = socialPosts;

    logger.success(`Video uploaded: ${uploadedVideo.id}`);

    res.json({
      success: true,
      video: uploadedVideo,
      socialPosts
    });

  } catch (error) {
    logger.error(`Upload failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

router.post('/social-posts', async (req, res) => {
  try {
    const { scriptId } = req.body;

    const script = global.scriptsDB.find(s => s.id === scriptId);
    if (!script) {
      return res.status(404).json({ error: 'Script not found' });
    }

    const posts = await socialMediaService.generatePosts({
      title: script.topic.title,
      description: script.seo.description
    });

    res.json(posts);

  } catch (error) {
    logger.error(`Social post generation failed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;