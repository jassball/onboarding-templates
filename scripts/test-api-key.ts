import OpenAI from 'openai';
import { config } from 'dotenv';
import * as path from 'path';

// Load .env file
config({ path: path.join(process.cwd(), '.env') });

let apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.error('❌ OPENAI_API_KEY not found in .env file or environment');
  process.exit(1);
}

console.log('🔑 API Key found');
console.log(`   Raw length: ${apiKey.length} characters`);
console.log(`   First 20 chars: "${apiKey.substring(0, 20)}"`);
console.log(`   Starts with: "${apiKey.substring(0, Math.min(10, apiKey.length))}"`);

// Clean up the API key: remove quotes, trim whitespace, remove BOM
apiKey = apiKey.trim().replace(/^["']|["']$/g, '').replace(/^\uFEFF/, '');

// Fix common issue: if key starts with "k-proj-" instead of "sk-proj-", add the "s"
if (apiKey.startsWith('k-proj-') && !apiKey.startsWith('sk-proj-')) {
  console.warn('⚠️  Warning: API key appears to be missing leading "s"');
  console.warn('   Attempting to fix automatically...');
  apiKey = 's' + apiKey;
}

// Also check for "k-" pattern (missing "s" from "sk-")
if (apiKey.startsWith('k-') && !apiKey.startsWith('sk-') && !apiKey.startsWith('sk-proj-')) {
  console.warn('⚠️  Warning: API key appears to be missing leading "s"');
  console.warn('   Attempting to fix automatically...');
  apiKey = 's' + apiKey;
}

console.log(`   Cleaned length: ${apiKey.length} characters`);
console.log(`   Cleaned starts with: "${apiKey.substring(0, Math.min(10, apiKey.length))}"`);

if (!apiKey.startsWith('sk-') && !apiKey.startsWith('sk-proj-')) {
  console.error('❌ API key format is incorrect (should start with "sk-" or "sk-proj-")');
  console.error(`   Received: "${apiKey.substring(0, 10)}..."`);
  process.exit(1);
}

console.log('\n🧪 Testing API key with OpenAI...\n');

const openai = new OpenAI({ apiKey: apiKey.trim() });

openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Say "Hello" if you can read this.' }],
  max_tokens: 10,
})
  .then((response) => {
    console.log('✅ API key is valid!');
    console.log(`   Response: ${response.choices[0]?.message?.content}`);
  })
  .catch((error) => {
    if (error instanceof OpenAI.APIError) {
      console.error(`❌ API Error (${error.status}): ${error.message}`);
      if (error.status === 401) {
        console.error('\nThis means your API key is incorrect or invalid.');
        console.error('Please check:');
        console.error('  1. The key in your .env file is correct');
        console.error('  2. The key hasn\'t been revoked');
        console.error('  3. You have access to the model you\'re trying to use');
      }
    } else {
      console.error('❌ Error:', error);
    }
    process.exit(1);
  });

