'use strict';

// ============================================================================
// MUSIC
// Six ambient tracks in assets/music/ play in a shuffled order, in the
// main menu and while the farm is being played. When one ends the next
// begins, and a reshuffled bag never starts with the track that just
// finished, so nothing repeats twice in a row. The MUSIC and MASTER
// VOLUME bars in Settings > Sound set the levels (persisted); M toggles
// the music volume off/on.
// ============================================================================

const MUSIC_TRACKS = [
  { title: 'Soft Fado', src: 'assets/music/soft-fado.mp3' },
  { title: 'Felt Piano Fade', src: 'assets/music/felt-piano-fade.mp3' },
  { title: 'Faded Morning Light', src: 'assets/music/faded-morning-light.mp3' },
  { title: 'Morning Arpeggios', src: 'assets/music/morning-arpeggios.mp3' },
  { title: 'Morning Quiet', src: 'assets/music/morning-quiet.mp3' },
  { title: 'Light in Coffee', src: 'assets/music/light-in-coffee.mp3' },
];
const MUSIC_VOLUME = 0.4;

// Short wood-menu click played for real button presses only (see
// handleClick). Deliberately independent of the MUSIC volume: music at
// zero silences only the soundtrack, never button/UI sounds. Clicks
// follow MASTER VOLUME only (see applyVolumes).
const clickAudio = new Audio('assets/sound/classic-menu-wood-398hz-10ms.wav');
clickAudio.preload = 'auto';
function playButtonClick() {
  try { clickAudio.currentTime = 0; } catch (e) { /* seek first, never block play */ }
  try {
    const attempt = clickAudio.play();
    if (attempt && attempt.catch) attempt.catch(() => {});
  } catch (e) { /* audio unavailable: stay silent */ }
}

// Pine-needles shake for rustling a tree canopy. Like the click, it
// follows MASTER VOLUME only and restarts cleanly on rapid rustles.
const rustleAudio = new Audio('assets/sound/pine-needles-shake-3376hz-1400ms.wav');
rustleAudio.preload = 'auto';
function playRustleSound() {
  try { rustleAudio.currentTime = 0; } catch (e) { /* seek first, never block play */ }
  try {
    const attempt = rustleAudio.play();
    if (attempt && attempt.catch) attempt.catch(() => {});
  } catch (e) { /* audio unavailable: stay silent */ }
}

// Windlass spin while collecting water at the well: played on press and
// restarted whenever it ends while still held, stopped on release. Like
// the other effects it follows MASTER VOLUME only.
const waterAudio = new Audio('assets/sound/quick-windlass-spin-74rpm-3.5s.wav');
waterAudio.preload = 'auto';
let lastWaterPlayAt = 0;
function playWaterSound() {
  lastWaterPlayAt = performance.now();
  // Seek and play in separate guards: on strict engines setting
  // currentTime before metadata loads can throw, and must never
  // prevent the spin from starting.
  try { waterAudio.currentTime = 0; } catch (e) { /* ignore seek failure */ }
  try {
    const attempt = waterAudio.play();
    if (attempt && attempt.catch) attempt.catch(() => {});
  } catch (e) { /* audio unavailable: stay silent */ }
}
function stopWaterSound() {
  try { waterAudio.pause(); } catch (e) { /* ignore */ }
  try { waterAudio.currentTime = 0; } catch (e) { /* ignore */ }
}

// Called every frame with whether the well is actively being held.
// Fully guarded: audio state must never disturb the refill itself.
function updateWaterSound(active) {
  try {
    if (active) {
      if (waterAudio.paused && performance.now() - lastWaterPlayAt > 120) playWaterSound();
    } else if (!waterAudio.paused) {
      stopWaterSound();
    }
  } catch (e) { /* ignore */ }
}

// Farm action sounds: tilling, planting, watering a bed and collecting coins.
// Each restarts from the top on every use and follows MASTER VOLUME only.
const tillAudio = new Audio('assets/sound/till-soil.wav');
const plantAudio = new Audio('assets/sound/plant-seed.wav');
const waterPlantAudio = new Audio('assets/sound/water-plant.wav');
const coinAudio = new Audio('assets/sound/coin-collect.wav');
for (const audio of [tillAudio, plantAudio, waterPlantAudio, coinAudio]) audio.preload = 'auto';
function playEffect(audio) {
  try { audio.currentTime = 0; } catch (e) { /* seek first, never block play */ }
  try {
    const attempt = audio.play();
    if (attempt && attempt.catch) attempt.catch(() => {});
  } catch (e) { /* audio unavailable: stay silent */ }
}
function playTillSound() { playEffect(tillAudio); }
function playPlantSound() { playEffect(plantAudio); }
function playWaterPlantSound() { playEffect(waterPlantAudio); }
function playCoinSound() { playEffect(coinAudio); }

let musicAudio = null;
let musicOrder = [];
let musicPos = 0;
let musicCurrent = -1;
let musicLastPlayed = -1;
let musicWanted = false;
// User volumes (0..1), persisted between visits: the soundtrack plays at
// musicVolume * masterVolume, button clicks at masterVolume only.
function loadVolume(key, fallback) {
  try {
    const v = parseFloat(localStorage.getItem(key));
    if (Number.isFinite(v)) return clamp(v, 0, 1);
  } catch (e) { /* storage unavailable */ }
  return fallback;
}
let musicVolume = loadVolume('grandmas-flowers-music-volume', MUSIC_VOLUME);
let masterVolume = loadVolume('grandmas-flowers-master-volume', 1);
let storedMusicVolume = musicVolume > 0 ? musicVolume : MUSIC_VOLUME;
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

function applyVolumes() {
  if (musicAudio) {
    musicAudio.volume = clamp(musicVolume * masterVolume, 0, 1);
    musicAudio.muted = musicAutoMuted;
  }
  clickAudio.volume = clamp(masterVolume, 0, 1);
  rustleAudio.volume = clamp(masterVolume, 0, 1);
  waterAudio.volume = clamp(masterVolume, 0, 1);
  for (const audio of [tillAudio, plantAudio, waterPlantAudio, coinAudio]) {
    audio.volume = clamp(masterVolume, 0, 1);
  }
}

function setMusicVolume(v) {
  musicVolume = clamp(v, 0, 1);
  if (musicVolume > 0) storedMusicVolume = musicVolume;
  try { localStorage.setItem('grandmas-flowers-music-volume', String(musicVolume)); } catch (e) { /* ignore */ }
  applyVolumes();
  return musicVolume;
}

function setMasterVolume(v) {
  masterVolume = clamp(v, 0, 1);
  try { localStorage.setItem('grandmas-flowers-master-volume', String(masterVolume)); } catch (e) { /* ignore */ }
  applyVolumes();
  return masterVolume;
}

function tryPlayMusic() {
  if (!musicAudio) return;
  const attempt = musicAudio.play();
  if (attempt && attempt.catch) {
    attempt.catch(() => {
      // Audible autoplay is blocked before a user gesture in most browsers.
      // Fall back to muted playback (allowed) so the track is already
      // rolling in the menu; the first gesture unmutes it via unlockMusic().
      if (!musicAutoMuted) {
        musicAutoMuted = true;
        applyVolumes();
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
  applyVolumes();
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
  // M key: drop the music volume to zero, or restore the last level.
  // Button clicks are unaffected (they follow MASTER VOLUME only).
  if (musicVolume > 0) setMusicVolume(0);
  else setMusicVolume(storedMusicVolume || MUSIC_VOLUME);
  return musicVolume === 0;
}

function unlockMusic() {
  musicAutoMuted = false;
  applyVolumes();
  startMusic();
}

// Browsers only allow sound after a user gesture, so the track starts muted
// on load (below) and the first click or key press unmutes it — this is what
// lets music play in the main menu. M toggles the music volume off/on.
window.addEventListener('pointerdown', unlockMusic);
window.addEventListener('keydown', (event) => {
  if (event.key && event.key.toLowerCase() === 'm') toggleMusicMute();
  unlockMusic();
});

// Start (muted if necessary) right away so the menu soundtrack is already
// rolling by the time the player first interacts.
startMusic();
