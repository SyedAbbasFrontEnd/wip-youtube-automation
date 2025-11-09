const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function checkFFmpeg() {
  console.log('🔍 Checking FFmpeg Installation\n');
  console.log('='.repeat(60));

  try {
    // Check FFmpeg version
    console.log('\n✓ Checking FFmpeg...');
    const { stdout: ffmpegVersion } = await execPromise('ffmpeg -version');
    const versionLine = ffmpegVersion.split('\n')[0];
    console.log('  ✅ FFmpeg installed:', versionLine);

    // Check FFprobe
    console.log('\n✓ Checking FFprobe...');
    const { stdout: ffprobeVersion } = await execPromise('ffprobe -version');
    const probeVersionLine = ffprobeVersion.split('\n')[0];
    console.log('  ✅ FFprobe installed:', probeVersionLine);

    // Check for lavfi support
    console.log('\n✓ Checking lavfi support...');
    const { stdout: formats } = await execPromise('ffmpeg -formats 2>&1');
    
    if (formats.includes('lavfi')) {
      console.log('  ✅ lavfi format is available');
    } else {
      console.log('  ⚠️  lavfi format NOT found in this FFmpeg build');
      console.log('     This might cause issues with video generation');
    }

    // Check available encoders
    console.log('\n✓ Checking video encoders...');
    const { stdout: encoders } = await execPromise('ffmpeg -encoders 2>&1');
    
    const importantEncoders = ['libx264', 'h264', 'mpeg4', 'png'];
    importantEncoders.forEach(encoder => {
      if (encoders.includes(encoder)) {
        console.log(`  ✅ ${encoder} available`);
      } else {
        console.log(`  ❌ ${encoder} NOT available`);
      }
    });

    console.log('\n' + '='.repeat(60));
    console.log('\n✅ FFmpeg is installed and working!\n');
    console.log('If you still get lavfi errors, try updating FFmpeg.\n');

  } catch (error) {
    console.log('\n' + '='.repeat(60));
    console.log('\n❌ FFmpeg is NOT installed or not in PATH!\n');
    console.log('🔧 Installation Instructions:\n');
    
    const platform = process.platform;
    
    if (platform === 'win32') {
      console.log('Windows:');
      console.log('1. Download from: https://www.gyan.dev/ffmpeg/builds/');
      console.log('2. Extract to C:\\ffmpeg');
      console.log('3. Add C:\\ffmpeg\\bin to System PATH');
      console.log('4. Restart terminal and run: ffmpeg -version\n');
      console.log('OR use Chocolatey: choco install ffmpeg\n');
    } else if (platform === 'darwin') {
      console.log('macOS:');
      console.log('brew install ffmpeg\n');
    } else {
      console.log('Linux (Ubuntu/Debian):');
      console.log('sudo apt update');
      console.log('sudo apt install ffmpeg\n');
      console.log('Linux (CentOS/RHEL):');
      console.log('sudo yum install ffmpeg\n');
    }

    console.log('After installation, restart your terminal and backend server.\n');
  }
}

checkFFmpeg();