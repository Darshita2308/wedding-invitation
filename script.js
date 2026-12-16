const archStage = document.getElementById('archStage');
const doorsWrapper = document.getElementById('doorsWrapper');
const openDoorBtn = document.getElementById('openDoorBtn');
const replayBtn = document.getElementById('replayBtn');
const invitationContent = document.getElementById('invitationContent');
const belowSections = document.getElementById('belowSections');
const patrikaSection = document.getElementById('invitation-card');
const scratchCardWrap = document.getElementById('scratchCardWrap');
const scratchUnderlay = document.getElementById('scratchUnderlay');
const scratchCanvas = document.getElementById('scratchCanvas');
const revealDateBtn = document.getElementById('revealDateBtn');
const swipeCue = document.getElementById('swipeCue');
const cdDays = document.getElementById('cdDays');
const cdHours = document.getElementById('cdHours');
const cdMinutes = document.getElementById('cdMinutes');
const cdSeconds = document.getElementById('cdSeconds');
const polaroidTrack = document.getElementById('polaroidTrack');
const polaroidPrev = document.getElementById('polaroidPrev');
const polaroidNext = document.getElementById('polaroidNext');
const ritualsTimeline = document.getElementById('ritualsTimeline');
const timelineRail = document.getElementById('timelineRail');
const timelinePlane = document.getElementById('timelinePlane');
const venueMapCanvas = document.getElementById('venueMapCanvas');
const mapZoomControls = document.getElementById('mapZoomControls');
const mapZoomIn = document.getElementById('mapZoomIn');
const mapZoomOut = document.getElementById('mapZoomOut');
const modeStyledMap = document.getElementById('modeStyledMap');
const modeGoogleMap = document.getElementById('modeGoogleMap');
const venueGoogleIframe = document.getElementById('venueGoogleIframe');
const mapPins = document.querySelectorAll('.map-pin');
const venueEventsTag = document.getElementById('venueEventsTag');
const venueTitle = document.getElementById('venueTitle');
const venueAddress = document.getElementById('venueAddress');
const venueTiming = document.getElementById('venueTiming');
const venueDirectionsLink = document.getElementById('venueDirectionsLink');
const doorStatus = document.getElementById('doorStatus');
const petalsLayer = document.getElementById('petalsLayer');
const bgMusic = document.getElementById('bgMusic');
const musicToggleBtn = document.getElementById('musicToggleBtn');

// Fallback for browsers without CSS sibling-index()
if (!CSS.supports('animation-delay: calc(sibling-index() * 0.1s)')) {
  const lines = document.querySelectorAll('#invitationContent .invite-line');
  lines.forEach((line, index) => {
    line.style.setProperty('--sibling-index', index + 1);
  });

  const patrikaItems = document.querySelectorAll('.patrika-content > .patrika-reveal');
  patrikaItems.forEach((item, index) => {
    item.style.setProperty('--sibling-index', index + 1);
  });
}

function createAmbientPetals() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || !petalsLayer) return;

  const petalCount = window.innerWidth < 640 ? 9 : 16;
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < petalCount; i += 1) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    const leftPct = ((i * 73 + 11) % 94) + 3;
    const sizePx = 10 + (i % 4) * 3;
    const durationSec = 9 + (i % 5) * 2.2;
    const delaySec = -((i * 1.9) % durationSec);
    const driftPx = ((i % 2 === 0 ? 1 : -1) * (24 + (i % 5) * 14));
    const spinDeg = (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 55);

    petal.style.setProperty('--petal-x', `${leftPct}%`);
    petal.style.setProperty('--petal-size', `${sizePx}px`);
    petal.style.setProperty('--petal-duration', `${durationSec}s`);
    petal.style.setProperty('--petal-delay', `${delaySec}s`);
    petal.style.setProperty('--petal-drift', `${driftPx}px`);
    petal.style.setProperty('--petal-spin', `${spinDeg}deg`);
    fragment.appendChild(petal);
  }

  petalsLayer.appendChild(fragment);
}

let patrikaObserver = null;

function observePatrikaReveal() {
  if (!patrikaSection) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    patrikaSection.classList.add('is-revealed');
    return;
  }

  if (patrikaObserver) patrikaObserver.disconnect();
  patrikaObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          patrikaSection.classList.add('is-revealed');
          patrikaObserver.disconnect();
          break;
        }
      }
    },
    { threshold: 0.15 }
  );
  patrikaObserver.observe(patrikaSection);
}

function openDoor() {
  if (archStage.classList.contains('is-open')) return;

  archStage.classList.add('is-open');
  openDoorBtn.setAttribute('aria-expanded', 'true');
  invitationContent.removeAttribute('inert');
  if (belowSections) {
    belowSections.hidden = false;
    observePatrikaReveal();
    initScratchCard();
    requestAnimationFrame(() => updateTimelinePlane());
  }
  replayBtn.hidden = false;
  startMusicOnOpen();
  doorStatus.textContent = 'Invitation opened: You are cordially invited to the wedding of Kartik and Priyanshi. Scroll down for the formal invitation and couple showcase.';
}

function replayDoor() {
  window.scrollTo({ top: 0 });
  archStage.classList.remove('is-open');
  openDoorBtn.setAttribute('aria-expanded', 'false');
  invitationContent.setAttribute('inert', '');
  if (patrikaObserver) patrikaObserver.disconnect();
  if (patrikaSection) {
    patrikaSection.classList.remove('is-revealed');
  }
  resetScratchState();
  if (belowSections) {
    belowSections.hidden = true;
  }
  replayBtn.hidden = true;
  doorStatus.textContent = 'Invitation door closed.';

  // Return focus cleanly to the primary trigger
  openDoorBtn.focus();
}

/* ============================================================
   Section 4: Interactive Golden Scratch Card
   ============================================================ */
let scratchCtx = null;
let scratchWidth = 0;
let scratchHeight = 0;
let isDrawingScratch = false;
let lastScratchPoint = null;
let scratchMoveCount = 0;
let isDateRevealed = false;
let scratchInitialized = false;
let watermarkImage = null;

function getWatermarkImage() {
  if (watermarkImage) return Promise.resolve(watermarkImage);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      watermarkImage = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = 'assets/ganesha-calligraphy.jpg';
  });
}

async function drawScratchFoil() {
  if (!scratchCanvas || !scratchCardWrap || isDateRevealed) return;
  const rect = scratchCardWrap.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  scratchWidth = rect.width;
  scratchHeight = rect.height;
  scratchCanvas.width = Math.round(scratchWidth * dpr);
  scratchCanvas.height = Math.round(scratchHeight * dpr);

  scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!scratchCtx) return;

  scratchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scratchCtx.globalCompositeOperation = 'source-over';

  // Rich brushed metallic gold base gradient
  const grad = scratchCtx.createLinearGradient(0, 0, scratchWidth, scratchHeight);
  grad.addColorStop(0, '#c69e4f');
  grad.addColorStop(0.28, '#f0d896');
  grad.addColorStop(0.54, '#d3aa59');
  grad.addColorStop(0.8, '#edd28b');
  grad.addColorStop(1, '#b88a3a');
  scratchCtx.fillStyle = grad;
  scratchCtx.fillRect(0, 0, scratchWidth, scratchHeight);

  // Subtle horizontal brushed sheen
  scratchCtx.strokeStyle = 'rgba(255, 250, 226, 0.14)';
  scratchCtx.lineWidth = 1;
  for (let y = 4; y < scratchHeight; y += 6) {
    scratchCtx.beginPath();
    scratchCtx.moveTo(0, y);
    scratchCtx.lineTo(scratchWidth, y);
    scratchCtx.stroke();
  }

  // Faint Ganesha calligraphy watermark blended onto the gold foil
  const wm = await getWatermarkImage();
  if (wm && !isDateRevealed) {
    const wmSize = Math.min(scratchWidth, scratchHeight) * 0.62;
    scratchCtx.save();
    scratchCtx.globalCompositeOperation = 'multiply';
    scratchCtx.globalAlpha = 0.16;
    scratchCtx.drawImage(
      wm,
      (scratchWidth - wmSize) / 2,
      (scratchHeight - wmSize) / 2 - scratchHeight * 0.04,
      wmSize,
      wmSize
    );
    scratchCtx.restore();
  }

  // Double inner border frame & corner flourishes
  const pad = Math.max(10, scratchWidth * 0.032);
  scratchCtx.strokeStyle = 'rgba(116, 76, 22, 0.45)';
  scratchCtx.lineWidth = 1.2;
  scratchCtx.strokeRect(pad, pad, scratchWidth - pad * 2, scratchHeight - pad * 2);

  scratchCtx.strokeStyle = 'rgba(255, 248, 220, 0.5)';
  scratchCtx.lineWidth = 0.8;
  scratchCtx.strokeRect(pad + 3, pad + 3, scratchWidth - (pad + 3) * 2, scratchHeight - (pad + 3) * 2);

  // Center stars divider
  const cx = scratchWidth / 2;
  const cy = scratchHeight * 0.45;
  scratchCtx.strokeStyle = 'rgba(116, 76, 22, 0.55)';
  scratchCtx.lineWidth = 1;
  scratchCtx.beginPath();
  scratchCtx.moveTo(cx - scratchWidth * 0.16, cy);
  scratchCtx.lineTo(cx - 24, cy);
  scratchCtx.moveTo(cx + 24, cy);
  scratchCtx.lineTo(cx + scratchWidth * 0.16, cy);
  scratchCtx.stroke();

  scratchCtx.fillStyle = '#734b16';
  scratchCtx.textAlign = 'center';
  scratchCtx.textBaseline = 'middle';
  scratchCtx.font = `${Math.round(Math.max(11, scratchWidth * 0.03))}px serif`;
  scratchCtx.fillText('✧   ✦   ✧', cx, cy);

  // Primary prompt copy on the foil
  const titleSize = Math.round(Math.max(15, Math.min(26, scratchWidth * 0.044)));
  scratchCtx.fillStyle = '#5e3b0f';
  scratchCtx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
  scratchCtx.fillText('Scratch To Reveal Our Wedding Date', cx, cy + titleSize * 1.45);
}

function getScratchPoint(event) {
  const rect = scratchCanvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function scratchStroke(from, to) {
  if (!scratchCtx || isDateRevealed) return;
  const brushRadius = Math.max(22, scratchWidth * 0.068);
  scratchCtx.save();
  scratchCtx.globalCompositeOperation = 'destination-out';
  scratchCtx.strokeStyle = '#000000';
  scratchCtx.lineCap = 'round';
  scratchCtx.lineJoin = 'round';
  scratchCtx.lineWidth = brushRadius * 2;
  scratchCtx.beginPath();
  scratchCtx.moveTo(from.x, from.y);
  scratchCtx.lineTo(to.x, to.y);
  scratchCtx.stroke();
  scratchCtx.restore();
}

function measureClearedRatio() {
  if (!scratchCtx || !scratchCanvas.width || !scratchCanvas.height) return 0;
  const { data } = scratchCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height);
  let cleared = 0;
  let total = 0;
  const stride = 16 * 4;
  for (let i = 3; i < data.length; i += stride) {
    total += 1;
    if (data[i] < 40) cleared += 1;
  }
  return total ? cleared / total : 0;
}

function revealSaveDate() {
  if (isDateRevealed) return;
  isDateRevealed = true;
  isDrawingScratch = false;
  if (scratchCardWrap) scratchCardWrap.classList.add('is-revealed');
  if (scratchUnderlay) scratchUnderlay.setAttribute('aria-hidden', 'false');
  if (swipeCue) swipeCue.textContent = 'WEDDING DATE REVEALED';
  if (revealDateBtn) revealDateBtn.textContent = 'Scratch Again';
  doorStatus.textContent = 'Wedding date revealed: Wednesday, 10 February 2027.';
}

function resetScratchState() {
  isDateRevealed = false;
  isDrawingScratch = false;
  lastScratchPoint = null;
  if (scratchCardWrap) scratchCardWrap.classList.remove('is-revealed');
  if (scratchUnderlay) scratchUnderlay.setAttribute('aria-hidden', 'true');
  if (swipeCue) swipeCue.textContent = 'GENTLY SWIPE TO REVEAL';
  if (revealDateBtn) revealDateBtn.textContent = 'Tap to Reveal Date';
}

function initScratchCard() {
  if (!scratchCanvas || !scratchCardWrap) return;

  if (!scratchInitialized) {
    scratchInitialized = true;

    scratchCanvas.addEventListener('pointerdown', (event) => {
      if (isDateRevealed) return;
      isDrawingScratch = true;
      scratchCanvas.setPointerCapture(event.pointerId);
      const pt = getScratchPoint(event);
      lastScratchPoint = pt;
      scratchStroke(pt, pt);
    });

    scratchCanvas.addEventListener('pointermove', (event) => {
      if (!isDrawingScratch || isDateRevealed) return;
      const pt = getScratchPoint(event);
      scratchStroke(lastScratchPoint || pt, pt);
      lastScratchPoint = pt;
      scratchMoveCount += 1;
      if (scratchMoveCount % 10 === 0 && measureClearedRatio() >= 0.4) {
        revealSaveDate();
      }
    });

    const finishScratch = () => {
      if (!isDrawingScratch) return;
      isDrawingScratch = false;
      lastScratchPoint = null;
      if (!isDateRevealed && measureClearedRatio() >= 0.4) {
        revealSaveDate();
      }
    };

    scratchCanvas.addEventListener('pointerup', finishScratch);
    scratchCanvas.addEventListener('pointercancel', finishScratch);

    if (revealDateBtn) {
      revealDateBtn.addEventListener('click', () => {
        if (isDateRevealed) {
          resetScratchState();
          requestAnimationFrame(() => drawScratchFoil());
        } else {
          revealSaveDate();
        }
      });
    }

    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(() => {
        if (!isDateRevealed && belowSections && !belowSections.hidden) {
          drawScratchFoil();
        }
      });
      resizeObserver.observe(scratchCardWrap);
    }
  }

  requestAnimationFrame(() => drawScratchFoil());
}

/* ============================================================
   Countdown to 10 February 2027 (Asia/Kolkata)
   ============================================================ */
const WEDDING_TIMEZONE = 'Asia/Kolkata';
const WEDDING_DATE_STR = '2027-02-10';
const WEDDING_TIME_STR = '18:00:00';
const FALLBACK_TARGET_MS = Date.parse(`${WEDDING_DATE_STR}T${WEDDING_TIME_STR}+05:30`);
let countdownTimerId = null;

function padUnit(value) {
  return String(Math.max(0, value)).padStart(2, '0');
}

function renderCountdownParts(days, hours, minutes, seconds) {
  if (!cdDays || !cdHours || !cdMinutes || !cdSeconds) return;
  cdDays.textContent = padUnit(days);
  cdHours.textContent = padUnit(hours);
  cdMinutes.textContent = padUnit(minutes);
  cdSeconds.textContent = padUnit(seconds);
}

function updateCountdownTick() {
  if (typeof Temporal !== 'undefined') {
    const now = Temporal.Now.zonedDateTimeISO(WEDDING_TIMEZONE);
    const target = Temporal.PlainDate.from(WEDDING_DATE_STR).toZonedDateTime({
      timeZone: WEDDING_TIMEZONE,
      plainTime: WEDDING_TIME_STR,
    });
    const remaining = now.until(target, { largestUnit: 'day', smallestUnit: 'second' });

    if (remaining.sign <= 0) {
      renderCountdownParts(0, 0, 0, 0);
      return;
    }

    renderCountdownParts(remaining.days, remaining.hours, remaining.minutes, remaining.seconds);
    return;
  }

  // Offline / polyfill-unavailable fallback anchored to +05:30 IST
  const diffSec = Math.max(0, Math.floor((FALLBACK_TARGET_MS - Date.now()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  renderCountdownParts(days, hours, minutes, seconds);
}

async function initCountdown() {
  if (!cdDays) return;

  // Render live countdown immediately without waiting for optional polyfill load
  updateCountdownTick();
  if (countdownTimerId) clearInterval(countdownTimerId);
  countdownTimerId = setInterval(updateCountdownTick, 1000);

  if (typeof Temporal === 'undefined') {
    try {
      const mod = await import('https://esm.sh/temporal-polyfill');
      globalThis.Temporal = mod.Temporal;
      updateCountdownTick();
    } catch {
      // Continue with fallback clock if offline
    }
  }
}

/* ============================================================
   Section 6: Scroll-Driven Timeline Airplane
   ============================================================ */
let planeRafPending = false;
let lastScrollY = window.scrollY;

function updateTimelinePlane() {
  planeRafPending = false;
  if (!ritualsTimeline || !timelineRail || !timelinePlane) return;
  if (belowSections && belowSections.hidden) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    timelineRail.style.setProperty('--plane-progress', '0');
    timelineRail.style.setProperty('--plane-rot', '0deg');
    return;
  }

  const currentScrollY = window.scrollY;
  if (currentScrollY > lastScrollY + 1) {
    timelineRail.style.setProperty('--plane-rot', '0deg');
  } else if (currentScrollY < lastScrollY - 1) {
    timelineRail.style.setProperty('--plane-rot', '180deg');
  }
  lastScrollY = currentScrollY;

  const maxTravel = Math.max(0, timelineRail.clientHeight - timelinePlane.offsetHeight);
  timelineRail.style.setProperty('--plane-travel', `${maxTravel}px`);

  const rect = ritualsTimeline.getBoundingClientRect();
  const anchorY = window.innerHeight * 0.48;
  const raw = (anchorY - rect.top) / Math.max(1, rect.height - 60);
  const progress = Math.min(1, Math.max(0, raw));
  timelineRail.style.setProperty('--plane-progress', progress.toFixed(4));
}

function scheduleTimelinePlane() {
  if (planeRafPending) return;
  planeRafPending = true;
  requestAnimationFrame(updateTimelinePlane);
}

function initTimelinePlane() {
  if (!ritualsTimeline || !timelineRail || !timelinePlane) return;
  window.addEventListener('scroll', scheduleTimelinePlane, { passive: true });
  window.addEventListener('resize', scheduleTimelinePlane, { passive: true });
}

/* ============================================================
   Section 5: Polaroid Gallery Mobile Navigation
   ============================================================ */
function initPolaroidNav() {
  if (!polaroidTrack || !polaroidPrev || !polaroidNext) return;

  const stepWidth = () => Math.max(240, Math.round(polaroidTrack.clientWidth * 0.78));

  polaroidPrev.addEventListener('click', () => {
    polaroidTrack.scrollBy({ left: -stepWidth(), behavior: 'smooth' });
  });

  polaroidNext.addEventListener('click', () => {
    polaroidTrack.scrollBy({ left: stepWidth(), behavior: 'smooth' });
  });
}

/* ============================================================
   Section 8: Venue Map Pins & Zoom Controls
   ============================================================ */
const VENUE_DETAILS = {
  opera: {
    tag: 'HALDI, SANGEET, RING CEREMONY & WEDDING',
    title: 'Opera Garden',
    address: '9 Feb: Haldi (10:15 AM), Sangeet (6:15 PM), Ring Ceremony (7:15 PM)',
    timing: '10 Feb 2027: Wedding Ceremony at 6:00 PM',
    mapsUrl: 'https://www.google.com/maps/place/Spot+On+71427+Opera+Hotel+and+Banquets/@24.615657,73.723448,582m/data=!3m2!1e3!4b1!4m9!3m8!1s0x3967e5b61217fc05:0x6a313cf238ea4da0!5m2!4m1!1i2!8m2!3d24.615657!4d73.723448!16s%2Fg%2F11g6981n53?entry=ttu&g_ep=EgoyMDI2MTIxMy4wIKXMDSoASAFQAw%3D%3D',
  },
  niwas: {
    tag: 'GANPATI STHAPANA',
    title: 'Niwas Sthan',
    address: '31 January 2027 · 8:00 AM',
    timing: 'Auspicious Ganesh Sthapana ceremony at Niwas Sthan',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Niwas+Sthan',
  },
};

function initVenueMap() {
  if (!venueMapCanvas) return;

  const setMapMode = (showGoogle) => {
    if (venueGoogleIframe) venueGoogleIframe.hidden = !showGoogle;
    venueMapCanvas.hidden = showGoogle;
    if (mapZoomControls) mapZoomControls.hidden = showGoogle;
    if (modeStyledMap) {
      modeStyledMap.classList.toggle('is-active', !showGoogle);
      modeStyledMap.setAttribute('aria-pressed', String(!showGoogle));
    }
    if (modeGoogleMap) {
      modeGoogleMap.classList.toggle('is-active', showGoogle);
      modeGoogleMap.setAttribute('aria-pressed', String(showGoogle));
    }
  };

  if (modeStyledMap) modeStyledMap.addEventListener('click', () => setMapMode(false));
  if (modeGoogleMap) modeGoogleMap.addEventListener('click', () => setMapMode(true));

  let mapScale = 1;
  const applyScale = () => {
    venueMapCanvas.style.setProperty('--map-scale', String(mapScale));
  };

  if (mapZoomIn) {
    mapZoomIn.addEventListener('click', () => {
      mapScale = Math.min(1.6, Number((mapScale + 0.2).toFixed(2)));
      applyScale();
    });
  }

  if (mapZoomOut) {
    mapZoomOut.addEventListener('click', () => {
      mapScale = Math.max(1, Number((mapScale - 0.2).toFixed(2)));
      applyScale();
    });
  }

  mapPins.forEach((pin) => {
    pin.addEventListener('click', () => {
      const key = pin.dataset.venueKey;
      const details = VENUE_DETAILS[key];
      if (!details) return;

      mapPins.forEach((p) => {
        const active = p === pin;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });

      if (venueEventsTag) venueEventsTag.textContent = details.tag;
      if (venueTitle) venueTitle.textContent = details.title;
      if (venueAddress) venueAddress.textContent = details.address;
      if (venueTiming) venueTiming.textContent = details.timing;
      if (venueDirectionsLink && details.mapsUrl) venueDirectionsLink.href = details.mapsUrl;
    });
  });
}

/* ============================================================
   Background Wedding Song Controller
   ============================================================ */
let userPausedMusic = false;

function setMusicUI(isPlaying) {
  if (!musicToggleBtn) return;
  musicToggleBtn.classList.toggle('is-playing', isPlaying);
  musicToggleBtn.setAttribute(
    'aria-label',
    isPlaying
      ? 'Pause background music: Pehli Dafa'
      : 'Play background music: Pehli Dafa'
  );
}

async function startMusicOnOpen() {
  if (!bgMusic || userPausedMusic || !bgMusic.paused) return;
  try {
    await bgMusic.play();
  } catch {
    // Browser autoplay policies may defer playback until the user taps the music button
  }
}

function initMusicPlayer() {
  if (!bgMusic || !musicToggleBtn) return;

  bgMusic.volume = 0.65;

  bgMusic.addEventListener('play', () => setMusicUI(true));
  bgMusic.addEventListener('pause', () => setMusicUI(false));
  bgMusic.addEventListener('ended', () => setMusicUI(false));

  musicToggleBtn.addEventListener('click', async () => {
    if (bgMusic.paused) {
      userPausedMusic = false;
      try {
        await bgMusic.play();
      } catch {
        setMusicUI(false);
      }
    } else {
      userPausedMusic = true;
      bgMusic.pause();
    }
  });
}

initCountdown();
initPolaroidNav();
initTimelinePlane();
initVenueMap();
initMusicPlayer();

openDoorBtn.addEventListener('click', openDoor);

// Allow tapping anywhere on the closed doors to open cleanly
doorsWrapper.addEventListener('click', (event) => {
  if (event.target.closest('#openDoorBtn')) return;
  openDoor();
});

replayBtn.addEventListener('click', replayDoor);

createAmbientPetals();
