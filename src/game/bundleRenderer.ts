import { ShooterBundle } from './types';

export interface RenderBundleOptions {
  r: number;
  timeElapsed: number;
  hurtFlash?: boolean;
  windBoostActive?: boolean;
  dashCritActive?: boolean;
  moveFactor?: number;
}

/**
 * Renders the rotated shooter body for any of the 230 character bundles.
 * Caller handles ctx.translate(x, y), ctx.rotate(angle), and ctx.scale(squashX, squashY).
 */
export function drawBundleCharacterBody(
  ctx: CanvasRenderingContext2D,
  bundle: ShooterBundle,
  opts: RenderBundleOptions
): void {
  const {
    r,
    timeElapsed,
    hurtFlash = false,
    windBoostActive = false,
    dashCritActive = false,
    moveFactor = 0,
  } = opts;

  const hull = hurtFlash ? '#FDE68A' : bundle.hullColor;
  const trim = windBoostActive ? '#5EEAD4' : hurtFlash ? '#FFFFFF' : bundle.trimColor;
  const core = hurtFlash ? '#FEF08A' : bundle.coreColor;
  const accent = hurtFlash ? '#FCA5A5' : bundle.accentColor;
  const cv = bundle.crestVariant % 8;

  switch (bundle.shape) {
    case 'dragon_colossus': {
      const flap = Math.sin(timeElapsed * 5.2) * (r * 0.08);
      // Giant dragon wing membranes
      for (const side of [-1, 1]) {
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.28, side * (r * 0.25));
        ctx.lineTo(-r * 0.15, side * (r * 1.48 + flap));
        ctx.lineTo(-r * 0.95, side * (r * 1.32));
        ctx.lineTo(-r * 0.72, side * (r * 0.65));
        ctx.lineTo(-r * 1.08, side * (r * 0.42));
        ctx.lineTo(-r * 0.52, side * (r * 0.2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wing bone spine & ember membrane
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(r * 0.1, side * (r * 0.3));
        ctx.lineTo(-r * 0.22, side * (r * 1.15 + flap * 0.6));
        ctx.lineTo(-r * 0.66, side * (r * 0.78));
        ctx.closePath();
        ctx.fill();
      }

      // Swept dragon horns
      for (const side of [-1, 1]) {
        ctx.fillStyle = trim;
        ctx.beginPath();
        ctx.moveTo(-r * 0.1, side * (r * 0.34));
        ctx.lineTo(-r * (1.05 + (cv % 3) * 0.12), side * (r * 0.78));
        ctx.lineTo(-r * 0.42, side * (r * 0.14));
        ctx.closePath();
        ctx.fill();
      }

      // Armored horned dragon skull & fanged snout
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.32, 0);
      ctx.lineTo(r * 0.68, -r * 0.46);
      ctx.lineTo(-r * 0.45, -r * 0.54);
      ctx.lineTo(-r * 0.95, 0);
      ctx.lineTo(-r * 0.45, r * 0.54);
      ctx.lineTo(r * 0.68, r * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing breath core + slit eyes
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.25, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(r * 0.55, -r * 0.22, r * 0.14, r * 0.06, -0.35, 0, Math.PI * 2);
      ctx.ellipse(r * 0.55, r * 0.22, r * 0.14, r * 0.06, 0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hydra_maw': {
      // Three menacing forward serpent/hydra heads
      const headOffsets = [-0.56, 0, 0.56];
      for (let h = 0; h < headOffsets.length; h++) {
        const hy = headOffsets[h] * r;
        const reach = h === 1 ? r * 1.32 : r * 1.08;
        const sway = Math.sin(timeElapsed * 4.5 + h * 1.4) * (r * 0.06);
        ctx.fillStyle = h === 1 ? hull : accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, hy * 0.5);
        ctx.quadraticCurveTo(r * 0.45, hy + sway, reach, hy * 0.95 + sway);
        ctx.lineTo(reach - r * 0.35, hy * 0.95 + r * 0.22 + sway);
        ctx.lineTo(-r * 0.2, hy * 0.5 + r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fang eye glow
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(reach - r * 0.24, hy * 0.92 + sway, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Scaled hydra body core
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-r * 0.18, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.14, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'black_hole': {
      // Swirling accretion disc rings
      ctx.save();
      ctx.rotate(timeElapsed * 2.2);
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.32, r * 0.56, 0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = core;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.24, r * 0.5, -0.75, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Gravity flare spikes
      const spikes = 4 + (cv % 3) * 2;
      ctx.fillStyle = accent;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2 - timeElapsed * 0.9;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(r * 1.15, 0);
        ctx.lineTo(r * 0.65, -r * 0.14);
        ctx.lineTo(r * 0.65, r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Pitch-black singularity event horizon
      ctx.fillStyle = '#030712';
      ctx.strokeStyle = core;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'octa_spider': {
      // 8 articulated cyber-arachnid legs
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.12);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const step = Math.sin(timeElapsed * 10) * (r * 0.1) * moveFactor;
      for (const side of [-1, 1]) {
        for (let leg = 0; leg < 4; leg++) {
          const baseAng = side * (0.42 + leg * 0.52);
          const wobble = (leg % 2 === 0 ? 1 : -1) * step;
          const kx = Math.cos(baseAng) * (r * 0.95) + wobble;
          const ky = Math.sin(baseAng) * (r * 0.95);
          const tx = Math.cos(baseAng + side * 0.25) * (r * 1.34) + wobble;
          const ty = Math.sin(baseAng + side * 0.25) * (r * 1.34);
          ctx.beginPath();
          ctx.moveTo(Math.cos(baseAng) * (r * 0.48), Math.sin(baseAng) * (r * 0.48));
          ctx.lineTo(kx, ky);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      }

      // Hex arachnid carapace
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.82, r * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Multi-optic eye cluster
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.34, -r * 0.18, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.34, r * 0.18, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.5, 0, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'blade_wheel': {
      // High-speed spinning multi-tooth saw/chakram disc
      const teeth = 6 + (cv % 3) * 2;
      ctx.save();
      ctx.rotate(timeElapsed * 4.2);
      ctx.fillStyle = accent;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 1.24 : r * 0.72;
        const px = Math.cos(a + (i % 2 === 0 ? 0.16 : 0)) * rad;
        const py = Math.sin(a + (i % 2 === 0 ? 0.16 : 0)) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.14, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'eclipse_halo': {
      // Twin counter-rotating eclipse rings
      ctx.save();
      ctx.rotate(timeElapsed * 1.4);
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.14, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.14, Math.PI - 0.9, Math.PI + 0.9);
      ctx.stroke();
      ctx.restore();

      // Dark crescent moon hull
      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Radiant eclipse corona crescent
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.16, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.arc(-r * 0.06, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lightning_coil': {
      // Twin high-voltage Tesla capacitor spires
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.roundRect(-r * 0.35, side * (r * 0.56) - r * 0.18, r * 1.16, r * 0.36, 4);
        ctx.fill();
        ctx.stroke();

        // Sparking emitter bulb
        ctx.fillStyle = trim;
        ctx.beginPath();
        ctx.arc(r * 0.86, side * (r * 0.56), r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      // Jagged electric arc connecting twin emitters
      const jitter = Math.sin(timeElapsed * 28) * (r * 0.12);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(r * 0.86, -r * 0.56);
      ctx.lineTo(r * 1.08 + jitter, 0);
      ctx.lineTo(r * 0.86, r * 0.56);
      ctx.stroke();

      // Central generator core
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(-r * 0.08, 0, r * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.04, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crystal_titan': {
      // Towering jagged mineral shoulder crystals
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(r * 0.2, side * (r * 0.52));
        ctx.lineTo(r * 0.72, side * (r * 1.24));
        ctx.lineTo(-r * 0.28, side * (r * 1.38));
        ctx.lineTo(-r * 0.78, side * (r * 0.66));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Heavy hexagonal crystal colossus torso
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(r * 1.24, 0);
      ctx.lineTo(r * 0.42, -r * 0.84);
      ctx.lineTo(-r * 0.68, -r * 0.72);
      ctx.lineTo(-r * 0.96, 0);
      ctx.lineTo(-r * 0.68, r * 0.72);
      ctx.lineTo(r * 0.42, r * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Faceted prism heart
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(r * 0.68, 0);
      ctx.lineTo(0, -r * 0.42);
      ctx.lineTo(-r * 0.46, 0);
      ctx.lineTo(0, r * 0.42);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'twin_wings': {
      const span = r * (1.4 + (cv % 4) * 0.06);
      // Swept layered wings
      for (const side of [-1, 1]) {
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(r * 0.3, side * (r * 0.25));
        ctx.lineTo(-r * 0.45, side * span);
        ctx.lineTo(-r * 1.02, side * (span * 0.72));
        ctx.lineTo(-r * 0.55, side * (r * 0.22));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner accent plume
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(0, side * (r * 0.34));
        ctx.lineTo(-r * 0.42, side * (span * 0.68));
        ctx.lineTo(-r * 0.72, side * (r * 0.35));
        ctx.closePath();
        ctx.fill();
      }
      // Sleek arrow fuselage
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.lineTo(-r * 0.4, -r * 0.56);
      ctx.lineTo(-r * 0.78, 0);
      ctx.lineTo(-r * 0.4, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.14, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dreadnought': {
      // Heavy octagonal armored fortress hull
      const sides = 8;
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.6, r * 0.14);
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
        const rad = r * (i % 2 === 0 ? 1.06 : 0.96);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Single or twin heavy cannon barrels depending on crestVariant
      ctx.fillStyle = accent;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.8;
      if (cv % 2 === 1) {
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.roundRect(r * 0.22, side * (r * 0.28) - r * 0.14, r * 0.9, r * 0.28, 3);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.roundRect(r * 0.3, -r * 0.24, r * 0.85, r * 0.48, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Armored core ring
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.05, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(-r * 0.05, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'demon_titan': {
      const pulse = 0.5 + 0.5 * Math.sin(timeElapsed * 5);
      // Curved sweeping Demon Horns
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(r * 0.12, side * (r * 0.62));
        ctx.quadraticCurveTo(
          r * (0.48 + (cv % 4) * 0.08),
          side * (r * 1.48),
          r * (0.98 + (cv % 4) * 0.06),
          side * (r * 1.08)
        );
        ctx.quadraticCurveTo(
          r * 0.42,
          side * (r * 1.04),
          -r * 0.25,
          side * (r * 0.56)
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Jagged spiked demon carapace
      const spikes = 10 + (cv % 2) * 2;
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.6, r * 0.13);
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 1.12 : r * 0.84;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Molten reactor core
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.08, 0, r * (0.38 + pulse * 0.05), 0, Math.PI * 2);
      ctx.fill();

      // Fierce glowing eyes
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(r * 0.36, -r * 0.26, r * 0.16, r * 0.09, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.36, r * 0.26, r * 0.16, r * 0.09, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'abyss_overlord': {
      // Quad-horned abyss monster hull
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.9;
        // Primary horn
        ctx.beginPath();
        ctx.moveTo(r * 0.2, side * (r * 0.65));
        ctx.quadraticCurveTo(r * 0.72, side * (r * 1.45), r * 1.14, side * (r * 0.92));
        ctx.quadraticCurveTo(r * 0.56, side * (r * 0.96), -r * 0.1, side * (r * 0.55));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Secondary rear fang/horn
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, side * (r * 0.62));
        ctx.lineTo(-r * 0.95, side * (r * 1.12));
        ctx.lineTo(-r * 0.68, side * (r * 0.42));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = core;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(r * 0.42, -r * 0.24, r * 0.12, 0, Math.PI * 2);
      ctx.arc(r * 0.42, r * 0.24, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'prism_star': {
      const points = cv % 4 === 1 ? 4 : cv % 4 === 2 ? 8 : cv % 4 === 3 ? 5 : 6;
      ctx.save();
      ctx.rotate(timeElapsed * 0.65);
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 1.18 : r * 0.56;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Forward directional crystal facet
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(r * 0.85, 0);
      ctx.lineTo(0, -r * 0.34);
      ctx.lineTo(-r * 0.42, 0);
      ctx.lineTo(0, r * 0.34);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'void_ring': {
      // Segmented rotating orbital halo
      const segs = cv % 2 === 0 ? 3 : 4;
      ctx.save();
      ctx.rotate(timeElapsed * 1.8);
      ctx.strokeStyle = trim;
      ctx.lineWidth = 3.2;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.06, a, a + (segs === 3 ? 1.25 : 0.95));
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = hull;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.12, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'solar_crown': {
      // Radiant sun rays
      ctx.fillStyle = accent;
      const rays = 8 + (cv % 3) * 2;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + timeElapsed * 0.45;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(r * 1.22, 0);
        ctx.lineTo(r * 0.65, -r * 0.2);
        ctx.lineTo(r * 0.65, r * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'serpent_coil': {
      // Flared cobra hood + twin fang emitters
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 1.08, 0);
      ctx.quadraticCurveTo(r * 0.45, -r * 1.05, -r * 0.72, -r * 0.68);
      ctx.quadraticCurveTo(-r * 0.95, 0, -r * 0.72, r * 0.68);
      ctx.quadraticCurveTo(r * 0.45, r * 1.05, r * 1.08, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Forward twin fangs
      ctx.fillStyle = trim;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.62, side * (r * 0.22));
        ctx.lineTo(r * 1.26, side * (r * 0.18));
        ctx.lineTo(r * 0.68, side * (r * 0.42));
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.45, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'phoenix_crest': {
      // Swept-back fire plumes
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(r * 0.52, side * (r * 0.16));
        ctx.quadraticCurveTo(-r * 0.15, side * (r * 1.28), -r * 1.15, side * (r * 0.85));
        ctx.lineTo(-r * 0.6, side * (r * 0.2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Sharp avian head crest
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 1.24, 0);
      ctx.lineTo(-r * 0.35, -r * 0.5);
      ctx.lineTo(-r * 0.95, 0);
      ctx.lineTo(-r * 0.35, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.16, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mecha_gunner': {
      // Twin shoulder cannon pods
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-r * 0.25, side * (r * 0.56) - r * 0.2, r * 1.32, r * 0.4, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(r * 1.02, side * (r * 0.56), r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      // Armored chassis
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.roundRect(-r * 0.72, -r * 0.62, r * 1.44, r * 1.24, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.08, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crystal_spire': {
      // Orbiting crystal shards
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r * 0.45, side * (r * 0.72));
        ctx.lineTo(-r * 0.2, side * (r * 1.12));
        ctx.lineTo(-r * 0.55, side * (r * 0.65));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Faceted diamond hull
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(r * 1.28, 0);
      ctx.lineTo(0, -r * 0.72);
      ctx.lineTo(-r * 0.92, 0);
      ctx.lineTo(0, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(r * 0.68, 0);
      ctx.lineTo(0, -r * 0.34);
      ctx.lineTo(-r * 0.45, 0);
      ctx.lineTo(0, r * 0.34);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'phantom_blade': {
      // Twin forward crescent scythe blades
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, side * (r * 0.35));
        ctx.quadraticCurveTo(r * 0.35, side * (r * 1.26), r * 1.22, side * (r * 0.42));
        ctx.quadraticCurveTo(r * 0.45, side * (r * 0.75), -r * 0.45, side * (r * 0.2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.16, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lotus_avatar': {
      const petals = cv >= 4 ? 10 : 8;
      // Rotating sacred lotus
      ctx.save();
      ctx.rotate(timeElapsed * 0.45);
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i / petals) * Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? accent : hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(r * 0.56, 0, r * 0.52, r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.fillStyle = core;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'rail_sentinel': {
      // Sleek forward twin-rail lance barrel
      ctx.fillStyle = accent;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.8;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.roundRect(r * 0.05, side * (r * 0.26) - r * 0.11, r * 1.32, r * 0.22, 2);
        ctx.fill();
        ctx.stroke();
      }
      // Stabilizer wings
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, 0);
      ctx.lineTo(-r * 0.48, -r * 0.92);
      ctx.lineTo(-r * 0.78, 0);
      ctx.lineTo(-r * 0.48, r * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.06, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'storm_trident': {
      // Three electrified forward prongs
      ctx.strokeStyle = trim;
      ctx.fillStyle = accent;
      ctx.lineWidth = 2.0;
      for (const py of [-r * 0.54, 0, r * 0.54]) {
        const len = py === 0 ? r * 1.34 : r * 1.06;
        ctx.beginPath();
        ctx.moveTo(r * 0.15, py - r * 0.12);
        ctx.lineTo(len, py);
        ctx.lineTo(r * 0.15, py + r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(-r * 0.12, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.06, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dragon_maw': {
      const flap = Math.sin(timeElapsed * 5.6) * (r * 0.08);
      // Swept crimson dragon wings
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(r * 0.12, side * (r * 0.36));
        ctx.lineTo(-r * 0.25, side * (r * 1.44 + flap));
        ctx.lineTo(-r * 1.05, side * (r * 1.15));
        ctx.lineTo(-r * 0.65, side * (r * 0.42));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Swept dragon horns
        ctx.fillStyle = trim;
        ctx.beginPath();
        ctx.moveTo(r * 0.05, side * (r * 0.38));
        ctx.quadraticCurveTo(-r * 0.45, side * (r * 0.96), -r * 1.12, side * (r * 0.88));
        ctx.lineTo(-r * 0.48, side * (r * 0.24));
        ctx.closePath();
        ctx.fill();
      }
      // Armored snout + fanged jaws
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(r * 1.36, 0);
      ctx.lineTo(r * 0.58, -r * 0.56);
      ctx.lineTo(-r * 0.62, -r * 0.62);
      ctx.lineTo(-r * 1.0, 0);
      ctx.lineTo(-r * 0.62, r * 0.62);
      ctx.lineTo(r * 0.58, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.24, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(r * 0.62, -r * 0.24, r * 0.16, r * 0.07, -0.32, 0, Math.PI * 2);
      ctx.ellipse(r * 0.62, r * 0.24, r * 0.16, r * 0.07, 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hydra_crown': {
      // Three armored hydra heads with tri-core crest
      for (const h of [-1, 0, 1]) {
        const hy = h * r * 0.58;
        const reach = h === 0 ? r * 1.36 : r * 1.1;
        const sway = Math.sin(timeElapsed * 4.8 + h * 1.5) * (r * 0.06);
        ctx.fillStyle = h === 0 ? hull : accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(-r * 0.32, hy * 0.36);
        ctx.quadraticCurveTo(r * 0.36, hy + sway, reach, hy * 0.85 + sway);
        ctx.lineTo(reach - r * 0.34, hy * 0.9 + sway + (h >= 0 ? r * 0.2 : -r * 0.2));
        ctx.lineTo(-r * 0.32, hy * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(reach - r * 0.24, hy * 0.82 + sway, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-r * 0.2, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.16, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'solar_maw': {
      // Rotating 10-blade solar crown + prow cannon jaws
      ctx.save();
      ctx.rotate(timeElapsed * 0.85);
      ctx.fillStyle = accent;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.rotate((i / 10) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(r * 1.28, 0);
        ctx.lineTo(r * 0.7, -r * 0.18);
        ctx.lineTo(r * 0.7, r * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(r * 1.24, 0);
      ctx.lineTo(r * 0.36, -r * 0.74);
      ctx.lineTo(-r * 0.76, -r * 0.66);
      ctx.lineTo(-r * 0.94, 0);
      ctx.lineTo(-r * 0.76, r * 0.66);
      ctx.lineTo(r * 0.36, r * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r * 0.16, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'wyvern_wings': {
      const beat = Math.sin(timeElapsed * 6.4) * (r * 0.1);
      // Wide swept feathered wyvern wings
      for (const side of [-1, 1]) {
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(r * 0.42, side * (r * 0.22));
        ctx.lineTo(-r * 0.1, side * (r * 1.56 + beat));
        ctx.lineTo(-r * 0.84, side * (r * 1.38 + beat * 0.6));
        ctx.lineTo(-r * 1.14, side * (r * 0.76));
        ctx.lineTo(-r * 0.52, side * (r * 0.26));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(r * 0.1, side * (r * 0.3));
        ctx.lineTo(-r * 0.22, side * (r * 1.12 + beat * 0.7));
        ctx.lineTo(-r * 0.76, side * (r * 0.68));
        ctx.closePath();
        ctx.fill();
      }
      // Razor wyvern beak prow
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(r * 1.32, 0);
      ctx.lineTo(-r * 0.32, -r * 0.5);
      ctx.lineTo(-r * 0.92, 0);
      ctx.lineTo(-r * 0.32, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'prism_maw': {
      // Orbiting faceted crystal shards + diamond star core
      ctx.save();
      ctx.rotate(timeElapsed * 1.6);
      ctx.fillStyle = accent;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.9;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(r * 1.32, 0);
        ctx.lineTo(r * 0.9, -r * 0.18);
        ctx.lineTo(r * 0.72, 0);
        ctx.lineTo(r * 0.9, r * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(-r * 0.88, 0);
      ctx.lineTo(0, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, 0);
      ctx.lineTo(0, -r * 0.38);
      ctx.lineTo(-r * 0.45, 0);
      ctx.lineTo(0, r * 0.38);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'void_predator': {
      // Twin curved predator mandibles + tilted rift halo
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(r * 0.08, side * (r * 0.56));
        ctx.quadraticCurveTo(r * 0.84, side * (r * 1.18), r * 1.38, side * (r * 0.32));
        ctx.quadraticCurveTo(r * 0.76, side * (r * 0.66), -r * 0.34, side * (r * 0.38));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-r * 0.08, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, 0, r * 0.52, r * 0.24, Math.sin(timeElapsed * 2.5) * 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.06, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cryo_fang': {
      // Jagged frost tusks + frozen hexagonal armor
      for (const side of [-1, 1]) {
        ctx.fillStyle = trim;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(r * 0.35, side * (r * 0.44));
        ctx.lineTo(r * 1.38, side * (r * 0.46));
        ctx.lineTo(r * 0.68, side * (r * 0.86));
        ctx.lineTo(-r * 0.45, side * (r * 0.72));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.05, 0);
      ctx.lineTo(r * 0.28, -r * 0.76);
      ctx.lineTo(-r * 0.78, -r * 0.62);
      ctx.lineTo(-r * 1.02, 0);
      ctx.lineTo(-r * 0.78, r * 0.62);
      ctx.lineTo(r * 0.28, r * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(r * 0.1, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'storm_serpent': {
      // Wide electric cobra hood + crackling brow lightning
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.18, 0);
      ctx.quadraticCurveTo(r * 0.56, -r * 1.18, -r * 0.68, -r * 0.84);
      ctx.quadraticCurveTo(-r * 0.98, 0, -r * 0.68, r * 0.84);
      ctx.quadraticCurveTo(r * 0.56, r * 1.18, r * 1.18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Twin Tesla fangs + arc spark
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(r * 0.45, side * (r * 0.28));
        ctx.lineTo(r * 1.32, side * (r * 0.22));
        ctx.lineTo(r * 0.52, side * (r * 0.56));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      const arcJitter = Math.sin(timeElapsed * 26) * (r * 0.09);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(r * 1.24, -r * 0.24);
      ctx.lineTo(r * 1.36 + arcJitter, 0);
      ctx.lineTo(r * 1.24, r * 0.24);
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cyber_maw': {
      // Twin mecha rail-jaws + saw-rotor core
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(r * 0.04, side * (r * 0.52) - r * 0.2, r * 1.24, r * 0.38, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(r * 1.18, side * (r * 0.52), r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.68, r * 1.48, r * 1.36, 8);
      ctx.fill();
      ctx.stroke();

      // Rotating saw ring inside mecha core
      ctx.save();
      ctx.rotate(timeElapsed * 8);
      ctx.strokeStyle = core;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-r * 0.04, 0, r * 0.42, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.04, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cosmic_beast': {
      // Astral constellation halo with orbiting star-moons + horned star beast
      ctx.save();
      ctx.rotate(timeElapsed * 1.4);
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.26, 0, Math.PI * 2);
      ctx.stroke();
      for (let m = 0; m < 4; m++) {
        const ma = (m / 4) * Math.PI * 2;
        ctx.fillStyle = m % 2 === 0 ? core : trim;
        ctx.beginPath();
        ctx.arc(Math.cos(ma) * (r * 1.26), Math.sin(ma) * (r * 1.26), r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(r * 0.18, side * (r * 0.5));
        ctx.lineTo(r * 0.96, side * (r * 1.05));
        ctx.lineTo(-r * 0.48, side * (r * 0.72));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 0.56 : r * 0.24;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'twin_head_bomber': {
      // #221 Aqua Twin-Head Sovereign: Sleek Hydro-Torpedo Hull + Split Rear Hydro-Fins + Dual Round Turret Heads
      const pulse = Math.sin(timeElapsed * 5.2) * (r * 0.04);
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.8, r * 0.065);
        ctx.beginPath();
        ctx.moveTo(r * 0.16, side * r * 0.44);
        ctx.lineTo(-r * 0.18, side * (r * 1.32));
        ctx.lineTo(-r * 1.05, side * (r * 0.85 + pulse));
        ctx.lineTo(-r * 0.64, side * r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Octagonal torpedo core
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.075);
      ctx.beginPath();
      ctx.roundRect(-r * 0.92, -r * 0.56, r * 1.24, r * 1.12, r * 0.34);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.3, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // 2 Forward Hydro-Torpedo Heads with bubble domes & glowing eyes
      for (const side of [-1, 1]) {
        const hy = side * r * 0.48;
        const bob = Math.sin(timeElapsed * 5.4 + side * 1.1) * (r * 0.035);
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.07);
        ctx.beginPath();
        ctx.roundRect(r * 0.12, hy - r * 0.22 + bob, r * 0.92, r * 0.44, r * 0.22);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.84, hy - r * 0.07 + bob, Math.max(2.2, r * 0.08), 0, Math.PI * 2);
        ctx.arc(r * 0.84, hy + r * 0.07 + bob, Math.max(2.2, r * 0.08), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bundle.dualToneColor ?? '#FEF08A';
        ctx.beginPath();
        ctx.arc(r * 0.88, hy - r * 0.07 + bob, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
        ctx.arc(r * 0.88, hy + r * 0.07 + bob, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_valkyrie': {
      // #222 Golden Twin-Head Valkyrie: Wide Swept Angelic Feathers + Diamond Shield Torso + Crested Helmet Heads
      const wingBeat = Math.sin(timeElapsed * 6.0) * (r * 0.09);
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.8, r * 0.065);
        ctx.beginPath();
        ctx.moveTo(r * 0.1, side * r * 0.36);
        ctx.lineTo(r * 0.32, side * (r * 1.48 + wingBeat));
        ctx.lineTo(-r * 0.38, side * (r * 1.32 + wingBeat * 0.6));
        ctx.lineTo(-r * 0.96, side * r * 0.94);
        ctx.lineTo(-r * 0.56, side * r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Diamond fuselage
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(r * 0.34, 0);
      ctx.lineTo(-r * 0.25, -r * 0.62);
      ctx.lineTo(-r * 0.94, 0);
      ctx.lineTo(-r * 0.25, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(r * 0.06, 0);
      ctx.lineTo(-r * 0.28, -r * 0.26);
      ctx.lineTo(-r * 0.62, 0);
      ctx.lineTo(-r * 0.28, r * 0.26);
      ctx.closePath();
      ctx.fill();

      // 2 Plumed Helmet Heads angled forward
      for (const side of [-1, 1]) {
        const hy = side * r * 0.5;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.9, r * 0.068);
        ctx.beginPath();
        ctx.moveTo(r * 1.18, hy);
        ctx.lineTo(r * 0.58, hy - side * r * 0.26);
        ctx.lineTo(r * 0.08, hy - side * r * 0.14);
        ctx.lineTo(r * 0.24, hy + side * r * 0.34);
        ctx.lineTo(r * 0.8, hy + side * r * 0.26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.84, hy - r * 0.05, Math.max(2.1, r * 0.08), 0, Math.PI * 2);
        ctx.arc(r * 0.84, hy + r * 0.05, Math.max(2.1, r * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_emerald': {
      // #223 Emerald Twin-Head Hydra: Crystal Prism Plates + Long Serpent Necks + Sharp Hexagonal Crystal Heads
      for (const side of [-1, 1]) {
        ctx.fillStyle = core;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.8, r * 0.062);
        ctx.beginPath();
        ctx.moveTo(-r * 0.05, side * r * 0.35);
        ctx.lineTo(-r * 0.55, side * r * 1.38);
        ctx.lineTo(-r * 1.05, side * r * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Hexagonal crystal carapace
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.075);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rx = -r * 0.32 + Math.cos(a) * r * 0.58;
        const ry = Math.sin(a) * r * 0.58;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2 Long Neck Crystal Heads
      for (const side of [-1, 1]) {
        const hy = side * r * 0.52;
        const sway = Math.sin(timeElapsed * 5.8 + side * 1.4) * (r * 0.05);
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.7, r * 0.06);
        ctx.beginPath();
        ctx.moveTo(-r * 0.1, hy * 0.45);
        ctx.lineTo(r * 0.52, hy * 0.8 + sway);
        ctx.lineTo(r * 0.42, hy * 1.2 + sway);
        ctx.lineTo(-r * 0.2, hy * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.072);
        ctx.beginPath();
        ctx.moveTo(r * 1.28, hy + sway);
        ctx.lineTo(r * 0.78, hy - r * 0.26 + sway);
        ctx.lineTo(r * 0.38, hy + sway);
        ctx.lineTo(r * 0.78, hy + r * 0.26 + sway);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.9, hy - r * 0.07 + sway, Math.max(2.1, r * 0.08), 0, Math.PI * 2);
        ctx.arc(r * 0.9, hy + r * 0.07 + sway, Math.max(2.1, r * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_solar': {
      // #224 Solar Twin-Head Dawn: Sunburst Star Mantle + Molten Core + 2 Crowned Lion-Sun Heads
      ctx.fillStyle = accent;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(1.8, r * 0.065);
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + timeElapsed * 0.6;
        const rad = k % 2 === 0 ? r * 1.16 : r * 0.76;
        const px = -r * 0.22 + Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.075);
      ctx.beginPath();
      ctx.arc(-r * 0.22, 0, r * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(-r * 0.22, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();

      for (const side of [-1, 1]) {
        const hy = side * r * 0.48;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.072);
        ctx.beginPath();
        ctx.arc(r * 0.76, hy, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Twin sun-crown spikes on each head
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.moveTo(r * 0.96, hy - r * 0.16);
        ctx.lineTo(r * 1.32, hy - r * 0.26);
        ctx.lineTo(r * 1.06, hy);
        ctx.lineTo(r * 1.32, hy + r * 0.26);
        ctx.lineTo(r * 0.96, hy + r * 0.16);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.88, hy - r * 0.08, Math.max(2.1, r * 0.08), 0, Math.PI * 2);
        ctx.arc(r * 0.88, hy + r * 0.08, Math.max(2.1, r * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_aurora': {
      // #225 Aurora Twin-Head Comet: Forward-Swept Crescent Delta Wings + Streamlined Fuselage + 2 Needle-Nose Jet Heads
      const wingShift = Math.sin(timeElapsed * 7.2) * (r * 0.05);
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.8, r * 0.065);
        ctx.beginPath();
        ctx.moveTo(r * 0.2, side * r * 0.28);
        ctx.lineTo(r * 0.72, side * (r * 1.36 + wingShift));
        ctx.lineTo(-r * 0.32, side * (r * 1.12));
        ctx.lineTo(-r * 1.02, side * r * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Teardrop hull
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(r * 0.42, 0);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.68, -r * 1.05, 0);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.68, r * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2 Sleek Arrowhead Jet Heads
      for (const side of [-1, 1]) {
        const hy = side * r * 0.44;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.9, r * 0.068);
        ctx.beginPath();
        ctx.moveTo(r * 1.34, hy);
        ctx.lineTo(r * 0.42, hy - r * 0.22);
        ctx.lineTo(r * 0.56, hy);
        ctx.lineTo(r * 0.42, hy + r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.96, hy, Math.max(2.3, r * 0.085), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(r * 0.98, hy, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_paladin': {
      // #226 Sapphire Twin-Head Paladin: Heavy Cross-Guard Shoulders + Twin Spear Prows + 2 Knight Visor Heads
      for (const side of [-1, 1]) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.8, r * 0.065);
        ctx.beginPath();
        ctx.roundRect(-r * 0.55, side * r * 0.65 - r * 0.22, r * 0.92, r * 0.44, 6);
        ctx.fill();
        ctx.stroke();
      }
      // Shield-shaped armored hull
      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.1, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(r * 0.36, -r * 0.42);
      ctx.lineTo(r * 0.36, r * 0.42);
      ctx.lineTo(-r * 0.45, r * 0.68);
      ctx.lineTo(-r * 0.96, 0);
      ctx.lineTo(-r * 0.45, -r * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2 Armored Knight-Visor Heads
      for (const side of [-1, 1]) {
        const hy = side * r * 0.46;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.07);
        ctx.beginPath();
        ctx.moveTo(r * 1.24, hy);
        ctx.lineTo(r * 0.88, hy - r * 0.24);
        ctx.lineTo(r * 0.3, hy - r * 0.24);
        ctx.lineTo(r * 0.3, hy + r * 0.24);
        ctx.lineTo(r * 0.88, hy + r * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing knight visor slit
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.roundRect(r * 0.72, hy - r * 0.12, r * 0.28, r * 0.24, 3);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.9, hy, Math.max(1.8, r * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_seraph': {
      // #227 Pearl Twin-Head Seraph: Celestial Back Halo Ring + Layered Feathers + 2 Crowned Angel Heads
      ctx.save();
      ctx.rotate(timeElapsed * 1.3);
      ctx.strokeStyle = core;
      ctx.lineWidth = Math.max(2.2, r * 0.08);
      ctx.beginPath();
      ctx.arc(-r * 0.22, 0, r * 1.02, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (const side of [-1, 1]) {
        ctx.fillStyle = trim;
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(1.7, r * 0.06);
        ctx.beginPath();
        ctx.moveTo(0, side * r * 0.42);
        ctx.bezierCurveTo(r * 0.28, side * r * 1.35, -r * 0.55, side * r * 1.48, -r * 0.98, side * r * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.072);
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, 0, r * 0.58, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 2 Halos & Pearl Seraph Heads
      for (const side of [-1, 1]) {
        const hy = side * r * 0.46;
        ctx.strokeStyle = core;
        ctx.lineWidth = Math.max(1.6, r * 0.055);
        ctx.beginPath();
        ctx.arc(r * 0.68, hy, r * 0.34, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();

        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.072);
        ctx.beginPath();
        ctx.arc(r * 0.78, hy, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.88, hy - r * 0.07, Math.max(2.0, r * 0.075), 0, Math.PI * 2);
        ctx.arc(r * 0.88, hy + r * 0.07, Math.max(2.0, r * 0.075), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_cyclone': {
      // #228 Mint Twin-Head Gale: Twin Side-Mounted Spinning Wind Rotors + Twin Concave Air-Foil Heads
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(-r * 0.16, side * r * 1.02);
        ctx.rotate(timeElapsed * 7.0 * side);
        ctx.strokeStyle = trim;
        ctx.fillStyle = accent;
        ctx.lineWidth = Math.max(1.6, r * 0.055);
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.ellipse(r * 0.22, 0, r * 0.26, r * 0.09, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.0, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(r * 0.36, -r * 0.52);
      ctx.lineTo(-r * 0.86, -r * 0.42);
      ctx.lineTo(-r * 0.56, 0);
      ctx.lineTo(-r * 0.86, r * 0.42);
      ctx.lineTo(r * 0.36, r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2 Curved Crescent Air-Foil Heads
      for (const side of [-1, 1]) {
        const hy = side * r * 0.45;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.9, r * 0.068);
        ctx.beginPath();
        ctx.ellipse(r * 0.78, hy, r * 0.42, r * 0.22, side * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(r * 0.94, hy, Math.max(2.4, r * 0.095), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.96, hy, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_fortress': {
      // #229 Amber Twin-Head Sentinel: Heavy Bastion Side Treads + Broad Hull + 2 Boxed Siege-Turret Heads
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(2.0, r * 0.07);
        ctx.beginPath();
        ctx.roundRect(-r * 0.95, side * r * 0.74 - r * 0.24, r * 1.18, r * 0.48, 5);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = hull;
      ctx.strokeStyle = trim;
      ctx.lineWidth = Math.max(2.2, r * 0.08);
      ctx.beginPath();
      ctx.roundRect(-r * 0.78, -r * 0.64, r * 1.12, r * 1.28, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.roundRect(-r * 0.48, -r * 0.34, r * 0.52, r * 0.68, 4);
      ctx.fill();

      // 2 Boxy Armored Turret Heads with heavy front optics
      for (const side of [-1, 1]) {
        const hy = side * r * 0.46;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.072);
        ctx.beginPath();
        ctx.roundRect(r * 0.28, hy - r * 0.24, r * 0.76, r * 0.48, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.88, hy - r * 0.08, Math.max(2.2, r * 0.08), 0, Math.PI * 2);
        ctx.arc(r * 0.88, hy + r * 0.08, Math.max(2.2, r * 0.08), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(r * 0.9, hy - r * 0.08, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
        ctx.arc(r * 0.9, hy + r * 0.08, Math.max(1.2, r * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'twin_head_zenith': {
      // #230 Celestial Twin-Head Zenith: Cosmic 4-Orb Orbital Ring + Dual Swept Star-Wings + 2 Radiant Dragon-Crown Heads
      ctx.save();
      ctx.translate(-r * 0.16, 0);
      ctx.rotate(timeElapsed * 2.2);
      ctx.strokeStyle = core;
      ctx.lineWidth = Math.max(1.6, r * 0.055);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.16, 0, Math.PI * 2);
      ctx.stroke();
      for (let m = 0; m < 4; m++) {
        const ma = (m / 4) * Math.PI * 2;
        ctx.fillStyle = m % 2 === 0 ? core : accent;
        ctx.beginPath();
        ctx.arc(Math.cos(ma) * r * 1.16, Math.sin(ma) * r * 1.16, Math.max(2.4, r * 0.11), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      for (const side of [-1, 1]) {
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.9, r * 0.068);
        ctx.beginPath();
        ctx.moveTo(r * 0.34, side * r * 0.34);
        ctx.lineTo(r * 0.02, side * r * 1.44);
        ctx.lineTo(-r * 0.56, side * r * 0.96);
        ctx.lineTo(-r * 1.08, side * r * 1.18);
        ctx.lineTo(-r * 0.72, side * r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 2 Celestial Crowned Dragon-Star Heads
      for (const side of [-1, 1]) {
        const hy = side * r * 0.48;
        ctx.fillStyle = hull;
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2.0, r * 0.072);
        ctx.beginPath();
        ctx.moveTo(r * 1.32, hy);
        ctx.lineTo(r * 0.84, hy - r * 0.28);
        ctx.lineTo(r * 0.28, hy - r * 0.2);
        ctx.lineTo(r * 0.28, hy + r * 0.2);
        ctx.lineTo(r * 0.84, hy + r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.moveTo(r * 0.62, hy);
        ctx.lineTo(r * 0.34, hy + side * r * 0.36);
        ctx.lineTo(r * 0.84, hy + side * r * 0.22);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.94, hy - r * 0.07, Math.max(2.2, r * 0.085), 0, Math.PI * 2);
        ctx.arc(r * 0.94, hy + r * 0.07, Math.max(2.2, r * 0.085), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'lantern_cloak':
    default: {
      // Classic Traveler cloak body + shoulder shawl + radiant brass lantern held forward
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-1.5, 0, r * 0.64, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(1.5, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      const lanternBob = Math.sin(timeElapsed * 14) * 1.8 * moveFactor;
      const lx = r + 4;
      const ly = 5 + lanternBob;

      ctx.fillStyle = dashCritActive ? 'rgba(253, 224, 71, 0.38)' : 'rgba(245, 158, 11, 0.24)';
      ctx.beginPath();
      ctx.arc(lx, ly, dashCritActive ? 13 : 10.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(lx, ly, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(lx, ly, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(lx + 0.6, ly - 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Semi-realistic metallic/armored volumetric depth overlay (zero allocations, sharp at 60 FPS)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = Math.max(1.1, r * 0.085);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, r * 0.78), -Math.PI * 0.85, -Math.PI * 0.12);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(2, 6, 23, 0.34)';
  ctx.lineWidth = Math.max(1.1, r * 0.09);
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, r * 0.82), Math.PI * 0.12, Math.PI * 0.85);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.arc(r * 0.24, -r * 0.2, Math.max(1.2, r * 0.11), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distinct 5-Tier Visual Silhouettes so 50x (2-Head Twin Bomber), 30x (Very Large Siege Behemoth),
  // 25x (Large Angular Delta Interceptor), 20x (Medium Compact Agile Core), and 10x (Nimble Light Aero-Skiff) never match.
  const isTier5 = bundle.powerTier === 50 || bundle.tier === 5;
  const isTier1 = !isTier5 && Boolean(bundle.featured || bundle.powerTier === 30 || bundle.tier === 1);
  const isTier2 = !isTier5 && !isTier1 && (bundle.powerTier === 25 || bundle.tier === 2);
  const isTier4 = !isTier5 && !isTier1 && !isTier2 && (bundle.powerTier === 10 || bundle.tier === 4);

  if (isTier5) {
    // Tier 5 (#221–#230, 50x): Twin-Head Mega-Bomb Sovereign — Twin Heavy Bomb Launchers + Radiant Speed Aura
    const secondColor = bundle.dualToneColor ?? '#FEF08A';
    const pulse = 0.95 + Math.sin(timeElapsed * 6.0) * 0.05;
    ctx.save();

    for (const side of [-1, 1]) {
      ctx.fillStyle = hull;
      ctx.strokeStyle = side === -1 ? trim : secondColor;
      ctx.lineWidth = Math.max(1.5, r * 0.072);
      ctx.beginPath();
      ctx.roundRect(-r * 0.14, side * (r * 0.92) - r * 0.18, r * 1.06, r * 0.36, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = side === -1 ? core : secondColor;
      ctx.beginPath();
      ctx.arc(r * 0.86, side * (r * 0.92), r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp heroic speed-chevron halo behind twin heads
    ctx.strokeStyle = secondColor;
    ctx.lineWidth = Math.max(1.8, r * 0.085);
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(-r * 0.2, 0, r * 1.24 * pulse, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  } else if (isTier1) {
    // Tier 1 (#001–#010, 30x): Colossal Sovereign Siege Behemoth — Twin Heavy Bomb-Mortar Pods, Wide Armor Pauldrons & Dual-Tone Sovereign Arc
    const secondColor = bundle.dualToneColor ?? trim;
    const pulse = 0.94 + Math.sin(timeElapsed * 5.0) * 0.06;
    ctx.save();

    // Twin Heavy Siege Bomb-Mortar Launchers flanking the hull (unique to 30x)
    for (const side of [-1, 1]) {
      ctx.fillStyle = hull;
      ctx.strokeStyle = side === -1 ? trim : secondColor;
      ctx.lineWidth = Math.max(1.5, r * 0.075);
      ctx.beginPath();
      ctx.roundRect(-r * 0.18, side * (r * 0.86) - r * 0.2, r * 1.18, r * 0.4, 4);
      ctx.fill();
      ctx.stroke();

      // Glowing dual-tone mortar muzzle
      ctx.fillStyle = side === -1 ? core : secondColor;
      ctx.beginPath();
      ctx.arc(r * 0.94, side * (r * 0.86), r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sweeping Sovereign Dual-Tone Split Energy Crown
    ctx.strokeStyle = core;
    ctx.lineWidth = Math.max(2.0, r * 0.105);
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28 * pulse, -Math.PI * 0.8, Math.PI * 0.06);
    ctx.stroke();

    ctx.strokeStyle = secondColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28 * pulse, Math.PI * 0.2, Math.PI * 1.06);
    ctx.stroke();

    // Bold Twin Armored Dread-Crown Wings
    ctx.globalAlpha = 0.96;
    for (const side of [-1, 1]) {
      ctx.fillStyle = side === -1 ? core : secondColor;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.1, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(r * 0.26, side * (r * 1.02));
      ctx.lineTo(-r * 0.48, side * (r * 1.44));
      ctx.lineTo(-r * 0.18, side * (r * 0.9));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (isTier2) {
    // Tier 2 (#011–#110, 25x): Large Angular Swept-Delta Interceptor — Sharp Diamond Shoulder Blades & Forward V-Chevron Bracket
    ctx.save();
    ctx.strokeStyle = trim;
    ctx.fillStyle = accent;
    ctx.lineWidth = Math.max(1.3, r * 0.09);

    // Swept Angular Diamond Wing-Blades (unique sharp polygon silhouette for 25x)
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(r * 0.68, side * (r * 0.66));
      ctx.lineTo(r * 0.06, side * (r * 1.32));
      ctx.lineTo(-r * 0.64, side * (r * 1.04));
      ctx.lineTo(-r * 0.28, side * (r * 0.72));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Sharp Forward V-Chevron Lance Bracket (never circular)
    ctx.strokeStyle = core;
    ctx.lineWidth = Math.max(1.45, r * 0.095);
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -r * 0.78);
    ctx.lineTo(r * 1.34, 0);
    ctx.lineTo(r * 0.72, r * 0.78);
    ctx.stroke();

    // Angular Crest Variation (0..7 strictly geometric chevrons/diamonds)
    ctx.fillStyle = core;
    ctx.strokeStyle = trim;
    ctx.lineWidth = Math.max(1.0, r * 0.075);
    if (cv % 4 === 0) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.42, side * (r * 0.42));
        ctx.lineTo(-r * 1.18, side * (r * 0.72));
        ctx.lineTo(-r * 0.78, side * (r * 0.14));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (cv % 4 === 1) {
      ctx.beginPath();
      ctx.moveTo(r * 0.56, 0);
      ctx.lineTo(r * 0.16, -r * 0.26);
      ctx.lineTo(-r * 0.14, 0);
      ctx.lineTo(r * 0.16, r * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (cv % 4 === 2) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.88, side * (r * 0.28));
        ctx.lineTo(r * 0.28, side * (r * 0.88));
        ctx.lineTo(r * 0.34, side * (r * 0.34));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, -r * 0.42);
      ctx.lineTo(-r * 1.24, 0);
      ctx.lineTo(-r * 0.86, r * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  } else if (isTier4) {
    // Tier 4 (#211–#220, 10x): Light Swift Aero-Skiff — Twin Forward Needle Whiskers & Swept Tail Stabilizers (distinct compact profile)
    ctx.save();
    ctx.strokeStyle = trim;
    ctx.fillStyle = core;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.1, r * 0.085);

    // Twin tapered forward needle-whisker antennae
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(r * 0.52, side * (r * 0.34));
      ctx.lineTo(r * 1.22, side * (r * 0.14));
      ctx.stroke();

      // Compact rear stabilizer tail-vanes
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, side * (r * 0.28));
      ctx.lineTo(-r * 1.06, side * (r * 0.62));
      ctx.lineTo(-r * 0.78, side * (r * 0.12));
      ctx.closePath();
      ctx.fill();
    }

    // Crisp luminous scout nose pip
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.56, 0, Math.max(1.4, r * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Tier 3 (#111–#210, 20x): Medium Compact Agile Core — Sleek Streamlined Profile with Tight Circular Pips (no wide wings or bomb-mortars)
    ctx.save();
    ctx.strokeStyle = trim;
    ctx.fillStyle = core;
    ctx.lineWidth = Math.max(0.95, r * 0.075);

    // Compact inner ring halo (tight to body)
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (cv % 4 === 0) {
      // Compact orbiting twin energy pearls
      for (let s = 0; s < 2; s++) {
        const oa = timeElapsed * 3.1 + s * Math.PI;
        ctx.beginPath();
        ctx.arc(Math.cos(oa) * (r * 0.96), Math.sin(oa) * (r * 0.96), r * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (cv % 4 === 1) {
      // Sleek inner core jewel ring
      ctx.beginPath();
      ctx.arc(r * 0.12, 0, r * 0.24, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cv % 4 === 2) {
      // Compact twin rear jet-pips
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(-r * 0.78, side * (r * 0.36), r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Crisp forward twin optic pips
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r * 0.44, -r * 0.18, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.44, r * 0.18, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
