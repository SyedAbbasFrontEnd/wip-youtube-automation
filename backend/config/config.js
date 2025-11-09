require('dotenv').config();

module.exports = {
  server: {
    port: process.env.PORT || 3001,
    env: process.env.NODE_ENV || 'development'
  },
  
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: 'models/gemini-2.5-flash'
  },
  
  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY,
    clientId: process.env.YOUTUBE_CLIENT_ID,
    clientSecret: process.env.YOUTUBE_CLIENT_SECRET,
    refreshToken: process.env.YOUTUBE_REFRESH_TOKEN,
    redirectUri: 'http://localhost:3000/oauth2callback'
  },
  
  automation: {
    interval: parseInt(process.env.AUTOMATION_INTERVAL) || 6,
    defaultNiche: process.env.DEFAULT_NICHE || 'Technology',
    uploadFrequency: process.env.UPLOAD_FREQUENCY || 'daily'
  },
  
  paths: {
    output: './output',
    temp: './temp'
  }
};