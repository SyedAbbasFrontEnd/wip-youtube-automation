const geminiService = require('./geminiService');
const youtubeService = require('./youtubeService');
const logger = require('../utils/logger');

class TrendingService {
  async researchTopics(niche) {
    try {
      logger.info(`Researching trends for: ${niche}`);

      const aiTopics = await geminiService.analyzeTrends(niche);

      const trendingVideos = await youtubeService.getTrendingVideos();

      const combinedTopics = this.combineTopics(aiTopics, trendingVideos, niche);

      logger.success(`Found ${combinedTopics.length} trending topics`);
      return combinedTopics;

    } catch (error) {
      logger.error(`Trend research failed: ${error.message}`);
      throw error;
    }
  }

  combineTopics(aiTopics, trendingVideos, niche) {
    const topics = aiTopics || [];

    const trendingTitles = trendingVideos.map(v => ({
      title: v.snippet.title,
      views: parseInt(v.statistics.viewCount),
      engagement: this.calculateEngagement(v.statistics)
    }));

    topics.forEach(topic => {
      const similarity = this.findSimilarity(topic.title, trendingTitles);
      topic.trendScore = Math.min(100, topic.trendScore + similarity);
    });

    return topics.sort((a, b) => b.trendScore - a.trendScore);
  }

  calculateEngagement(stats) {
    const views = parseInt(stats.viewCount) || 0;
    const likes = parseInt(stats.likeCount) || 0;
    const comments = parseInt(stats.commentCount) || 0;
    return ((likes + comments) / Math.max(views, 1)) * 100;
  }

  findSimilarity(topicTitle, trendingTitles) {
    const topicWords = topicTitle.toLowerCase().split(' ');
    let maxSimilarity = 0;

    for (const trending of trendingTitles) {
      const trendingWords = trending.title.toLowerCase().split(' ');
      const commonWords = topicWords.filter(w => 
        w.length > 3 && trendingWords.includes(w)
      );

      const similarity = (commonWords.length / topicWords.length) * 20;
      maxSimilarity = Math.max(maxSimilarity, similarity);
    }

    return Math.round(maxSimilarity);
  }
}

module.exports = new TrendingService();