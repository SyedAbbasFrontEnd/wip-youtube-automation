const axios = require('axios');

async function checkScripts() {
  try {
    const response = await axios.get('http://localhost:3001/api/videos/scripts');
    console.log(`\n✅ Found ${response.data.length} scripts:\n`);
    
    response.data.forEach((script, i) => {
      console.log(`${i + 1}. ${script.topic.title}`);
      console.log(`   ID: ${script.id}`);
      console.log(`   Status: ${script.status}`);
      console.log(`   Created: ${script.createdAt}\n`);
    });
    
    if (response.data.length === 0) {
      console.log('❌ No scripts found. Run automation first!\n');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkScripts();