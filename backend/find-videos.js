const fs = require('fs');
const path = require('path');

const outputDir = path.join(__dirname, 'output');

console.log('🎥 Looking for generated videos...\n');
console.log(`Output directory: ${outputDir}\n`);

if (!fs.existsSync(outputDir)) {
  console.log('❌ Output folder does not exist yet.');
  console.log('Videos will be created here after first generation.\n');
  process.exit(0);
}

const files = fs.readdirSync(outputDir);
const videos = files.filter(f => f.endsWith('.mp4'));

if (videos.length === 0) {
  console.log('📭 No videos generated yet.\n');
  console.log('To generate a video:');
  console.log('1. Start the backend: npm start');
  console.log('2. Open frontend: http://localhost:3000');
  console.log('3. Click "Start Automation"');
  console.log('4. Go to Scripts tab');
  console.log('5. Click "Generate Video" on any script\n');
} else {
  console.log(`✅ Found ${videos.length} video(s):\n`);
  
  videos.forEach((video, i) => {
    const videoPath = path.join(outputDir, video);
    const stats = fs.statSync(videoPath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    const created = stats.birthtime.toLocaleString();
    
    console.log(`${i + 1}. ${video}`);
    console.log(`   Size: ${sizeMB} MB`);
    console.log(`   Created: ${created}`);
    console.log(`   Path: ${videoPath}\n`);
  });
}