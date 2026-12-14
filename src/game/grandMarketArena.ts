import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { attachCharacterGlbToRig, updateCharacterGlbAnimation } from './characterGlbLoader';
import {
  GRAND_MARKET_SHOP_BLUEPRINTS,
  GRAND_MARKET_STREET_SPAWN_LOCAL,
  GrandMarketWorldState,
  MarketShopBlueprint,
} from './grandMarketWorld';
import { CharacterRig, createCustomerCharacter, createWeaponMeshById } from './models';
import type { ShopMaterials } from './weaponModels';
import { GRAND_MARKET_GATE_POS, ObstacleBox, Point2D } from './pathfinding';

export const GRAND_MARKET_ORIGIN = { x: -160, z: 0 } as const;
export const GRAND_MARKET_RETURN_GATE_LOCAL: Point2D = { x: 0, z: 11.15 };
export const GRAND_MARKET_RETURN_STAND_LOCAL: Point2D = { x: 0, z: 9.25 };
export const GRAND_MARKET_PLAYER_SPAWN_LOCAL = GRAND_MARKET_STREET_SPAWN_LOCAL;

export const GRAND_MARKET_OBSTACLES: ObstacleBox[] = [
  // Modular Shop Plots (Shop #1 NW, Shop #2 NE, Shop #3 SE, Decorative Pavilion SW)
  { id: 'gm_shop_1_plot', minX: -9.8, maxX: -5.2, minZ: -6.5, maxZ: -2.5 },
  { id: 'gm_shop_2_plot', minX: 5.2, maxX: 9.8, minZ: -6.5, maxZ: -2.5 },
  { id: 'gm_pavilion_sw', minX: -9.4, maxX: -5.0, minZ: 1.6, maxZ: 5.2 },
  { id: 'gm_shop_3_plot', minX: 5.2, maxX: 9.8, minZ: 1.5, maxZ: 5.5 },
  // Royal Palace dais & King overlook steps along north edge
  { id: 'gm_palace_steps', minX: -5.6, maxX: 5.6, minZ: -12.6, maxZ: -9.4 },
  // Supply cart & royal treasury chests
  { id: 'gm_cart_w', minX: -12.2, maxX: -9.8, minZ: -1.8, maxZ: 0.4 },
  { id: 'gm_cart_e', minX: 9.8, maxX: 12.2, minZ: -1.8, maxZ: 0.4 },
  // South Return Gate side stone pillars (leaves center archway open)
  { id: 'gm_gate_pillar_w', minX: -3.2, maxX: -1.5, minZ: 10.2, maxZ: 12.2 },
  { id: 'gm_gate_pillar_e', minX: 1.5, maxX: 3.2, minZ: 10.2, maxZ: 12.2 },
];

export const GRAND_MARKET_FOUNTAIN_CIRCLE = { x: 0, z: -0.6, radius: 2.35 } as const;

/**
 * Pure circle-vs-AABB/cylinder sliding collision resolver for Stage 2 ("السوق الكبير")
 * operating strictly in local plaza coordinates relative to GRAND_MARKET_ORIGIN.
 */
export function resolveGrandMarketObstacles(
  localX: number,
  localZ: number,
  radius: number,
): Point2D {
  let px = Math.max(-13.2, Math.min(13.2, localX));
  let pz = Math.max(-11.4, Math.min(10.6, localZ));

  for (let pass = 0; pass < 2; pass++) {
    // Central Royal Fountain circular collision
    const fdx = px - GRAND_MARKET_FOUNTAIN_CIRCLE.x;
    const fdz = pz - GRAND_MARKET_FOUNTAIN_CIRCLE.z;
    const minDist = GRAND_MARKET_FOUNTAIN_CIRCLE.radius + radius;
    const fDistSq = fdx * fdx + fdz * fdz;
    if (fDistSq < minDist * minDist) {
      if (fDistSq > 1e-8) {
        const d = Math.sqrt(fDistSq);
        px = GRAND_MARKET_FOUNTAIN_CIRCLE.x + (fdx / d) * minDist;
        pz = GRAND_MARKET_FOUNTAIN_CIRCLE.z + (fdz / d) * minDist;
      } else {
        pz = GRAND_MARKET_FOUNTAIN_CIRCLE.z + minDist;
      }
    }

    for (const box of GRAND_MARKET_OBSTACLES) {
      const closestX = Math.max(box.minX, Math.min(px, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          const penLeft = Math.abs(px - box.minX);
          const penRight = Math.abs(box.maxX - px);
          const penTop = Math.abs(pz - box.minZ);
          const penBottom = Math.abs(box.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) px = box.minX - radius;
          else if (minPen === penRight) px = box.maxX + radius;
          else if (minPen === penTop) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }
  }

  return {
    x: Math.max(-13.2, Math.min(13.2, px)),
    z: Math.max(-11.4, Math.min(10.6, pz)),
  };
}

// ============================================================================
// SHARED LOCAL /assets/aistudio/*.glb LOADER & CACHE
// ============================================================================

const envGlbCache = new Map<string, Promise<THREE.Group | null>>();
const resolvedEnvGlbSet = new Set<string>();
let sharedEnvGltfLoader: GLTFLoader | null = null;
let sharedColormapTex: THREE.Texture | null = null;
let sharedColormapPromise: Promise<THREE.Texture | null> | null = null;

function canLoadInBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function getEnvGltfLoader(): GLTFLoader {
  if (!sharedEnvGltfLoader) {
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      const lower = url.toLowerCase();
      if (lower.endsWith('colormap.png')) {
        return '/assets/aistudio/colormap.png';
      }
      if (lower.endsWith('texture001.png')) {
        return '/assets/aistudio/Texture001.png';
      }
      return url;
    });
    sharedEnvGltfLoader = new GLTFLoader(manager);
    sharedEnvGltfLoader.setCrossOrigin('anonymous');
  }
  return sharedEnvGltfLoader;
}

export function loadSharedEnvColormap(): Promise<THREE.Texture | null> {
  if (!canLoadInBrowser()) return Promise.resolve(null);
  if (sharedColormapTex) return Promise.resolve(sharedColormapTex);
  if (sharedColormapPromise) return sharedColormapPromise;

  const loader = new THREE.TextureLoader();
  sharedColormapPromise = new Promise((resolve) => {
    loader.load(
      '/assets/aistudio/colormap.png',
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        sharedColormapTex = tex;
        resolve(tex);
      },
      undefined,
      () => {
        sharedColormapPromise = null;
        resolve(null);
      },
    );
  });
  return sharedColormapPromise;
}

export function clearFailedEnvGlbCache(fileName?: string): void {
  if (!sharedColormapTex) {
    sharedColormapPromise = null;
  }
  if (fileName) {
    if (!resolvedEnvGlbSet.has(fileName)) {
      envGlbCache.delete(fileName);
    }
    return;
  }
  for (const key of Array.from(envGlbCache.keys())) {
    if (!resolvedEnvGlbSet.has(key)) {
      envGlbCache.delete(key);
    }
  }
}

export function loadLocalEnvironmentGlb(fileName: string): Promise<THREE.Group | null> {
  if (!canLoadInBrowser()) return Promise.resolve(null);
  const cached = envGlbCache.get(fileName);
  if (cached) return cached;

  const loader = getEnvGltfLoader();
  const url = `/assets/aistudio/${fileName}`;
  const promise = Promise.all([
    new Promise<GLTF | null>((resolve) => {
      loader.load(url, resolve, undefined, () => resolve(null));
    }),
    loadSharedEnvColormap(),
  ]).then(([gltf, colormap]) => {
    if (!gltf?.scene) {
      envGlbCache.delete(fileName);
      return null;
    }
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.sharedAssetTemplate = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial | undefined;
        if (!std) continue;
        if (!std.map && colormap && (std.name || '').toLowerCase().includes('colormap')) {
          std.map = colormap;
          std.needsUpdate = true;
        }
      }
    });
    resolvedEnvGlbSet.add(fileName);
    return gltf.scene;
  });

  envGlbCache.set(fileName, promise);
  return promise;
}

export interface EnvGlbSpawnOptions {
  x: number;
  y?: number;
  z: number;
  rotY?: number;
  targetHeight?: number;
  targetMaxDim?: number;
  uniformScale?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  tintHex?: number;
  isDisposed?: () => boolean;
}

/**
 * Loads a cached `.glb` from `/assets/aistudio/` and mounts a normalized clone
 * sitting flush at `y = opts.y ?? 0`. Safe no-op in headless Node test environments.
 */
export function spawnEnvGlbProp(
  parent: THREE.Object3D,
  fileName: string,
  opts: EnvGlbSpawnOptions,
  onReady?: (instance: THREE.Group) => void,
): void {
  if (!canLoadInBrowser()) return;
  void loadLocalEnvironmentGlb(fileName).then((template) => {
    if (!template || opts.isDisposed?.()) return;
    const cloned = template.clone(true);
    cloned.userData.sharedAssetTemplate = true;
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let scale = opts.uniformScale ?? 1;
    if (opts.targetHeight && size.y > 1e-4) {
      scale = opts.targetHeight / size.y;
    } else if (opts.targetMaxDim) {
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 1e-4) scale = opts.targetMaxDim / maxDim;
    }

    const wrapper = new THREE.Group();
    wrapper.name = `env_glb_${fileName}`;
    wrapper.userData.sharedAssetTemplate = true;
    cloned.scale.setScalar(scale);
    // Center XZ horizontally and seat base minY flush on y = 0 inside wrapper
    cloned.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    cloned.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.userData.sharedAssetTemplate = true;
      mesh.castShadow = opts.castShadow ?? true;
      mesh.receiveShadow = opts.receiveShadow ?? true;
      if (opts.tintHex !== undefined) {
        const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (srcMat && 'clone' in srcMat) {
          const mClone = srcMat.clone() as THREE.MeshStandardMaterial;
          if (mClone.color) mClone.color.multiply(new THREE.Color(opts.tintHex));
          mesh.material = mClone;
          mesh.userData.ownsClonedMaterial = true;
        }
      }
    });

    wrapper.add(cloned);
    wrapper.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.rotY !== undefined) wrapper.rotation.y = opts.rotY;
    parent.add(wrapper);
    onReady?.(wrapper);
  });
}

function drawRoyalBannerSprite(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
  unlocked: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 8, 0, h - 8);
  if (unlocked) {
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(1, '#f4d27a');
  } else {
    grad.addColorStop(0, '#303b59');
    grad.addColorStop(1, '#1d263d');
  }
  ctx.fillStyle = grad;
  ctx.strokeStyle = unlocked ? '#b87409' : '#64748b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 32px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = unlocked ? '#4a2900' : '#f1f5f9';
  ctx.fillText(title, w * 0.5, h * 0.38);

  ctx.font = '700 22px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = unlocked ? '#8a4b00' : '#cbd5e1';
  ctx.fillText(subtitle, w * 0.5, h * 0.71);
}

// ============================================================================
// PART A: STAGE 1 OUTER COURTYARD "GRAND MARKET" PORTAL GATE
// ============================================================================

export interface GrandMarketCourtyardGate {
  root: THREE.Group;
  syncUnlocked: (unlocked: boolean, progressPercent: number) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

export function createGrandMarketCourtyardGate(
  interactables: THREE.Object3D[],
): GrandMarketCourtyardGate {
  const root = new THREE.Group();
  root.name = 'grand_market_courtyard_gate';
  root.position.set(GRAND_MARKET_GATE_POS.x, 0, GRAND_MARKET_GATE_POS.z);
  root.rotation.y = -Math.PI / 2;

  let disposed = false;
  let isUnlocked = false;
  let lastSignKey = '';

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7a808d,
    roughness: 0.78,
    metalness: 0.08,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x2a3140,
    roughness: 0.44,
    metalness: 0.78,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0x697080,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.34,
    metalness: 0.75,
  });

  // Stone threshold floor apron extending slightly west to connect with Stage 1 road
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.08, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xb99d74, roughness: 0.88 }),
  );
  apron.position.set(0, 0.04, 0.65);
  apron.receiveShadow = true;
  root.add(apron);

  // Twin archway pillars + crown lintel (always crisp immediately on frame 1)
  const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.66, 3.2, 0.66), stoneMat);
  leftCol.position.set(-1.32, 1.6, 0);
  leftCol.castShadow = true;
  leftCol.receiveShadow = true;
  root.add(leftCol);

  const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.66, 3.2, 0.66), stoneMat);
  rightCol.position.set(1.32, 1.6, 0);
  rightCol.castShadow = true;
  rightCol.receiveShadow = true;
  root.add(rightCol);

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.56, 0.78), stoneMat);
  archBeam.position.set(0, 3.38, 0);
  archBeam.castShadow = true;
  root.add(archBeam);

  const crestCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trimGoldMat);
  crestCrown.position.set(0, 3.96, 0);
  crestCrown.castShadow = true;
  root.add(crestCrown);

  // Moving wrought-iron portcullis gate (slides up smoothly once Stage 1 reaches 100%)
  const portcullisGroup = new THREE.Group();
  portcullisGroup.position.set(0, 0, 0);
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.95, 8), darkIronMat);
    bar.position.set(i * 0.28, 1.55, 0);
    bar.castShadow = true;
    portcullisGroup.add(bar);
  }
  const crossBar1 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.09, 0.1), darkIronMat);
  crossBar1.position.set(0, 1.05, 0);
  const crossBar2 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.09, 0.1), darkIronMat);
  crossBar2.position.set(0, 2.25, 0);
  portcullisGroup.add(crossBar1, crossBar2);
  root.add(portcullisGroup);

  // Shimmering royal portal veil inside the archway (hidden until unlocked)
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xffd54f,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 2.95), portalMat);
  portalPlane.position.set(0, 1.56, 0.02);
  portalPlane.visible = false;
  root.add(portalPlane);

  const portalRingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundBeacon = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.22, 32), portalRingMat);
  groundBeacon.rotation.x = -Math.PI / 2;
  groundBeacon.position.set(0, 0.11, 1.45);
  groundBeacon.visible = false;
  root.add(groundBeacon);

  const portalLight = new THREE.PointLight(0xffcb3c, 0, 8.5, 1.6);
  portalLight.position.set(0, 2.1, 0.7);
  root.add(portalLight);

  // Orbiting gold portal motes
  const motes: Array<{ mesh: THREE.Mesh; phase: number; radius: number; speed: number }> = [];
  const moteGeo = new THREE.OctahedronGeometry(0.08, 0);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xffe474, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 10; i++) {
    const mesh = new THREE.Mesh(moteGeo, moteMat);
    mesh.visible = false;
    root.add(mesh);
    motes.push({
      mesh,
      phase: (i / 10) * Math.PI * 2,
      radius: 0.55 + (i % 3) * 0.26,
      speed: 1.4 + (i % 4) * 0.3,
    });
  }

  // Real 3D `.glb` castle ornaments mounted around the archway
  spawnEnvGlbProp(root, 'pillar-stone.glb', {
    x: -1.45,
    z: 0.38,
    targetHeight: 3.1,
    isDisposed: () => disposed,
  });
  spawnEnvGlbProp(root, 'pillar-stone.glb', {
    x: 1.45,
    z: 0.38,
    targetHeight: 3.1,
    isDisposed: () => disposed,
  });
  spawnEnvGlbProp(root, 'banner-red.glb', {
    x: -1.35,
    y: 1.45,
    z: 0.48,
    targetHeight: 1.35,
    isDisposed: () => disposed,
  });
  spawnEnvGlbProp(root, 'banner-red.glb', {
    x: 1.35,
    y: 1.45,
    z: 0.48,
    targetHeight: 1.35,
    isDisposed: () => disposed,
  });
  spawnEnvGlbProp(root, 'lantern.glb', {
    x: -1.55,
    y: 2.3,
    z: 0.65,
    targetHeight: 0.6,
    isDisposed: () => disposed,
  });
  spawnEnvGlbProp(root, 'lantern.glb', {
    x: 1.55,
    y: 2.3,
    z: 0.65,
    targetHeight: 0.6,
    isDisposed: () => disposed,
  });

  // High-DPI Arabic overhead plaque sprite
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 144;
  drawRoyalBannerSprite(signCanvas, 'بوابة السوق الكبير', 'مغلقة — 0%', false);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: signTex, transparent: true, depthTest: false }),
  );
  signSprite.position.set(0, 4.75, 0);
  signSprite.scale.set(3.4, 0.96, 1);
  root.add(signSprite);

  // Raycast hit box for tap-to-inspect / tap-to-enter
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.8, 2.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.set(0, 1.85, 0.45);
  hitBox.userData = { interactType: 'grand_market_gate' };
  root.add(hitBox);
  interactables.push(hitBox);

  let currentPortcullisY = 0;

  const syncUnlocked = (unlocked: boolean, progressPercent: number) => {
    isUnlocked = unlocked;
    const key = `${unlocked ? 1 : 0}:${Math.round(progressPercent)}`;
    if (key !== lastSignKey) {
      lastSignKey = key;
      drawRoyalBannerSprite(
        signCanvas,
        unlocked ? 'بوابة السوق الكبير ✦' : 'السوق الكبير (مقفل)',
        unlocked ? 'مفتوحة — اقترب للانتقال' : `تقدم المرحلة ١: ${Math.round(progressPercent)}%`,
        unlocked,
      );
      signTex.needsUpdate = true;
    }

    if (unlocked) {
      trimGoldMat.color.setHex(0xf5c542);
      trimGoldMat.emissive.setHex(0xd97706);
      trimGoldMat.emissiveIntensity = 0.65;
      portalPlane.visible = true;
      groundBeacon.visible = true;
      for (const m of motes) m.mesh.visible = true;
    } else {
      trimGoldMat.color.setHex(0x697080);
      trimGoldMat.emissive.setHex(0x000000);
      trimGoldMat.emissiveIntensity = 0;
      portalPlane.visible = false;
      groundBeacon.visible = false;
      portalLight.intensity = 0;
      for (const m of motes) m.mesh.visible = false;
    }
  };

  const update = (dt: number, elapsed: number) => {
    const targetPortcullisY = isUnlocked ? 2.55 : 0;
    const alpha = 1 - Math.exp(-5.0 * dt);
    currentPortcullisY = THREE.MathUtils.lerp(currentPortcullisY, targetPortcullisY, alpha);
    portcullisGroup.position.y = currentPortcullisY;

    crestCrown.rotation.y = elapsed * (isUnlocked ? 1.4 : 0.35);

    if (isUnlocked) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.1);
      portalMat.opacity = 0.24 + pulse * 0.18;
      portalRingMat.opacity = 0.42 + pulse * 0.32;
      const ringScale = 0.95 + pulse * 0.14;
      groundBeacon.scale.set(ringScale, ringScale, 1);
      portalLight.intensity = 2.6 + pulse * 1.4;
      for (const m of motes) {
        const a = elapsed * m.speed + m.phase;
        m.mesh.position.set(
          Math.cos(a) * m.radius,
          1.45 + Math.sin(a * 1.7) * 0.95,
          0.18 + Math.sin(a) * 0.28,
        );
        m.mesh.rotation.y = a * 2.0;
      }
    }
  };

  const dispose = () => {
    disposed = true;
    signTex.dispose();
    moteGeo.dispose();
    moteMat.dispose();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      }
    });
  };

  return { root, syncUnlocked, update, dispose };
}

// ============================================================================
// PART B: STAGE 2 — PLAYABLE "السوق الكبير" ROYAL KINGDOM MARKET ARENA
// ============================================================================

interface ModularShopVisual {
  id: string;
  blueprint: MarketShopBlueprint;
  root: THREE.Group;
  signCanvas: HTMLCanvasElement;
  signTex: THREE.CanvasTexture;
  entryRing: THREE.Mesh;
  entryRingMat: THREE.MeshBasicMaterial;
  lastBannerKey: string;
  factoryPedestals: Map<string, THREE.Mesh>;
}

export class GrandMarketArena {
  public readonly root = new THREE.Group();
  public readonly interactables: THREE.Object3D[] = [];
  private disposed = false;
  private waterRing: THREE.Mesh;
  private returnPortalGlowMat: THREE.MeshBasicMaterial;
  private returnBeaconRing: THREE.Mesh;
  private modularShops = new Map<string, ModularShopVisual>();
  private questHighlightShopId: string | null = 'market_shop_1';
  private npcs: Array<{
    rig: CharacterRig;
    baseYaw: number;
    phase: number;
  }> = [];

  private readonly materials: ShopMaterials;

  constructor(materials: ShopMaterials, initialWorld?: GrandMarketWorldState) {
    this.materials = materials;
    this.root.name = 'stage2_grand_market_arena';
    this.root.position.set(GRAND_MARKET_ORIGIN.x, 0, GRAND_MARKET_ORIGIN.z);
    this.root.visible = false;

    // 1. Exterior Golden Kingdom Turf Apron & Royal Cobblestone Market Plaza
    const outerTurf = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 52),
      new THREE.MeshStandardMaterial({ color: 0x7cb95a, roughness: 0.95 }),
    );
    outerTurf.rotation.x = -Math.PI / 2;
    outerTurf.position.y = -0.02;
    outerTurf.receiveShadow = true;
    this.root.add(outerTurf);

    const plazaTex = createCobblePlazaTexture();
    const plazaFloor = new THREE.Mesh(
      new THREE.BoxGeometry(29, 0.14, 26),
      new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.84 }),
    );
    plazaFloor.position.set(0, -0.05, 0);
    plazaFloor.receiveShadow = true;
    this.root.add(plazaFloor);

    // Ornate Royal Crimson Street Carpet running N<->S through the Grand Market
    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, 21.5),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 }),
    );
    carpet.position.set(0, 0.03, 0.2);
    carpet.receiveShadow = true;
    this.root.add(carpet);

    const carpetGoldEdge = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.03, 21.7),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.6 }),
    );
    carpetGoldEdge.position.set(0, 0.02, 0.2);
    carpetGoldEdge.receiveShadow = true;
    this.root.add(carpetGoldEdge);

    // Performance & Memory (D): InstancedMesh for repeated stone street bollards (16 bollards in 1 draw call)
    this.buildInstancedStreetProps();

    // North Royal Palace Dais
    const palaceDais = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.55, 3.8),
      new THREE.MeshStandardMaterial({ color: 0xe2d6c1, roughness: 0.72 }),
    );
    palaceDais.position.set(0, 0.28, -11.2);
    palaceDais.castShadow = true;
    palaceDais.receiveShadow = true;
    this.root.add(palaceDais);

    // 2. Central Royal Fountain Base + Animated Water Surface
    const fountainPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.55, 0.42, 24),
      new THREE.MeshStandardMaterial({ color: 0xd1c7b8, roughness: 0.7 }),
    );
    fountainPlinth.position.set(0, 0.21, -0.6);
    fountainPlinth.castShadow = true;
    fountainPlinth.receiveShadow = true;
    this.root.add(fountainPlinth);

    this.waterRing = new THREE.Mesh(
      new THREE.CircleGeometry(1.92, 24),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.3,
      }),
    );
    this.waterRing.rotation.x = -Math.PI / 2;
    this.waterRing.position.set(0, 0.44, -0.6);
    this.root.add(this.waterRing);

    spawnEnvGlbProp(this.root, 'fountain-round-detail.glb', {
      x: 0,
      y: 0.22,
      z: -0.6,
      targetHeight: 2.3,
      isDisposed: () => this.disposed,
    });

    // 3. Real Kingdom Walls, Watchtowers, and Royal Palace Architecture (`.glb`)
    const wallPositions: Array<[number, number, number]> = [
      [-10.5, -13.1, 0],
      [-6.5, -13.1, 0],
      [6.5, -13.1, 0],
      [10.5, -13.1, 0],
      [-14.2, -9.2, Math.PI / 2],
      [-14.2, -4.6, Math.PI / 2],
      [-14.2, 0.0, Math.PI / 2],
      [-14.2, 4.6, Math.PI / 2],
      [-14.2, 9.2, Math.PI / 2],
      [14.2, -9.2, Math.PI / 2],
      [14.2, -4.6, Math.PI / 2],
      [14.2, 0.0, Math.PI / 2],
      [14.2, 4.6, Math.PI / 2],
      [14.2, 9.2, Math.PI / 2],
      [-10.5, 11.9, 0],
      [-6.2, 11.9, 0],
      [6.2, 11.9, 0],
      [10.5, 11.9, 0],
    ];
    for (const [wx, wz, wry] of wallPositions) {
      spawnEnvGlbProp(this.root, 'wall.glb', {
        x: wx,
        z: wz,
        rotY: wry,
        targetHeight: 2.8,
        isDisposed: () => this.disposed,
      });
    }

    // Corner Towers
    const towers: Array<[number, number, string, number]> = [
      [-14.0, -12.8, 'building-sample-tower-c.glb', 6.4],
      [14.0, -12.8, 'building-sample-tower-c.glb', 6.4],
      [-14.0, 11.8, 'building-sample-tower-a.glb', 5.2],
      [14.0, 11.8, 'building-sample-tower-a.glb', 5.2],
    ];
    for (const [tx, tz, file, h] of towers) {
      spawnEnvGlbProp(this.root, file, {
        x: tx,
        z: tz,
        targetHeight: h,
        isDisposed: () => this.disposed,
      });
    }

    // North Royal Palace Backdrop
    spawnEnvGlbProp(this.root, 'building-sample-house-c.glb', {
      x: 0,
      y: 0.45,
      z: -14.2,
      targetHeight: 6.2,
      isDisposed: () => this.disposed,
    });
    spawnEnvGlbProp(this.root, 'building-sample-tower-d.glb', {
      x: -5.2,
      y: 0.35,
      z: -13.6,
      targetHeight: 6.8,
      isDisposed: () => this.disposed,
    });
    spawnEnvGlbProp(this.root, 'building-sample-tower-d.glb', {
      x: 5.2,
      y: 0.35,
      z: -13.6,
      targetHeight: 6.8,
      isDisposed: () => this.disposed,
    });

    // 4. Modular Grand Market Shop Plots (Shop #1 with 3 factories + future unlockable plots)
    for (const bp of GRAND_MARKET_SHOP_BLUEPRINTS) {
      this.mountModularShopPlot(bp);
    }

    // Decorative Southwest Guild Pavilion (balances the plaza layout)
    spawnEnvGlbProp(this.root, 'tent_detailedOpen.glb', {
      x: -7.2,
      z: 3.4,
      rotY: (Math.PI * 3) / 4,
      targetHeight: 2.9,
      isDisposed: () => this.disposed,
    });
    spawnEnvGlbProp(this.root, 'barrel.glb', {
      x: -5.6,
      z: 4.1,
      targetHeight: 0.82,
      isDisposed: () => this.disposed,
    });

    // Supply Carts & Trees lining the exterior courtyard around walls
    spawnEnvGlbProp(this.root, 'cart-high.glb', {
      x: -11.0,
      z: -0.7,
      rotY: Math.PI / 2,
      targetHeight: 1.5,
      isDisposed: () => this.disposed,
    });
    spawnEnvGlbProp(this.root, 'cart-high.glb', {
      x: 11.0,
      z: -0.7,
      rotY: -Math.PI / 2,
      targetHeight: 1.5,
      isDisposed: () => this.disposed,
    });
    for (const [lx, lz] of [
      [-4.2, -8.5],
      [4.2, -8.5],
      [-4.2, 6.2],
      [4.2, 6.2],
    ] as const) {
      spawnEnvGlbProp(this.root, 'lantern.glb', {
        x: lx,
        z: lz,
        targetHeight: 1.9,
        isDisposed: () => this.disposed,
      });
      const lampLight = new THREE.PointLight(0xffcb57, 1.35, 9.0, 1.7);
      lampLight.position.set(lx, 1.95, lz);
      this.root.add(lampLight);
    }

    for (const [tx, tz] of [
      [-17.2, -7.5],
      [-17.5, 4.0],
      [17.2, -7.5],
      [17.5, 4.0],
    ] as const) {
      spawnEnvGlbProp(this.root, 'tree_oak.glb', {
        x: tx,
        z: tz,
        targetHeight: 4.8,
        isDisposed: () => this.disposed,
      });
    }

    // 5. Royal Characters inside the Grand Market (King on dais + 2 Guards)
    const addMarketNpc = (
      glbId: 'King' | 'Archer' | 'HeavyWarrior',
      x: number,
      y: number,
      z: number,
      rotY: number,
      variant: number,
    ) => {
      const rig = createCustomerCharacter(variant, this.materials);
      rig.group.position.set(x, y, z);
      rig.group.rotation.y = rotY;
      attachCharacterGlbToRig(rig, glbId, { scaleMultiplier: glbId === 'King' ? 1.08 : 1.0 });
      this.root.add(rig.group);
      this.npcs.push({ rig, baseYaw: rotY, phase: variant * 1.3 });
    };
    addMarketNpc('King', 0, 0.56, -10.5, 0, 0);
    addMarketNpc('HeavyWarrior', -4.0, 0.03, -7.6, Math.PI * 0.15, 1);
    addMarketNpc('Archer', 4.0, 0.03, -7.6, -Math.PI * 0.15, 2);

    // 6. South Return Gate back to Stage 1 ("المتجر الأول")
    const gateGroup = new THREE.Group();
    gateGroup.position.set(GRAND_MARKET_RETURN_GATE_LOCAL.x, 0, GRAND_MARKET_RETURN_GATE_LOCAL.z);
    this.root.add(gateGroup);

    const gateColMat = new THREE.MeshStandardMaterial({ color: 0x8b7e6d, roughness: 0.76 });
    const gColL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), gateColMat);
    gColL.position.set(-2.1, 1.7, 0);
    const gColR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), gateColMat);
    gColR.position.set(2.1, 1.7, 0);
    const gArch = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.65, 1.25), gateColMat);
    gArch.position.set(0, 3.55, 0);
    gateGroup.add(gColL, gColR, gArch);

    spawnEnvGlbProp(gateGroup, 'banner-green.glb', {
      x: -2.1,
      y: 1.6,
      z: -0.62,
      targetHeight: 1.4,
      isDisposed: () => this.disposed,
    });
    spawnEnvGlbProp(gateGroup, 'banner-green.glb', {
      x: 2.1,
      y: 1.6,
      z: -0.62,
      targetHeight: 1.4,
      isDisposed: () => this.disposed,
    });

    this.returnPortalGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const portalSheet = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.1), this.returnPortalGlowMat);
    portalSheet.position.set(0, 1.6, 0);
    gateGroup.add(portalSheet);

    this.returnBeaconRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.28, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.returnBeaconRing.rotation.x = -Math.PI / 2;
    this.returnBeaconRing.position.set(0, 0.08, -1.85);
    gateGroup.add(this.returnBeaconRing);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 144;
    drawRoyalBannerSprite(signCanvas, 'بوابة العودة ✦ المتجر الأول', 'اقترب أو اضغط للرجوع', true);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const returnSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: signTex, transparent: true, depthTest: false }),
    );
    returnSprite.position.set(0, 4.55, -0.4);
    returnSprite.scale.set(3.8, 1.05, 1);
    gateGroup.add(returnSprite);

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 3.8, 2.4),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.set(0, 1.85, -0.35);
    hitMesh.userData = { interactType: 'return_stage1_gate' };
    gateGroup.add(hitMesh);
    this.interactables.push(hitMesh);

    if (initialWorld) {
      this.syncModularShops(initialWorld);
    }
  }

  /**
   * Builds repeated street bollards and golden royal finial caps using InstancedMesh
   * to minimize draw calls and mobile GPU memory overhead.
   */
  private buildInstancedStreetProps(): void {
    const bollardCoords: Array<[number, number]> = [
      [-2.35, -8.2],
      [2.35, -8.2],
      [-2.35, -5.0],
      [2.35, -5.0],
      [-2.35, 2.6],
      [2.35, 2.6],
      [-2.35, 5.4],
      [2.35, 5.4],
      [-2.35, 8.2],
      [2.35, 8.2],
      [-11.8, -8.8],
      [11.8, -8.8],
      [-11.8, 7.8],
      [11.8, 7.8],
    ];
    const postGeo = new THREE.CylinderGeometry(0.14, 0.19, 0.78, 8);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xb7aa96, roughness: 0.78 });
    const postInst = new THREE.InstancedMesh(postGeo, postMat, bollardCoords.length);
    postInst.castShadow = true;
    postInst.receiveShadow = true;

    const capGeo = new THREE.SphereGeometry(0.14, 8, 6);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.32,
      metalness: 0.68,
    });
    const capInst = new THREE.InstancedMesh(capGeo, capMat, bollardCoords.length);

    const dummy = new THREE.Object3D();
    bollardCoords.forEach(([x, z], idx) => {
      dummy.position.set(x, 0.39, z);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.82, z);
      dummy.updateMatrix();
      capInst.setMatrixAt(idx, dummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    this.root.add(postInst, capInst);
  }

  /**
   * Mounts a single modular shop plot cleanly from its blueprint so future shops
   * can be added or unlocked without rebuilding the Grand Market map.
   */
  public mountModularShopPlot(bp: MarketShopBlueprint): void {
    if (this.modularShops.has(bp.id)) return;

    const plotRoot = new THREE.Group();
    plotRoot.name = `modular_shop_${bp.id}`;
    this.root.add(plotRoot);

    // Stone shop terrace plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.24, 4.0),
      new THREE.MeshStandardMaterial({
        color: bp.unlockedByDefault ? 0xdfd3be : 0xb7b2a6,
        roughness: 0.78,
      }),
    );
    plinth.position.set(bp.plotPosition.x, 0.12, bp.plotPosition.z);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plotRoot.add(plinth);

    // Main GLB shop building
    spawnEnvGlbProp(plotRoot, bp.buildingGlb, {
      x: bp.plotPosition.x,
      y: 0.22,
      z: bp.plotPosition.z,
      rotY: bp.rotY,
      targetHeight: bp.id === 'market_shop_1' ? 4.4 : 3.9,
      tintHex: bp.unlockedByDefault ? undefined : 0xb5bec9,
      isDisposed: () => this.disposed,
    });

    // Display stalls & factory weapon pedestals belonging strictly to this shop (3 factories for Shop #1)
    const factoryPedestals = new Map<string, THREE.Mesh>();
    const standGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.56, 10);
    bp.factories.forEach((fBp, idx) => {
      const spread = bp.factories.length === 3 ? (idx - 1) * 1.15 : 0;
      const sx = bp.entryPoint.x + spread * 0.75;
      const sz = bp.entryPoint.z + (bp.plotPosition.z < 0 ? -0.95 : 0.95) + Math.abs(spread) * 0.22;
      const pedMat = new THREE.MeshStandardMaterial({
        color: fBp.buildCost === 0 ? 0xd97706 : 0x64748b,
        roughness: 0.52,
        metalness: 0.25,
      });
      const ped = new THREE.Mesh(standGeo, pedMat);
      ped.position.set(sx, 0.28, sz);
      ped.castShadow = true;
      plotRoot.add(ped);
      factoryPedestals.set(fBp.id, ped);

      const wMesh = createWeaponMeshById(fBp.visualWeaponId, this.materials, 3);
      wMesh.position.set(sx, 0.92, sz);
      wMesh.rotation.y = bp.rotY;
      wMesh.scale.setScalar(0.82);
      plotRoot.add(wMesh);
    });

    // Clear Entry Beacon Ring at bp.entryPoint
    const entryRingMat = new THREE.MeshBasicMaterial({
      color: bp.unlockedByDefault ? 0xfacc15 : 0x94a3b8,
      transparent: true,
      opacity: bp.unlockedByDefault ? 0.72 : 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const entryRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.12, 28), entryRingMat);
    entryRing.rotation.x = -Math.PI / 2;
    entryRing.position.set(bp.entryPoint.x, 0.09, bp.entryPoint.z);
    plotRoot.add(entryRing);

    // Floating Royal Shop Banner Sprite
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 144;
    drawRoyalBannerSprite(
      signCanvas,
      bp.nameAr,
      bp.unlockedByDefault
        ? `مفتوح ✦ ${bp.factories.length} مصانع`
        : `قفل — ${bp.unlockCost.toLocaleString('en-US')} ذهب`,
      bp.unlockedByDefault,
    );
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: signTex, transparent: true, depthTest: false }),
    );
    signSprite.position.set(bp.plotPosition.x, 5.15, bp.plotPosition.z);
    signSprite.scale.set(3.9, 1.08, 1);
    plotRoot.add(signSprite);

    // Clickable hitbox for opening/unlocking this modular shop
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 4.6, 4.4),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.set(bp.plotPosition.x, 2.3, bp.plotPosition.z);
    hitMesh.userData = { interactType: 'grand_market_shop_entry', marketShopId: bp.id };
    plotRoot.add(hitMesh);
    this.interactables.push(hitMesh);

    this.modularShops.set(bp.id, {
      id: bp.id,
      blueprint: bp,
      root: plotRoot,
      signCanvas,
      signTex,
      entryRing,
      entryRingMat,
      lastBannerKey: '',
      factoryPedestals,
    });
  }

  public syncModularShops(world: GrandMarketWorldState): void {
    this.questHighlightShopId =
      world.goToShopQuestActive && !world.goToShopQuestCompleted ? 'market_shop_1' : null;

    for (const [shopId, visual] of this.modularShops) {
      const shopState = world.shops[shopId];
      if (!shopState) continue;

      const builtCount = Object.values(shopState.factories).filter((f) => f.built).length;
      const totalFactories = visual.blueprint.factories.length;
      const subtitle = shopState.unlocked
        ? `مفتوح ✦ ${builtCount}/${totalFactories} مصانع`
        : `متجر مستقبلي — ${visual.blueprint.unlockCost.toLocaleString('en-US')} ذهب`;
      const bannerKey = `${shopState.unlocked}:${builtCount}/${totalFactories}`;

      if (visual.lastBannerKey !== bannerKey) {
        visual.lastBannerKey = bannerKey;
        drawRoyalBannerSprite(
          visual.signCanvas,
          visual.blueprint.nameAr,
          subtitle,
          shopState.unlocked,
        );
        visual.signTex.needsUpdate = true;
      }

      visual.entryRingMat.color.setHex(shopState.unlocked ? 0xfacc15 : 0x94a3b8);

      for (const [fid, ped] of visual.factoryPedestals) {
        const fState = shopState.factories[fid];
        const mat = ped.material as THREE.MeshStandardMaterial;
        if (fState?.built) {
          mat.color.setHex(0xeab308);
          mat.emissive.setHex(0x854d0e);
          mat.emissiveIntensity = 0.25;
        } else {
          mat.color.setHex(0x64748b);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }
    }
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  public update(dt: number, elapsed: number): void {
    if (!this.root.visible || this.disposed) return;

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8);
    this.returnPortalGlowMat.opacity = 0.24 + pulse * 0.16;
    const rs = 0.94 + pulse * 0.12;
    this.returnBeaconRing.scale.set(rs, rs, 1);

    const waterMat = this.waterRing.material as THREE.MeshStandardMaterial;
    waterMat.emissiveIntensity = 0.28 + pulse * 0.18;

    for (const [shopId, visual] of this.modularShops) {
      const isQuestTarget = this.questHighlightShopId === shopId;
      const s = isQuestTarget ? 1.0 + pulse * 0.24 : 0.96 + pulse * 0.08;
      visual.entryRing.scale.set(s, s, 1);
      visual.entryRingMat.opacity = isQuestTarget ? 0.58 + pulse * 0.36 : 0.45 + pulse * 0.18;
    }

    for (const npc of this.npcs) {
      updateCharacterGlbAnimation(npc.rig, dt, false, 1);
      npc.rig.group.rotation.y = npc.baseYaw + Math.sin(elapsed * 0.65 + npc.phase) * 0.14;
    }
  }

  public dispose(): void {
    this.disposed = true;
    for (const npc of this.npcs) {
      npc.rig.mixer?.stopAllAction();
      npc.rig.badgeTexture?.dispose();
    }
    this.npcs = [];
    this.interactables.length = 0;
    this.modularShops.clear();

    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        // Never dispose geometries/materials owned by cached GLB templates
        if (!m.userData?.sharedAssetTemplate) {
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        } else if (m.userData?.ownsClonedMaterial) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sp = obj as THREE.Sprite;
        sp.material.map?.dispose();
        sp.material.dispose();
      }
    });
    if (this.root.parent) {
      this.root.parent.remove(this.root);
    }
  }
}

function createCobblePlazaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d9cfbe';
    ctx.fillRect(0, 0, 512, 512);
    const step = 32;
    for (let y = 0; y < 512; y += step) {
      const offset = ((y / step) % 2) * (step * 0.5);
      for (let x = -step; x < 512 + step; x += step) {
        const v = Math.abs(Math.sin(x * 12.9898 + y * 78.233)) % 1;
        ctx.fillStyle = v > 0.65 ? '#dfd5c5' : v > 0.3 ? '#d4c9b8' : '#c9bda9';
        ctx.fillRect(x + offset + 2, y + 2, step - 4, step - 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
