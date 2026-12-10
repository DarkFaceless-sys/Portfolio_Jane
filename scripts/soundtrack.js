const soundtrack = document.getElementById('portfolio-soundtrack');
const soundtrackButton = document.querySelector('[data-soundtrack]');
const soundtrackState = soundtrackButton.querySelector('[data-soundtrack-state]');
const soundtrackPreference = 'jane-portfolio-soundtrack';
const portfolioVideos = [...document.querySelectorAll('video')];
let soundtrackEnabled = false;
let soundtrackPlaying = false;
let awaitingGesture = false;

function readSoundtrackPreference() {
    try {
        return sessionStorage.getItem(soundtrackPreference) !== 'off';
    } catch {
        return true;
    }
}

function displaySoundtrackState(label) {
    soundtrackButton.setAttribute('aria-pressed', String(soundtrackEnabled && !awaitingGesture));
    soundtrackButton.toggleAttribute('data-playing', soundtrackPlaying && !soundtrack.paused);
    soundtrackState.textContent = label;
}

function setSoundtrackEnabled(enabled) {
    soundtrackEnabled = enabled;
    awaitingGesture = false;
    try {
        sessionStorage.setItem(soundtrackPreference, enabled ? 'on' : 'off');
    } catch {
        // The control still works when browser storage is disabled.
    }
}

function syncSoundtrack() {
    const videoPlaying = portfolioVideos.some((video) => !video.paused && !video.ended);

    if (!soundtrackEnabled || videoPlaying || document.hidden) {
        soundtrack.pause();
        soundtrackPlaying = false;
        displaySoundtrackState(soundtrackEnabled ? 'Paused' : 'Off');
        return;
    }

    if (awaitingGesture) {
        displaySoundtrackState('Tap to play');
        return;
    }

    if (!soundtrack.paused) return;

    displaySoundtrackState('Starting');
    soundtrack.play().catch((error) => {
        if (error.name === 'AbortError' || !soundtrackEnabled) return;

        if (error.name === 'NotAllowedError') {
            awaitingGesture = true;
            displaySoundtrackState('Tap to play');
            return;
        }

        setSoundtrackEnabled(false);
        displaySoundtrackState('Unavailable');
    });
}

function startAfterGesture(event) {
    if (!awaitingGesture || !event.isTrusted || event.target.closest?.('[data-soundtrack], video')) return;

    awaitingGesture = false;
    syncSoundtrack();
}

soundtrack.addEventListener('playing', () => {
    soundtrackPlaying = true;
    displaySoundtrackState('On');
});
soundtrack.addEventListener('waiting', () => {
    if (soundtrack.paused) return;
    soundtrackPlaying = false;
    displaySoundtrackState('Starting');
});
soundtrackButton.addEventListener('click', () => {
    setSoundtrackEnabled(awaitingGesture || !soundtrackEnabled);
    syncSoundtrack();
});
document.addEventListener('click', startAfterGesture, true);
document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') startAfterGesture(event);
}, true);

portfolioVideos.forEach((video) => {
    ['play', 'pause', 'ended', 'error'].forEach((event) => video.addEventListener(event, syncSoundtrack));
});
document.addEventListener('visibilitychange', syncSoundtrack);
window.addEventListener('pagehide', () => soundtrack.pause());
window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        soundtrackEnabled = readSoundtrackPreference();
        awaitingGesture = false;
        syncSoundtrack();
    }
});

soundtrack.volume = .28;
soundtrackButton.hidden = false;
soundtrackEnabled = readSoundtrackPreference();
syncSoundtrack();
