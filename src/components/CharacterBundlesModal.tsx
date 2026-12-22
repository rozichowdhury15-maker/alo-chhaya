import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Play, Search, X } from 'lucide-react';
import { BUNDLE_CATEGORIES, CHARACTER_BUNDLES, getBundleById, getBundlePowerTier } from '../game/bundles';
import { isLargeBombSlot } from '../game/bundlesTop10';
import { drawBundleCharacterBody } from '../game/bundleRenderer';
import { drawDistinctProjectile, resolveBundleProjectileStyle } from '../game/projectileRenderer';
import { getProjectilePowerProfile } from '../game/projectilePower';
import { formatNumber, normalizeDigits } from '../game/format';
import { localizeBulletName, localizeBundle } from '../game/gameDataI18n';
import { t, td } from '../game/languages';
import { BundleCategory, Language, ShooterBundle } from '../game/types';

function formatBundleNum(n: number, lang: Language): string {
  return `#${td(String(n).padStart(3, '0'), lang)}`;
}

interface BundleThumbnailProps {
  bundle: ShooterBundle;
  size?: number;
  lazy?: boolean;
}

export const BundleThumbnail: React.FC<BundleThumbnailProps> = React.memo(({ bundle, size = 56, lazy = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState<boolean>(!lazy);

  useEffect(() => {
    if (!lazy || visible) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '280px' }
    );
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [lazy, visible]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const virtSize = Math.max(72, size);
    const scale = (size * dpr) / virtSize;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, virtSize, virtSize);

    ctx.save();
    ctx.translate(virtSize / 2, virtSize / 2);
    ctx.rotate(-0.35);

    const pTier = getBundlePowerTier(bundle);
    const tierVisualShare = pTier === 50 || pTier === 30 ? 0.39 : pTier === 25 ? 0.29 : pTier === 20 ? 0.2 : 0.14;
    const maxExtent =
      pTier === 50
        ? 1.52
        : pTier === 30
        ? 1.5
        : pTier === 25
        ? 1.46
        : bundle.shape === 'lantern_cloak'
        ? 1.62
        : 1.38;
    const safeR = (virtSize * 0.47) / maxExtent;
    const drawR = Math.max(8, Math.min(safeR, virtSize * tierVisualShare));
    const backdropR = virtSize * 0.47;

    // Deep midnight-navy cosmic medallion so dark hulls & luminous trims stand out cleanly at any size
    const medGrad = ctx.createRadialGradient(0, -virtSize * 0.08, 2, 0, 0, backdropR);
    medGrad.addColorStop(0, '#182347');
    medGrad.addColorStop(0.58, '#0D1328');
    medGrad.addColorStop(1, `${bundle.accentColor}44`);
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(0, 0, backdropR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle colored core aura directly behind character silhouette
    const coreAura = ctx.createRadialGradient(0, 0, 1, 0, 0, drawR * 1.15);
    coreAura.addColorStop(0, `${bundle.coreColor}36`);
    coreAura.addColorStop(1, 'rgba(11, 16, 33, 0)');
    ctx.fillStyle = coreAura;
    ctx.beginPath();
    ctx.arc(0, 0, drawR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer rim ring
    ctx.strokeStyle = `${bundle.trimColor}55`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, backdropR * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    drawBundleCharacterBody(ctx, bundle, {
      r: drawR,
      timeElapsed: 0.4,
      hurtFlash: false,
      windBoostActive: false,
      dashCritActive: false,
      moveFactor: 0,
    });
    ctx.restore();
  }, [bundle, size, visible]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block shrink-0 pointer-events-none"
      aria-hidden="true"
    />
  );
});

interface LiveBundleShowcaseCanvasProps {
  bundle: ShooterBundle;
}

const LiveBundleShowcaseCanvas: React.FC<LiveBundleShowcaseCanvasProps> = ({ bundle }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 104;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const start = performance.now();

    const drawFrame = (now: number) => {
      const tVal = reducedMotion ? 0.5 : (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;

      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 50);
      grad.addColorStop(0, '#1B2750');
      grad.addColorStop(0.54, '#0D1328');
      grad.addColorStop(0.84, `${bundle.coreColor}2E`);
      grad.addColorStop(1, `${bundle.accentColor}22`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 50, 0, Math.PI * 2);
      ctx.fill();

      // Clean luminous ring reticle on dark showcase tile
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.stroke();

      const angle = reducedMotion ? -0.35 : Math.sin(tVal * 1.15) * 0.32 - 0.25;
      const pulsePhase = (tVal * 1.45) % 1;
      const shotsPreview =
        bundle.spreadDeg >= 359
          ? Math.min(8, Math.max(1, bundle.baseShots))
          : Math.min(7, Math.max(1, bundle.baseShots));
      const spreadRad = ((bundle.spreadDeg >= 359 ? 360 : Math.min(68, bundle.spreadDeg)) * Math.PI) / 180;
      const travelPhase = bundle.boomerang ? Math.sin(pulsePhase * Math.PI) : pulsePhase;
      const pTier = getBundlePowerTier(bundle);
      const drawR =
        pTier === 50
          ? Math.min(24.0, 14.2 * Math.max(1.6, Math.min(1.74, bundle.sizeScale)))
          : pTier === 30
          ? Math.min(24.5, 13.8 * Math.max(1.68, Math.min(1.82, bundle.sizeScale)))
          : pTier === 25
          ? Math.min(17.2, 13.2 * Math.max(1.24, Math.min(1.34, bundle.sizeScale)))
          : pTier === 20
          ? Math.min(11.4, 11.4 * Math.max(0.86, Math.min(0.94, bundle.sizeScale)))
          : Math.min(8.2, 11.0 * Math.max(0.64, Math.min(0.7, bundle.sizeScale)));
      const previewDist = drawR * 1.42 + 4 + travelPhase * 18;

      const pattern = bundle.volleyPattern ?? 'standard';
      const bp = bundle.bombProfile;
      const projStyle = resolveBundleProjectileStyle(bundle);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = 'rgba(9, 9, 11, 0.35)';
      ctx.shadowBlur = 3;
      ctx.globalAlpha = bundle.boomerang ? 0.96 : Math.max(0.24, 1 - pulsePhase) * 0.96;
      for (let i = 0; i < shotsPreview; i++) {
        let a = angle;
        let distMult = 1;
        if (bundle.spreadDeg >= 359) {
          a = angle + (i / shotsPreview) * Math.PI * 2;
        } else if (shotsPreview > 1) {
          if (pattern === 'twin_arc') {
            const half = Math.ceil(shotsPreview / 2);
            const side = i % 2 === 0 ? -1 : 1;
            const slot = Math.floor(i / 2);
            const subT = half > 1 ? slot / (half - 1) : 0.5;
            a = angle + side * (0.08 + (subT - 0.12) * spreadRad * 0.48);
            distMult = 1.04 - subT * 0.08;
          } else if (pattern === 'alternating_stagger') {
            const tVal2 = i / (shotsPreview - 1) - 0.5;
            const isInner = i % 2 === 0;
            a = angle + tVal2 * spreadRad * (isInner ? 0.72 : 1.04);
            distMult = isInner ? 1.08 : 0.94;
          } else {
            a = angle + (i / (shotsPreview - 1) - 0.5) * spreadRad;
          }
        }
        if (bundle.vortexSpin) {
          a += (i % 2 === 0 ? 1 : -1) * bundle.vortexSpin * travelPhase * 0.45;
        }
        const isLargeBomb = bp ? isLargeBombSlot(bp.pattern, i, shotsPreview) : false;
        const speedMult = bp ? (isLargeBomb ? bp.largeSpeedMult : bp.smallSpeedMult) : 1;
        const bx = Math.cos(a) * (previewDist * distMult * speedMult);
        const by = Math.sin(a) * (previewDist * distMult * speedMult);
        const medPreviewR =
          pTier === 25
            ? Math.max(4.6, Math.min(5.6, bundle.bulletRadius * 0.44))
            : pTier === 20
            ? Math.max(2.9, Math.min(3.6, bundle.bulletRadius * 0.54))
            : Math.max(2.0, Math.min(2.6, bundle.bulletRadius * 0.56));

        drawDistinctProjectile(ctx, {
          x: bx,
          y: by,
          vx: Math.cos(a) * 400,
          vy: Math.sin(a) * 400,
          r: bp
            ? isLargeBomb
              ? pTier === 50
                ? 9.4
                : 8.2
              : 5.0
            : bundle.boomerang
            ? medPreviewR + 0.3
            : medPreviewR,
          color: bundle.projectileColor,
          time: tVal,
          fromPlayer: true,
          style: projStyle,
          isBomb: Boolean(bp),
          isLargeBomb,
          boomerang: bundle.boomerang,
          secondaryColor: bundle.dualToneColor ?? (pTier === 25 ? bundle.trimColor : undefined),
          twinStream: bundle.twinStream,
          skipTrail: true,
        });
      }
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      drawBundleCharacterBody(ctx, bundle, {
        r: drawR,
        timeElapsed: tVal,
        hurtFlash: false,
        windBoostActive: false,
        dashCritActive: false,
        moveFactor: 0.4,
      });
      ctx.restore();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(start);
      return;
    }

    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [bundle]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 104, height: 104 }}
      className="block shrink-0 rounded-xl bg-[#0B1021] border-2 border-[#FFB000] shadow-md"
      aria-hidden="true"
    />
  );
};

function getTraitSummary(bundle: ShooterBundle, lang: Language): string {
  const nShots = td(bundle.baseShots, lang);
  const parts: string[] = bundle.bombProfile
    ? [t(lang, 'traitHugeBombs', { n: nShots })]
    : [t(lang, bundle.baseShots === 1 ? 'traitMedShot' : 'traitMedShots', { n: nShots })];
  if (bundle.spreadDeg >= 359) parts.push(t(lang, 'traitRing360'));
  if (bundle.boomerang) parts.push(t(lang, 'traitBoomerang'));
  if ((bundle.chainCount ?? 0) > 0) parts.push(t(lang, 'traitChain', { n: td(bundle.chainCount ?? 0, lang) }));
  if (bundle.vortexSpin) parts.push(t(lang, 'traitVortex'));
  if (bundle.pierceCount > 0) parts.push(t(lang, 'traitPierce', { n: td(bundle.pierceCount, lang) }));
  if (bundle.bounceCount > 0) parts.push(t(lang, 'traitBounce', { n: td(bundle.bounceCount, lang) }));
  if (bundle.homingTurnRate > 0) parts.push(t(lang, 'traitHoming'));
  if (bundle.waveAmp > 0) parts.push(t(lang, 'traitWave'));
  if (bundle.fireRateMult >= 1.2) parts.push(t(lang, 'traitRapid'));
  if (bundle.bombProfile && parts.length < 2) {
    parts.push(t(lang, 'traitBlast', { n: td(bundle.bombProfile.largeSplash, lang) }));
  } else if (bundle.splashRadius > 0 && parts.length < 2) {
    parts.push(t(lang, 'traitSplash'));
  }
  return parts.slice(0, 2).join(' · ');
}

function getLocalizedCategoryLabel(lang: Language, id: BundleCategory, fallback: string): string {
  switch (id) {
    case 'all':
      return t(lang, 'catAll');
    case 'tier_35_twin':
      return t(lang, 'catTier35Twin');
    case 'top_10':
      return t(lang, 'catTop10');
    case 'tier_18':
      return t(lang, 'catTier18');
    case 'tier_10':
      return t(lang, 'catTier10');
    case 'tier_10_new':
      return t(lang, 'catTier10New');
    case 'titan_10':
      return t(lang, 'catTitan');
    case 'piercing':
      return t(lang, 'catPiercing');
    case 'ricochet_wave':
      return t(lang, 'catRicochet');
    case 'rapid_scatter':
      return t(lang, 'catRapid');
    case 'heavy_homing':
      return t(lang, 'catHeavy');
    default:
      return fallback;
  }
}

interface BundleCardProps {
  lang: Language;
  bundle: ShooterBundle;
  isEquipped: boolean;
  isSelected: boolean;
  sideTag?: 'P1' | 'P2' | 'P1·P2' | null;
  onPick: (bundleId: string) => void;
}

const BundleCard: React.FC<BundleCardProps> = React.memo(({ lang, bundle, isEquipped, isSelected, sideTag = null, onPick }) => {
  const hpVal = bundle.baseHp ?? 1000;
  const hasFullTripleStats = Boolean(bundle.baseHp && bundle.baseShield && bundle.baseSpirit);
  const statLine = hasFullTripleStats
    ? `${td(bundle.baseHp!, lang)}/${td(bundle.baseShield!, lang)}/${td(bundle.baseSpirit!, lang)}`
    : `${td(hpVal, lang)}/${td(hpVal, lang)} ${t(lang, 'hpShort')}`;

  const powerTier = getBundlePowerTier(bundle);
  const powerTierBadge = `${td(powerTier, lang)}x`;

  return (
    <button
      type="button"
      onClick={() => onPick(bundle.id)}
      className={`touch-manipulation group flex flex-col items-center justify-between text-center p-2.5 sm:p-3 rounded-xl border-2 transition-all duration-150 cursor-pointer min-h-[178px] min-w-0 ${
        isEquipped
          ? 'bg-[#1A2344] border-[#FFB000] ring-2 ring-[#FFB000]/40 shadow-md'
          : isSelected
          ? 'bg-[#1A2344] border-[#FFFFFF]'
          : powerTier === 50
          ? 'bg-[#141B33] border-cyan-400/80 hover:border-[#FFB000] hover:bg-[#1A2344]'
          : powerTier === 30
          ? 'bg-[#141B33] border-[#7C3AED] hover:border-[#FFB000] hover:bg-[#1A2344]'
          : powerTier === 25
          ? 'bg-[#141B33] border-[#38BDF8]/45 hover:border-[#FFB000] hover:bg-[#1A2344]'
          : powerTier === 20
          ? 'bg-[#141B33] border-[#2A3868] hover:border-[#FFB000] hover:bg-[#1A2344]'
          : 'bg-[#141B33] border-emerald-500/45 hover:border-[#FFB000] hover:bg-[#1A2344]'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-1 min-w-0 text-xs font-mono-num tabular-nums">
        <span
          className={`whitespace-nowrap shrink-0 ${
            isEquipped
              ? 'text-[#FFB000] font-extrabold'
              : powerTier === 50
              ? 'text-cyan-300 font-extrabold'
              : powerTier === 30
              ? 'text-[#DDD6FE] font-extrabold'
              : powerTier === 25
              ? 'text-sky-300 font-extrabold'
              : powerTier === 20
              ? 'text-slate-100 font-bold'
              : 'text-emerald-300 font-extrabold'
          }`}
        >
          {powerTier === 50
            ? `⚡ ${formatBundleNum(bundle.number, lang)}`
            : powerTier === 30
            ? `★ ${formatBundleNum(bundle.number, lang)}`
            : powerTier === 25
            ? `◆ ${formatBundleNum(bundle.number, lang)}`
            : powerTier === 10
            ? `◇ ${formatBundleNum(bundle.number, lang)}`
            : formatBundleNum(bundle.number, lang)}
        </span>
        <div className="flex items-center gap-1 shrink-0 min-w-0">
          {sideTag ? (
            <span
              className={`text-[11px] font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 ${
                sideTag === 'P2' ? 'text-[#DDD6FE]' : 'text-[#FFB000]'
              }`}
            >
              {isEquipped && <Check className="w-3 h-3 shrink-0" />}
              <span>
                {sideTag === 'P1·P2'
                  ? t(lang, 'p1p2ShortBadge')
                  : sideTag === 'P1'
                  ? t(lang, 'p1ShortBadge')
                  : t(lang, 'p2ShortBadge')}
              </span>
            </span>
          ) : isEquipped ? (
            <span className="text-[11px] font-extrabold text-emerald-400 inline-flex items-center gap-0.5 shrink-0">
              <Check className="w-3 h-3 shrink-0" />
            </span>
          ) : null}
          <span
            className={`text-[11px] font-extrabold whitespace-nowrap shrink-0 px-1.5 py-0.5 rounded-md leading-none ${
              powerTier === 50
                ? 'bg-cyan-300 text-[#0B1021] shadow-xs'
                : powerTier === 30
                ? 'bg-[#FFB000] text-[#0B1021] shadow-xs'
                : powerTier === 25
                ? 'bg-[#7C3AED] text-[#FFFFFF] border border-[#DDD6FE]/40 shadow-xs'
                : powerTier === 20
                ? 'bg-[#10172E] border border-[#FFB000]/65 text-[#FFB000]'
                : 'bg-emerald-500/20 border border-emerald-400/70 text-emerald-300'
            }`}
          >
            {powerTierBadge}
          </span>
        </div>
      </div>

      <div
        className={`my-1.5 w-[68px] h-[68px] rounded-xl bg-[#0B1021] border-2 flex items-center justify-center shrink-0 overflow-hidden transition-colors shadow-xs ${
          isEquipped
            ? 'border-[#FFB000] ring-2 ring-[#FFB000]/45'
            : powerTier === 50
            ? 'border-cyan-400 group-hover:border-[#FFB000]'
            : powerTier === 30
            ? 'border-[#7C3AED] group-hover:border-[#FFB000]'
            : powerTier === 25
            ? 'border-[#38BDF8]/65 group-hover:border-[#FFB000]'
            : powerTier === 20
            ? 'border-[#2A3868] group-hover:border-[#FFB000]'
            : 'border-emerald-500/55 group-hover:border-[#FFB000]'
        }`}
      >
        <BundleThumbnail bundle={bundle} size={62} lazy />
      </div>

      <div className="w-full min-w-0 space-y-0.5">
        <div className="text-xs sm:text-[13.5px] font-extrabold text-[#FFFFFF] leading-snug truncate w-full">
          {localizeBundle(bundle, lang).name}
        </div>
        <div
          className={`text-[11px] font-mono-num tabular-nums font-bold tracking-tight truncate w-full ${
            hasFullTripleStats ? 'text-[#E9D5FF]' : 'text-emerald-300'
          }`}
        >
          {statLine}
        </div>
        <div className="text-[11px] font-semibold text-slate-100 leading-tight truncate w-full">
          {getTraitSummary(bundle, lang)}
        </div>
      </div>
    </button>
  );
});

interface CharacterBundlesModalProps {
  lang?: Language;
  equippedBundleId: string;
  opponentBundleId?: string;
  initialTargetSide?: 'p1' | 'p2';
  onSelectBundle: (bundleId: string) => void;
  onSelectOpponentBundle?: (bundleId: string) => void;
  onEquipAndPlay?: (bundleId: string, targetSide: 'p1' | 'p2') => void;
  onClose: () => void;
}

export const CharacterBundlesModal: React.FC<CharacterBundlesModalProps> = ({
  lang = 'en',
  equippedBundleId,
  opponentBundleId,
  initialTargetSide = 'p1',
  onSelectBundle,
  onSelectOpponentBundle,
  onEquipAndPlay,
  onClose,
}) => {
  const canPickOpponent = Boolean(onSelectOpponentBundle && opponentBundleId);
  const [targetSide, setTargetSide] = useState<'p1' | 'p2'>(
    initialTargetSide === 'p2' && canPickOpponent ? 'p2' : 'p1'
  );
  const [category, setCategory] = useState<BundleCategory>('all');
  const [query, setQuery] = useState<string>('');
  const activeBundleId = targetSide === 'p2' && opponentBundleId ? opponentBundleId : equippedBundleId;
  const [inspectedId, setInspectedId] = useState<string>(activeBundleId);

  useEffect(() => {
    setTargetSide(initialTargetSide === 'p2' && canPickOpponent ? 'p2' : 'p1');
  }, [initialTargetSide, canPickOpponent]);

  useEffect(() => {
    setInspectedId(activeBundleId);
  }, [activeBundleId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filteredBundles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHARACTER_BUNDLES.filter((b) => {
      const pTier = getBundlePowerTier(b);
      if (category === 'tier_35_twin') {
        if (pTier !== 50) return false;
      } else if (category === 'top_10') {
        if (pTier !== 30) return false;
      } else if (category === 'tier_18') {
        if (pTier !== 25) return false;
      } else if (category === 'tier_10') {
        if (pTier !== 20) return false;
      } else if (category === 'tier_10_new') {
        if (pTier !== 10) return false;
      } else if (category !== 'all' && b.category !== category) {
        return false;
      }
      if (!q) return true;
      const normQ = normalizeDigits(q);
      const num3 = `#${String(b.number).padStart(3, '0')}`;
      const num2 = `#${String(b.number).padStart(2, '0')}`;
      const traitText = `${getTraitSummary(b, lang)} ${getTraitSummary(b, 'en')}`.toLowerCase();
      const loc = localizeBundle(b, lang);
      return (
        b.name.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        b.shapeLabel.toLowerCase().includes(q) ||
        loc.shapeLabel.toLowerCase().includes(q) ||
        b.abilityTitle.toLowerCase().includes(q) ||
        loc.abilityTitle.toLowerCase().includes(q) ||
        b.abilityDesc.toLowerCase().includes(q) ||
        loc.abilityDesc.toLowerCase().includes(q) ||
        traitText.includes(q) ||
        num3.includes(normQ) ||
        num2.includes(normQ) ||
        String(b.number) === normQ
      );
    });
  }, [category, query, lang]);

  const tier5Filtered = useMemo(
    () => filteredBundles.filter((b) => getBundlePowerTier(b) === 50),
    [filteredBundles]
  );
  const tier1Filtered = useMemo(
    () => filteredBundles.filter((b) => getBundlePowerTier(b) === 30),
    [filteredBundles]
  );
  const tier2Filtered = useMemo(
    () => filteredBundles.filter((b) => getBundlePowerTier(b) === 25),
    [filteredBundles]
  );
  const tier3Filtered = useMemo(
    () => filteredBundles.filter((b) => getBundlePowerTier(b) === 20),
    [filteredBundles]
  );
  const tier4Filtered = useMemo(
    () => filteredBundles.filter((b) => getBundlePowerTier(b) === 10),
    [filteredBundles]
  );

  const inspectedBundle = getBundleById(inspectedId);
  const inspectedPowerTier = getBundlePowerTier(inspectedBundle);
  const p1EquippedBundle = getBundleById(equippedBundleId);
  const p2EquippedBundle = opponentBundleId ? getBundleById(opponentBundleId) : null;
  const equippedBundle = targetSide === 'p2' && p2EquippedBundle ? p2EquippedBundle : p1EquippedBundle;
  const locEquippedBundle = localizeBundle(equippedBundle, lang);
  const locInspectedBundle = localizeBundle(inspectedBundle, lang);
  const isInspectedEquipped = inspectedBundle.id === equippedBundle.id;

  const shotLabel =
    inspectedBundle.spreadDeg >= 359
      ? `${td(inspectedBundle.baseShots, lang)} ${td(360, lang)}°`
      : `${td(inspectedBundle.baseShots, lang)}${t(lang, 'timesSuffix')}`;
  const cadencePct = Math.round(inspectedBundle.fireRateMult * 100);
  const powerPct = Math.round(inspectedBundle.damageMult * 100);
  const speedPct = Math.round(inspectedBundle.moveSpeedMult * 100);
  const inspectedBulletStyle = resolveBundleProjectileStyle(inspectedBundle);
  const inspectedBulletProfile = getProjectilePowerProfile(inspectedBulletStyle);
  const inspectedBulletName = localizeBulletName(inspectedBulletStyle, lang);
  const inspectedBulletPct = Math.round(inspectedBulletProfile.powerMult * 100);

  const handleEquipTarget = React.useCallback(
    (bundleId: string) => {
      if (targetSide === 'p2' && onSelectOpponentBundle) {
        onSelectOpponentBundle(bundleId);
      } else {
        onSelectBundle(bundleId);
      }
    },
    [onSelectBundle, onSelectOpponentBundle, targetSide]
  );

  const handlePickBundle = React.useCallback(
    (bundleId: string) => {
      setInspectedId(bundleId);
      handleEquipTarget(bundleId);
    },
    [handleEquipTarget]
  );

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'characterBundles')}
        className="animate-modal-in w-full max-w-6xl h-[94dvh] max-h-[95dvh] flex flex-col bg-[#0B1021] border border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        {/* Pinned Header */}
        <div className="flex flex-col gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#2A3868] bg-[#141B33] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF]">
                {t(lang, 'characterBundles')}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-slate-300 mt-0.5 leading-snug">
                <span className={`break-words font-semibold ${targetSide === 'p2' ? 'text-[#DDD6FE]' : 'text-[#FFB000]'}`}>
                  {targetSide === 'p2' ? t(lang, 'opponentLabel') : t(lang, 'equippedPrefix')}: {formatBundleNum(equippedBundle.number, lang)} · {locEquippedBundle.name} · {locEquippedBundle.abilityTitle}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-[11px] sm:text-xs font-mono-num tabular-nums font-bold text-emerald-400 whitespace-nowrap">
                  {equippedBundle.baseHp && equippedBundle.baseShield && equippedBundle.baseSpirit
                    ? `${td(equippedBundle.baseHp, lang)}/${td(equippedBundle.baseShield, lang)}/${td(equippedBundle.baseSpirit, lang)}`
                    : `${td(equippedBundle.baseHp ?? 1000, lang)}/${td(equippedBundle.baseHp ?? 1000, lang)} ${t(lang, 'hpShort')}`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {canPickOpponent && p2EquippedBundle && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 p-1 bg-[#0B1021] border border-[#2A3868] rounded-xl max-w-full overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setTargetSide('p1')}
                  className={`touch-manipulation min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    targetSide === 'p1'
                      ? 'bg-[#FFB000] text-[#0B1021] shadow-sm'
                      : 'text-slate-200 hover:text-[#FFFFFF] hover:bg-[#141B33]'
                  }`}
                >
                  <div className="w-6 h-6 rounded-md bg-[#10172E] border border-[#FFB000] flex items-center justify-center shrink-0 overflow-hidden">
                    <BundleThumbnail bundle={p1EquippedBundle} size={22} />
                  </div>
                  <span>{t(lang, 'yourCharacterSide')}</span>
                  <span className="font-mono-num opacity-85">{formatBundleNum(p1EquippedBundle.number, lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTargetSide('p2')}
                  className={`touch-manipulation min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    targetSide === 'p2'
                      ? 'bg-[#7C3AED] text-[#FFFFFF] shadow-sm'
                      : 'text-slate-200 hover:text-[#FFFFFF] hover:bg-[#141B33]'
                  }`}
                >
                  <div className="w-6 h-6 rounded-md bg-[#10172E] border border-[#7C3AED] flex items-center justify-center shrink-0 overflow-hidden">
                    <BundleThumbnail bundle={p2EquippedBundle} size={22} />
                  </div>
                  <span>{t(lang, 'opponentCharacterSide')}</span>
                  <span className="font-mono-num text-[#FFB000]">{formatBundleNum(p2EquippedBundle.number, lang)}</span>
                </button>
              </div>

              <span className="text-[11px] font-mono-num font-bold text-emerald-400 whitespace-nowrap">
                {t(lang, 'equalHpNote')}
              </span>
            </div>
          )}
        </div>

        {/* Scrollable Content Under Pinned Header */}
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:overflow-hidden overscroll-contain">
        {/* Featured Inspected Bundle Inspector */}
        <div className="px-3.5 sm:px-5 py-3 sm:py-4 bg-[#141B33]/80 border-b border-[#2A3868] flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 shrink-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
            <LiveBundleShowcaseCanvas bundle={inspectedBundle} />

            <div className="min-w-0 w-full flex-1">
              <div className="text-xs sm:text-[13px] font-mono-num text-[#FFB000] font-extrabold leading-snug break-words">
                {t(lang, 'bundleNumPrefix')} {formatBundleNum(inspectedBundle.number, lang)} · {locInspectedBundle.shapeLabel}
                {inspectedPowerTier === 50
                  ? ` · ⚡ ${t(lang, 'twinHeadBombForm')} · ${td(50, lang)}x`
                  : inspectedPowerTier === 30
                  ? ` · ★ ${t(lang, 'hugeBombForm')} · ${td(30, lang)}x`
                  : inspectedPowerTier === 25
                  ? ` · ◆ ${t(lang, 'eliteMediumForm')} · ${td(25, lang)}x`
                  : inspectedPowerTier === 20
                  ? ` · ${t(lang, 'classicMediumForm')} · ${td(20, lang)}x`
                  : ` · ◇ ${t(lang, 'lightReconForm')} · ${td(10, lang)}x`}
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#FFFFFF] mt-0.5 leading-snug break-words">
                {locInspectedBundle.name} —{' '}
                <span className="text-[#FFB000] font-extrabold">
                  {locInspectedBundle.abilityTitle}
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-100 font-semibold mt-1 leading-relaxed max-w-2xl">
                {locInspectedBundle.abilityDesc}
              </p>

              {/* Tabular Stats Row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs font-mono-num tabular-nums text-[#FFFFFF]">
                <span className="whitespace-nowrap">
                  <span className="text-slate-400 font-semibold">{t(lang, 'hpShort')}:</span>{' '}
                  <strong className="text-emerald-400">
                    {td(inspectedBundle.baseHp ?? 1000, lang)}/{td(inspectedBundle.baseHp ?? 1000, lang)}
                  </strong>
                </span>
                <span className="whitespace-nowrap">
                  <span className="text-slate-400 font-semibold">{t(lang, 'shield')}:</span>{' '}
                  <strong className={inspectedBundle.baseShield && inspectedBundle.baseShield >= 500 ? 'text-sky-300' : 'text-[#FFFFFF]'}>
                    {td(inspectedBundle.baseShield ?? 50, lang)}
                  </strong>
                </span>
                <span className="whitespace-nowrap">
                  <span className="text-slate-400 font-semibold">{t(lang, 'spirit')}:</span>{' '}
                  <strong className={inspectedBundle.baseSpirit && inspectedBundle.baseSpirit >= 500 ? 'text-[#FFB000]' : 'text-[#FFFFFF]'}>
                    {td(inspectedBundle.baseSpirit ?? 100, lang)}
                  </strong>
                </span>
                <span>
                  <span className="text-slate-400 font-semibold">{t(lang, 'volley')}:</span>{' '}
                  <strong className="text-[#FFB000]">{shotLabel}</strong>
                </span>
                <span>
                  <span className="text-slate-400 font-semibold">{t(lang, 'fireRate')}:</span>{' '}
                  <strong className="text-[#FFFFFF]">{td(cadencePct, lang)}%</strong>
                </span>
                <span>
                  <span className="text-slate-400 font-semibold">{t(lang, 'shotPower')}:</span>{' '}
                  <strong className="text-[#FFFFFF]">{formatNumber(powerPct, lang)}%</strong>
                </span>
                <span>
                  <span className="text-slate-400 font-semibold">{t(lang, 'bulletType')}:</span>{' '}
                  <strong className={inspectedBulletProfile.isSpecial ? 'text-[#FFB000]' : 'text-sky-300'}>
                    {inspectedBulletName} ({td(inspectedBulletPct, lang)}%)
                  </strong>
                </span>
                <span>
                  <span className="text-slate-400 font-semibold">{t(lang, 'moveSpeed')}:</span>{' '}
                  <strong className="text-[#FFFFFF]">{td(speedPct, lang)}%</strong>
                </span>
                {inspectedBundle.pierceCount > 0 && (
                  <span>
                    <span className="text-slate-400 font-semibold">{t(lang, 'pierce')}:</span>{' '}
                    <strong className="text-sky-300">{td(inspectedBundle.pierceCount, lang)}</strong>
                  </span>
                )}
                {inspectedBundle.bounceCount > 0 && (
                  <span>
                    <span className="text-slate-400 font-semibold">{t(lang, 'bounces')}:</span>{' '}
                    <strong className="text-emerald-400">{td(inspectedBundle.bounceCount, lang)}</strong>
                  </span>
                )}
                {(inspectedBundle.chainCount ?? 0) > 0 && (
                  <span>
                    <span className="text-slate-400 font-semibold">{t(lang, 'chain')}:</span>{' '}
                    <strong className="text-sky-300">{td(inspectedBundle.chainCount ?? 0, lang)}{t(lang, 'timesSuffix')}</strong>
                  </span>
                )}
                {inspectedBundle.boomerang && (
                  <span>
                    <span className="text-slate-400 font-semibold">{t(lang, 'path')}:</span>{' '}
                    <strong className="text-rose-300">{t(lang, 'boomerang')}</strong>
                  </span>
                )}
                {inspectedBundle.vortexSpin && (
                  <span>
                    <span className="text-slate-400 font-semibold">{t(lang, 'curve')}:</span>{' '}
                    <strong className="text-[#DDD6FE]">{t(lang, 'vortex')}</strong>
                  </span>
                )}
                {inspectedBundle.splashRadius > 0 && (
                  <span>
                    <span className="text-slate-400 font-semibold">{t(lang, 'blast')}:</span>{' '}
                    <strong className="text-orange-300">{td(inspectedBundle.splashRadius, lang)} {t(lang, 'pixelUnit')}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleEquipTarget(inspectedBundle.id)}
              className={`touch-manipulation min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-extrabold border inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
                isInspectedEquipped
                  ? 'bg-emerald-600 border-emerald-400 text-[#FFFFFF]'
                  : 'bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border-[#FFCA28] text-[#0B1021]'
              }`}
            >
              {isInspectedEquipped && <Check className="w-4 h-4 shrink-0" />}
              <span>{isInspectedEquipped ? t(lang, 'equippedPrefix') : t(lang, 'equipBundle')}</span>
            </button>

            {onEquipAndPlay && (
              <button
                type="button"
                onClick={() => onEquipAndPlay(inspectedBundle.id, targetSide)}
                className="touch-manipulation min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-extrabold bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/75 text-[#FFFFFF] inline-flex items-center gap-2 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Play className="w-4 h-4 fill-[#FFFFFF] text-[#FFFFFF] shrink-0" />
                <span>{t(lang, 'playNow')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-[#2A3868] bg-[#141B33] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0B1021] border border-[#2A3868] rounded-xl">
            {BUNDLE_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`touch-manipulation active:scale-95 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FFB000] text-[#0B1021] shadow-xs'
                      : 'text-slate-200 hover:text-[#FFFFFF] hover:bg-[#141B33]'
                  }`}
                >
                  {getLocalizedCategoryLabel(lang, cat.id, cat.label)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 w-full lg:w-80 shrink-0">
            <span className="text-xs font-mono-num tabular-nums font-bold text-[#FFB000] whitespace-nowrap shrink-0">
              {td(filteredBundles.length, lang)}/{td(CHARACTER_BUNDLES.length, lang)}
            </span>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(lang, 'searchBundlesPlaceholder')}
                aria-label={t(lang, 'searchBundlesPlaceholder')}
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#0B1021] border border-[#2A3868] rounded-xl text-xs sm:text-sm font-semibold text-[#FFFFFF] placeholder:text-slate-400 focus:outline-none focus:border-[#FFB000]"
              />
            </div>
          </div>
        </div>

        {/* Scrollable 230-Bundle Grid */}
        <div className="md:flex-1 md:min-h-0 md:overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-5 bg-[#0B1021]">
          {filteredBundles.length === 0 ? (
            <div className="py-12 text-center text-sm font-semibold text-slate-200">
              {t(lang, 'noBundlesMatch', { query })}
            </div>
          ) : (
            <>
              {tier5Filtered.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-cyan-300 mb-2.5">
                    <span>⚡ {t(lang, 'tier35Twin10Section')}</span>
                    <span className="font-mono-num tabular-nums text-[#FFB000]">
                      {td(tier5Filtered.length, lang)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {tier5Filtered.map((bundle) => {
                      const isP1 = canPickOpponent && bundle.id === equippedBundleId;
                      const isP2 = canPickOpponent && bundle.id === opponentBundleId;
                      const sideTag = isP1 && isP2 ? 'P1·P2' : isP1 ? 'P1' : isP2 ? 'P2' : null;
                      return (
                        <BundleCard
                          key={bundle.id}
                          lang={lang}
                          bundle={bundle}
                          isEquipped={bundle.id === activeBundleId}
                          isSelected={bundle.id === inspectedId}
                          sideTag={sideTag}
                          onPick={handlePickBundle}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {tier1Filtered.length > 0 && (
                <div className={tier5Filtered.length > 0 ? 'pt-4 border-t border-white/10' : ''}>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#DDD6FE] mb-2.5">
                    <span>★ {t(lang, 'featuredTop10Section')}</span>
                    <span className="font-mono-num tabular-nums text-[#FFB000]">
                      {td(tier1Filtered.length, lang)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {tier1Filtered.map((bundle) => {
                      const isP1 = canPickOpponent && bundle.id === equippedBundleId;
                      const isP2 = canPickOpponent && bundle.id === opponentBundleId;
                      const sideTag = isP1 && isP2 ? 'P1·P2' : isP1 ? 'P1' : isP2 ? 'P2' : null;
                      return (
                        <BundleCard
                          key={bundle.id}
                          lang={lang}
                          bundle={bundle}
                          isEquipped={bundle.id === activeBundleId}
                          isSelected={bundle.id === inspectedId}
                          sideTag={sideTag}
                          onPick={handlePickBundle}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {tier2Filtered.length > 0 && (
                <div className={tier5Filtered.length > 0 || tier1Filtered.length > 0 ? 'pt-4 border-t border-white/10' : ''}>
                  <div className="flex items-center justify-between text-xs font-extrabold text-sky-300 mb-2.5">
                    <span>◆ {t(lang, 'eliteMedium100Section')}</span>
                    <span className="font-mono-num tabular-nums text-sky-300">
                      {td(tier2Filtered.length, lang)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {tier2Filtered.map((bundle) => {
                      const isP1 = canPickOpponent && bundle.id === equippedBundleId;
                      const isP2 = canPickOpponent && bundle.id === opponentBundleId;
                      const sideTag = isP1 && isP2 ? 'P1·P2' : isP1 ? 'P1' : isP2 ? 'P2' : null;
                      return (
                        <BundleCard
                          key={bundle.id}
                          lang={lang}
                          bundle={bundle}
                          isEquipped={bundle.id === activeBundleId}
                          isSelected={bundle.id === inspectedId}
                          sideTag={sideTag}
                          onPick={handlePickBundle}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {tier3Filtered.length > 0 && (
                <div className={tier5Filtered.length > 0 || tier1Filtered.length > 0 || tier2Filtered.length > 0 ? 'pt-4 border-t border-white/10' : ''}>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#FFB000] mb-2.5">
                    <span>● {t(lang, 'classicMedium100Section')}</span>
                    <span className="font-mono-num tabular-nums text-slate-200">
                      {td(tier3Filtered.length, lang)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {tier3Filtered.map((bundle) => {
                      const isP1 = canPickOpponent && bundle.id === equippedBundleId;
                      const isP2 = canPickOpponent && bundle.id === opponentBundleId;
                      const sideTag = isP1 && isP2 ? 'P1·P2' : isP1 ? 'P1' : isP2 ? 'P2' : null;
                      return (
                        <BundleCard
                          key={bundle.id}
                          lang={lang}
                          bundle={bundle}
                          isEquipped={bundle.id === activeBundleId}
                          isSelected={bundle.id === inspectedId}
                          sideTag={sideTag}
                          onPick={handlePickBundle}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {tier4Filtered.length > 0 && (
                <div className={tier5Filtered.length > 0 || tier1Filtered.length > 0 || tier2Filtered.length > 0 || tier3Filtered.length > 0 ? 'pt-4 border-t border-white/10' : ''}>
                  <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-emerald-300 mb-2.5">
                    <span>◇ {t(lang, 'lightRecon10Section')}</span>
                    <span className="font-mono-num tabular-nums text-emerald-300">
                      {td(tier4Filtered.length, lang)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {tier4Filtered.map((bundle) => {
                      const isP1 = canPickOpponent && bundle.id === equippedBundleId;
                      const isP2 = canPickOpponent && bundle.id === opponentBundleId;
                      const sideTag = isP1 && isP2 ? 'P1·P2' : isP1 ? 'P1' : isP2 ? 'P2' : null;
                      return (
                        <BundleCard
                          key={bundle.id}
                          lang={lang}
                          bundle={bundle}
                          isEquipped={bundle.id === activeBundleId}
                          isSelected={bundle.id === inspectedId}
                          sideTag={sideTag}
                          onPick={handlePickBundle}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
