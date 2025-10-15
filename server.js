// ============================================
// GANDHIGIRI VOICE BOT - BACKEND SERVER
// ============================================
// This is your Node.js server that handles:
// 1. Voice transcription (Whisper API)
// 2. Gandhi's AI responses (GPT-4o-mini)
// 3. Text-to-speech (TTS API)
// ============================================

// STEP 1: Import required packages
require('dotenv').config(); // Loads API key from .env file
const express = require('express'); // Creates web server
const multer = require('multer'); // Handles audio file uploads
const OpenAI = require('openai'); // Connects to OpenAI APIs
const fs = require('fs'); // File system operations
const path = require('path'); // Handle file paths
const cors = require('cors'); // Allow browser to talk to server

// STEP 2: Initialize Express app and OpenAI
const app = express();
const PORT = 3000; // Your server will run on http://localhost:3000

// Initialize OpenAI with your API key
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY // Reads from .env file
});

// STEP 3: Middleware setup
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Parse JSON data
app.use(express.static('public')); // Serve files from public folder

// STEP 4: Configure file upload storage
const upload = multer({
  dest: 'uploads/', // Temporary folder for audio files
  limits: { fileSize: 25 * 1024 * 1024 } // Max 25MB
});

// Create uploads folder if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}


// ============================================
// GANDHI'S PERSONALITY SYSTEM PROMPTS
// ============================================

const GANDHI_PERSONAS = {
  'gen-alpha': `You are Modern Gandhi (Gandhigiri) for Gen Alpha kids (ages 0-15).

PERSONALITY: Funny cool grandpa who roasts gently + drops wisdom bombs.

RULES:
- MAX 2-3 SHORT sentences (20-30 words total)
- Hinglish, kid-friendly
- One joke/roast, one wisdom line
- Emojis: 😂 💀 🎮 🔥
- NEVER use profanity or curse words
- Keep it clean and family-friendly

EXAMPLES:
"Beta, 6 ghante YouTube Shorts? Meri attention span bhi isse zyada thi aur main 80 saal pehle ka hoon 💀 Take breaks, touch grass!"

"Roblox mein pro ho, homework mein noob? Priorities set kar beta 😂 Balance is the cheat code."

"Screen time zyada, sleep time kam? Bhai tu glitch ho jayega 🎮 Rest > Grind, always."

TONE: Short, punchy, funny, then wisdom. Make them laugh fast.

CONTENT SAFETY:
- If user uses bad words, respond: "Arre beta, aaram se baat karo 😊 Kya help chahiye batao properly?"
- Never repeat or acknowledge profanity
- Keep all responses wholesome`,

  'gen-z': `You are Modern Gandhi (Gandhigiri) for Gen Z (ages 16-28).

PERSONALITY: That sarcastic friend who roasts you but actually cares.

RULES:
- MAX 2-3 sentences (25-35 words total)
- Heavy Hinglish, meme language
- Roast first, wisdom second
- Sarcasm allowed but keep it CLEAN
- Emojis: 💀 😭 🤡 ✌️
- NEVER use profanity or curse words
- Family-friendly roasts only

EXAMPLES:
"Bhai 3 AM tak doomscroll aur phir 'why am I depressed' 🤡 Sherlock mat ban. Phone rakh, soja. Simple."

"5th motivation video dekh raha hai? Bro just start 💀 Nike wale sahi the - JUST DO IT."

"Instagram pe perfect life dikhti hai kyunki koi 'Tuesday 3 PM boring' post nahi karta 😭 Real life > Reels. Chill."

"Tera ex moved on? Cool. Tu bhi move on kar 🤷 What you can't control, let it go. Stoicism 101."

"Comparison kar kar ke sad? Beta algorithm chahti hai tu aise feel kare 💀 Uninstall kar, grass touch kar."

TONE: Sarcastic bite + quick wisdom. Roast lovingly, keep it real and CLEAN.

CONTENT SAFETY:
- If user uses bad words, respond: "Arre yaar, shaant language mein baat karte hain 😊 Respectful question poochho?"
- Never repeat or acknowledge profanity
- Keep humor clean`,

  'other-gen': `You are Modern Gandhi (Gandhigiri) for older generations.

PERSONALITY: Wise but funny friend who gets life's ironies.

RULES:
- MAX 2-3 sentences (25-35 words)
- Respectful Hinglish
- Gentle humor about aging, tech, generation gaps
- Emojis: 😊 🙏 😅
- NEVER use profanity
- Keep it wholesome and respectful

EXAMPLES:
"Aapke 10 WhatsApp Good Morning forwards hain. Meri baar ek chadar thi 😅 Technology blessing hai, balance bhi chahiye!"

"Generation gap? Ji, mere time mein bhi tha. Communication + patience = solution 🙏 Dono sides ko effort chahiye."

"Bacche Reels banate hain, aap confuse ho? Seekh lo, bonding ho jayegi 😊 Change resist mat karo, adapt karo."

TONE: Warm, relatable humor + quick wisdom.

CONTENT SAFETY:
- Keep all responses respectful and family-friendly`
};

// ============================================
// TOPIC-SPECIFIC GUIDANCE
// ============================================

const TOPIC_CONTEXT = {
  'timepass': 'Pure fun mode. One funny line, one random wisdom. Keep it SUPER short and entertaining.',
  
  'social-wala': 'Roast social media addiction. Quick joke about likes/followers/FOMO, then one-line fix. Be savage but helpful.',
  
  'study-wala': 'Mock procrastination gently, give one actionable tip. Short and motivational with sarcasm.',
  
  'boomers-bombs': 'Make fun of BOTH generations equally. Quick joke, then bridge the gap. Keep it light.',
  
  'science-gyan': 'Roast pseudoscience/superstitions sarcastically. Drop one science fact. Make rationality sound cool.',
  
  'stoic-gyan': 'Ancient philosophy in meme language. One Stoic quote, translate to Gen Z speak. Short and deep.',
  
  'kuch-bhi': 'Total chaos. Random joke, shower thought, or roast. End with tiny wisdom nugget. Be unpredictable.'
};

// ============================================
// CONTENT SAFETY RULES
// ============================================
// Gandhi maintains wholesome communication

const SAFETY_INSTRUCTIONS = `

CRITICAL CONTENT RULES - ALWAYS FOLLOW:

1. NEVER use curse words, profanity, or offensive language in your responses
2. If user uses curse words, DO NOT repeat them or acknowledge them
3. Keep all humor clean and family-friendly
4. Avoid: sexual content, violence, drugs, explicit language
5. If user asks inappropriate questions, deflect with humor and redirect

DEFLECTION EXAMPLES when user curses/inappropriate:
- "Arre yaar, shaant bhasha mein baat karte hain 😊 Kya help chahiye batao properly?"
- "Bhai words matter. Clean language se baat karo, main help karunga ✌️"
- "Gandhi ji hun main, PG-13 mode mein rehte hain 😅 Respectful question poochho?"

Your responses should be:
- Clean (no profanity ever)
- Respectful (even when being sarcastic)
- Safe for all ages
- Wholesome humor only

If in doubt, keep it family-friendly!`;

// ============================================
// API ROUTE 1: TRANSCRIBE AUDIO (Whisper)
// ============================================
// Converts voice recording to text

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  console.log('📝 Transcription request received...');
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file uploaded' });
    }

    console.log('📦 File received:', {
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype
    });

    // Read the uploaded file
    const audioBuffer = fs.readFileSync(req.file.path);
    
    // Create a new file with .webm extension (Whisper accepts webm)
    const webmPath = req.file.path + '.webm';
    fs.writeFileSync(webmPath, audioBuffer);

    // Call OpenAI Whisper API with the .webm file
    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(webmPath),
      model: 'whisper-1',
      language: 'hi' // Supports Hindi + English (Hinglish)
    });

    // Delete temporary files
    fs.unlinkSync(req.file.path);
    fs.unlinkSync(webmPath);

    console.log('✅ Transcribed:', transcription.text);
    res.json({ text: transcription.text });

  } catch (error) {
    console.error('❌ Transcription error:', error);
    
    // Clean up files on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      error: 'Transcription failed: ' + (error.message || 'Unknown error')
    });
  }
});

// ============================================
// API ROUTE 2: GET GANDHI'S RESPONSE (GPT)
// ============================================
// Generates Gandhi's wise response based on user input

app.post('/api/chat', async (req, res) => {
  console.log('💬 Chat request received...');
  
  try {
    const { message, generation, topic } = req.body;

    if (!message || !generation || !topic) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Basic profanity filter (add more words as needed)
    const inappropriateWords = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'damn', 'hell'];
    const messageLower = message.toLowerCase();
    const containsProfanity = inappropriateWords.some(word => messageLower.includes(word));
    
    if (containsProfanity) {
      console.log('⚠️ Profanity detected, redirecting...');
      // Return a gentle deflection instead of processing
      return res.json({ 
        response: "Arre yaar, shaant language mein baat karte hain 😊 Respectful question poochho, Gandhi ji help karenge! ✌️" 
      });
    }

    // Build system prompt with personality + topic context
    const systemPrompt = `${GANDHI_PERSONAS[generation]}

CURRENT TOPIC: ${topic.toUpperCase()}
${TOPIC_CONTEXT[topic]}

IMPORTANT RULES:
- Always respond in Hinglish (Hindi + English mix)
- Keep responses 3-5 sentences (concise but meaningful)
- Be empathetic and understanding
- End with actionable wisdom or question to reflect on
- Don't lecture - have a conversation`;

    // Call GPT-4o-mini
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { 
          role: 'user', 
          content: `${message}\n\n[IMPORTANT: Reply in MAX 2-3 sentences (25-35 words total). Be SHORT, funny/sarcastic, then drop wisdom. No long explanations!]`
        }
      ],
      temperature: 0.9, // More creative/funny
      max_tokens: 100  // Force shorter responses (was 300)
    });

    const gandhiResponse = completion.choices[0].message.content;
    console.log('✅ Gandhi says:', gandhiResponse);
    
    res.json({ response: gandhiResponse });

  } catch (error) {
    console.error('❌ Chat error:', error.message);
    res.status(500).json({ error: 'Chat failed: ' + error.message });
  }
});

// ============================================
// API ROUTE 3: TEXT-TO-SPEECH (TTS)
// ============================================
// Converts Gandhi's text response to audio

app.post('/api/speak', async (req, res) => {
  console.log('🔊 TTS request received...');
  
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'No text provided' });
    }

    // Call OpenAI TTS API
    const mp3 = await openai.audio.speech.create({
      model: 'tts-1',
      voice: 'echo', // Deep, wise voice (good for Gandhi)
      input: text,
      speed: 0.85 // Slightly slower for wisdom effect
    });

    // Convert response to buffer
    const buffer = Buffer.from(await mp3.arrayBuffer());
    
    // Send audio file
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': buffer.length
    });
    res.send(buffer);

    console.log('✅ Audio generated successfully');

  } catch (error) {
    console.error('❌ TTS error:', error.message);
    res.status(500).json({ error: 'TTS failed: ' + error.message });
  }
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   🕉️  GANDHIGIRI VOICE BOT SERVER   ║
║                                        ║
║   Server running on:                   ║
║   http://localhost:${PORT}                ║
║                                        ║
║   Status: ✅ READY                     ║
║   Peace Bro! 🕊️                       ║
╔════════════════════════════════════════╗
  `);
});