const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/config');
const logger = require('../utils/logger');

class GeminiService {
  constructor() {
    if (!config.gemini.apiKey) {
      throw new Error('GEMINI_API_KEY not found in environment variables');
    }
    
    this.genAI = new GoogleGenerativeAI(config.gemini.apiKey);
    
    // Use the correct model name for the latest API
    this.model = this.genAI.getGenerativeModel({ 
      model: "models/gemini-2.5-flash"  // Changed back to models/gemini-2.5-flash
    });
    
    logger.info('Gemini Service initialized with model: gemini-pro');
  }

  async generateContent(prompt) {
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      logger.error(`Gemini API Error: ${error.message}`);
      throw error;
    }
  }

  async analyzeTrends(niche) {
    const prompt = `As a YouTube content strategist, analyze trending topics in the ${niche} niche.
    
Provide 5 video ideas that are:
1. Currently trending with high search volume
2. Engaging and have viral potential
3. Suitable for YouTube videos (8-15 minutes)

Return ONLY a JSON array (no markdown, no explanation):
[
  {
    "title": "Exact video title",
    "description": "Brief description (50 words)",
    "keywords": ["keyword1", "keyword2", "keyword3"],
    "trendScore": 85,
    "estimatedViews": 50000
  }
]`;

    const response = await this.generateContent(prompt);
    return this.parseJSON(response);
  }

  async generateScript(topic) {
    const prompt = `Create a professional YouTube video script for: "${topic.title}"

Structure:
1. HOOK (0-15 seconds) - Attention grabber
2. INTRO (15-45 seconds) - What viewers will learn
3. MAIN CONTENT (5-8 minutes) - 3-5 key points with examples
4. CALL TO ACTION (30 seconds) - Like, subscribe, comment
5. OUTRO (15 seconds) - Thank you and next video teaser

Requirements:
- Conversational and engaging tone
- Include timestamps
- Target 10 minutes total
- End with strong CTA

Write the complete script:`;

    return await this.generateContent(prompt);
  }

  async generateSEO(title, script) {
    const prompt = `Create YouTube SEO optimization for video: "${title}"

Based on this script excerpt: ${script.substring(0, 500)}...

Return ONLY a JSON object:
{
  "description": "SEO-optimized description (300-400 words)",
  "tags": ["tag1", "tag2", "tag3"],
  "hashtags": ["#hashtag1", "#hashtag2"],
  "category": "Technology",
  "suggestedTitle": "Alternative title for better CTR"
}`;

    const response = await this.generateContent(prompt);
    return this.parseJSON(response);
  }

  async designThumbnail(title) {
    const prompt = `Design a YouTube thumbnail for: "${title}"

Return ONLY a JSON object:
{
  "mainText": "3-6 word text overlay",
  "textColor": "#FFFFFF",
  "backgroundColor": "#FF0000",
  "accentColor": "#FFFF00",
  "layout": "center-text",
  "mood": "exciting"
}`;

    const response = await this.generateContent(prompt);
    return this.parseJSON(response);
  }

  async analyzePerformance(channelData) {
    const prompt = `Analyze this YouTube channel performance:

${JSON.stringify(channelData, null, 2)}

Provide insights and recommendations. Return ONLY JSON:
{
  "overallTrend": "growing",
  "strengths": ["strength1", "strength2"],
  "weaknesses": ["weakness1"],
  "recommendations": ["action1", "action2"],
  "topPerformingTopics": ["topic1"],
  "suggestedNextVideos": ["idea1", "idea2"]
}`;

    const response = await this.generateContent(prompt);
    return this.parseJSON(response);
  }

  async generateSocialPosts(videoTitle, videoDescription) {
    const prompt = `Create social media posts for YouTube video: "${videoTitle}"

Description: ${videoDescription.substring(0, 200)}

Return ONLY JSON:
{
  "twitter": "Tweet text (max 280 chars)",
  "facebook": "Facebook post",
  "instagram": "Instagram caption with hashtags",
  "linkedin": "Professional LinkedIn post"
}`;

    const response = await this.generateContent(prompt);
    return this.parseJSON(response);
  }

  parseJSON(text) {
    try {
      let cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const jsonMatch = cleaned.match(/[\[{][\s\S]*[\]}]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('No valid JSON found in response');
    } catch (error) {
      logger.error(`JSON parsing failed: ${error.message}`);
      logger.warning('Returning fallback data');
      
      // Return safe fallback data instead of null
      if (text.includes('title')) {
        // Likely trending topics request
        return [{
          title: "Getting Started with AI Automation",
          description: "Learn how to automate content creation with AI tools",
          keywords: ["AI", "Automation", "Technology"],
          trendScore: 75,
          estimatedViews: 10000
        }];
      }
      return null;
    }
  }
}

module.exports = new GeminiService();