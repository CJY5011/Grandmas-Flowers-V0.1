'use strict';

// ============================================================================
// MUSIC
// Three ambient tracks in assets/music/ play in a shuffled order, in the
// main menu and while the farm is being played. When one ends the next
// begins, and a reshuffled bag never starts with the track that just
// finished, so nothing repeats twice in a row. Press M to mute or unmute.
// ============================================================================

const MUSIC_TRACKS = [
  { title: 'Soft Fado', src: 'assets/music/soft-fado.mp3' },
  { title: 'Felt Piano Fade', src: 'assets/music/felt-piano-fade.mp3' },
  { title: 'Faded Morning Light', src: 'assets/music/faded-morning-light.mp3' },
];
const MUSIC_VOLUME = 0.4;

let musicAudio = null;
let musicOrder = [];
let musicPos = 0;
let musicCurrent = -1;
let musicLastPlayed = -1;
let musicWanted = false;
let musicMuted = false;
// True while playback was started muted because the browser had not seen a
// user gesture yet; the first click or key press clears it and unmutes.
let musicAutoMuted = false;
let musicPausedByTab = false;
const musicFailed = new Set();

function shuffledMusicOrder() {
  const order = MUSIC_TRACKS.map((unused, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  // Never start a fresh bag with the track that just finished.
  if (order.length > 1 && order[0] === musicLastPlayed) {
    const tmp = order[0];
    order[0] = order[1];
    order[1] = tmp;
  }
  return order;
}

function syncMusicMute() {
  if (musicAudio) musicAudio.muted = musicMuted || musicAutoMuted;
}

function tryPlayMusic() {
  if (!musicAudio) return;
  const attempt = musicAudio.play();
  if (attempt && attempt.catch) {
    attempt.catch(() => {
      // Audible autoplay is blocked before a user gesture in most browsers.
      // Fall back to muted playback (allowed) so the track is already
      // rolling in the menu; the first gesture unmutes it via unlockMusic().
      if (!musicAutoMuted && !musicMuted) {
        musicAutoMuted = true;
        syncMusicMute();
        const retry = musicAudio.play();
        if (retry && retry.catch) retry.catch(() => {});
      }
    });
  }
}

function playMusicTrack(index) {
  musicCurrent = index;
  musicAudio.src = MUSIC_TRACKS[index].src;
  musicAudio.currentTime = 0;
  tryPlayMusic();
}

function advanceMusic() {
  if (musicCurrent >= 0) musicLastPlayed = musicCurrent;
  if (!musicWanted) return;
  for (let steps = 0; steps < MUSIC_TRACKS.length * 2 + 2; steps++) {
    musicPos++;
    if (musicPos >= musicOrder.length) {
      musicOrder = shuffledMusicOrder();
      musicPos = 0;
    }
    const next = musicOrder[musicPos];
    if (!musicFailed.has(next)) {
      playMusicTrack(next);
      return;
    }
  }
  musicWanted = false;
}

function ensureMusicPlayer() {
  if (musicAudio) return musicAudio;
  musicAudio = new Audio();
  musicAudio.preload = 'auto';
  musicAudio.volume = MUSIC_VOLUME;
  syncMusicMute();
  musicAudio.addEventListener('ended', advanceMusic);
  musicAudio.addEventListener('error', () => {
    if (musicCurrent >= 0) musicFailed.add(musicCurrent);
    if (musicFailed.size >= MUSIC_TRACKS.length) {
      musicWanted = false;
      return;
    }
    advanceMusic();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      musicPausedByTab = musicWanted && musicAudio && !musicAudio.paused;
      if (musicAudio) musicAudio.pause();
    } else if (musicPausedByTab) {
      musicPausedByTab = false;
      tryPlayMusic();
    }
  });
  return musicAudio;
}

function startMusic() {
  musicWanted = true;
  ensureMusicPlayer();
  if (!musicOrder.length) musicOrder = shuffledMusicOrder();
  if (musicCurrent < 0) {
    playMusicTrack(musicOrder[musicPos]);
  } else if (musicAudio.paused) {
    tryPlayMusic();
  }
}

function toggleMusicMute() {
  musicMuted = !musicMuted;
  syncMusicMute();
  return musicMuted;
}

function unlockMusic() {
  musicAutoMuted = false;
  syncMusicMute();
  startMusic();
}

// Browsers only allow sound after a user gesture, so the track starts muted
// on load (below) and the first click or key press unmutes it — this is what
// lets music play in the main menu. M toggles the mute at any time.
window.addEventListener('pointerdown', unlockMusic);
window.addEventListener('keydown', (event) => {
  if (event.key && event.key.toLowerCase() === 'm') toggleMusicMute();
  unlockMusic();
});

// Start (muted if necessary) right away so the menu soundtrack is already
// rolling by the time the player first interacts.
startMusic();
