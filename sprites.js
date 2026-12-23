// Procedural Canvas Artwork & Sprites for Excite RAFA
const Sprites = (() => {
  // Load official RAFA logo image for workshop center sign & billboards
  const logoImg = new Image();
  let logoLoaded = false;
  logoImg.onload = () => { logoLoaded = true; };
  logoImg.src = 'assets/rafa-logo.png';

  // Helper: rounded rectangle
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Draw the sky, parallax hills, town buildings, and roadside billboards
  function drawBackground(ctx, width, height, cameraX, route, time) {
    const horizonY = 178;

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, route.skyTop);
    skyGrad.addColorStop(1, route.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY);

    // Stars (night route)
    if (route.isNight) {
      ctx.fillStyle = '#fef9c3';
      const starSpan = width + 40;
      for (let i = 0; i < 42; i++) {
        const raw = (i * 97 + 33) - cameraX * 0.02;
        const rx = (((raw % starSpan) + starSpan) % starSpan) - 20;
        const sy = 14 + (i * 53) % 95;
        const twinkle = 0.45 + 0.55 * Math.sin(time * 3 + i);
        ctx.globalAlpha = twinkle;
        ctx.fillRect(rx, sy, (i % 3 === 0) ? 2.5 : 1.5, (i % 3 === 0) ? 2.5 : 1.5);
      }
      ctx.globalAlpha = 1;
      // Moon
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(width - 130, 52, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = route.skyTop;
      ctx.beginPath();
      ctx.arc(width - 122, 46, 18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sun
      const sunY = route.isSunset ? 128 : 54;
      const sunGrad = ctx.createRadialGradient(width - 140, sunY, 6, width - 140, sunY, 55);
      sunGrad.addColorStop(0, route.isSunset ? '#fde047' : '#fffbeb');
      sunGrad.addColorStop(0.5, route.isSunset ? 'rgba(251,146,60,0.65)' : 'rgba(254,240,138,0.4)');
      sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(width - 140, sunY, 55, 0, Math.PI * 2);
      ctx.fill();

      // Clouds
      ctx.fillStyle = route.isSunset ? 'rgba(254, 215, 170, 0.55)' : 'rgba(255, 255, 255, 0.72)';
      const cloudSpan = width + 180;
      for (let i = 0; i < 6; i++) {
        const raw = (i * 210 + 60) - cameraX * 0.06;
        const rx = (((raw % cloudSpan) + cloudSpan) % cloudSpan) - 90;
        const cy = 30 + (i % 3) * 26;
        ctx.beginPath();
        ctx.ellipse(rx, cy, 34, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(rx + 22, cy - 6, 24, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(rx - 20, cy + 2, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Distant Mountains (parallax 0.12)
    ctx.fillStyle = route.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const stepFar = 140;
    const offsetFar = -(cameraX * 0.12) % stepFar;
    for (let x = offsetFar - stepFar; x <= width + stepFar; x += stepFar) {
      const idx = Math.floor((x - offsetFar + cameraX * 0.12) / stepFar);
      const peakH = 44 + Math.abs(Math.sin(idx * 1.7)) * 46;
      ctx.lineTo(x + stepFar * 0.5, horizonY - peakH);
      ctx.lineTo(x + stepFar, horizonY);
    }
    ctx.lineTo(width, horizonY);
    ctx.closePath();
    ctx.fill();

    // 3. Midground Hills & Town Silhouette (parallax 0.25)
    ctx.fillStyle = route.mountainNear;
    const blockW = 72;
    const offsetMid = -(cameraX * 0.25) % blockW;
    for (let x = offsetMid - blockW; x <= width + blockW; x += blockW) {
      const idx = Math.abs(Math.floor((x - offsetMid + cameraX * 0.25) / blockW));
      const bh = 22 + ((idx * 37) % 36);
      ctx.fillRect(x + 4, horizonY - bh, blockW - 10, bh);
      // Lit windows at night / sunset
      if (route.isNight || route.isSunset) {
        ctx.fillStyle = route.isNight ? '#fde047' : '#fdba74';
        for (let wy = horizonY - bh + 6; wy < horizonY - 8; wy += 10) {
          if ((idx + wy) % 3 !== 0) {
            ctx.fillRect(x + 12, wy, 6, 5);
          }
          if ((idx * 2 + wy) % 4 !== 0) {
            ctx.fillRect(x + 28, wy, 6, 5);
          }
        }
        ctx.fillStyle = route.mountainNear;
      }
    }

    // 4. Grass / Dirt Shoulder above the track
    ctx.fillStyle = route.shoulderColor;
    ctx.fillRect(0, horizonY, width, 46);

    // Classic Excitebike-style grandstands / fence posts / RAFA billboards along shoulder
    const signSpacing = 540;
    const firstSign = Math.floor((cameraX - 200) / signSpacing);
    const messages = [
      'TALLER DE MOTOS "RAFA"',
      'AFINACIONES Y REFACCIONES',
      '¡MÁS ADELANTE: TALLER RAFA!',
      'ACEITE · CADENAS · PISTONES'
    ];
    for (let i = firstSign; i <= firstSign + 3; i++) {
      const worldX = i * signSpacing + 280;
      const sx = worldX - cameraX;
      if (sx < -220 || sx > width + 220) continue;
      // Don't overlap the finish line workshop
      if (worldX > route.lengthPx - 460) continue;

      // Billboard posts
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx + 16, horizonY - 12, 6, 48);
      ctx.fillRect(sx + 158, horizonY - 12, 6, 48);

      // Billboard body (sleek black & gray RAFA workshop branding)
      ctx.fillStyle = '#111318';
      roundRect(ctx, sx, horizonY - 38, 184, 40, 5);
      ctx.fill();
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Gray lower accent strip
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(sx + 2, horizonY - 14, 180, 14);

      if (logoLoaded) {
        // White mini plaque on left with real RAFA logo
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, sx + 5, horizonY - 34, 46, 28, 3);
        ctx.fill();
        ctx.drawImage(logoImg, sx + 7, horizonY - 32, 42, 24);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TALLER DE MOTOS', sx + 118, horizonY - 22);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText(messages[Math.abs(i) % messages.length], sx + 118, horizonY - 4);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ TALLER DE MOTOS RAFA ★', sx + 92, horizonY - 23);

        ctx.fillStyle = '#e5e7eb';
        ctx.font = '900 9.5px sans-serif';
        ctx.fillText(messages[Math.abs(i) % messages.length], sx + 92, horizonY - 4);
      }
    }

    // Roadside red/white racing barrier fence
    const fenceY = horizonY + 34;
    const postStep = 40;
    const postOffset = -(cameraX % postStep);
    for (let x = postOffset - postStep; x < width + postStep; x += postStep) {
      const idx = Math.floor((x - postOffset + cameraX) / postStep);
      ctx.fillStyle = idx % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(x, fenceY, postStep, 10);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, fenceY + 10, width, 3);
  }

  // Draw the 4-lane Excitebike track
  function drawTrack(ctx, width, height, cameraX, trackTop, laneHeight, route) {
    const trackHeight = laneHeight * 4;

    // Main asphalt / dirt road
    ctx.fillStyle = route.roadColor;
    ctx.fillRect(0, trackTop, width, trackHeight);

    // Subtle alternating lane shades for Excitebike clarity
    for (let lane = 0; lane < 4; lane++) {
      const ly = trackTop + lane * laneHeight;
      if (lane % 2 === 1) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(0, ly, width, laneHeight);
      }
      // Dashed lane dividers
      if (lane > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        const dashStep = 64;
        const offset = -(cameraX % dashStep);
        for (let x = offset - dashStep; x < width + dashStep; x += dashStep) {
          ctx.fillRect(x, ly - 1.5, 34, 3);
        }
      }
    }

    // Track top & bottom curbs
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, trackTop, width, 3);
    ctx.fillRect(0, trackTop + trackHeight - 3, width, 3);

    // Lower grass/dirt edge
    const bottomY = trackTop + trackHeight;
    ctx.fillStyle = route.shoulderColor;
    ctx.fillRect(0, bottomY, width, height - bottomY);

    // Bottom curb markers
    const curbStep = 48;
    const curbOff = -(cameraX % curbStep);
    for (let x = curbOff - curbStep; x < width + curbStep; x += curbStep) {
      const idx = Math.floor((x - curbOff + cameraX) / curbStep);
      ctx.fillStyle = idx % 2 === 0 ? '#eab308' : '#1e293b';
      ctx.fillRect(x, bottomY, curbStep, 8);
    }

    // Distance markers painted on road every 200m
    const pxPerMeter = 10;
    const totalMeters = Math.round(route.lengthPx / pxPerMeter);
    for (let m = 200; m < totalMeters; m += 200) {
      const worldX = m * pxPerMeter;
      const sx = worldX - cameraX;
      if (sx < -80 || sx > width + 80) continue;
      const remaining = totalMeters - m;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(sx, trackTop + 4, 3, trackHeight - 8);
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`TALLER RAFA: ${remaining}m`, sx, bottomY + 24);
      ctx.restore();
    }
  }

  // Draw the Finish Line & TALLER DE MOTOS "RAFA" Building!
  // Painted BLACK on top half, GRAY on bottom half, with a centered signboard displaying RAFA's logo!
  function drawWorkshopFinish(ctx, finishScreenX, trackTop, laneHeight, time, showGreeting = false) {
    const trackHeight = laneHeight * 4;

    // 1. Checkered finish line across all 4 lanes
    const sq = 12;
    const rows = Math.ceil(trackHeight / sq);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111827';
        ctx.fillRect(finishScreenX + c * sq, trackTop + r * sq, sq, sq);
      }
    }

    // 2. Taller de Motos "RAFA" Storefront (Black upper half + Gray lower half + Center Logo Sign)
    const bx = finishScreenX - 55;
    const by = trackTop - 172;
    const bw = 360;
    const bh = 166;
    const splitY = by + Math.round(bh * 0.48); // Top half black, bottom half gray

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(bx - 6, by + bh - 4, bw + 18, 12);

    // UPPER HALF — Painted BLACK
    ctx.fillStyle = '#111318';
    ctx.fillRect(bx, by, bw, splitY - by);
    // Subtle dark architectural ribbing on black upper wall
    ctx.fillStyle = '#181c24';
    for (let rx = bx + 10; rx < bx + bw - 10; rx += 22) {
      ctx.fillRect(rx, by + 6, 8, splitY - by - 10);
    }

    // LOWER HALF — Painted GRAY
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(bx, splitY, bw, by + bh - splitY);
    // Darker gray base plinth
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(bx, by + bh - 16, bw, 16);

    // Crisp metallic divider trim between Black (top) and Gray (bottom)
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(bx, splitY - 2, bw, 4);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(bx, splitY + 2, bw, 2);

    // Building outer frame & roof cornice
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(bx - 6, by - 5, bw + 12, 8);

    // Open Garage Bay on left side
    const bayX = bx + 18;
    const bayY = splitY + 8;
    const bayW = 104;
    const bayH = by + bh - bayY;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(bayX, bayY, bayW, bayH);
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;
    ctx.strokeRect(bayX, bayY, bayW, bayH);

    // Rolled-up metal shutter slats
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(bayX + 1, bayY + 1, bayW - 2, 12);
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bayX + 1, bayY + 7);
    ctx.lineTo(bayX + bayW - 1, bayY + 7);
    ctx.stroke();

    // Tool pegboard inside garage
    ctx.fillStyle = '#374151';
    ctx.fillRect(bayX + 8, bayY + 18, 34, 24);
    ctx.fillStyle = '#e5e7eb';
    for (let t = 0; t < 4; t++) {
      ctx.fillRect(bayX + 12 + t * 7, bayY + 21, 2.5, 16);
    }

    // Hydraulic Motorcycle Lift inside garage
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bayX + 48, bayY + bayH - 18, 46, 6);
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(bayX + 66, bayY + bayH - 12, 10, 12);

    // Secondary service bay / door on right side
    const bay2X = bx + bw - 102;
    const bay2Y = splitY + 10;
    const bay2W = 84;
    const bay2H = by + bh - bay2Y;
    ctx.fillStyle = '#27272a';
    ctx.fillRect(bay2X, bay2Y, bay2W, bay2H);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 2;
    ctx.strokeRect(bay2X, bay2Y, bay2W, bay2H);
    // Horizontal garage door lines
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1;
    for (let ly = bay2Y + 14; ly < by + bh; ly += 14) {
      ctx.beginPath();
      ctx.moveTo(bay2X, ly);
      ctx.lineTo(bay2X + bay2W, ly);
      ctx.stroke();
    }

    // Stack of tires outside far right
    for (let t = 0; t < 3; t++) {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(bx + bw - 22, by + bh - 8 - t * 11, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // CENTER SIGNBOARD WITH OFFICIAL RAFA LOGO (placed right in the middle!)
    const signW = 164;
    const signH = 74;
    const signX = bx + (bw - signW) / 2;
    const signY = by + 10;

    // Subtle warm workshop spotlight glow behind sign
    const glow = ctx.createRadialGradient(
      signX + signW / 2, signY + signH / 2, 12,
      signX + signW / 2, signY + signH / 2, signW * 0.65
    );
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(signX - 18, signY - 12, signW + 36, signH + 24);

    // White illuminated signboard frame
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, signX, signY, signW, signH, 7);
    ctx.fill();
    ctx.strokeStyle = '#d4d4d8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Small overhead sign lamps
    for (let l = 0; l < 3; l++) {
      const lx = signX + 32 + l * 50;
      ctx.fillStyle = '#52525b';
      ctx.fillRect(lx - 4, signY - 6, 8, 5);
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(lx, signY - 1, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw the official RAFA Logo inside the centered sign!
    if (logoLoaded) {
      const padX = 12;
      const padTop = 6;
      const maxW = signW - padX * 2;
      const maxH = signH - 22;
      const ratio = Math.min(maxW / logoImg.width, maxH / logoImg.height);
      const dw = logoImg.width * ratio;
      const dh = logoImg.height * ratio;
      ctx.drawImage(logoImg, signX + (signW - dw) / 2, signY + padTop + (maxH - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#111827';
      ctx.font = '900 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RAFA', signX + signW / 2, signY + 42);
    }

    // Crisp subtitle strip at bottom of the center logo sign
    ctx.fillStyle = '#111318';
    ctx.fillRect(signX + 6, signY + signH - 16, signW - 12, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TALLER DE MOTOS', signX + signW / 2, signY + signH - 7);

    // RAFA THE MECHANIC standing right in the center-front of the workshop!
    // Styled after the real Rafa: short spiky dark hair, friendly smile, black collared shirt, dark gray pants!
    const rafaX = bx + bw / 2;
    const rafaY = by + bh - 2;
    const wave = Math.sin(time * 8) * 0.4;

    // Legs (charcoal work pants)
    ctx.fillStyle = '#27272a';
    ctx.fillRect(rafaX - 8, rafaY - 24, 6.5, 24);
    ctx.fillRect(rafaX + 1.5, rafaY - 24, 6.5, 24);
    // Boots
    ctx.fillStyle = '#09090b';
    ctx.fillRect(rafaX - 9, rafaY - 4, 8, 4);
    ctx.fillRect(rafaX + 1, rafaY - 4, 8, 4);

    // Torso (black collared mechanic shirt matching Rafa's photo!)
    ctx.fillStyle = '#18181b';
    ctx.fillRect(rafaX - 10, rafaY - 46, 20, 24);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1;
    ctx.strokeRect(rafaX - 10, rafaY - 46, 20, 24);
    // Shirt V-collar
    ctx.fillStyle = '#e7b58a';
    ctx.beginPath();
    ctx.moveTo(rafaX - 4, rafaY - 46);
    ctx.lineTo(rafaX + 4, rafaY - 46);
    ctx.lineTo(rafaX, rafaY - 40);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#e7b58a';
    ctx.beginPath();
    ctx.arc(rafaX, rafaY - 54, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Short textured/spiky black hair (no cap, matching Rafa in the photo!)
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(rafaX, rafaY - 57, 8.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    // Little styled spikes on top
    ctx.beginPath();
    ctx.moveTo(rafaX - 6, rafaY - 62);
    ctx.lineTo(rafaX - 3, rafaY - 67);
    ctx.lineTo(rafaX, rafaY - 63);
    ctx.lineTo(rafaX + 3, rafaY - 68);
    ctx.lineTo(rafaX + 6, rafaY - 62);
    ctx.closePath();
    ctx.fill();

    // Eyes & friendly smile
    ctx.fillStyle = '#111827';
    ctx.fillRect(rafaX - 3.8, rafaY - 55, 2, 2);
    ctx.fillRect(rafaX + 1.8, rafaY - 55, 2, 2);
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(rafaX, rafaY - 52, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Left arm waving hello!
    ctx.save();
    ctx.translate(rafaX - 9, rafaY - 42);
    ctx.rotate(-0.95 + wave);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-3, -15, 5.5, 15);
    ctx.fillStyle = '#e7b58a';
    ctx.beginPath();
    ctx.arc(-0.2, -17, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right arm holding silver wrench
    ctx.save();
    ctx.translate(rafaX + 9, rafaY - 40);
    ctx.rotate(0.45 - wave * 0.35);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-2.5, 0, 5.5, 14);
    ctx.fillStyle = '#e7b58a';
    ctx.beginPath();
    ctx.arc(0, 15, 2.8, 0, Math.PI * 2);
    ctx.fill();
    // Wrench
    ctx.fillStyle = '#e4e4e7';
    ctx.fillRect(-2, 15, 4, 13);
    ctx.restore();

    // Comic speech bubble positioned cleanly to the right & above the workshop roof so it NEVER covers the centered RAFA logo!
    if (showGreeting) {
      const bubW = 248;
      const bubH = 44;
      const bubX = bx + bw - 34;
      const bubY = by + 6;

      ctx.save();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, bubX, bubY, bubW, bubH, 10);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Speech bubble pointer tail aiming left-down toward Rafa
      ctx.beginPath();
      ctx.moveTo(bubX + 1, bubY + 26);
      ctx.lineTo(bubX - 18, bubY + 42);
      ctx.lineTo(bubX + 12, bubY + 38);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();

      // Clean white cover over tail seam
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bubX + 1, bubY + 25, 12, 14);

      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.font = '900 11px sans-serif';
      ctx.fillText('¿Qué tranza carnal?', bubX + bubW / 2, bubY + 17);
      ctx.font = '700 10.5px sans-serif';
      ctx.fillStyle = '#374151';
      ctx.fillText('¿Qué le vamos a hacer a tu moto?', bubX + bubW / 2, bubY + 34);
      ctx.restore();
    }

    // Finish Arch Pillar at bottom edge (matching black/gray/white theme)
    ctx.fillStyle = '#18181b';
    ctx.fillRect(finishScreenX + 12, trackTop + trackHeight - 6, 12, 34);
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(finishScreenX + 12, trackTop + trackHeight + 6, 12, 8);
  }

  // Draw obstacles (ramps, potholes, oil slicks, turbo pads)
  function drawObstacle(ctx, obs, screenX, laneY, laneHeight, time) {
    if (obs.type === 'ramp_small' || obs.type === 'ramp_big') {
      const h = obs.type === 'ramp_big' ? 38 : 24;
      const w = obs.width;
      const topY = laneY - laneHeight * 0.35;
      const botY = laneY + laneHeight * 0.38;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(screenX + 8, botY - 2, w, 6);

      // 3D ramp surface
      ctx.beginPath();
      ctx.moveTo(screenX, botY);
      ctx.lineTo(screenX + w, botY - h);
      ctx.lineTo(screenX + w, topY - h);
      ctx.lineTo(screenX, topY);
      ctx.closePath();

      const grad = ctx.createLinearGradient(screenX, 0, screenX + w, 0);
      grad.addColorStop(0, obs.type === 'ramp_big' ? '#ea580c' : '#d97706');
      grad.addColorStop(1, obs.type === 'ramp_big' ? '#facc15' : '#fde047');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Side face (3D depth)
      ctx.beginPath();
      ctx.moveTo(screenX, botY);
      ctx.lineTo(screenX + w, botY - h);
      ctx.lineTo(screenX + w, botY);
      ctx.closePath();
      ctx.fillStyle = '#7c2d12';
      ctx.fill();
      ctx.stroke();

      // Chevrons on ramp face
      ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 2; i++) {
        const cx = screenX + w * (0.28 * i);
        const cy = (topY + botY) / 2 - h * (0.28 * i);
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 8);
        ctx.lineTo(cx + 4, cy);
        ctx.lineTo(cx - 6, cy + 8);
        ctx.stroke();
      }
    } else if (obs.type === 'pothole') {
      // Cracked asphalt pothole ("bache")
      const cx = screenX + obs.width / 2;
      const cy = laneY + 4;
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.width * 0.48, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d14';
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy + 2, obs.width * 0.36, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Jagged gravel edges
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.width * 0.48, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Tiny pebbles
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 18, cy - 12, 4, 3);
      ctx.fillRect(cx + 14, cy + 10, 4, 3);
    } else if (obs.type === 'oil_slick') {
      // Glossy oil/mud puddle
      const cx = screenX + obs.width / 2;
      const cy = laneY + 4;
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.width * 0.5, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rainbow sheen highlight
      const sheen = ctx.createLinearGradient(cx - 24, cy - 8, cx + 24, cy + 8);
      sheen.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      sheen.addColorStop(0.5, 'rgba(192, 132, 252, 0.45)');
      sheen.addColorStop(1, 'rgba(250, 204, 21, 0.45)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.ellipse(cx - 5, cy - 3, obs.width * 0.3, 6, -0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === 'turbo_pad') {
      // Glowing green chevron speed strip
      const cy = laneY;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      roundRect(ctx, screenX, cy - 16, obs.width, 32, 6);
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();

      const pulse = (time * 6) % 3;
      for (let i = 0; i < 3; i++) {
        const active = Math.floor(pulse) === i;
        ctx.strokeStyle = active ? '#ffffff' : '#10b981';
        ctx.lineWidth = 3.5;
        const cx = screenX + 18 + i * 22;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 9);
        ctx.lineTo(cx + 6, cy);
        ctx.lineTo(cx - 6, cy + 9);
        ctx.stroke();
      }
    }
  }

  // Draw collectible spare parts (gas can, oil bottle, drive chain, piston, Rafa wrench)
  function drawItem(ctx, item, screenX, laneY, time) {
    const bob = Math.sin(time * 5 + item.x * 0.02) * 5;
    const y = laneY - 14 + bob;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(screenX, laneY + 12, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing halo
    const auraColors = {
      fuel: 'rgba(239, 68, 68, 0.38)',
      oil: 'rgba(245, 158, 11, 0.40)',
      chain: 'rgba(203, 213, 225, 0.35)',
      piston: 'rgba(56, 189, 248, 0.40)',
      rafa: 'rgba(250, 204, 21, 0.55)'
    };
    ctx.fillStyle = auraColors[item.type] || 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(screenX, y, 22 + Math.sin(time * 7) * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(screenX, y);

    if (item.type === 'fuel') {
      // Bidón de gasolina (Red Jerrycan)
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, -13, -12, 26, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Handle
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-8, -17, 12, 5);
      // Spout / nozzle
      ctx.fillStyle = '#facc15';
      ctx.save();
      ctx.translate(8, -13);
      ctx.rotate(0.5);
      ctx.fillRect(-2, -7, 5, 9);
      ctx.restore();
      // Cross emboss
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, -5);
      ctx.lineTo(7, 8);
      ctx.moveTo(7, -5);
      ctx.lineTo(-7, 8);
      ctx.stroke();
    } else if (item.type === 'oil') {
      // Botella de aceite (Golden/Amber Motor Oil Bottle)
      ctx.fillStyle = '#f59e0b';
      roundRect(ctx, -11, -7, 22, 22, 4);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Offset neck
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(2, -15, 7, 9);
      // Red cap
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(1, -18, 9, 4);
      // Label + oil drop
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-8, -1, 16, 11);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(4, 6, 0, 9);
      ctx.quadraticCurveTo(-4, 6, 0, 1);
      ctx.fill();
    } else if (item.type === 'chain') {
      // Cadena de tracción (Drive Chain Loop)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 14, 9, -0.3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 1, 14, 9, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Link rivets
      ctx.fillStyle = '#94a3b8';
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
        const px = Math.cos(a) * 14;
        const py = Math.sin(a) * 9;
        ctx.beginPath();
        ctx.arc(px * 0.9, py * 0.9, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (item.type === 'piston') {
      // Pistón (Engine Piston & Connecting Rod)
      // Connecting rod
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-3.5, 4, 7, 12);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-3.5, 4, 7, 12);
      // Big end bearing
      ctx.beginPath();
      ctx.arc(0, 15, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 15, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      // Piston head
      const pGrad = ctx.createLinearGradient(-12, -14, 12, -14);
      pGrad.addColorStop(0, '#94a3b8');
      pGrad.addColorStop(0.5, '#f8fafc');
      pGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = pGrad;
      roundRect(ctx, -12, -15, 24, 21, 3);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Compression rings
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -10);
      ctx.lineTo(11, -10);
      ctx.moveTo(-11, -6);
      ctx.lineTo(11, -6);
      ctx.stroke();
    } else if (item.type === 'rafa') {
      // Llave "RAFA" (Golden Master Wrench)
      ctx.rotate(-0.6 + Math.sin(time * 4) * 0.2);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 2;
      // Handle
      roundRect(ctx, -4, -14, 8, 28, 3);
      ctx.fill();
      ctx.stroke();
      // Top jaw
      ctx.beginPath();
      ctx.arc(0, -14, 8, 0.35 * Math.PI, 2.65 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-3.5, -22, 7, 8);
      // Star sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Small crisp tag below item so players immediately recognize it at high speed
    const labels = {
      fuel: 'GAS',
      oil: 'ACEITE',
      chain: 'CADENA',
      piston: 'PISTÓN',
      rafa: 'RAFA!'
    };
    ctx.save();
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    const text = labels[item.type] || '';
    const tw = ctx.measureText(text).width + 8;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, screenX - tw / 2, y + 18, tw, 13, 4);
    ctx.fill();
    ctx.fillStyle = item.type === 'rafa' ? '#fde047' : '#f8fafc';
    ctx.fillText(text, screenX, y + 27.5);
    ctx.restore();
  }

  // Draw a motorcycle (player or rival)
  function drawBike(ctx, bike, screenX, laneY, options = {}) {
    const {
      isPlayer = true,
      color = '#ef4444',
      helmetColor = '#ffffff',
      wheelSpin = 0,
      isNight = false,
      isTurbo = false,
      crashed = false,
      crashTimer = 0,
      lowFuel = false,
      time = 0
    } = options;

    const altitude = bike.z || 0;
    const drawY = laneY - altitude;

    // Ground shadow scales down as bike jumps higher
    const shadowScale = Math.max(0.42, 1 - altitude / 190);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(screenX, laneY + 13, 30 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(screenX, drawY);

    // Night headlight beam (player only)
    if (isPlayer && isNight && !crashed) {
      ctx.save();
      ctx.rotate(bike.pitch || 0);
      const beam = ctx.createLinearGradient(22, -16, 260, -16);
      beam.addColorStop(0, 'rgba(254, 249, 195, 0.52)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(22, -18);
      ctx.lineTo(260, -68);
      ctx.lineTo(260, 38);
      ctx.lineTo(22, -10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Apply pitch (wheelie or mid-air tilt) or crash tumble
    if (crashed) {
      const bounce = Math.abs(Math.sin(crashTimer * 12)) * 10;
      ctx.translate(0, -bounce);
      ctx.rotate(Math.sin(crashTimer * 14) * 1.15);
    } else {
      ctx.rotate(bike.pitch || 0);
    }

    // Turbo exhaust flame
    if (isTurbo && !crashed) {
      const flameLen = 14 + Math.random() * 14;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-29, -4);
      ctx.lineTo(-29 - flameLen, -1);
      ctx.lineTo(-29, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-29, -2);
      ctx.lineTo(-29 - flameLen * 0.55, -1);
      ctx.lineTo(-29, 1.5);
      ctx.closePath();
      ctx.fill();
    }

    // Helper for spoked wheel
    const drawWheel = (wx, wy) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(wheelSpin);
      // Tire
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      // Rim
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      // Spokes
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -7, Math.sin(a) * -7);
        ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7);
        ctx.stroke();
      }
      // Hub
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Rear & Front Wheels
    drawWheel(-19, 2);
    drawWheel(20, 2);

    // Exhaust muffler
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -3);
    ctx.lineTo(-28, -6);
    ctx.lineTo(-28, 0);
    ctx.lineTo(-8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Swingarm & Chain guard
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-19, 2);
    ctx.lineTo(-4, -2);
    ctx.stroke();

    // Engine Block
    ctx.fillStyle = '#475569';
    roundRect(ctx, -9, -11, 17, 13, 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Cooling fins
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, -8); ctx.lineTo(6, -8);
    ctx.moveTo(-7, -5); ctx.lineTo(6, -5);
    ctx.stroke();

    // Front Fork
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(20, 2);
    ctx.lineTo(10, -23);
    ctx.stroke();

    // Motorcycle Frame & Tank
    ctx.fillStyle = color;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -11);
    ctx.lineTo(-5, -13);
    ctx.lineTo(3, -20);
    ctx.lineTo(15, -19);
    ctx.lineTo(12, -11);
    ctx.lineTo(-17, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Racing number plate & headlight
    ctx.fillStyle = '#facc15';
    ctx.fillRect(11, -22, 6, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(16, -20, 4, 5);

    // Seat
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, -16, -15, 16, 5, 2);
    ctx.fill();

    // Rider!
    // Boot & Leg
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(-9, -14);
    ctx.lineTo(-1, -12);
    ctx.lineTo(-3, -1);
    ctx.lineTo(-9, -1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-8, -2, 8, 4);

    // Jacket / Torso leaning forward
    ctx.fillStyle = isPlayer ? '#dc2626' : '#0f766e';
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(-5, -31);
    ctx.lineTo(5, -29);
    ctx.lineTo(-2, -13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // White stripe on player's jacket
    if (isPlayer) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.lineTo(-2, -28);
      ctx.stroke();
    }

    // Arm gripping handlebars
    ctx.strokeStyle = isPlayer ? '#ef4444' : '#14b8a6';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1, -27);
    ctx.lineTo(10, -22);
    ctx.stroke();

    // Helmet
    ctx.fillStyle = helmetColor;
    ctx.beginPath();
    ctx.arc(0, -36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Visor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(2, -39);
    ctx.lineTo(10, -37);
    ctx.lineTo(9, -32);
    ctx.lineTo(2, -33);
    ctx.closePath();
    ctx.fill();
    // Helmet racing stripe
    ctx.fillStyle = color;
    ctx.fillRect(-7, -41, 10, 3);

    ctx.restore();

    // Low-fuel warning bubble above rider's head
    if (isPlayer && lowFuel && !crashed && Math.floor(time * 6) % 2 === 0) {
      ctx.save();
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, screenX - 14, drawY - 70, 28, 20, 6);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⛽!', screenX, drawY - 56);
      ctx.restore();
    }
  }

  return {
    drawBackground,
    drawTrack,
    drawWorkshopFinish,
    drawObstacle,
    drawItem,
    drawBike
  };
})();
