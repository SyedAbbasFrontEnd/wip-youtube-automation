const { google } = require('googleapis');
const fs = require('fs');
const config = require('../config/config');
const logger = require('../utils/logger');

class YouTubeService {
  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      config.youtube.clientId,
      config.youtube.clientSecret,
      config.youtube.redirectUri
    );

    if (config.youtube.refreshToken) {
      this.oauth2Client.setCredentials({
        refresh_token: config.youtube.refreshToken
      });
    }

    // ✅ Auto-refresh token safety check
    this.oauth2Client.on('tokens', (tokens) => {
      if (tokens.refresh_token) {
        logger.info('🔁 A new refresh token was issued by Google.');
        logger.info('⚠️  Please update your config with the new refresh token below:');
        logger.info(`NEW REFRESH TOKEN: ${tokens.refresh_token}`);
      }
      if (tokens.access_token) {
        logger.info('✅ Access token refreshed successfully.');
      }
    });

    this.youtube = google.youtube({
      version: 'v3',
      auth: this.oauth2Client
    });
  }

  async uploadVideo(videoPath, metadata) {
    try {
      logger.info(`Uploading video: ${metadata.title}`);

      const response = await this.youtube.videos.insert({
        part: 'snippet,status',
        requestBody: {
          snippet: {
            title: metadata.title,
            description: metadata.description,
            tags: metadata.tags,
            categoryId: metadata.categoryId || '28',
            defaultLanguage: 'en'
          },
          status: {
            privacyStatus: metadata.privacyStatus || 'private',
            publishAt: metadata.publishAt || undefined,
            selfDeclaredMadeForKids: false
          }
        },
        media: {
          body: fs.createReadStream(videoPath)
        }
      });

      logger.success(`Video uploaded: ${response.data.id}`);
      return response.data;

    } catch (error) {
      // ✅ If invalid_grant, clear tokens and log a warning
      if (error.message && error.message.includes('invalid_grant')) {
        logger.error('❌ Invalid refresh token. Please regenerate a new one using OAuth flow.');
      }
      logger.error(`Upload failed: ${error.message}`);
      throw error;
    }
  }

  async setThumbnail(videoId, thumbnailPath) {
    try {
      await this.youtube.thumbnails.set({
        videoId: videoId,
        media: {
          body: fs.createReadStream(thumbnailPath)
        }
      });
      logger.success(`Thumbnail set for video: ${videoId}`);
    } catch (error) {
      logger.error(`Thumbnail upload failed: ${error.message}`);
      throw error;
    }
  }

  async getChannelStats() {
    try {
      const response = await this.youtube.channels.list({
        part: 'statistics,snippet,contentDetails',
        mine: true
      });

      if (response.data.items.length === 0) {
        throw new Error('No channel found');
      }

      return response.data.items[0];
    } catch (error) {
      logger.error(`Failed to get channel stats: ${error.message}`);
      throw error;
    }
  }

  async getRecentVideos(maxResults = 10) {
    try {
      const searchResponse = await this.youtube.search.list({
        part: 'id',
        forMine: true,
        type: 'video',
        order: 'date',
        maxResults
      });

      if (searchResponse.data.items.length === 0) {
        return [];
      }

      const videoIds = searchResponse.data.items
        .map(item => item.id.videoId)
        .join(',');

      const videosResponse = await this.youtube.videos.list({
        part: 'snippet,statistics,contentDetails',
        id: videoIds
      });

      return videosResponse.data.items;
    } catch (error) {
      logger.error(`Failed to get recent videos: ${error.message}`);
      throw error;
    }
  }

  async getTrendingVideos(regionCode = 'US', categoryId = '28') {
    try {
      const response = await this.youtube.videos.list({
        part: 'snippet,statistics',
        chart: 'mostPopular',
        regionCode,
        videoCategoryId: categoryId,
        maxResults: 20
      });

      return response.data.items;
    } catch (error) {
      logger.error(`Failed to get trending videos: ${error.message}`);
      return [];
    }
  }

  async searchVideos(query, maxResults = 10) {
    try {
      const response = await this.youtube.search.list({
        part: 'snippet',
        q: query,
        type: 'video',
        order: 'viewCount',
        maxResults,
        relevanceLanguage: 'en'
      });

      return response.data.items;
    } catch (error) {
      logger.error(`Search failed: ${error.message}`);
      return [];
    }
  }
}

module.exports = new YouTubeService();
