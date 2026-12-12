import * as THREE from 'three';

const MAX_FACTORY_SPARKS = 280;
const MAX_SMOKE_PUFFS = 64;
const MAX_WAVE_RINGS = 18;

const _tmpVec = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();
const _tmpMat4 = new THREE.Matrix4();
const _tmpColor = new THREE.Color();

export interface PopInBounceResult {
  scale: number;
  yLift: number;
}

/**
 * Elastic pop-in bounce curve (0 -> ~1.18 overshoot -> 1.0 settle) for newly spawned
 * conveyor weapons, output tray items, and display rack placements.
 */
export function computePopInBounce(progress01: number): PopInBounceResult {
  const t = Math.max(0, Math.min(1, progress01));
  if (t >= 1) return { scale: 1, yLift: 0 };
  if (t <= 0) return { scale: 0.12, yLift: 0.14 };
  // Back-out overshoot ease with gentle damped bounce
  const c1 = 2.05;
  const c3 = c1 + 1;
  const u = t - 1;
  const scale = Math.max(0.12, 1 + c3 * u * u * u + c1 * u * u);
  const yLift = Math.sin(t * Math.PI) * 0.16 * (1 - t * 0.45);
  return { scale, yLift };
}

interface SparkSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: number;
  stretchY: number;
  spinSpeed: number;
  swirlPhase: number;
  swirlRadius: number;
}

interface SmokeSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  startSize: number;
  endSize: number;
}

interface WaveRingSlot {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  riseSpeed: number;
}

export interface ArcaneLightningBolt {
  line: THREE.Line;
  positions: Float32Array;
  segments: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  jitterAmp: number;
  isBranch: boolean;
  parentIdx: number;
  branchStartSeg: number;
}

export interface ArcaneLightningRig {
  group: THREE.Group;
  bolts: ArcaneLightningBolt[];
  pointLight: THREE.PointLight;
  floorGlowDisc: THREE.Mesh;
  coreAuraMesh: THREE.Mesh;
  energyRingOuter: THREE.Mesh;
  energyRingInner: THREE.Mesh;
  electrodeTips: THREE.Vector3[];
  updateTimer: number;
  flashPulse: number;
}

/**
 * Builds the hero Arcane Reactor dynamic lightning & glowing blue energy core VFX rig
 * mounted directly in the reactor's local coordinate space.
 */
export function createArcaneLightningRig(
  orbCenter: THREE.Vector3,
  electrodeTips: THREE.Vector3[],
  baseTargets: THREE.Vector3[],
): ArcaneLightningRig {
  const group = new THREE.Group();
  group.name = 'arcane_lightning_vfx';

  // Translucent electric-blue energy halo around the floating blue sphere (stays vivid blue, never washes out white)
  const coreAuraMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const coreAuraMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 16), coreAuraMat);
  coreAuraMesh.position.copy(orbCenter);
  group.add(coreAuraMesh);

  // Dual crisp electric-cyan energy rings orbiting the floating sphere
  const ringMatOuter = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const energyRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.028, 8, 36),
    ringMatOuter,
  );
  energyRingOuter.position.copy(orbCenter);
  energyRingOuter.rotation.x = Math.PI * 0.38;
  group.add(energyRingOuter);

  const ringMatInner = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const energyRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.022, 8, 32),
    ringMatInner,
  );
  energyRingInner.position.copy(orbCenter);
  energyRingInner.rotation.y = Math.PI * 0.25;
  energyRingInner.rotation.x = -Math.PI * 0.32;
  group.add(energyRingInner);

  // Pulsing blue PointLight reflecting vividly on the obsidian reactor & nearby tiles
  const pointLight = new THREE.PointLight(0x0ea5e9, 3.6, 9.5, 1.45);
  pointLight.position.set(orbCenter.x, orbCenter.y + 0.1, orbCenter.z + 0.35);
  group.add(pointLight);

  // Soft radial electric-blue floor bounce illumination (NormalBlending so blue tint pops cleanly on daylight tiles!)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d');
  if (gctx) {
    const grad = gctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(14, 165, 233, 0.56)');
    grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.24)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 128, 128);
  }
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  const floorGlowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  floorGlowDisc.rotation.x = -Math.PI / 2;
  floorGlowDisc.position.set(0, 0.045, 0.16);
  group.add(floorGlowDisc);

  // Dynamic Multi-Segment Jagged Lightning Arcs (vivid electric cyan & cobalt — crisp in bright daylight!)
  const bolts: ArcaneLightningBolt[] = [];
  const primaryMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
  });
  const cyanMat = new THREE.LineBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const makeBolt = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    segments: number,
    jitterAmp: number,
    mat: THREE.LineBasicMaterial,
    isBranch = false,
    parentIdx = -1,
    branchStartSeg = 2,
  ): ArcaneLightningBolt => {
    const positions = new Float32Array((segments + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    group.add(line);
    return {
      line,
      positions,
      segments,
      start: start.clone(),
      end: end.clone(),
      jitterAmp,
      isBranch,
      parentIdx,
      branchStartSeg,
    };
  };

  // 4 primary bolts from the floating orb to each of the 4 metal containment electrodes
  for (let i = 0; i < electrodeTips.length; i++) {
    bolts.push(
      makeBolt(orbCenter, electrodeTips[i], 8, 0.16, i % 2 === 0 ? primaryMat : cyanMat),
    );
  }
  // 2 downward bolts discharging directly from the floating orb into the slate stone reactor base
  for (let i = 0; i < Math.min(2, baseTargets.length); i++) {
    bolts.push(makeBolt(orbCenter, baseTargets[i], 9, 0.18, primaryMat));
  }
  // 4 forked sub-bolts branching off primary bolts into mid-air / electrodes
  for (let i = 0; i < 4; i++) {
    const parentIdx = i % electrodeTips.length;
    const target = baseTargets[i % baseTargets.length] ?? electrodeTips[parentIdx];
    bolts.push(makeBolt(orbCenter, target, 5, 0.14, cyanMat, true, parentIdx, 3));
  }

  const rig: ArcaneLightningRig = {
    group,
    bolts,
    pointLight,
    floorGlowDisc,
    coreAuraMesh,
    energyRingOuter,
    energyRingInner,
    electrodeTips,
    updateTimer: 0,
    flashPulse: 0,
  };

  regenerateLightningGeometry(rig, orbCenter);
  return rig;
}

function regenerateLightningGeometry(rig: ArcaneLightningRig, liveOrbCenter: THREE.Vector3): void {
  // Update primary bolts first
  for (let b = 0; b < rig.bolts.length; b++) {
    const bolt = rig.bolts[b];
    if (bolt.isBranch) continue;
    const pos = bolt.positions;
    const segs = bolt.segments;
    const sx = liveOrbCenter.x;
    const sy = liveOrbCenter.y;
    const sz = liveOrbCenter.z;
    const ex = bolt.end.x;
    const ey = bolt.end.y;
    const ez = bolt.end.z;

    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const env = Math.sin(f * Math.PI); // 0 at endpoints, max jitter at mid-bolt
      const j = bolt.jitterAmp * env;
      pos[i * 3] = sx + (ex - sx) * f + (Math.random() - 0.5) * 2 * j;
      pos[i * 3 + 1] = sy + (ey - sy) * f + (Math.random() - 0.5) * 2 * j;
      pos[i * 3 + 2] = sz + (ez - sz) * f + (Math.random() - 0.5) * 2 * j;
    }
    (bolt.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    bolt.line.visible = Math.random() > 0.12;
  }

  // Update forked branch bolts springing from mid-vertices of primary bolts
  for (let b = 0; b < rig.bolts.length; b++) {
    const bolt = rig.bolts[b];
    if (!bolt.isBranch) continue;
    const parent = rig.bolts[bolt.parentIdx];
    if (!parent || !parent.line.visible) {
      bolt.line.visible = false;
      continue;
    }
    const pIdx = Math.min(parent.segments - 1, bolt.branchStartSeg) * 3;
    const sx = parent.positions[pIdx];
    const sy = parent.positions[pIdx + 1];
    const sz = parent.positions[pIdx + 2];
    const ex = sx + (bolt.end.x - sx) * 0.55 + (Math.random() - 0.5) * 0.35;
    const ey = sy + (bolt.end.y - sy) * 0.55 + (Math.random() - 0.5) * 0.25;
    const ez = sz + (bolt.end.z - sz) * 0.55 + (Math.random() - 0.5) * 0.35;

    const pos = bolt.positions;
    const segs = bolt.segments;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const env = Math.sin(f * Math.PI);
      const j = bolt.jitterAmp * env;
      pos[i * 3] = sx + (ex - sx) * f + (Math.random() - 0.5) * 2 * j;
      pos[i * 3 + 1] = sy + (ey - sy) * f + (Math.random() - 0.5) * 2 * j;
      pos[i * 3 + 2] = sz + (ez - sz) * f + (Math.random() - 0.5) * 2 * j;
    }
    (bolt.line.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    bolt.line.visible = Math.random() > 0.32;
  }
}

export function updateArcaneLightningRig(
  rig: ArcaneLightningRig,
  orbPos: THREE.Vector3,
  dt: number,
  elapsed: number,
  isRunning: boolean,
  worldVisible: boolean,
): void {
  rig.pointLight.visible = worldVisible;
  if (!worldVisible) return;

  rig.coreAuraMesh.position.copy(orbPos);
  rig.energyRingOuter.position.copy(orbPos);
  rig.energyRingInner.position.copy(orbPos);

  const pulseScale = 1 + Math.sin(elapsed * 6.5) * 0.1 + (isRunning ? 0.08 : 0);
  rig.coreAuraMesh.scale.setScalar(pulseScale);
  (rig.coreAuraMesh.material as THREE.MeshBasicMaterial).opacity =
    (isRunning ? 0.36 : 0.22) + Math.sin(elapsed * 9.0) * 0.08;

  rig.energyRingOuter.rotation.z += dt * (isRunning ? 2.4 : 0.9);
  rig.energyRingOuter.rotation.y += dt * (isRunning ? 1.3 : 0.45);
  rig.energyRingInner.rotation.z -= dt * (isRunning ? 3.1 : 1.1);
  rig.energyRingInner.rotation.x += dt * (isRunning ? 1.4 : 0.5);

  rig.updateTimer -= dt;
  const interval = isRunning ? 0.042 : 0.095;
  if (rig.updateTimer <= 0) {
    rig.updateTimer = interval;
    regenerateLightningGeometry(rig, orbPos);
    if (isRunning && Math.random() < 0.38) {
      rig.flashPulse = 1.0;
    }
  }

  rig.flashPulse = Math.max(0, rig.flashPulse - dt * 8.5);
  const baseIntensity = isRunning ? 3.2 : 1.9;
  rig.pointLight.intensity =
    baseIntensity + Math.sin(elapsed * 7.8) * 0.65 + rig.flashPulse * 2.2;
  (rig.floorGlowDisc.material as THREE.MeshBasicMaterial).opacity =
    (isRunning ? 0.52 : 0.32) + rig.flashPulse * 0.25 + Math.sin(elapsed * 5.2) * 0.08;
}

/**
 * High-impact, zero-GC pooled VFX manager for all 6 weapon factories +
 * pickup / restock / gold-collect / sale sparkle bursts.
 */
export class FactoryVfxManager {
  public readonly root = new THREE.Group();

  private readonly sparkMesh: THREE.InstancedMesh;
  private readonly sparks: SparkSlot[] = [];
  private sparkCursor = 0;

  private readonly smokeMesh: THREE.InstancedMesh;
  private readonly smokes: SmokeSlot[] = [];
  private smokeCursor = 0;

  private readonly waveRings: WaveRingSlot[] = [];
  private waveCursor = 0;

  constructor() {
    this.root.name = 'factory_high_impact_vfx';

    // 1. Crisp Faceted Spark / Chip / Magic Mote InstancedMesh Pool
    const sparkGeo = new THREE.OctahedronGeometry(0.052, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
    });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_FACTORY_SPARKS);
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkMesh.frustumCulled = false;

    for (let i = 0; i < MAX_FACTORY_SPARKS; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 6.5,
        drag: 1.0,
        life: 0,
        maxLife: 0.5,
        size: 0.5,
        stretchY: 1,
        spinSpeed: 8,
        swirlPhase: 0,
        swirlRadius: 0,
      });
      _tmpMat4.makeScale(0, 0, 0);
      this.sparkMesh.setMatrixAt(i, _tmpMat4);
      this.sparkMesh.setColorAt(i, _tmpColor.setHex(0xffffff));
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    this.root.add(this.sparkMesh);

    // 2. Soft Rising Chimney Smoke Puff InstancedMesh Pool
    const smokeGeo = new THREE.DodecahedronGeometry(0.22, 1);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE_PUFFS);
    this.smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.smokeMesh.frustumCulled = false;

    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      this.smokes.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1.8,
        startSize: 0.35,
        endSize: 1.45,
      });
      _tmpMat4.makeScale(0, 0, 0);
      this.smokeMesh.setMatrixAt(i, _tmpMat4);
      this.smokeMesh.setColorAt(i, _tmpColor.setHex(0xe5e7eb));
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    if (this.smokeMesh.instanceColor) this.smokeMesh.instanceColor.needsUpdate = true;
    this.root.add(this.smokeMesh);

    // 3. Expanding Airwave / Impact Shimmer Ring Pool
    const ringGeo = new THREE.TorusGeometry(0.42, 0.036, 8, 28);
    for (let i = 0; i < MAX_WAVE_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x5eead4,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.visible = false;
      this.root.add(mesh);
      this.waveRings.push({
        active: false,
        mesh,
        mat,
        life: 0,
        maxLife: 0.45,
        startScale: 0.25,
        endScale: 2.2,
        riseSpeed: 0.25,
      });
    }
  }

  private spawnSpark(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    size: number,
    maxLife: number,
    gravity: number,
    drag = 0.8,
    stretchY = 1.0,
    swirlRadius = 0,
  ): void {
    const idx = this.sparkCursor;
    this.sparkCursor = (this.sparkCursor + 1) % MAX_FACTORY_SPARKS;
    const s = this.sparks[idx];
    s.active = true;
    s.x = x;
    s.y = y;
    s.z = z;
    s.vx = vx;
    s.vy = vy;
    s.vz = vz;
    s.gravity = gravity;
    s.drag = drag;
    s.life = 0;
    s.maxLife = maxLife;
    s.size = size;
    s.stretchY = stretchY;
    s.spinSpeed = 6 + Math.random() * 9;
    s.swirlPhase = Math.random() * Math.PI * 2;
    s.swirlRadius = swirlRadius;

    _tmpColor.setHex(colorHex);
    this.sparkMesh.setColorAt(idx, _tmpColor);
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
  }

  /** Wooden Sword Sawbench: flying golden-tan wood shavings & sawdust chips */
  public emitSawdust(x: number, y: number, z: number, count = 4): void {
    const palette = [0xe6c18a, 0xd4a163, 0xf3d7a6, 0xc48b4d];
    for (let i = 0; i < count; i++) {
      const ang = (Math.random() - 0.5) * 1.45;
      const spd = 1.3 + Math.random() * 1.6;
      this.spawnSpark(
        x + (Math.random() - 0.5) * 0.24,
        y + Math.random() * 0.14,
        z + (Math.random() - 0.5) * 0.22,
        Math.sin(ang) * spd,
        1.2 + Math.random() * 1.4,
        Math.cos(ang) * spd * 0.9,
        palette[i % palette.length],
        0.52 + Math.random() * 0.34,
        0.42 + Math.random() * 0.28,
        6.4,
        1.4,
        0.65,
      );
    }
  }

  /** Iron Forge: fiery orange/amber hearth embers drifting upward */
  public emitForgeEmbers(x: number, y: number, z: number, count = 3): void {
    const palette = [0xff6b1a, 0xff9f1c, 0xfde047, 0xf97316];
    for (let i = 0; i < count; i++) {
      this.spawnSpark(
        x + (Math.random() - 0.5) * 0.42,
        y + Math.random() * 0.15,
        z + (Math.random() - 0.5) * 0.25,
        (Math.random() - 0.5) * 0.9,
        1.5 + Math.random() * 1.4,
        0.4 + Math.random() * 0.85,
        palette[i % palette.length],
        0.55 + Math.random() * 0.35,
        0.55 + Math.random() * 0.35,
        1.2,
        1.1,
        1.45,
      );
    }
  }

  /** Iron Forge: soft white/gray smoke puffs rising from the stone chimney */
  public emitChimneySmoke(x: number, y: number, z: number): void {
    const idx = this.smokeCursor;
    this.smokeCursor = (this.smokeCursor + 1) % MAX_SMOKE_PUFFS;
    const s = this.smokes[idx];
    s.active = true;
    s.x = x + (Math.random() - 0.5) * 0.14;
    s.y = y;
    s.z = z + (Math.random() - 0.5) * 0.14;
    s.vx = 0.22 + (Math.random() - 0.5) * 0.25;
    s.vy = 0.95 + Math.random() * 0.42;
    s.vz = -0.1 + (Math.random() - 0.5) * 0.2;
    s.life = 0;
    s.maxLife = 1.65 + Math.random() * 0.65;
    s.startSize = 0.42;
    s.endSize = 1.55 + Math.random() * 0.4;

    const shade = Math.random() > 0.4 ? 0xb8c4d4 : 0x94a3b8;
    this.smokeMesh.setColorAt(idx, _tmpColor.setHex(shade));
    if (this.smokeMesh.instanceColor) this.smokeMesh.instanceColor.needsUpdate = true;
  }

  /** Shield Press: radial metallic impact sparks + brief hot flash shockwave */
  public emitPressImpactSparks(x: number, y: number, z: number, count = 14): void {
    const palette = [0xffffff, 0xfef08a, 0xfb923c, 0xe2e8f0];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 2.4 + Math.random() * 1.9;
      this.spawnSpark(
        x + Math.cos(ang) * 0.22,
        y + 0.05,
        z + Math.sin(ang) * 0.22,
        Math.cos(ang) * spd,
        1.4 + Math.random() * 1.6,
        Math.sin(ang) * spd,
        palette[i % palette.length],
        0.58 + Math.random() * 0.32,
        0.34 + Math.random() * 0.22,
        7.8,
        1.6,
        1.7,
      );
    }
    this.emitAirwaveRing(x, y + 0.08, z, 0xfef08a, 1.55, 0.26, 0.12);
  }

  /** Spear Honing Machine: rapid stream of bright silver & electric-blue grinding sparks */
  public emitGrindingSparks(x: number, y: number, z: number, count = 5): void {
    const palette = [0xffffff, 0xe0f2fe, 0x7dd3fc, 0x38bdf8, 0xcbd5e1];
    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * 1.6;
      this.spawnSpark(
        x + (Math.random() - 0.5) * 0.18,
        y + (Math.random() - 0.5) * 0.12,
        z + (Math.random() - 0.5) * 0.16,
        spreadX,
        1.1 + Math.random() * 1.5,
        1.9 + Math.random() * 1.6,
        palette[i % palette.length],
        0.48 + Math.random() * 0.28,
        0.32 + Math.random() * 0.22,
        7.4,
        0.9,
        2.1,
      );
    }
  }

  /** Arcane Reactor: glowing sky-cyan & white magic motes spiraling upward */
  public emitArcaneMotes(x: number, y: number, z: number, count = 3): void {
    const palette = [0x38bdf8, 0x7dd3fc, 0xe0f2fe, 0x0ea5e9];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 0.22 + Math.random() * 0.48;
      this.spawnSpark(
        x + Math.cos(ang) * r,
        y + (Math.random() - 0.5) * 0.3,
        z + Math.sin(ang) * r,
        (Math.random() - 0.5) * 0.25,
        0.95 + Math.random() * 0.75,
        (Math.random() - 0.5) * 0.25,
        palette[i % palette.length],
        0.58 + Math.random() * 0.34,
        0.78 + Math.random() * 0.42,
        -0.35, // gently floats upward!
        0.6,
        1.25,
        0.55,
      );
    }
  }

  /** Bow Workshop / Sale / Pickup: expanding luminous circular airwave or shimmer ring */
  public emitAirwaveRing(
    x: number,
    y: number,
    z: number,
    colorHex = 0x5eead4,
    endScale = 2.0,
    maxLife = 0.42,
    riseSpeed = 0.32,
  ): void {
    const slot = this.waveRings[this.waveCursor];
    this.waveCursor = (this.waveCursor + 1) % MAX_WAVE_RINGS;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.startScale = 0.28;
    slot.endScale = endScale;
    slot.riseSpeed = riseSpeed;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.85;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(slot.startScale);
    slot.mesh.visible = true;
  }

  /** Luminous sparkle burst for weapon pickup, rack stocking, gold collect & cashier sales */
  public emitSparkleBurst(
    x: number,
    y: number,
    z: number,
    colorHex = 0xfef08a,
    count = 10,
    withRing = true,
  ): void {
    const secondary = colorHex === 0xfef08a ? 0xffffff : 0xe0f2fe;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 1.5;
      this.spawnSpark(
        x + (Math.random() - 0.5) * 0.24,
        y + Math.random() * 0.22,
        z + (Math.random() - 0.5) * 0.24,
        Math.cos(ang) * spd,
        1.7 + Math.random() * 1.5,
        Math.sin(ang) * spd,
        i % 3 === 0 ? secondary : colorHex,
        0.64 + Math.random() * 0.36,
        0.48 + Math.random() * 0.26,
        3.2,
        1.5,
        1.35,
      );
    }
    if (withRing) {
      this.emitAirwaveRing(x, y + 0.05, z, colorHex, 1.45, 0.32, 0.25);
    }
  }

  public update(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));

    // 1. Update Sparks / Sawdust / Grinding Sparks / Magic Motes
    let sparkDirty = false;
    for (let i = 0; i < MAX_FACTORY_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      sparkDirty = true;
      s.life += safeDt;
      if (s.life >= s.maxLife) {
        s.active = false;
        _tmpMat4.makeScale(0, 0, 0);
        this.sparkMesh.setMatrixAt(i, _tmpMat4);
        continue;
      }

      const damp = Math.max(0, 1 - s.drag * safeDt);
      s.vx *= damp;
      s.vz *= damp;
      s.vy -= s.gravity * safeDt;
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.z += s.vz * safeDt;
      if (s.swirlRadius > 0) {
        s.swirlPhase += safeDt * 6.0;
        s.x += Math.cos(s.swirlPhase) * s.swirlRadius * safeDt;
        s.z += Math.sin(s.swirlPhase) * s.swirlRadius * safeDt;
      }

      const rem = 1 - s.life / s.maxLife;
      const sc = s.size * (rem > 0.85 ? (1 - rem) / 0.15 : rem);
      _tmpVec.set(s.x, s.y, s.z);
      _tmpEuler.set(s.life * s.spinSpeed, s.life * s.spinSpeed * 1.3, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(sc, sc * s.stretchY, sc);
      _tmpMat4.compose(_tmpVec, _tmpQuat, _tmpScale);
      this.sparkMesh.setMatrixAt(i, _tmpMat4);
    }
    if (sparkDirty) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update Chimney Smoke Puffs
    let smokeDirty = false;
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      const s = this.smokes[i];
      if (!s.active) continue;
      smokeDirty = true;
      s.life += safeDt;
      if (s.life >= s.maxLife) {
        s.active = false;
        _tmpMat4.makeScale(0, 0, 0);
        this.smokeMesh.setMatrixAt(i, _tmpMat4);
        continue;
      }

      const p = s.life / s.maxLife;
      s.x += s.vx * safeDt;
      s.y += s.vy * safeDt;
      s.z += s.vz * safeDt;
      // Billow outward then taper cleanly before vanishing
      const fadeEnvelope = p < 0.72 ? 1 : (1 - p) / 0.28;
      const size = THREE.MathUtils.lerp(s.startSize, s.endSize, p) * Math.max(0.05, fadeEnvelope);
      _tmpVec.set(s.x, s.y, s.z);
      _tmpEuler.set(s.life * 0.7, s.life * 1.1, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(size, size * 0.85, size);
      _tmpMat4.compose(_tmpVec, _tmpQuat, _tmpScale);
      this.smokeMesh.setMatrixAt(i, _tmpMat4);
    }
    if (smokeDirty) {
      this.smokeMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Update Expanding Airwave / Shimmer Rings
    for (let i = 0; i < MAX_WAVE_RINGS; i++) {
      const r = this.waveRings[i];
      if (!r.active) continue;
      r.life += safeDt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const p = r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - p, 2.4);
      const sc = THREE.MathUtils.lerp(r.startScale, r.endScale, eased);
      r.mesh.scale.setScalar(sc);
      r.mesh.position.y += r.riseSpeed * safeDt;
      r.mat.opacity = Math.max(0, (1 - p) * 0.85);
    }
  }

  public dispose(): void {
    this.sparkMesh.geometry.dispose();
    (this.sparkMesh.material as THREE.Material).dispose();
    this.smokeMesh.geometry.dispose();
    (this.smokeMesh.material as THREE.Material).dispose();
    for (let i = 0; i < this.waveRings.length; i++) {
      if (i === 0) this.waveRings[i].mesh.geometry.dispose();
      this.waveRings[i].mat.dispose();
    }
  }
}
