// Excite RAFA - Core Game Engine & Progressive Breakdown Simulation
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // Constants
  const WIDTH = canvas.width;   // 960
  const HEIGHT = canvas.height; // 500
  const TRACK_TOP = 224;
  const LANE_HEIGHT = 58;
  const NUM_LANES = 4;
  const PX_PER_METER = 10;
  const PLAYER_SCREEN_X = 200;

  // Routes configuration
  const ROUTES = [
    {
      id: 0,
      name: 'RUTA 1 · AV. CENTRAL',
      shortName: 'Ruta 1: Av. Central',
      lengthPx: 12000, // 1200 m
      wearMult: 1.0,
      obstacleDensity: 1.0,
      rivalCount: 6,
      skyTop: '#2563eb',
      skyBottom: '#93c5fd',
      mountainFar: '#475569',
      mountainNear: '#334155',
      shoulderColor: '#3f6212',
      roadColor: '#475569',
      isSunset: false,
      isNight: false
    },
    {
      id: 1,
      name: 'RUTA 2 · CARRETERA VIEJA',
      shortName: 'Ruta 2: Carretera Vieja',
      lengthPx: 17000, // 1700 m
      wearMult: 1.18,
      obstacleDensity: 1.25,
      rivalCount: 9,
      skyTop: '#7c2d12',
      skyBottom: '#fb923c',
      mountainFar: '#581c87',
      mountainNear: '#3b0764',
      shoulderColor: '#713f12',
      roadColor: '#3f3f46',
      isSunset: true,
      isNight: false
    },
    {
      id: 2,
      name: 'RUTA 3 · NOCTURNA EXPRESS',
      shortName: 'Ruta 3: Nocturna Express',
      lengthPx: 22000, // 2200 m
      wearMult: 1.32,
      obstacleDensity: 1.4,
      rivalCount: 12,
      skyTop: '#020617',
      skyBottom: '#1e1b4b',
      mountainFar: '#0f172a',
      mountainNear: '#1e293b',
      shoulderColor: '#14532d',
      roadColor: '#27272a',
      isSunset: false,
      isNight: true
    }
  ];

  // DOM References
  const ui = {
    overlays: {
      start: document.getElementById('overlay-start'),
      pause: document.getElementById('overlay-pause'),
      gameover: document.getElementById('overlay-gameover'),
      victory: document.getElementById('overlay-victory')
    },
    bars: {
      fuel: document.getElementById('bar-fuel'),
      oil: document.getElementById('bar-oil'),
      chain: document.getElementById('bar-chain'),
      piston: document.getElementById('bar-piston'),
      progress: document.getElementById('bar-progress')
    },
    vals: {
      fuel: document.getElementById('val-fuel'),
      oil: document.getElementById('val-oil'),
      chain: document.getElementById('val-chain'),
      piston: document.getElementById('val-piston')
    },
    gauges: {
      fuel: document.getElementById('gauge-fuel'),
      oil: document.getElementById('gauge-oil'),
      chain: document.getElementById('gauge-chain'),
      piston: document.getElementById('gauge-piston')
    },
    speed: document.getElementById('hud-speed'),
    time: document.getElementById('hud-time'),
    routeName: document.getElementById('hud-route-name'),
    distance: document.getElementById('hud-distance'),
    progressBike: document.getElementById('progress-bike'),
    bestRecord: document.getElementById('best-record'),
    btnSound: document.getElementById('btn-sound'),
    btnPause: document.getElementById('btn-pause'),
    btnAutogas: document.getElementById('btn-autogas'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    pillAutogas: document.getElementById('pill-autogas'),
    pillAutogasState: document.getElementById('pill-autogas-state'),
    dpadVertical: document.getElementById('dpad-vertical'),
    btnStart: document.getElementById('btn-start'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartPause: document.getElementById('btn-restart-pause'),
    btnMenuPause: document.getElementById('btn-menu-pause'),
    btnRetry: document.getElementById('btn-retry'),
    btnMenuFail: document.getElementById('btn-menu-fail'),
    btnNextRoute: document.getElementById('btn-next-route'),
    btnReplayWin: document.getElementById('btn-replay-win'),
    btnMenuWin: document.getElementById('btn-menu-win'),
    failTitle: document.getElementById('fail-title'),
    failReason: document.getElementById('fail-reason'),
    failStats: document.getElementById('fail-stats'),
    failQuote: document.getElementById('fail-quote'),
    victoryGrade: document.getElementById('victory-grade'),
    victoryTitle: document.getElementById('victory-title'),
    victoryQuote: document.getElementById('victory-quote'),
    victoryDiagnosis: document.getElementById('victory-diagnosis'),
    victoryStats: document.getElementById('victory-stats')
  };

  // Input state
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    gas: false,
    turbo: false,
    airDown: false
  };

  // Mobile conveniences
  const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches || ('ontouchstart' in window);
  let autoGas = isTouchDevice;
  let touchTargetLane = null; // direct canvas drag/tap lane target (0..3)

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {
      // ignore unsupported browsers
    }
  }

  // Game state
  let state = 'menu'; // 'menu' | 'playing' | 'finishing' | 'paused' | 'gameover' | 'victory'
  let selectedRouteIdx = 0;
  let route = ROUTES[0];
  let globalTime = 0;
  let raceTime = 0;
  let lastFrameTime = 0;
  let screenShake = 0;
  let finishRollTimer = 0;

  // World entities
  let obstacles = [];
  let items = [];
  let rivals = [];
  let particles = [];
  let floatingTexts = [];
  let nextSmartItemCheckX = 600;

  // Player state
  const player = {
    x: 0,
    lanePos: 1.5, // continuous 0..3
    speed: 0,     // px/s
    z: 0,         // altitude above road
    groundZ: 0,   // smooth ramp surface elevation before launch
    vz: 0,        // vertical velocity
    pitch: 0,     // radians (negative = wheelie/nose up, positive = nose down)
    wheelSpin: 0,
    crashed: false,
    crashTimer: 0,
    invulnTimer: 0,
    sputterTimer: 0,
    backfireTimer: 0,
    turboActive: false,
    onRampId: null,
    // 4 mechanical systems (0..100)
    parts: {
      fuel: 100,
      oil: 100,
      chain: 100,
      piston: 100
    },
    stats: {
      pickups: 0,
      jumps: 0,
      perfectLandings: 0,
      crashes: 0
    }
  };

  // LocalStorage records
  function getRecordKey(routeId) {
    return `excite_rafa_best_route_${routeId}`;
  }

  function loadBestRecord(routeId) {
    try {
      const val = localStorage.getItem(getRecordKey(routeId));
      return val ? parseFloat(val) : null;
    } catch (_) {
      return null;
    }
  }

  function saveBestRecord(routeId, seconds) {
    const prev = loadBestRecord(routeId);
    if (prev === null || seconds < prev) {
      try {
        localStorage.setItem(getRecordKey(routeId), seconds.toFixed(2));
      } catch (_) {
        // ignore storage restrictions
      }
      return true;
    }
    return false;
  }

  function formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const mStr = String(mins).padStart(2, '0');
    const sStr = rem.toFixed(1).padStart(4, '0');
    return `${mStr}:${sStr}`;
  }

  function updateRecordLabel() {
    const best = loadBestRecord(selectedRouteIdx);
    ui.bestRecord.textContent = best !== null
      ? `Mejor tiempo (${ROUTES[selectedRouteIdx].shortName}): ${formatTime(best)}`
      : `Mejor tiempo (${ROUTES[selectedRouteIdx].shortName}): --`;
  }

  function laneToY(lanePos) {
    return TRACK_TOP + (lanePos + 0.5) * LANE_HEIGHT;
  }

  // Generate track obstacles, collectible spare parts, and rival riders
  function buildTrack(r) {
    obstacles = [];
    items = [];
    rivals = [];
    particles = [];
    floatingTexts = [];
    nextSmartItemCheckX = 520;

    let obsId = 1;
    // Obstacles from x = 550 to length - 450
    let x = 560;
    while (x < r.lengthPx - 480) {
      const roll = Math.random();
      const lane = Math.floor(Math.random() * NUM_LANES);

      if (roll < 0.30) {
        // Excitebike-style Ramp (sometimes spanning 2 lanes!)
        const big = Math.random() < 0.42;
        const span = Math.random() < 0.38 ? 2 : 1;
        const startLane = span === 2 ? Math.min(lane, NUM_LANES - 2) : lane;
        for (let l = startLane; l < startLane + span; l++) {
          obstacles.push({
            id: obsId++,
            type: big ? 'ramp_big' : 'ramp_small',
            x,
            lane: l,
            width: big ? 115 : 85,
            triggered: false
          });
        }
        x += (big ? 280 : 220) / r.obstacleDensity;
      } else if (roll < 0.58) {
        // Pothole (bache)
        obstacles.push({
          id: obsId++,
          type: 'pothole',
          x,
          lane,
          width: 72,
          hitCooldown: 0
        });
        // Occasionally add a second pothole in another lane
        if (Math.random() < 0.35 * r.obstacleDensity) {
          const lane2 = (lane + 1 + Math.floor(Math.random() * 2)) % NUM_LANES;
          obstacles.push({
            id: obsId++,
            type: 'pothole',
            x: x + 28,
            lane: lane2,
            width: 68,
            hitCooldown: 0
          });
        }
        x += 200 / r.obstacleDensity;
      } else if (roll < 0.82) {
        // Oil slick / mud
        obstacles.push({
          id: obsId++,
          type: 'oil_slick',
          x,
          lane,
          width: 84,
          hitCooldown: 0
        });
        x += 210 / r.obstacleDensity;
      } else {
        // Turbo pad!
        obstacles.push({
          id: obsId++,
          type: 'turbo_pad',
          x,
          lane,
          width: 90,
          hitCooldown: 0
        });
        x += 220 / r.obstacleDensity;
      }
      x += Math.random() * 110;
    }

    // Collectible spare parts placed rhythmically along the road
    const baseTypes = ['fuel', 'oil', 'chain', 'piston'];
    let itemX = 680;
    let idx = 0;
    while (itemX < r.lengthPx - 400) {
      let type = baseTypes[idx % baseTypes.length];
      // Every 7th item is Rafa's Golden Master Wrench!
      if (idx > 0 && idx % 7 === 0) {
        type = 'rafa';
      }
      const lane = Math.floor(Math.random() * NUM_LANES);
      items.push({
        type,
        x: itemX,
        lane,
        collected: false,
        adapted: false
      });
      idx++;
      itemX += 390 + Math.random() * 140;
    }

    // Rival riders
    const rivalColors = ['#2563eb', '#16a34a', '#9333ea', '#0891b2', '#ea580c'];
    const spacing = (r.lengthPx - 1400) / Math.max(1, r.rivalCount);
    for (let i = 0; i < r.rivalCount; i++) {
      rivals.push({
        x: 900 + i * spacing + Math.random() * 220,
        lanePos: Math.floor(Math.random() * NUM_LANES),
        speed: 145 + Math.random() * 95,
        color: rivalColors[i % rivalColors.length],
        helmetColor: i % 2 === 0 ? '#fde047' : '#e2e8f0',
        wheelSpin: 0,
        z: 0,
        pitch: 0,
        hitCooldown: 0
      });
    }
  }

  function showOverlay(name) {
    Object.keys(ui.overlays).forEach(k => {
      ui.overlays[k].classList.toggle('active', k === name);
    });
  }

  function hideAllOverlays() {
    Object.values(ui.overlays).forEach(el => el.classList.remove('active'));
  }

  function startRoute(routeIndex) {
    selectedRouteIdx = routeIndex;
    route = ROUTES[selectedRouteIdx];
    buildTrack(route);

    player.x = 0;
    player.lanePos = 1.5;
    player.speed = 110; // rolling start!
    player.z = 0;
    player.groundZ = 0;
    player.vz = 0;
    player.pitch = 0;
    player.wheelSpin = 0;
    player.crashed = false;
    player.crashTimer = 0;
    player.invulnTimer = 0;
    player.sputterTimer = 0;
    player.backfireTimer = 0;
    player.turboActive = false;
    player.parts = { fuel: 100, oil: 100, chain: 100, piston: 100 };
    player.stats = { pickups: 0, jumps: 0, perfectLandings: 0, crashes: 0 };

    raceTime = 0;
    screenShake = 0;
    finishRollTimer = 0;
    state = 'playing';

    ui.routeName.textContent = route.name;
    updateRecordLabel();
    hideAllOverlays();
    window.soundEngine.startEngine();
    addFloatingText('¡ARRANCA RUMBO AL TALLER RAFA!', PLAYER_SCREEN_X + 120, TRACK_TOP - 20, '#fde047', 1.6);
  }

  function addFloatingText(text, screenX, screenY, color = '#ffffff', duration = 1.1) {
    floatingTexts.push({
      text,
      x: screenX,
      y: screenY,
      color,
      life: duration,
      maxLife: duration
    });
  }

  function spawnParticle(x, y, vx, vy, size, color, life, gravity = 0) {
    particles.push({
      x, y, vx, vy, size, color,
      life, maxLife: life, gravity
    });
  }

  // Trigger a crash tumble
  function triggerCrash(reasonText, dmgChain = 9, dmgPiston = 9, dmgOil = 5) {
    if (player.crashed || player.invulnTimer > 0) return;
    player.crashed = true;
    player.crashTimer = 1.05;
    player.invulnTimer = 1.9;
    player.speed = Math.max(40, player.speed * 0.25);
    player.z = 0;
    player.vz = 0;
    player.pitch = 0;
    player.stats.crashes++;

    player.parts.chain = Math.max(0, player.parts.chain - dmgChain);
    player.parts.piston = Math.max(0, player.parts.piston - dmgPiston);
    player.parts.oil = Math.max(0, player.parts.oil - dmgOil);

    screenShake = 11;
    vibrate([55, 35, 45]);
    window.soundEngine.playCrash();
    addFloatingText(reasonText, PLAYER_SCREEN_X, laneToY(player.lanePos) - 48, '#f87171', 1.2);

    // Sparks burst
    const py = laneToY(player.lanePos);
    for (let i = 0; i < 16; i++) {
      spawnParticle(
        player.x, py,
        (Math.random() - 0.5) * 220,
        -60 - Math.random() * 140,
        3 + Math.random() * 3,
        i % 2 === 0 ? '#facc15' : '#ef4444',
        0.55 + Math.random() * 0.3,
        360
      );
    }
  }

  // Handle total breakdown (Game Over)
  function triggerBreakdown(failedPart) {
    if (state !== 'playing') return;
    state = 'gameover';
    vibrate([90, 50, 120]);
    window.soundEngine.playBreakdown();

    const remainingM = Math.max(1, Math.round((route.lengthPx - player.x) / PX_PER_METER));
    const messages = {
      fuel: {
        title: '⛽ ¡TE QUEDASTE SIN GASOLINA!',
        reason: `El tanque se secó por completo a ${remainingM}m del Taller de Motos "RAFA".`,
        quote: '"¡Para la otra agarra los bidones rojos, compa! Ya va la Grúa RAFA en camino."'
      },
      oil: {
        title: '🛢️ ¡MOTOR DESVIELADO!',
        reason: `Te quedaste sin aceite y se amarró el motor a ${remainingM}m del Taller "RAFA".`,
        quote: '"¡Sin aceite no perdona ni la mejor moto! Aquí en RAFA te la ajustamos."'
      },
      chain: {
        title: '⛓️ ¡CADENA DE TRACCIÓN ROTA!',
        reason: `La cadena se reventó en pleno camino a ${remainingM}m del Taller "RAFA".`,
        quote: '"¡Esos baches acabaron con la cadena! Haz caballito (←) para cuidarla."'
      },
      piston: {
        title: '🔩 ¡PISTÓN FUNDIDO!',
        reason: `El pistón tronó por desgaste y sobrecalentamiento a ${remainingM}m del Taller "RAFA".`,
        quote: '"¡Mucho turbo sin refacción! Recoge pistones y evita caídas en rampas."'
      }
    };

    const info = messages[failedPart];
    ui.failTitle.textContent = info.title;
    ui.failReason.textContent = info.reason;
    ui.failQuote.textContent = info.quote;

    const coveredM = Math.round(player.x / PX_PER_METER);
    const totalM = Math.round(route.lengthPx / PX_PER_METER);
    ui.failStats.innerHTML = `
      <div class="stat-card"><span>RECORRIDO</span><strong>${coveredM} / ${totalM} m</strong></div>
      <div class="stat-card"><span>TIEMPO</span><strong>${formatTime(raceTime)}</strong></div>
      <div class="stat-card"><span>REFACCIONES</span><strong>${player.stats.pickups}</strong></div>
      <div class="stat-card"><span>SALTOS</span><strong>${player.stats.jumps}</strong></div>
    `;

    showOverlay('gameover');
  }

  // Handle reaching Taller de Motos "RAFA" (Victory!)
  function beginFinishRoll() {
    if (state !== 'playing') return;
    state = 'finishing';
    finishRollTimer = 1.65;
    vibrate([30, 40, 30, 40, 70]);
    window.soundEngine.playVictory();
    addFloatingText('🏁 ¡LLEGASTE AL TALLER RAFA!', PLAYER_SCREEN_X + 70, laneToY(player.lanePos) - 55, '#fde047', 1.5);

    // Celebratory confetti burst around workshop
    for (let i = 0; i < 45; i++) {
      const colors = ['#facc15', '#ef4444', '#22c55e', '#38bdf8', '#ffffff'];
      spawnParticle(
        player.x + 80 + (Math.random() - 0.5) * 200,
        laneToY(player.lanePos) - 50,
        (Math.random() - 0.5) * 240,
        -130 - Math.random() * 190,
        4 + Math.random() * 4,
        colors[i % colors.length],
        1.4 + Math.random() * 0.8,
        240
      );
    }
  }

  function triggerVictory() {
    state = 'victory';

    const avgHealth = Math.round(
      (player.parts.fuel + player.parts.oil + player.parts.chain + player.parts.piston) / 4
    );
    const isNewRecord = saveBestRecord(route.id, raceTime);
    updateRecordLabel();

    // Grade calculation + customized mechanic diagnosis based on worn parts
    let grade = 'C';
    let title = '¡LLEGASTE EMPUJANDO LA MOTO!';
    let quote = 'Pásala directo al elevador, carnal — ahorita la revivimos en Taller RAFA.';
    if (avgHealth >= 68 && player.stats.crashes === 0) {
      grade = 'S';
      title = '¡PILOTO LEYENDA DE TALLER RAFA!';
      quote = '¡Llegó enterita, carnal! Nomás su servicio preventivo y queda como nueva.';
    } else if (avgHealth >= 48) {
      grade = 'A';
      title = '¡MOTO SALVADA COMO UN PRO!';
      quote = '¡Buen manejo, carnal! Un ajuste rápido y sales rodando al cien.';
    } else if (avgHealth >= 28) {
      grade = 'B';
      title = '¡LLEGASTE JUSTO A TIEMPO!';
      quote = '¡Por poquito no llegas, carnal! Qué bueno que agarraste refacciones.';
    }

    const neededWork = [];
    if (player.parts.fuel < 55) neededWork.push('llenar tanque');
    if (player.parts.oil < 60) neededWork.push('cambio de aceite');
    if (player.parts.chain < 60) neededWork.push('ajustar/engrasar cadena');
    if (player.parts.piston < 60) neededWork.push('revisión de pistón');
    if (ui.victoryDiagnosis) {
      ui.victoryDiagnosis.textContent = neededWork.length > 0
        ? `Diagnóstico RAFA: ${neededWork.join(', ')}.`
        : 'Diagnóstico RAFA: ¡Moto en excelente estado, solo afinación express!';
    }

    ui.victoryGrade.textContent = grade;
    ui.victoryTitle.textContent = isNewRecord ? `${title} 🏆 ¡RÉCORD!` : title;
    ui.victoryQuote.textContent = quote;

    ui.victoryStats.innerHTML = `
      <div class="stat-card"><span>TIEMPO FINAL</span><strong>${formatTime(raceTime)}</strong></div>
      <div class="stat-card"><span>ESTADO MOTO</span><strong>${avgHealth}%</strong></div>
      <div class="stat-card"><span>REFACCIONES</span><strong>${player.stats.pickups}</strong></div>
      <div class="stat-card"><span>ATERRIZAJES PRO</span><strong>${player.stats.perfectLandings}</strong></div>
    `;

    // Show/hide next route button
    if (selectedRouteIdx < ROUTES.length - 1) {
      ui.btnNextRoute.style.display = 'inline-block';
      ui.btnNextRoute.textContent = `Siguiente: ${ROUTES[selectedRouteIdx + 1].shortName} →`;
    } else {
      ui.btnNextRoute.style.display = 'none';
    }

    // Celebratory confetti burst around bike
    for (let i = 0; i < 45; i++) {
      const colors = ['#facc15', '#ef4444', '#22c55e', '#38bdf8', '#ffffff'];
      spawnParticle(
        player.x + (Math.random() - 0.5) * 160,
        laneToY(player.lanePos) - 40,
        (Math.random() - 0.5) * 260,
        -120 - Math.random() * 190,
        4 + Math.random() * 4,
        colors[i % colors.length],
        1.2 + Math.random() * 0.8,
        240
      );
    }

    showOverlay('victory');
  }

  // Apply collected spare part
  function collectItem(item) {
    item.collected = true;
    player.stats.pickups++;

    const screenX = item.x - (player.x - PLAYER_SCREEN_X);
    const screenY = laneToY(item.lane) - 24;
    let label = '';
    let color = '#ffffff';

    if (item.type === 'fuel') {
      player.parts.fuel = Math.min(100, player.parts.fuel + 42);
      label = '+42% GASOLINA ⛽';
      color = '#f87171';
      window.soundEngine.playPickup(false);
    } else if (item.type === 'oil') {
      player.parts.oil = Math.min(100, player.parts.oil + 45);
      label = '+45% ACEITE 🛢️';
      color = '#fbbf24';
      window.soundEngine.playPickup(false);
    } else if (item.type === 'chain') {
      player.parts.chain = Math.min(100, player.parts.chain + 48);
      label = '+48% CADENA ⛓️';
      color = '#e2e8f0';
      window.soundEngine.playPickup(false);
    } else if (item.type === 'piston') {
      player.parts.piston = Math.min(100, player.parts.piston + 48);
      label = '+48% PISTÓN 🔩';
      color = '#38bdf8';
      window.soundEngine.playPickup(false);
    } else if (item.type === 'rafa') {
      player.parts.fuel = Math.min(100, player.parts.fuel + 25);
      player.parts.oil = Math.min(100, player.parts.oil + 25);
      player.parts.chain = Math.min(100, player.parts.chain + 25);
      player.parts.piston = Math.min(100, player.parts.piston + 25);
      label = '🔧 ¡KIT RAFA +25% TODO!';
      color = '#fde047';
      vibrate([20, 35, 30]);
      window.soundEngine.playPickup(true);
    }
    if (item.type !== 'rafa') vibrate(18);

    addFloatingText(label, screenX, screenY, color, 1.15);

    for (let i = 0; i < 14; i++) {
      spawnParticle(
        item.x, laneToY(item.lane) - 10,
        (Math.random() - 0.5) * 180,
        (Math.random() - 0.5) * 180,
        3.5,
        color,
        0.5 + Math.random() * 0.25,
        120
      );
    }
  }

  // Update simulation step
  function update(dt) {
    globalTime += dt;

    // Update particles & floating texts even on victory/gameover for juice
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - 28 * dt);
    }

    // Smoke rising from broken-down bike on gameover screen
    if (state === 'gameover' && Math.random() < 10 * dt) {
      spawnParticle(
        player.x - 4, laneToY(player.lanePos) - 12,
        (Math.random() - 0.5) * 18,
        -35 - Math.random() * 25,
        5 + Math.random() * 5,
        'rgba(148, 163, 184, 0.65)',
        0.9,
        -12
      );
    }

    // Celebratory roll-in right in front of Taller de Motos "RAFA"
    if (state === 'finishing') {
      finishRollTimer -= dt;
      player.speed = Math.max(0, player.speed - 380 * dt);
      player.x = Math.min(route.lengthPx + 170, player.x + player.speed * dt);
      player.wheelSpin += (player.speed * dt) / 12;
      if (player.z > 0) {
        player.vz -= 760 * dt;
        player.z = Math.max(0, player.z + player.vz * dt);
      }
      player.pitch *= 0.88;
      if (finishRollTimer <= 0) {
        triggerVictory();
      }
      return;
    }

    if (state !== 'playing') {
      return;
    }

    raceTime += dt;

    if (player.invulnTimer > 0) player.invulnTimer -= dt;

    // Handle crash recovery
    if (player.crashed) {
      player.crashTimer -= dt;
      player.speed = Math.max(0, player.speed - 220 * dt);
      player.x += player.speed * dt;
      if (player.crashTimer <= 0) {
        player.crashed = false;
        player.speed = 110;
      }
      window.soundEngine.updateEngine(0.1, false, false, true, false);
      updateHUD();
      return;
    }

    // Mechanical penalties when parts get critically low (<25%)
    const lowFuel = player.parts.fuel < 25;
    const lowOil = player.parts.oil < 25;
    const lowChain = player.parts.chain < 25;
    const lowPiston = player.parts.piston < 25;

    if (lowFuel || lowOil || lowChain || lowPiston) {
      window.soundEngine.playWarningBeep();
    }

    // Fuel sputter effect
    let sputtering = false;
    if (lowFuel) {
      player.sputterTimer += dt;
      if (Math.sin(player.sputterTimer * 13) > 0.65) {
        sputtering = true;
      }
    }

    // Piston backfire pop effect
    if (lowPiston && player.speed > 140) {
      player.backfireTimer -= dt;
      if (player.backfireTimer <= 0) {
        player.backfireTimer = 0.75 + Math.random() * 0.9;
        window.soundEngine.playBackfire();
        const py = laneToY(player.lanePos) - player.z;
        for (let i = 0; i < 6; i++) {
          spawnParticle(
            player.x - 28, py - 2,
            -90 - Math.random() * 80,
            (Math.random() - 0.5) * 40,
            4 + Math.random() * 3,
            i < 3 ? '#f97316' : '#334155',
            0.32,
            -20
          );
        }
      }
    }

    // Oil smoke trail
    if (lowOil && Math.random() < 16 * dt) {
      const py = laneToY(player.lanePos) - player.z;
      spawnParticle(
        player.x - 4, py - 10,
        -45 - Math.random() * 35,
        -35 - Math.random() * 30,
        5 + Math.random() * 5,
        'rgba(226, 232, 240, 0.75)',
        0.65,
        -18
      );
    }

    // Chain sparks from rear sprocket
    if (lowChain && player.z === 0 && player.speed > 120 && Math.random() < 18 * dt) {
      const py = laneToY(player.lanePos);
      spawnParticle(
        player.x - 18, py + 4,
        -80 - Math.random() * 90,
        -25 - Math.random() * 55,
        2.5,
        '#facc15',
        0.28,
        280
      );
    }

    // Controls: Acceleration & Turbo
    const wantsTurbo = keys.turbo;
    const wantsGas = autoGas || keys.gas || keys.right || wantsTurbo;
    player.turboActive = wantsTurbo && !sputtering;

    let maxSpeed = player.turboActive ? 540 : 395;
    if (lowOil) maxSpeed *= 0.88;
    if (lowPiston) maxSpeed *= 0.85;
    if (sputtering) maxSpeed *= 0.65;

    let accel = player.turboActive ? 390 : 250;
    if (lowChain) accel *= 0.78;

    if (player.z === 0) {
      if (wantsGas) {
        if (player.speed < maxSpeed) {
          player.speed = Math.min(maxSpeed, player.speed + accel * dt);
        } else {
          player.speed = Math.max(maxSpeed, player.speed - 190 * dt);
        }
      } else {
        // Gentle coasting deceleration
        player.speed = Math.max(0, player.speed - 170 * dt);
      }

      // Lane switching (smooth Excitebike vertical steering + direct touch drag)
      const steerSpeed = lowChain ? 2.75 : 3.9;
      if (keys.up) {
        player.lanePos = Math.max(0, player.lanePos - steerSpeed * dt);
      } else if (keys.down) {
        player.lanePos = Math.min(NUM_LANES - 1, player.lanePos + steerSpeed * dt);
      } else if (touchTargetLane !== null) {
        const diff = touchTargetLane - player.lanePos;
        const maxStep = steerSpeed * 1.35 * dt;
        if (Math.abs(diff) <= maxStep) {
          player.lanePos = touchTargetLane;
        } else {
          player.lanePos += Math.sign(diff) * maxStep;
        }
      }

      // Wheelie on ground with Left arrow / A
      if (keys.left && player.speed > 70) {
        player.pitch = Math.max(-0.44, player.pitch - 3.4 * dt);
      } else {
        // Return smoothly to level
        if (player.pitch < 0) player.pitch = Math.min(0, player.pitch + 3.6 * dt);
        else if (player.pitch > 0) player.pitch = Math.max(0, player.pitch - 3.6 * dt);
      }
    } else {
      // Airborne pitch control (Excitebike style!)
      if (keys.left) {
        player.pitch = Math.max(-1.15, player.pitch - 2.9 * dt);
      } else if (keys.right || keys.airDown) {
        player.pitch = Math.min(1.15, player.pitch + 2.9 * dt);
      }
      // Vertical physics
      player.vz -= 760 * dt;
      player.z += player.vz * dt;

      if (player.z <= 0) {
        player.z = 0;
        const absPitch = Math.abs(player.pitch);
        if (absPitch > 0.72) {
          triggerCrash('💥 ¡MAL ATERRIZAJE!', 10, 11, 6);
        } else if (absPitch <= 0.34) {
          // Perfect landing!
          player.stats.perfectLandings++;
          player.speed = Math.min(590, player.speed + 48);
          window.soundEngine.playPerfectLand();
          addFloatingText('✨ ¡ATERRIZAJE PERFECTO!', PLAYER_SCREEN_X, laneToY(player.lanePos) - 46, '#86efac', 0.95);
        } else {
          // Slightly bumpy landing
          player.speed *= 0.92;
          player.parts.chain = Math.max(0, player.parts.chain - 3);
        }
        player.vz = 0;
        player.pitch = 0;
      }
    }

    // Advance forward position & wheel rotation
    player.x += player.speed * dt;
    player.wheelSpin += (player.speed * dt) / 12;

    // Progressive mechanical breakdown drain!
    if (player.speed > 15) {
      const m = route.wearMult;
      const speedFactor = 0.45 + 0.55 * (player.speed / 395);
      const turboFuelMult = player.turboActive ? 1.65 : 1.0;
      const turboOilMult = player.turboActive ? 1.85 : 1.0;
      const turboPistonMult = player.turboActive ? 1.6 : 1.0;

      player.parts.fuel = Math.max(0, player.parts.fuel - 3.15 * m * speedFactor * turboFuelMult * dt);
      player.parts.oil = Math.max(0, player.parts.oil - 2.65 * m * speedFactor * turboOilMult * dt);
      player.parts.chain = Math.max(0, player.parts.chain - 2.35 * m * speedFactor * dt);
      player.parts.piston = Math.max(0, player.parts.piston - 2.50 * m * speedFactor * turboPistonMult * dt);
    }

    // Check if any part hit 0% -> Total Breakdown!
    for (const partKey of ['fuel', 'oil', 'chain', 'piston']) {
      if (player.parts[partKey] <= 0) {
        updateHUD();
        triggerBreakdown(partKey);
        return;
      }
    }

    // Smart Need-Aware Director: if any system is below 38%, gently adapt the next off-screen item
    // so skilled lane-switching always gives a fair shot at saving the motorcycle!
    if (player.x > nextSmartItemCheckX) {
      nextSmartItemCheckX = player.x + 420;
      let lowestKey = null;
      let lowestVal = 38;
      for (const k of ['fuel', 'oil', 'chain', 'piston']) {
        if (player.parts[k] < lowestVal) {
          lowestVal = player.parts[k];
          lowestKey = k;
        }
      }
      if (lowestKey) {
        const upcoming = items.find(
          it => !it.collected && !it.adapted && it.type !== 'rafa' && it.x > player.x + WIDTH - PLAYER_SCREEN_X + 40
        );
        if (upcoming) {
          upcoming.type = lowestKey;
          upcoming.adapted = true;
        }
      }
    }

    // Check Obstacles
    player.groundZ = 0;
    for (const obs of obstacles) {
      if (obs.hitCooldown > 0) obs.hitCooldown -= dt;
      const sameLane = Math.abs(player.lanePos - obs.lane) < 0.44;
      if (!sameLane) continue;

      const inX = player.x + 18 >= obs.x && player.x - 16 <= obs.x + obs.width;
      if (!inX) continue;

      if (obs.type === 'ramp_small' || obs.type === 'ramp_big') {
        if (player.z <= 26) {
          const progress = Math.max(0, Math.min(1, (player.x - obs.x) / obs.width));
          const rampH = obs.type === 'ramp_big' ? 38 : 24;
          player.pitch = obs.type === 'ramp_big' ? -0.45 : -0.3;
          player.groundZ = progress * rampH;
          // Launch at the lip of the ramp!
          if (progress > 0.72 && !obs.triggered && player.speed > 130) {
            obs.triggered = true;
            const boost = obs.type === 'ramp_big' ? 1.15 : 0.82;
            player.z = rampH;
            player.groundZ = 0;
            player.vz = Math.max(250, player.speed * 0.85 * boost);
            player.stats.jumps++;
            window.soundEngine.playJump();
          }
        }
      } else if (obs.type === 'pothole' && player.z < 10 && obs.hitCooldown <= 0) {
        obs.hitCooldown = 0.65;
        const doingWheelie = player.pitch < -0.22;
        if (doingWheelie) {
          addFloatingText('👌 ¡CABALLITO SOBRE BACHE!', PLAYER_SCREEN_X, laneToY(player.lanePos) - 42, '#fde047', 0.85);
        } else {
          player.speed *= 0.62;
          player.parts.chain = Math.max(0, player.parts.chain - 9);
          player.parts.piston = Math.max(0, player.parts.piston - 5);
          screenShake = 6;
          vibrate(30);
          window.soundEngine.playBackfire();
          addFloatingText('💥 ¡BACHE! -CADENA', PLAYER_SCREEN_X, laneToY(player.lanePos) - 42, '#fb923c', 0.9);
        }
      } else if (obs.type === 'oil_slick' && player.z < 10 && obs.hitCooldown <= 0) {
        obs.hitCooldown = 0.65;
        const doingWheelie = player.pitch < -0.22;
        if (doingWheelie) {
          addFloatingText('👌 ¡SALVADO!', PLAYER_SCREEN_X, laneToY(player.lanePos) - 42, '#86efac', 0.75);
        } else {
          player.speed *= 0.56;
          player.parts.chain = Math.max(0, player.parts.chain - 6);
          screenShake = 4;
          addFloatingText('💦 ¡CHARCO! -VELOCIDAD', PLAYER_SCREEN_X, laneToY(player.lanePos) - 42, '#93c5fd', 0.85);
        }
      } else if (obs.type === 'turbo_pad' && player.z < 12 && obs.hitCooldown <= 0) {
        obs.hitCooldown = 0.7;
        player.speed = Math.min(600, player.speed + 125);
        window.soundEngine.playPerfectLand();
        addFloatingText('⚡ ¡TURBO EXPRESS!', PLAYER_SCREEN_X, laneToY(player.lanePos) - 42, '#34d399', 0.85);
      }
    }

    // Check Collectible Items
    for (const item of items) {
      if (item.collected) continue;
      const dx = Math.abs(player.x - item.x);
      const dLane = Math.abs(player.lanePos - item.lane);
      if (dx < 42 && dLane < 0.58 && player.z < 85) {
        collectItem(item);
      }
    }

    // Update & Check Rival Riders
    for (const r of rivals) {
      if (r.hitCooldown > 0) r.hitCooldown -= dt;
      r.x += r.speed * dt;
      r.wheelSpin += (r.speed * dt) / 12;

      if (player.z < 24 && r.hitCooldown <= 0) {
        const dx = Math.abs(player.x - r.x);
        const dLane = Math.abs(player.lanePos - r.lanePos);
        if (dx < 36 && dLane < 0.42) {
          r.hitCooldown = 1.2;
          triggerCrash('💢 ¡CHOQUE CON MOTOCICLISTA!', 8, 9, 5);
        }
      }
    }

    // Engine sound update
    window.soundEngine.updateEngine(
      Math.min(1, player.speed / 450),
      player.turboActive,
      player.z > 0,
      sputtering,
      lowOil
    );

    // Check Finish Line (TALLER DE MOTOS "RAFA"!)
    if (player.x >= route.lengthPx) {
      updateHUD();
      beginFinishRoll();
      return;
    }

    updateHUD();
  }

  function updateHUD() {
    for (const key of ['fuel', 'oil', 'chain', 'piston']) {
      const val = Math.round(player.parts[key]);
      ui.bars[key].style.width = `${val}%`;
      ui.vals[key].textContent = `${val}%`;
      ui.gauges[key].classList.toggle('danger', val < 25);
    }

    const kmh = Math.round((player.speed / 540) * 145);
    ui.speed.innerHTML = `${kmh} <small>km/h</small>`;
    ui.time.textContent = formatTime(raceTime);

    const pct = Math.max(0, Math.min(100, (player.x / route.lengthPx) * 100));
    ui.bars.progress.style.width = `${pct}%`;
    ui.progressBike.style.left = `${pct}%`;

    const remMeters = Math.max(0, Math.ceil((route.lengthPx - player.x) / PX_PER_METER));
    ui.distance.textContent = `${remMeters}m al Taller`;
  }

  // Render full frame
  function render() {
    ctx.save();
    if (screenShake > 0) {
      const sx = (Math.random() - 0.5) * screenShake;
      const sy = (Math.random() - 0.5) * screenShake;
      ctx.translate(sx, sy);
    }

    const cameraX = Math.min(player.x - PLAYER_SCREEN_X, route.lengthPx - 280);
    const playerDrawX = player.x - cameraX;

    // 1. Sky, Mountains, Billboards
    Sprites.drawBackground(ctx, WIDTH, HEIGHT, cameraX, route, globalTime);

    // 2. 4-Lane Track
    Sprites.drawTrack(ctx, WIDTH, HEIGHT, cameraX, TRACK_TOP, LANE_HEIGHT, route);

    // 3. Taller de Motos "RAFA" Finish Building & Checkered Line (if near viewport)
    const finishScreenX = route.lengthPx - cameraX;
    if (finishScreenX < WIDTH + 160 && finishScreenX > -460) {
      const showGreeting = state === 'finishing' || state === 'victory' || finishScreenX < playerDrawX + 340;
      Sprites.drawWorkshopFinish(ctx, finishScreenX, TRACK_TOP, LANE_HEIGHT, globalTime, showGreeting);
    }

    // 4. Flat ground obstacles first (potholes, oil slicks, turbo pads)
    for (const obs of obstacles) {
      if (obs.type === 'ramp_small' || obs.type === 'ramp_big') continue;
      const sx = obs.x - cameraX;
      if (sx < -140 || sx > WIDTH + 140) continue;
      Sprites.drawObstacle(ctx, obs, sx, laneToY(obs.lane), LANE_HEIGHT, globalTime);
    }

    // 5. Depth-sorted renderables by lane Y (ramps, items, rivals, player!)
    const drawList = [];

    for (const obs of obstacles) {
      if (obs.type !== 'ramp_small' && obs.type !== 'ramp_big') continue;
      const sx = obs.x - cameraX;
      if (sx < -160 || sx > WIDTH + 160) continue;
      drawList.push({
        sortY: laneToY(obs.lane) - 2,
        draw: () => Sprites.drawObstacle(ctx, obs, sx, laneToY(obs.lane), LANE_HEIGHT, globalTime)
      });
    }

    for (const item of items) {
      if (item.collected) continue;
      const sx = item.x - cameraX;
      if (sx < -60 || sx > WIDTH + 60) continue;
      drawList.push({
        sortY: laneToY(item.lane),
        draw: () => Sprites.drawItem(ctx, item, sx, laneToY(item.lane), globalTime)
      });
    }

    for (const r of rivals) {
      const sx = r.x - cameraX;
      if (sx < -80 || sx > WIDTH + 80) continue;
      drawList.push({
        sortY: laneToY(r.lanePos),
        draw: () => Sprites.drawBike(ctx, r, sx, laneToY(r.lanePos), {
          isPlayer: false,
          color: r.color,
          helmetColor: r.helmetColor,
          wheelSpin: r.wheelSpin,
          time: globalTime
        })
      });
    }

    // Player motorcycle
    drawList.push({
      sortY: laneToY(player.lanePos) + 1,
      draw: () => {
        // Subtle blink during post-crash invulnerability
        if (player.invulnTimer > 0 && !player.crashed && Math.floor(globalTime * 16) % 2 === 0) {
          ctx.globalAlpha = 0.6;
        }
        Sprites.drawBike(ctx, { ...player, z: player.z + player.groundZ }, playerDrawX, laneToY(player.lanePos), {
          isPlayer: true,
          color: '#ef4444',
          helmetColor: '#f8fafc',
          wheelSpin: player.wheelSpin,
          isNight: route.isNight,
          isTurbo: player.turboActive && player.speed > 180,
          crashed: player.crashed,
          crashTimer: player.crashTimer,
          lowFuel: player.parts.fuel < 25,
          time: globalTime
        });
        ctx.globalAlpha = 1;
      }
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const entry of drawList) {
      entry.draw();
    }

    // 6. Particles
    for (const p of particles) {
      const sx = p.x - cameraX;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 7. Floating arcade feedback texts
    for (const ft of floatingTexts) {
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.4));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 8. Gentle early-race control hint if player isn't accelerating
    if (state === 'playing' && raceTime < 5 && player.speed < 120) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(WIDTH / 2 - 205, 22, 410, 34);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(WIDTH / 2 - 205, 22, 410, 34);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      const hint = isTouchDevice
        ? 'Pulsa ⚡ GAS (o activa AUTO-GAS) y desliza para cambiar carril'
        : 'Mantén → (o Espacio) para acelerar hacia Taller RAFA';
      ctx.fillText(hint, WIDTH / 2, 44);
      ctx.restore();
    }

    // 9. Critical breakdown alert banner on canvas
    if (state === 'playing') {
      const critical = [];
      if (player.parts.fuel < 22) critical.push('⛽ GASOLINA');
      if (player.parts.oil < 22) critical.push('🛢️ ACEITE');
      if (player.parts.chain < 22) critical.push('⛓️ CADENA');
      if (player.parts.piston < 22) critical.push('🔩 PISTÓN');

      if (critical.length > 0 && Math.floor(globalTime * 5) % 2 === 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(185, 28, 28, 0.88)';
        ctx.fillRect(WIDTH / 2 - 220, HEIGHT - 40, 440, 28);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(WIDTH / 2 - 220, HEIGHT - 40, 440, 28);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`⚠️ ¡FALLA CRÍTICA: ${critical.join(' · ')}!`, WIDTH / 2, HEIGHT - 21);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // Main requestAnimationFrame loop
  function loop(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastFrameTime) / 1000);
    lastFrameTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Keyboard Listeners
  function handleKey(e, isDown) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'ArrowUp' || code === 'KeyW') keys.up = isDown;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = isDown;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = isDown;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = isDown;
    if (code === 'KeyZ') keys.gas = isDown;
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') {
      keys.turbo = isDown;
    }

    if (isDown) {
      if (code === 'KeyP' || code === 'Escape') {
        togglePause();
      } else if (code === 'KeyM') {
        toggleMute();
      } else if (code === 'KeyR' && (state === 'playing' || state === 'gameover' || state === 'victory')) {
        startRoute(selectedRouteIdx);
      } else if (code === 'Enter' && state === 'menu') {
        startRoute(selectedRouteIdx);
      }
    }
  }

  window.addEventListener('keydown', e => handleKey(e, true));
  window.addEventListener('keyup', e => handleKey(e, false));

  // True Multi-Touch & Pointer Button Bindings
  const activeKeyPointers = {
    up: new Set(),
    down: new Set(),
    left: new Set(),
    gas: new Set(),
    turbo: new Set(),
    airDown: new Set()
  };

  function syncTouchButtons() {
    document.querySelectorAll('.touch-btn').forEach(btn => {
      const k = btn.dataset.key;
      const isActive = activeKeyPointers[k] && activeKeyPointers[k].size > 0;
      keys[k] = isActive;
      btn.classList.toggle('active', isActive);
    });
  }

  document.querySelectorAll('.touch-btn').forEach(btn => {
    const k = btn.dataset.key;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      window.soundEngine.init();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      if (activeKeyPointers[k]) activeKeyPointers[k].add(e.pointerId);
      syncTouchButtons();
    });
    const release = e => {
      if (activeKeyPointers[k]) activeKeyPointers[k].delete(e.pointerId);
      syncTouchButtons();
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
  });

  // Smooth thumb-slide across SUBIR / BAJAR on mobile D-pad
  if (ui.dpadVertical) {
    ui.dpadVertical.addEventListener('pointermove', e => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      if (!activeKeyPointers.up.has(e.pointerId) && !activeKeyPointers.down.has(e.pointerId)) return;
      const rect = ui.dpadVertical.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (e.clientY < midY) {
        activeKeyPointers.up.add(e.pointerId);
        activeKeyPointers.down.delete(e.pointerId);
      } else {
        activeKeyPointers.down.add(e.pointerId);
        activeKeyPointers.up.delete(e.pointerId);
      }
      syncTouchButtons();
    });
  }

  // Direct canvas touch/drag lane steering (lets you steer by sliding directly on the road!)
  let canvasPointerId = null;
  function updateCanvasTouchLane(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleY = HEIGHT / rect.height;
    const canvasY = (e.clientY - rect.top) * scaleY;
    const rawLane = (canvasY - TRACK_TOP) / LANE_HEIGHT - 0.5;
    touchTargetLane = Math.max(0, Math.min(NUM_LANES - 1, rawLane));
  }

  canvas.addEventListener('pointerdown', e => {
    if (state !== 'playing') return;
    e.preventDefault();
    window.soundEngine.init();
    canvasPointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    updateCanvasTouchLane(e);
  });
  canvas.addEventListener('pointermove', e => {
    if (canvasPointerId !== e.pointerId || state !== 'playing') return;
    e.preventDefault();
    updateCanvasTouchLane(e);
  });
  const endCanvasTouch = e => {
    if (canvasPointerId === e.pointerId) {
      canvasPointerId = null;
      touchTargetLane = null;
    }
  };
  canvas.addEventListener('pointerup', endCanvasTouch);
  canvas.addEventListener('pointercancel', endCanvasTouch);
  canvas.addEventListener('lostpointercapture', endCanvasTouch);

  // Auto-Gas & Fullscreen Helpers
  function updateAutogasUI() {
    if (ui.btnAutogas) {
      ui.btnAutogas.classList.toggle('active', autoGas);
      ui.btnAutogas.setAttribute('aria-pressed', String(autoGas));
    }
    if (ui.pillAutogas && ui.pillAutogasState) {
      ui.pillAutogas.classList.toggle('active', autoGas);
      ui.pillAutogas.setAttribute('aria-pressed', String(autoGas));
      ui.pillAutogasState.textContent = autoGas ? 'ON' : 'OFF';
    }
  }

  function toggleAutoGas() {
    autoGas = !autoGas;
    updateAutogasUI();
  }

  function toggleFullscreen() {
    const docEl = document.documentElement;
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (docEl.requestFullscreen) docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (_) {
      // ignore if browser blocks fullscreen
    }
  }

  // Clear stuck touch keys if window loses focus
  window.addEventListener('blur', () => {
    Object.values(activeKeyPointers).forEach(set => set.clear());
    touchTargetLane = null;
    syncTouchButtons();
  });

  // UI Button Listeners
  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      window.soundEngine.stopEngine();
      showOverlay('pause');
    } else if (state === 'paused') {
      state = 'playing';
      hideAllOverlays();
      window.soundEngine.startEngine();
    }
  }

  function toggleMute() {
    const nextMuted = !window.soundEngine.muted;
    window.soundEngine.setMuted(nextMuted);
    ui.btnSound.textContent = nextMuted ? '🔇' : '🔊';
  }

  function goToMenu() {
    state = 'menu';
    window.soundEngine.stopEngine();
    showOverlay('start');
  }

  document.querySelectorAll('.route-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.route-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedRouteIdx = parseInt(btn.dataset.route, 10);
      route = ROUTES[selectedRouteIdx];
      updateRecordLabel();
    });
  });

  ui.btnStart.addEventListener('click', () => startRoute(selectedRouteIdx));
  ui.btnPause.addEventListener('click', togglePause);
  ui.btnSound.addEventListener('click', toggleMute);
  if (ui.btnAutogas) ui.btnAutogas.addEventListener('click', toggleAutoGas);
  if (ui.pillAutogas) ui.pillAutogas.addEventListener('click', toggleAutoGas);
  if (ui.btnFullscreen) ui.btnFullscreen.addEventListener('click', toggleFullscreen);
  ui.btnResume.addEventListener('click', togglePause);
  ui.btnRestartPause.addEventListener('click', () => startRoute(selectedRouteIdx));
  ui.btnMenuPause.addEventListener('click', goToMenu);
  ui.btnRetry.addEventListener('click', () => startRoute(selectedRouteIdx));
  ui.btnMenuFail.addEventListener('click', goToMenu);
  ui.btnNextRoute.addEventListener('click', () => {
    if (selectedRouteIdx < ROUTES.length - 1) {
      startRoute(selectedRouteIdx + 1);
    }
  });
  ui.btnReplayWin.addEventListener('click', () => startRoute(selectedRouteIdx));
  ui.btnMenuWin.addEventListener('click', goToMenu);

  // Initial preview scene behind menu
  buildTrack(route);
  updateAutogasUI();
  updateRecordLabel();
  updateHUD();

  // Optional demo preview URL (?vista=taller shows workshop arrival; ?vista=victoria shows Rafa greeting card)
  const previewParam = new URLSearchParams(window.location.search).get('vista');
  if (previewParam === 'taller' || previewParam === 'victoria') {
    player.x = route.lengthPx + 45;
    player.lanePos = 1.5;
    player.speed = 0;
    raceTime = 34.8;
    player.parts = { fuel: 62, oil: 54, chain: 71, piston: 48 };
    player.stats = { pickups: 7, jumps: 5, perfectLandings: 3, crashes: 0 };
    updateHUD();
    if (previewParam === 'taller') {
      state = 'finishing';
      finishRollTimer = 99; // hold scene cleanly for inspection
      hideAllOverlays();
    } else {
      triggerVictory();
    }
  }

  requestAnimationFrame(loop);
})();
