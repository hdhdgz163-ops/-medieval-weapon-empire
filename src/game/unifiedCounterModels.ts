import * as THREE from 'three';
import type { ShopMaterials } from './models';
import { SHOP_LAYOUT, UnifiedCounterLayout } from './shopLayoutConfig';
import type { RackLevel } from './tycoon';
import type { TycoonRackPadId, TycoonWeaponId } from './weaponCatalog';
import { createHallRacksRig, type RackBayRig } from './racksSystem';

// ============================================================================
// PROCEDURAL CLEAN DAYLIGHT FLOOR & GRASS TEXTURES
// ============================================================================

export function createWorkZoneTileTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = SHOP_LAYOUT.floorZones.colors.workTileBase;
    ctx.fillRect(0, 0, 256, 256);

    const cells = 2;
    const step = 256 / cells;
    ctx.fillStyle = 'rgba(232, 224, 212, 0.28)';
    ctx.fillRect(0, 0, step, step);
    ctx.fillRect(step, step, step, step);

    ctx.strokeStyle = SHOP_LAYOUT.floorZones.colors.workTileGrid;
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(256, p);
      ctx.stroke();
    }

    ctx.fillStyle = SHOP_LAYOUT.floorZones.colors.workTileDot;
    const drawDiamond = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
    };
    drawDiamond(step, step, 7);
    drawDiamond(0, 0, 7);
    drawDiamond(256, 0, 7);
    drawDiamond(0, 256, 7);
    drawDiamond(256, 256, 7);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export function createCustomerSandFloorTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = SHOP_LAYOUT.floorZones.colors.customerFloor;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(232, 200, 162, 0.22)';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);

    ctx.strokeStyle = 'rgba(205, 172, 134, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export function createSereneGrassTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = SHOP_LAYOUT.floorZones.colors.exteriorGrass;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(142, 210, 102, 0.055)';
    const patches = [
      [54, 62, 56],
      [182, 92, 62],
      [110, 194, 66],
      [220, 218, 48],
    ];
    for (const [x, y, rad] of patches) {
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// STANDALONE CASHIER + DELEGATED 6-RACK HALL RIG (12 RACKS TOTAL)
// ============================================================================

export type UnifiedCounterBayRig = RackBayRig;

export interface UnifiedCounterRig {
  id: 1 | 2;
  layout: UnifiedCounterLayout;
  root: THREE.Group;
  bays: Partial<Record<TycoonRackPadId, UnifiedCounterBayRig>>;
  baysList: UnifiedCounterBayRig[];
  cashierUnitGroup: THREE.Group;
  registerGroup: THREE.Group;
  cashierStandMarker: THREE.Mesh;
  queueFloorMarkers: THREE.Mesh[];
  getBaysForWeapon: (weaponId: TycoonWeaponId) => UnifiedCounterBayRig[];
  getSlotWorldPosition: (
    weaponId: TycoonWeaponId,
    slotIndex: number,
    perRackCap?: number,
  ) => THREE.Vector3;
  tickSlotAnimations: (dt: number) => void;
  syncState: (opts: {
    visible: boolean;
    builtPads: Record<string, boolean>;
    inventory: Record<string, number>;
    capacities: Record<TycoonWeaponId, number>;
    rackLevels?: Record<TycoonWeaponId, RackLevel>;
    cashierBuilt: boolean;
  }) => void;
}

function createCashierTopMat(isRoyal: boolean): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: isRoyal ? 0x245d44 : 0x2f6f4f,
    roughness: 0.62,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

/**
 * Builds the standalone Cashier Counter (green felt top + crisp oak/brass frame,
 * ZERO ground circles) and mounts the standalone Display Racks module (`racksSystem.ts`)
 * for all 6 evolving racks in the hall.
 */
export function createUnifiedCounterRig(
  counterId: 1 | 2,
  mats: ShopMaterials,
): UnifiedCounterRig {
  const layout = SHOP_LAYOUT.counters[counterId];
  const isRoyal = counterId === 2;

  const root = new THREE.Group();
  root.name = `hall_fixtures_${counterId}`;

  // Shared clean materials for the standalone Cashier Counter
  const cashierBodyIvoryMat = new THREE.MeshStandardMaterial({
    color: 0xf6f0e5,
    roughness: 0.72,
    metalness: 0.02,
  });
  const cashierOakTrimMat = new THREE.MeshStandardMaterial({
    color: isRoyal ? 0x5c3a21 : 0x7c4f2b,
    roughness: 0.6,
    metalness: 0.05,
  });
  const cashierDarkOakMat = new THREE.MeshStandardMaterial({
    color: isRoyal ? 0x3b2414 : 0x533219,
    roughness: 0.66,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: isRoyal ? 0xe5bb52 : 0xd4a84c,
    roughness: 0.3,
    metalness: 0.72,
  });
  const softShadowMat = new THREE.MeshBasicMaterial({
    color: 0x3f2e1e,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });

  // =========================================================================
  // 1. STANDALONE CASHIER COUNTER (Green Felt Top + Oak Frame, ZERO Circles)
  // =========================================================================
  const cashierUnitGroup = new THREE.Group();
  cashierUnitGroup.name = `standalone_cashier_${counterId}`;
  cashierUnitGroup.position.set(layout.cashierX, 0, layout.cashierZ);
  root.add(cashierUnitGroup);

  const cw = layout.width;
  const cd = layout.depth;

  const cashierShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(cw + 0.36, cd + 0.34),
    softShadowMat,
  );
  cashierShadow.rotation.x = -Math.PI / 2;
  cashierShadow.position.set(0, 0.012, 0.05);
  cashierUnitGroup.add(cashierShadow);

  const cPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(cw - 0.06, 0.12, cd - 0.08),
    cashierDarkOakMat,
  );
  cPlinth.position.set(0, 0.06, 0);
  cPlinth.castShadow = true;
  cPlinth.receiveShadow = true;
  cashierUnitGroup.add(cPlinth);

  const cBody = new THREE.Mesh(
    new THREE.BoxGeometry(cw - 0.1, 0.72, cd - 0.12),
    cashierBodyIvoryMat,
  );
  cBody.position.set(0, 0.48, 0);
  cBody.castShadow = true;
  cBody.receiveShadow = true;
  cashierUnitGroup.add(cBody);

  const cFrontPanel = new THREE.Mesh(
    new THREE.BoxGeometry(cw - 0.24, 0.56, 0.05),
    cashierOakTrimMat,
  );
  cFrontPanel.position.set(0, 0.48, (cd - 0.12) * 0.5 + 0.012);
  cFrontPanel.castShadow = true;
  cashierUnitGroup.add(cFrontPanel);

  const cMedallion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18),
    brassMat,
  );
  cMedallion.rotation.x = Math.PI / 2;
  cMedallion.position.set(0, 0.48, (cd - 0.12) * 0.5 + 0.042);
  cashierUnitGroup.add(cMedallion);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.86, 0.11),
        cashierDarkOakMat,
      );
      post.position.set(sx * (cw * 0.5 - 0.06), 0.43, sz * (cd * 0.5 - 0.06));
      post.castShadow = true;
      cashierUnitGroup.add(post);
    }
  }

  const cSlab = new THREE.Mesh(
    new THREE.BoxGeometry(cw + 0.08, 0.09, cd + 0.08),
    cashierOakTrimMat,
  );
  cSlab.position.set(0, 0.885, 0);
  cSlab.castShadow = true;
  cSlab.receiveShadow = true;
  cashierUnitGroup.add(cSlab);

  const cashierFelt = new THREE.Mesh(
    new THREE.BoxGeometry(cw - 0.2, 0.022, cd - 0.2),
    createCashierTopMat(isRoyal),
  );
  cashierFelt.position.set(0, 0.941, 0);
  cashierFelt.receiveShadow = true;
  cashierUnitGroup.add(cashierFelt);

  const feltTrimF = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.18, 0.014, 0.03), brassMat);
  feltTrimF.position.set(0, 0.946, (cd - 0.2) * 0.5 + 0.01);
  cashierUnitGroup.add(feltTrimF);
  const feltTrimB = feltTrimF.clone();
  feltTrimB.position.z = -((cd - 0.2) * 0.5 + 0.01);
  cashierUnitGroup.add(feltTrimB);

  const registerGroup = new THREE.Group();
  registerGroup.position.set(0, 0.955, -0.04);
  cashierUnitGroup.add(registerGroup);

  const regBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.25, 0.42), cashierDarkOakMat);
  regBox.position.set(-0.32, 0.125, 0);
  regBox.castShadow = true;
  registerGroup.add(regBox);

  const regTrim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.46), brassMat);
  regTrim.position.set(-0.32, 0.255, 0);
  registerGroup.add(regTrim);

  const regKeySlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), brassMat);
  regKeySlot.position.set(-0.32, 0.12, 0.215);
  registerGroup.add(regKeySlot);

  const ledger = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.045, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x7b2d26, roughness: 0.72 }),
  );
  ledger.position.set(0.36, 0.025, 0.05);
  ledger.rotation.y = -0.14;
  ledger.castShadow = true;
  registerGroup.add(ledger);

  const ledgerPage = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.014, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.85 }),
  );
  ledgerPage.position.set(0.36, 0.052, 0.05);
  ledgerPage.rotation.y = -0.14;
  registerGroup.add(ledgerPage);

  // Hidden dummy marker kept purely for interface compatibility (ZERO visible ground rings!)
  const cashierStandMarker = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  cashierStandMarker.visible = false;
  const queueFloorMarkers: THREE.Mesh[] = [];

  // =========================================================================
  // 2. SIX STANDALONE DISPLAY RACKS DELEGATED TO `racksSystem.ts`
  // =========================================================================
  const hallRacks = createHallRacksRig(counterId, layout.bays, mats);
  root.add(hallRacks.root);

  const getSlotWorldPosition = (
    weaponId: TycoonWeaponId,
    slotIndex: number,
    perRackCap = 6,
  ): THREE.Vector3 =>
    hallRacks.getSlotWorldPosition(weaponId, slotIndex, perRackCap, {
      x: layout.centerX,
      z: layout.centerZ,
    });

  const syncState: UnifiedCounterRig['syncState'] = ({
    visible,
    builtPads,
    inventory,
    capacities,
    rackLevels,
    cashierBuilt,
  }) => {
    root.visible = visible;
    cashierUnitGroup.visible = visible && cashierBuilt;
    if (!visible) return;

    hallRacks.syncRacksState({
      builtPads,
      inventory,
      capacities,
      rackLevels,
    });
  };

  const tickSlotAnimations = (dt: number): void => {
    if (!root.visible) return;
    hallRacks.tickRacksAnimation(dt);
  };

  return {
    id: counterId,
    layout,
    root,
    bays: hallRacks.bays,
    baysList: hallRacks.baysList,
    cashierUnitGroup,
    registerGroup,
    cashierStandMarker,
    queueFloorMarkers,
    getBaysForWeapon: hallRacks.getBaysForWeapon,
    getSlotWorldPosition,
    tickSlotAnimations,
    syncState,
  };
}
