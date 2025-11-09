require('dotenv').config();

console.log('🧪 Testing System Configuration\n');

// Test 1: Environment Variables
console.log('1. Checking Environment Variables:');
console.log(`   ✓ GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? '✓ Set' : '✗ Missing'}`);
console.log(`   ✓ YOUTUBE_API_KEY: ${process.env.YOUTUBE_API_KEY ? '✓ Set' : '✗ Missing'}`);
console.log(`   ✓ YOUTUBE_CLIENT_ID: ${process.env.YOUTUBE_CLIENT_ID ? '✓ Set' : '✗ Missing'}`);
console.log(`   ✓ YOUTUBE_REFRESH_TOKEN: ${process.env.YOUTUBE_REFRESH_TOKEN ? '✓ Set' : '✗ Missing'}`);

// Test 2: Dependencies
console.log('\n2. Checking Dependencies:');
try {
  require('express');
  console.log('   ✓ express');
} catch (e) { console.log('   ✗ express'); }

try {
  require('@google/generative-ai');
  console.log('   ✓ @google/generative-ai');
} catch (e) { console.log('   ✗ @google/generative-ai'); }

try {
  require('googleapis');
  console.log('   ✓ googleapis');
} catch (e) { console.log('   ✗ googleapis'); }

try {
  require('sharp');
  console.log('   ✓ sharp');
} catch (e) { console.log('   ✗ sharp'); }

// Test 3: Folders
console.log('\n3. Checking Folders:');
const fs = require('fs');
console.log(`   ✓ output: ${fs.existsSync('./output') ? '✓ Exists' : '✗ Missing'}`);
console.log(`   ✓ temp: ${fs.existsSync('./temp') ? '✓ Exists' : '✗ Missing'}`);
console.log(`   ✓ logs: ${fs.existsSync('./logs') ? '✓ Exists' : '✗ Missing'}`);

console.log('\n✨ Configuration check complete!\n');