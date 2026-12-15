import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  GRAND_MARKET_SHOP_BLUEPRINTS,
  type GrandMarketWorldState,
  type MarketShopBlueprint,
} from './grandMarketWorld';
import type { ShopMaterials } from './models';
import { GRAND_MARKET_GATE_POS } from './pathfinding';

export const GRAND_MARKET_ORIGIN = new THREE.Vector3(0, 0, -220);

export const GRAND_MARKET_PLAYER_SPAWN_LOCAL = {
  x: 0,
  z: 8.2,
  rotY: Math.PI,
} as const;

export const GRAND_MARKET_RETURN_STAND_LOCAL = {
  x: 0,
  z: 9.8,
} as const;

const ARENA_HALF_W = 12.2;
const ARENA_MIN_Z = -10.0;
const ARENA_MAX_Z = 10.6;

// ============================================================================
// LOCAL ENVIRONMENT GLB & SHARED COLORMAP ASSET LOADER
// ============================================================================

const ENV_ASSETS_BASE = '/assets/aistudio';
const ENV_COLORMAP_PATH = `${ENV_ASSETS_BASE}/colormap.png`;

let sharedEnvGltfLoader: GLTFLoader | null = null;
let sharedEnvColormap: THREE.Texture | null = null;
let sharedEnvColormapPromise: Promise<THREE.Texture | null> | null = null;

const envGlbCache = new Map<string, THREE.Group>();
const envGlbPending = new Map<string, Promise<THREE.Group | null>>();
const envGlbFailed = new Set<string>();

function canUseBrowserLoaders(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function getEnvGltfLoader(): GLTFLoader {
  if (!sharedEnvGltfLoader) {
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      const match = url.match(/(?:^|\/)Textures\/([^/?#]+)$/i);
      if (match) {
        return `${ENV_ASSETS_BASE}/${match[1]}`;
      }
      return url;
    });
    sharedEnvGltfLoader = new GLTFLoader(manager);
  }
  return sharedEnvGltfLoader;
}

/**
 * Loads the shared Kenney/KayKit environment atlas (`public/assets/aistudio/colormap.png`)
 * once and caches it. Returns `null` on failure so CentralAssetLoader can report & retry.
 */
export function loadSharedEnvColormap(): Promise<THREE.Texture | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  if (sharedEnvColormap) return Promise.resolve(sharedEnvColormap);
  if (sharedEnvColormapPromise) return sharedEnvColormapPromise;

  const loader = new THREE.TextureLoader();
  sharedEnvColormapPromise = new Promise<THREE.Texture | null>((resolve) => {
    loader.load(
      ENV_COLORMAP_PATH,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        sharedEnvColormap = tex;
        resolve(tex);
      },
      undefined,
      () => {
        sharedEnvColormapPromise = null;
        resolve(null);
      },
    );
  });
  return sharedEnvColormapPromise;
}

function prepareEnvTemplate(root: THREE.Group, colormap: THREE.Texture | null): THREE.Group {
  root.userData.sharedEnvTemplate = true;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.sharedEnvTemplate = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData.sharedEnvTemplate = true;
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.needsUpdate = true;
      } else if (colormap && std.isMeshStandardMaterial) {
        std.map = colormap;
        std.needsUpdate = true;
      }
    }
  });
  return root;
}

/**
 * Loads and caches a local environment `.glb` from `public/assets/aistudio/<fileName>`.
 * Resolves to the cached template `THREE.Group` (call `.clone(true)` before mounting),
 * or `null` on failure so retry flows can recover cleanly.
 */
export function loadLocalEnvironmentGlb(fileName: string): Promise<THREE.Group | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  const cleanName = fileName.replace(/^\/+/, '');
  const cached = envGlbCache.get(cleanName);
  if (cached) return Promise.resolve(cached);

  const inFlight = envGlbPending.get(cleanName);
  if (inFlight) return inFlight;

  const url = `${ENV_ASSETS_BASE}/${encodeURIComponent(cleanName)}`;
  const loader = getEnvGltfLoader();

  const promise = Promise.all([
    new Promise<THREE.Group | null>((resolve) => {
      loader.load(
        url,
        (gltf) => resolve(gltf.scene ?? null),
        undefined,
        () => resolve(null),
      );
    }),
    loadSharedEnvColormap(),
  ])
    .then(([sceneGroup, colormap]) => {
      envGlbPending.delete(cleanName);
      if (!sceneGroup) {
        envGlbFailed.add(cleanName);
        return null;
      }
      envGlbFailed.delete(cleanName);
      const prepared = prepareEnvTemplate(sceneGroup, colormap);
      envGlbCache.set(cleanName, prepared);
      return prepared;
    })
    .catch(() => {
      envGlbPending.delete(cleanName);
      envGlbFailed.add(cleanName);
      return null;
    });

  envGlbPending.set(cleanName, promise);
  return promise;
}

/**
 * Clears cached failure entries so `CentralAssetLoader.retryFailed()` can re-attempt
 * loading failed local environment GLBs or the shared colormap texture.
 */
export function clearFailedEnvGlbCache(fileName?: string): void {
  if (!sharedEnvColormap) {
    sharedEnvColormapPromise = null;
  }
  if (fileName) {
    const cleanName = fileName.replace(/^\/+/, '');
    envGlbFailed.delete(cleanName);
    if (!envGlbCache.has(cleanName)) {
      envGlbPending.delete(cleanName);
    }
    return;
  }
  envGlbFailed.clear();
  for (const key of Array.from(envGlbPending.keys())) {
    if (!envGlbCache.has(key)) {
      envGlbPending.delete(key);
    }
  }
}

export interface SpawnEnvGlbPropOptions {
  x?: number;
  y?: number;
  z?: number;
  rotX?: number;
  rotY?: number;
  rotZ?: number;
  targetHeight?: number;
  scale?: number;
  isDisposed?: () => boolean;
  onLoaded?: (instance: THREE.Group) => void;
}

function mountGlbCloneNormalized(
  parent: THREE.Object3D,
  template: THREE.Group,
  targetHeight: number,
  offset: { x?: number; y?: number; z?: number; rotX?: number; rotY?: number; rotZ?: number; scale?: number } = {},
): THREE.Group {
  const holder = new THREE.Group();
  holder.userData.sharedEnvTemplate = true;
  holder.position.set(offset.x ?? 0, offset.y ?? 0, offset.z ?? 0);
  holder.rotation.set(offset.rotX ?? 0, offset.rotY ?? 0, offset.rotZ ?? 0);

  const clone = template.clone(true);
  clone.userData.sharedEnvTemplate = true;
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale =
    offset.scale !== undefined
      ? offset.scale
      : size.y > 0.001
        ? targetHeight / size.y
        : 1;
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  holder.add(clone);
  parent.add(holder);
  return holder;
}

/**
 * Asynchronously loads a cached local environment `.glb` prop from `public/assets/aistudio/`
 * and mounts a normalized, ground-aligned clone onto `parent`. Safely skips mounting if
 * `options.isDisposed?.()` returns true by the time the asset resolves.
 */
export function spawnEnvGlbProp(
  parent: THREE.Object3D,
  fileName: string,
  options: SpawnEnvGlbPropOptions = {},
): Promise<THREE.Group | null> {
  return loadLocalEnvironmentGlb(fileName).then((tpl) => {
    if (!tpl || options.isDisposed?.()) return null;
    const mounted = mountGlbCloneNormalized(parent, tpl, options.targetHeight ?? 1, {
      x: options.x,
      y: options.y,
      z: options.z,
      rotX: options.rotX,
      rotY: options.rotY,
      rotZ: options.rotZ,
      scale: options.scale,
    });
    options.onLoaded?.(mounted);
    return mounted;
  });
}

// ============================================================================
// COLLISION & DISPOSAL HELPERS
// ============================================================================

/**
 * Keeps the player cleanly inside the Grand Market marble plaza and prevents
 * walking through the central Royal Fountain or modular shop buildings.
 */
export function resolveGrandMarketObstacles(
  localX: number,
  localZ: number,
  radius: number,
): { x: number; z: number } {
  let x = THREE.MathUtils.clamp(localX, -ARENA_HALF_W + radius, ARENA_HALF_W - radius);
  let z = THREE.MathUtils.clamp(localZ, ARENA_MIN_Z + radius, ARENA_MAX_Z - radius);

  // Central Royal Fountain circular obstacle (radius 2.15m at local 0, 0)
  const fountainR = 2.15 + radius;
  const distF = Math.hypot(x, z);
  if (distF < fountainR) {
    if (distF < 0.001) {
      z = fountainR;
    } else {
      x = (x / distF) * fountainR;
      z = (z / distF) * fountainR;
    }
  }

  // Keep player outside modular shop building footprints while leaving entryPoints wide open
  for (const bp of GRAND_MARKET_SHOP_BLUEPRINTS) {
    const dx = x - bp.plotPosition.x;
    const dz = z - bp.plotPosition.z;
    const minDist = 1.9 + radius;
    const d = Math.hypot(dx, dz);
    if (d < minDist) {
      if (d < 0.001) {
        x = bp.entryPoint.x;
        z = bp.entryPoint.z;
      } else {
        x = bp.plotPosition.x + (dx / d) * minDist;
        z = bp.plotPosition.z + (dz / d) * minDist;
      }
    }
  }

  return { x, z };
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj.userData?.sharedEnvTemplate) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !mesh.userData?.sharedEnvTemplate) {
      geos.add(mesh.geometry);
    }
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (m && !m.userData?.sharedEnvTemplate) {
          mats.add(m);
        }
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

// ============================================================================
// STAGE 1 COURTYARD GATE TO GRAND MARKET
// ============================================================================

export interface GrandMarketCourtyardGate {
  root: THREE.Group;
  syncUnlocked: (unlocked: boolean, percent: number) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

/**
 * Builds the ornate stone-and-gold Grand Market Courtyard Gate along Stage 1's
 * exterior East road (`GRAND_MARKET_GATE_POS`). Clickable via raycaster
 * (`interactType: 'grand_market_gate'`).
 */
export function createGrandMarketCourtyardGate(
  interactables: THREE.Object3D[],
): GrandMarketCourtyardGate {
  const root = new THREE.Group();
  root.name = 'grand_market_courtyard_gate';
  root.position.set(GRAND_MARKET_GATE_POS.x, 0, GRAND_MARKET_GATE_POS.z);

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.62 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x707784, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xebc049,
    roughness: 0.28,
    metalness: 0.78,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b4250,
    roughness: 0.48,
    metalness: 0.72,
  });

  // Left & right carved pillars
  for (const sz of [-1.45, 1.45]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.95), stoneMat);
    plinth.position.set(0, 0.17, sz);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 3.1, 0.72), marbleMat);
    pillar.position.set(0, 1.85, sz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    root.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), goldMat);
    cap.position.set(0, 3.48, sz);
    cap.castShadow = true;
    root.add(cap);
  }

  // Grand arched lintel + royal crest
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 3.9), marbleMat);
  lintel.position.set(0, 3.82, 0);
  lintel.castShadow = true;
  root.add(lintel);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 4.02), goldMat);
  goldTrim.position.set(0, 4.14, 0);
  root.add(goldTrim);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), goldMat);
  crest.position.set(0, 4.55, 0);
  root.add(crest);

  // Iron gate bars visible while Stage 1 is not yet 100% completed
  const lockedBarsGroup = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.25, 8), ironMat);
    bar.position.set(0, 1.65, i * 0.34);
    lockedBarsGroup.add(bar);
  }
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 2.3), ironMat);
  crossBar.position.set(0, 1.6, 0);
  lockedBarsGroup.add(crossBar);
  root.add(lockedBarsGroup);

  // Subtle luminous portal shimmer visible once unlocked
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 3.3), portalMat);
  portalPlane.rotation.y = Math.PI / 2;
  portalPlane.position.set(0, 1.72, 0);
  portalPlane.visible = false;
  root.add(portalPlane);

  // Enhance courtyard gate with cached local GLB banners & lanterns when ready
  let disposed = false;
  void Promise.all([
    loadLocalEnvironmentGlb('banner-red.glb'),
    loadLocalEnvironmentGlb('lantern.glb'),
  ]).then(([bannerTpl, lanternTpl]) => {
    if (disposed) return;
    if (bannerTpl) {
      for (const sz of [-2.25, 2.25]) {
        mountGlbCloneNormalized(root, bannerTpl, 2.4, { x: -0.45, y: 0, z: sz, rotY: -Math.PI / 2 });
      }
    }
    if (lanternTpl) {
      for (const sz of [-1.45, 1.45]) {
        mountGlbCloneNormalized(root, lanternTpl, 0.72, { x: -0.52, y: 2.55, z: sz });
      }
    }
  });

  // Clickable raycaster proxy
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 4.4, 3.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 2.2, 0);
  hitMesh.userData.interactType = 'grand_market_gate';
  root.add(hitMesh);
  interactables.push(hitMesh);

  let isUnlocked = false;

  return {
    root,
    syncUnlocked(unlocked: boolean, _percent: number) {
      isUnlocked = unlocked;
      lockedBarsGroup.visible = !unlocked;
      portalPlane.visible = unlocked;
    },
    update(_dt: number, elapsed: number) {
      crest.rotation.y = elapsed * (isUnlocked ? 1.5 : 0.4);
      crest.position.y = 4.55 + Math.sin(elapsed * 2.2) * (isUnlocked ? 0.1 : 0.03);
      if (isUnlocked) {
        portalMat.opacity = 0.22 + (0.5 + 0.5 * Math.sin(elapsed * 2.8)) * 0.14;
      }
    },
    dispose() {
      disposed = true;
      const idx = interactables.indexOf(hitMesh);
      if (idx >= 0) interactables.splice(idx, 1);
      disposeObjectTree(root);
    },
  };
}

// ============================================================================
// STAGE 2: ROYAL GRAND MARKET ARENA WITH MODULAR SHOPS
// ============================================================================

interface ModularShopVisualRig {
  blueprint: MarketShopBlueprint;
  plotGroup: THREE.Group;
  entryRing: THREE.Mesh;
  entryRingMat: THREE.MeshBasicMaterial;
  beacon: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  lockBadge: THREE.Group;
  fallbackFacade: THREE.Group;
  glbMounted: boolean;
  questHighlighted: boolean;
  readyCount: number;
}

/**
 * Stage 2: Royal Grand Market Arena — sculpted marble citadel plaza isolated at
 * `GRAND_MARKET_ORIGIN` with a royal carpet, central fountain, modular GLB shops,
 * market stalls, animated braziers, and a clickable South Return Gate back to Stage 1.
 */
export class GrandMarketArena {
  public readonly root = new THREE.Group();
  public readonly interactables: THREE.Object3D[] = [];

  private readonly brazierFlames: THREE.Mesh[] = [];
  private readonly fountainCrystal: THREE.Mesh;
  private readonly shopRigs = new Map<string, ModularShopVisualRig>();
  private disposed = false;

  constructor(_mats: ShopMaterials, initialWorld?: GrandMarketWorldState) {
    this.root.name = 'grand_market_arena_root';
    this.root.position.copy(GRAND_MARKET_ORIGIN);
    this.root.visible = false;

    const marbleFloorMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe4,
      roughness: 0.62,
      metalness: 0.04,
    });
    const borderStoneMat = new THREE.MeshStandardMaterial({
      color: 0xd9cfbe,
      roughness: 0.72,
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0x9b1c2c,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xeec148,
      roughness: 0.28,
      metalness: 0.78,
    });
    const wallIvoryMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e7,
      roughness: 0.7,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x6fb34f,
      roughness: 0.9,
    });

    // Exterior lush royal gardens surrounding the plaza
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(82, 74), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.05;
    lawn.receiveShadow = true;
    this.root.add(lawn);

    // Main ivory marble plaza slab
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.24, 22.8), marbleFloorMat);
    plaza.position.set(0, -0.12, 0.2);
    plaza.receiveShadow = true;
    this.root.add(plaza);

    // Perimeter stone trim border
    const border = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.16, 23.6), borderStoneMat);
    border.position.set(0, -0.14, 0.2);
    border.receiveShadow = true;
    this.root.add(border);

    // Royal crimson carpet runner from South Return Gate to central Fountain
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 18.6), carpetMat);
    carpet.position.set(0, 0.02, 0.6);
    carpet.receiveShadow = true;
    this.root.add(carpet);

    for (const sx of [-1.62, 1.62]) {
      const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 18.6), goldMat);
      goldEdge.position.set(sx, 0.025, 0.6);
      this.root.add(goldEdge);
    }

    // Central Royal Fountain (base + GLB upgrade when loaded)
    const fountainGroup = new THREE.Group();
    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.62, 20), wallIvoryMat);
    basinOuter.position.set(0, 0.31, 0);
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    fountainGroup.add(basinOuter);

    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 0.08, 20),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.24,
        roughness: 0.18,
        metalness: 0.15,
      }),
    );
    waterDisc.position.set(0, 0.56, 0);
    fountainGroup.add(waterDisc);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.65, 12), wallIvoryMat);
    spire.position.set(0, 1.15, 0);
    spire.castShadow = true;
    fountainGroup.add(spire);

    this.fountainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
    this.fountainCrystal.position.set(0, 2.52, 0);
    this.fountainCrystal.castShadow = true;
    fountainGroup.add(this.fountainCrystal);
    this.root.add(fountainGroup);

    // Build modular shops from GRAND_MARKET_SHOP_BLUEPRINTS
    for (const bp of GRAND_MARKET_SHOP_BLUEPRINTS) {
      this.buildModularShopPlot(bp, borderStoneMat, wallIvoryMat, goldMat);
    }

    // North Citadel Colonnade Wall
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(26.4, 3.2, 0.6), wallIvoryMat);
    northWall.position.set(0, 1.6, -11.0);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    this.root.add(northWall);

    const northTrim = new THREE.Mesh(new THREE.BoxGeometry(26.6, 0.22, 0.72), goldMat);
    northTrim.position.set(0, 3.25, -11.0);
    this.root.add(northTrim);

    // 4 Royal Braziers with warm animated flames
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffb732,
      emissive: 0xff6b00,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const brazierSpots: Array<[number, number]> = [
      [-4.2, -7.8],
      [4.2, -7.8],
      [-3.4, 9.6],
      [3.4, 9.6],
    ];
    for (const [bx, bz] of brazierSpots) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.05, 8), goldMat);
      stand.position.set(bx, 0.525, bz);
      stand.castShadow = true;
      this.root.add(stand);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 7), flameMat);
      flame.position.set(bx, 1.32, bz);
      this.root.add(flame);
      this.brazierFlames.push(flame);
    }

    // South Return Archway leading back to Stage 1 Workshop (`return_stage1_gate`)
    const returnGate = new THREE.Group();
    returnGate.position.set(
      GRAND_MARKET_RETURN_STAND_LOCAL.x,
      0,
      GRAND_MARKET_RETURN_STAND_LOCAL.z + 1.1,
    );
    for (const sx of [-1.75, 1.75]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.76, 3.2, 0.76), wallIvoryMat);
      p.position.set(sx, 1.6, 0);
      p.castShadow = true;
      returnGate.add(p);
    }
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.52, 0.86), goldMat);
    archTop.position.set(0, 3.35, 0);
    archTop.castShadow = true;
    returnGate.add(archTop);

    const returnHit = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.8, 1.8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    returnHit.position.set(0, 1.9, 0);
    returnHit.userData.interactType = 'return_stage1_gate';
    returnGate.add(returnHit);
    this.interactables.push(returnHit);

    this.root.add(returnGate);

    // Mount preloaded Grand Market GLB landmarks & market props asynchronously
    this.mountEnvironmentGlbProps(fountainGroup, basinOuter, spire);

    if (initialWorld) {
      this.syncModularShops(initialWorld);
    }
  }

  private buildModularShopPlot(
    bp: MarketShopBlueprint,
    stoneMat: THREE.MeshStandardMaterial,
    wallMat: THREE.MeshStandardMaterial,
    goldMat: THREE.MeshStandardMaterial,
  ): void {
    const plotGroup = new THREE.Group();
    plotGroup.name = `gm_shop_plot_${bp.id}`;
    plotGroup.position.set(bp.plotPosition.x, 0, bp.plotPosition.z);
    plotGroup.rotation.y = bp.rotY;
    this.root.add(plotGroup);

    // Stone foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.6), stoneMat);
    plinth.position.y = 0.12;
    plinth.receiveShadow = true;
    plotGroup.add(plinth);

    // Lightweight architectural placeholder facade (hidden automatically once GLB building mounts)
    const fallbackFacade = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), wallMat);
    body.position.y = 1.3;
    body.castShadow = true;
    body.receiveShadow = true;
    fallbackFacade.add(body);

    const canopyColor = bp.unlockedByDefault ? 0x9b1c2c : 0x264380;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.55, 1.25, 4),
      new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.72 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.0;
    roof.castShadow = true;
    fallbackFacade.add(roof);
    plotGroup.add(fallbackFacade);

    // Lock emblem displayed above locked modular shop plots
    const lockBadge = new THREE.Group();
    lockBadge.position.set(0, 4.35, 0);
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 0.24), goldMat);
    lockBadge.add(lockBody);
    const shackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.06, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.72 }),
    );
    shackle.position.y = 0.26;
    lockBadge.add(shackle);
    plotGroup.add(lockBadge);

    // Entry trigger ring on the ground at `bp.entryPoint`
    const entryRingMat = new THREE.MeshBasicMaterial({
      color: bp.unlockedByDefault ? 0x52d669 : 0x94a3b8,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    const entryRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.32, 24), entryRingMat);
    entryRing.rotation.x = -Math.PI / 2;
    entryRing.position.set(bp.entryPoint.x, 0.06, bp.entryPoint.z);
    this.root.add(entryRing);

    // Floating quest / status crystal beacon above the shop entry
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffd84d,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.35,
    });
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), beaconMat);
    beacon.position.set(bp.entryPoint.x, 2.35, bp.entryPoint.z);
    this.root.add(beacon);

    // Clickable raycaster proxy covering both the building and entry zone
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 4.2, 4.4),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.set(0, 2.1, 0.5);
    hitMesh.userData.interactType = 'grand_market_shop_entry';
    hitMesh.userData.marketShopId = bp.id;
    plotGroup.add(hitMesh);
    this.interactables.push(hitMesh);

    const rig: ModularShopVisualRig = {
      blueprint: bp,
      plotGroup,
      entryRing,
      entryRingMat,
      beacon,
      beaconMat,
      lockBadge,
      fallbackFacade,
      glbMounted: false,
      questHighlighted: false,
      readyCount: 0,
    };
    this.shopRigs.set(bp.id, rig);

    // Load actual local GLB building facade
    void loadLocalEnvironmentGlb(bp.buildingGlb).then((tpl) => {
      if (this.disposed || !tpl || rig.glbMounted) return;
      rig.glbMounted = true;
      rig.fallbackFacade.visible = false;
      mountGlbCloneNormalized(rig.plotGroup, tpl, 4.0, { y: 0.24 });
    });
  }

  private mountEnvironmentGlbProps(
    fountainGroup: THREE.Group,
    fallbackBasin: THREE.Mesh,
    fallbackSpire: THREE.Mesh,
  ): void {
    void loadLocalEnvironmentGlb('fountain-round-detail.glb').then((tpl) => {
      if (this.disposed || !tpl) return;
      fallbackBasin.visible = false;
      fallbackSpire.visible = false;
      mountGlbCloneNormalized(fountainGroup, tpl, 2.25, { y: 0 });
    });

    void Promise.all([
      loadLocalEnvironmentGlb('stall-red.glb'),
      loadLocalEnvironmentGlb('stall-green.glb'),
      loadLocalEnvironmentGlb('building-sample-tower-c.glb'),
      loadLocalEnvironmentGlb('tree_oak.glb'),
      loadLocalEnvironmentGlb('banner-red.glb'),
      loadLocalEnvironmentGlb('banner-green.glb'),
      loadLocalEnvironmentGlb('lantern.glb'),
    ]).then(([stallRed, stallGreen, towerC, oakTree, bannerRed, bannerGreen, lantern]) => {
      if (this.disposed) return;

      if (stallRed) {
        mountGlbCloneNormalized(this.root, stallRed, 2.1, { x: -7.8, y: 0, z: 3.8, rotY: Math.PI * 0.5 });
      }
      if (stallGreen) {
        mountGlbCloneNormalized(this.root, stallGreen, 2.1, { x: -7.8, y: 0, z: 7.4, rotY: Math.PI * 0.5 });
      }
      if (towerC) {
        mountGlbCloneNormalized(this.root, towerC, 6.2, { x: -11.4, y: 0, z: -9.8 });
        mountGlbCloneNormalized(this.root, towerC, 6.2, { x: 11.4, y: 0, z: -9.8 });
      }
      if (oakTree) {
        const treeCoords: Array<[number, number]> = [
          [-15.2, -7.5],
          [-15.2, 4.5],
          [15.2, -7.5],
          [15.2, 4.5],
          [-11.5, 13.0],
          [11.5, 13.0],
        ];
        for (const [tx, tz] of treeCoords) {
          mountGlbCloneNormalized(this.root, oakTree, 4.5, { x: tx, y: -0.04, z: tz });
        }
      }
      if (bannerRed) {
        mountGlbCloneNormalized(this.root, bannerRed, 2.4, { x: -2.4, y: 0, z: -9.8 });
        mountGlbCloneNormalized(this.root, bannerRed, 2.4, { x: 2.4, y: 0, z: -9.8 });
      }
      if (bannerGreen) {
        mountGlbCloneNormalized(this.root, bannerGreen, 2.3, { x: -2.8, y: 0, z: 10.2 });
        mountGlbCloneNormalized(this.root, bannerGreen, 2.3, { x: 2.8, y: 0, z: 10.2 });
      }
      if (lantern) {
        for (const [lx, lz] of [
          [-2.2, -4.6],
          [2.2, -4.6],
          [-2.2, 4.6],
          [2.2, 4.6],
        ] as Array<[number, number]>) {
          mountGlbCloneNormalized(this.root, lantern, 1.2, { x: lx, y: 0, z: lz });
        }
      }
    });
  }

  /**
   * Synchronizes visual state of every modular shop plot (unlocked glow, locked padlock,
   * ready stock indicator, and «اذهب إلى المتجر» quest beacon on Shop #1).
   */
  public syncModularShops(world: GrandMarketWorldState): void {
    for (const [shopId, rig] of this.shopRigs.entries()) {
      const shopState = world.shops[shopId];
      const unlocked = Boolean(shopState?.unlocked);
      const isQuestTarget =
        shopId === 'market_shop_1' &&
        Boolean(world.goToShopQuestActive) &&
        !world.goToShopQuestCompleted;

      let readyCount = 0;
      if (shopState?.factories) {
        for (const f of Object.values(shopState.factories)) {
          if (f.built) readyCount += f.readyCount;
        }
      }

      rig.questHighlighted = isQuestTarget;
      rig.readyCount = readyCount;
      rig.lockBadge.visible = !unlocked;

      if (isQuestTarget) {
        rig.entryRingMat.color.setHex(0xffd84d);
        rig.entryRingMat.opacity = 0.95;
        rig.beacon.visible = true;
        rig.beaconMat.color.setHex(0xffd84d);
        rig.beaconMat.emissive.setHex(0xf59e0b);
        rig.beaconMat.emissiveIntensity = 1.05;
      } else if (unlocked) {
        rig.entryRingMat.color.setHex(readyCount > 0 ? 0xfbbf24 : 0x52d669);
        rig.entryRingMat.opacity = readyCount > 0 ? 0.9 : 0.72;
        rig.beacon.visible = readyCount > 0;
        rig.beaconMat.color.setHex(0x52d669);
        rig.beaconMat.emissive.setHex(0x16a34a);
        rig.beaconMat.emissiveIntensity = 0.65;
      } else {
        rig.entryRingMat.color.setHex(0x94a3b8);
        rig.entryRingMat.opacity = 0.42;
        rig.beacon.visible = false;
      }
    }
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  public update(_dt: number, elapsed: number): void {
    this.fountainCrystal.rotation.y = elapsed * 1.1;
    this.fountainCrystal.position.y = 2.52 + Math.sin(elapsed * 2.4) * 0.1;

    for (let i = 0; i < this.brazierFlames.length; i++) {
      const f = this.brazierFlames[i];
      const pulse = 0.88 + 0.18 * Math.sin(elapsed * 6.5 + i * 1.4);
      f.scale.set(0.95, pulse, 0.95);
    }

    for (const rig of this.shopRigs.values()) {
      if (rig.beacon.visible) {
        const speed = rig.questHighlighted ? 3.2 : 1.9;
        rig.beacon.rotation.y = elapsed * speed;
        rig.beacon.position.y = 2.25 + Math.sin(elapsed * speed * 1.3) * 0.2;
      }
      if (rig.questHighlighted) {
        const ringPulse = 1 + Math.sin(elapsed * 5.0) * 0.1;
        rig.entryRing.scale.setScalar(ringPulse);
      } else {
        rig.entryRing.scale.setScalar(1);
      }
      if (rig.lockBadge.visible) {
        rig.lockBadge.position.y = 4.35 + Math.sin(elapsed * 2.1) * 0.08;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.interactables.length = 0;
    this.shopRigs.clear();
    disposeObjectTree(this.root);
  }
}
