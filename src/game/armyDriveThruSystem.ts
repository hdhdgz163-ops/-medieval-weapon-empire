import * as THREE from 'three';
import {
  ARMY_CASH_PILE_POS,
  ARMY_COUNTER_POS,
  ARMY_MAX_QUEUE,
  ARMY_ROAD_X,
  ARMY_SUPPLY_RACK_POS,
  ARMY_WINDOW_CENTER,
  ArmyCartOrder,
  ArmyConvoyType,
  ArmyDriveThruState,
  MilitaryBannerLevel,
} from './armyDriveThru';
import { CashPileRig } from './tycoonFactoryModels';
import { TYCOON_WEAPON_ORDER, TycoonWeaponId } from './weaponCatalog';
import { createWeaponMeshById, ShopMaterials } from './weaponModels';
import {
  drawSmartConvoyOrderCloudCanvas,
  getWeaponSnapshotRevision,
} from './weaponSnapshots';
import {
  alignWeaponMeshFlushOnSurface,
  attachSeatedArmyWarrior,
  attachWorld1CrownToGroup,
  getWeaponShelfPresentation,
  RpgGltfCharacterName,
} from './world1AssetRegistry';

// ============================================================================
// MIXED WEAPON SLOT HOLDER (SHARED BY SUPPLY RACK & CONVOY CARGO BEDS)
// ============================================================================
export interface MixedWeaponSlotHolder {
  anchor: THREE.Group;
  byWeapon: Record<TycoonWeaponId, THREE.Object3D>;
}

export function createMixedWeaponSlot(
  mats: ShopMaterials,
  scaleMult = 1.0,
  rotYOffset = 0,
): MixedWeaponSlotHolder {
  const anchor = new THREE.Group();
  const byWeapon = {} as Record<TycoonWeaponId, THREE.Object3D>;
  for (const wid of TYCOON_WEAPON_ORDER) {
    const mesh = createWeaponMeshById(wid, mats, 1);
    const pres = getWeaponShelfPresentation(wid);
    mesh.scale.setScalar(pres.scale * scaleMult);
    mesh.rotation.set(pres.rotX, pres.rotY + rotYOffset, pres.rotZ);
    mesh.visible = false;
    anchor.add(mesh);
    alignWeaponMeshFlushOnSurface(mesh, 0.015);
    byWeapon[wid] = mesh;
  }
  return { anchor, byWeapon };
}

export function setMixedWeaponSlotValue(
  slot: MixedWeaponSlotHolder,
  weaponId: TycoonWeaponId | null,
): void {
  for (const wid of TYCOON_WEAPON_ORDER) {
    slot.byWeapon[wid].visible = weaponId === wid;
  }
}

// ============================================================================
// SHARED GEOMETRIES & MATERIALS ACROSS ALL 4 CONVOY TYPES, BANNER & TORCHES
// (Zero duplicate allocations -> locked 90 FPS on mobile & desktop)
// ============================================================================
interface SharedConvoySystemAssets {
  // Warm lighter wood materials for Standard & Battalion Chariots (Fix #2)
  warmLightWoodMat: THREE.MeshStandardMaterial;
  warmMediumWoodMat: THREE.MeshStandardMaterial;
  warmBenchWoodMat: THREE.MeshStandardMaterial;
  // Armor, royal, gold, cloth & leather materials
  ironArmorMat: THREE.MeshStandardMaterial;
  royalCrimsonMat: THREE.MeshStandardMaterial;
  royalCurtainMat: THREE.MeshStandardMaterial;
  goldTrimMat: THREE.MeshStandardMaterial;
  brightGoldMat: THREE.MeshStandardMaterial;
  leatherMat: THREE.MeshStandardMaterial;
  canopyCanvasMat: THREE.MeshStandardMaterial;
  lanternGlowMat: THREE.MeshStandardMaterial;
  velvetCushionMat: THREE.MeshStandardMaterial;
  rusticClothMat: THREE.MeshStandardMaterial;
  // Horse & Donkey materials
  brownCoatMat: THREE.MeshStandardMaterial;
  brownManeMat: THREE.MeshStandardMaterial;
  whiteCoatMat: THREE.MeshStandardMaterial;
  whiteManeMat: THREE.MeshStandardMaterial;
  donkeyCoatMat: THREE.MeshStandardMaterial;
  donkeyBellyMat: THREE.MeshStandardMaterial;
  donkeyManeMat: THREE.MeshStandardMaterial;
  hoofDarkMat: THREE.MeshStandardMaterial;
  // Torch & flame materials
  brazierStoneMat: THREE.MeshStandardMaterial;
  brazierCoalMat: THREE.MeshStandardMaterial;
  flameOrangeMat: THREE.MeshBasicMaterial;
  flameCoreMat: THREE.MeshBasicMaterial;
  flameGoldMat: THREE.MeshBasicMaterial;
  // Seated soldier low-poly shared materials (used for instant fallback & 20-soldier battalion)
  soldierSteelMat: THREE.MeshStandardMaterial;
  soldierTunicBlueMat: THREE.MeshStandardMaterial;
  soldierTunicCrimsonMat: THREE.MeshStandardMaterial;
  soldierRoyalGoldMat: THREE.MeshStandardMaterial;
  soldierSkinMat: THREE.MeshStandardMaterial;
  soldierBootMat: THREE.MeshStandardMaterial;
  // Shared soldier geometries
  soldierTorsoGeo: THREE.BoxGeometry;
  soldierShoulderGeo: THREE.BoxGeometry;
  soldierHeadGeo: THREE.BoxGeometry;
  soldierHelmGeo: THREE.CylinderGeometry;
  soldierCrestGeo: THREE.BoxGeometry;
  soldierThighGeo: THREE.BoxGeometry;
  soldierBootGeo: THREE.BoxGeometry;
  // Shared horse & donkey geometries
  horseTorsoGeo: THREE.BoxGeometry;
  horseChestGeo: THREE.BoxGeometry;
  horseNeckGeo: THREE.BoxGeometry;
  horseHeadGeo: THREE.BoxGeometry;
  horseMuzzleGeo: THREE.BoxGeometry;
  horseEarGeo: THREE.ConeGeometry;
  donkeyEarGeo: THREE.BoxGeometry;
  horseManeGeo: THREE.BoxGeometry;
  horseTailGeo: THREE.BoxGeometry;
  horseUpperLegGeo: THREE.BoxGeometry;
  horseLowerLegGeo: THREE.BoxGeometry;
  horseHoofGeo: THREE.BoxGeometry;
  // Shared wheel geometries
  regularTireGeo: THREE.TorusGeometry;
  regularHubGeo: THREE.CylinderGeometry;
  regularSpokeGeo: THREE.BoxGeometry;
  royalRearTireGeo: THREE.TorusGeometry;
  royalRearSpokeGeo: THREE.BoxGeometry;
  royalFrontTireGeo: THREE.TorusGeometry;
  royalFrontSpokeGeo: THREE.BoxGeometry;
  royalHubGeo: THREE.CylinderGeometry;
}

function createSharedConvoySystemAssets(): SharedConvoySystemAssets {
  return {
    // Lighter, warm honey-chestnut wood so seated soldiers pop with crisp contrast
    warmLightWoodMat: new THREE.MeshStandardMaterial({
      color: 0xc88d55,
      roughness: 0.74,
      metalness: 0.04,
    }),
    warmMediumWoodMat: new THREE.MeshStandardMaterial({
      color: 0xad713c,
      roughness: 0.78,
      metalness: 0.05,
    }),
    warmBenchWoodMat: new THREE.MeshStandardMaterial({
      color: 0xd89f68,
      roughness: 0.72,
      metalness: 0.03,
    }),
    ironArmorMat: new THREE.MeshStandardMaterial({
      color: 0x3b4454,
      roughness: 0.42,
      metalness: 0.68,
    }),
    royalCrimsonMat: new THREE.MeshStandardMaterial({
      color: 0x8f1d2c,
      roughness: 0.62,
      metalness: 0.08,
    }),
    royalCurtainMat: new THREE.MeshStandardMaterial({
      color: 0x9e1b2d,
      roughness: 0.76,
      metalness: 0.05,
    }),
    goldTrimMat: new THREE.MeshStandardMaterial({
      color: 0xe6b94c,
      roughness: 0.28,
      metalness: 0.78,
    }),
    brightGoldMat: new THREE.MeshStandardMaterial({
      color: 0xffd564,
      emissive: 0x4d3404,
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.88,
    }),
    leatherMat: new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.82,
      metalness: 0.05,
    }),
    canopyCanvasMat: new THREE.MeshStandardMaterial({
      color: 0xe6dac4,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    lanternGlowMat: new THREE.MeshStandardMaterial({
      color: 0xffe8a6,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.24,
    }),
    velvetCushionMat: new THREE.MeshStandardMaterial({
      color: 0x7b1724,
      roughness: 0.84,
      metalness: 0.04,
    }),
    rusticClothMat: new THREE.MeshStandardMaterial({
      color: 0x8c6d46,
      roughness: 0.9,
      metalness: 0.0,
    }),
    brownCoatMat: new THREE.MeshStandardMaterial({
      color: 0x8b542f,
      roughness: 0.78,
      metalness: 0.04,
    }),
    brownManeMat: new THREE.MeshStandardMaterial({
      color: 0x341e11,
      roughness: 0.88,
      metalness: 0.02,
    }),
    whiteCoatMat: new THREE.MeshStandardMaterial({
      color: 0xf5f2e9,
      roughness: 0.66,
      metalness: 0.05,
    }),
    whiteManeMat: new THREE.MeshStandardMaterial({
      color: 0xe2dbcc,
      roughness: 0.76,
      metalness: 0.04,
    }),
    donkeyCoatMat: new THREE.MeshStandardMaterial({
      color: 0x8d8277,
      roughness: 0.86,
      metalness: 0.02,
    }),
    donkeyBellyMat: new THREE.MeshStandardMaterial({
      color: 0xd8cfc2,
      roughness: 0.88,
      metalness: 0.01,
    }),
    donkeyManeMat: new THREE.MeshStandardMaterial({
      color: 0x3d352e,
      roughness: 0.9,
      metalness: 0.01,
    }),
    hoofDarkMat: new THREE.MeshStandardMaterial({
      color: 0x241d1a,
      roughness: 0.6,
      metalness: 0.12,
    }),
    brazierStoneMat: new THREE.MeshStandardMaterial({
      color: 0x646b75,
      roughness: 0.85,
      metalness: 0.12,
    }),
    brazierCoalMat: new THREE.MeshStandardMaterial({
      color: 0x262121,
      roughness: 0.92,
      metalness: 0.05,
    }),
    flameOrangeMat: new THREE.MeshBasicMaterial({
      color: 0xff6b1a,
    }),
    flameCoreMat: new THREE.MeshBasicMaterial({
      color: 0xffe066,
    }),
    flameGoldMat: new THREE.MeshBasicMaterial({
      color: 0xffd700,
    }),
    soldierSteelMat: new THREE.MeshStandardMaterial({
      color: 0x768599,
      roughness: 0.36,
      metalness: 0.72,
    }),
    soldierTunicBlueMat: new THREE.MeshStandardMaterial({
      color: 0x2b4c7e,
      roughness: 0.7,
      metalness: 0.08,
    }),
    soldierTunicCrimsonMat: new THREE.MeshStandardMaterial({
      color: 0x8f2430,
      roughness: 0.7,
      metalness: 0.08,
    }),
    soldierRoyalGoldMat: new THREE.MeshStandardMaterial({
      color: 0xf0c451,
      roughness: 0.28,
      metalness: 0.82,
    }),
    soldierSkinMat: new THREE.MeshStandardMaterial({
      color: 0xe8bc98,
      roughness: 0.78,
      metalness: 0.02,
    }),
    soldierBootMat: new THREE.MeshStandardMaterial({
      color: 0x3a2618,
      roughness: 0.84,
      metalness: 0.05,
    }),
    soldierTorsoGeo: new THREE.BoxGeometry(0.3, 0.38, 0.22),
    soldierShoulderGeo: new THREE.BoxGeometry(0.38, 0.12, 0.25),
    soldierHeadGeo: new THREE.BoxGeometry(0.21, 0.21, 0.21),
    soldierHelmGeo: new THREE.CylinderGeometry(0.12, 0.135, 0.15, 8),
    soldierCrestGeo: new THREE.BoxGeometry(0.06, 0.12, 0.24),
    soldierThighGeo: new THREE.BoxGeometry(0.12, 0.12, 0.26),
    soldierBootGeo: new THREE.BoxGeometry(0.11, 0.24, 0.12),
    horseTorsoGeo: new THREE.BoxGeometry(0.62, 0.56, 1.38),
    horseChestGeo: new THREE.BoxGeometry(0.66, 0.52, 0.44),
    horseNeckGeo: new THREE.BoxGeometry(0.32, 0.62, 0.36),
    horseHeadGeo: new THREE.BoxGeometry(0.3, 0.28, 0.48),
    horseMuzzleGeo: new THREE.BoxGeometry(0.22, 0.2, 0.26),
    horseEarGeo: new THREE.ConeGeometry(0.055, 0.16, 4),
    donkeyEarGeo: new THREE.BoxGeometry(0.065, 0.34, 0.09),
    horseManeGeo: new THREE.BoxGeometry(0.1, 0.58, 0.14),
    horseTailGeo: new THREE.BoxGeometry(0.14, 0.62, 0.16),
    horseUpperLegGeo: new THREE.BoxGeometry(0.15, 0.44, 0.17),
    horseLowerLegGeo: new THREE.BoxGeometry(0.12, 0.4, 0.13),
    horseHoofGeo: new THREE.BoxGeometry(0.13, 0.11, 0.16),
    regularTireGeo: new THREE.TorusGeometry(0.46, 0.07, 8, 18),
    regularHubGeo: new THREE.CylinderGeometry(0.13, 0.13, 0.18, 10),
    regularSpokeGeo: new THREE.BoxGeometry(0.06, 0.88, 0.06),
    royalRearTireGeo: new THREE.TorusGeometry(0.6, 0.068, 8, 22),
    royalRearSpokeGeo: new THREE.BoxGeometry(0.055, 1.16, 0.055),
    royalFrontTireGeo: new THREE.TorusGeometry(0.45, 0.062, 8, 18),
    royalFrontSpokeGeo: new THREE.BoxGeometry(0.052, 0.86, 0.052),
    royalHubGeo: new THREE.CylinderGeometry(0.14, 0.14, 0.2, 12),
  };
}

// ============================================================================
// ANIMATED LOW-POLY HORSE & CUTE LOW-POLY DONKEY
// ============================================================================
interface LowPolySteedRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  neckGroup: THREE.Group;
  tailPivot: THREE.Group;
  legs: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  leftEar?: THREE.Object3D;
  rightEar?: THREE.Object3D;
  bridleAnchorY: number;
  bridleAnchorZ: number;
}

function createLowPolyHorse(
  shared: SharedConvoySystemAssets,
  isRoyalWhite: boolean,
): LowPolySteedRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.96;
  root.add(bodyGroup);

  const coatMat = isRoyalWhite ? shared.whiteCoatMat : shared.brownCoatMat;
  const maneMat = isRoyalWhite ? shared.whiteManeMat : shared.brownManeMat;
  const hoofMat = isRoyalWhite ? shared.brightGoldMat : shared.hoofDarkMat;
  const harnessMat = isRoyalWhite ? shared.brightGoldMat : shared.leatherMat;

  const torso = new THREE.Mesh(shared.horseTorsoGeo, coatMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  const chest = new THREE.Mesh(shared.horseChestGeo, coatMat);
  chest.position.set(0, 0.03, 0.56);
  chest.castShadow = true;
  bodyGroup.add(chest);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.54, 0.14), harnessMat);
  collar.position.set(0, 0.04, 0.6);
  bodyGroup.add(collar);

  if (isRoyalWhite) {
    const caparison = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.44, 0.86),
      shared.royalCrimsonMat,
    );
    caparison.position.set(0, 0.04, -0.06);
    caparison.castShadow = true;
    bodyGroup.add(caparison);

    const caparisonTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.71, 0.07, 0.9),
      shared.brightGoldMat,
    );
    caparisonTrim.position.set(0, -0.17, -0.06);
    bodyGroup.add(caparisonTrim);

    const breastArmor = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.36, 0.24),
      shared.brightGoldMat,
    );
    breastArmor.position.set(0, 0.06, 0.72);
    bodyGroup.add(breastArmor);

    const croupArmor = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.28, 0.3),
      shared.brightGoldMat,
    );
    croupArmor.position.set(0, 0.12, -0.58);
    bodyGroup.add(croupArmor);
  } else {
    const backStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.26, 0.28),
      shared.leatherMat,
    );
    backStrap.position.set(0, 0.18, 0.05);
    bodyGroup.add(backStrap);

    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.69, 0.1, 0.1),
      shared.goldTrimMat,
    );
    buckle.position.set(0, 0.12, 0.05);
    bodyGroup.add(buckle);
  }

  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.22, 0.62);
  neckGroup.rotation.x = 0.26;
  bodyGroup.add(neckGroup);

  const neck = new THREE.Mesh(shared.horseNeckGeo, coatMat);
  neck.position.set(0, 0.26, 0.08);
  neck.castShadow = true;
  neckGroup.add(neck);

  const mane = new THREE.Mesh(shared.horseManeGeo, maneMat);
  mane.position.set(0, 0.3, -0.1);
  neckGroup.add(mane);

  const head = new THREE.Mesh(shared.horseHeadGeo, coatMat);
  head.position.set(0, 0.56, 0.26);
  head.rotation.x = 0.24;
  head.castShadow = true;
  neckGroup.add(head);

  const muzzle = new THREE.Mesh(shared.horseMuzzleGeo, maneMat);
  muzzle.position.set(0, 0.49, 0.54);
  muzzle.rotation.x = 0.24;
  neckGroup.add(muzzle);

  for (const ex of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(shared.horseEarGeo, coatMat);
    ear.position.set(ex, 0.74, 0.12);
    ear.rotation.x = -0.12;
    neckGroup.add(ear);
  }

  const bridle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), harnessMat);
  bridle.position.set(0, 0.53, 0.36);
  bridle.rotation.x = 0.24;
  neckGroup.add(bridle);

  if (isRoyalWhite) {
    const chamfron = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.46),
      shared.brightGoldMat,
    );
    chamfron.position.set(0, 0.64, 0.31);
    chamfron.rotation.x = 0.24;
    neckGroup.add(chamfron);

    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.26, 6),
      shared.royalCrimsonMat,
    );
    plume.position.set(0, 0.84, 0.18);
    plume.rotation.x = -0.35;
    neckGroup.add(plume);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.16, -0.7);
  tailPivot.rotation.x = -0.26;
  bodyGroup.add(tailPivot);

  const tail = new THREE.Mesh(shared.horseTailGeo, maneMat);
  tail.position.set(0, -0.28, -0.05);
  tail.castShadow = true;
  tailPivot.add(tail);

  const legPositions: Array<[number, number]> = [
    [-0.22, 0.52],
    [0.22, 0.52],
    [-0.22, -0.5],
    [0.22, -0.5],
  ];
  const legs = legPositions.map(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, -0.18, lz);

    const upper = new THREE.Mesh(shared.horseUpperLegGeo, coatMat);
    upper.position.y = -0.2;
    upper.castShadow = true;
    legPivot.add(upper);

    const lower = new THREE.Mesh(
      shared.horseLowerLegGeo,
      isRoyalWhite ? shared.brightGoldMat : coatMat,
    );
    lower.position.y = -0.54;
    lower.castShadow = true;
    legPivot.add(lower);

    const hoof = new THREE.Mesh(shared.horseHoofGeo, hoofMat);
    hoof.position.set(0, -0.74, 0.02);
    legPivot.add(hoof);

    bodyGroup.add(legPivot);
    return legPivot;
  }) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  return {
    root,
    bodyGroup,
    neckGroup,
    tailPivot,
    legs,
    bridleAnchorY: 1.62,
    bridleAnchorZ: 0.92,
  };
}

/**
 * Cute stylized Low-Poly Donkey with long expressive twitching ears, cream muzzle & underbelly,
 * rustic saddle blanket, and side saddlebags for the Poor Soldier (`donkey_rider`).
 */
function createLowPolyDonkey(shared: SharedConvoySystemAssets): LowPolySteedRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.78;
  bodyGroup.scale.set(0.86, 0.84, 0.82);
  root.add(bodyGroup);

  const torso = new THREE.Mesh(shared.horseTorsoGeo, shared.donkeyCoatMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Cream underbelly accent
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 1.18), shared.donkeyBellyMat);
  belly.position.set(0, -0.22, 0.0);
  bodyGroup.add(belly);

  // Rustic woven saddle cloth & wooden pack frames on flanks
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.74), shared.rusticClothMat);
  blanket.position.set(0, 0.15, -0.04);
  blanket.castShadow = true;
  bodyGroup.add(blanket);

  for (const sx of [-0.36, 0.36]) {
    const packBag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.48), shared.leatherMat);
    packBag.position.set(sx, 0.02, -0.22);
    packBag.castShadow = true;
    bodyGroup.add(packBag);
  }

  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.18, 0.56);
  neckGroup.rotation.x = 0.32;
  bodyGroup.add(neckGroup);

  const neck = new THREE.Mesh(shared.horseNeckGeo, shared.donkeyCoatMat);
  neck.position.set(0, 0.22, 0.06);
  neck.castShadow = true;
  neckGroup.add(neck);

  const mane = new THREE.Mesh(shared.horseManeGeo, shared.donkeyManeMat);
  mane.position.set(0, 0.26, -0.09);
  neckGroup.add(mane);

  const head = new THREE.Mesh(shared.horseHeadGeo, shared.donkeyCoatMat);
  head.position.set(0, 0.52, 0.24);
  head.rotation.x = 0.26;
  head.castShadow = true;
  neckGroup.add(head);

  // Light cream donkey muzzle
  const muzzle = new THREE.Mesh(shared.horseMuzzleGeo, shared.donkeyBellyMat);
  muzzle.position.set(0, 0.45, 0.52);
  muzzle.rotation.x = 0.26;
  neckGroup.add(muzzle);

  // Long expressive donkey ears!
  const leftEar = new THREE.Mesh(shared.donkeyEarGeo, shared.donkeyCoatMat);
  leftEar.position.set(-0.13, 0.78, 0.1);
  leftEar.rotation.z = 0.24;
  leftEar.rotation.x = -0.15;
  neckGroup.add(leftEar);

  const rightEar = new THREE.Mesh(shared.donkeyEarGeo, shared.donkeyCoatMat);
  rightEar.position.set(0.13, 0.78, 0.1);
  rightEar.rotation.z = -0.24;
  rightEar.rotation.x = -0.15;
  neckGroup.add(rightEar);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, -0.68);
  tailPivot.rotation.x = -0.2;
  bodyGroup.add(tailPivot);

  const tail = new THREE.Mesh(shared.horseTailGeo, shared.donkeyManeMat);
  tail.scale.set(0.8, 0.75, 0.8);
  tail.position.set(0, -0.22, -0.04);
  tailPivot.add(tail);

  const legPositions: Array<[number, number]> = [
    [-0.2, 0.48],
    [0.2, 0.48],
    [-0.2, -0.48],
    [0.2, -0.48],
  ];
  const legs = legPositions.map(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, -0.16, lz);

    const upper = new THREE.Mesh(shared.horseUpperLegGeo, shared.donkeyCoatMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    legPivot.add(upper);

    const lower = new THREE.Mesh(shared.horseLowerLegGeo, shared.donkeyCoatMat);
    lower.position.y = -0.5;
    lower.castShadow = true;
    legPivot.add(lower);

    const hoof = new THREE.Mesh(shared.horseHoofGeo, shared.hoofDarkMat);
    hoof.position.set(0, -0.7, 0.02);
    legPivot.add(hoof);

    bodyGroup.add(legPivot);
    return legPivot;
  }) as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  return {
    root,
    bodyGroup,
    neckGroup,
    tailPivot,
    legs,
    leftEar,
    rightEar,
    bridleAnchorY: 1.32,
    bridleAnchorZ: 0.72,
  };
}

function animateSteedRig(
  steed: LowPolySteedRig,
  wheelAngle: number,
  isMoving: boolean,
  elapsed: number,
  seedOffset: number,
  baseBodyY = 0.96,
): void {
  const t = elapsed + seedOffset;
  if (isMoving) {
    const stride = wheelAngle * 1.48;
    const diagA = Math.sin(stride) * 0.48;
    const diagB = Math.sin(stride + Math.PI) * 0.48;
    steed.legs[0].rotation.x = diagA;
    steed.legs[3].rotation.x = diagA;
    steed.legs[1].rotation.x = diagB;
    steed.legs[2].rotation.x = diagB;

    steed.bodyGroup.position.y = baseBodyY + Math.abs(Math.sin(stride)) * 0.042;
    steed.neckGroup.rotation.x = 0.26 + Math.sin(stride * 2) * 0.065;
    steed.tailPivot.rotation.x = -0.32 + Math.sin(stride) * 0.14;
    steed.tailPivot.rotation.z = Math.cos(stride * 0.7) * 0.1;
  } else {
    for (let i = 0; i < 4; i++) {
      steed.legs[i].rotation.x *= 0.85;
    }
    steed.bodyGroup.position.y = baseBodyY + Math.sin(t * 2.1) * 0.012;
    steed.neckGroup.rotation.x = 0.28 + Math.sin(t * 1.4) * 0.055;
    steed.tailPivot.rotation.x = -0.22 + Math.sin(t * 1.7) * 0.04;
    steed.tailPivot.rotation.z = Math.sin(t * 2.4) * 0.14;
  }

  // Expressive twitching ears on the Donkey!
  if (steed.leftEar && steed.rightEar) {
    steed.leftEar.rotation.z = 0.24 + Math.sin(t * 3.4) * 0.12;
    steed.rightEar.rotation.z = -0.24 - Math.cos(t * 3.1) * 0.12;
  }
}

// ============================================================================
// SEATED SOLDIER HELPERS (SHARED GEOMETRY & MATERIAL + GLTF UPGRADE)
// ============================================================================
function createLightweightSeatedSoldierMesh(
  shared: SharedConvoySystemAssets,
  variantIndex: number,
  isRoyalGuard = false,
): THREE.Group {
  const g = new THREE.Group();
  const tunicMat = isRoyalGuard
    ? shared.soldierRoyalGoldMat
    : variantIndex % 2 === 0
      ? shared.soldierTunicBlueMat
      : shared.soldierTunicCrimsonMat;
  const armorMat = isRoyalGuard ? shared.brightGoldMat : shared.soldierSteelMat;

  const torso = new THREE.Mesh(shared.soldierTorsoGeo, tunicMat);
  torso.position.y = 0.22;
  torso.castShadow = true;
  g.add(torso);

  const shoulders = new THREE.Mesh(shared.soldierShoulderGeo, armorMat);
  shoulders.position.y = 0.36;
  g.add(shoulders);

  const head = new THREE.Mesh(shared.soldierHeadGeo, shared.soldierSkinMat);
  head.position.y = 0.52;
  head.castShadow = true;
  g.add(head);

  const helm = new THREE.Mesh(shared.soldierHelmGeo, armorMat);
  helm.position.y = 0.62;
  g.add(helm);

  const crest = new THREE.Mesh(
    shared.soldierCrestGeo,
    isRoyalGuard ? shared.royalCrimsonMat : tunicMat,
  );
  crest.position.set(0, 0.7, 0);
  g.add(crest);

  // Seated thighs extending forward (+Z in local seat space) & boots resting down
  for (const lx of [-0.08, 0.08]) {
    const thigh = new THREE.Mesh(shared.soldierThighGeo, tunicMat);
    thigh.position.set(lx, 0.06, 0.14);
    g.add(thigh);

    const boot = new THREE.Mesh(shared.soldierBootGeo, shared.soldierBootMat);
    boot.position.set(lx, -0.1, 0.23);
    g.add(boot);
  }

  return g;
}

function createSeatedWarriorSlot(
  shared: SharedConvoySystemAssets,
  modelName: RpgGltfCharacterName,
  isRoyalGuard: boolean,
  isDriver: boolean,
  attachGltf = true,
  variantIdx = 0,
): THREE.Group {
  const seatGroup = new THREE.Group();
  const fb = createLightweightSeatedSoldierMesh(shared, variantIdx, isRoyalGuard);
  fb.userData.seatedFallback = true;
  seatGroup.add(fb);

  if (attachGltf) {
    attachSeatedArmyWarrior(seatGroup, {
      modelName,
      isRoyalGuard,
      isDriver,
      targetHeight: isDriver ? 1.24 : 1.18,
    });
  }

  return seatGroup;
}

function addTautReins(
  parent: THREE.Group,
  startLeft: THREE.Vector3,
  endLeft: THREE.Vector3,
  startRight: THREE.Vector3,
  endRight: THREE.Vector3,
  mat: THREE.Material,
): void {
  const pairs: Array<[THREE.Vector3, THREE.Vector3]> = [
    [startLeft, endLeft],
    [startRight, endRight],
  ];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [a, b] of pairs) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 5), mat);
    rein.position.copy(a).add(b).multiplyScalar(0.5);
    rein.quaternion.setFromUnitVectors(up, dir.normalize());
    parent.add(rein);
  }
}

// ============================================================================
// POOLED CONVOY VISUAL INTERFACE (SUPPORTS ALL 4 CONVOY TYPES)
// ============================================================================
interface PooledConvoyVariantVisual {
  root: THREE.Group;
  hullJoltGroup: THREE.Group;
  seatSwayGroup: THREE.Group;
  wheels: THREE.Group[];
  steeds: LowPolySteedRig[];
  cargoSlots: MixedWeaponSlotHolder[];
  orderBubbleSprite: THREE.Sprite;
  orderBubbleCanvas: HTMLCanvasElement;
  orderBubbleTexture: THREE.CanvasTexture;
  orderBubbleBaseY: number;
  lastBubbleSignature: string;
  isRoyal: boolean;
  steedBaseY: number;
}

function createSmartCloudBubbleForConvoy(
  baseY: number,
  offsetZ: number,
  isRoyal: boolean,
): {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  drawSmartConvoyOrderCloudCanvas(
    canvas,
    [{ weaponId: 'woodenSword', requestedQty: 3, deliveredQty: 0 }],
    { royalBorder: isRoyal },
  );
  texture.needsUpdate = true;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  sprite.position.set(0, baseY, offsetZ);
  sprite.scale.set(2.05, 2.05, 1);
  sprite.renderOrder = 30;
  sprite.visible = false;
  return { sprite, canvas, texture };
}

// ============================================================================
// CONVOY TYPE 1: POOR SOLDIER ON A DONKEY (الجندي الفقير على الحمار)
// ============================================================================
function createDonkeyRiderConvoyVisual(
  mats: ShopMaterials,
  shared: SharedConvoySystemAssets,
): PooledConvoyVariantVisual {
  const root = new THREE.Group();
  root.visible = false;

  const hullJoltGroup = new THREE.Group();
  root.add(hullJoltGroup);

  const seatSwayGroup = new THREE.Group();
  hullJoltGroup.add(seatSwayGroup);

  // Cute Low-Poly Donkey centered at Z = 0
  const donkey = createLowPolyDonkey(shared);
  hullJoltGroup.add(donkey.root);

  // 1 Poor Soldier sitting astride the donkey's rustic saddle blanket
  const riderSeat = createSeatedWarriorSlot(shared, 'Rogue.gltf', false, true, true, 0);
  riderSeat.position.set(0, 1.02, -0.04);
  seatSwayGroup.add(riderSeat);

  // Taut rope reins from rider's hands to donkey's muzzle
  addTautReins(
    hullJoltGroup,
    new THREE.Vector3(-0.16, 1.38, 0.14),
    new THREE.Vector3(-0.12, donkey.bridleAnchorY, donkey.bridleAnchorZ),
    new THREE.Vector3(0.16, 1.38, 0.14),
    new THREE.Vector3(0.12, donkey.bridleAnchorY, donkey.bridleAnchorZ),
    shared.rusticClothMat,
  );

  // 3 Weapon Cargo Slots strapped to the donkey's side pack-bags & rear bedroll
  const cargoCoords: Array<[number, number, number]> = [
    [-0.42, 0.88, -0.22],
    [0.42, 0.88, -0.22],
    [0.0, 1.04, -0.46],
  ];
  const cargoSlots: MixedWeaponSlotHolder[] = cargoCoords.map(([cx, cy, cz]) => {
    const slot = createMixedWeaponSlot(mats, 0.66, Math.PI / 2);
    slot.anchor.position.set(cx, cy, cz);
    hullJoltGroup.add(slot.anchor);
    return slot;
  });

  const orderBubbleBaseY = 3.25;
  const bubble = createSmartCloudBubbleForConvoy(orderBubbleBaseY, 0, false);
  root.add(bubble.sprite);

  return {
    root,
    hullJoltGroup,
    seatSwayGroup,
    wheels: [],
    steeds: [donkey],
    cargoSlots,
    orderBubbleSprite: bubble.sprite,
    orderBubbleCanvas: bubble.canvas,
    orderBubbleTexture: bubble.texture,
    orderBubbleBaseY,
    lastBubbleSignature: '',
    isRoyal: false,
    steedBaseY: 0.78,
  };
}

// ============================================================================
// CONVOY TYPE 2: STANDARD ARMY CHARIOT (عربة الجيش العادية — Warm Lighter Wood)
// 6 soldiers sitting face-to-face (3 right, 3 left) + 1 driver + 1 brown warhorse
// ============================================================================
function createStandardChariotConvoyVisual(
  mats: ShopMaterials,
  shared: SharedConvoySystemAssets,
): PooledConvoyVariantVisual {
  const root = new THREE.Group();
  root.visible = false;

  const hullJoltGroup = new THREE.Group();
  root.add(hullJoltGroup);

  const seatSwayGroup = new THREE.Group();
  hullJoltGroup.add(seatSwayGroup);

  // Warm medium-light oak undercarriage & bright warm plank floor (Fix #2: lighter wood!)
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.22, 3.55),
    shared.warmMediumWoodMat,
  );
  chassis.position.set(0, 0.66, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  hullJoltGroup.add(chassis);

  const bedFloor = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 0.09, 3.35),
    shared.warmLightWoodMat,
  );
  bedFloor.position.set(0, 0.81, 0);
  bedFloor.receiveShadow = true;
  hullJoltGroup.add(bedFloor);

  // Warm wooden side rails + lighter interior benches so seated warriors pop with crisp clarity
  for (const sx of [-0.95, 0.95]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.54, 3.42),
      shared.warmLightWoodMat,
    );
    sideWall.position.set(sx, 1.09, 0);
    sideWall.castShadow = true;
    hullJoltGroup.add(sideWall);

    const ironTopStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.075, 3.48),
      shared.ironArmorMat,
    );
    ironTopStrip.position.set(sx, 1.38, 0);
    hullJoltGroup.add(ironTopStrip);

    const ironBotStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.08, 3.48),
      shared.ironArmorMat,
    );
    ironBotStrip.position.set(sx, 0.85, 0);
    hullJoltGroup.add(ironBotStrip);

    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.34, 1.15),
      shared.royalCrimsonMat,
    );
    plaque.position.set(sx + (sx > 0 ? 0.08 : -0.08), 1.12, -0.15);
    hullJoltGroup.add(plaque);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), shared.goldTrimMat);
    crest.scale.set(0.35, 1.0, 0.85);
    crest.position.set(sx + (sx > 0 ? 0.11 : -0.11), 1.12, -0.15);
    hullJoltGroup.add(crest);

    const benchX = sx > 0 ? 0.64 : -0.64;
    const benchBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.08, 2.38),
      shared.warmBenchWoodMat,
    );
    benchBoard.position.set(benchX, 1.06, -0.35);
    benchBoard.receiveShadow = true;
    hullJoltGroup.add(benchBoard);
  }

  const frontBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.7, 0.14),
    shared.warmMediumWoodMat,
  );
  frontBulkhead.position.set(0, 1.15, 1.72);
  frontBulkhead.castShadow = true;
  hullJoltGroup.add(frontBulkhead);

  const rearGate = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.48, 0.12),
    shared.warmMediumWoodMat,
  );
  rearGate.position.set(0, 1.07, -1.7);
  hullJoltGroup.add(rearGate);

  const driverBench = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.14, 0.44),
    shared.warmBenchWoodMat,
  );
  driverBench.position.set(0, 1.26, 1.38);
  driverBench.castShadow = true;
  hullJoltGroup.add(driverBench);

  // Open-top timber corner posts + iron roll-bars + rolled rear tarp (all 6 soldiers 100% visible)
  const pillarCoords: Array<[number, number]> = [
    [-0.92, -1.52],
    [0.92, -1.52],
    [-0.92, 0.92],
    [0.92, 0.92],
  ];
  for (const [px, pz] of pillarCoords) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 1.02, 0.09),
      shared.warmMediumWoodMat,
    );
    pillar.position.set(px, 1.88, pz);
    pillar.castShadow = true;
    hullJoltGroup.add(pillar);
  }
  for (const cz of [-1.52, -0.34, 0.88]) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.036, 6, 16, Math.PI),
      shared.ironArmorMat,
    );
    arch.position.set(0, 2.32, cz);
    arch.scale.set(1, 0.28, 1);
    hullJoltGroup.add(arch);
  }
  const rolledTarp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.92, 10),
    shared.canopyCanvasMat,
  );
  rolledTarp.rotation.z = Math.PI / 2;
  rolledTarp.position.set(0, 2.52, -1.52);
  hullJoltGroup.add(rolledTarp);

  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.26, 0.2),
    shared.lanternGlowMat,
  );
  lantern.position.set(0.84, 1.62, 1.78);
  hullJoltGroup.add(lantern);

  // 6 Seated Warriors face-to-face (3 right facing left, 3 left facing right)
  const seatZs = [-1.06, -0.36, 0.34];
  const armyModels: RpgGltfCharacterName[] = ['Warrior.gltf', 'Ranger.gltf', 'Rogue.gltf'];
  for (let i = 0; i < 3; i++) {
    const rightSeat = createSeatedWarriorSlot(
      shared,
      armyModels[i % armyModels.length],
      false,
      false,
      true,
      i,
    );
    rightSeat.position.set(0.62, 1.09, seatZs[i]);
    rightSeat.rotation.y = -Math.PI / 2;
    seatSwayGroup.add(rightSeat);

    const leftSeat = createSeatedWarriorSlot(
      shared,
      armyModels[(i + 1) % armyModels.length],
      false,
      false,
      true,
      i + 1,
    );
    leftSeat.position.set(-0.62, 1.09, seatZs[i]);
    leftSeat.rotation.y = Math.PI / 2;
    seatSwayGroup.add(leftSeat);
  }

  // Front Seated Driver
  const driverSeat = createSeatedWarriorSlot(shared, 'Warrior.gltf', false, true, true, 0);
  driverSeat.position.set(0, 1.32, 1.36);
  seatSwayGroup.add(driverSeat);

  const horseZ = 3.04;
  for (const dx of [-0.46, 0.46]) {
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 1.72),
      shared.warmMediumWoodMat,
    );
    shaft.position.set(dx, 0.88, 2.48);
    shaft.castShadow = true;
    hullJoltGroup.add(shaft);
  }

  const horse = createLowPolyHorse(shared, false);
  horse.root.position.set(0, 0, horseZ);
  hullJoltGroup.add(horse.root);

  addTautReins(
    hullJoltGroup,
    new THREE.Vector3(-0.2, 1.74, 1.62),
    new THREE.Vector3(-0.18, horse.bridleAnchorY, horseZ + horse.bridleAnchorZ),
    new THREE.Vector3(0.2, 1.74, 1.62),
    new THREE.Vector3(0.18, horse.bridleAnchorY, horseZ + horse.bridleAnchorZ),
    shared.leatherMat,
  );

  const wheels: THREE.Group[] = [];
  const wheelCoords: Array<[number, number]> = [
    [-1.08, 1.12],
    [1.08, 1.12],
    [-1.08, -1.12],
    [1.08, -1.12],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.52, wz);

    const tire = new THREE.Mesh(shared.regularTireGeo, shared.ironArmorMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const hub = new THREE.Mesh(shared.regularHubGeo, shared.goldTrimMat);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(shared.regularSpokeGeo, shared.warmMediumWoodMat);
      spoke.rotation.x = (s * Math.PI) / 4;
      wGroup.add(spoke);
    }

    hullJoltGroup.add(wGroup);
    wheels.push(wGroup);
  }

  const cargoCoords: Array<[number, number]> = [
    [0.0, -1.24],
    [0.0, -0.78],
    [0.0, -0.32],
    [0.0, 0.14],
    [0.0, 0.6],
    [0.0, 0.96],
  ];
  const cargoSlots: MixedWeaponSlotHolder[] = cargoCoords.map(([cx, cz]) => {
    const slot = createMixedWeaponSlot(mats, 0.7, Math.PI / 2);
    slot.anchor.position.set(cx, 0.94, cz);
    hullJoltGroup.add(slot.anchor);
    return slot;
  });

  const orderBubbleBaseY = 4.05;
  const bubble = createSmartCloudBubbleForConvoy(orderBubbleBaseY, -0.15, false);
  root.add(bubble.sprite);

  return {
    root,
    hullJoltGroup,
    seatSwayGroup,
    wheels,
    steeds: [horse],
    cargoSlots,
    orderBubbleSprite: bubble.sprite,
    orderBubbleCanvas: bubble.canvas,
    orderBubbleTexture: bubble.texture,
    orderBubbleBaseY,
    lastBubbleSignature: '',
    isRoyal: false,
    steedBaseY: 0.96,
  };
}

// ============================================================================
// CONVOY TYPE 3: LONG BATTALION CHARIOT (عربة الكتيبة الطويلة — 20 SOLDIERS!)
// 20 seated soldiers face-to-face (10 right, 10 left) + 2 drivers side-by-side + 2 warhorses
// Zero AnimationMixers on seated troop rows -> ultra-smooth 90 FPS mobile performance!
// ============================================================================
function createLongBattalionChariotVisual(
  mats: ShopMaterials,
  shared: SharedConvoySystemAssets,
): PooledConvoyVariantVisual {
  const root = new THREE.Group();
  root.visible = false;

  const hullJoltGroup = new THREE.Group();
  root.add(hullJoltGroup);

  const seatSwayGroup = new THREE.Group();
  hullJoltGroup.add(seatSwayGroup);

  // Extra-long heavy timber & iron troop transport chassis (5.35m long x 2.24m wide)
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.24, 5.35),
    shared.warmMediumWoodMat,
  );
  chassis.position.set(0, 0.66, -0.2);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  hullJoltGroup.add(chassis);

  const bedFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.09, 5.15),
    shared.warmLightWoodMat,
  );
  bedFloor.position.set(0, 0.82, -0.2);
  bedFloor.receiveShadow = true;
  hullJoltGroup.add(bedFloor);

  for (const sx of [-1.04, 1.04]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.56, 5.22),
      shared.warmLightWoodMat,
    );
    sideWall.position.set(sx, 1.1, -0.2);
    sideWall.castShadow = true;
    hullJoltGroup.add(sideWall);

    const ironTopStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.08, 5.28),
      shared.ironArmorMat,
    );
    ironTopStrip.position.set(sx, 1.4, -0.2);
    hullJoltGroup.add(ironTopStrip);

    const ironBotStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.08, 5.28),
      shared.ironArmorMat,
    );
    ironBotStrip.position.set(sx, 0.85, -0.2);
    hullJoltGroup.add(ironBotStrip);

    // Battalion crimson banners along outer walls
    for (const bz of [-1.45, 0.55]) {
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.34, 1.25),
        shared.royalCrimsonMat,
      );
      plaque.position.set(sx + (sx > 0 ? 0.08 : -0.08), 1.12, bz);
      hullJoltGroup.add(plaque);

      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), shared.goldTrimMat);
      crest.scale.set(0.35, 1.0, 0.85);
      crest.position.set(sx + (sx > 0 ? 0.11 : -0.11), 1.12, bz);
      hullJoltGroup.add(crest);
    }

    // Long wooden bench for 10 soldiers per side
    const benchX = sx > 0 ? 0.72 : -0.72;
    const benchBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.08, 4.35),
      shared.warmBenchWoodMat,
    );
    benchBoard.position.set(benchX, 1.06, -0.52);
    benchBoard.receiveShadow = true;
    hullJoltGroup.add(benchBoard);
  }

  const frontBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(2.18, 0.74, 0.15),
    shared.ironArmorMat,
  );
  frontBulkhead.position.set(0, 1.17, 2.42);
  frontBulkhead.castShadow = true;
  hullJoltGroup.add(frontBulkhead);

  const rearGate = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.52, 0.14),
    shared.warmMediumWoodMat,
  );
  rearGate.position.set(0, 1.08, -2.82);
  hullJoltGroup.add(rearGate);

  // Wide Front Driver Bench for 2 Side-by-Side Drivers
  const driverBench = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.14, 0.48),
    shared.warmBenchWoodMat,
  );
  driverBench.position.set(0, 1.28, 2.04);
  driverBench.castShadow = true;
  hullJoltGroup.add(driverBench);

  // 20 Seated Soldiers Face-to-Face (10 on Right facing Left, 10 on Left facing Right)
  // Uses shared low-poly meshes + synchronized gentle sway in `seatSwayGroup` (zero AnimationMixer overhead!)
  for (let i = 0; i < 10; i++) {
    const sz = -2.42 + i * 0.42;

    const rightSoldier = createSeatedWarriorSlot(
      shared,
      'Warrior.gltf',
      false,
      false,
      i % 3 === 0, // attach cached GLTF to hero rows while keeping shared low-poly soldiers in between for instant 90 FPS
      i,
    );
    rightSoldier.position.set(0.68, 1.09, sz);
    rightSoldier.rotation.y = -Math.PI / 2;
    seatSwayGroup.add(rightSoldier);

    const leftSoldier = createSeatedWarriorSlot(
      shared,
      'Ranger.gltf',
      false,
      false,
      i % 3 === 1,
      i + 1,
    );
    leftSoldier.position.set(-0.68, 1.09, sz);
    leftSoldier.rotation.y = Math.PI / 2;
    seatSwayGroup.add(leftSoldier);
  }

  // 2 Drivers Sitting Side-by-Side in Front (`x = -0.44` and `x = +0.44`)
  const leftDriver = createSeatedWarriorSlot(shared, 'Warrior.gltf', false, true, true, 0);
  leftDriver.position.set(-0.44, 1.34, 2.02);
  seatSwayGroup.add(leftDriver);

  const rightDriver = createSeatedWarriorSlot(shared, 'Ranger.gltf', false, true, true, 1);
  rightDriver.position.set(0.44, 1.34, 2.02);
  seatSwayGroup.add(rightDriver);

  // Double Yoke & 3 Draft Shafts for 2 Side-by-Side Warhorses (`x = -0.52` and `x = +0.52`)
  const horseZ = 3.78;
  for (const dx of [-0.94, 0.0, 0.94]) {
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 1.78),
      shared.warmMediumWoodMat,
    );
    shaft.position.set(dx, 0.88, 3.22);
    shaft.castShadow = true;
    hullJoltGroup.add(shaft);
  }
  const doubleYoke = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.11, 0.11),
    shared.ironArmorMat,
  );
  doubleYoke.position.set(0, 0.88, 2.48);
  hullJoltGroup.add(doubleYoke);

  const leftHorse = createLowPolyHorse(shared, false);
  leftHorse.root.position.set(-0.52, 0, horseZ);
  hullJoltGroup.add(leftHorse.root);

  const rightHorse = createLowPolyHorse(shared, false);
  rightHorse.root.position.set(0.52, 0, horseZ);
  hullJoltGroup.add(rightHorse.root);

  // Reins from Left Driver to Left Horse, and Right Driver to Right Horse
  addTautReins(
    hullJoltGroup,
    new THREE.Vector3(-0.6, 1.74, 2.26),
    new THREE.Vector3(-0.52 - 0.16, leftHorse.bridleAnchorY, horseZ + leftHorse.bridleAnchorZ),
    new THREE.Vector3(-0.28, 1.74, 2.26),
    new THREE.Vector3(-0.52 + 0.16, leftHorse.bridleAnchorY, horseZ + leftHorse.bridleAnchorZ),
    shared.leatherMat,
  );
  addTautReins(
    hullJoltGroup,
    new THREE.Vector3(0.28, 1.74, 2.26),
    new THREE.Vector3(0.52 - 0.16, rightHorse.bridleAnchorY, horseZ + rightHorse.bridleAnchorZ),
    new THREE.Vector3(0.6, 1.74, 2.26),
    new THREE.Vector3(0.52 + 0.16, rightHorse.bridleAnchorY, horseZ + rightHorse.bridleAnchorZ),
    shared.leatherMat,
  );

  // 6 Heavy Spoked Iron-Rimmed Wheels (3 axles along the long battalion hull)
  const wheels: THREE.Group[] = [];
  const wheelCoords: Array<[number, number]> = [
    [-1.16, 1.65],
    [1.16, 1.65],
    [-1.16, -0.2],
    [1.16, -0.2],
    [-1.16, -2.05],
    [1.16, -2.05],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, 0.52, wz);

    const tire = new THREE.Mesh(shared.regularTireGeo, shared.ironArmorMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const hub = new THREE.Mesh(shared.regularHubGeo, shared.goldTrimMat);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(shared.regularSpokeGeo, shared.warmMediumWoodMat);
      spoke.rotation.x = (s * Math.PI) / 4;
      wGroup.add(spoke);
    }

    hullJoltGroup.add(wGroup);
    wheels.push(wGroup);
  }

  // 8 Center-Aisle Cargo Slots down the long battalion deck
  const cargoCoords: Array<[number, number]> = [
    [0.0, -2.35],
    [0.0, -1.8],
    [0.0, -1.25],
    [0.0, -0.7],
    [0.0, -0.15],
    [0.0, 0.4],
    [0.0, 0.95],
    [0.0, 1.48],
  ];
  const cargoSlots: MixedWeaponSlotHolder[] = cargoCoords.map(([cx, cz]) => {
    const slot = createMixedWeaponSlot(mats, 0.72, Math.PI / 2);
    slot.anchor.position.set(cx, 0.94, cz);
    hullJoltGroup.add(slot.anchor);
    return slot;
  });

  const orderBubbleBaseY = 4.25;
  const bubble = createSmartCloudBubbleForConvoy(orderBubbleBaseY, -0.35, false);
  root.add(bubble.sprite);

  return {
    root,
    hullJoltGroup,
    seatSwayGroup,
    wheels,
    steeds: [leftHorse, rightHorse],
    cargoSlots,
    orderBubbleSprite: bubble.sprite,
    orderBubbleCanvas: bubble.canvas,
    orderBubbleTexture: bubble.texture,
    orderBubbleBaseY,
    lastBubbleSignature: '',
    isRoyal: false,
    steedBaseY: 0.96,
  };
}

// ============================================================================
// CONVOY TYPE 4: ROYAL GOLDEN KING'S CHARIOT (عربة الملوك الذهبية 👑)
// ============================================================================
function createRoyalKingCarriageVisual(
  mats: ShopMaterials,
  shared: SharedConvoySystemAssets,
): PooledConvoyVariantVisual {
  const root = new THREE.Group();
  root.visible = false;

  const hullJoltGroup = new THREE.Group();
  root.add(hullJoltGroup);

  const seatSwayGroup = new THREE.Group();
  hullJoltGroup.add(seatSwayGroup);

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.24, 4.15),
    shared.brightGoldMat,
  );
  chassis.position.set(0, 0.72, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  hullJoltGroup.add(chassis);

  const floorCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.08, 3.88),
    shared.royalCrimsonMat,
  );
  floorCarpet.position.set(0, 0.87, -0.04);
  floorCarpet.receiveShadow = true;
  hullJoltGroup.add(floorCarpet);

  for (const sx of [-1.01, 1.01]) {
    const sideBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.54, 3.85),
      shared.royalCrimsonMat,
    );
    sideBase.position.set(sx, 1.15, -0.05);
    sideBase.castShadow = true;
    hullJoltGroup.add(sideBase);

    const goldTopRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.09, 3.94),
      shared.brightGoldMat,
    );
    goldTopRail.position.set(sx, 1.44, -0.05);
    hullJoltGroup.add(goldTopRail);

    const goldBotRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.1, 3.94),
      shared.brightGoldMat,
    );
    goldBotRail.position.set(sx, 0.88, -0.05);
    hullJoltGroup.add(goldBotRail);

    for (const mz of [-0.95, 0.05]) {
      const medallion = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.19, 0),
        shared.brightGoldMat,
      );
      medallion.scale.set(0.32, 1.05, 1.05);
      medallion.position.set(sx + (sx > 0 ? 0.1 : -0.1), 1.16, mz);
      hullJoltGroup.add(medallion);
    }

    const benchX = sx > 0 ? 0.66 : -0.66;
    const benchFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.08, 2.74),
      shared.goldTrimMat,
    );
    benchFrame.position.set(benchX, 1.08, -0.44);
    hullJoltGroup.add(benchFrame);

    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.07, 2.68),
      shared.velvetCushionMat,
    );
    cushion.position.set(benchX, 1.15, -0.44);
    hullJoltGroup.add(cushion);
  }

  const rearWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.66, 0.15),
    shared.royalCrimsonMat,
  );
  rearWall.position.set(0, 1.18, -1.96);
  rearWall.castShadow = true;
  hullJoltGroup.add(rearWall);

  const rearGoldFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.1, 0.19),
    shared.brightGoldMat,
  );
  rearGoldFrame.position.set(0, 1.5, -1.96);
  hullJoltGroup.add(rearGoldFrame);

  const frontDashboard = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.82, 0.16),
    shared.brightGoldMat,
  );
  frontDashboard.position.set(0, 1.24, 1.98);
  frontDashboard.castShadow = true;
  hullJoltGroup.add(frontDashboard);

  const frontVelvetPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.56, 0.19),
    shared.royalCrimsonMat,
  );
  frontVelvetPanel.position.set(0, 1.24, 1.98);
  hullJoltGroup.add(frontVelvetPanel);

  const driverBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.36, 0.52),
    shared.goldTrimMat,
  );
  driverBox.position.set(0, 1.24, 1.58);
  driverBox.castShadow = true;
  hullJoltGroup.add(driverBox);

  const driverCushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.08, 0.44),
    shared.velvetCushionMat,
  );
  driverCushion.position.set(0, 1.46, 1.58);
  hullJoltGroup.add(driverCushion);

  const columnCoords: Array<[number, number]> = [
    [-0.96, -1.86],
    [0.96, -1.86],
    [-0.96, 1.06],
    [0.96, 1.06],
  ];
  const columnGeo = new THREE.CylinderGeometry(0.065, 0.075, 1.32, 8);
  const curtainGeo = new THREE.BoxGeometry(0.11, 0.96, 0.34);

  for (const [cx, cz] of columnCoords) {
    const col = new THREE.Mesh(columnGeo, shared.brightGoldMat);
    col.position.set(cx, 2.08, cz);
    col.castShadow = true;
    hullJoltGroup.add(col);

    const inwardZ = cz < 0 ? 0.19 : -0.19;
    const curtain = new THREE.Mesh(curtainGeo, shared.royalCurtainMat);
    curtain.position.set(cx + (cx > 0 ? 0.03 : -0.03), 2.1, cz + inwardZ);
    curtain.rotation.x = cz < 0 ? 0.08 : -0.08;
    hullJoltGroup.add(curtain);

    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.07, 0.36),
      shared.brightGoldMat,
    );
    tie.position.set(cx + (cx > 0 ? 0.03 : -0.03), 1.98, cz + inwardZ);
    hullJoltGroup.add(tie);
  }

  for (const rx of [-1.0, 1.0]) {
    const sideCornice = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 3.16),
      shared.brightGoldMat,
    );
    sideCornice.position.set(rx, 2.74, -0.4);
    sideCornice.castShadow = true;
    hullJoltGroup.add(sideCornice);

    const sideValance = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 3.04),
      shared.royalCrimsonMat,
    );
    sideValance.position.set(rx + (rx > 0 ? 0.05 : -0.05), 2.6, -0.4);
    hullJoltGroup.add(sideValance);
  }
  for (const rz of [-1.92, 1.12]) {
    const endCornice = new THREE.Mesh(
      new THREE.BoxGeometry(2.22, 0.16, 0.24),
      shared.brightGoldMat,
    );
    endCornice.position.set(0, 2.74, rz);
    endCornice.castShadow = true;
    hullJoltGroup.add(endCornice);

    const endValance = new THREE.Mesh(
      new THREE.BoxGeometry(2.12, 0.16, 0.16),
      shared.royalCrimsonMat,
    );
    endValance.position.set(0, 2.6, rz);
    hullJoltGroup.add(endValance);
  }

  const rearRoyalHood = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.14, 0.72),
    shared.royalCrimsonMat,
  );
  rearRoyalHood.position.set(0, 2.82, -1.62);
  rearRoyalHood.castShadow = true;
  hullJoltGroup.add(rearRoyalHood);

  const crossArchX = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.048, 8, 20, Math.PI),
    shared.brightGoldMat,
  );
  crossArchX.position.set(0, 2.76, -0.4);
  crossArchX.scale.set(1, 0.42, 1);
  hullJoltGroup.add(crossArchX);

  const crownPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.1, 14),
    shared.royalCrimsonMat,
  );
  crownPedestal.position.set(0, 3.18, -0.4);
  hullJoltGroup.add(crownPedestal);

  const crownMount = new THREE.Group();
  crownMount.position.set(0, 3.24, -0.4);
  crownMount.scale.setScalar(1.32);
  const fallbackCrownParts: THREE.Object3D[] = [];
  const fbCrownBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.21, 0.18, 12),
    shared.brightGoldMat,
  );
  fbCrownBand.position.y = 0.09;
  crownMount.add(fbCrownBand);
  fallbackCrownParts.push(fbCrownBand);
  for (let p = 0; p < 5; p++) {
    const angle = (p / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.16, 4),
      shared.brightGoldMat,
    );
    spike.position.set(Math.cos(angle) * 0.19, 0.24, Math.sin(angle) * 0.19);
    crownMount.add(spike);
    fallbackCrownParts.push(spike);
  }
  attachWorld1CrownToGroup(crownMount, fallbackCrownParts);
  hullJoltGroup.add(crownMount);

  for (const lx of [-0.94, 0.94]) {
    const lanternFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.3, 0.22),
      shared.lanternGlowMat,
    );
    lanternFrame.position.set(lx, 1.72, 2.02);
    hullJoltGroup.add(lanternFrame);

    const lanternCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.14, 4),
      shared.brightGoldMat,
    );
    lanternCap.position.set(lx, 1.93, 2.02);
    lanternCap.rotation.y = Math.PI / 4;
    hullJoltGroup.add(lanternCap);
  }

  const royalSeatZs = [-1.22, -0.44, 0.34];
  const royalModels: RpgGltfCharacterName[] = ['Warrior.gltf', 'Cleric.gltf', 'Warrior.gltf'];
  for (let i = 0; i < 3; i++) {
    const rightGuard = createSeatedWarriorSlot(
      shared,
      royalModels[i % royalModels.length],
      true,
      false,
      true,
      i,
    );
    rightGuard.position.set(0.64, 1.18, royalSeatZs[i]);
    rightGuard.rotation.y = -Math.PI / 2;
    seatSwayGroup.add(rightGuard);

    const leftGuard = createSeatedWarriorSlot(
      shared,
      royalModels[(i + 1) % royalModels.length],
      true,
      false,
      true,
      i + 1,
    );
    leftGuard.position.set(-0.64, 1.18, royalSeatZs[i]);
    leftGuard.rotation.y = Math.PI / 2;
    seatSwayGroup.add(leftGuard);
  }

  const royalDriver = createSeatedWarriorSlot(shared, 'Warrior.gltf', true, true, true, 0);
  royalDriver.position.set(0, 1.5, 1.58);
  seatSwayGroup.add(royalDriver);

  const horseZ = 3.4;
  for (const dx of [-0.46, 0.46]) {
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.095, 1.76),
      shared.brightGoldMat,
    );
    shaft.position.set(dx, 0.9, 2.82);
    shaft.castShadow = true;
    hullJoltGroup.add(shaft);
  }

  const horse = createLowPolyHorse(shared, true);
  horse.root.position.set(0, 0, horseZ);
  hullJoltGroup.add(horse.root);

  addTautReins(
    hullJoltGroup,
    new THREE.Vector3(-0.2, 1.9, 1.84),
    new THREE.Vector3(-0.18, horse.bridleAnchorY, horseZ + horse.bridleAnchorZ),
    new THREE.Vector3(0.2, 1.9, 1.84),
    new THREE.Vector3(0.18, horse.bridleAnchorY, horseZ + horse.bridleAnchorZ),
    shared.brightGoldMat,
  );

  const wheels: THREE.Group[] = [];
  const wheelSpecs: Array<{ x: number; y: number; z: number; isRear: boolean }> = [
    { x: -1.14, y: 0.51, z: 1.24, isRear: false },
    { x: 1.14, y: 0.51, z: 1.24, isRear: false },
    { x: -1.14, y: 0.66, z: -1.24, isRear: true },
    { x: 1.14, y: 0.66, z: -1.24, isRear: true },
  ];
  for (const spec of wheelSpecs) {
    const wGroup = new THREE.Group();
    wGroup.position.set(spec.x, spec.y, spec.z);

    const tire = new THREE.Mesh(
      spec.isRear ? shared.royalRearTireGeo : shared.royalFrontTireGeo,
      shared.brightGoldMat,
    );
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const hub = new THREE.Mesh(shared.royalHubGeo, shared.royalCrimsonMat);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    const spokeCount = spec.isRear ? 6 : 4;
    const spokeGeo = spec.isRear ? shared.royalRearSpokeGeo : shared.royalFrontSpokeGeo;
    for (let s = 0; s < spokeCount; s++) {
      const spoke = new THREE.Mesh(spokeGeo, shared.goldTrimMat);
      spoke.rotation.x = (s * Math.PI) / spokeCount;
      wGroup.add(spoke);
    }

    hullJoltGroup.add(wGroup);
    wheels.push(wGroup);
  }

  const cargoCoords: Array<[number, number]> = [
    [0.0, -1.32],
    [0.0, -0.78],
    [0.0, -0.24],
    [0.0, 0.3],
    [0.0, 0.84],
  ];
  const cargoSlots: MixedWeaponSlotHolder[] = cargoCoords.map(([cx, cz]) => {
    const slot = createMixedWeaponSlot(mats, 0.74, Math.PI / 2);
    slot.anchor.position.set(cx, 0.99, cz);
    hullJoltGroup.add(slot.anchor);
    return slot;
  });

  const orderBubbleBaseY = 4.62;
  const bubble = createSmartCloudBubbleForConvoy(orderBubbleBaseY, -0.35, true);
  root.add(bubble.sprite);

  return {
    root,
    hullJoltGroup,
    seatSwayGroup,
    wheels,
    steeds: [horse],
    cargoSlots,
    orderBubbleSprite: bubble.sprite,
    orderBubbleCanvas: bubble.canvas,
    orderBubbleTexture: bubble.texture,
    orderBubbleBaseY,
    lastBubbleSignature: '',
    isRoyal: true,
    steedBaseY: 0.96,
  };
}

// ============================================================================
// MILITARY BANNER REPUTATION SYSTEM & TRANSFORMING ROAD (LEVELS 1, 2, 3)
// ============================================================================
interface MilitaryBannerAndRoadRig {
  root: THREE.Group;
  level1Banner: THREE.Group;
  level2Banner: THREE.Group;
  level3Banner: THREE.Group;
  celebrationHalo: THREE.Group;
  dirtRutsGroup: THREE.Group;
  cobblestoneGroup: THREE.Group;
  royalCarpetGroup: THREE.Group;
  sync: (level: MilitaryBannerLevel, celebrationTimer: number, elapsed: number) => void;
}

function createMilitaryBannerAndRoadRig(
  mats: ShopMaterials,
  shared: SharedConvoySystemAssets,
): MilitaryBannerAndRoadRig {
  const root = new THREE.Group();

  const dirtRoadMat = new THREE.MeshStandardMaterial({
    color: 0x9b8568,
    roughness: 0.94,
    metalness: 0.0,
  });
  const roadRutMat = new THREE.MeshStandardMaterial({
    color: 0x7c674c,
    roughness: 0.95,
    metalness: 0.0,
  });
  const cobbleBaseMat = new THREE.MeshStandardMaterial({
    color: 0x7b808a,
    roughness: 0.86,
    metalness: 0.06,
  });
  const cobbleTileMat = new THREE.MeshStandardMaterial({
    color: 0x959ca6,
    roughness: 0.8,
    metalness: 0.08,
  });
  const royalCarpetMat = new THREE.MeshStandardMaterial({
    color: 0x9c1b2b,
    roughness: 0.72,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // Base Road Bed (Z = -34.0..+16.0)
  const roadBed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 50.0), dirtRoadMat);
  roadBed.position.set(ARMY_ROAD_X, -0.02, -9.5);
  roadBed.receiveShadow = true;
  root.add(roadBed);

  // Level 1: Dirt Wheel Ruts
  const dirtRutsGroup = new THREE.Group();
  for (const rx of [-1.04, 1.04]) {
    const rut = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.014, 49.4), roadRutMat);
    rut.position.set(ARMY_ROAD_X + rx, 0.015, -9.5);
    rut.receiveShadow = true;
    dirtRutsGroup.add(rut);
  }
  root.add(dirtRutsGroup);

  // Level 2+: Paved Cobblestone Road (حجر مرصوف)
  const cobblestoneGroup = new THREE.Group();
  cobblestoneGroup.visible = false;
  const cobbleDeck = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.024, 49.4), cobbleBaseMat);
  cobbleDeck.position.set(ARMY_ROAD_X, 0.016, -9.5);
  cobbleDeck.receiveShadow = true;
  cobblestoneGroup.add(cobbleDeck);

  const stoneTileGeo = new THREE.BoxGeometry(1.18, 0.016, 0.92);
  for (let row = 0; row < 38; row++) {
    const z = -28.0 + row * 1.15;
    const stagger = (row % 2) * 0.28 - 0.14;
    for (const colX of [-1.18, 0.0, 1.18]) {
      const tile = new THREE.Mesh(stoneTileGeo, cobbleTileMat);
      tile.position.set(ARMY_ROAD_X + colX + stagger * 0.35, 0.03, z);
      tile.receiveShadow = true;
      cobblestoneGroup.add(tile);
    }
  }
  root.add(cobblestoneGroup);

  // Level 3: Royal Red Carpet with Gold Borders (سجادة حمراء ملكية على مسار البوابة)
  const royalCarpetGroup = new THREE.Group();
  royalCarpetGroup.visible = false;
  const carpetGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 0.018, 28.5),
    shared.brightGoldMat,
  );
  carpetGoldTrim.position.set(ARMY_ROAD_X, 0.038, -6.5);
  royalCarpetGroup.add(carpetGoldTrim);

  const carpetRunner = new THREE.Mesh(
    new THREE.BoxGeometry(2.46, 0.022, 28.2),
    royalCarpetMat,
  );
  carpetRunner.position.set(ARMY_ROAD_X, 0.042, -6.5);
  carpetRunner.receiveShadow = true;
  royalCarpetGroup.add(carpetRunner);
  root.add(royalCarpetGroup);

  // Stone road curbs flanking the road
  const westCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 49.6), mats.hearthStone);
  westCurb.position.set(ARMY_ROAD_X - 2.22, 0.04, -9.5);
  westCurb.receiveShadow = true;
  root.add(westCurb);

  const eastCurbN = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 29.0), mats.hearthStone);
  eastCurbN.position.set(ARMY_ROAD_X + 2.22, 0.04, -20.5);
  root.add(eastCurbN);

  const eastCurbS = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 14.5), mats.hearthStone);
  eastCurbS.position.set(ARMY_ROAD_X + 2.22, 0.04, 7.0);
  root.add(eastCurbS);

  // Prominent Military Banner Flagpole beside the Drive-Thru gate (X = ARMY_ROAD_X - 2.68, Z = -1.65)
  const bannerBasePos = new THREE.Vector3(ARMY_ROAD_X - 2.68, 0, -1.65);

  // Level 1 Banner: Simple rustic timber pole & cloth banner (0..4 convoys)
  const level1Banner = new THREE.Group();
  level1Banner.position.copy(bannerBasePos);
  const pole1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 3.3, 8),
    shared.warmMediumWoodMat,
  );
  pole1.position.y = 1.65;
  pole1.castShadow = true;
  level1Banner.add(pole1);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.15), shared.warmMediumWoodMat);
  cross1.position.set(0.08, 3.05, 0);
  level1Banner.add(cross1);
  const cloth1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.35, 0.92), shared.rusticClothMat);
  cloth1.position.set(0.11, 2.32, 0);
  cloth1.castShadow = true;
  level1Banner.add(cloth1);
  root.add(level1Banner);

  // Level 2 Banner: Ornate Iron-Crested Banner (5..14 convoys)
  const level2Banner = new THREE.Group();
  level2Banner.position.copy(bannerBasePos);
  level2Banner.visible = false;
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.32, 0.66), mats.hearthStone);
  plinth2.position.y = 0.16;
  level2Banner.add(plinth2);
  const pole2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 3.8, 10),
    shared.ironArmorMat,
  );
  pole2.position.y = 1.9;
  pole2.castShadow = true;
  level2Banner.add(pole2);
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.36), shared.ironArmorMat);
  cross2.position.set(0.1, 3.48, 0);
  level2Banner.add(cross2);
  const cloth2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.65, 1.08),
    shared.soldierTunicBlueMat,
  );
  cloth2.position.set(0.13, 2.6, 0);
  cloth2.castShadow = true;
  level2Banner.add(cloth2);
  const ironBorder2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.72, 1.16),
    shared.ironArmorMat,
  );
  ironBorder2.position.set(0.11, 2.6, 0);
  level2Banner.add(ironBorder2);
  const shieldEmblem2 = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    shared.goldTrimMat,
  );
  shieldEmblem2.scale.set(0.35, 1.1, 0.9);
  shieldEmblem2.position.set(0.18, 2.62, 0);
  level2Banner.add(shieldEmblem2);
  root.add(level2Banner);

  // Level 3 Banner: Grand Royal Golden Banner with Crown Finial (15+ convoys)
  const level3Banner = new THREE.Group();
  level3Banner.position.copy(bannerBasePos);
  level3Banner.visible = false;
  const plinth3 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.4, 0.82), shared.brightGoldMat);
  plinth3.position.y = 0.2;
  level3Banner.add(plinth3);
  const pole3 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 4.3, 12),
    shared.brightGoldMat,
  );
  pole3.position.y = 2.15;
  pole3.castShadow = true;
  level3Banner.add(pole3);
  const cross3 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.56), shared.brightGoldMat);
  cross3.position.set(0.12, 3.92, 0);
  level3Banner.add(cross3);
  const goldFrame3 = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 1.98, 1.32),
    shared.brightGoldMat,
  );
  goldFrame3.position.set(0.12, 2.86, 0);
  level3Banner.add(goldFrame3);
  const crimsonCloth3 = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 1.84, 1.18),
    shared.royalCrimsonMat,
  );
  crimsonCloth3.position.set(0.14, 2.86, 0);
  crimsonCloth3.castShadow = true;
  level3Banner.add(crimsonCloth3);
  const royalCrest3 = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    shared.brightGoldMat,
  );
  royalCrest3.scale.set(0.36, 1.15, 0.95);
  royalCrest3.position.set(0.22, 2.88, 0);
  level3Banner.add(royalCrest3);

  const bannerCrownMount = new THREE.Group();
  bannerCrownMount.position.set(0, 4.34, 0);
  bannerCrownMount.scale.setScalar(1.25);
  const fbCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.18, 0.2, 10),
    shared.brightGoldMat,
  );
  bannerCrownMount.add(fbCrown);
  attachWorld1CrownToGroup(bannerCrownMount, [fbCrown]);
  level3Banner.add(bannerCrownMount);
  root.add(level3Banner);

  // Golden Celebration Flash Halo above the Banner (activates when leveling up!)
  const celebrationHalo = new THREE.Group();
  celebrationHalo.position.set(bannerBasePos.x, 4.4, bannerBasePos.z);
  celebrationHalo.visible = false;
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.07, 8, 24),
    shared.flameGoldMat,
  );
  haloRing.rotation.x = Math.PI / 2;
  celebrationHalo.add(haloRing);
  for (let s = 0; s < 6; s++) {
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      shared.flameCoreMat,
    );
    const ang = (s / 6) * Math.PI * 2;
    spark.position.set(Math.cos(ang) * 0.72, 0.15, Math.sin(ang) * 0.72);
    celebrationHalo.add(spark);
  }
  root.add(celebrationHalo);

  const sync = (level: MilitaryBannerLevel, celebrationTimer: number, elapsed: number) => {
    level1Banner.visible = level === 1;
    level2Banner.visible = level === 2;
    level3Banner.visible = level === 3;

    dirtRutsGroup.visible = level === 1;
    cobblestoneGroup.visible = level >= 2;
    royalCarpetGroup.visible = level >= 3;

    if (celebrationTimer > 0) {
      celebrationHalo.visible = true;
      celebrationHalo.rotation.y = elapsed * 3.5;
      const pulse = 1.0 + Math.sin(elapsed * 10) * 0.22;
      celebrationHalo.scale.setScalar(pulse);
    } else {
      celebrationHalo.visible = false;
    }
  };

  return {
    root,
    level1Banner,
    level2Banner,
    level3Banner,
    celebrationHalo,
    dirtRutsGroup,
    cobblestoneGroup,
    royalCarpetGroup,
    sync,
  };
}

// ============================================================================
// 3 HYPE TORCHES STREAK SYSTEM (مشاعل الحماسة الـ 3) & GATE PATIENCE RING
// ============================================================================
interface HypeBrazierVisual {
  group: THREE.Group;
  flameGroup: THREE.Group;
  outerFlame: THREE.Mesh;
  innerFlame: THREE.Mesh;
  sparks: THREE.Mesh[];
}

interface HypeTorchesAndGateRingRig {
  root: THREE.Group;
  braziers: [HypeBrazierVisual, HypeBrazierVisual, HypeBrazierVisual];
  gateRingSprite: THREE.Mesh;
  gateRingCanvas: HTMLCanvasElement;
  gateRingTexture: THREE.CanvasTexture;
  lastRingStep: number;
  sync: (
    ad: ArmyDriveThruState,
    waitingCart: ArmyCartOrder | null,
    elapsed: number,
  ) => void;
}

function createHypeTorchesAndGateRingRig(
  shared: SharedConvoySystemAssets,
): HypeTorchesAndGateRingRig {
  const root = new THREE.Group();

  // 3 Stone Braziers (مشاعل حجرية) positioned clearly beside the Drive-Thru gate
  const brazierZs: [number, number, number] = [-5.3, -4.0, -2.7];
  const flameOuterGeo = new THREE.ConeGeometry(0.24, 0.62, 7);
  const flameInnerGeo = new THREE.ConeGeometry(0.14, 0.44, 6);
  const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);

  const braziers = brazierZs.map((bz) => {
    const group = new THREE.Group();
    group.position.set(ARMY_ROAD_X - 2.55, 0, bz);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.24, 8),
      shared.brazierStoneMat,
    );
    base.position.y = 0.12;
    base.castShadow = true;
    group.add(base);

    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.68, 8),
      shared.brazierStoneMat,
    );
    column.position.y = 0.54;
    column.castShadow = true;
    group.add(column);

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.18, 0.28, 8),
      shared.brazierStoneMat,
    );
    bowl.position.y = 0.98;
    bowl.castShadow = true;
    group.add(bowl);

    const goldRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.035, 6, 12),
      shared.goldTrimMat,
    );
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 1.11;
    group.add(goldRim);

    const coals = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.25, 0.08, 8),
      shared.brazierCoalMat,
    );
    coals.position.y = 1.1;
    group.add(coals);

    // Living Fire & Sparks Group (starts unlit = invisible)
    const flameGroup = new THREE.Group();
    flameGroup.position.y = 1.14;
    flameGroup.visible = false;

    const outerFlame = new THREE.Mesh(flameOuterGeo, shared.flameOrangeMat);
    outerFlame.position.y = 0.28;
    flameGroup.add(outerFlame);

    const innerFlame = new THREE.Mesh(flameInnerGeo, shared.flameCoreMat);
    innerFlame.position.y = 0.22;
    flameGroup.add(innerFlame);

    const sparks: THREE.Mesh[] = [];
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(sparkGeo, shared.flameCoreMat);
      flameGroup.add(sp);
      sparks.push(sp);
    }

    group.add(flameGroup);
    root.add(group);
    return { group, flameGroup, outerFlame, innerFlame, sparks };
  }) as unknown as [HypeBrazierVisual, HypeBrazierVisual, HypeBrazierVisual];

  // Subtle Ground Gate Patience Ring around the Drive-Thru gate bay (zero countdown numbers!)
  const gateRingCanvas = document.createElement('canvas');
  gateRingCanvas.width = 256;
  gateRingCanvas.height = 256;
  const gateRingTexture = new THREE.CanvasTexture(gateRingCanvas);
  gateRingTexture.colorSpace = THREE.SRGBColorSpace;

  const gateRingMat = new THREE.MeshBasicMaterial({
    map: gateRingTexture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const gateRingGeo = new THREE.PlaneGeometry(3.8, 3.8);
  gateRingGeo.rotateX(-Math.PI / 2);
  const gateRingSprite = new THREE.Mesh(gateRingGeo, gateRingMat);
  gateRingSprite.position.set(ARMY_ROAD_X, 0.055, -3.0);
  gateRingSprite.visible = false;
  root.add(gateRingSprite);

  const drawGatePatienceRing = (remainingRatio: number) => {
    const ctx = gateRingCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;
    const r = 112;

    // Soft translucent track ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.stroke();

    // Smoothly depleting arc (shifts from emerald/gold to warm amber -> coral)
    const clamped = Math.max(0.01, Math.min(1, remainingRatio));
    const startAngle = -Math.PI * 0.5;
    const endAngle = startAngle + Math.PI * 2 * clamped;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.lineCap = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle =
      clamped > 0.45 ? '#F59E0B' : clamped > 0.2 ? '#FB923C' : '#EF4444';
    ctx.stroke();

    gateRingTexture.needsUpdate = true;
  };

  let lastRingStep = -1;

  const sync = (
    ad: ArmyDriveThruState,
    waitingCart: ArmyCartOrder | null,
    elapsed: number,
  ) => {
    const goldenBlaze = ad.hypeGoldenBlazeTimer > 0;
    const litCount = goldenBlaze ? 3 : ad.hypeTorchesLit;

    for (let i = 0; i < 3; i++) {
      const b = braziers[i];
      const isLit = i < litCount;
      b.flameGroup.visible = isLit;
      if (isLit) {
        b.outerFlame.material = goldenBlaze ? shared.flameGoldMat : shared.flameOrangeMat;
        const flicker = 1.0 + Math.sin(elapsed * 13 + i * 2.1) * 0.14;
        const sway = Math.cos(elapsed * 9 + i * 1.7) * 0.08;
        b.outerFlame.scale.set(1.0, flicker, 1.0);
        b.outerFlame.rotation.z = sway;
        b.innerFlame.scale.set(1.0, 0.95 + Math.cos(elapsed * 16 + i) * 0.15, 1.0);

        for (let s = 0; s < b.sparks.length; s++) {
          const sp = b.sparks[s];
          const phase = ((elapsed * 1.8 + s * 0.33 + i * 0.21) % 1 + 1) % 1;
          sp.position.set(
            Math.sin(elapsed * 6 + s * 2.1) * 0.12,
            0.35 + phase * 0.65,
            Math.cos(elapsed * 5 + s * 1.7) * 0.12,
          );
          sp.scale.setScalar(Math.max(0.1, 1.0 - phase * 0.85));
        }
      }
    }

    // Update Gate Patience Ring around the waiting convoy at the window
    if (waitingCart && waitingCart.phase === 'waiting') {
      gateRingSprite.visible = true;
      const dur = Math.max(1, waitingCart.patienceDuration || 45);
      const remRatio = Math.max(0, 1 - (waitingCart.patienceTimer || 0) / dur);
      const step = Math.round(remRatio * 60);
      if (step !== lastRingStep) {
        lastRingStep = step;
        drawGatePatienceRing(remRatio);
      }
    } else {
      gateRingSprite.visible = false;
      lastRingStep = -1;
    }
  };

  return {
    root,
    braziers,
    gateRingSprite,
    gateRingCanvas,
    gateRingTexture,
    lastRingStep,
    sync,
  };
}

// ============================================================================
// MULTI-VARIANT CONVOY POOL SLOT (HOLDS ALL 4 CONVOY TYPES PER QUEUE SLOT)
// ============================================================================
interface FourTypeConvoyPoolSlot {
  byType: Record<ArmyConvoyType, PooledConvoyVariantVisual>;
}

export interface ArmyDriveThruSystemRig {
  root: THREE.Group;
  cashPile: CashPileRig;
  syncFromState: (built: boolean, ad: ArmyDriveThruState, elapsed: number) => void;
}

export function createArmyDriveThruSystemRig(
  mats: ShopMaterials,
  createCashPileAt: (x: number, z: number) => CashPileRig,
): ArmyDriveThruSystemRig {
  const root = new THREE.Group();
  root.name = 'army_drive_thru_rig';
  root.visible = false;

  const shared = createSharedConvoySystemAssets();

  // 1. Military Banner Reputation System + Transforming Road (Dirt -> Cobblestone -> Royal Red Carpet)
  const bannerAndRoad = createMilitaryBannerAndRoadRig(mats, shared);
  root.add(bannerAndRoad.root);

  // 2. 3 Hype Torches Streak Braziers + Gate Patience Ground Ring
  const hypeTorches = createHypeTorchesAndGateRingRig(shared);
  root.add(hypeTorches.root);

  // Stop-line gilded sandstone apron right beside the Drive-Thru delivery window (Z = -1.0)
  const stopLine = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.022, 0.24),
    shared.goldTrimMat,
  );
  stopLine.position.set(ARMY_ROAD_X, 0.048, -1.0);
  root.add(stopLine);

  // Exterior military awning & crest above the Hall 2 West Wall Drive-Thru window
  const creamStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead4,
    roughness: 0.78,
    metalness: 0.02,
  });
  const awningGroup = new THREE.Group();
  awningGroup.position.set(ARMY_WINDOW_CENTER.x - 0.85, 2.74, ARMY_WINDOW_CENTER.z);
  const stripeCount = 7;
  const stripeDepth = 3.65 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.12, stripeDepth - 0.01),
      i % 2 === 0 ? shared.royalCrimsonMat : creamStripeMat,
    );
    slat.position.set(0, 0, -1.825 + stripeDepth * (i + 0.5));
    slat.rotation.z = 0.24;
    slat.castShadow = true;
    awningGroup.add(slat);
  }
  for (const bz of [-1.62, 1.62]) {
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.09, 0.09),
      shared.ironArmorMat,
    );
    bracket.position.set(0.25, -0.34, bz);
    bracket.rotation.z = -0.45;
    awningGroup.add(bracket);
  }
  root.add(awningGroup);

  // 3. Interior Drive-Thru Service Counter (inside Hall 2 at X = -34.25, Z = -3.0)
  const counterGroup = new THREE.Group();
  counterGroup.position.set(ARMY_COUNTER_POS.x, 0, ARMY_COUNTER_POS.z);

  const counterRug = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.016, 4.1),
    new THREE.MeshStandardMaterial({
      color: 0x7f2630,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  counterRug.position.set(0.45, 0.02, 0);
  counterRug.receiveShadow = true;
  counterGroup.add(counterRug);

  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.94, 3.2), mats.wood);
  counterBody.position.y = 0.47;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  counterGroup.add(counterBody);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 3.36), mats.darkWood);
  counterTop.position.y = 1.0;
  counterTop.castShadow = true;
  counterGroup.add(counterTop);

  const counterTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.055, 3.4),
    shared.goldTrimMat,
  );
  counterTrim.position.y = 0.92;
  counterGroup.add(counterTrim);

  const ledger = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.06, 0.48),
    shared.royalCrimsonMat,
  );
  ledger.position.set(0.06, 1.09, 0.85);
  ledger.rotation.y = 0.12;
  counterGroup.add(ledger);

  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    shared.goldTrimMat,
  );
  bell.position.set(0.08, 1.06, -0.95);
  counterGroup.add(bell);
  root.add(counterGroup);

  // 4. Military Supply Rack (inside Hall 2 at X = -34.05, Z = -6.0, capacity 6 -> 10)
  const supplyRackGroup = new THREE.Group();
  supplyRackGroup.position.set(ARMY_SUPPLY_RACK_POS.x, 0, ARMY_SUPPLY_RACK_POS.z);

  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 2.24), mats.darkWood);
  rackBase.position.y = 0.12;
  rackBase.castShadow = true;
  rackBase.receiveShadow = true;
  supplyRackGroup.add(rackBase);

  const rackTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.06, 2.3),
    shared.goldTrimMat,
  );
  rackTrim.position.y = 0.25;
  supplyRackGroup.add(rackTrim);

  const rackBackPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.65, 2.16),
    shared.ironArmorMat,
  );
  rackBackPanel.position.set(-0.48, 0.96, 0);
  rackBackPanel.castShadow = true;
  supplyRackGroup.add(rackBackPanel);

  const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 2.14), mats.wood);
  lowerShelf.position.set(0.02, 0.68, 0);
  lowerShelf.castShadow = true;
  supplyRackGroup.add(lowerShelf);

  const upperTierGroup = new THREE.Group();
  upperTierGroup.visible = false;
  const upperBackExt = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.72, 2.16),
    shared.ironArmorMat,
  );
  upperBackExt.position.set(-0.48, 2.02, 0);
  upperTierGroup.add(upperBackExt);
  const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 2.14), mats.darkWood);
  upperShelf.position.set(-0.04, 1.56, 0);
  upperShelf.castShadow = true;
  upperTierGroup.add(upperShelf);
  const upperGoldBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.05, 2.2),
    shared.goldTrimMat,
  );
  upperGoldBar.position.set(-0.04, 1.62, 0);
  upperTierGroup.add(upperGoldBar);
  supplyRackGroup.add(upperTierGroup);

  const supplySlotCoords: Array<[number, number, number]> = [
    [0.24, 1.02, -0.72],
    [0.24, 1.02, 0.0],
    [0.24, 1.02, 0.72],
    [-0.16, 1.02, -0.72],
    [-0.16, 1.02, 0.0],
    [-0.16, 1.02, 0.72],
    [0.02, 1.88, -0.78],
    [0.02, 1.88, -0.26],
    [0.02, 1.88, 0.26],
    [0.02, 1.88, 0.78],
  ];
  const supplySlots: MixedWeaponSlotHolder[] = supplySlotCoords.map(([sx, sy, sz]) => {
    const slot = createMixedWeaponSlot(mats, 0.62, Math.PI / 2);
    slot.anchor.position.set(sx, sy, sz);
    supplyRackGroup.add(slot.anchor);
    return slot;
  });

  root.add(supplyRackGroup);

  // 5. Drive-Thru Cash Pile (just south of the counter)
  const cashPile = createCashPileAt(ARMY_CASH_PILE_POS.x, ARMY_CASH_PILE_POS.z);
  root.add(cashPile.group);

  // 6. Pool of 4 Multi-Variant Convoy Slots (each slot supports all 4 Convoy Types!)
  const convoyTypes: ArmyConvoyType[] = [
    'donkey_rider',
    'standard_chariot',
    'long_battalion',
    'royal_chariot',
  ];
  const convoyPool: FourTypeConvoyPoolSlot[] = [];
  for (let i = 0; i < ARMY_MAX_QUEUE + 1; i++) {
    const donkey = createDonkeyRiderConvoyVisual(mats, shared);
    const standard = createStandardChariotConvoyVisual(mats, shared);
    const battalion = createLongBattalionChariotVisual(mats, shared);
    const royal = createRoyalKingCarriageVisual(mats, shared);
    root.add(donkey.root);
    root.add(standard.root);
    root.add(battalion.root);
    root.add(royal.root);
    convoyPool.push({
      byType: {
        donkey_rider: donkey,
        standard_chariot: standard,
        long_battalion: battalion,
        royal_chariot: royal,
      },
    });
  }

  const syncFromState = (built: boolean, ad: ArmyDriveThruState, elapsed: number) => {
    root.visible = built;
    if (!built) return;

    // 1. Sync Military Banner Level (1, 2, 3) & Transforming Road Surface
    bannerAndRoad.sync(ad.bannerLevel ?? 1, ad.bannerCelebrationTimer ?? 0, elapsed);

    // 2. Sync Military Supply Rack visual tier + 10 weapon slots
    upperTierGroup.visible = ad.supplyRackLevel >= 2;
    for (let i = 0; i < supplySlots.length; i++) {
      const wid = i < ad.supplyStock.length ? ad.supplyStock[i] : null;
      setMixedWeaponSlotValue(supplySlots[i], wid);
    }

    // 3. Find waiting front convoy for the Gate Patience Ring & Hype Torches
    const waitingFrontCart =
      ad.carts.find((c) => c.phase === 'waiting' && c.queueIndex === 0) ?? null;
    hypeTorches.sync(ad, waitingFrontCart, elapsed);

    // 4. Sync pooled 4-Type Convoys
    const snapRev = getWeaponSnapshotRevision();
    for (let i = 0; i < convoyPool.length; i++) {
      const slot = convoyPool[i];
      const cart = ad.carts[i];
      if (!cart) {
        for (const t of convoyTypes) {
          slot.byType[t].root.visible = false;
        }
        continue;
      }

      const cType: ArmyConvoyType =
        cart.convoyType ?? (cart.tier === 'royal' ? 'royal_chariot' : 'standard_chariot');
      for (const t of convoyTypes) {
        slot.byType[t].root.visible = t === cType;
      }

      const vis = slot.byType[cType];
      vis.root.position.set(ARMY_ROAD_X, 0, cart.posZ);

      // Tactile delivery recoil jolt when a weapon arcs into the convoy
      const jolt = cart.deliveryJoltTimer ?? 0;
      if (jolt > 0) {
        const bounce = Math.sin((jolt / 0.28) * Math.PI);
        vis.hullJoltGroup.position.y = -bounce * 0.07;
        vis.hullJoltGroup.scale.set(1 + bounce * 0.035, 1 - bounce * 0.045, 1 + bounce * 0.025);
      } else {
        vis.hullJoltGroup.position.y = 0;
        vis.hullJoltGroup.scale.set(1, 1, 1);
      }

      // Synchronized lightweight seated soldier sway/bob (0 AnimationMixers!)
      const isMoving = cart.phase === 'entering' || cart.phase === 'leaving';
      const swayFreq = isMoving ? 8.5 : 2.4;
      const swayAmpY = isMoving ? 0.028 : 0.01;
      const swayAmpRot = isMoving ? 0.024 : 0.008;
      vis.seatSwayGroup.position.y = Math.sin(elapsed * swayFreq + i * 1.3) * swayAmpY;
      vis.seatSwayGroup.rotation.z = Math.cos(elapsed * (swayFreq * 0.7) + i) * swayAmpRot;

      for (const w of vis.wheels) {
        w.rotation.x = cart.wheelAngle;
      }

      for (let s = 0; s < vis.steeds.length; s++) {
        animateSteedRig(
          vis.steeds[s],
          cart.wheelAngle,
          isMoving,
          elapsed,
          i * 1.9 + s * 1.1,
          vis.steedBaseY,
        );
      }

      // Fill visible cargo weapons down the center aisle / saddlebags as units are delivered
      const deliveredWeaponsList: TycoonWeaponId[] = [];
      if (Array.isArray(cart.items) && cart.items.length > 0) {
        for (const it of cart.items) {
          for (let d = 0; d < it.deliveredQty; d++) {
            deliveredWeaponsList.push(it.weaponId);
          }
        }
      } else {
        for (let d = 0; d < cart.deliveredQty; d++) {
          deliveredWeaponsList.push(cart.weaponId);
        }
      }
      for (let s = 0; s < vis.cargoSlots.length; s++) {
        setMixedWeaponSlotValue(
          vis.cargoSlots[s],
          s < deliveredWeaponsList.length ? deliveredWeaponsList[s] : null,
        );
      }

      // Smart Expandable White Thought-Cloud with Circular Progress Rings & Green Checkmarks (✓)
      const showBubble = cart.phase === 'waiting' && cart.queueIndex === 0;
      vis.orderBubbleSprite.visible = showBubble;
      if (showBubble) {
        const itemsList =
          Array.isArray(cart.items) && cart.items.length > 0
            ? cart.items
            : [
                {
                  weaponId: cart.weaponId,
                  requestedQty: cart.requestedQty,
                  deliveredQty: cart.deliveredQty,
                },
              ];
        const sig = `${snapRev}:${vis.isRoyal ? 'R' : 'S'}:${itemsList
          .map((it) => `${it.weaponId}_${it.deliveredQty}_${it.requestedQty}`)
          .join('|')}`;

        if (sig !== vis.lastBubbleSignature) {
          vis.lastBubbleSignature = sig;
          drawSmartConvoyOrderCloudCanvas(vis.orderBubbleCanvas, itemsList, {
            royalBorder: vis.isRoyal,
          });
          vis.orderBubbleTexture.needsUpdate = true;

          // Horizontally expand sprite scale when 2 or 3 weapon types are requested side-by-side
          const itemCount = Math.max(1, Math.min(3, itemsList.length));
          const scaleX = itemCount === 1 ? 2.04 : itemCount === 2 ? 3.28 : 4.32;
          const scaleY = 2.04;
          vis.orderBubbleSprite.scale.set(scaleX, scaleY, 1);
        }
        vis.orderBubbleSprite.position.y =
          vis.orderBubbleBaseY + Math.sin(elapsed * 2.6) * 0.08;
      }
    }
  };

  return {
    root,
    cashPile,
    syncFromState,
  };
}
