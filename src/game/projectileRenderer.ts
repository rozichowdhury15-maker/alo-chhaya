import { ProjectileVisualStyle, ShooterBundle } from './types';

export function resolveBundleProjectileStyle(bundle: ShooterBundle): ProjectileVisualStyle {
  if (bundle.projectileStyle) return bundle.projectileStyle;
  if (bundle.boomerang || bundle.abilityType === 'boomerang_blade') return 'crescent_blade';
  if ((bundle.chainCount ?? 0) > 0 || bundle.abilityType === 'chain_lightning') return 'chain_arc';
  if ((bundle.vortexSpin ?? 0) !== 0 || bundle.abilityType === 'spiral_vortex' || bundle.abilityType === 'nova_10_ring') {
    return 'vortex_star';
  }
  if (bundle.homingTurnRate > 0 || bundle.abilityType === 'homing_seeker') return 'seeker_dart';
  if (bundle.pierceCount > 0 || bundle.abilityType === 'piercing_rail') return 'pierce_bolt';
  if (bundle.splashRadius > 0 || bundle.abilityType === 'heavy_cannon') return 'shock_orb';
  if (
    bundle.abilityType === 'rapid_twin' ||
    bundle.abilityType === 'scatter_volley' ||
    bundle.abilityType === 'quad_barrage' ||
    bundle.abilityType === 'spiral_wave'
  ) {
    return 'twin_needle';
  }
  return 'orb';
}

export interface DistinctProjectileDrawOpts {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  time: number;
  fromPlayer: boolean;
  style?: ProjectileVisualStyle;
  isBomb?: boolean;
  isLargeBomb?: boolean;
  boomerang?: boolean;
  secondaryColor?: string;
  twinStream?: boolean;
  enemyVariant?: 'orb' | 'shard' | 'heavy';
  skipTrail?: boolean;
}

function drawPolygon(ctx: CanvasRenderingContext2D, sides: number, outerR: number, innerR?: number): void {
  const step = innerR !== undefined ? Math.PI / sides : (Math.PI * 2) / sides;
  const total = innerR !== undefined ? sides * 2 : sides;
  ctx.beginPath();
  for (let i = 0; i < total; i++) {
    const rad = innerR !== undefined && i % 2 === 1 ? innerR : outerR;
    const a = i * step;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawDistinctProjectile(ctx: CanvasRenderingContext2D, opts: DistinctProjectileDrawOpts): void {
  const {
    x,
    y,
    vx,
    vy,
    r,
    color,
    time,
    fromPlayer,
    style = 'orb',
    isBomb = false,
    isLargeBomb = false,
    boomerang = false,
    secondaryColor,
    twinStream = false,
    enemyVariant = 'orb',
    skipTrail = false,
  } = opts;

  const spd = Math.hypot(vx, vy) || 1;
  const nx = vx / spd;
  const ny = vy / spd;
  const moveAngle = Math.atan2(ny, nx);

  // 1. Directional trail (distinct per projectile archetype, strictly zero allocations)
  if (!skipTrail) {
    const tailLen = isLargeBomb
      ? r * 1.85
      : isBomb
      ? r * 2.2
      : style === 'pierce_bolt' || style === 'seeker_dart'
      ? r * 3.8
      : style === 'chain_arc'
      ? r * 3.4
      : fromPlayer
      ? r * 3.0
      : r * 2.1;
    const tx = x - nx * tailLen;
    const ty = y - ny * tailLen;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if ((twinStream || secondaryColor) && fromPlayer) {
      // Unmistakable two-color twin-stream ribbons for the 10 Featured Special characters
      const px = -ny;
      const py = nx;
      const sep = Math.max(3.2, r * 0.34);
      const secCol = secondaryColor ?? '#FEF08A';
      ctx.globalAlpha = isLargeBomb ? 0.78 : 0.72;
      ctx.lineWidth = Math.max(2.4, r * (isLargeBomb ? 0.4 : 0.46));
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(x + px * sep, y + py * sep);
      ctx.lineTo(tx + px * (sep * 1.35), ty + py * (sep * 1.35));
      ctx.stroke();

      ctx.strokeStyle = secCol;
      ctx.beginPath();
      ctx.moveTo(x - px * sep, y - py * sep);
      ctx.lineTo(tx - px * (sep * 1.35), ty - py * (sep * 1.35));
      ctx.stroke();

      ctx.strokeStyle = '#FFFBEB';
      ctx.globalAlpha = 0.74;
      ctx.lineWidth = Math.max(1.5, r * 0.2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - nx * (tailLen * 0.68), y - ny * (tailLen * 0.68));
      ctx.stroke();
    } else if (style === 'chain_arc' || style === 'storm_bomb' || style === 'tempest_spark') {
      // Crackling zigzag lightning wake
      const px = -ny;
      const py = nx;
      const zig = Math.sin(time * 36 + x * 0.14) * r * 0.36;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = Math.max(2.0, r * 0.42);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - nx * (tailLen * 0.36) + px * zig, y - ny * (tailLen * 0.36) + py * zig);
      ctx.lineTo(x - nx * (tailLen * 0.72) - px * zig, y - ny * (tailLen * 0.72) - py * zig);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = Math.max(1.0, r * 0.16);
      ctx.stroke();
    } else if (style === 'depth_bomb') {
      // Twin hydro wake lines
      const px = -ny;
      const py = nx;
      const off = r * 0.36;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = Math.max(1.8, r * 0.3);
      ctx.beginPath();
      ctx.moveTo(x + px * off, y + py * off);
      ctx.lineTo(tx + px * (off * 1.3), ty + py * (off * 1.3));
      ctx.moveTo(x - px * off, y - py * off);
      ctx.lineTo(tx - px * (off * 1.3), ty - py * (off * 1.3));
      ctx.stroke();
    } else {
      ctx.globalAlpha = isLargeBomb ? 0.62 : isBomb ? 0.58 : fromPlayer ? 0.54 : 0.38;
      ctx.lineWidth = isLargeBomb
        ? r * 0.84
        : isBomb
        ? r * 0.96
        : style === 'pierce_bolt'
        ? r * 0.9
        : fromPlayer
        ? r * 1.15
        : r * 0.92;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      if (fromPlayer) {
        ctx.strokeStyle = '#FFFBEB';
        ctx.globalAlpha = isLargeBomb ? 0.76 : 0.82;
        ctx.lineWidth = Math.max(1.4, r * (isLargeBomb ? 0.28 : 0.42));
        ctx.beginPath();
        ctx.moveTo(x + nx * (r * 0.2), y + ny * (r * 0.2));
        ctx.lineTo(x - nx * (tailLen * 0.56), y - ny * (tailLen * 0.56));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 2. Enemy projectile silhouettes (crimson/violet distinct hazards when no custom style/bomb set)
  if (!fromPlayer && !isBomb && style === 'orb') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(moveAngle);
    if (enemyVariant === 'shard') {
      ctx.fillStyle = '#1E0818';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 1.28, 0);
      ctx.lineTo(-r * 0.6, r * 0.72);
      ctx.lineTo(-r * 0.28, 0);
      ctx.lineTo(-r * 0.6, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE4E6';
      ctx.beginPath();
      ctx.arc(r * 0.22, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemyVariant === 'heavy') {
      ctx.rotate(time * 3.6);
      ctx.fillStyle = '#190612';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.9;
      drawPolygon(ctx, 6, r * 1.04, r * 0.72);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF1F2';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#FFF1F2';
      ctx.beginPath();
      ctx.arc(r * 0.18, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, r * 0.72), -Math.PI * 0.85, -Math.PI * 0.2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 3. Top 10 Distinct Bomb Styles (Large volatile bomb vs paired crisp companion shot)
  if (isBomb) {
    const pulse = 0.88 + Math.sin(time * 20 + x * 0.08) * 0.12;
    ctx.save();
    ctx.translate(x, y);

    if (isLargeBomb) {
      switch (style) {
        case 'twin_mega_bomb': {
          // #221 Colossal Aqua Octagonal Torpedo Bomb
          ctx.save();
          ctx.rotate(time * 4.2 + x * 0.02);
          ctx.fillStyle = '#082F49';
          ctx.strokeStyle = secondaryColor ?? '#FEF08A';
          ctx.lineWidth = 3.0;
          drawPolygon(ctx, 8, r * 1.16, r * 0.88);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.58 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(nx * r * 0.16, ny * r * 0.16, r * 0.34, 0, Math.PI * 2);
          ctx.fill();

          const fx = -nx * r * 1.14;
          const fy = -ny * r * 1.14;
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-nx * r * 0.76, -ny * r * 0.76);
          ctx.lineTo(fx, fy);
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(fx, fy, Math.max(3.2, r * 0.28 * pulse), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_valkyrie_bomb': {
          // #222 Golden Winged Sunburst Bomb
          ctx.save();
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#78350F';
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(r * 1.24, 0);
          ctx.lineTo(-r * 0.15, -r * 1.16);
          ctx.lineTo(-r * 0.92, -r * 0.58);
          ctx.lineTo(-r * 0.52, 0);
          ctx.lineTo(-r * 0.92, r * 0.58);
          ctx.lineTo(-r * 0.15, r * 1.16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.64 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_jade_bomb': {
          // #223 Emerald Hexagonal Drill-Shell Bomb
          ctx.save();
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#022C22';
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(r * 1.32, 0);
          ctx.lineTo(r * 0.48, -r * 0.96);
          ctx.lineTo(-r * 0.78, -r * 0.84);
          ctx.lineTo(-r * 1.04, 0);
          ctx.lineTo(-r * 0.78, r * 0.84);
          ctx.lineTo(r * 0.48, r * 0.96);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-r * 0.45, -r * 0.65);
          ctx.lineTo(r * 0.35, 0);
          ctx.lineTo(-r * 0.45, r * 0.65);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(nx * r * 0.2, ny * r * 0.2, r * 0.28 * pulse, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_solar_bomb': {
          // #224 Dawn 10-Ray Solar Nuke Bomb
          ctx.save();
          ctx.rotate(time * 3.8 + x * 0.02);
          ctx.fillStyle = '#431407';
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2.8;
          drawPolygon(ctx, 10, r * 1.24, r * 0.74);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.66 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_aurora_bomb': {
          // #225 Aurora 4-Blade Spinning Shuriken Bomb
          ctx.save();
          ctx.rotate(time * 7.6 + x * 0.03);
          ctx.fillStyle = '#042F2E';
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2.6;
          drawPolygon(ctx, 4, r * 1.28, r * 0.46);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.48 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_sky_bomb': {
          // #226 Sapphire Twin-Spear Bunker-Buster Bomb
          ctx.save();
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#082F49';
          ctx.strokeStyle = '#F0F9FF';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(r * 1.38, 0);
          ctx.lineTo(r * 0.12, -r * 0.88);
          ctx.lineTo(-r * 0.96, -r * 0.98);
          ctx.lineTo(-r * 0.62, 0);
          ctx.lineTo(-r * 0.96, r * 0.98);
          ctx.lineTo(r * 0.12, r * 0.88);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(nx * r * 0.18, ny * r * 0.18, r * 0.42 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(nx * r * 0.24, ny * r * 0.24, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_pearl_bomb': {
          // #227 Pearl Double-Ring Angelic Halo Bomb
          ctx.save();
          ctx.rotate(time * 5.0);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#5EEAD4';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.24, r * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#FDE68A';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.62 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_cyclone_bomb': {
          // #228 Mint 3-Arc Whirlwind Cyclone Bomb
          ctx.save();
          ctx.rotate(time * 8.4 + x * 0.02);
          ctx.fillStyle = '#052E16';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 3.0;
          for (let b = 0; b < 3; b++) {
            const ba = (b / 3) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.15, ba, ba + 1.05);
            ctx.stroke();
          }
          ctx.restore();

          ctx.fillStyle = '#86EFAC';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.44 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_amber_bomb': {
          // #229 Amber 7-Spike Naval Siege-Mine Bomb
          ctx.save();
          ctx.rotate(-time * 3.4);
          ctx.fillStyle = '#451A03';
          ctx.strokeStyle = '#6EE7B7';
          ctx.lineWidth = 2.8;
          drawPolygon(ctx, 7, r * 1.24, r * 0.72);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.56 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_zenith_bomb': {
          // #230 Celestial Zenith 6-Moon Omega Bomb
          ctx.save();
          ctx.rotate(time * 4.8);
          ctx.fillStyle = '#0C4A6E';
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          for (let m = 0; m < 6; m++) {
            const ma = (m / 6) * Math.PI * 2;
            ctx.fillStyle = m % 2 === 0 ? '#FDE047' : '#38BDF8';
            ctx.beginPath();
            ctx.arc(Math.cos(ma) * r * 1.14, Math.sin(ma) * r * 1.14, Math.max(2.6, r * 0.2), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.56 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'magma_bomb': {
          // Fiery spiked dragon magma bomb shell + molten lava core + live fuse ember
          ctx.save();
          ctx.rotate(time * 3.5 + x * 0.02);
          ctx.fillStyle = '#1E0805';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          drawPolygon(ctx, 8, r * 1.14, r * 0.82);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.62 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(nx * r * 0.16, ny * r * 0.16, r * 0.34, 0, Math.PI * 2);
          ctx.fill();

          // Live fuse tip behind bomb
          const fx = -nx * r * 1.12 - ny * r * 0.42;
          const fy = -ny * r * 1.12 + nx * r * 0.42;
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-nx * r * 0.72, -ny * r * 0.72);
          ctx.lineTo(fx, fy);
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(fx, fy, Math.max(3, r * 0.25 * pulse), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'depth_bomb': {
          // Armored teal hydro depth-charge with swept dorsal fins & sonar ring
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#042F2E';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          // Swept stabilizer fins
          ctx.beginPath();
          ctx.moveTo(-r * 0.2, 0);
          ctx.lineTo(-r * 1.05, -r * 0.92);
          ctx.lineTo(-r * 0.55, -r * 0.28);
          ctx.lineTo(-r * 1.05, r * 0.92);
          ctx.lineTo(-r * 0.2, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.05, r * 0.86, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#CCFBF1';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(r * 0.1, 0, r * 0.56 * pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.14, 0, r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(r * 0.28, 0, r * 0.16, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'solar_bomb': {
          // Blazing 8-ray solar corona bomb
          ctx.save();
          ctx.rotate(time * 4.5);
          ctx.fillStyle = '#291504';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          drawPolygon(ctx, 8, r * 1.2, r * 0.78);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.56 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'gale_bomb': {
          // Spinning 3-blade emerald cyclone wind-bomb
          ctx.save();
          ctx.rotate(time * 12);
          ctx.fillStyle = '#052E16';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          for (let b = 0; b < 3; b++) {
            ctx.save();
            ctx.rotate((b / 3) * Math.PI * 2);
            ctx.beginPath();
            ctx.arc(r * 0.28, 0, r * 0.72, -0.8, 1.35);
            ctx.stroke();
            ctx.restore();
          }
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.52 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ECFDF5';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'prism_bomb': {
          // Rotating faceted hexagonal crystal star-bomb
          ctx.save();
          ctx.rotate(time * 5.2);
          ctx.fillStyle = '#3B0722';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          drawPolygon(ctx, 6, r * 1.12);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#FCE7F3';
          ctx.lineWidth = 1.6;
          drawPolygon(ctx, 3, r * 0.76);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.48 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'void_bomb': {
          // Dark singularity sphere with tilted glowing violet accretion orbit ring
          ctx.fillStyle = '#09061A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.rotate(moveAngle + 0.55 + Math.sin(time * 6) * 0.15);
          ctx.strokeStyle = '#E9D5FF';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.24, r * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F5F3FF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'cryo_bomb': {
          // Sharp 6-point hexagonal frost-crystal cryo bomb
          ctx.save();
          ctx.rotate(time * 2.8);
          ctx.fillStyle = '#082F49';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          drawPolygon(ctx, 6, r * 1.18, r * 0.68);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#BAE6FD';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'storm_bomb': {
          // High-voltage capacitor orb with 4 outer electric arc prongs
          ctx.fillStyle = '#0C1B3D';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.rotate(time * 9);
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2.2;
          for (let a = 0; a < 4; a++) {
            const ang = (a / 4) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r * 0.7, Math.sin(ang) * r * 0.7);
            ctx.lineTo(Math.cos(ang + 0.18) * r * 1.24, Math.sin(ang + 0.18) * r * 1.24);
            ctx.stroke();
          }
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.52 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'saw_bomb': {
          // Spinning neon-lime buzzsaw boomerang bomb with notched teeth
          ctx.save();
          ctx.rotate(time * 18);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          drawPolygon(ctx, 8, r * 1.18, r * 0.78);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#ECFCCB';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.36 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'cosmic_bomb': {
          // Astral constellation nova-bomb: 4-point star flare + orbiting moonlets
          ctx.fillStyle = '#1A1130';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.rotate(time * 5.5);
          ctx.fillStyle = '#FDE68A';
          drawPolygon(ctx, 4, r * 0.78, r * 0.26);
          ctx.fill();

          // Orbiting astral moonlets
          ctx.strokeStyle = '#C084FC';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(r * 1.15, 0, Math.max(2.6, r * 0.18), 0, Math.PI * 2);
          ctx.arc(-r * 1.15, 0, Math.max(2.6, r * 0.18), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        }
        case 'pierce_bolt': {
          // Armored lance-bomb shell with glowing nose core
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r * 1.45, 0);
          ctx.lineTo(-r * 0.45, r * 0.85);
          ctx.lineTo(-r * 0.95, 0);
          ctx.lineTo(-r * 0.45, -r * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.08, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(r * 0.24, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'shock_orb': {
          // Heavy iron-banded pressure bomb with glowing ring & fuse tip
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.48 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(nx * r * 0.14, ny * r * 0.14, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'seeker_dart': {
          // Guided seeker torpedo bomb with twin dorsal fins
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#090D16';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r * 1.25, 0);
          ctx.lineTo(-r * 0.2, r * 0.96);
          ctx.lineTo(-r * 0.9, r * 0.42);
          ctx.lineTo(-r * 0.9, -r * 0.42);
          ctx.lineTo(-r * 0.2, -r * 0.96);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.12, 0, r * 0.44 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(r * 0.24, 0, r * 0.18, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'chain_arc': {
          // Diamond tesla-coil bomb
          ctx.save();
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#0C1B3D';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.3;
          drawPolygon(ctx, 4, r * 1.18, r * 0.72);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.48 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'crescent_blade': {
          // Heavy spinning crescent saw-bomb with glowing core
          ctx.save();
          ctx.rotate(time * 16 + x * 0.04);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.16, -0.95, 0.95);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.45 * pulse, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'vortex_star': {
          // 5-point spinning vortex star bomb
          ctx.save();
          ctx.rotate(time * 9);
          ctx.fillStyle = '#111827';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          drawPolygon(ctx, 5, r * 1.15, r * 0.58);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_needle': {
          // Twin-finned canister bomb
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.2, r * 0.76, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.15, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(r * 0.3, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'orb':
        default: {
          // Classic lantern-iron bomb shell with glowing core & live fuse ember
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.56 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF9C3';
          ctx.beginPath();
          ctx.arc(nx * r * 0.14, ny * r * 0.14, r * 0.26, 0, Math.PI * 2);
          ctx.fill();

          const fx = -nx * r * 0.98 - ny * r * 0.34;
          const fy = -ny * r * 0.98 + nx * r * 0.34;
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-nx * r * 0.72, -ny * r * 0.72);
          ctx.lineTo(fx, fy);
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(fx, fy, Math.max(2.2, r * 0.22 * pulse), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }

      if (boomerang && style !== 'saw_bomb') {
        ctx.save();
        ctx.rotate(time * 16 + x * 0.04);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.28, -0.95, 0.95);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.28, Math.PI - 0.95, Math.PI + 0.95);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Paired heavy bomb round for Top-10 bomb bundles: crisp dark armored bomb casing + live fuse/warhead detail
      switch (style) {
        case 'magma_bomb': {
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#1E0805';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(r * 1.24, 0);
          ctx.quadraticCurveTo(0, r * 0.96, -r * 0.95, 0);
          ctx.quadraticCurveTo(0, -r * 0.96, r * 1.24, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(r * 0.16, 0, r * 0.44 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(-r * 0.95, 0, Math.max(2.4, r * 0.24 * pulse), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'depth_bomb': {
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#042F2E';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.2, r * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#99F6E4';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-r * 0.15, -r * 0.72);
          ctx.lineTo(-r * 0.15, r * 0.72);
          ctx.stroke();
          ctx.fillStyle = '#CCFBF1';
          ctx.beginPath();
          ctx.arc(r * 0.26, 0, r * 0.38, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'solar_bomb':
        case 'cryo_bomb': {
          // Piercing warhead bomb shell
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(r * 1.4, 0);
          ctx.lineTo(-r * 0.5, r * 0.82);
          ctx.lineTo(-r * 0.96, 0);
          ctx.lineTo(-r * 0.5, -r * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.08, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(r * 0.22, 0, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'prism_bomb':
        case 'void_bomb': {
          // Faceted iron-rimmed crystal / void bomb
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#120824';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          drawPolygon(ctx, 6, r * 1.1, r * 0.76);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.48 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'saw_bomb':
        case 'gale_bomb': {
          // Spinning armored saw-disc bomb
          ctx.rotate(time * 16);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          drawPolygon(ctx, 6, r * 1.14, r * 0.72);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.44 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'cosmic_bomb':
        case 'storm_bomb': {
          ctx.rotate(time * 8);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.4;
          drawPolygon(ctx, 4, r * 1.16, r * 0.64);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'pierce_bolt':
        case 'seeker_dart': {
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r * 1.42, 0);
          ctx.lineTo(-r * 0.45, r * 0.84);
          ctx.lineTo(-r * 0.92, 0);
          ctx.lineTo(-r * 0.45, -r * 0.84);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.14, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF9C3';
          ctx.beginPath();
          ctx.arc(r * 0.26, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'crescent_blade': {
          ctx.rotate(time * 16 + x * 0.05);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.18, -0.9, 0.9);
          ctx.stroke();
          break;
        }
        case 'chain_arc':
        case 'vortex_star': {
          ctx.rotate(time * 11);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          drawPolygon(ctx, 4, r * 1.18, r * 0.64);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'twin_needle': {
          ctx.rotate(moveAngle);
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.24, r * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(r * 0.16, 0, r * 0.46 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(r * 0.3, 0, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'shock_orb':
        case 'orb':
        default: {
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.56 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(nx * r * 0.16, ny * r * 0.16, r * 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(-nx * r * 0.94, -ny * r * 0.94, Math.max(2.0, r * 0.22), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
    }

    // Dual-tone energy ring + secondary core arc when Top-10 special bomb uses twin colors
    if (secondaryColor) {
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = isLargeBomb ? 2.6 : 1.9;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, r * 1.04), -Math.PI * 0.1, Math.PI * 0.92);
      ctx.stroke();

      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2.5, r * 0.44), Math.PI * 0.15, Math.PI * 1.15);
      ctx.fill();
    }

    // Crisp metallic bevel glint on Top-10 huge bombs & paired bomb shells
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = isLargeBomb ? 2.4 : 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.5, r * 0.74), -Math.PI * 0.85, -Math.PI * 0.18);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // 4. Tier 2 (18x) & Tier 3 (10x) Distinct Projectiles (zero visual overlap between tiers)
  ctx.save();
  ctx.translate(x, y);

  if (style === 'apex_lance') {
    // Tier 2 Exclusive: Swept Imperial Lance Spear with twin winglet barbs & rim accent
    ctx.rotate(moveAngle);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.98, 0);
    ctx.lineTo(r * 0.14, r * 0.66);
    ctx.lineTo(-r * 0.84, r * 0.96);
    ctx.lineTo(-r * 0.36, 0);
    ctx.lineTo(-r * 0.84, -r * 0.96);
    ctx.lineTo(r * 0.14, -r * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(r * 1.6, 0);
    ctx.lineTo(-r * 0.18, r * 0.44);
    ctx.lineTo(-r * 0.18, -r * 0.44);
    ctx.closePath();
    ctx.fill();

    if (secondaryColor) {
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 1.85, 0);
      ctx.lineTo(-r * 0.52, r * 0.72);
      ctx.moveTo(r * 1.85, 0);
      ctx.lineTo(-r * 0.52, -r * 0.72);
      ctx.stroke();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.42, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'halo_glaive') {
    // Tier 2 Exclusive: Spinning 6-point Imperial Glaive with glowing outer halo ring
    ctx.rotate(time * 14 + x * 0.04);
    ctx.fillStyle = '#0B1021';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.3;
    drawPolygon(ctx, 6, r * 1.44, r * 0.68);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = secondaryColor ?? '#FFFBEB';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'tempest_spark') {
    // Tier 2 Exclusive: Angular Lightning Chevron Dart with golden core & twin arcs
    ctx.rotate(moveAngle);
    ctx.fillStyle = '#0C1B3D';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.74, 0);
    ctx.lineTo(0, r * 1.0);
    ctx.lineTo(-r * 0.88, r * 0.58);
    ctx.lineTo(-r * 0.22, 0);
    ctx.lineTo(-r * 0.88, -r * 0.58);
    ctx.lineTo(0, -r * 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = secondaryColor ?? '#FEF08A';
    drawPolygon(ctx, 4, r * 0.76, r * 0.36);
    ctx.fill();
  } else if (style === 'solar_comet') {
    // Tier 2 Exclusive: Heavy Faceted Hex-Comet with glowing corona rim
    ctx.rotate(moveAngle);
    ctx.fillStyle = '#1E1108';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    drawPolygon(ctx, 6, r * 1.24, r * 0.92);
    ctx.fill();
    ctx.stroke();

    if (secondaryColor) {
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(r * 0.14, 0, r * 0.64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(r * 0.26, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (boomerang || style === 'crescent_blade') {
    ctx.rotate(time * 18 + x * 0.05);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.8, r * 0.56);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.48, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
  } else if (style === 'pierce_bolt') {
    ctx.rotate(moveAngle);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(r * 1.88, 0);
    ctx.lineTo(-r * 0.7, r * 0.68);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.7, -r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.moveTo(r * 1.38, 0);
    ctx.lineTo(-r * 0.15, r * 0.32);
    ctx.lineTo(-r * 0.15, -r * 0.32);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'shock_orb') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.2, r * 0.38);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(nx * r * 0.18, ny * r * 0.18, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'seeker_dart') {
    ctx.rotate(moveAngle);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.54, 0);
    ctx.lineTo(-r * 0.3, r * 0.88);
    ctx.lineTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.3, -r * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'chain_arc') {
    ctx.rotate(moveAngle);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.1;
    drawPolygon(ctx, 4, r * 1.42, r * 0.58);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    drawPolygon(ctx, 4, r * 0.78, r * 0.36);
    ctx.fill();
  } else if (style === 'vortex_star') {
    ctx.rotate(time * 12);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.05;
    drawPolygon(ctx, 4, r * 1.36, r * 0.54);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'twin_needle') {
    ctx.rotate(moveAngle);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.48, r * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.ellipse(r * 0.26, 0, r * 0.82, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#0B1120';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(nx * (r * 0.16), ny * (r * 0.16), r * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, r * 0.74), -Math.PI * 0.85, -Math.PI * 0.2);
    ctx.stroke();
  }

  ctx.restore();
}
