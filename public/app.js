// ============================================
// GANDHIGIRI VOICE BOT - FRONTEND LOGIC
// ============================================
// Wait for page to fully load before attaching events
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('🕉️ Gandhigiri Voice Bot loaded successfully!');
    console.log('Peace Bro! ✌️');

    // STATE MANAGEMENT
    let selectedGeneration = null;
    let selectedTopic = null;
    let mediaRecorder = null;
    let audioChunks = [];
    let isRecording = false;

    // DOM ELEMENTS
    const stepGeneration = document.getElementById('step-generation');
    const stepTopic = document.getElementById('step-topic');
    const stepChat = document.getElementById('step-chat');
    const generationBtns = document.querySelectorAll('.generation-btn');
    const topicBtns = document.querySelectorAll('.topic-btn');
    const recordBtn = document.getElementById('record-btn');
    const backBtn = document.getElementById('back-btn');
    const statusDiv = document.getElementById('status');
    const conversation = document.getElementById('conversation');
    const audioPlayer = document.getElementById('audio-player');
    const loadingDiv = document.getElementById('loading');
    const selectedGenSpan = document.getElementById('selected-gen');
    const selectedTopicSpan = document.getElementById('selected-topic');

    // Debug: Check if elements exist
    console.log('🔍 Debug - Elements found:', {
        recordBtn: !!recordBtn,
        generationBtns: generationBtns.length,
        topicBtns: topicBtns.length
    });

    // ============================================
    // STEP 1: GENERATION SELECTION
    // ============================================

    generationBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            selectedGeneration = btn.dataset.gen;
            console.log('✅ Selected generation:', selectedGeneration);
            
            // Move to topic selection
            stepGeneration.classList.remove('active');
            stepTopic.classList.add('active');
        });
    });

    // ============================================
    // STEP 2: TOPIC SELECTION
    // ============================================

    topicBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            selectedTopic = btn.dataset.topic;
            console.log('✅ Selected topic:', selectedTopic);
            
            // Update display
            selectedGenSpan.textContent = selectedGeneration.toUpperCase().replace('-', ' ');
            selectedTopicSpan.textContent = btn.textContent.split('\n')[0].trim();
            
            // Move to chat interface
            stepTopic.classList.remove('active');
            stepChat.classList.add('active');
            
            // Initialize microphone
            initializeMicrophone();
        });
    });

    // ============================================
    // BACK BUTTON
    // ============================================

    backBtn.addEventListener('click', () => {
        stepChat.classList.remove('active');
        stepTopic.classList.add('active');
        
        // Clear conversation
        conversation.innerHTML = `
            <div class="message gandhi-greeting">
                <strong>Gandhi:</strong> Namaste! 🙏 Apna sawal poochho, main sun raha hoon.
            </div>
        `;
    });

    // ============================================
    // MICROPHONE INITIALIZATION
    // ============================================

    async function initializeMicrophone() {
        console.log('🎤 Initializing microphone...');
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            console.log('🎤 Microphone access granted');
            
            mediaRecorder = new MediaRecorder(stream);
            console.log('✅ MediaRecorder created:', mediaRecorder.state);
            
            // When audio data is available
            mediaRecorder.ondataavailable = (event) => {
                console.log('📦 Audio data received:', event.data.size, 'bytes');
                audioChunks.push(event.data);
            };
            
            // When recording stops
            mediaRecorder.onstop = async () => {
                console.log('⏹️ Recording stopped, processing...');
                const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                console.log('📦 Audio blob created:', audioBlob.size, 'bytes');
                audioChunks = [];
                
                // Process the recording
                await processVoiceInput(audioBlob);
            };
            
            updateStatus('Ready! Click and hold microphone to speak');
            
        } catch (error) {
            console.error('❌ Microphone error:', error);
            updateStatus('❌ Cannot access microphone. Please allow permissions.');
        }
    }

    // ============================================
    // RECORD BUTTON - MOUSE EVENTS
    // ============================================

    if (recordBtn) {
        console.log('✅ Attaching event listeners to record button');
        
        recordBtn.addEventListener('mousedown', (e) => {
            console.log('👆 Mouse down on record button');
            startRecording();
        });
        
        recordBtn.addEventListener('mouseup', (e) => {
            console.log('👆 Mouse up on record button');
            stopRecording();
        });
        
        recordBtn.addEventListener('mouseleave', () => {
            if (isRecording) {
                console.log('👆 Mouse left button while recording');
                stopRecording();
            }
        });

        // Touch events for mobile
        recordBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            console.log('👆 Touch start on record button');
            startRecording();
        });

        recordBtn.addEventListener('touchend', (e) => {
            e.preventDefault();
            console.log('👆 Touch end on record button');
            stopRecording();
        });
    } else {
        console.error('❌ Record button not found!');
    }

    // ============================================
    // START RECORDING
    // ============================================

    function startRecording() {
        console.log('🎙️ startRecording() called');
        console.log('   mediaRecorder exists:', !!mediaRecorder);
        console.log('   isRecording:', isRecording);
        
        if (!mediaRecorder) {
            console.error('❌ mediaRecorder is null - microphone not initialized yet');
            updateStatus('⚠️ Microphone not ready, please wait...');
            return;
        }
        
        if (isRecording) {
            console.log('⚠️ Already recording, ignoring');
            return;
        }
        
        console.log('🎙️ Starting recording...');
        isRecording = true;
        audioChunks = [];
        
        try {
            mediaRecorder.start();
            console.log('✅ MediaRecorder started, state:', mediaRecorder.state);
            
            // Update UI
            recordBtn.classList.add('recording');
            recordBtn.querySelector('.btn-text').textContent = 'Recording...';
            updateStatus('🔴 Recording... (Release to send)', 'recording');
        } catch (error) {
            console.error('❌ Error starting recording:', error);
            isRecording = false;
        }
    }

    // ============================================
    // STOP RECORDING
    // ============================================

    function stopRecording() {
        console.log('⏹️ stopRecording() called');
        console.log('   mediaRecorder exists:', !!mediaRecorder);
        console.log('   isRecording:', isRecording);
        
        if (!mediaRecorder) {
            console.error('❌ mediaRecorder is null');
            return;
        }
        
        if (!isRecording) {
            console.log('⚠️ Not recording, ignoring');
            return;
        }
        
        console.log('⏹️ Stopping recording...');
        isRecording = false;
        
        try {
            mediaRecorder.stop();
            console.log('✅ MediaRecorder stopped, state:', mediaRecorder.state);
            
            // Update UI
            recordBtn.classList.remove('recording');
            recordBtn.querySelector('.btn-text').textContent = 'Hold to Record';
            updateStatus('⏳ Processing your voice...', 'processing');
        } catch (error) {
            console.error('❌ Error stopping recording:', error);
        }
    }

    // ============================================
    // PROCESS VOICE INPUT
    // ============================================

    async function processVoiceInput(audioBlob) {
        showLoading(true);
        
        try {
            // STEP 1: Transcribe audio to text (Whisper API)
            console.log('📝 Step 1: Transcribing audio...');
            updateStatus('📝 Transcribing your voice...');
            
            const transcription = await transcribeAudio(audioBlob);
            console.log('✅ Transcription:', transcription);
            
            // Display user message
            addMessage('user', transcription);
            
            // STEP 2: Get Gandhi's response (GPT-4o-mini)
            console.log('🧠 Step 2: Getting Gandhi response...');
            updateStatus('🧠 Gandhi is thinking...');
            
            const gandhiResponse = await getGandhiResponse(transcription);
            console.log('✅ Gandhi says:', gandhiResponse);
            
            // Display Gandhi message
            addMessage('gandhi', gandhiResponse);
            
            // STEP 3: Convert to speech (TTS API)
            console.log('🔊 Step 3: Converting to speech...');
            updateStatus('🔊 Generating voice...');
            
            const audioUrl = await textToSpeech(gandhiResponse);
            
            // STEP 4: Play audio
            console.log('▶️ Step 4: Playing audio...');
            updateStatus('▶️ Gandhi is speaking...', 'speaking');
            
            await playAudio(audioUrl);
            
            // Ready for next question
            updateStatus('Ready! Click and hold to speak again');
            
        } catch (error) {
            console.error('❌ Error:', error);
            updateStatus('❌ Something went wrong: ' + error.message);
            addMessage('gandhi', 'Kshama karo, thoda technical problem aa gaya. Dobara try karo! 🙏');
        } finally {
            showLoading(false);
        }
    }

    // ============================================
    // API CALL 1: TRANSCRIBE AUDIO
    // ============================================

    async function transcribeAudio(audioBlob) {
        const formData = new FormData();
        formData.append('audio', audioBlob, 'recording.webm');
        
        const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error('Transcription failed: ' + errorText);
        }
        
        const data = await response.json();
        return data.text;
    }

    // ============================================
    // API CALL 2: GET GANDHI RESPONSE
    // ============================================

    async function getGandhiResponse(message) {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: message,
                generation: selectedGeneration,
                topic: selectedTopic
            })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error('Chat failed: ' + errorText);
        }
        
        const data = await response.json();
        return data.response;
    }

    // ============================================
    // API CALL 3: TEXT-TO-SPEECH
    // ============================================

    async function textToSpeech(text) {
        const response = await fetch('/api/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error('TTS failed: ' + errorText);
        }
        
        const audioBlob = await response.blob();
        return URL.createObjectURL(audioBlob);
    }

    // ============================================
    // PLAY AUDIO
    // ============================================

    function playAudio(audioUrl) {
        return new Promise((resolve) => {
            audioPlayer.src = audioUrl;
            audioPlayer.play();
            
            audioPlayer.onended = () => {
                resolve();
            };
        });
    }

    // ============================================
    // UI HELPER FUNCTIONS
    // ============================================

    function updateStatus(message, className = '') {
        statusDiv.textContent = message;
        statusDiv.className = 'status ' + className;
    }

    function addMessage(sender, text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        const senderName = sender === 'user' ? 'You' : 'Gandhi';
        messageDiv.innerHTML = `<strong>${senderName}:</strong> ${text}`;
        
        conversation.appendChild(messageDiv);
        conversation.scrollTop = conversation.scrollHeight;
    }

    function showLoading(show) {
        loadingDiv.style.display = show ? 'flex' : 'none';
    }

}); // End of DOMContentLoaded