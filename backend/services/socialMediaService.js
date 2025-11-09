const geminiService = require('./geminiService');
const logger = require('../utils/logger');

class SocialMediaService {
  async generatePosts(video) {
    try {
      logger.info(`Generating social posts for: ${video.title}`);

      const posts = await geminiService.generateSocialPosts(
        video.title,
        video.description
      );

      const videoUrl = `https://youtube.com/watch?v=${video.id}`;
      
      if (posts) {
        posts.twitter += `\n\n${videoUrl}`;
        posts.facebook += `\n\nWatch here: ${videoUrl}`;
        posts.instagram += `\n\nLink in bio! 🎥`;
        posts.linkedin += `\n\nWatch the full video: ${videoUrl}`;
      }

      logger.success('Social media posts generated');
      return posts;

    } catch (error) {
      logger.error(`Social post generation failed: ${error.message}`);
      return null;
    }
  }

  async postToTwitter(text) {
    logger.info('Twitter posting (implement with twitter-api-v2)');
  }

  async postToFacebook(text) {
    logger.info('Facebook posting (implement with fb SDK)');
  }

  async postToInstagram(caption) {
    logger.info('Instagram posting (implement with instagram-private-api)');
  }

  async postToLinkedIn(text) {
    logger.info('LinkedIn posting (implement with linkedin-api)');
  }
}

module.exports = new SocialMediaService();