const soundtrack = document.getElementById('portfolio-soundtrack');
const soundtrackButton = document.querySelector('[data-soundtrack]');
const soundtrackState = soundtrackButton.querySelector('[data-soundtrack-state]');
const portfolioVideos = [...document.querySelectorAll('video')];
const preferenceKey = 'jane-portfolio-soundtrack';
const positionKey = preferenceKey + '-time';
const musicVolume = .16;
let enabled = false;
let needsGesture = false;
let fadeFrame;
let playRequest = 0;
let resumeAt = 0;

function restoreMusic() {
    try {
        enabled = sessionStorage.getItem(preferenceKey) === 'on';
        resumeAt = Number(sessionStorage.getItem(positionKey)) || 0;
    } catch { /* Playback still works without storage. */ }
    if (soundtrack.readyState >= 1) seekToSavedTime();
}

function seekToSavedTime() {
    if (resumeAt > 0 && resumeAt < soundtrack.duration) soundtrack.currentTime = resumeAt;
    resumeAt = 0;
}

function savePosition() {
    if (!soundtrack.currentTime || soundtrack.seeking) return;
    try {
        sessionStorage.setItem(positionKey, String(soundtrack.currentTime));
    } catch { /* Storage is optional. */ }
}

function displayMusic(label) {
    soundtrackButton.setAttribute('aria-pressed', String(enabled && !needsGesture));
    soundtrackButton.toggleAttribute('data-playing', label === 'On');
    soundtrackState.textContent = label;
}

function fadeTo(target, duration, complete) {
    cancelAnimationFrame(fadeFrame);
    const initial = soundtrack.volume;
    const start = performance.now();
    function step(now) {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        soundtrack.volume = initial + (target - initial) * t * t * (3 - 2 * t);
        if (t < 1) fadeFrame = requestAnimationFrame(step);
        else complete?.();
    }
    fadeFrame = requestAnimationFrame(step);
}

function stopMusic() {
    cancelAnimationFrame(fadeFrame);
    soundtrack.pause();
    soundtrack.volume = 0;
    savePosition();
}

function blocked() {
    return document.hidden || portfolioVideos.some(video => !video.paused && !video.ended);
}

function syncMusic() {
    const request = ++playRequest;
    cancelAnimationFrame(fadeFrame);
    if (!enabled || blocked()) {
        displayMusic(enabled ? 'Paused' : 'Off');
        if (document.hidden || soundtrack.paused || !soundtrack.volume) stopMusic();
        else fadeTo(0, enabled ? 150 : 400, stopMusic);
        return;
    }
    if (needsGesture) {
        displayMusic('Play');
        return;
    }
    displayMusic('Starting');
    soundtrack.play().then(() => {
        if (request !== playRequest) return;
        displayMusic('On');
        fadeTo(musicVolume, 850);
    }).catch(error => {
        if (request !== playRequest) return;
        needsGesture = error.name === 'NotAllowedError';
        if (!needsGesture) enabled = false;
        displayMusic(needsGesture ? 'Play' : 'Unavailable');
    });
}

soundtrackButton.addEventListener('click', () => {
    enabled = needsGesture || !enabled;
    needsGesture = false;
    try {
        sessionStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch { /* Keep the choice for this page. */ }
    syncMusic();
});

// A browser may require fresh user interaction after a full page navigation.
function resumeAfterGesture(event) {
    if (!enabled || !needsGesture || !event.isTrusted || blocked()) return;
    if (event.target.closest?.('[data-soundtrack], video, a[href]')) return;
    needsGesture = false;
    syncMusic();
}
document.addEventListener('click', resumeAfterGesture);
document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') resumeAfterGesture(event);
});

soundtrack.addEventListener('loadedmetadata', seekToSavedTime);
soundtrack.addEventListener('waiting', () => {
    if (enabled && !blocked() && !soundtrack.paused) displayMusic('Starting');
});
soundtrack.addEventListener('playing', () => {
    if (enabled && !blocked()) displayMusic('On');
});
portfolioVideos.forEach(video => {
    ['play', 'pause', 'ended', 'error'].forEach(event => video.addEventListener(event, syncMusic));
});
document.addEventListener('visibilitychange', syncMusic);
window.addEventListener('pagehide', () => {
    ++playRequest;
    stopMusic();
});
window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    restoreMusic();
    needsGesture = false;
    syncMusic();
});

soundtrack.volume = 0;
soundtrackButton.hidden = false;
restoreMusic();
syncMusic();
