import * as THREE from 'three';
import {
  GRAND_MARKET_GATE_POS,
  ROYAL_PORTAL_ACTIVATION_CENTER,
  ROYAL_PORTAL_CROSS_TRIGGER_RADIUS,
  ROYAL_PORTAL_PROXIMITY_RADIUS,
} from './pathfinding';

export interface RoyalPortalGateHandle {
  root: THREE.Group;
  syncUnlocked: (unlocked: boolean, progressPercent: number) => void;
  update: (dt: number, elapsed: number, proximity01?: number, transitionBoost01?: number) => void;
  dispose: () => void;
}

export type RoyalPortalTransitionPhase = 'idle' | 'entering' | 'handing_off';

export interface RoyalPortalTransitionSnapshot {
  phase: RoyalPortalTransitionPhase;
  active: boolean;
  progress01: number;
  surgeBoost01: number;
  veilOpacity: number;
}

/**
 * Pure deterministic controller for the cinematic Royal Portal transition.
 * - Prevents duplicate triggers while a warp is in progress.
 * - Drives portal swirl/ring intensification + camera focus + royal veil opacity.
 * - Invokes `onApex` exactly once at the portal crossing climax.
 * - Guarantees bounded duration via a safety timeout so the player is never permanently stuck.
 */
export class RoyalPortalTransitionController {
  private phase: RoyalPortalTransitionPhase = 'idle';
  private elapsedSec = 0;
  private handoffElapsedSec = 0;
  private apexDispatched = false;
  private onApexCallback: (() => void) | null = null;

  public readonly enterDurationSec: number;
  public readonly maxHandoffSec: number;

  constructor(enterDurationSec = 0.95, maxHandoffSec = 4.5) {
    this.enterDurationSec = Math.max(0.25, enterDurationSec);
    this.maxHandoffSec = Math.max(1.5, maxHandoffSec);
  }

  public isActive(): boolean {
    return this.phase !== 'idle';
  }

  public getPhase(): RoyalPortalTransitionPhase {
    return this.phase;
  }

  public trigger(onApex: () => void): boolean {
    if (this.phase !== 'idle') {
      return false;
    }
    this.phase = 'entering';
    this.elapsedSec = 0;
    this.handoffElapsedSec = 0;
    this.apexDispatched = false;
    this.onApexCallback = onApex;
    return true;
  }

  public step(dt: number): RoyalPortalTransitionSnapshot {
    const safeDt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));

    if (this.phase === 'entering') {
      this.elapsedSec += safeDt;
      const p = Math.min(1, this.elapsedSec / this.enterDurationSec);
      if (p >= 1 && !this.apexDispatched) {
        this.apexDispatched = true;
        this.phase = 'handing_off';
        this.handoffElapsedSec = 0;
        const cb = this.onApexCallback;
        this.onApexCallback = null;
        if (cb) cb();
      }
    } else if (this.phase === 'handing_off') {
      this.handoffElapsedSec += safeDt;
      if (this.handoffElapsedSec >= this.maxHandoffSec) {
        // Safety release: never lock controls indefinitely
        this.reset();
      }
    }

    return this.getSnapshot();
  }

  public complete(): void {
    this.reset();
  }

  public reset(): void {
    this.phase = 'idle';
    this.elapsedSec = 0;
    this.handoffElapsedSec = 0;
    this.apexDispatched = false;
    this.onApexCallback = null;
  }

  public getSnapshot(): RoyalPortalTransitionSnapshot {
    if (this.phase === 'idle') {
      return {
        phase: 'idle',
        active: false,
        progress01: 0,
        surgeBoost01: 0,
        veilOpacity: 0,
      };
    }
    if (this.phase === 'entering') {
      const p = Math.max(0, Math.min(1, this.elapsedSec / this.enterDurationSec));
      // Smooth quadratic ease-in for energy surge; veil blooms cleanly in second half
      const surge = p * (2 - p);
      const veil = p < 0.42 ? 0 : Math.min(1, (p - 0.42) / 0.58);
      return {
        phase: 'entering',
        active: true,
        progress01: p,
        surgeBoost01: surge,
        veilOpacity: veil,
      };
    }
    return {
      phase: 'handing_off',
      active: true,
      progress01: 1,
      surgeBoost01: 1,
      veilOpacity: 1,
    };
  }
}

export function computeRoyalPortalProximity(playerX: number, playerZ: number): {
  distanceToCenter: number;
  proximity01: number;
  crossedCore: boolean;
} {
  const dx = playerX - ROYAL_PORTAL_ACTIVATION_CENTER.x;
  const dz = playerZ - ROYAL_PORTAL_ACTIVATION_CENTER.z;
  const dist = Math.hypot(dx, dz);
  const proximity01 = Math.max(
    0,
    Math.min(1, 1 - (dist - 0.85) / Math.max(0.5, ROYAL_PORTAL_PROXIMITY_RADIUS - 0.85)),
  );
  // Player crosses the core when stepping onto the threshold / inside the arched opening
  const crossedCore =
    dist <= ROYAL_PORTAL_CROSS_TRIGGER_RADIUS &&
    Math.abs(dx) <= 1.25 &&
    playerZ <= ROYAL_PORTAL_ACTIVATION_CENTER.z + 0.65 &&
    playerZ >= GRAND_MARKET_GATE_POS.z - 0.65;
  return {
    distanceToCenter: dist,
    proximity01,
    crossedCore,
  };
}

// ---------------------------------------------------------------------------
// Procedural PBR Textures (Cream Sandstone, Relief, Banners, Runes, Glow)
// ---------------------------------------------------------------------------

function createRoyalSandstoneTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const cDiff = document.createElement('canvas');
  cDiff.width = size;
  cDiff.height = size;
  const ctx = cDiff.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bCtx = cBump.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const rCtx = cRough.getContext('2d')!;

  // Base cream/sandstone tone matching Shop #1 limestone floor
  ctx.fillStyle = '#e7dac2';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#b8b8b8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  const cols = 4;
  const colW = size / cols;

  // Deterministic pseudo-random helper
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < rows; row++) {
    const offsetX = row % 2 === 0 ? 0 : colW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offsetX;
      const by = row * rowH;
      const shade = Math.floor((rand() - 0.5) * 18);
      const r = Math.min(255, Math.max(195, 232 + shade));
      const g = Math.min(255, Math.max(182, 219 + shade));
      const b = Math.min(255, Math.max(155, 194 + shade));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);

      // Subtle bevel highlight on top/left of each dressed stone block
      ctx.fillStyle = 'rgba(255,250,240,0.28)';
      ctx.fillRect(bx + 2, by + 2, colW - 4, 2);
      ctx.fillStyle = 'rgba(135,112,82,0.22)';
      ctx.fillRect(bx + 2, by + rowH - 4, colW - 4, 2);

      // Bump height & roughness variation per ashlar block
      const bVal = 175 + Math.floor(rand() * 45);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);

      const rVal = 185 + Math.floor(rand() * 42);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
    }

    // Crisp mortar groove
    ctx.fillStyle = '#bda98a';
    ctx.fillRect(0, row * rowH, size, 2);
    bCtx.fillStyle = '#4a4a4a';
    bCtx.fillRect(0, row * rowH, size, 3);
    rCtx.fillStyle = '#f2f2f2';
    rCtx.fillRect(0, row * rowH, size, 3);
  }

  // Fine sandstone grain speckles
  for (let i = 0; i < 650; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,250,238,0.22)' : 'rgba(148,125,94,0.18)';
    ctx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = light ? 'rgba(235,235,235,0.22)' : 'rgba(95,95,95,0.22)';
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.4, 2.2);

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.4, 2.2);

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.4, 2.2);

  return { map, bumpMap, roughnessMap };
}

function createRoyalBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Rich royal sapphire gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1e3a8a');
  grad.addColorStop(0.6, '#172554');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Double gold vertical border trim
  ctx.strokeStyle = '#f5c249';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 108, 236);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 92, 220);

  // Heraldic golden crown + crossed diamond emblem in center
  ctx.save();
  ctx.translate(64, 108);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-24, 12);
  ctx.lineTo(-28, -14);
  ctx.lineTo(-10, -2);
  ctx.lineTo(0, -24);
  ctx.lineTo(10, -2);
  ctx.lineTo(28, -14);
  ctx.lineTo(24, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(-24, 14, 48, 8);

  // Subtle gold chevron below emblem
  ctx.strokeStyle = '#f5c249';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-26, 46);
  ctx.lineTo(0, 68);
  ctx.lineTo(26, 46);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalRuneRingTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Delicate outer concentric golden circle
  ctx.strokeStyle = 'rgba(253, 224, 130, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // 12 royal geometric rune sigils evenly arranged along the ring
  const glyphCount = 12;
  for (let i = 0; i < glyphCount; i++) {
    const a = (i / glyphCount) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 97, cy + Math.sin(a) * 97);
    ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(196, 181, 253, 0.92)';
    ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.7)' : 'rgba(147, 197, 253, 0.65)';
    ctx.lineWidth = 2.2;

    if (i % 3 === 0) {
      // Royal diamond star
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (i % 3 === 1) {
      // Mini crown sigil
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.lineTo(-7, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(2, 0);
      ctx.lineTo(7, -4);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Twin-chevron arcane glyph
      ctx.beginPath();
      ctx.moveTo(-5, 5);
      ctx.lineTo(0, -5);
      ctx.lineTo(5, 5);
      ctx.moveTo(-3, 1);
      ctx.lineTo(3, 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
  g.addColorStop(0.28, 'rgba(96, 165, 250, 0.56)');
  g.addColorStop(0.6, 'rgba(139, 92, 246, 0.28)');
  g.addColorStop(1, 'rgba(30, 58, 138, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawGatePlaque(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  unlocked: boolean,
  percent: number,
): void {
  ctx.clearRect(0, 0, w, h);

  // Ornate dark royal-navy & gold tablet
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (unlocked) {
    bg.addColorStop(0, 'rgba(22, 34, 78, 0.94)');
    bg.addColorStop(1, 'rgba(12, 20, 50, 0.96)');
  } else {
    bg.addColorStop(0, 'rgba(34, 38, 52, 0.92)');
    bg.addColorStop(1, 'rgba(20, 24, 34, 0.95)');
  }
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 20);
  ctx.fill();

  ctx.strokeStyle = unlocked ? '#f6c74a' : '#8e9ab0';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 32px Cairo, system-ui, sans-serif';
  ctx.fillStyle = unlocked ? '#fef08a' : '#e2e8f0';
  ctx.fillText(unlocked ? 'بوابة السوق الكبير الملكية' : 'البوابة الملكية — مقفلة', w / 2, h * 0.39);

  ctx.font = '700 22px Cairo, system-ui, sans-serif';
  ctx.fillStyle = unlocked ? '#93c5fd' : '#cbd5e1';
  ctx.fillText(
    unlocked ? 'ادخل البوابة للانتقال إلى قلب المملكة' : `تقدم ختم المرحلة الأولى: ${percent}%`,
    w / 2,
    h * 0.72,
  );
}

// ---------------------------------------------------------------------------
// Custom Lightweight Royal Portal Core Shader (Royal Blue + Purple + Gold)
// ---------------------------------------------------------------------------

const PORTAL_CORE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vLocalPos;
  void main() {
    vUv = uv;
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_CORE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uUnlock;
  uniform float uSurge;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    // Normalize coordinates around the portal arch interior center
    vec2 p = vec2(vLocalPos.x / 1.32, (vLocalPos.y - 2.25) / 2.25);
    float r = length(p);
    float angle = atan(p.y, p.x);

    float speed = mix(0.45, 1.35, uUnlock) + uSurge * 2.4;
    float t = uTime * speed;

    // Multi-layered optical vortex & swirling filaments
    float twist = angle + (2.6 - r * 1.45) * (1.2 + uSurge * 0.85) - t * 1.25;
    float swirlA = sin(twist * 3.0 + r * 6.5 - t * 1.6) * 0.5 + 0.5;
    float swirlB = sin(angle * 5.0 - r * 9.0 + t * 2.1 + swirlA * 1.4) * 0.5 + 0.5;

    // Concentric pulsing energy rings (creating deep portal tunnel illusion)
    float rings = sin(r * 15.0 - t * 3.2) * 0.5 + 0.5;
    rings = smoothstep(0.58, 0.98, rings) * (1.0 - smoothstep(0.0, 1.12, r) * 0.35);

    // Core depth center glow
    float coreGlow = exp(-r * r * (2.6 - uSurge * 0.9));

    // Royal palette: deep indigo abyss -> royal blue -> amethyst violet -> radiant gold
    vec3 abyssColor = vec3(0.05, 0.09, 0.28);
    vec3 royalBlue = vec3(0.14, 0.42, 0.94);
    vec3 royalPurple = vec3(0.52, 0.24, 0.88);
    vec3 royalGold = vec3(1.0, 0.82, 0.32);
    vec3 whiteGold = vec3(1.0, 0.97, 0.84);

    vec3 col = mix(abyssColor, royalBlue, clamp(swirlA * 0.85 + 0.15, 0.0, 1.0));
    col = mix(col, royalPurple, swirlB * 0.58);

    // Golden vortex ribbons + rings
    float goldFilaments = smoothstep(0.64, 0.95, swirlA * swirlB + rings * 0.35);
    col = mix(col, royalGold, goldFilaments * (0.48 + uUnlock * 0.36 + uSurge * 0.25));
    col += royalGold * rings * (0.22 + uUnlock * 0.35 + uSurge * 0.42);
    col += mix(royalBlue, whiteGold, 0.62 + uSurge * 0.35) * coreGlow * (0.55 + uUnlock * 0.5 + uSurge * 0.7);

    // Outer frame energy rim
    float rim = smoothstep(0.68, 1.02, r);
    col += mix(royalPurple, royalGold, 0.65) * rim * (0.38 + uUnlock * 0.45 + uSurge * 0.45);

    // Sealed/locked state keeps a mystical muted sapphire-slate veil until unlocked
    vec3 lockedTone = mix(vec3(0.16, 0.22, 0.38), col * 0.55, 0.52);
    col = mix(lockedTone, col, uUnlock);

    float alpha = mix(0.46, 0.84, uUnlock) + coreGlow * 0.12 + rim * 0.1 + uSurge * 0.14;
    alpha = clamp(alpha, 0.38, 0.96);

    gl_FragColor = vec4(col, alpha);
  }
`;

// ---------------------------------------------------------------------------
// Architectural Builders (Columns, Arch, Kingdom Crest, Banners, Lanterns)
// ---------------------------------------------------------------------------

function createArchShape(outerRadius: number, innerRadius: number, legHeight: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-outerRadius, 0);
  s.lineTo(-outerRadius, legHeight);
  s.absarc(0, legHeight, outerRadius, Math.PI, 0, true);
  s.lineTo(outerRadius, 0);
  s.lineTo(innerRadius, 0);
  s.lineTo(innerRadius, legHeight);
  s.absarc(0, legHeight, innerRadius, 0, Math.PI, false);
  s.lineTo(-innerRadius, 0);
  s.closePath();
  return s;
}

function createPortalOpeningShape(halfWidth: number, legHeight: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-halfWidth, 0);
  s.lineTo(-halfWidth, legHeight);
  s.absarc(0, legHeight, halfWidth, Math.PI, 0, true);
  s.lineTo(halfWidth, 0);
  s.closePath();
  return s;
}

function createBeveledColumnShaftGeo(w: number, d: number, h: number): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const ch = 0.14; // chamfered corners for refined silhouette
  const shape = new THREE.Shape();
  shape.moveTo(-hw + ch, -hd);
  shape.lineTo(hw - ch, -hd);
  shape.lineTo(hw, -hd + ch);
  shape.lineTo(hw, hd - ch);
  shape.lineTo(hw - ch, hd);
  shape.lineTo(-hw + ch, hd);
  shape.lineTo(-hw, hd - ch);
  shape.lineTo(-hw, -hd + ch);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  // Extrude runs along +Z; rotate so column rises along +Y cleanly from y = 0..h
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildRoyalColumn(
  side: -1 | 1,
  sharedGeos: {
    baseTier1: THREE.BoxGeometry;
    baseTier2: THREE.BoxGeometry;
    baseTier3: THREE.BoxGeometry;
    shaft: THREE.ExtrudeGeometry;
    ashlarBand: THREE.BoxGeometry;
    goldRail: THREE.BoxGeometry;
    goldCollar: THREE.BoxGeometry;
    reliefPlaque: THREE.BoxGeometry;
    reliefDiamond: THREE.OctahedronGeometry;
    capTier1: THREE.BoxGeometry;
    capTier2: THREE.BoxGeometry;
    capTier3: THREE.BoxGeometry;
    capGoldBand: THREE.BoxGeometry;
    lanternGlass: THREE.CylinderGeometry;
    lanternCap: THREE.ConeGeometry;
  },
  mats: {
    stone: THREE.MeshStandardMaterial;
    trimStone: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    iron: THREE.MeshStandardMaterial;
    lanternGlow: THREE.MeshStandardMaterial;
  },
): { group: THREE.Group; lanternGlowMesh: THREE.Mesh } {
  const col = new THREE.Group();

  // 1. Stepped broad stone plinth base (grounded securely into dais)
  const b1 = new THREE.Mesh(sharedGeos.baseTier1, mats.stone);
  b1.position.y = 0.34;
  b1.castShadow = true;
  b1.receiveShadow = true;
  col.add(b1);

  const b2 = new THREE.Mesh(sharedGeos.baseTier2, mats.trimStone);
  b2.position.y = 0.64;
  b2.castShadow = true;
  b2.receiveShadow = true;
  col.add(b2);

  const b3 = new THREE.Mesh(sharedGeos.baseTier3, mats.stone);
  b3.position.y = 0.92;
  b3.castShadow = true;
  b3.receiveShadow = true;
  col.add(b3);

  // Base gilded collar molding
  const baseGold = new THREE.Mesh(sharedGeos.goldCollar, mats.gold);
  baseGold.position.y = 1.07;
  col.add(baseGold);

  // 2. Massive beveled stone shaft (y = 1.06 .. 4.18)
  const shaft = new THREE.Mesh(sharedGeos.shaft, mats.stone);
  shaft.position.y = 1.08;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  col.add(shaft);

  // Subtle stepped stone-course bands along shaft for rich masonry thickness variation
  [1.68, 2.58, 3.48].forEach((by) => {
    const band = new THREE.Mesh(sharedGeos.ashlarBand, mats.trimStone);
    band.position.y = by;
    band.castShadow = true;
    band.receiveShadow = true;
    col.add(band);
  });

  // Metallic golden framing rails on all 4 vertical corners of the shaft
  const cornerOff = 0.56;
  const cornerCoords: Array<[number, number]> = [
    [-cornerOff, -cornerOff],
    [cornerOff, -cornerOff],
    [-cornerOff, cornerOff],
    [cornerOff, cornerOff],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const rail = new THREE.Mesh(sharedGeos.goldRail, mats.gold);
    rail.position.set(cx, 2.62, cz);
    col.add(rail);
  });

  // Mid-shaft golden belt + embossed decorative relief panels (front & outer faces)
  const midGold = new THREE.Mesh(sharedGeos.goldCollar, mats.gold);
  midGold.position.y = 2.58;
  col.add(midGold);

  [1.92, 3.16].forEach((ry) => {
    const frontPlaque = new THREE.Mesh(sharedGeos.reliefPlaque, mats.trimStone);
    frontPlaque.position.set(0, ry, 0.64);
    col.add(frontPlaque);

    const gem = new THREE.Mesh(sharedGeos.reliefDiamond, mats.gold);
    gem.position.set(0, ry, 0.69);
    gem.scale.set(0.8, 1.35, 0.42);
    col.add(gem);
  });

  // 3. Carved Royal Capital (multi-tiered cantilevered cornice + gold trim)
  const c1 = new THREE.Mesh(sharedGeos.capTier1, mats.trimStone);
  c1.position.y = 4.24;
  c1.castShadow = true;
  col.add(c1);

  const capGold = new THREE.Mesh(sharedGeos.capGoldBand, mats.gold);
  capGold.position.y = 4.38;
  col.add(capGold);

  const c2 = new THREE.Mesh(sharedGeos.capTier2, mats.stone);
  c2.position.y = 4.54;
  c2.castShadow = true;
  col.add(c2);

  const c3 = new THREE.Mesh(sharedGeos.capTier3, mats.trimStone);
  c3.position.y = 4.74;
  c3.castShadow = true;
  c3.receiveShadow = true;
  col.add(c3);

  // 4. Mounted Royal Brass Lantern on the front-inner face flanking the archway
  const lanternX = -side * 0.42;
  const lanternZ = 0.86;
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(lanternX, 3.22, lanternZ);

  const bracketArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.42), mats.gold);
  bracketArm.position.set(0, 0.18, -0.18);
  lanternGroup.add(bracketArm);

  const bracketScroll = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), mats.iron);
  bracketScroll.position.set(0, 0.05, -0.26);
  bracketScroll.rotation.x = 0.55;
  lanternGroup.add(bracketScroll);

  const lanternRoof = new THREE.Mesh(sharedGeos.lanternCap, mats.gold);
  lanternRoof.position.y = 0.1;
  lanternGroup.add(lanternRoof);

  const lanternGlowMesh = new THREE.Mesh(sharedGeos.lanternGlass, mats.lanternGlow);
  lanternGlowMesh.position.y = -0.1;
  lanternGroup.add(lanternGlowMesh);

  const lanternBottom = new THREE.Mesh(sharedGeos.lanternCap, mats.gold);
  lanternBottom.rotation.x = Math.PI;
  lanternBottom.scale.set(0.75, 0.65, 0.75);
  lanternBottom.position.y = -0.3;
  lanternGroup.add(lanternBottom);

  col.add(lanternGroup);

  return { group: col, lanternGlowMesh };
}

function buildKingdomCrest(mats: {
  stone: THREE.MeshStandardMaterial;
  trimStone: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  royalBlue: THREE.MeshStandardMaterial;
}): THREE.Group {
  const crest = new THREE.Group();

  // 1. Sculpted stone & gold heraldic medallion backing mounted at arch keystone
  const backDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.94, 0.24, 16), mats.trimStone);
  backDisc.rotation.x = Math.PI / 2;
  backDisc.castShadow = true;
  crest.add(backDisc);

  const goldBezel = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.075, 10, 24), mats.gold);
  goldBezel.position.z = 0.08;
  crest.add(goldBezel);

  const innerField = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.08, 16), mats.royalBlue);
  innerField.rotation.x = Math.PI / 2;
  innerField.position.z = 0.1;
  crest.add(innerField);

  // 2. Two Crossed Royal Swords behind/framing the castle
  [-1, 1].forEach((dir) => {
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.045), mats.steel);
    blade.position.y = 0.22;
    sword.add(blade);

    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.22, 4), mats.steel);
    bladeTip.rotation.y = Math.PI / 4;
    bladeTip.position.y = 1.1;
    sword.add(bladeTip);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.085), mats.gold);
    guard.position.y = -0.5;
    sword.add(guard);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.34, 8), mats.royalBlue);
    grip.position.y = -0.7;
    sword.add(grip);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mats.gold);
    pommel.position.y = -0.9;
    sword.add(pommel);

    sword.rotation.z = dir * 0.68;
    sword.position.set(0, 0.05, 0.19);
    crest.add(sword);
  });

  // 3. Sculpted Miniature 3-Turret Kingdom Castle in front of the crossed swords
  const castle = new THREE.Group();
  castle.position.set(0, -0.06, 0.29);

  const keep = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.24), mats.trimStone);
  keep.position.y = 0.08;
  castle.add(keep);

  const gateDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.06), mats.gold);
  gateDoor.position.set(0, -0.1, 0.11);
  castle.add(gateDoor);

  // Flanking cylindrical turrets with golden-trimmed royal spires
  [-0.34, 0.34].forEach((tx) => {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 10), mats.stone);
    turret.position.set(tx, 0.06, 0.02);
    castle.add(turret);

    const turretRoof = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 10), mats.royalBlue);
    turretRoof.position.set(tx, 0.56, 0.02);
    castle.add(turretRoof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mats.gold);
    finial.position.set(tx, 0.72, 0.02);
    castle.add(finial);
  });

  // Central keep roof & battlements
  const keepSpire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 6), mats.gold);
  keepSpire.position.set(0, 0.58, 0.0);
  castle.add(keepSpire);

  [-0.18, 0, 0.18].forEach((mx) => {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.26), mats.trimStone);
    merlon.position.set(mx, 0.45, 0);
    castle.add(merlon);
  });
  crest.add(castle);

  // 4. Golden Royal Crown poised proudly atop the Kingdom Crest
  const crown = new THREE.Group();
  crown.position.set(0, 1.06, 0.22);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.18, 12), mats.gold);
  crown.add(band);

  for (let i = 0; i < 5; i++) {
    const angle = ((i - 2) / 2) * 0.92;
    const spikeH = i === 2 ? 0.34 : i === 1 || i === 3 ? 0.26 : 0.2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, spikeH, 4), mats.gold);
    spike.position.set(Math.sin(angle) * 0.29, 0.09 + spikeH * 0.48, Math.cos(angle) * 0.16);
    spike.rotation.z = -angle * 0.22;
    crown.add(spike);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), mats.gold);
    orb.position.set(Math.sin(angle) * 0.31, 0.09 + spikeH + 0.03, Math.cos(angle) * 0.17);
    crown.add(orb);
  }

  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.royalBlue);
  crownGem.position.set(0, 0.0, 0.35);
  crownGem.scale.set(0.9, 1.15, 0.65);
  crown.add(crownGem);

  crest.add(crown);
  return crest;
}

function buildRoyalBannerStandard(
  side: -1 | 1,
  mats: {
    stone: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    banner: THREE.MeshStandardMaterial;
  },
): { group: THREE.Group; clothMesh: THREE.Mesh } {
  const g = new THREE.Group();

  // Grounded stone pedestal socket
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.56, 8), mats.stone);
  socket.position.y = 0.28;
  socket.castShadow = true;
  socket.receiveShadow = true;
  g.add(socket);

  const socketRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 14), mats.gold);
  socketRing.rotation.x = Math.PI / 2;
  socketRing.position.y = 0.56;
  g.add(socketRing);

  // Tall gilded pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 4.45, 10), mats.gold);
  pole.position.y = 2.65;
  pole.castShadow = true;
  g.add(pole);

  // Spearhead crown finial
  const spear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), mats.gold);
  spear.position.y = 5.02;
  g.add(spear);

  // Crossbar arm holding the royal banner
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.06, 8), mats.gold);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 4.48, 0.08);
  g.add(bar);

  [-0.54, 0.54].forEach((bx) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.gold);
    cap.position.set(bx, 4.48, 0.08);
    g.add(cap);
  });

  // Swallowtail heraldic banner shape
  const bannerShape = new THREE.Shape();
  bannerShape.moveTo(-0.44, 0);
  bannerShape.lineTo(0.44, 0);
  bannerShape.lineTo(0.44, -2.05);
  bannerShape.lineTo(0, -1.68);
  bannerShape.lineTo(-0.44, -2.05);
  bannerShape.closePath();

  const clothGeo = new THREE.ShapeGeometry(bannerShape, 4);
  // Map UVs cleanly across [0..1]
  const posAttr = clothGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvArr[i * 2] = (x + 0.44) / 0.88;
    uvArr[i * 2 + 1] = 1 + y / 2.05;
  }
  clothGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  const clothMesh = new THREE.Mesh(clothGeo, mats.banner);
  clothMesh.position.set(0, 4.44, 0.12);
  clothMesh.castShadow = true;
  g.add(clothMesh);

  g.position.set(side * 3.12, 0.0, 0.62);
  return { group: g, clothMesh };
}

// ---------------------------------------------------------------------------
// Main Factory: Create the Monumental Royal Portal Gate
// ---------------------------------------------------------------------------

export function createRoyalPortalGate(
  interactables: THREE.Object3D[],
): RoyalPortalGateHandle {
  const root = new THREE.Group();
  root.name = 'royal_portal_gate';
  root.position.set(GRAND_MARKET_GATE_POS.x, 0, GRAND_MARKET_GATE_POS.z);
  // Face South (+Z) head-on to the isometric camera & approaching avenue
  root.rotation.y = 0;

  // Shared PBR Textures & Materials
  const sandstoneTex = createRoyalSandstoneTextures();
  const bannerTex = createRoyalBannerTexture();
  const runeRingTex = createPortalRuneRingTexture();
  const groundGlowTex = createGroundGlowTexture();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sandstoneTex.map,
    bumpMap: sandstoneTex.bumpMap,
    bumpScale: 0.035,
    roughnessMap: sandstoneTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
  });

  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead6,
    bumpMap: sandstoneTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.76,
    metalness: 0.06,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c449,
    roughness: 0.24,
    metalness: 0.86,
    emissive: 0x6b4504,
    emissiveIntensity: 0.22,
  });

  const energyRingGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffdf73,
    roughness: 0.18,
    metalness: 0.9,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    roughness: 0.22,
    metalness: 0.9,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    roughness: 0.48,
    metalness: 0.72,
  });

  const royalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.36,
    metalness: 0.32,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.28,
  });

  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb732,
    emissiveIntensity: 1.45,
    roughness: 0.18,
  });

  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.74,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // -------------------------------------------------------------------------
  // 1. Grounded Monumental Stone Dais & Ceremonial Entrance Steps
  // -------------------------------------------------------------------------
  const dais = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 3.2), stoneMat);
  dais.position.set(0, 0.07, 0.15);
  dais.receiveShadow = true;
  dais.castShadow = true;
  root.add(dais);

  // Subtle recessed dark-stone archway threshold slab
  const thresholdMat = new THREE.MeshStandardMaterial({
    color: 0xc9b99c,
    roughness: 0.78,
    metalness: 0.08,
  });
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.06, 2.2), thresholdMat);
  threshold.position.set(0, 0.21, 0.35);
  threshold.receiveShadow = true;
  root.add(threshold);

  // Three stepped ceremonial entrance stairs descending South (+Z) cleanly to Y = 0
  const stepSpecs = [
    { w: 4.5, h: 0.16, d: 0.65, y: 0.08, z: 1.88 },
    { w: 5.0, h: 0.11, d: 0.62, y: 0.045, z: 2.38 },
    { w: 5.45, h: 0.06, d: 0.56, y: 0.015, z: 2.86 },
  ];
  stepSpecs.forEach((sp, idx) => {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(sp.w, sp.h, sp.d),
      idx === 0 ? trimStoneMat : stoneMat,
    );
    step.position.set(0, sp.y, sp.z);
    step.receiveShadow = true;
    step.castShadow = true;
    root.add(step);
  });

  // Low flanking stone cheek-walls along the stairs with golden orb finials
  [-2.48, 2.48].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 1.38), trimStoneMat);
    cheek.position.set(cx, 0.22, 2.22);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    root.add(cheek);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), goldMat);
    orb.position.set(cx, 0.56, 2.66);
    orb.castShadow = true;
    root.add(orb);
  });

  // Grounded rear sculpted stone recess wall (matches collision & frames back of portal)
  const backFrameWall = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.72, 0.74), stoneMat);
  backFrameWall.position.set(0, 0.52, -1.06);
  backFrameWall.castShadow = true;
  backFrameWall.receiveShadow = true;
  root.add(backFrameWall);

  // -------------------------------------------------------------------------
  // 2. Two Massive Beveled Sandstone & Gold Columns (shared geometries)
  // -------------------------------------------------------------------------
  const sharedColumnGeos = {
    baseTier1: new THREE.BoxGeometry(1.76, 0.34, 1.76),
    baseTier2: new THREE.BoxGeometry(1.56, 0.28, 1.56),
    baseTier3: new THREE.BoxGeometry(1.38, 0.28, 1.38),
    shaft: createBeveledColumnShaftGeo(1.16, 1.16, 3.08),
    ashlarBand: new THREE.BoxGeometry(1.26, 0.16, 1.26),
    goldRail: new THREE.BoxGeometry(0.09, 3.12, 0.09),
    goldCollar: new THREE.BoxGeometry(1.34, 0.1, 1.34),
    reliefPlaque: new THREE.BoxGeometry(0.64, 0.72, 0.08),
    reliefDiamond: new THREE.OctahedronGeometry(0.14, 0),
    capTier1: new THREE.BoxGeometry(1.42, 0.16, 1.42),
    capTier2: new THREE.BoxGeometry(1.62, 0.2, 1.62),
    capTier3: new THREE.BoxGeometry(1.82, 0.22, 1.82),
    capGoldBand: new THREE.BoxGeometry(1.52, 0.1, 1.52),
    lanternGlass: new THREE.CylinderGeometry(0.15, 0.12, 0.34, 6),
    lanternCap: new THREE.ConeGeometry(0.21, 0.18, 6),
  };

  const colMats = {
    stone: stoneMat,
    trimStone: trimStoneMat,
    gold: goldMat,
    iron: ironMat,
    lanternGlow: lanternGlowMat,
  };

  const leftCol = buildRoyalColumn(-1, sharedColumnGeos, colMats);
  leftCol.group.position.set(-2.05, 0, 0);
  root.add(leftCol.group);

  const rightCol = buildRoyalColumn(1, sharedColumnGeos, colMats);
  rightCol.group.position.set(2.05, 0, 0);
  root.add(rightCol.group);

  // -------------------------------------------------------------------------
  // 3. Multi-Tiered Sculpted Architectural Arch + Instanced Voussoirs
  // -------------------------------------------------------------------------
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 4.55, 0);
  root.add(archGroup);

  // Primary outer beveled sandstone arch ring
  const outerArchShape = createArchShape(2.48, 1.46, 0.18);
  const outerArchGeo = new THREE.ExtrudeGeometry(outerArchShape, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 24,
  });
  outerArchGeo.translate(0, 0, -0.59);
  const outerArchMesh = new THREE.Mesh(outerArchGeo, stoneMat);
  outerArchMesh.castShadow = true;
  outerArchMesh.receiveShadow = true;
  archGroup.add(outerArchMesh);

  // Recessed inner coffered arch liner (adds architectural depth inside opening)
  const innerArchShape = createArchShape(1.54, 1.34, 0.16);
  const innerArchGeo = new THREE.ExtrudeGeometry(innerArchShape, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 24,
  });
  innerArchGeo.translate(0, 0, -0.46);
  const innerArchMesh = new THREE.Mesh(innerArchGeo, trimStoneMat);
  innerArchMesh.castShadow = true;
  archGroup.add(innerArchMesh);

  // Curved golden trim arch moldings on front (+Z) and back (-Z) faces
  const goldTrimInnerGeo = new THREE.TorusGeometry(1.42, 0.065, 10, 30, Math.PI);
  const goldTrimOuterGeo = new THREE.TorusGeometry(2.46, 0.08, 10, 32, Math.PI);
  const archGoldTrimMeshes: THREE.Mesh[] = [];
  [-0.63, 0.63].forEach((tz) => {
    const innerTrim = new THREE.Mesh(goldTrimInnerGeo, energyRingGoldMat);
    innerTrim.position.set(0, 0.18, tz);
    archGroup.add(innerTrim);
    archGoldTrimMeshes.push(innerTrim);

    const outerTrim = new THREE.Mesh(goldTrimOuterGeo, goldMat);
    outerTrim.position.set(0, 0.18, tz);
    archGroup.add(outerTrim);
  });

  // Instanced radial dressed stone voussoirs with subtle alternating projection (11 stones = 1 draw call)
  const voussoirCount = 11;
  const voussoirGeo = new THREE.BoxGeometry(0.42, 0.72, 1.32);
  const voussoirs = new THREE.InstancedMesh(voussoirGeo, trimStoneMat, voussoirCount);
  voussoirs.castShadow = true;
  voussoirs.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < voussoirCount; i++) {
    const t = i / (voussoirCount - 1);
    const angle = Math.PI * (0.1 + t * 0.8);
    const isCenter = i === Math.floor(voussoirCount / 2);
    const radialOffset = isCenter ? 2.08 : 1.98 + (i % 2 === 0 ? 0.05 : -0.02);
    dummy.position.set(
      Math.cos(angle) * radialOffset,
      0.18 + Math.sin(angle) * radialOffset,
      0,
    );
    dummy.rotation.set(0, 0, angle - Math.PI / 2);
    const scaleY = isCenter ? 1.24 : i % 2 === 0 ? 1.06 : 0.96;
    const scaleZ = isCenter ? 1.14 : i % 2 === 0 ? 1.04 : 0.98;
    dummy.scale.set(isCenter ? 1.18 : 1.0, scaleY, scaleZ);
    dummy.updateMatrix();
    voussoirs.setMatrixAt(i, dummy.matrix);
  }
  voussoirs.instanceMatrix.needsUpdate = true;
  archGroup.add(voussoirs);

  // Decorative stepped gold studs along the arch spandrel (InstancedMesh = 1 draw call)
  const studCount = 9;
  const studGeo = new THREE.OctahedronGeometry(0.095, 0);
  const studs = new THREE.InstancedMesh(studGeo, energyRingGoldMat, studCount);
  for (let i = 0; i < studCount; i++) {
    const t = i / (studCount - 1);
    const angle = Math.PI * (0.12 + t * 0.76);
    dummy.position.set(
      Math.cos(angle) * 2.02,
      0.18 + Math.sin(angle) * 2.02,
      0.72,
    );
    dummy.rotation.set(0, 0, angle);
    dummy.scale.set(1, 1, 0.55);
    dummy.updateMatrix();
    studs.setMatrixAt(i, dummy.matrix);
  }
  studs.instanceMatrix.needsUpdate = true;
  archGroup.add(studs);

  // Sculpted stone corner finials atop the two column capitals framing the arch shoulders
  [-2.05, 2.05].forEach((fx) => {
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.74), trimStoneMat);
    pedestal.position.set(fx, 5.1, 0);
    pedestal.castShadow = true;
    root.add(pedestal);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 6), goldMat);
    spire.position.set(fx, 5.74, 0);
    spire.castShadow = true;
    root.add(spire);
  });

  // -------------------------------------------------------------------------
  // 4. Kingdom Crest (Crossed Swords + Miniature Castle + Royal Crown)
  // -------------------------------------------------------------------------
  const kingdomCrest = buildKingdomCrest({
    stone: stoneMat,
    trimStone: trimStoneMat,
    gold: goldMat,
    steel: steelMat,
    royalBlue: royalBlueMat,
  });
  kingdomCrest.position.set(0, 7.12, 0.42);
  root.add(kingdomCrest);

  // -------------------------------------------------------------------------
  // 5. Royal Portal Core (Custom GLSL Vortex + Depth Layer + Rings + Runes)
  // -------------------------------------------------------------------------
  const portalCoreUniforms = {
    uTime: { value: 0 },
    uUnlock: { value: 0 },
    uSurge: { value: 0 },
  };
  const portalCoreMat = new THREE.ShaderMaterial({
    uniforms: portalCoreUniforms,
    vertexShader: PORTAL_CORE_VERT,
    fragmentShader: PORTAL_CORE_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const portalOpeningShape = createPortalOpeningShape(1.36, 4.46);
  const portalOpeningGeo = new THREE.ShapeGeometry(portalOpeningShape, 24);
  const portalCoreFront = new THREE.Mesh(portalOpeningGeo, portalCoreMat);
  portalCoreFront.position.set(0, 0.24, 0.08);
  root.add(portalCoreFront);

  // Recessed secondary translucent depth core for genuine 3D portal parallax
  const portalDepthMat = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const portalDepthPlane = new THREE.Mesh(portalOpeningGeo, portalDepthMat);
  portalDepthPlane.position.set(0, 0.24, -0.22);
  portalDepthPlane.scale.set(0.95, 0.96, 1);
  root.add(portalDepthPlane);

  // Interlocking Rotating Energy Rings inside the arched opening
  const outerEnergyRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.042, 10, 32),
    energyRingGoldMat,
  );
  outerEnergyRing.position.set(0, 2.65, 0.16);
  outerEnergyRing.scale.set(0.94, 1.38, 1);
  root.add(outerEnergyRing);

  const innerEnergyRingMat = new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerEnergyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.036, 8, 28),
    innerEnergyRingMat,
  );
  innerEnergyRing.position.set(0, 2.65, 0.2);
  innerEnergyRing.scale.set(0.92, 1.32, 1);
  root.add(innerEnergyRing);

  // Slowly orbiting royal rune halo inside the portal core
  const runePlaneMat = new THREE.MeshBasicMaterial({
    map: runeRingTex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const runePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 2.38), runePlaneMat);
  runePlane.position.set(0, 2.65, 0.24);
  root.add(runePlane);

  // Subtle royal ground lighting pool on the plaza threshold
  const groundGlowMat = new THREE.MeshBasicMaterial({
    map: groundGlowTex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.4), groundGlowMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.set(0, 0.25, 1.45);
  root.add(groundGlow);

  // Lightweight warm/royal portal accent light (no shadow map for crisp mobile FPS)
  const portalLight = new THREE.PointLight(0x60a5fa, 0.65, 11.5, 1.7);
  portalLight.position.set(0, 2.8, 1.4);
  root.add(portalLight);

  // -------------------------------------------------------------------------
  // 6. Instanced Orbiting Luminous Particles around the Portal Frame (1 draw call)
  // -------------------------------------------------------------------------
  const particleCount = 34;
  const particleGeo = new THREE.OctahedronGeometry(0.075, 0);
  const particleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  const particleSeeds = Array.from({ length: particleCount }, (_, i) => ({
    angle: (i / particleCount) * Math.PI * 2,
    radiusX: 1.35 + (i % 5) * 0.26,
    heightBase: 0.6 + (i % 7) * 0.72,
    speed: 0.42 + (i % 4) * 0.16,
    zOff: ((i % 3) - 1) * 0.42,
    scale: 0.65 + (i % 4) * 0.22,
  }));
  const pColor = new THREE.Color();
  for (let i = 0; i < particleCount; i++) {
    pColor.setHex(i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0x93c5fd : 0xc4b5fd);
    particlesMesh.setColorAt(i, pColor);
  }
  if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;
  root.add(particlesMesh);

  // -------------------------------------------------------------------------
  // 7. Two Flanking Royal Heraldic Banners
  // -------------------------------------------------------------------------
  const bannerLeft = buildRoyalBannerStandard(-1, {
    stone: stoneMat,
    gold: goldMat,
    banner: bannerMat,
  });
  root.add(bannerLeft.group);

  const bannerRight = buildRoyalBannerStandard(1, {
    stone: stoneMat,
    gold: goldMat,
    banner: bannerMat,
  });
  root.add(bannerRight.group);

  // -------------------------------------------------------------------------
  // 8. Floating Royal Plaque Sprite + Raycast Hitbox
  // -------------------------------------------------------------------------
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 128;
  const plaqueCtx = plaqueCanvas.getContext('2d')!;
  drawGatePlaque(plaqueCtx, 512, 128, false, 0);
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaqueMat = new THREE.SpriteMaterial({ map: plaqueTex, transparent: true });
  const plaqueSprite = new THREE.Sprite(plaqueMat);
  plaqueSprite.scale.set(4.5, 1.12, 1);
  plaqueSprite.position.set(0, 9.05, 0.35);
  root.add(plaqueSprite);

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 7.6, 3.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.set(0, 3.8, 0.4);
  hitBox.userData = { interactType: 'grand_market_gate' };
  root.add(hitBox);
  interactables.push(hitBox);

  // -------------------------------------------------------------------------
  // Animation & State Synchronization
  // -------------------------------------------------------------------------
  let isUnlocked = false;
  let lastPercent = -1;
  let smoothUnlock = 0;
  let smoothSurge = 0;

  const syncUnlocked = (unlocked: boolean, progressPercent: number): void => {
    const pct = Math.max(0, Math.min(100, Math.round(progressPercent)));
    if (unlocked !== isUnlocked || pct !== lastPercent) {
      isUnlocked = unlocked;
      lastPercent = pct;
      drawGatePlaque(plaqueCtx, 512, 128, unlocked, pct);
      plaqueTex.needsUpdate = true;
    }
  };

  const pDummy = new THREE.Object3D();
  const update = (
    dt: number,
    elapsed: number,
    proximity01 = 0,
    transitionBoost01 = 0,
  ): void => {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    const targetUnlock = isUnlocked ? 1 : 0;
    smoothUnlock += (targetUnlock - smoothUnlock) * Math.min(1, safeDt * 4.2);

    const rawSurge = isUnlocked
      ? Math.max(0, Math.min(1, proximity01 * 0.65 + transitionBoost01 * 0.95))
      : Math.max(0, Math.min(0.28, proximity01 * 0.25));
    smoothSurge += (rawSurge - smoothSurge) * Math.min(1, safeDt * 6.5);

    // 1. Update Portal Core GLSL shader
    portalCoreUniforms.uTime.value = elapsed;
    portalCoreUniforms.uUnlock.value = smoothUnlock;
    portalCoreUniforms.uSurge.value = smoothSurge;

    // 2. Depth plane & ground pool glow breathing
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (2.6 + smoothSurge * 4.0));
    portalDepthMat.opacity = (0.1 + smoothUnlock * 0.22 + smoothSurge * 0.34) * (0.82 + 0.18 * pulse);
    groundGlowMat.opacity = (0.14 + smoothUnlock * 0.42 + smoothSurge * 0.38) * (0.85 + 0.15 * pulse);
    const groundScale = 1 + smoothSurge * 0.18 + pulse * 0.04;
    groundGlow.scale.set(groundScale, groundScale, 1);

    // 3. Interlocking energy rings & rotating royal runes
    const ringSpin = 0.38 + smoothUnlock * 0.55 + smoothSurge * 2.8;
    outerEnergyRing.rotation.z += safeDt * ringSpin * 0.42;
    innerEnergyRing.rotation.z -= safeDt * ringSpin * 0.78;
    runePlane.rotation.z += safeDt * (0.24 + smoothUnlock * 0.32 + smoothSurge * 1.65);

    const ringScaleBoost = 1 + smoothSurge * 0.09 + pulse * 0.025;
    outerEnergyRing.scale.set(0.94 * ringScaleBoost, 1.38 * ringScaleBoost, 1);
    innerEnergyRing.scale.set(0.92 * ringScaleBoost, 1.32 * ringScaleBoost, 1);
    runePlaneMat.opacity = 0.18 + smoothUnlock * 0.54 + smoothSurge * 0.28;
    innerEnergyRingMat.opacity = 0.2 + smoothUnlock * 0.56 + smoothSurge * 0.24;

    // 4. Golden frame trim & lantern intensification
    energyRingGoldMat.emissiveIntensity = 0.35 + smoothUnlock * 0.78 + smoothSurge * 1.45 + pulse * 0.2;
    goldMat.emissiveIntensity = 0.14 + smoothUnlock * 0.2 + smoothSurge * 0.42;
    lanternGlowMat.emissiveIntensity = 1.15 + smoothUnlock * 0.45 + smoothSurge * 0.85 + pulse * 0.2;
    archGoldTrimMeshes.forEach((m) => {
      m.visible = true;
    });

    // 5. Portal dynamic point light
    portalLight.intensity = 0.35 + smoothUnlock * 1.05 + smoothSurge * 1.85 + pulse * 0.18;
    portalLight.color.setHex(smoothSurge > 0.45 ? 0xfde047 : isUnlocked ? 0x60a5fa : 0x64748b);

    // 6. Gentle royal banner breeze
    const breezeA = Math.sin(elapsed * 2.15) * 0.065;
    const breezeB = Math.sin(elapsed * 2.15 + 1.1) * 0.065;
    bannerLeft.clothMesh.rotation.x = breezeA;
    bannerRight.clothMesh.rotation.x = breezeB;

    // 7. Plaque hover
    plaqueSprite.position.y = 9.05 + Math.sin(elapsed * 2.1) * 0.09;

    // 8. Orbiting instanced particles spiraling around frame & intensifying on approach
    const swirlMult = 1 + smoothUnlock * 0.6 + smoothSurge * 3.1;
    const pullIn = 1 - smoothSurge * 0.38;
    for (let i = 0; i < particleCount; i++) {
      const s = particleSeeds[i];
      const ang = s.angle + elapsed * s.speed * swirlMult;
      const rx = s.radiusX * pullIn;
      const px = Math.cos(ang) * rx;
      const py = 0.55 + ((s.heightBase + elapsed * (0.45 + smoothSurge * 1.25)) % 5.4);
      const pz = s.zOff + Math.sin(ang * 1.5) * 0.46;
      pDummy.position.set(px, py, pz);
      pDummy.rotation.set(ang, ang * 1.3, 0);
      const sc = s.scale * (0.45 + smoothUnlock * 0.55 + smoothSurge * 0.55);
      pDummy.scale.setScalar(sc);
      pDummy.updateMatrix();
      particlesMesh.setMatrixAt(i, pDummy.matrix);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    particleMat.opacity = 0.25 + smoothUnlock * 0.65 + smoothSurge * 0.1;
  };

  const dispose = (): void => {
    const idx = interactables.indexOf(hitBox);
    if (idx >= 0) interactables.splice(idx, 1);

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Sprite).isSprite) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => materials.add(m));
        } else if (mesh.material) {
          materials.add(mesh.material);
        }
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    sandstoneTex.map.dispose();
    sandstoneTex.bumpMap.dispose();
    sandstoneTex.roughnessMap.dispose();
    bannerTex.dispose();
    runeRingTex.dispose();
    groundGlowTex.dispose();
    plaqueTex.dispose();
  };

  return {
    root,
    syncUnlocked,
    update,
    dispose,
  };
}
