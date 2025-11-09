const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
const { exec } = require('child_process');

class VideoGenerator {
  constructor() {
    this.outputDir = path.join(__dirname, 'output');
    this.tempDir = path.join(__dirname, 'temp');
    this.initDirectories();
  }

  async initDirectories() {
    await fs.mkdir(this.outputDir, { recursive: true });
    await fs.mkdir(this.tempDir, { recursive: true });
  }

  async createSceneImage(sceneData, index) {
    const width = 1920;
    const height = 1080;

    const textLines = this.wrapText(sceneData.text, 35);
    let yPosition = 400;
    const lineHeight = 80;
    
    let textSvg = '';
    textLines.forEach(line => {
      textSvg += `
        <text x="960" y="${yPosition}" 
              font-family="Arial, sans-serif" 
              font-size="60" 
              font-weight="bold" 
              fill="white" 
              text-anchor="middle"
              stroke="black" 
              stroke-width="3">
          ${this.escapeXml(line)}
        </text>
      `;
      yPosition += lineHeight;
    });

    const fullSvg = `
      <svg width="${width}" height="${height}">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${sceneData.bgColor1 || '#667eea'};stop-opacity:1" />
            <stop offset="100%" style="stop-color:${sceneData.bgColor2 || '#764ba2'};stop-opacity:1" />
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#grad)" />
        ${textSvg}
        <text x="1850" y="1040" 
              font-family="Arial" 
              font-size="30" 
              fill="rgba(255,255,255,0.6)" 
              text-anchor="end">
          ${index + 1}
        </text>
      </svg>
    `;

    const imagePath = path.join(this.tempDir, `scene_${index}.jpg`);

    await sharp(Buffer.from(fullSvg))
      .jpeg({ quality: 95 })
      .toFile(imagePath);

    console.log(`  ✓ Scene ${index + 1} created`);
    return imagePath;
  }

  wrapText(text, maxCharsPerLine) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach(word => {
      if ((currentLine + word).length <= maxCharsPerLine) {
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    });
    
    if (currentLine) lines.push(currentLine);
    return lines.slice(0, 4);
  }

  escapeXml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  getRandomColor() {
    const colors = [
      '#667eea', '#764ba2', '#f093fb', '#4facfe',
      '#fa709a', '#fee140', '#30cfd0', '#a8edea',
      '#ff6b6b', '#4ecdc4', '#45b7d1', '#f38181'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  parseScript(scriptContent) {
    const sections = scriptContent.split('\n\n').filter(s => s.trim());
    const scenes = [];
    
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i].trim();
      const wordCount = section.split(' ').length;
      const duration = Math.max(3, Math.ceil((wordCount / 150) * 60));
      
      scenes.push({
        id: i,
        text: section,
        duration,
        bgColor1: this.getRandomColor(),
        bgColor2: this.getRandomColor()
      });
    }

    return scenes;
  }

  // ✅ Replaced lavfi-based silent audio creation
//   async generateSilentAudio(outputPath, durationSeconds) {
//     return new Promise((resolve, reject) => {
//       const cmd = `ffmpeg -f s16le -ar 44100 -ac 2 -t ${durationSeconds} -i /dev/zero -c:a aac -b:a 192k "${outputPath}" -y`;
//       exec(cmd, (error, stdout, stderr) => {
//         if (error) {
//           console.error('Silent audio generation failed:', stderr);
//           reject(error);
//         } else {
//           resolve(outputPath);
//         }
//       });
//     });
//   }

async generateSilentAudio(outputPath, durationSeconds) {
  return new Promise((resolve, reject) => {
    // Detect platform (Windows vs Linux/Mac)
    const isWindows = process.platform === 'win32';
    const zeroInput = isWindows ? 'NUL' : '/dev/zero';

    // Generate silent audio without lavfi
    const cmd = `ffmpeg -f s16le -ar 44100 -ac 2 -t ${durationSeconds} -i ${zeroInput} -c:a aac -b:a 192k "${outputPath}" -y`;

    exec(cmd, (error, stdout, stderr) => {
      if (error) {
        console.error('Silent audio generation failed:', stderr);
        reject(new Error(`FFmpeg error: ${stderr}`));
      } else {
        resolve(outputPath);
      }
    });
  });
}

  async generateVideo(script, options = {}) {
    try {
      console.log('🎬 Starting video generation...');
      
      const videoId = `video_${Date.now()}`;
      const scenes = this.parseScript(script.content);
      
      console.log(`📝 Parsed ${scenes.length} scenes`);

      console.log('🎨 Generating scene images...');
      const sceneImages = [];
      
      for (let i = 0; i < scenes.length; i++) {
        const imagePath = await this.createSceneImage(scenes[i], i);
        sceneImages.push({
          path: imagePath,
          duration: scenes[i].duration
        });
      }

      console.log('🎵 Generating audio...');
      const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
      const audioPath = path.join(this.tempDir, `${videoId}_audio.mp3`);
      
      await this.generateSilentAudio(audioPath, totalDuration);

      console.log('🎥 Assembling video...');
      const videoPath = await this.assembleVideo(sceneImages, audioPath, videoId);

      console.log('✅ Video generation complete!');
      return videoPath;

    } catch (error) {
      console.error('❌ Video generation failed:', error);
      throw error;
    }
  }

  async assembleVideo(sceneImages, audioPath, videoId) {
    return new Promise((resolve, reject) => {
      const outputPath = path.join(this.outputDir, `${videoId}.mp4`);
      
      let filterComplex = '';
      
      sceneImages.forEach((scene, i) => {
        filterComplex += `[${i}:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30[v${i}];`;
      });
      
      filterComplex += sceneImages.map((_, i) => `[v${i}]`).join('') + `concat=n=${sceneImages.length}:v=1:a=0[outv]`;

      const ffmpegCmd = ffmpeg();
      
      sceneImages.forEach(scene => {
        ffmpegCmd
          .input(scene.path)
          .inputOptions(['-loop', '1', '-t', scene.duration.toString()]);
      });

      ffmpegCmd.input(audioPath);

      ffmpegCmd
        .complexFilter(filterComplex)
        .outputOptions([
          '-map', '[outv]',
          '-map', `${sceneImages.length}:a`,
          '-c:v', 'libx264',
          '-preset', 'medium',
          '-crf', '23',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac',
          '-b:a', '192k',
          '-shortest',
          '-movflags', '+faststart'
        ])
        .output(outputPath)
        .on('progress', (progress) => {
          if (progress.percent) {
            console.log(`  Progress: ${progress.percent.toFixed(1)}%`);
          }
        })
        .on('end', () => {
          console.log('✓ Video assembly complete');
          resolve(outputPath);
        })
        .on('error', (err) => {
          console.error('FFmpeg error:', err);
          reject(err);
        })
        .run();
    });
  }
}

module.exports = VideoGenerator;
