import * as THREE from 'three';
import { TYCOON_WEAPON_ORDER, TycoonWeaponId, isTycoonWeaponId } from './weaponCatalog';
import { getWorld1WeaponTemplate } from './world1AssetRegistry';

const SNAPSHOT_SIZE = 224;
const CLOUD_SIZE = 256;

interface WeaponSnapshotCameraConfig {
  rotX: number;
  rotY: number;
  rotZ: number;
  fillRatio: number;
}

/**
 * Hero diagonal presentation angles & tight camera framing (+35% larger inside clouds)
 * so Wooden Sword, Iron Sword, Knight Shield, Golden Spear, Royal Bow, and Arcane Staff
 * are immediately distinguishable at a glance on mobile screens.
 */
const WEAPON_SNAPSHOT_ANGLES: Record<TycoonWeaponId, WeaponSnapshotCameraConfig> = {
  woodenSword: { rotX: 0.22, rotY: 0.42, rotZ: -0.72, fillRatio: 0.96 },
  ironSword: { rotX: 0.22, rotY: 0.46, rotZ: -0.72, fillRatio: 0.97 },
  knightShield: { rotX: -0.14, rotY: 0.34, rotZ: -0.12, fillRatio: 0.92 },
  battleAxe: { rotX: 0.18, rotY: 0.38, rotZ: -0.74, fillRatio: 0.97 }, // Royal Golden Spear
  royalBow: { rotX: 0.14, rotY: 0.28, rotZ: -0.52, fillRatio: 0.95 },
  arcaneStaff: { rotX: 0.18, rotY: 0.36, rotZ: -0.68, fillRatio: 0.97 },
};

export interface SmartCloudOrderItem {
  weaponId: TycoonWeaponId;
  requestedQty: number;
  deliveredQty: number;
}

const weaponSnapshotCanvases = new Map<TycoonWeaponId, HTMLCanvasElement>();
const cloudTextureCache = new Map<string, THREE.CanvasTexture>();
const cloudCanvasCache = new Map<string, HTMLCanvasElement>();
const snapshotListeners = new Set<(wid: TycoonWeaponId) => void>();

let snapshotRevision = 0;
let initializedRenderer: THREE.WebGLRenderer | null = null;
let initializedEnvMap: THREE.Texture | null = null;
let capturingStarted = false;

export function getWeaponSnapshotRevision(): number {
  return snapshotRevision;
}

export function onWeaponSnapshotReady(cb: (wid: TycoonWeaponId) => void): () => void {
  snapshotListeners.add(cb);
  return () => {
    snapshotListeners.delete(cb);
  };
}

export function getWeaponSnapshotCanvas(
  weaponId: string | null | undefined,
): HTMLCanvasElement | null {
  if (!weaponId || !isTycoonWeaponId(weaponId)) return null;
  return weaponSnapshotCanvases.get(weaponId) ?? null;
}

/**
 * Draws the shared fluffy white thought-cloud silhouette onto a square Canvas2D
 * and composites the enlarged (+35%) offscreen 3D weapon snapshot cleanly in the center
 * (zero text, zero numbers). Used by shop customers and single-icon previews.
 */
export function drawWeaponCloudCanvas(
  canvas: HTMLCanvasElement,
  weaponId: TycoonWeaponId,
  options?: { royalBorder?: boolean },
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const royal = Boolean(options?.royalBorder);
  const borderColor = royal ? '#EAB308' : '#CBD5E1';

  ctx.save();
  ctx.shadowColor = royal ? 'rgba(180, 120, 10, 0.28)' : 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = Math.round(w * 0.05);
  ctx.shadowOffsetY = Math.round(h * 0.02);

  const traceCloud = (inset: number) => {
    const s = w / 256;
    const r = (px: number) => Math.max(4, (px - inset) * s);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, r(74), 0, Math.PI * 2);
    ctx.arc(w * 0.26, h * 0.46, r(52), 0, Math.PI * 2);
    ctx.arc(w * 0.74, h * 0.46, r(52), 0, Math.PI * 2);
    ctx.arc(w * 0.36, h * 0.28, r(50), 0, Math.PI * 2);
    ctx.arc(w * 0.64, h * 0.28, r(50), 0, Math.PI * 2);
    ctx.arc(w * 0.36, h * 0.58, r(44), 0, Math.PI * 2);
    ctx.arc(w * 0.64, h * 0.58, r(44), 0, Math.PI * 2);
  };

  // Subtle cloud rim
  ctx.fillStyle = borderColor;
  traceCloud(0);
  ctx.fill();

  // Pure crisp white cloud body
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FFFFFF';
  traceCloud(royal ? 5 : 4);
  ctx.fill();

  // Thought-bubble trailing dots below cloud
  const s = w / 256;
  const dots: Array<[number, number, number]> = [
    [w * 0.5, h * 0.82, 13 * s],
    [w * 0.5, h * 0.92, 8 * s],
  ];
  for (const [dx, dy, dr] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr + 2.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = borderColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
  ctx.restore();

  // Composite the enlarged (+35%) offscreen 3D weapon snapshot directly into the cloud center
  const snap = weaponSnapshotCanvases.get(weaponId);
  if (snap) {
    const drawSize = w * 0.86;
    const dx = (w - drawSize) * 0.5;
    const dy = h * 0.43 - drawSize * 0.5;
    ctx.drawImage(snap, dx, dy, drawSize, drawSize);
  }
}

/**
 * Draws the Smart Expandable White Thought-Cloud for Army Drive-Thru convoys:
 * - Expands horizontally for 1, 2, or 3 requested weapon types side-by-side.
 * - Renders a sleek, thin Circular Progress Ring around each real 3D weapon snapshot.
 * - Automatically replaces any completed weapon (`deliveredQty >= requestedQty`) with a clean green checkmark (✓).
 * - Strictly ZERO numbers and ZERO text!
 */
export function drawSmartConvoyOrderCloudCanvas(
  canvas: HTMLCanvasElement,
  items: readonly SmartCloudOrderItem[],
  options?: { royalBorder?: boolean },
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const count = Math.max(1, Math.min(3, items.length));
  const targetW = count === 1 ? 256 : count === 2 ? 420 : 560;
  const targetH = 256;
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const royal = Boolean(options?.royalBorder);
  const borderColor = royal ? '#EAB308' : '#CBD5E1';

  ctx.save();
  ctx.shadowColor = royal ? 'rgba(180, 120, 10, 0.28)' : 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 5;

  const traceExpandedCloud = (inset: number) => {
    const r = (px: number) => Math.max(6, px - inset);
    ctx.beginPath();
    if (count === 1) {
      ctx.arc(w * 0.5, h * 0.42, r(76), 0, Math.PI * 2);
      ctx.arc(w * 0.25, h * 0.46, r(54), 0, Math.PI * 2);
      ctx.arc(w * 0.75, h * 0.46, r(54), 0, Math.PI * 2);
      ctx.arc(w * 0.35, h * 0.27, r(50), 0, Math.PI * 2);
      ctx.arc(w * 0.65, h * 0.27, r(50), 0, Math.PI * 2);
      ctx.arc(w * 0.35, h * 0.58, r(45), 0, Math.PI * 2);
      ctx.arc(w * 0.65, h * 0.58, r(45), 0, Math.PI * 2);
    } else {
      // Fluffy horizontally expanded cloud pill with scalloped cloud puffs along top & bottom
      const leftX = 76;
      const rightX = w - 76;
      const cy = h * 0.43;
      ctx.roundRect(leftX - r(54), cy - r(66), rightX - leftX + r(108), r(132), r(64));
      const puffs = count === 2 ? 4 : 5;
      for (let i = 0; i < puffs; i++) {
        const t = i / (puffs - 1);
        const px = leftX + (rightX - leftX) * t;
        ctx.arc(px, cy - 34, r(44), 0, Math.PI * 2);
        ctx.arc(px, cy + 34, r(40), 0, Math.PI * 2);
      }
      ctx.arc(leftX - 18, cy, r(52), 0, Math.PI * 2);
      ctx.arc(rightX + 18, cy, r(52), 0, Math.PI * 2);
    }
  };

  ctx.fillStyle = borderColor;
  traceExpandedCloud(0);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FFFFFF';
  traceExpandedCloud(royal ? 5 : 4);
  ctx.fill();

  // Thought-bubble trailing dots below cloud center
  const dots: Array<[number, number, number]> = [
    [w * 0.5, h * 0.83, 12],
    [w * 0.5, h * 0.93, 7.5],
  ];
  for (const [dx, dy, dr] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = borderColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
  ctx.restore();

  // Render each requested weapon slot with its thin Circular Progress Ring or Completed Checkmark (✓)
  const slotSpan = count === 1 ? 0 : count === 2 ? 156 : 152;
  const startX = w * 0.5 - ((count - 1) * slotSpan) * 0.5;
  const centerY = h * 0.43;
  const ringRadius = count === 1 ? 66 : 58;
  const iconDrawSize = count === 1 ? 186 : 156;

  for (let i = 0; i < count; i++) {
    const item = items[i];
    const cx = startX + i * slotSpan;
    const req = Math.max(1, item.requestedQty);
    const deliv = Math.max(0, Math.min(req, item.deliveredQty));
    const ratio = deliv / req;
    const completed = deliv >= req;

    ctx.save();
    if (completed) {
      // Soft emerald completion disc + crisp green ring + clean green checkmark (✓)
      ctx.beginPath();
      ctx.arc(cx, centerY, ringRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#ECFDF5';
      ctx.fill();
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = '#10B981';
      ctx.stroke();

      // Clean vector checkmark (✓)
      ctx.beginPath();
      ctx.moveTo(cx - ringRadius * 0.36, centerY + 2);
      ctx.lineTo(cx - ringRadius * 0.08, centerY + ringRadius * 0.3);
      ctx.lineTo(cx + ringRadius * 0.4, centerY - ringRadius * 0.28);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#10B981';
      ctx.stroke();
    } else {
      // 1. Subtle inner circular backdrop + thin progress track ring
      ctx.beginPath();
      ctx.arc(cx, centerY, ringRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();

      // 2. Enlarged (+35%) real 3D weapon snapshot centered inside the ring
      const snap = weaponSnapshotCanvases.get(item.weaponId);
      if (snap) {
        ctx.drawImage(
          snap,
          cx - iconDrawSize * 0.5,
          centerY - iconDrawSize * 0.5,
          iconDrawSize,
          iconDrawSize,
        );
      }

      // 3. Sleek clockwise Circular Progress Ring filling smoothly with each delivered weapon
      if (ratio > 0.001) {
        const startAngle = -Math.PI * 0.5;
        const endAngle = startAngle + Math.PI * 2 * ratio;
        ctx.beginPath();
        ctx.arc(cx, centerY, ringRadius, startAngle, endAngle);
        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = royal ? '#F59E0B' : '#22C55E';
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

/**
 * Returns a shared GPU CanvasTexture for the requested weapon's white cloud bubble.
 * Shared across ALL customers requesting that weapon — zero per-entity texture bloat!
 */
export function getSharedWeaponCloudTexture(
  weaponId: TycoonWeaponId,
  royalBorder = false,
): THREE.CanvasTexture {
  const key = `${weaponId}:${royalBorder ? 'royal' : 'std'}`;
  const existing = cloudTextureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = CLOUD_SIZE;
  canvas.height = CLOUD_SIZE;
  drawWeaponCloudCanvas(canvas, weaponId, { royalBorder });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  cloudCanvasCache.set(key, canvas);
  cloudTextureCache.set(key, tex);
  return tex;
}

function refreshCachedCloudsForWeapon(weaponId: TycoonWeaponId): void {
  for (const royal of [false, true]) {
    const key = `${weaponId}:${royal ? 'royal' : 'std'}`;
    const canvas = cloudCanvasCache.get(key);
    const tex = cloudTextureCache.get(key);
    if (canvas && tex) {
      drawWeaponCloudCanvas(canvas, weaponId, { royalBorder: royal });
      tex.needsUpdate = true;
    }
  }
}

function renderWeaponTemplateToCanvas(
  renderer: THREE.WebGLRenderer,
  envMap: THREE.Texture | null,
  weaponId: TycoonWeaponId,
  template: THREE.Group,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const rt = new THREE.WebGLRenderTarget(SNAPSHOT_SIZE, SNAPSHOT_SIZE, {
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });

  const miniScene = new THREE.Scene();
  if (envMap) {
    miniScene.environment = envMap;
    miniScene.environmentIntensity = 0.9;
  }

  // High-contrast 3-point studio lighting so carved wood, steel blade, golden spearhead, and glowing orb pop clearly
  const hemi = new THREE.HemisphereLight(0xfffdf5, 0xcab89e, 1.55);
  miniScene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff6e5, 2.1);
  keyLight.position.set(3.2, 3.8, 4.4);
  miniScene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.05);
  fillLight.position.set(-3.2, 2.0, 2.8);
  miniScene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.9);
  rimLight.position.set(0.0, 2.4, -3.5);
  miniScene.add(rimLight);

  const clone = template.clone(true);
  clone.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
    }
  });

  const cfg = WEAPON_SNAPSHOT_ANGLES[weaponId];
  const pivot = new THREE.Group();
  pivot.add(clone);
  pivot.rotation.set(cfg.rotX, cfg.rotY, cfg.rotZ);
  miniScene.add(pivot);
  pivot.updateMatrixWorld(true);

  // Measure rotated bounding box and re-center strictly on (0,0,0) with tight camera zoom
  const box = new THREE.Box3().setFromObject(pivot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  pivot.position.sub(center);
  pivot.updateMatrixWorld(true);

  const maxExtent = Math.max(size.x, size.y, 0.22);
  const halfSpan = (maxExtent * 0.5) / cfg.fillRatio;
  const orthoCam = new THREE.OrthographicCamera(
    -halfSpan,
    halfSpan,
    halfSpan,
    -halfSpan,
    0.1,
    20,
  );
  orthoCam.position.set(0, 0, Math.max(3.2, size.z + 2.5));
  orthoCam.lookAt(0, 0, 0);

  const prevTarget = renderer.getRenderTarget();
  const prevClearColor = new THREE.Color();
  renderer.getClearColor(prevClearColor);
  const prevClearAlpha = renderer.getClearAlpha();
  const prevAutoClear = renderer.autoClear;
  const prevShadowEnabled = renderer.shadowMap.enabled;

  const pixels = new Uint8Array(SNAPSHOT_SIZE * SNAPSHOT_SIZE * 4);
  try {
    renderer.shadowMap.enabled = false;
    renderer.autoClear = true;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    renderer.render(miniScene, orthoCam);
    renderer.readRenderTargetPixels(rt, 0, 0, SNAPSHOT_SIZE, SNAPSHOT_SIZE, pixels);
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    renderer.autoClear = prevAutoClear;
    renderer.shadowMap.enabled = prevShadowEnabled;
    rt.dispose();
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = SNAPSHOT_SIZE;
  outCanvas.height = SNAPSHOT_SIZE;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(SNAPSHOT_SIZE, SNAPSHOT_SIZE);
  const dst = imgData.data;
  const rowBytes = SNAPSHOT_SIZE * 4;
  for (let y = 0; y < SNAPSHOT_SIZE; y++) {
    const srcRow = (SNAPSHOT_SIZE - 1 - y) * rowBytes;
    const dstRow = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      dst[dstRow + x] = pixels[srcRow + x];
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return outCanvas;
}

export function initWeaponSnapshots(
  renderer: THREE.WebGLRenderer,
  envMap: THREE.Texture | null,
): void {
  initializedRenderer = renderer;
  initializedEnvMap = envMap;
  if (capturingStarted) return;
  capturingStarted = true;

  for (const wid of TYCOON_WEAPON_ORDER) {
    void getWorld1WeaponTemplate(wid).then((tpl) => {
      if (!tpl || !initializedRenderer) return;
      const snap = renderWeaponTemplateToCanvas(
        initializedRenderer,
        initializedEnvMap,
        wid,
        tpl,
      );
      if (snap) {
        weaponSnapshotCanvases.set(wid, snap);
        snapshotRevision++;
        refreshCachedCloudsForWeapon(wid);
        for (const cb of snapshotListeners) {
          cb(wid);
        }
      }
    });
  }
}

export function disposeSharedWeaponCloudTextures(): void {
  for (const tex of cloudTextureCache.values()) {
    tex.dispose();
  }
  cloudTextureCache.clear();
  cloudCanvasCache.clear();
}
