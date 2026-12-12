import * as THREE from 'three';
import { createWeaponMeshById, ShopMaterials } from './models';
import {
  FactoryLevel,
  TYCOON_BUILD_PADS,
  TycoonPadDef,
  TycoonPadId,
  TYCOON_PAD_ORDER,
} from './tycoon';
import { TYCOON_WEAPON_ORDER, TycoonWeaponId, WEAPON_CATALOG } from './weaponCatalog';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import { createUnifiedCounterRig, UnifiedCounterRig } from './unifiedCounterModels';
import { attachWorld1CoinToGroup } from './world1AssetRegistry';
import {
  animateThemedFactoryExtra,
  createHall2RoyalWingRig,
  createMechanicalDualLineAssembly,
  createThemedWeaponFactoryRig,
  ExtendedWeaponFactoryRig,
  getDualConveyorPathPoint,
  Hall2RoyalWingRig,
  MechanicalDualLineRig,
  syncWeaponDisplayRackVisual,
  ThemedFactoryExtraAnim,
  WeaponDisplayRackRig,
} from './tycoonHall2AndFactories';
import { computePopInBounce, FactoryVfxManager } from './factoryVfxSystem';

export { syncWeaponDisplayRackVisual };
export type { UnifiedCounterRig };
export type {
  ExtendedWeaponFactoryRig,
  Hall2RoyalWingRig,
  MechanicalDualLineRig,
  WeaponDisplayRackRig,
};

export type BuildPadVisualState = 'available' | 'no_gold' | 'paying' | 'completed' | 'locked';

export interface GroundBuildPadRig {
  id: TycoonPadId;
  def: TycoonPadDef;
  group: THREE.Group;
  borderMesh: THREE.Mesh;
  plateMesh: THREE.Mesh;
  cornerPosts: THREE.Mesh[];
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  lastRenderedStateKey: string;
  revealAnim01: number;
  wasVisible: boolean;
}

export interface MechanicalArmRig {
  root: THREE.Group;
  turretPivot: THREE.Group;
  shoulderPivot: THREE.Group;
  elbowPivot: THREE.Group;
  wristPivot: THREE.Group;
  clawLeft: THREE.Mesh;
  clawRight: THREE.Mesh;
  heldSword: THREE.Group;
  currentTurretY: number;
  currentShoulderX: number;
  currentElbowX: number;
  currentWristX: number;
  currentClawOpen: number;
}

export interface WoodenSwordFactoryRig {
  root: THREE.Group;
  machineGroup: THREE.Group;
  levelGroups: Record<FactoryLevel, THREE.Group>;
  rotatingGears: THREE.Mesh[];
  pressRamMesh: THREE.Mesh;
  furnaceGlowMesh: THREE.Mesh;
  conveyorRollers: THREE.Mesh[];
  conveyorSlats: THREE.Mesh[];
  conveyorBeltStrip: THREE.Mesh;
  conveyorBeltTexture: THREE.CanvasTexture;
  conveyorSword: THREE.Group;
  mechanicalArm: MechanicalArmRig;
  collectionTrayGroup: THREE.Group;
  collectionSlotCradles: THREE.Group[];
  collectionSwords: THREE.Group[];
  collectionSwordAnimScales: number[];
  collectionStateStrip: THREE.Mesh;
  pickupZoneRing: THREE.Mesh;
  statusBillboard: THREE.Sprite;
  statusCanvas: HTMLCanvasElement;
  statusTexture: THREE.CanvasTexture;
  maxBadgeSprite: THREE.Sprite;
  lastStatusKey: string;
  lastReadyCount: number;
  collectionWorldPos: { x: number; z: number };
  singleConveyorGroup?: THREE.Group;
  mechanicalUpgrade?: MechanicalDualLineRig;
  themeExtra?: ThemedFactoryExtraAnim;
}

export interface CashPileRig {
  group: THREE.Group;
  bundles: THREE.Group[];
  padMesh: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
  lastGoldValue: number;
  worldPos: { x: number; z: number };
}

export interface TycoonWorldRigs {
  buildPads: Record<TycoonPadId, GroundBuildPadRig>;
  woodenSwordFactory: WoodenSwordFactoryRig;
  factories: Record<TycoonWeaponId, WoodenSwordFactoryRig | ExtendedWeaponFactoryRig>;
  displayRacks: Partial<Record<TycoonWeaponId, WeaponDisplayRackRig>>;
  unifiedCounters: Record<1 | 2, UnifiedCounterRig>;
  hall2Wing: Hall2RoyalWingRig;
  cashPile: CashPileRig;
  cashPile2: CashPileRig;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawPadIcon(
  ctx: CanvasRenderingContext2D,
  padId: TycoonPadId,
  cx: number,
  cy: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#fef08a';
  ctx.fillStyle = '#fde047';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (padId === 'hall_2_expansion') {
    // Golden Royal Crown expansion icon
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 16);
    ctx.lineTo(-26, -12);
    ctx.lineTo(-10, 0);
    ctx.lineTo(0, -20);
    ctx.lineTo(10, 0);
    ctx.lineTo(26, -12);
    ctx.lineTo(24, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (padId === 'army_drive_thru') {
    // Crimson-gold Army Supply Shield & Cart emblem
    ctx.fillStyle = '#c84b59';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(22, -14);
    ctx.lineTo(18, 12);
    ctx.lineTo(0, 24);
    ctx.lineTo(-18, 12);
    ctx.lineTo(-22, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (padId.startsWith('factory_')) {
    // Gear + forge icon
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (padId.startsWith('rack_') || padId.startsWith('extra_rack_')) {
    // Crossed weapons display icon
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.62);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-4, -28, 8, 36);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-13, 6, 26, 6);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-4, 12, 8, 14);
      ctx.restore();
    }
  } else if (padId === 'checkout_counter' || padId === 'checkout_counter_2') {
    // Embossed Medieval Gold Coin icon (no dollar sign)
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#92400e';
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // HR Room staff badge icon
    ctx.beginPath();
    ctx.arc(0, -9, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 20, 19, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Ground Build Pad Texture:
 * Flat on the floor, clear icon + short item name + price badge + live payment progress bar when standing on it.
 * Supports states: Available, Not Enough Money, Paying, Completed, Locked.
 */
export function updateGroundBuildPadTexture(
  pad: GroundBuildPadRig,
  canAfford: boolean,
  language: 'ar' | 'en',
  paymentProgress = 0,
  explicitState?: BuildPadVisualState,
): void {
  const clampedProg = Math.max(0, Math.min(1, paymentProgress));
  const progStep = Math.round(clampedProg * 25);
  const visualState: BuildPadVisualState =
    explicitState ?? (clampedProg > 0.01 ? 'paying' : canAfford ? 'available' : 'no_gold');
  const stateKey = `${visualState}_${language}_${pad.def.cost}_${progStep}`;
  if (pad.lastRenderedStateKey === stateKey) return;
  pad.lastRenderedStateKey = stateKey;

  const canvas = pad.canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const isPaying = visualState === 'paying';
  const isAvailable = visualState === 'available' || isPaying;
  const isLocked = visualState === 'locked';

  const borderMat = pad.borderMesh.material as THREE.MeshStandardMaterial;
  const isExpansionPad = pad.id === 'hall_2_expansion' || pad.id === 'army_drive_thru';
  if (borderMat && borderMat.color) {
    if (isExpansionPad && isAvailable) {
      borderMat.color.setHex(0xe0b354);
      borderMat.emissive.setHex(0xa87c24);
      borderMat.emissiveIntensity = isPaying ? 0.55 : 0.34;
    } else if (isPaying) {
      borderMat.color.setHex(0xe0b354);
      borderMat.emissive.setHex(0x9a701e);
      borderMat.emissiveIntensity = 0.42;
    } else if (isAvailable) {
      borderMat.color.setHex(0xe0b354);
      borderMat.emissive.setHex(0x6b4e14);
      borderMat.emissiveIntensity = 0.2;
    } else {
      borderMat.color.setHex(0x707e94);
      borderMat.emissive.setHex(0x283244);
      borderMat.emissiveIntensity = 0.08;
    }
  }

  // Outer flat floor-integrated calm slate-navy & matte-gold frame
  drawRoundedRect(ctx, 10, 10, w - 20, h - 20, 34);
  ctx.fillStyle =
    isExpansionPad && isAvailable
      ? 'rgba(42, 33, 22, 0.96)'
      : isPaying
        ? 'rgba(26, 36, 52, 0.97)'
        : isAvailable
          ? 'rgba(30, 37, 56, 0.95)'
          : isLocked
            ? 'rgba(30, 37, 56, 0.88)'
            : 'rgba(42, 50, 68, 0.92)';
  ctx.fill();

  ctx.lineWidth = 14;
  ctx.strokeStyle =
    isExpansionPad && isAvailable
      ? '#e0b354'
      : isPaying
        ? '#f1c96e'
        : isAvailable
          ? '#e0b354'
          : '#7b8aa1';
  ctx.stroke();

  // Inner subtle matte-gold border
  drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 22);
  ctx.lineWidth = 4;
  ctx.strokeStyle =
    isExpansionPad || isPaying ? 'rgba(224, 179, 84, 0.85)' : 'rgba(224, 179, 84, 0.42)';
  ctx.stroke();

  // Top Header Row: Icon + Short Item Label
  const shortTitles: Record<TycoonPadId, { ar: string; en: string }> = {
    factory_wooden_sword: { ar: 'مصنع السيوف', en: 'WOOD SWORD' },
    rack_wooden_sword: { ar: 'رف السيوف 1', en: 'SWORD RACK 1' },
    checkout_counter: { ar: 'طاولة الكاشير', en: 'CHECKOUT' },
    hr_room: { ar: 'غرفة الموظفين', en: 'HR OFFICE' },
    factory_iron_sword: { ar: 'مسبك الحديد', en: 'IRON FORGE' },
    rack_iron_sword: { ar: 'رف الحديد 1', en: 'IRON RACK 1' },
    factory_knight_shield: { ar: 'مكبس الدروع', en: 'SHIELD PRESS' },
    rack_knight_shield: { ar: 'رف الدروع 1', en: 'SHIELD RACK 1' },
    rack_wooden_sword_2: { ar: 'رف السيوف 2', en: 'SWORD RACK 2' },
    rack_iron_sword_2: { ar: 'رف الحديد 2', en: 'IRON RACK 2' },
    rack_knight_shield_2: { ar: 'رف الدروع 2', en: 'SHIELD RACK 2' },
    hall_2_expansion: { ar: 'توسعة المتجر', en: 'EXPAND SHOP' },
    factory_battle_axe: { ar: 'مصنع الرماح', en: 'SPEAR FORGE' },
    rack_battle_axe: { ar: 'رف الرماح 1', en: 'SPEAR RACK 1' },
    checkout_counter_2: { ar: 'الكاشير الثاني', en: '2ND CASHIER' },
    factory_royal_bow: { ar: 'ورشة الأقواس', en: 'BOW WORKSHOP' },
    rack_royal_bow: { ar: 'رف الأقواس 1', en: 'BOW RACK 1' },
    factory_arcane_staff: { ar: 'مفاعل العصي', en: 'ARCANE REACTOR' },
    rack_arcane_staff: { ar: 'رف العصي 1', en: 'STAFF RACK 1' },
    rack_battle_axe_2: { ar: 'رف الرماح 2', en: 'SPEAR RACK 2' },
    rack_royal_bow_2: { ar: 'رف الأقواس 2', en: 'BOW RACK 2' },
    rack_arcane_staff_2: { ar: 'رف العصي 2', en: 'STAFF RACK 2' },
    extra_rack_hall_1: { ar: 'رف عرض إضافي', en: 'EXTRA SHELF 1' },
    extra_rack_hall_2: { ar: 'رف ملكي إضافي', en: 'ROYAL SHELF 2' },
    army_drive_thru: { ar: 'إمداد الجيش', en: 'ARMY DRIVE-THRU' },
  };
  const titleEntry = shortTitles[pad.id] ?? { ar: pad.def.titleAr, en: pad.def.titleEn };
  const label = language === 'ar' ? titleEntry.ar : titleEntry.en;

  drawPadIcon(ctx, pad.id, 105, 86);

  ctx.fillStyle = '#f5efe2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 30px "Cairo", "Arial Black", sans-serif';
  ctx.fillText(label, w / 2 + 26, 86);

  // Center price pill: calm olive-emerald or muted slate + matte gold border
  const boxW = 372;
  const boxH = 118;
  const boxX = (w - boxW) / 2;
  const boxY = 136;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.fillStyle = isPaying
    ? '#238c57'
    : isAvailable
      ? '#2eb872'
      : '#435068';
  ctx.fill();

  // Live matte-gold fill inside price box while paying
  if (clampedProg > 0.01) {
    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
    ctx.clip();
    ctx.fillStyle = '#e0b354';
    ctx.fillRect(boxX, boxY, boxW * clampedProg, boxH);
    ctx.restore();
  }

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#e0b354';
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.stroke();

  // Price text + embossed matte-gold coin emblem
  const priceStr = pad.def.cost.toLocaleString('en-US');
  ctx.fillStyle = '#f5efe2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px "Arial Black", "Cairo", sans-serif';
  ctx.fillText(priceStr, w / 2 - 22, boxY + boxH / 2 + 3);

  const coinR = 22;
  const coinX = w / 2 + Math.min(115, ctx.measureText(priceStr).width * 0.5 + 16);
  const coinY = boxY + boxH / 2 + 1;
  ctx.beginPath();
  ctx.arc(coinX, coinY, coinR, 0, Math.PI * 2);
  ctx.fillStyle = '#e0b354';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#f5efe2';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(coinX, coinY, coinR * 0.58, 0, Math.PI * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#8b621a';
  ctx.stroke();

  // Bottom Status / Payment Progress Bar
  const barW = 392;
  const barH = 38;
  const barX = (w - barW) / 2;
  const barY = 282;

  drawRoundedRect(ctx, barX, barY, barW, barH, 16);
  ctx.fillStyle = 'rgba(18, 24, 38, 0.9)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(224, 179, 84, 0.45)';
  ctx.stroke();

  if (clampedProg > 0.01) {
    drawRoundedRect(
      ctx,
      barX + 4,
      barY + 4,
      Math.max(18, (barW - 8) * clampedProg),
      barH - 8,
      12,
    );
    ctx.fillStyle = '#e0b354';
    ctx.fill();
    ctx.fillStyle = '#1e2538';
    ctx.font = '900 21px "Cairo", "Arial Black", sans-serif';
    ctx.fillText(
      language === 'ar'
        ? `جارٍ البناء ${Math.round(clampedProg * 100)}%`
        : `BUILDING ${Math.round(clampedProg * 100)}%`,
      w / 2,
      barY + barH / 2 + 1,
    );
  } else {
    ctx.fillStyle = isAvailable ? '#a7e3c2' : '#b8c4d6';
    ctx.font = '800 21px "Cairo", "Arial Black", sans-serif';
    const statusText = isLocked
      ? language === 'ar'
        ? 'مغلق'
        : 'LOCKED'
      : isAvailable
        ? language === 'ar'
          ? 'قف هنا للشراء والبناء'
          : 'STEP TO BUILD'
        : language === 'ar'
          ? 'الذهب غير كافٍ'
          : 'NOT ENOUGH GOLD';
    ctx.fillText(statusText, w / 2, barY + barH / 2 + 1);
  }

  pad.texture.needsUpdate = true;
}

function createGroundBuildPad(def: TycoonPadDef): GroundBuildPadRig {
  const group = new THREE.Group();
  // Flush with the floor — never sunken or uncomfortably elevated
  group.position.set(def.x, 0.032, def.z);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.44,
    metalness: 0.45,
    emissive: 0x6b4e14,
    emissiveIntensity: 0.18,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const borderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(def.width + 0.08, 0.022, def.depth + 0.08),
    borderMat,
  );
  borderMesh.position.y = 0.0;
  borderMesh.receiveShadow = true;
  group.add(borderMesh);

  // 4 Low-profile matte-gold corner studs
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.36,
    metalness: 0.62,
  });
  const cornerPosts: THREE.Mesh[] = [];
  const hw = def.width * 0.5;
  const hd = def.depth * 0.5;
  [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ].forEach(([cx, cz]) => {
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.036, 8), studMat);
    stud.position.set(cx, 0.014, cz);
    group.add(stud);
    cornerPosts.push(stud);
  });

  const plateMat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(def.width, def.depth),
    plateMat,
  );
  plateMesh.rotation.x = -Math.PI / 2;
  plateMesh.position.y = 0.015;
  group.add(plateMesh);

  const rig: GroundBuildPadRig = {
    id: def.id,
    def,
    group,
    borderMesh,
    plateMesh,
    cornerPosts,
    canvas,
    texture,
    lastRenderedStateKey: '',
    revealAnim01: 0,
    wasVisible: false,
  };

  updateGroundBuildPadTexture(rig, true, 'ar', 0);
  return rig;
}

/**
 * Smooth Pizza-Ready pop-in scale-bounce + subtle breathing pulse for revealed build pads.
 */
export function animateGroundBuildPadReveal(
  pad: GroundBuildPadRig,
  shouldBeVisible: boolean,
  dt: number,
  elapsed: number,
): void {
  if (!shouldBeVisible) {
    pad.group.visible = false;
    pad.wasVisible = false;
    pad.revealAnim01 = 0;
    return;
  }
  if (!pad.wasVisible) {
    pad.wasVisible = true;
    pad.revealAnim01 = 0.01;
    pad.group.visible = true;
  }
  if (pad.revealAnim01 < 1) {
    pad.revealAnim01 = Math.min(1, pad.revealAnim01 + dt * 3.1);
  }
  const t = pad.revealAnim01;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const bounce = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  const pulse =
    pad.id === 'hall_2_expansion'
      ? 1 + Math.sin(elapsed * 4.2) * 0.035
      : 1 + Math.sin(elapsed * 2.6) * 0.014;
  const s = Math.max(0.05, bounce * pulse);
  pad.group.scale.set(s, 1, s);
}

function createScrollingConveyorBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Dark rubberized iron base
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);

    // Side metallic chain tracks
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 26, 256);
    ctx.fillRect(230, 0, 26, 256);

    // Repeating horizontal conveyor slats + directional chevrons
    const slatCount = 4;
    const step = 256 / slatCount;
    for (let i = 0; i < slatCount; i++) {
      const y = i * step;
      ctx.fillStyle = '#334155';
      ctx.fillRect(26, y + 6, 204, 24);

      ctx.fillStyle = '#64748b';
      ctx.fillRect(26, y + 6, 204, 5);

      // Subtle brass/amber directional chevron pointing forward (+Z)
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(86, y + 36);
      ctx.lineTo(128, y + 52);
      ctx.lineTo(170, y + 36);
      ctx.stroke();

      // Side rivets
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(13, y + 18, 5, 0, Math.PI * 2);
      ctx.arc(243, y + 18, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2.5);
  return texture;
}

function createMaxBadgeSprite(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawRoundedRect(ctx, 12, 16, 232, 96, 26);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 62px "Arial Black", sans-serif';
    ctx.fillText('MAX', 128, 66);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.62, 1);
  sprite.renderOrder = 25;
  return sprite;
}

export function updateFactoryStatusBillboard(
  rig: WoodenSwordFactoryRig,
  _level: FactoryLevel,
  _readyCount: number,
  _bufferCapacity: number,
  _progress01: number,
  _isMaxPaused: boolean,
  _language: 'ar' | 'en',
  _mechanicalDual = false,
): void {
  rig.statusBillboard.visible = false;
  rig.maxBadgeSprite.visible = false;
}

function createSpokedGearGroup(
  radius: number,
  thickness: number,
  mat: THREE.Material,
  hubMat: THREE.Material,
): THREE.Mesh {
  const gear = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 12), mat);
  gear.castShadow = true;

  // Add 6 outer gear teeth + center hub cap for unmistakable rotation motion
  const toothGeo = new THREE.BoxGeometry(radius * 0.34, thickness * 1.05, radius * 2.32);
  for (let i = 0; i < 6; i++) {
    const tooth = new THREE.Mesh(toothGeo, mat);
    tooth.rotation.y = (i * Math.PI) / 6;
    gear.add(tooth);
  }
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, thickness * 1.35, 10),
    hubMat,
  );
  gear.add(hub);
  return gear;
}

/**
 * Computes the local (x, y, z) coordinates of each of the 16 dedicated weapon slots
 * inside `collectionTrayGroup` (positioned at factoryX, 0, collectionZ).
 */
export function getCollectionSlotLocalPosition(slotIndex: number): {
  x: number;
  y: number;
  z: number;
} {
  const clamped = Math.max(0, Math.min(15, slotIndex));
  const col = clamped % 4; // 4 spacious slots per row
  const row = Math.floor(clamped / 4) % 2; // 0 = front lower row (0..3), 1 = rear upper row (4..7)
  const layer = Math.floor(clamped / 8);
  const x = (col - 1.5) * 0.48;
  const y = (row === 0 ? 0.36 : 0.56) + layer * 0.16;
  const z = row === 0 ? 0.24 : -0.26;
  return { x, y, z };
}

function createMechanicalArmRig(
  mats: ShopMaterials,
  armWorldX: number,
  armWorldZ: number,
): MechanicalArmRig {
  const root = new THREE.Group();
  root.position.set(armWorldX, 0, armWorldZ);

  // Compact forged-iron pedestal base beside the conveyor & collection platform
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.14, 12),
    mats.darkStone,
  );
  basePlate.position.y = 0.07;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  const baseCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.18, 12),
    mats.iron,
  );
  baseCollar.position.y = 0.22;
  baseCollar.castShadow = true;
  root.add(baseCollar);

  // Rotating turret pivot (Y axis)
  const turretPivot = new THREE.Group();
  turretPivot.position.y = 0.32;
  root.add(turretPivot);

  const turretHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.22, 10),
    mats.brass,
  );
  turretHousing.position.y = 0.11;
  turretHousing.castShadow = true;
  turretPivot.add(turretHousing);

  // Shoulder pivot (X axis)
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(0, 0.22, 0);
  turretPivot.add(shoulderPivot);

  const shoulderJoint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10),
    mats.iron,
  );
  shoulderJoint.rotation.z = Math.PI / 2;
  shoulderPivot.add(shoulderJoint);

  // Upper arm beam extending upward/forward
  const upperArmLen = 0.62;
  const upperArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, upperArmLen, 0.13),
    mats.brass,
  );
  upperArm.position.set(0, upperArmLen * 0.5, 0);
  upperArm.castShadow = true;
  shoulderPivot.add(upperArm);

  const upperStrut = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, upperArmLen * 0.7, 0.06),
    mats.iron,
  );
  upperStrut.position.set(0, upperArmLen * 0.5, -0.05);
  shoulderPivot.add(upperStrut);

  // Elbow pivot (X axis) at top of upper arm
  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, upperArmLen, 0);
  shoulderPivot.add(elbowPivot);

  const elbowJoint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10),
    mats.iron,
  );
  elbowJoint.rotation.z = Math.PI / 2;
  elbowPivot.add(elbowJoint);

  // Forearm extending along +Z toward gripper wrist
  const forearmLen = 0.64;
  const forearm = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.1, forearmLen),
    mats.steel,
  );
  forearm.position.set(0, 0, forearmLen * 0.5);
  forearm.castShadow = true;
  elbowPivot.add(forearm);

  // Wrist & Gripper Claws at end of forearm
  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, 0, forearmLen);
  elbowPivot.add(wristPivot);

  const wristMount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10),
    mats.brass,
  );
  wristPivot.add(wristMount);

  const clawGeo = new THREE.BoxGeometry(0.04, 0.16, 0.14);
  const clawLeft = new THREE.Mesh(clawGeo, mats.iron);
  clawLeft.position.set(-0.08, -0.09, 0.04);
  wristPivot.add(clawLeft);

  const clawRight = new THREE.Mesh(clawGeo, mats.iron);
  clawRight.position.set(0.08, -0.09, 0.04);
  wristPivot.add(clawRight);

  // Sword held at its center balance point inside the gripper jaws
  const heldSword = createWeaponMeshById('woodenSword', mats, 1);
  heldSword.scale.setScalar(0.95);
  heldSword.position.set(0, -0.14, 0.04);
  heldSword.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  heldSword.visible = false;
  wristPivot.add(heldSword);

  return {
    root,
    turretPivot,
    shoulderPivot,
    elbowPivot,
    wristPivot,
    clawLeft,
    clawRight,
    heldSword,
    currentTurretY: -1.18,
    currentShoulderX: 0.28,
    currentElbowX: 0.35,
    currentWristX: -0.25,
    currentClawOpen: 0.09,
  };
}

function createWoodenSwordFactory(mats: ShopMaterials): WoodenSwordFactoryRig {
  const root = new THREE.Group();
  const cfg = WEAPON_CATALOG.woodenSword;
  const factoryX = cfg.factoryX;
  const machineZ = cfg.machineZ;
  const collectionZ = cfg.collectionZ;

  // Authentic Carpentry Workshop Material Palette (Warm Honey Oak + Cast Iron + Brushed Steel — ZERO yellow roofs!)
  const warmOakMat = new THREE.MeshStandardMaterial({
    color: 0xb67b44,
    roughness: 0.62,
    metalness: 0.04,
  });
  const darkOakMat = new THREE.MeshStandardMaterial({
    color: 0x7c4d25,
    roughness: 0.68,
    metalness: 0.04,
  });
  const freshPlankMat = new THREE.MeshStandardMaterial({
    color: 0xdcb47e,
    roughness: 0.72,
    metalness: 0.02,
  });
  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x2a3340,
    roughness: 0.44,
    metalness: 0.72,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd8,
    roughness: 0.26,
    metalness: 0.84,
  });
  const sawSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  });
  const rivingRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.42,
    metalness: 0.28,
  });
  const warmAmberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.28,
  });

  // =========================================================================
  // 1. PROFESSIONAL CARPENTRY SAWBENCH (منشار نجارة احترافي)
  // =========================================================================
  const machineGroup = new THREE.Group();
  machineGroup.position.set(factoryX, 0, machineZ);
  const baseScale = SHOP_LAYOUT.factories.woodenSword.footprintScale;
  machineGroup.scale.setScalar(baseScale);
  machineGroup.userData.baseScale = baseScale;
  root.add(machineGroup);

  // Heavy Timber & Slate Workshop Plinth
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.72), mats.carvedStone);
  basePlinth.position.y = 0.08;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  machineGroup.add(basePlinth);

  // 4 Sturdy Oak Trestle Legs + Cross Braces
  [-0.92, 0.92].forEach((lx) => {
    [-0.66, 0.66].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.84, 0.16), darkOakMat);
      leg.position.set(lx, 0.56, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      machineGroup.add(leg);
    });
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 1.32), darkOakMat);
    sideRail.position.set(lx, 0.36, 0);
    machineGroup.add(sideRail);
  });

  // Under-bench Sawdust Chute & Motor Housing
  const motorBox = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 1.08), castIronMat);
  motorBox.position.set(0, 0.56, -0.04);
  motorBox.castShadow = true;
  motorBox.receiveShadow = true;
  machineGroup.add(motorBox);

  const woodFrontCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.12), warmOakMat);
  woodFrontCabinet.position.set(0, 0.56, 0.52);
  machineGroup.add(woodFrontCabinet);

  // Thick Butcher-Block Oak Workbench Tabletop
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.14, 1.56), warmOakMat);
  benchTop.position.set(0, 1.02, 0);
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  machineGroup.add(benchTop);

  // Recessed Cast-Iron Saw Plate & Throat Insert in Center of Bench
  const sawPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.96), castIronMat);
  sawPlate.position.set(0.04, 1.1, 0.08);
  machineGroup.add(sawPlate);

  const sawSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.036, 0.72),
    new THREE.MeshBasicMaterial({ color: 0x0b0f17 }),
  );
  sawSlot.position.set(0.04, 1.105, 0.1);
  machineGroup.add(sawSlot);

  // Fast-Spinning Toothed Metallic Circular Saw Blade (animated via themeExtra.sawBlade!)
  const sawBlade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.024, 24),
    sawSteelMat,
  );
  sawBlade.rotation.z = Math.PI / 2;
  sawBlade.position.set(0.04, 1.12, 0.12);
  sawBlade.castShadow = true;
  const toothGeo = new THREE.BoxGeometry(0.028, 0.08, 0.06);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, sawSteelMat);
    tooth.position.set(0, Math.sin(a) * 0.37, Math.cos(a) * 0.37);
    tooth.rotation.x = -a + 0.35;
    sawBlade.add(tooth);
  }
  const arborNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10),
    castIronMat,
  );
  sawBlade.add(arborNut);
  machineGroup.add(sawBlade);

  // Red Safety Riving Knife behind the circular blade
  const rivingKnife = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.32, 0.14), rivingRedMat);
  rivingKnife.position.set(0.04, 1.24, -0.24);
  rivingKnife.rotation.x = -0.22;
  machineGroup.add(rivingKnife);

  // Brushed-Steel Parallel Rip Fence Bar across the workbench
  const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.06, 0.08), brushedSteelMat);
  fenceRail.position.set(0, 1.09, 0.78);
  machineGroup.add(fenceRail);

  const ripFence = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 1.44), brushedSteelMat);
  ripFence.position.set(0.46, 1.18, 0.02);
  ripFence.castShadow = true;
  machineGroup.add(ripFence);

  // Stacked Freshly Cut Timber Planks on the Left Deck of the Bench
  const plankGeo = new THREE.BoxGeometry(0.44, 0.075, 1.02);
  for (let i = 0; i < 4; i++) {
    const plank = new THREE.Mesh(plankGeo, i % 2 === 0 ? freshPlankMat : warmOakMat);
    plank.position.set(-0.68 + (i % 2) * 0.03, 1.13 + i * 0.082, -0.05);
    plank.rotation.y = (i - 1.5) * 0.05;
    plank.castShadow = true;
    machineGroup.add(plank);
  }

  // Timber Plank currently aligned into the saw blade
  const activePlank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.68), freshPlankMat);
  activePlank.position.set(-0.08, 1.14, 0.32);
  activePlank.castShadow = true;
  machineGroup.add(activePlank);

  // Rear Timber Backboard & Mounted Wooden Sword Craft Sign
  const backBoard = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.88, 0.14), darkOakMat);
  backBoard.position.set(0, 1.52, -0.7);
  backBoard.castShadow = true;
  machineGroup.add(backBoard);

  const backBoardTrim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.18), brushedSteelMat);
  backBoardTrim.position.set(0, 1.96, -0.7);
  machineGroup.add(backBoardTrim);

  const frontEmblemSword = createWeaponMeshById('woodenSword', mats, 1);
  frontEmblemSword.scale.setScalar(1.06);
  frontEmblemSword.position.set(0, 1.62, -0.58);
  frontEmblemSword.rotation.z = Math.PI / 2 - 0.12;
  machineGroup.add(frontEmblemSword);

  // Subtle dummy pressRamMesh & furnaceGlowMesh for interface compatibility (kept tucked inside bench)
  const pressRamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), castIronMat);
  pressRamMesh.position.set(0.68, 1.24, -0.35);
  machineGroup.add(pressRamMesh);

  const furnaceGlowMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, visible: false }),
  );
  furnaceGlowMesh.visible = false;
  machineGroup.add(furnaceGlowMesh);

  // Side Carpentry Handwheel Gears (spin smoothly while running)
  const rotatingGears: THREE.Mesh[] = [];
  const sideGearR = createSpokedGearGroup(0.28, 0.08, castIronMat, brushedSteelMat);
  sideGearR.rotation.z = Math.PI / 2;
  sideGearR.position.set(1.04, 0.72, 0.16);
  machineGroup.add(sideGearR);
  rotatingGears.push(sideGearR);

  // 5 Distinct Carpentry Visual Upgrade Groups (Lv.1 -> Lv.5 MAX — ZERO yellow roofs!)
  const levelGroups: Record<FactoryLevel, THREE.Group> = {
    1: new THREE.Group(),
    2: new THREE.Group(),
    3: new THREE.Group(),
    4: new THREE.Group(),
    5: new THREE.Group(),
  };

  // Level 1: Side lumber storage rack with upright boards
  const lv1Rack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.86), darkOakMat);
  lv1Rack.position.set(-1.14, 0.44, -0.1);
  lv1Rack.castShadow = true;
  levelGroups[1].add(lv1Rack);

  // Level 2: Curved steel dust-extraction exhaust pipe on right rear
  const lv2Pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.05, 10), brushedSteelMat);
  lv2Pipe.position.set(0.84, 1.56, -0.52);
  lv2Pipe.castShadow = true;
  levelGroups[2].add(lv2Pipe);
  const lv2Elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 10), castIronMat);
  lv2Elbow.rotation.z = Math.PI / 2;
  lv2Elbow.position.set(0.68, 2.02, -0.52);
  levelGroups[2].add(lv2Elbow);

  // Level 3: Precision Cast-Iron & Brushed-Steel Saw Guard Arm
  const lv3Post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.18, 0.12), castIronMat);
  lv3Post.position.set(-0.92, 1.62, -0.64);
  levelGroups[3].add(lv3Post);
  const lv3Arm = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 0.12), brushedSteelMat);
  lv3Arm.position.set(-0.42, 2.16, -0.64);
  levelGroups[3].add(lv3Arm);

  // Level 4: Heavy Twin Timber Clamps & Precision Side Gauge
  [-0.86, 0.86].forEach((cx) => {
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.22), castIronMat);
    clamp.position.set(cx, 1.18, 0.64);
    levelGroups[4].add(clamp);
  });

  // Level 5 MAX: Master Carpenter Overhead Steel Arch & Warm Work Lamps (NO gold crown!)
  const lv5Arch = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.12, 0.16), castIronMat);
  lv5Arch.position.set(0, 2.28, -0.64);
  levelGroups[5].add(lv5Arch);
  [-0.58, 0.58].forEach((lx) => {
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 10), castIronMat);
    shade.position.set(lx, 2.18, -0.46);
    levelGroups[5].add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), warmAmberGlowMat);
    bulb.position.set(lx, 2.1, -0.46);
    levelGroups[5].add(bulb);
  });

  ([1, 2, 3, 4, 5] as FactoryLevel[]).forEach((lv) => {
    machineGroup.add(levelGroups[lv]);
  });

  // =========================================================================
  // 2. SINGLE STRAIGHT FRONT CONVEYOR BELT (Short, clean, directly into tray)
  // =========================================================================
  const singleConveyorGroup = new THREE.Group();
  root.add(singleConveyorGroup);

  const conveyorGroup = new THREE.Group();
  const beltStartZ = machineZ + 0.62;
  const beltEndZ = collectionZ - 0.44;
  const beltLength = Math.max(0.85, beltEndZ - beltStartZ);
  const beltMidZ = (beltStartZ + beltEndZ) * 0.5;
  conveyorGroup.position.set(factoryX, 0, beltMidZ);
  singleConveyorGroup.add(conveyorGroup);

  const beltFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, beltLength), castIronMat);
  beltFrame.position.y = 0.2;
  beltFrame.castShadow = true;
  beltFrame.receiveShadow = true;
  conveyorGroup.add(beltFrame);

  [-0.36, 0.36].forEach((rx) => {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.11, beltLength + 0.04),
      brushedSteelMat,
    );
    rail.position.set(rx, 0.41, 0);
    rail.castShadow = true;
    conveyorGroup.add(rail);
  });

  const conveyorBeltTexture = createScrollingConveyorBeltTexture();
  const conveyorBeltStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.05, beltLength - 0.04),
    new THREE.MeshStandardMaterial({
      map: conveyorBeltTexture,
      roughness: 0.62,
      metalness: 0.22,
    }),
  );
  conveyorBeltStrip.position.y = 0.405;
  conveyorBeltStrip.receiveShadow = true;
  conveyorGroup.add(conveyorBeltStrip);

  const conveyorSlats: THREE.Mesh[] = [];
  const slatGeo = new THREE.BoxGeometry(0.58, 0.02, 0.055);
  const slatMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.45,
    metalness: 0.55,
  });
  const slatCount = 5;
  for (let i = 0; i < slatCount; i++) {
    const slat = new THREE.Mesh(slatGeo, slatMat);
    const frac = i / slatCount;
    slat.position.set(0, 0.435, -beltLength * 0.44 + frac * beltLength * 0.88);
    conveyorGroup.add(slat);
    conveyorSlats.push(slat);
  }

  const conveyorRollers: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const roller = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.66, 10),
      brushedSteelMat,
    );
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, 0.39, -beltLength * 0.4 + (i / 3) * beltLength * 0.8);
    conveyorGroup.add(roller);
    conveyorRollers.push(roller);
  }

  const conveyorSword = createWeaponMeshById('woodenSword', mats, 1);
  conveyorSword.scale.setScalar(0.76);
  conveyorSword.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  conveyorSword.position.set(factoryX, 0.5, beltStartZ + 0.08);
  conveyorSword.visible = false;
  singleConveyorGroup.add(conveyorSword);

  // Hidden mechanicalArm stub kept only for interface compatibility (clean straight-belt design)
  const mechanicalArm = createMechanicalArmRig(mats, factoryX + 0.74, collectionZ - 0.72);
  mechanicalArm.root.visible = false;

  // =========================================================================
  // 3B. STRAIGHT PARALLEL DUAL-LINE UPGRADE (Unlocked after Lv.5)
  // =========================================================================
  const mechanicalUpgrade = createMechanicalDualLineAssembly({
    weaponId: 'woodenSword',
    factoryX,
    machineZ,
    collectionZ,
    badgeColorCss: cfg.badgeColorCss,
    accentMat: brushedSteelMat,
    darkMetalMat: castIronMat,
    glowMat: warmAmberGlowMat,
    mats,
  });
  root.add(mechanicalUpgrade.root);

  // =========================================================================
  // 4. CLEAN OAK & BRUSHED-STEEL FRONT OUTPUT PLATFORM (Widens on Dual-Line!)
  // =========================================================================
  const collectionTrayGroup = new THREE.Group();
  collectionTrayGroup.position.set(factoryX, 0, collectionZ);
  collectionTrayGroup.scale.set(0.82, 0.82, 0.82);
  root.add(collectionTrayGroup);

  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.24, 1.32), darkOakMat);
  trayBase.position.y = 0.12;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  collectionTrayGroup.add(trayBase);

  const trayUpperStep = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.18, 0.56), castIronMat);
  trayUpperStep.position.set(0, 0.32, -0.26);
  trayUpperStep.castShadow = true;
  trayUpperStep.receiveShadow = true;
  collectionTrayGroup.add(trayUpperStep);

  const trayRim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.055, 1.38), brushedSteelMat);
  trayRim.position.y = 0.25;
  collectionTrayGroup.add(trayRim);

  const collectionStateStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.06, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  );
  collectionStateStrip.position.set(0, 0.16, 0.67);
  collectionTrayGroup.add(collectionStateStrip);

  const collectionSlotCradles: THREE.Group[] = [];
  const collectionSwords: THREE.Group[] = [];
  const collectionSwordAnimScales: number[] = [];

  const cradleBaseGeo = new THREE.BoxGeometry(0.18, 0.036, 0.44);
  const cradleNotchGeo = new THREE.BoxGeometry(0.16, 0.075, 0.045);

  for (let i = 0; i < 16; i++) {
    const pos = getCollectionSlotLocalPosition(i);

    const cradleGroup = new THREE.Group();
    cradleGroup.position.set(pos.x, pos.y - 0.1, pos.z);

    const pad = new THREE.Mesh(cradleBaseGeo, castIronMat);
    pad.receiveShadow = true;
    cradleGroup.add(pad);

    const notchFront = new THREE.Mesh(cradleNotchGeo, brushedSteelMat);
    notchFront.position.set(0, 0.04, 0.16);
    cradleGroup.add(notchFront);

    const notchBack = new THREE.Mesh(cradleNotchGeo, brushedSteelMat);
    notchBack.position.set(0, 0.06, -0.16);
    cradleGroup.add(notchBack);

    cradleGroup.visible = i < 3;
    collectionTrayGroup.add(cradleGroup);
    collectionSlotCradles.push(cradleGroup);

    const swordHolder = new THREE.Group();
    swordHolder.position.set(pos.x, pos.y, pos.z);
    swordHolder.userData.baseY = pos.y;

    const swordMesh = createWeaponMeshById('woodenSword', mats, 1);
    swordMesh.scale.setScalar(0.68);
    swordMesh.rotation.set(Math.PI / 2 - 0.18, 0, 0);
    swordHolder.add(swordMesh);

    swordHolder.visible = false;
    collectionTrayGroup.add(swordHolder);
    collectionSwords.push(swordHolder);
    collectionSwordAnimScales.push(1);
  }

  const pickupZoneRing = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.85),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  pickupZoneRing.rotation.x = -Math.PI / 2;
  pickupZoneRing.position.set(factoryX, 0.036, collectionZ + 0.95);
  pickupZoneRing.visible = false;
  root.add(pickupZoneRing);

  const statusCanvas = document.createElement('canvas');
  statusCanvas.width = 64;
  statusCanvas.height = 64;
  const statusTexture = new THREE.CanvasTexture(statusCanvas);
  statusTexture.colorSpace = THREE.SRGBColorSpace;
  const statusBillboard = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: statusTexture, transparent: true, depthTest: false }),
  );
  statusBillboard.visible = false;

  const maxBadgeSprite = createMaxBadgeSprite();
  maxBadgeSprite.visible = false;

  const themeExtra: ThemedFactoryExtraAnim = {
    themeKind: 'wooden_press',
    sawBlade,
    sawdustTimer: 0.1,
  };

  const rig: WoodenSwordFactoryRig = {
    root,
    machineGroup,
    levelGroups,
    rotatingGears,
    pressRamMesh,
    furnaceGlowMesh,
    conveyorRollers,
    conveyorSlats,
    conveyorBeltStrip,
    conveyorBeltTexture,
    conveyorSword,
    mechanicalArm,
    collectionTrayGroup,
    collectionSlotCradles,
    collectionSwords,
    collectionSwordAnimScales,
    collectionStateStrip,
    pickupZoneRing,
    statusBillboard,
    statusCanvas,
    statusTexture,
    maxBadgeSprite,
    lastStatusKey: '',
    lastReadyCount: 0,
    collectionWorldPos: {
      x: factoryX,
      z: SHOP_LAYOUT.factories.woodenSword.pickupSpot.z,
    },
    singleConveyorGroup,
    mechanicalUpgrade,
    themeExtra,
  };

  syncFactoryVisualLevel(rig, 1, false);
  updateFactoryStatusBillboard(rig, 1, 0, 3, 0, false, 'ar', false);
  return rig;
}

export function syncFactoryVisualLevel(
  rig: WoodenSwordFactoryRig,
  level: FactoryLevel,
  mechanicalDual = false,
): void {
  ([1, 2, 3, 4, 5] as FactoryLevel[]).forEach((lv) => {
    rig.levelGroups[lv].visible = lv <= level;
  });
  // Preserve compact back-wall factory footprint across all levels
  const baseScale = SHOP_LAYOUT.factories.woodenSword.footprintScale;
  const scaleBoost = baseScale * (1 + (level - 1) * 0.02 + (mechanicalDual ? 0.03 : 0));
  rig.machineGroup.userData.baseScale = scaleBoost;
  rig.machineGroup.scale.set(scaleBoost, scaleBoost, scaleBoost);

  if (rig.singleConveyorGroup) {
    rig.singleConveyorGroup.visible = !mechanicalDual;
  }
  if (rig.mechanicalUpgrade) {
    rig.mechanicalUpgrade.root.visible = mechanicalDual;
  }

  // Widen the front output tray cleanly when Mechanical Dual-Line is active
  rig.collectionTrayGroup.scale.set(
    mechanicalDual ? 1.04 : 0.82,
    0.82,
    mechanicalDual ? 0.86 : 0.82,
  );

  const capacitiesByLevel: Record<FactoryLevel, number> = {
    1: 3,
    2: 4,
    3: 5,
    4: 5,
    5: 6,
  };
  const cap = mechanicalDual ? 8 : (capacitiesByLevel[level] ?? 3);
  for (let i = 0; i < rig.collectionSlotCradles.length; i++) {
    rig.collectionSlotCradles[i].visible = i < cap;
  }
}

/**
 * Animates the complete Factory -> Moving Straight Conveyor Belt (Single or Parallel Dual-Line)
 * -> Elastic Pop-In Output Platform + Live Per-Factory Mechanical & VFX Animations.
 */
export function updateFactoryConveyorAndArm(
  rig: WoodenSwordFactoryRig,
  dt: number,
  level: FactoryLevel,
  isMaxPaused: boolean,
  conveyorActive: boolean,
  conveyorProgress: number,
  readyCount: number,
  bufferCapacity: number,
  elapsed: number,
  mechanicalDual = false,
  lane2ConveyorActive = false,
  lane2ConveyorProgress = 0,
  vfx?: FactoryVfxManager,
): void {
  const beltRunning = !isMaxPaused || conveyorActive || (mechanicalDual && lane2ConveyorActive);

  // 1. Machine gears & theme-specific mechanical/VFX animations for ALL 6 factories
  const extRig = rig as ExtendedWeaponFactoryRig;
  if (beltRunning) {
    const gearSpeed = (2.6 + level * 0.65 + (mechanicalDual ? 1.2 : 0)) * dt;
    for (let i = 0; i < rig.rotatingGears.length; i++) {
      rig.rotatingGears[i].rotation.x += (i % 2 === 0 ? 1 : -1) * gearSpeed;
    }
  }
  if (extRig.themeExtra) {
    animateThemedFactoryExtra(extRig, dt, elapsed, beltRunning, vfx);
  }

  // 1B. Straight Parallel Dual-Line Mode (Two clean front belts — ZERO U-wrap!)
  if (mechanicalDual && rig.mechanicalUpgrade) {
    const mech = rig.mechanicalUpgrade;
    if (beltRunning) {
      const mechGearSpeed = 4.2 * dt;
      for (let i = 0; i < mech.mechanicalGears.length; i++) {
        const g = mech.mechanicalGears[i];
        if (i % 2 === 0) {
          g.rotation.x += (i < 2 ? 1 : -1) * mechGearSpeed;
        } else {
          g.rotation.y += (i < 2 ? 1 : -1) * mechGearSpeed * 1.15;
        }
      }
      const dualBeltSpeed = 2.05 * dt;
      for (let i = 0; i < mech.dualBeltTextures.length; i++) {
        mech.dualBeltTextures[i].offset.y -= dualBeltSpeed;
      }
      if (mech.dualRollers) {
        for (let i = 0; i < mech.dualRollers.length; i++) {
          mech.dualRollers[i].rotation.x += dualBeltSpeed * 4.5;
        }
      }
    }

    // Left straight parallel belt (Lane 1) with elastic pop-in bounce
    if (conveyorActive) {
      const pt1 = getDualConveyorPathPoint(
        -1,
        conveyorProgress,
        mech.factoryX,
        mech.machineZ,
        mech.collectionZ,
      );
      const pop1 = computePopInBounce(Math.min(1, conveyorProgress / 0.24));
      mech.lane1WeaponMesh.visible = true;
      mech.lane1WeaponMesh.position.set(pt1.x, pt1.y + pop1.yLift, pt1.z);
      mech.lane1WeaponMesh.rotation.set(Math.PI / 2, pt1.yaw, Math.PI / 2);
      mech.lane1WeaponMesh.scale.setScalar(0.84 * pop1.scale);
    } else {
      mech.lane1WeaponMesh.visible = false;
    }

    // Right straight parallel belt (Lane 2) with elastic pop-in bounce
    if (lane2ConveyorActive) {
      const pt2 = getDualConveyorPathPoint(
        1,
        lane2ConveyorProgress,
        mech.factoryX,
        mech.machineZ,
        mech.collectionZ,
      );
      const pop2 = computePopInBounce(Math.min(1, lane2ConveyorProgress / 0.24));
      mech.lane2WeaponMesh.visible = true;
      mech.lane2WeaponMesh.position.set(pt2.x, pt2.y + pop2.yLift, pt2.z);
      mech.lane2WeaponMesh.rotation.set(Math.PI / 2, pt2.yaw, Math.PI / 2);
      mech.lane2WeaponMesh.scale.setScalar(0.84 * pop2.scale);
    } else {
      mech.lane2WeaponMesh.visible = false;
    }

    rig.conveyorSword.visible = false;
    rig.mechanicalArm.heldSword.visible = false;
  } else {
    if (rig.mechanicalUpgrade) {
      rig.mechanicalUpgrade.lane1WeaponMesh.visible = false;
      rig.mechanicalUpgrade.lane2WeaponMesh.visible = false;
    }

    // 2. Continuous Single Straight Front Conveyor Belt Movement
    if (beltRunning) {
      const beltLinearSpeed = 1.45 + level * 0.15;
      rig.conveyorBeltTexture.offset.y -= beltLinearSpeed * dt * 0.85;
      for (let i = 0; i < rig.conveyorRollers.length; i++) {
        rig.conveyorRollers[i].rotation.x += beltLinearSpeed * dt * 4.5;
      }
      const slatSpan = 0.86;
      for (let i = 0; i < rig.conveyorSlats.length; i++) {
        const slat = rig.conveyorSlats[i];
        let relZ = slat.position.z + slatSpan * 0.5 + beltLinearSpeed * dt;
        relZ = ((relZ % slatSpan) + slatSpan) % slatSpan;
        slat.position.z = -slatSpan * 0.5 + relZ;
      }
    }

    // 3. Direct Straight Conveyor Glide + Elastic Pop-In Bounce straight into Output Tray
    const factoryWorldX = rig.machineGroup.position.x;
    const trayWorldZ = rig.collectionTrayGroup.position.z;
    rig.mechanicalArm.heldSword.visible = false;

    if (conveyorActive) {
      const tBelt = Math.max(0, Math.min(1, conveyorProgress));
      const pop = computePopInBounce(Math.min(1, tBelt / 0.24));
      const startZ = rig.machineGroup.position.z + 0.72;
      const endZ = trayWorldZ - 0.34;
      // Gentle drop arc over the final 12% as weapon settles into the output tray
      const dropArc = tBelt > 0.88 ? Math.sin(((tBelt - 0.88) / 0.12) * Math.PI) * 0.12 : 0;
      rig.conveyorSword.visible = true;
      rig.conveyorSword.position.set(
        factoryWorldX,
        0.5 + pop.yLift + dropArc,
        THREE.MathUtils.lerp(startZ, endZ, tBelt),
      );
      rig.conveyorSword.scale.setScalar(0.8 * pop.scale);
    } else {
      rig.conveyorSword.visible = false;
    }
  }

  // 4. Collection Platform Slots with Elastic Pop-In Bounce on newly landed weapons
  if (readyCount > rig.lastReadyCount) {
    for (let i = rig.lastReadyCount; i < Math.min(16, readyCount); i++) {
      rig.collectionSwordAnimScales[i] = 0.001;
    }
  }
  rig.lastReadyCount = readyCount;

  for (let i = 0; i < rig.collectionSwords.length; i++) {
    const slotMesh = rig.collectionSwords[i];
    if (slotMesh.userData.baseY === undefined) {
      slotMesh.userData.baseY = slotMesh.position.y;
    }
    const baseY = slotMesh.userData.baseY as number;
    const visible = i < readyCount;
    slotMesh.visible = visible;
    if (visible) {
      if (rig.collectionSwordAnimScales[i] < 1) {
        rig.collectionSwordAnimScales[i] = Math.min(
          1,
          rig.collectionSwordAnimScales[i] + dt * 3.4,
        );
        const pop = computePopInBounce(rig.collectionSwordAnimScales[i]);
        slotMesh.scale.setScalar(pop.scale);
        slotMesh.position.y = baseY + pop.yLift;
      } else {
        slotMesh.scale.setScalar(1);
        slotMesh.position.y = baseY;
      }
    }
    rig.collectionSlotCradles[i].visible = i < bufferCapacity;
  }

  // Update Collection Platform state LED strip (Empty = Slate, Partial = Emerald, Full = Red)
  const stripMat = rig.collectionStateStrip.material as THREE.MeshStandardMaterial;
  if (readyCount <= 0) {
    stripMat.color.setHex(0x64748b);
    stripMat.emissive.setHex(0x334155);
  } else if (isMaxPaused) {
    stripMat.color.setHex(0xef4444);
    stripMat.emissive.setHex(0xdc2626);
  } else {
    stripMat.color.setHex(0x22c55e);
    stripMat.emissive.setHex(0x16a34a);
  }
}

let sharedGoldCoinMat: THREE.MeshStandardMaterial | null = null;
let sharedGoldCoinRimMat: THREE.MeshStandardMaterial | null = null;

function getGoldCoinMaterials(): {
  face: THREE.MeshStandardMaterial;
  rim: THREE.MeshStandardMaterial;
} {
  if (!sharedGoldCoinMat) {
    sharedGoldCoinMat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0x7c4d04,
      emissiveIntensity: 0.24,
      roughness: 0.2,
      metalness: 0.92,
    });
  }
  if (!sharedGoldCoinRimMat) {
    sharedGoldCoinRimMat = new THREE.MeshStandardMaterial({
      color: 0xe6a117,
      roughness: 0.28,
      metalness: 0.88,
    });
  }
  return { face: sharedGoldCoinMat, rim: sharedGoldCoinRimMat };
}

export function createSingleGoldCoinMesh(): THREE.Group {
  const g = new THREE.Group();
  g.userData.dynamic = true;
  const fallback = new THREE.Group();
  const { face, rim } = getGoldCoinMaterials();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.036, 16), face);
  body.castShadow = true;
  fallback.add(body);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 16), rim);
  edge.rotation.x = Math.PI / 2;
  fallback.add(edge);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), rim);
  crest.scale.set(1, 0.35, 1);
  crest.position.y = 0.018;
  fallback.add(crest);
  g.add(fallback);
  attachWorld1CoinToGroup(g, fallback, { stackCount: 1, scale: 1.08 });
  return g;
}

function createCashBundleMesh(): THREE.Group {
  // Gleaming 3D stack of 4 medieval embossed Coin.fbx coins (with procedural fallback)
  const g = new THREE.Group();
  g.userData.dynamic = true;
  const fallback = new THREE.Group();
  const { face, rim } = getGoldCoinMaterials();
  const coinGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.034, 14);
  const innerGeo = new THREE.CylinderGeometry(0.076, 0.076, 0.038, 12);

  for (let c = 0; c < 4; c++) {
    const jitterX = (c % 2 === 0 ? 1 : -1) * 0.012 * c;
    const jitterZ = (c % 3 === 0 ? -1 : 1) * 0.01 * c;
    const coin = new THREE.Mesh(coinGeo, face);
    coin.position.set(jitterX, c * 0.036, jitterZ);
    coin.castShadow = true;
    fallback.add(coin);

    if (c === 3) {
      const emboss = new THREE.Mesh(innerGeo, rim);
      emboss.position.set(jitterX, c * 0.036 + 0.002, jitterZ);
      fallback.add(emboss);
    }
  }
  g.add(fallback);
  attachWorld1CoinToGroup(g, fallback, { stackCount: 4, scale: 1.05 });
  return g;
}

export function createCashPileRig(x = 3.15, z = 2.65): CashPileRig {
  const worldPos = { x, z };
  const group = new THREE.Group();
  group.position.set(worldPos.x, 0.036, worldPos.z);

  // Sleek Warm Slate & Matte-Gold Coin Collection Pad
  const padMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.042, 1.22),
    new THREE.MeshStandardMaterial({
      color: 0x1e2538,
      roughness: 0.62,
      emissive: 0x121826,
      emissiveIntensity: 0.16,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  padMesh.receiveShadow = true;
  group.add(padMesh);

  const goldBorder = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.032, 1.3),
    getGoldCoinMaterials().rim,
  );
  goldBorder.position.y = -0.004;
  group.add(goldBorder);

  const bundles: THREE.Group[] = [];
  for (let i = 0; i < 18; i++) {
    const bundle = createCashBundleMesh();
    const col = i % 3;
    const row = Math.floor(i / 3) % 2;
    const layer = Math.floor(i / 6);
    bundle.position.set(
      (col - 1) * 0.34,
      0.045 + layer * 0.145,
      (row - 0.5) * 0.34,
    );
    bundle.visible = false;
    group.add(bundle);
    bundles.push(bundle);
  }

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 256;
  labelCanvas.height = 96;
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const labelSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: labelTexture,
      transparent: true,
      depthTest: false,
    }),
  );
  labelSprite.position.set(0, 0.96, 0);
  labelSprite.scale.set(1.38, 0.52, 1);
  labelSprite.visible = false;
  labelSprite.renderOrder = 24;
  group.add(labelSprite);

  return {
    group,
    bundles,
    padMesh,
    labelSprite,
    labelCanvas,
    labelTexture,
    lastGoldValue: -1,
    worldPos,
  };
}

export function updateCashPileVisual(rig: CashPileRig, cashPileGold: number): void {
  const rounded = Math.max(0, Math.round(cashPileGold));
  if (rig.lastGoldValue === rounded) return;
  rig.lastGoldValue = rounded;

  const visibleBundles =
    rounded <= 0 ? 0 : Math.min(rig.bundles.length, Math.max(1, Math.ceil(rounded / 15)));
  for (let i = 0; i < rig.bundles.length; i++) {
    rig.bundles[i].visible = i < visibleBundles;
  }

  if (rounded <= 0) {
    rig.labelSprite.visible = false;
    return;
  }

  rig.labelSprite.visible = true;
  const ctx = rig.labelCanvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, rig.labelCanvas.width, rig.labelCanvas.height);
    drawRoundedRect(ctx, 8, 10, 240, 76, 24);
    ctx.fillStyle = '#0f2942';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    // Drawn Gold Coin emblem on the left side of the badge
    ctx.beginPath();
    ctx.arc(46, 48, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 48, 11, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#92400e';
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 38px "Arial Black", sans-serif';
    ctx.fillText(`+${rounded.toLocaleString('en-US')}`, 148, 50);
    rig.labelTexture.needsUpdate = true;
  }
}

export function createTycoonWorldRigs(
  sceneRoot: THREE.Group,
  mats: ShopMaterials,
): TycoonWorldRigs {
  const buildPads = {} as Record<TycoonPadId, GroundBuildPadRig>;
  for (const padId of TYCOON_PAD_ORDER) {
    const def = TYCOON_BUILD_PADS[padId];
    const padRig = createGroundBuildPad(def);
    padRig.group.visible = false;
    sceneRoot.add(padRig.group);
    buildPads[padId] = padRig;
  }

  const woodenSwordFactory = createWoodenSwordFactory(mats);
  sceneRoot.add(woodenSwordFactory.root);

  const factories = {
    woodenSword: woodenSwordFactory,
  } as Record<TycoonWeaponId, WoodenSwordFactoryRig | ExtendedWeaponFactoryRig>;

  // Legacy scattered display racks are permanently removed — replaced by Unified Counters #1 & #2
  const displayRacks: Partial<Record<TycoonWeaponId, WeaponDisplayRackRig>> = {};

  for (const wid of TYCOON_WEAPON_ORDER) {
    if (wid === 'woodenSword') continue;
    const cfg = WEAPON_CATALOG[wid];
    const fRig = createThemedWeaponFactoryRig(cfg, mats);
    sceneRoot.add(fRig.root);
    factories[wid] = fRig;
  }

  const unifiedCounter1 = createUnifiedCounterRig(1, mats);
  sceneRoot.add(unifiedCounter1.root);

  const unifiedCounter2 = createUnifiedCounterRig(2, mats);
  unifiedCounter2.root.visible = false;
  sceneRoot.add(unifiedCounter2.root);

  const unifiedCounters: Record<1 | 2, UnifiedCounterRig> = {
    1: unifiedCounter1,
    2: unifiedCounter2,
  };

  const hall2Wing = createHall2RoyalWingRig(mats, (x, z) => createCashPileRig(x, z));
  sceneRoot.add(hall2Wing.root);

  const cashPile = createCashPileRig(
    SHOP_LAYOUT.counters[1].cashPilePos.x,
    SHOP_LAYOUT.counters[1].cashPilePos.z,
  );
  sceneRoot.add(cashPile.group);

  return {
    buildPads,
    woodenSwordFactory,
    factories,
    displayRacks,
    unifiedCounters,
    hall2Wing,
    cashPile,
    cashPile2: hall2Wing.cashPile2,
  };
}
