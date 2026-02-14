// ============================================
// SECURE JAVASCRIPT - WITH AUTOPLAY FOR SHARED LINKS
// ============================================

'use strict';

// ============================================
// SECURE UTILITY FUNCTIONS
// ============================================

function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
}

function validateNumber(num, min, max, defaultValue) {
    num = Number(num);
    if (isNaN(num) || !isFinite(num)) return defaultValue;
    if (min !== undefined && num < min) return min;
    if (max !== undefined && num > max) return max;
    return num;
}

function getElement(id) {
    const element = document.getElementById(id);
    if (!element) console.warn(`Element #${id} not found`);
    return element;
}

const eventCleanup = new Set();

function addSecureEvent(element, event, handler, options = {}) {
    if (!element) return;
    const wrappedHandler = (e) => {
        try { handler(e); } catch (error) { console.error('Event error:', error); }
    };
    element.addEventListener(event, wrappedHandler, options);
    eventCleanup.add({ element, event, handler: wrappedHandler });
}

// ============================================
// GET ELEMENTS
// ============================================

const audio = getElement("audio");
const handle = getElement("handle");
const waveform = getElement("waveform");
const vinyl = getElement("vinyl");
const windBox = getElement("windBox");
const photos = document.querySelectorAll(".photos img");
const lovePopup = getElement("lovePopup");
const finalMsg = getElement("finalMsg");
const lock = getElement("lock");
const player = getElement("player");
const unlockHandle = getElement("unlockHandle");
const unlockBar = getElement("unlockBar");
const songSelect = getElement("songSelect");
const songCards = document.querySelectorAll(".song-card");
const chooseAnotherBtn = getElement("chooseAnotherBtn");
const shareLoveBtn = getElement("shareLoveBtn");
const sharePopup = getElement("sharePopup");
const shareLinkInput = getElement("shareLinkInput");
const copyLinkBtn = getElement("copyLinkBtn");
const closeSharePopup = getElement("closeSharePopup");
const nowPlayingTitle = document.getElementById("nowPlayingTitle");

// ============================================
// CANVAS SETUP FOR PARTICLES
// ============================================

let canvas, ctx;
try {
    canvas = document.createElement('canvas');
    canvas.id = 'particleCanvas';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
} catch (error) { console.error('Canvas failed:', error); }

// ============================================
// VARIABLES
// ============================================

let energy = 0;
let spin = 0;
let started = false;
let photoIndex = 0;
let currentSong = null;
let AUDIO_START_TIME = 0;

// Message timing variables
let lastLoveMessageTime = 0;
let lastFinalMessageTime = 0;
const LOVE_MESSAGE_COOLDOWN = 40000; // 30 seconds
const FINAL_MESSAGE_COOLDOWN = 55000; // 45 seconds
const MESSAGE_DISPLAY_DURATION = 3000; // 3 seconds

// Song data
const songs = [
    { file: 'song1.mp4', vinyl: 'vinyl1.png', title: 'Raindance', artist: 'Dave & Tems', startTime: 0 },
    { file: 'song2.mp4', vinyl: 'vinyl2.png', title: 'Best Part', artist: 'Daniel Ceasar & H.E.R', startTime: 0 },
    { file: 'song3.mp4', vinyl: 'vinyl3.png', title: 'Until I Found You', artist: 'Stephen Snachez', startTime: 0 },
    { file: 'song4.mp4', vinyl: 'vinyl4.png', title: 'Angel', artist: 'Black Pumas', startTime: 0 },
    { file: 'song5.mp4', vinyl: 'vinyl5.png', title: 'Diamonds n Pearls', artist: 'OSA', startTime: 0 },
    { file: 'song6.mp4', vinyl: 'vinyl6.png', title: 'For Tonight', artist: 'Giveon', startTime: 0 }
];

// DRAG VARIABLES
let isDragging = false;
let currentX = 0;
let maxX = 0;
let handleWidth = 56;
let velocity = 0;
let lastX = 0;
let lastTime = 0;
let dragStartX = 0;
let handleStartX = 0;
let elasticOffset = 0;

// ============================================
// CREATE ELEMENTS
// ============================================

let glowEffect;
if (windBox) {
    glowEffect = document.createElement('div');
    glowEffect.className = 'glow-effect';
    windBox.appendChild(glowEffect);
}

let timeInfo;
if (windBox && windBox.parentNode) {
    timeInfo = document.createElement('div');
    timeInfo.className = 'time-info';
    timeInfo.innerHTML = '<span class="current-time">0:00</span><span class="total-time">0:00</span>';
    windBox.parentNode.insertBefore(timeInfo, windBox.nextSibling);
}

// ============================================
// PARTICLE SYSTEM
// ============================================

let particles = [];

class Particle {
    constructor(x, y) {
        this.x = validateNumber(x, 0, window.innerWidth, 0);
        this.y = validateNumber(y, 0, window.innerHeight, 0);
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 1) * 10;
        this.size = validateNumber(Math.random() * 8 + 4, 2, 20, 4);
        this.life = 1;
        this.decay = validateNumber(Math.random() * 0.02 + 0.01, 0.005, 0.05, 0.01);
        const hue = validateNumber(Math.random() * 30 + 45, 45, 75, 60);
        this.color = `hsl(${hue}, 100%, 70%)`;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2;
        this.life -= this.decay;
        this.size *= 0.98;
    }
    draw() {
        if (!ctx || this.size <= 0 || this.life <= 0) return;
        try {
            ctx.globalAlpha = validateNumber(this.life, 0, 1, 0.5);
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 15;
            ctx.fill();
            ctx.shadowBlur = 0;
        } catch (error) {}
    }
}

function animateParticles() {
    try {
        if (!ctx || !canvas) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (particles.length > 300) particles = particles.slice(-300);
        particles = particles.filter(p => p.life > 0);
        particles.forEach(p => { p.update(); p.draw(); });
    } catch (error) {}
    requestAnimationFrame(animateParticles);
}
animateParticles();

function resizeCanvas() {
    try {
        if (!canvas) return;
        canvas.width = validateNumber(window.innerWidth, 1, 4096, 300);
        canvas.height = validateNumber(window.innerHeight, 1, 4096, 600);
    } catch (error) {}
}
addSecureEvent(window, 'resize', () => { setTimeout(resizeCanvas, 100); });
resizeCanvas();

// ============================================
// LOCK SCREEN UNLOCK
// ============================================

function setupUnlock() {
    if (!unlockHandle || !unlockBar || !lock || !songSelect) return;
    
    let unlockPos = 0;
    let unlockDragging = false;
    let unlockStartX = 0;

    function startUnlockDrag(e) {
        e.preventDefault();
        unlockDragging = true;
        const clientX = e.type === "touchstart" ? e.touches[0].clientX : e.clientX;
        unlockStartX = clientX - unlockPos;
        unlockHandle.style.transition = 'none';
    }

    function onUnlockDrag(e) {
        if (!unlockDragging) return;
        e.preventDefault();
        
        try {
            const clientX = e.type === "touchmove" ? e.touches[0].clientX : e.clientX;
            let newX = clientX - unlockStartX;
            const maxUnlock = unlockBar.clientWidth - unlockHandle.offsetWidth;
            
            newX = validateNumber(newX, 0, maxUnlock, 0);
            unlockPos = newX;
            
            unlockHandle.style.transform = `translateX(${unlockPos}px)`;
            
            if (unlockPos >= maxUnlock - 5) {
                lock.classList.add("hidden");
                songSelect.classList.remove("hidden");
                unlockHandle.style.transition = 'transform 0.3s';
            }
        } catch (error) {}
    }

    function stopUnlockDrag() {
        unlockDragging = false;
    }

    addSecureEvent(unlockHandle, "mousedown", startUnlockDrag);
    addSecureEvent(unlockHandle, "touchstart", startUnlockDrag, { passive: false });
    addSecureEvent(document, "mousemove", onUnlockDrag);
    addSecureEvent(document, "touchmove", onUnlockDrag, { passive: false });
    addSecureEvent(document, "mouseup", stopUnlockDrag);
    addSecureEvent(document, "touchend", stopUnlockDrag);
}

// ============================================
// SONG SELECTION
// ============================================

songCards.forEach(card => {
    card.addEventListener('click', () => {
        // Get song data
        const songFile = card.dataset.song;
        const vinylFile = card.dataset.vinyl;
        const title = card.dataset.title;
        const artist = card.dataset.artist;
        const startTime = parseFloat(card.dataset.start) || 0;
        
        // Find full song data
        const selectedSong = songs.find(s => s.file === songFile) || {
            file: songFile,
            vinyl: vinylFile,
            title: title,
            artist: artist,
            startTime: startTime
        };
        
        // Load the song and go to player
        loadSongAndGoToPlayer(selectedSong);
    });
});

// Load song and go to player - FIXED WITH AUTOPLAY
function loadSongAndGoToPlayer(song) {
    if (!audio || !vinyl) return;
    
    // Store current song
    currentSong = song;
    
    // Update audio source
    audio.src = song.file;
    audio.load();
    
    // Update vinyl image
    vinyl.src = song.vinyl;
    
    // Update title
    if (nowPlayingTitle) {
        nowPlayingTitle.textContent = song.title;
    }
    
    // Set start time to 0 (beginning)
    AUDIO_START_TIME = 0;
    audio.currentTime = 0;
    
    // Hide song selection, show player
    songSelect.classList.add('hidden');
    player.classList.remove('hidden');
    
    // Start playing
    let playPromise = audio.play();
    
    // Handle autoplay restrictions
    if (playPromise !== undefined) {
        playPromise.catch(error => {
            console.log("Autoplay prevented, will play on first interaction");
            // Play will start when user drags the handle (already in your code)
        });
    }
    
    started = true;
    
    // Update handle position
    if (audio.duration && !isNaN(audio.duration)) {
        const progress = 0;
        currentX = progress * maxX;
        handle.style.transform = `translateX(${currentX}px)`;
        energy = progress * 100;
        updateGlow();
    }
}

// ============================================
// CHOOSE ANOTHER SONG BUTTON
// ============================================

if (chooseAnotherBtn) {
    chooseAnotherBtn.addEventListener('click', () => {
        // Hide player
        player.classList.add('hidden');
        
        // Show song selection
        songSelect.classList.remove('hidden');
        
        // Pause audio
        if (audio) {
            audio.pause();
            started = false;
        }
    });
}

// ============================================
// SHARE YOUR LOVE BUTTON
// ============================================

if (shareLoveBtn) {
    shareLoveBtn.addEventListener('click', () => {
        if (!currentSong) return;
        
        // Create shareable data
        const shareData = {
            file: currentSong.file,
            vinyl: currentSong.vinyl,
            title: currentSong.title,
            artist: currentSong.artist,
            startTime: 0
        };
        
        // Encode for URL
        const encoded = btoa(JSON.stringify(shareData));
        const shareLink = `${window.location.origin}${window.location.pathname}?gift=${encoded}`;
        
        // Show popup with link
        if (shareLinkInput) {
            shareLinkInput.value = shareLink;
        }
        
        if (sharePopup) {
            sharePopup.classList.remove('hidden');
        }
    });
}

// Copy link button
if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', () => {
        if (shareLinkInput) {
            shareLinkInput.select();
            document.execCommand('copy');
            copyLinkBtn.textContent = 'Copied! ✓';
            setTimeout(() => {
                copyLinkBtn.textContent = 'Copy';
            }, 2000);
        }
    });
}

// Close share popup
if (closeSharePopup) {
    closeSharePopup.addEventListener('click', () => {
        if (sharePopup) {
            sharePopup.classList.add('hidden');
        }
    });
}

// Click outside to close
if (sharePopup) {
    sharePopup.addEventListener('click', (e) => {
        if (e.target === sharePopup) {
            sharePopup.classList.add('hidden');
        }
    });
}

// ============================================
// CHECK FOR SHARED GIFT IN URL - FIXED WITH AUTOPLAY
// ============================================

function checkForGift() {
    const urlParams = new URLSearchParams(window.location.search);
    const giftData = urlParams.get('gift');
    
    if (giftData) {
        try {
            const decoded = atob(giftData);
            const songData = JSON.parse(decoded);
            
            // Hide lock and song selection
            lock.classList.add('hidden');
            songSelect.classList.add('hidden');
            
            // Show player
            player.classList.remove('hidden');
            
            // Load the song directly
            if (!audio || !vinyl) return;
            
            // Store current song
            currentSong = songData;
            
            // Update audio source
            audio.src = songData.file;
            audio.load();
            
            // Update vinyl image
            vinyl.src = songData.vinyl;
            
            // Update title
            if (nowPlayingTitle) {
                nowPlayingTitle.textContent = songData.title;
            }
            
            // Set start time to 0 (beginning)
            AUDIO_START_TIME = 0;
            audio.currentTime = 0;
            
            // IMPORTANT: Start playing immediately
            let playPromise = audio.play();
            
            // Handle autoplay restrictions (some browsers block autoplay)
            if (playPromise !== undefined) {
                playPromise.catch(error => {
                    console.log("Autoplay prevented, waiting for user interaction");
                    // Show a message that user needs to tap
                    const tapMsg = document.createElement('div');
                    tapMsg.textContent = 'Tap anywhere to play ❤️';
                    tapMsg.style.cssText = `
                        position: fixed;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        background: gold;
                        color: black;
                        padding: 15px 30px;
                        border-radius: 50px;
                        z-index: 1000;
                        font-weight: bold;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                        animation: fadeInOut 3s;
                    `;
                    document.body.appendChild(tapMsg);
                    
                    // Play on first tap
                    document.addEventListener('click', function playOnClick() {
                        audio.play();
                        document.removeEventListener('click', playOnClick);
                        if (tapMsg.parentNode) tapMsg.remove();
                    }, { once: true });
                    
                    setTimeout(() => {
                        if (tapMsg.parentNode) tapMsg.remove();
                    }, 3000);
                });
            }
            
            started = true;
            
            // Update handle position
            if (audio.duration && !isNaN(audio.duration)) {
                const progress = 0;
                currentX = progress * maxX;
                handle.style.transform = `translateX(${currentX}px)`;
                energy = progress * 100;
                updateGlow();
            }
            
        } catch (e) {
            console.error('Invalid gift link');
        }
    }
}

// ============================================
// DIMENSIONS AND GLOW
// ============================================

function updateDimensions() {
    try {
        if (!windBox || !handle) return;
        const windBoxWidth = windBox.offsetWidth;
        handleWidth = handle.offsetWidth;
        maxX = validateNumber(windBoxWidth - handleWidth - 14, 0, 1000, 200);
        if (currentX > maxX) {
            currentX = maxX;
            handle.style.transform = `translateX(${currentX}px)`;
        }
        updateGlow();
    } catch (error) {}
}

function updateGlow() {
    try {
        if (!glowEffect || !handle || maxX === 0) return;
        const progress = validateNumber(currentX / maxX, 0, 1, 0);
        const glowWidth = 30 + (progress * 100);
        const leftPos = currentX + handleWidth/2 - glowWidth/2;
        glowEffect.style.width = glowWidth + 'px';
        glowEffect.style.left = leftPos + 'px';
    } catch (error) {}
}

// ============================================
// WAVEFORM
// ============================================

function createWaveform() {
    try {
        if (!waveform) return;
        waveform.innerHTML = '';
        for (let j = 0; j < 60; j++) {
            let b = document.createElement("span");
            b.style.height = "5px";
            waveform.appendChild(b);
        }
    } catch (error) {}
}

// ============================================
// PHOTO SLIDESHOW
// ============================================

function startPhotoSlideshow() {
    if (!photos || photos.length === 0) return;
    setInterval(() => {
        try {
            photos[photoIndex].classList.remove("active");
            photoIndex = (photoIndex + 1) % photos.length;
            photos[photoIndex].classList.add("active");
        } catch (error) {}
    }, 3500);
}

// ============================================
// TIME DISPLAY
// ============================================

function updateTimeDisplay() {
    try {
        const current = document.querySelector('.current-time');
        const total = document.querySelector('.total-time');
        if (!current || !total || !audio) return;
        
        if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
            const currentTime = validateNumber(audio.currentTime, 0, audio.duration, 0);
            const duration = validateNumber(audio.duration, 0, 3600, 0);
            
            const currentMins = Math.floor(currentTime / 60);
            const currentSecs = Math.floor(currentTime % 60).toString().padStart(2, '0');
            const totalMins = Math.floor(duration / 60);
            const totalSecs = Math.floor(duration % 60).toString().padStart(2, '0');
            
            current.textContent = `${currentMins}:${currentSecs}`;
            total.textContent = `${totalMins}:${totalSecs}`;
        }
    } catch (error) {}
}

// ============================================
// MESSAGE DISPLAY FUNCTIONS
// ============================================

function showMessage(element) {
    if (!element) return;
    element.classList.remove("hidden");
    
    setTimeout(() => {
        element.classList.add("hidden");
    }, MESSAGE_DISPLAY_DURATION);
}

// ============================================
// DRAG HANDLING
// ============================================

function setupHandleDrag() {
    if (!handle) return;
    addSecureEvent(handle, "mousedown", startDrag);
    addSecureEvent(handle, "touchstart", startDrag, { passive: false });
    addSecureEvent(document, "mousemove", onDrag);
    addSecureEvent(document, "touchmove", onDrag, { passive: false });
    addSecureEvent(document, "mouseup", stopDrag);
    addSecureEvent(document, "touchend", stopDrag);
}

function startDrag(e) {
    try {
        e.preventDefault();
        e.stopPropagation();
        isDragging = true;
        handle.classList.add('grabbing');
        updateDimensions();
        const clientX = e.type === "touchstart" ? e.touches[0].clientX : e.clientX;
        dragStartX = clientX;
        handleStartX = currentX;
        lastX = clientX;
        lastTime = Date.now();
        velocity = 0;
        elasticOffset = 0;
    } catch (error) {}
}

function onDrag(e) {
    if (!isDragging) return;
    try {
        e.preventDefault();
        e.stopPropagation();
        const clientX = e.type === "touchmove" ? e.touches[0].clientX : e.clientX;
        
        const now = Date.now();
        const dt = now - lastTime;
        if (dt > 0) {
            velocity = ((clientX - lastX) / dt) * 15;
            velocity = validateNumber(velocity, -50, 50, 0);
        }
        
        let rawX = handleStartX + (clientX - dragStartX);
        
        if (rawX < 0) {
            elasticOffset = rawX * 0.3;
            rawX = 0;
        } else if (rawX > maxX) {
            elasticOffset = (rawX - maxX) * 0.3;
            rawX = maxX;
        } else {
            elasticOffset = 0;
        }
        
        currentX = rawX;
        handle.style.transform = `translateX(${currentX}px) translateX(${elasticOffset}px) scale(1.08)`;
        
        const progress = validateNumber(currentX / maxX, 0, 1, 0);
        if (audio && audio.duration && !isNaN(audio.duration)) {
            const timeRange = audio.duration - AUDIO_START_TIME;
            audio.currentTime = AUDIO_START_TIME + (progress * timeRange);
        }
        
        if (Math.random() > 0.4 && particles.length < 200) {
            const handleRect = handle.getBoundingClientRect();
            particles.push(new Particle(
                handleRect.left + handleRect.width/2,
                handleRect.top
            ));
        }
        
        energy = progress * 100;
        lastX = clientX;
        lastTime = now;
        updateGlow();
    } catch (error) {}
}

function stopDrag(e) {
    if (!isDragging) return;
    try {
        isDragging = false;
        handle.classList.remove('grabbing');
        if (Math.abs(velocity) > 0.1) {
            applyInertia();
        } else if (elasticOffset !== 0) {
            springBackElastic();
        }
        handle.style.transform = `translateX(${currentX}px) scale(1)`;
        updateGlow();
    } catch (error) {}
}

function applyInertia() {
    let inertiaVelocity = velocity;
    function inertiaStep() {
        try {
            if (isDragging) return;
            inertiaVelocity *= 0.95;
            let newX = currentX + inertiaVelocity;
            if (newX < 0) { newX = 0; inertiaVelocity = 0; }
            else if (newX > maxX) { newX = maxX; inertiaVelocity = 0; }
            currentX = newX;
            handle.style.transform = `translateX(${currentX}px)`;
            const progress = validateNumber(currentX / maxX, 0, 1, 0);
            if (audio && audio.duration && !isNaN(audio.duration)) {
                const timeRange = audio.duration - AUDIO_START_TIME;
                audio.currentTime = AUDIO_START_TIME + (progress * timeRange);
            }
            energy = progress * 100;
            updateGlow();
            if (Math.abs(inertiaVelocity) > 0.05) requestAnimationFrame(inertiaStep);
        } catch (error) {}
    }
    requestAnimationFrame(inertiaStep);
}

function springBackElastic() {
    function springStep() {
        try {
            if (isDragging) return;
            let target = currentX < 0 ? 0 : maxX;
            let diff = target - currentX;
            if (Math.abs(diff) < 0.1) {
                currentX = target;
                handle.style.transform = `translateX(${currentX}px)`;
                const progress = validateNumber(currentX / maxX, 0, 1, 0);
                if (audio && audio.duration && !isNaN(audio.duration)) {
                    const timeRange = audio.duration - AUDIO_START_TIME;
                    audio.currentTime = AUDIO_START_TIME + (progress * timeRange);
                }
                return;
            }
            currentX += diff * 0.2;
            handle.style.transform = `translateX(${currentX}px)`;
            const progress = validateNumber(currentX / maxX, 0, 1, 0);
            if (audio && audio.duration && !isNaN(audio.duration)) {
                const timeRange = audio.duration - AUDIO_START_TIME;
                audio.currentTime = AUDIO_START_TIME + (progress * timeRange);
            }
            energy = progress * 100;
            updateGlow();
            requestAnimationFrame(springStep);
        } catch (error) {}
    }
    requestAnimationFrame(springStep);
}

// ============================================
// FLOATING HEARTS
// ============================================

function startFloatingHearts() {
    setInterval(() => {
        try {
            if (started && audio && !audio.paused) {
                const heart = document.createElement('div');
                heart.innerHTML = '♡';
                heart.style.cssText = `
                    position: fixed;
                    left: ${Math.random() * 100}%;
                    bottom: 0;
                    font-size: 20px;
                    animation: floatUp 4s linear forwards;
                    pointer-events: none;
                    z-index: 100;
                    color: #ffd700;
                    text-shadow: 0 0 10px gold;
                `;
                document.body.appendChild(heart);
                setTimeout(() => { if (heart.parentNode) heart.remove(); }, 4000);
            }
        } catch (error) {}
    }, 1000);
}

// ============================================
// MAIN ANIMATION LOOP - WITH PERIODIC MESSAGES
// ============================================

setInterval(() => {
    try {
        if (!audio || !handle || !vinyl || !waveform) return;
        
        audio.playbackRate = 1.0;
        
        if (maxX === 0 && player && !player.classList.contains("hidden")) {
            updateDimensions();
        }
        
        if (!isDragging && started && audio.duration && !isNaN(audio.duration)) {
            let progress = 0;
            if (audio.currentTime >= AUDIO_START_TIME) {
                const timeRange = audio.duration - AUDIO_START_TIME;
                progress = (audio.currentTime - AUDIO_START_TIME) / timeRange;
                progress = validateNumber(progress, 0, 1, 0);
            } else {
                progress = 0;
                audio.currentTime = AUDIO_START_TIME;
            }
            currentX = progress * maxX;
            handle.style.transform = `translateX(${currentX}px)`;
            energy = progress * 100;
            updateGlow();
        }
        
        spin += energy * 0.15;
        vinyl.style.transform = `rotate(${spin}deg)`;
        
        const bars = waveform.children;
        for (let i = 0; i < bars.length; i++) {
            const bar = bars[i];
            if (bar) {
                const randomFactor = validateNumber(Math.random() * 0.8 + 0.2, 0.2, 1, 0.5);
                const height = validateNumber(energy * randomFactor * 0.9, 5, 55, 10);
                bar.style.height = height + "px";
                const opacity = validateNumber(0.3 + (energy / 100) * 0.7, 0.3, 1, 0.5);
                bar.style.opacity = opacity;
                const hue = validateNumber(45 + (energy / 100) * 20, 45, 65, 55);
                bar.style.background = `linear-gradient(to top, hsl(${hue}, 100%, 60%), hsl(${hue-10}, 100%, 70%))`;
            }
        }
        
        // ========== PERIODIC LOVE MESSAGE ==========
        if (lovePopup && started) {
            const now = Date.now();
            if (now - lastLoveMessageTime > LOVE_MESSAGE_COOLDOWN) {
                showMessage(lovePopup);
                lastLoveMessageTime = now;
            }
        }
        
        // ========== PERIODIC FINAL MESSAGE ==========
        if (finalMsg && started) {
            const now = Date.now();
            if (now - lastFinalMessageTime > FINAL_MESSAGE_COOLDOWN) {
                showMessage(finalMsg);
                lastFinalMessageTime = now;
            }
        }
        
        updateTimeDisplay();
    } catch (error) {}
}, 30);

// ============================================
// INITIALIZATION
// ============================================

function init() {
    try {
        // Check for shared gift first
        checkForGift();
        
        // Setup audio
        if (audio) {
            audio.preload = 'metadata';
            audio.crossOrigin = 'anonymous';
            audio.addEventListener('error', () => console.error('Audio error'));
            audio.playbackRate = 1.0;
            
            // Handle song ending
            audio.addEventListener('ended', function() {
                audio.currentTime = 0;
                audio.play().catch(() => {});
                
                if (audio.duration && !isNaN(audio.duration)) {
                    const progress = 0;
                    currentX = progress * maxX;
                    if (handle) handle.style.transform = `translateX(${currentX}px)`;
                    energy = progress * 100;
                }
                updateGlow();
                
                // Reset message timers for new loop
                lastLoveMessageTime = 0;
                lastFinalMessageTime = 0;
            });
        }
        
        setTimeout(() => {
            updateDimensions();
            updateTimeDisplay();
        }, 100);
        
        createWaveform();
        startPhotoSlideshow();
        setupUnlock();
        setupHandleDrag();
        
        addSecureEvent(window, "resize", () => {
            setTimeout(updateDimensions, 100);
        });
        
        setInterval(updateTimeDisplay, 100);
        startFloatingHearts();
        
    } catch (error) {
        console.error('Init failed:', error);
    }
}

// ============================================
// CLEANUP
// ============================================

window.addEventListener('beforeunload', () => {
    eventCleanup.forEach(item => {
        if (item.interval) clearInterval(item.interval);
        if (item.element && item.event && item.handler) {
            item.element.removeEventListener(item.event, item.handler);
        }
    });
    particles = [];
    if (audio) { audio.pause(); audio.src = ''; audio.load(); }
});

// ============================================
// START EVERYTHING
// ============================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}