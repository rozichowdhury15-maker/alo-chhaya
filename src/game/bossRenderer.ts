import { BossArchetype } from './bossArchetypes';

export interface BossRenderInput {
  r: number;
  aimAngle: number;
  phase: 1 | 2 | 3;
  shieldHp: number;
  state: 'chase' | 'telegraph' | 'attack' | 'recover';
  bossArchetype: BossArchetype;
}

export function drawUniqueBossBody(
  ctx: CanvasRenderingContext2D,
  e: BossRenderInput,
  timeElapsed: number
): void {
  const arch = e.bossArchetype;
  ctx.rotate(e.aimAngle);
  const pulse = 0.5 + 0.5 * Math.sin(timeElapsed * 5.2);
  const phaseBoost = e.phase === 3 ? 1.55 : e.phase === 2 ? 1.25 : 1.0;
  const accent = e.phase === 3 ? '#FEF08A' : arch.accentColor;
  const armor = arch.armorColor;
  const hull = arch.hullColor;
  const core = e.phase === 3 ? '#FFFFFF' : arch.coreColor;

  // Outer crisp warning ring (strictly zero blur)
  ctx.fillStyle = `${accent}24`;
  ctx.beginPath();
  ctx.arc(0, 0, e.r + 10 + pulse * 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = e.state === 'telegraph' ? '#FEF08A' : `${accent}AA`;
  ctx.lineWidth = e.phase === 3 ? 2.6 : 2.0;
  ctx.beginPath();
  ctx.arc(0, 0, e.r + 8, 0, Math.PI * 2);
  ctx.stroke();

  switch (arch.id) {
    case 'inferno_colossus': {
      // Sweeping obsidian magma horns
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#450A0A';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(e.r * 0.16, side * (e.r - 5));
        ctx.quadraticCurveTo(e.r * 0.54, side * (e.r + e.r * 0.36), e.r * 0.94, side * (e.r + e.r * 0.18));
        ctx.quadraticCurveTo(e.r * 0.44, side * (e.r + e.r * 0.12), -e.r * 0.18, side * (e.r - 10));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(e.r * 0.94, side * (e.r + e.r * 0.18), Math.max(4, e.r * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      // Rear triple magma exhaust vents
      for (const vOff of [-0.42, 0, 0.42]) {
        ctx.fillStyle = '#7C2D12';
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-e.r * 1.06, vOff * e.r - 7, e.r * 0.34, 14, 4);
        ctx.fill();
        ctx.stroke();
      }
      // Jagged volcanic carapace
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const spikes = 10;
      for (let k = 0; k < spikes * 2; k++) {
        const ang = (k / (spikes * 2)) * Math.PI * 2;
        const rad = k % 2 === 0 ? e.r + 7 : e.r - 5;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Molten furnace core + cracks
      ctx.fillStyle = armor;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-e.r * 0.06, 0, e.r * (0.28 + pulse * 0.04), 0, Math.PI * 2);
      ctx.fill();

      // Fierce ember eyes
      ctx.fillStyle = '#FEF08A';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(e.r * 0.36, side * e.r * 0.27, e.r * 0.15, e.r * 0.08, side * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cyber_prism': {
      // Twin laser cannons mounted on shoulders
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#082F49';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-e.r * 0.18, side * (e.r * 0.68) - 9, e.r * 1.16, 18, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.arc(e.r * 0.96, side * (e.r * 0.68), 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Octagonal Cyber Dreadnought chassis
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(ang) * e.r;
        const py = Math.sin(ang) * e.r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rotating HUD reticle ring
      ctx.save();
      ctx.rotate(timeElapsed * 1.8 * phaseBoost - e.aimAngle);
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2.6;
      for (let a = 0; a < 4; a++) {
        const sa = (a / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.r * 0.62, sa, sa + 0.8);
        ctx.stroke();
      }
      ctx.restore();

      // Glowing cyber scanner visor
      ctx.fillStyle = armor;
      ctx.beginPath();
      ctx.roundRect(e.r * 0.1, -e.r * 0.36, e.r * 0.48, e.r * 0.72, 6);
      ctx.fill();
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.roundRect(e.r * 0.24, -e.r * 0.26, e.r * 0.22, e.r * 0.52, 4);
      ctx.fill();
      break;
    }

    case 'frost_leviathan': {
      // Orbiting ice crystal diamonds
      ctx.save();
      ctx.rotate(timeElapsed * 1.5 * phaseBoost - e.aimAngle);
      ctx.fillStyle = '#BAE6FD';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const cx = Math.cos(ang) * (e.r + 7);
        const cy = Math.sin(ang) * (e.r + 7);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-8, 0);
        ctx.lineTo(0, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 6-Point Glacial Crown body
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const rad = k % 2 === 0 ? e.r + 6 : e.r * 0.76;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner crystal star
      ctx.fillStyle = armor;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(e.r * 0.42, 0);
      ctx.lineTo(0, e.r * 0.3);
      ctx.lineTo(-e.r * 0.32, 0);
      ctx.lineTo(0, -e.r * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'shadow_phantom': {
      // Swept tattered reaper wings / cloak fins
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#2E1065';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(e.r * 0.2, side * e.r * 0.4);
        ctx.quadraticCurveTo(-e.r * 0.35, side * (e.r + e.r * 0.46), -e.r * 1.12, side * (e.r * 0.78));
        ctx.lineTo(-e.r * 0.52, side * e.r * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crescent scythe blades forward
        ctx.strokeStyle = '#E879F9';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(e.r * 0.36, side * (e.r * 0.65), e.r * 0.48, side > 0 ? -0.4 : -Math.PI + 0.4, side > 0 ? 1.15 : Math.PI - 1.15);
        ctx.stroke();
      }
      // Sleek diamond-hood phantom core body
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(e.r * 1.04, 0);
      ctx.lineTo(0, e.r * 0.88);
      ctx.lineTo(-e.r * 0.92, 0);
      ctx.lineTo(0, -e.r * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Triple spectral eyes
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(e.r * 0.44, 0, Math.max(4.5, e.r * 0.1), 0, Math.PI * 2);
      ctx.arc(e.r * 0.25, -e.r * 0.26, Math.max(4, e.r * 0.085), 0, Math.PI * 2);
      ctx.arc(e.r * 0.25, e.r * 0.26, Math.max(4, e.r * 0.085), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'plasma_juggernaut': {
      // Heavy siege bastion shoulders
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#451A03';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-e.r * 0.55, side * (e.r * 0.52) - 13, e.r * 1.05, 26, 7);
        ctx.fill();
        ctx.stroke();
      }
      // Massive hexagonal siege fortress body
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const px = Math.cos(ang) * e.r;
        const py = Math.sin(ang) * e.r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden reactor core
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Heavy frontal Plasma Shield arc (especially prominent!)
      if (e.shieldHp > 0) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = Math.max(8, e.r * 0.17);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 10, -1.24, 1.24);
        ctx.stroke();
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 10, -1.12, 1.12);
        ctx.stroke();
      }
      break;
    }

    case 'toxic_hydra': {
      // Three protruding hydra heads
      for (const hAng of [-0.52, 0, 0.52]) {
        const hx = Math.cos(hAng) * (e.r * 0.96);
        const hy = Math.sin(hAng) * (e.r * 0.96);
        ctx.strokeStyle = armor;
        ctx.lineWidth = Math.max(8, e.r * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.r * 0.15, hAng * e.r * 0.45);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = '#064E3B';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(hx, hy, e.r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#BEF264';
        ctx.beginPath();
        ctx.arc(hx + Math.cos(hAng) * 5, hy + Math.sin(hAng) * 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Bio-armored central carapace + venom sacs
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#A3E635';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(-e.r * 0.28, side * e.r * 0.42, e.r * (0.19 + pulse * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'storm_archon': {
      // 4 rotating Tesla pylon coils
      ctx.save();
      ctx.rotate(timeElapsed * 2.1 * phaseBoost - e.aimAngle);
      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2;
        const px = Math.cos(ang) * (e.r + 8);
        const py = Math.sin(ang) * (e.r + 8);
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (e.r * 0.72), Math.sin(ang) * (e.r * 0.72));
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Star-crest storm frame
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      const pts = 8;
      for (let k = 0; k < pts * 2; k++) {
        const ang = (k / (pts * 2)) * Math.PI * 2;
        const rad = k % 2 === 0 ? e.r + 4 : e.r * 0.72;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thunderbolt eye & arc core
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(e.r * 0.14, 0, e.r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'abyssal_kraken': {
      // 8 curved sea-kraken tentacles radiating around body
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(5.5, e.r * 0.13);
      ctx.lineCap = 'round';
      for (let t = 0; t < 8; t++) {
        const baseA = (t / 8) * Math.PI * 2 + Math.sin(timeElapsed * 2.5 + t) * 0.12;
        const tipA = baseA + 0.35;
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA) * (e.r * 0.72), Math.sin(baseA) * (e.r * 0.72));
        ctx.quadraticCurveTo(
          Math.cos(baseA + 0.16) * (e.r * 1.15),
          Math.sin(baseA + 0.16) * (e.r * 1.15),
          Math.cos(tipA) * (e.r * 1.32),
          Math.sin(tipA) * (e.r * 1.32)
        );
        ctx.stroke();
      }
      // Nautilus dome hull
      ctx.fillStyle = hull;
      ctx.strokeStyle = '#2DD4BF';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing magenta-pink abyssal eye
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.ellipse(e.r * 0.24, 0, e.r * 0.28, e.r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#031920';
      ctx.beginPath();
      ctx.ellipse(e.r * 0.28, 0, e.r * 0.08, e.r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crimson_berserker': {
      // Counter-rotating circular steel buzzsaw rim
      ctx.save();
      ctx.rotate(-timeElapsed * 4.2 * phaseBoost - e.aimAngle);
      ctx.fillStyle = '#4C0519';
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const teeth = 14;
      for (let k = 0; k < teeth * 2; k++) {
        const ang = (k / (teeth * 2)) * Math.PI * 2;
        const rad = k % 2 === 0 ? e.r + 11 : e.r - 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Forward war-tusks
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#FDA4AF';
        ctx.beginPath();
        ctx.moveTo(e.r * 0.45, side * e.r * 0.35);
        ctx.lineTo(e.r * 1.18, side * e.r * 0.22);
        ctx.lineTo(e.r * 0.55, side * e.r * 0.12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(e.r * 0.18, -e.r * 0.2, 6.5, 0, Math.PI * 2);
      ctx.arc(e.r * 0.18, e.r * 0.2, 6.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'celestial_eclipse':
    default: {
      // Majestic Century Solar-Eclipse Sovereign: dual halos, imperial wings, 12-ray solar crown
      ctx.save();
      ctx.rotate(timeElapsed * 1.7 * phaseBoost - e.aimAngle);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3.8;
      for (let a = 0; a < 6; a++) {
        const sa = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 9, sa, sa + 0.65);
        ctx.stroke();
      }
      ctx.restore();

      for (const side of [-1, 1]) {
        ctx.fillStyle = '#3B0764';
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(e.r * 0.18, side * (e.r * 0.6));
        ctx.quadraticCurveTo(e.r * 0.4, side * (e.r + e.r * 0.44), -e.r * 0.85, side * (e.r + e.r * 0.28));
        ctx.lineTo(-e.r * 0.25, side * (e.r * 0.4));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 12-Ray Solar Eclipse Crest
      ctx.fillStyle = hull;
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      const rays = 12;
      for (let k = 0; k < rays * 2; k++) {
        const ang = (k / (rays * 2)) * Math.PI * 2;
        const rad = k % 2 === 0 ? e.r + 9 : e.r - 4;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eclipse Sun-Disc Core
      ctx.fillStyle = '#7C2D12';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(-e.r * 0.05, 0, e.r * (0.34 + pulse * 0.04), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F0418';
      ctx.beginPath();
      ctx.arc(e.r * 0.03, 0, e.r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Frontal plasma shield if any non-juggernaut boss has shield > 0 (e.g., Lv 20+)
  if (arch.id !== 'plasma_juggernaut' && e.shieldHp > 0) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(5.5, e.r * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 12, -1.05, 1.05);
    ctx.stroke();
  }
}
