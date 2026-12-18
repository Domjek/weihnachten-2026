(() => {
  'use strict';

  /**
   * Zentrale Konfiguration: Alle Texte und Effekte lassen sich hier einfach anpassen.
   */
  const CARD_CONFIG = {
    frontEyebrow: 'Weihnachtsgruß 2026',
    frontTitle: 'Frohe Weihnachten',
    frontSubtitle: 'Stichprobe Nr. 24: Bitte Karte anklicken.',

    headlineDefault: 'Frohe Weihnachten!',
    headlinePersonalizedPrefix: 'Frohe Weihnachten, ',
    headlinePersonalizedSuffix: '!',

    salutation: 'Liebe Kolleginnen und Kollegen,',
    paragraphs: [
      'wir haben das vergangene Jahr noch einmal genau unter die Lupe genommen – und das Ergebnis ist eindeutig: Die Zusammenarbeit mit euch war erstklassig!',
      'Wir wünschen euch und euren Liebsten ein rundum entspanntes, fehlerfreies Weihnachtsfest und einen großartigen Start in ein gesundes und erfolgreiches neues Jahr.'
    ],

    senderClosing: 'Herzliche Grüße',
    senderName: 'Euer Team',
    flipHintText: 'Zum Umdrehen anklicken',

    snow: {
      countDesktop: 95,
      countMobile: 55,
      countReduced: 18
    },

    burst: {
      count: 44,
      countReduced: 10,
      colors: ['#fff4cc', '#ffd97d', '#f5c249', '#e6a932', '#ffffff']
    },

    tilt: {
      maxDegrees: 9
    }
  };

  /* ========================================================================
     DOM-Referenzen & Media-Queries
     ======================================================================== */
  const cardScene = document.getElementById('card-scene');
  const flipHint = document.getElementById('flip-hint');
  const snowCanvas = document.getElementById('snow-canvas');
  const burstCanvas = document.getElementById('burst-canvas');

  const snowCtx = snowCanvas ? snowCanvas.getContext('2d') : null;
  const burstCtx = burstCanvas ? burstCanvas.getContext('2d') : null;

  const hoverTiltQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let isFlipped = false;
  let hasFlippedOnce = false;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  /* ========================================================================
     Texte & XSS-sichere Personalisierung via ?name=
     ======================================================================== */
  function setElementText(id, text) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = text;
    }
  }

  function getPersonalizedName() {
    const params = new URLSearchParams(window.location.search);
    const rawName = params.get('name');
    if (!rawName) {
      return '';
    }
    return rawName.trim().replace(/\s+/g, ' ').slice(0, 60);
  }

  function applyCardContent() {
    setElementText('front-eyebrow', CARD_CONFIG.frontEyebrow);
    setElementText('front-title', CARD_CONFIG.frontTitle);
    setElementText('front-subtitle', CARD_CONFIG.frontSubtitle);
    setElementText('greeting-salutation', CARD_CONFIG.salutation);
    setElementText('greeting-p1', CARD_CONFIG.paragraphs[0] || '');
    setElementText('greeting-p2', CARD_CONFIG.paragraphs[1] || '');
    setElementText('sender-closing', CARD_CONFIG.senderClosing);
    setElementText('sender-name', CARD_CONFIG.senderName);
    setElementText('flip-hint-text', CARD_CONFIG.flipHintText);

    const name = getPersonalizedName();
    const headline = name
      ? `${CARD_CONFIG.headlinePersonalizedPrefix}${name}${CARD_CONFIG.headlinePersonalizedSuffix}`
      : CARD_CONFIG.headlineDefault;

    setElementText('greeting-headline', headline);
    if (name) {
      document.title = `${headline} – Weihnachtskarte 2026`;
    }
  }

  /* ========================================================================
     3D-Karten-Flip & Desktop-Tilt
     ======================================================================== */
  function resetTilt() {
    if (!cardScene) {
      return;
    }
    cardScene.classList.remove('is-tilting');
    cardScene.style.setProperty('--tilt-x', '0deg');
    cardScene.style.setProperty('--tilt-y', '0deg');
    cardScene.style.setProperty('--glare-x', '50%');
    cardScene.style.setProperty('--glare-y', '50%');
  }

  function toggleCardFlip() {
    if (!cardScene) {
      return;
    }

    isFlipped = !isFlipped;
    cardScene.classList.toggle('is-flipped', isFlipped);
    cardScene.setAttribute('aria-pressed', String(isFlipped));

    if (!hasFlippedOnce && flipHint) {
      hasFlippedOnce = true;
      flipHint.classList.add('is-hidden');
    }

    spawnCardBurst();
  }

  function bindCardInteractions() {
    if (!cardScene) {
      return;
    }

    cardScene.addEventListener('click', toggleCardFlip);

    cardScene.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleCardFlip();
      }
    });

    cardScene.addEventListener('pointermove', (event) => {
      if (
        event.pointerType !== 'mouse' ||
        !hoverTiltQuery.matches ||
        reducedMotionQuery.matches
      ) {
        return;
      }

      const rect = cardScene.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }

      const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const maxDeg = CARD_CONFIG.tilt.maxDegrees;

      const tiltX = (-normY * maxDeg).toFixed(2);
      const tiltY = (normX * maxDeg).toFixed(2);
      const glareX = (((normX + 1) * 0.5) * 100).toFixed(1);
      const glareY = (((normY + 1) * 0.5) * 100).toFixed(1);

      cardScene.style.setProperty('--tilt-x', `${tiltX}deg`);
      cardScene.style.setProperty('--tilt-y', `${tiltY}deg`);
      cardScene.style.setProperty('--glare-x', `${glareX}%`);
      cardScene.style.setProperty('--glare-y', `${glareY}%`);
      cardScene.classList.add('is-tilting');
    });

    cardScene.addEventListener('pointerleave', resetTilt);
    cardScene.addEventListener('pointercancel', resetTilt);
  }

  /* ========================================================================
     Canvas-Partikel-Engine (Tiefengestaffelter Schnee + Funken-Burst)
     ======================================================================== */
  const snowflakes = [];
  const burstParticles = [];
  let burstCanvasNeedsClear = false;
  let rafId = null;
  let lastFrameTime = 0;

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function getTargetSnowCount() {
    if (reducedMotionQuery.matches) {
      return CARD_CONFIG.snow.countReduced;
    }
    return viewportWidth < 640
      ? CARD_CONFIG.snow.countMobile
      : CARD_CONFIG.snow.countDesktop;
  }

  function createSnowflake(spawnAtTop) {
    const layerRoll = Math.random();
    let layer = 0;
    if (layerRoll > 0.78) {
      layer = 2;
    } else if (layerRoll > 0.36) {
      layer = 1;
    }

    const radius =
      layer === 0
        ? randomBetween(0.9, 1.8)
        : layer === 1
          ? randomBetween(1.8, 3.0)
          : randomBetween(3.1, 4.7);

    const speedY =
      layer === 0
        ? randomBetween(14, 24)
        : layer === 1
          ? randomBetween(26, 44)
          : randomBetween(46, 72);

    const alpha =
      layer === 0
        ? randomBetween(0.22, 0.44)
        : layer === 1
          ? randomBetween(0.45, 0.72)
          : randomBetween(0.7, 0.92);

    return {
      layer,
      x: randomBetween(0, viewportWidth),
      y: spawnAtTop ? randomBetween(-24, -4) : randomBetween(0, viewportHeight),
      radius,
      speedY,
      driftAmp: randomBetween(8, 22) * (0.6 + layer * 0.35),
      driftFreq: randomBetween(0.45, 1.05),
      phase: randomBetween(0, Math.PI * 2),
      alpha
    };
  }

  function syncSnowPopulation() {
    const targetCount = getTargetSnowCount();
    while (snowflakes.length < targetCount) {
      snowflakes.push(createSnowflake(false));
    }
    if (snowflakes.length > targetCount) {
      snowflakes.length = targetCount;
    }
  }

  function resizeCanvases() {
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const [canvas, ctx] of [
      [snowCanvas, snowCtx],
      [burstCanvas, burstCtx]
    ]) {
      if (!canvas || !ctx) {
        continue;
      }
      canvas.width = Math.round(viewportWidth * dpr);
      canvas.height = Math.round(viewportHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    syncSnowPopulation();
  }

  function spawnCardBurst() {
    if (!burstCtx || !cardScene) {
      return;
    }

    const rect = cardScene.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const count = reducedMotionQuery.matches
      ? CARD_CONFIG.burst.countReduced
      : CARD_CONFIG.burst.count;
    const colors = CARD_CONFIG.burst.colors;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    for (let i = 0; i < count; i += 1) {
      const edge = i % 4;
      let x;
      let y;

      if (edge === 0) {
        x = randomBetween(rect.left, rect.right);
        y = rect.top;
      } else if (edge === 1) {
        x = rect.right;
        y = randomBetween(rect.top, rect.bottom);
      } else if (edge === 2) {
        x = randomBetween(rect.left, rect.right);
        y = rect.bottom;
      } else {
        x = rect.left;
        y = randomBetween(rect.top, rect.bottom);
      }

      const outwardAngle =
        Math.atan2(y - centerY, x - centerX) + randomBetween(-0.48, 0.48);
      const speed = reducedMotionQuery.matches
        ? randomBetween(28, 65)
        : randomBetween(75, 220);

      burstParticles.push({
        x,
        y,
        vx: Math.cos(outwardAngle) * speed,
        vy: Math.sin(outwardAngle) * speed - randomBetween(10, 40),
        size: randomBetween(3.2, 7.2),
        rotation: randomBetween(0, Math.PI * 2),
        rotationSpeed: randomBetween(-4.5, 4.5),
        life: 0,
        maxLife: reducedMotionQuery.matches
          ? randomBetween(0.45, 0.75)
          : randomBetween(0.75, 1.25),
        color: colors[i % colors.length],
        isStar: i % 3 !== 2
      });
    }

    burstCanvasNeedsClear = true;
  }

  function drawFourPointStar(ctx, size) {
    const inner = size * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(inner, -inner);
    ctx.lineTo(size, 0);
    ctx.lineTo(inner, inner);
    ctx.lineTo(0, size);
    ctx.lineTo(-inner, inner);
    ctx.lineTo(-size, 0);
    ctx.lineTo(-inner, -inner);
    ctx.closePath();
    ctx.fill();
  }

  function updateAndDrawSnow(dt, elapsedSec) {
    if (!snowCtx) {
      return;
    }

    const motionScale = reducedMotionQuery.matches ? 0.16 : 1;
    snowCtx.clearRect(0, 0, viewportWidth, viewportHeight);

    for (let i = 0; i < snowflakes.length; i += 1) {
      const flake = snowflakes[i];
      flake.y += flake.speedY * motionScale * dt;
      const swayOffset =
        Math.sin(elapsedSec * flake.driftFreq + flake.phase) *
        flake.driftAmp *
        motionScale *
        dt;
      flake.x += swayOffset;

      if (flake.y - flake.radius > viewportHeight + 12) {
        snowflakes[i] = createSnowflake(true);
        continue;
      }

      if (flake.x < -16) {
        flake.x = viewportWidth + 12;
      } else if (flake.x > viewportWidth + 16) {
        flake.x = -12;
      }

      snowCtx.save();
      snowCtx.globalAlpha = flake.alpha;
      snowCtx.fillStyle = '#eef5ff';
      if (flake.layer === 2) {
        snowCtx.shadowColor = 'rgba(220, 238, 255, 0.55)';
        snowCtx.shadowBlur = 8;
      }
      snowCtx.beginPath();
      snowCtx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      snowCtx.fill();
      snowCtx.restore();
    }
  }

  function updateAndDrawBurst(dt) {
    if (!burstCtx) {
      return;
    }

    if (burstParticles.length === 0) {
      if (burstCanvasNeedsClear) {
        burstCtx.clearRect(0, 0, viewportWidth, viewportHeight);
        burstCanvasNeedsClear = false;
      }
      return;
    }

    burstCtx.clearRect(0, 0, viewportWidth, viewportHeight);
    const drag = Math.pow(0.18, dt);

    for (let i = burstParticles.length - 1; i >= 0; i -= 1) {
      const p = burstParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        burstParticles.splice(i, 1);
        continue;
      }

      p.vx *= drag;
      p.vy = p.vy * drag + 68 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotationSpeed * dt;

      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - progress * progress);
      const scale = 1 - progress * 0.35;

      burstCtx.save();
      burstCtx.translate(p.x, p.y);
      burstCtx.rotate(p.rotation);
      burstCtx.scale(scale, scale);
      burstCtx.globalAlpha = alpha;
      burstCtx.fillStyle = p.color;
      burstCtx.shadowColor = 'rgba(243, 220, 153, 0.75)';
      burstCtx.shadowBlur = 8;

      if (p.isStar) {
        drawFourPointStar(burstCtx, p.size);
      } else {
        burstCtx.beginPath();
        burstCtx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        burstCtx.fill();
      }
      burstCtx.restore();
    }
  }

  function animate(timestamp) {
    if (!lastFrameTime) {
      lastFrameTime = timestamp;
    }

    const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
    lastFrameTime = timestamp;

    updateAndDrawSnow(dt, timestamp / 1000);
    updateAndDrawBurst(dt);

    rafId = window.requestAnimationFrame(animate);
  }

  function startAnimationLoop() {
    if (rafId !== null) {
      return;
    }
    lastFrameTime = 0;
    rafId = window.requestAnimationFrame(animate);
  }

  function stopAnimationLoop() {
    if (rafId === null) {
      return;
    }
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  function init() {
    applyCardContent();
    bindCardInteractions();
    resizeCanvases();
    startAnimationLoop();

    window.addEventListener('resize', resizeCanvases, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAnimationLoop();
      } else {
        startAnimationLoop();
      }
    });

    const handleReducedMotionChange = () => {
      if (reducedMotionQuery.matches) {
        resetTilt();
      }
      syncSnowPopulation();
    };

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    }
  }

  init();
})();
