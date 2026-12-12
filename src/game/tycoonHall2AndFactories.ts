import * as THREE from 'three';
import { createWeaponMeshById, ShopMaterials } from './models';
import { createWallDecorativeShieldMesh } from './weaponModels';
import { FactoryLevel } from './tycoon';
import {
  CASHIER_2_CASH_PILE_POS,
  TycoonWeaponId,
  WeaponLineConfig,
} from './weaponCatalog';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import {
  createCustomerSandFloorTexture,
  createWorkZoneTileTexture,
} from './unifiedCounterModels';
import type { CashPileRig, MechanicalArmRig, WoodenSwordFactoryRig } from './tycoonFactoryModels';
import {
  alignWeaponMeshFlushOnSurface,
  getWeaponShelfPresentation,
} from './world1AssetRegistry';

import {
  ArcaneLightningRig,
  createArcaneLightningRig,
  FactoryVfxManager,
  updateArcaneLightningRig,
} from './factoryVfxSystem';

export interface ThemedFactoryExtraAnim {
  themeKind: WeaponLineConfig['themeKind'];
  emberMat?: THREE.MeshStandardMaterial;
  forgeLight?: THREE.PointLight;
  flameMeshes?: THREE.Mesh[];
  chimneyTopLocal?: THREE.Vector3;
  hearthFrontLocal?: THREE.Vector3;
  smokeTimer?: number;
  emberTimer?: number;
  stampingHead?: THREE.Group;
  pressFlywheel?: THREE.Mesh;
  pressFlashMesh?: THREE.Mesh;
  pressPrevPhase?: number;
  pressRecoil?: number;
  grindingWheel?: THREE.Mesh;
  grindSparkTimer?: number;
  pulleyWheels?: THREE.Mesh[];
  bowStringLines?: THREE.Line[];
  bowFlexLimbs?: THREE.Mesh[];
  arcaneOrb?: THREE.Mesh;
  arcaneLightning?: ArcaneLightningRig;
  arcaneMoteTimer?: number;
  sawBlade?: THREE.Mesh;
  sawdustTimer?: number;
}

export interface MechanicalDualLineRig {
  root: THREE.Group;
  mechanicalGears: THREE.Mesh[];
  dualBeltTextures: THREE.CanvasTexture[];
  dualRollers: THREE.Mesh[];
  lane1WeaponMesh: THREE.Group;
  lane2WeaponMesh: THREE.Group;
  factoryX: number;
  machineZ: number;
  collectionZ: number;
}

export interface ExtendedWeaponFactoryRig extends WoodenSwordFactoryRig {
  weaponId: TycoonWeaponId;
  themeExtra?: ThemedFactoryExtraAnim;
}

export interface WeaponDisplayRackRig {
  weaponId: TycoonWeaponId;
  root: THREE.Group;
  slots: THREE.Group[];
  slotPads: THREE.Mesh[];
  upperTierShelf?: THREE.Group;
  worldPos: { x: number; z: number };
  standSpot: { x: number; z: number };
  lastCount: number;
  lastCapacity: number;
}

export interface Hall2RoyalWingRig {
  root: THREE.Group;
  cashier2CounterGroup: THREE.Group;
  cashPile2: CashPileRig;
  setArmyDriveThruOpen: (open: boolean) => void;
}

function createThemedConveyorBeltTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 12, 256);
    ctx.fillRect(116, 0, 12, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(12, y, 104, 6);
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(64, y + 26);
      ctx.lineTo(44, y + 11);
      ctx.lineTo(54, y + 11);
      ctx.lineTo(64, y + 19);
      ctx.lineTo(74, y + 11);
      ctx.lineTo(84, y + 11);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  return tex;
}

function createMechanicalToothedGearMesh(
  radius: number,
  thickness: number,
  gearMat: THREE.Material,
  hubMat: THREE.Material,
): THREE.Mesh {
  const gear = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, thickness, 12),
    gearMat,
  );
  gear.castShadow = true;
  const toothGeo = new THREE.BoxGeometry(radius * 0.34, thickness * 1.04, radius * 2.34);
  for (let i = 0; i < 6; i++) {
    const tooth = new THREE.Mesh(toothGeo, gearMat);
    tooth.rotation.y = (i * Math.PI) / 6;
    gear.add(tooth);
  }
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, thickness * 1.38, 10),
    hubMat,
  );
  gear.add(hub);
  return gear;
}

export const DUAL_CONVEYOR_LANE_OFFSET_X = 0.44;

/**
 * Evaluates a clean straight forward point along one of the two parallel front
 * conveyor belts of a Mechanical Dual-Line Factory (side = -1 left lane, +1 right lane).
 */
export function getDualConveyorPathPoint(
  side: -1 | 1,
  progress01: number,
  factoryX: number,
  machineZ: number,
  collectionZ: number,
): { x: number; y: number; z: number; yaw: number } {
  const t = Math.max(0, Math.min(1, progress01));
  const laneX = factoryX + side * DUAL_CONVEYOR_LANE_OFFSET_X;
  const startZ = machineZ + 0.78;
  const endZ = collectionZ - 0.34;
  return {
    x: laneX,
    y: 0.52,
    z: THREE.MathUtils.lerp(startZ, endZ, t),
    yaw: 0,
  };
}

/**
 * Builds the Mechanical Dual-Line Factory 3D upgrade (activated live without refresh):
 * replaces the single center belt with TWO sleek, straight, parallel front conveyor belts
 * feeding directly into the widened front output platform, plus compact brushed-steel
 * dual drive gears and twin front output chutes (zero U-shaped side wraps, zero garish gold).
 */
export function createMechanicalDualLineAssembly(options: {
  weaponId: TycoonWeaponId;
  factoryX: number;
  machineZ: number;
  collectionZ: number;
  badgeColorCss: string;
  accentMat: THREE.Material;
  darkMetalMat: THREE.Material;
  glowMat: THREE.Material;
  mats: ShopMaterials;
}): MechanicalDualLineRig {
  const {
    weaponId,
    factoryX,
    machineZ,
    collectionZ,
    badgeColorCss,
    darkMetalMat,
    mats,
  } = options;

  const root = new THREE.Group();
  root.visible = false;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.78,
  });
  const slateFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.44,
    metalness: 0.58,
  });

  const beltStartZ = machineZ + 0.76;
  const beltEndZ = collectionZ - 0.52;
  const beltLen = Math.max(1.06, beltEndZ - beltStartZ);
  const beltMidZ = (beltStartZ + beltEndZ) * 0.5;

  const mechanicalGears: THREE.Mesh[] = [];
  const dualBeltTextures: THREE.CanvasTexture[] = [];
  const dualRollers: THREE.Mesh[] = [];

  // 1. Sleek Twin Parallel Straight Front Conveyor Belts (-0.44 and +0.44)
  for (const side of [-1, 1] as const) {
    const laneX = factoryX + side * DUAL_CONVEYOR_LANE_OFFSET_X;

    // Front brushed-steel twin chute collar
    const chuteArch = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.52, 0.24),
      slateFrameMat,
    );
    chuteArch.position.set(laneX, 0.56, machineZ + 0.76);
    chuteArch.castShadow = true;
    root.add(chuteArch);

    const chuteRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.06, 0.28),
      steelMat,
    );
    chuteRim.position.set(laneX, 0.82, machineZ + 0.76);
    root.add(chuteRim);

    const chuteDark = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.36, 0.26),
      new THREE.MeshBasicMaterial({ color: 0x090d16 }),
    );
    chuteDark.position.set(laneX, 0.52, machineZ + 0.78);
    root.add(chuteDark);

    // Compact straight belt bed
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.22, beltLen + 0.06),
      slateFrameMat,
    );
    bed.position.set(laneX, 0.29, beltMidZ);
    bed.castShadow = true;
    bed.receiveShadow = true;
    root.add(bed);

    // Pedestal legs anchoring each straight lane cleanly to the floor
    for (const lz of [beltStartZ + 0.25, beltEndZ - 0.16]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.12), darkMetalMat);
      leg.position.set(laneX, 0.1, lz);
      root.add(leg);
    }

    // Brushed steel side rails
    for (const rx of [-0.31, 0.31]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.095, beltLen + 0.08),
        steelMat,
      );
      rail.position.set(laneX + rx, 0.44, beltMidZ);
      root.add(rail);
    }

    // Scrolling chevron belt strip
    const beltTex = createThemedConveyorBeltTexture(badgeColorCss);
    beltTex.repeat.set(1, 2.1);
    dualBeltTextures.push(beltTex);
    const beltSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, beltLen),
      new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.66, metalness: 0.15 }),
    );
    beltSurface.rotation.x = -Math.PI / 2;
    beltSurface.position.set(laneX, 0.415, beltMidZ);
    root.add(beltSurface);

    // Rotating front & rear steel rollers
    for (const rz of [beltStartZ + 0.08, beltMidZ, beltEndZ - 0.06]) {
      const roller = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.58, 10),
        steelMat,
      );
      roller.rotation.z = Math.PI / 2;
      roller.position.set(laneX, 0.39, rz);
      root.add(roller);
      dualRollers.push(roller);
    }

    // Compact brushed-steel side drive gear on each flank of the straight dual bridge
    const sideGear = createMechanicalToothedGearMesh(0.24, 0.08, steelMat, slateFrameMat);
    sideGear.rotation.z = Math.PI / 2;
    sideGear.position.set(factoryX + side * 0.88, 0.42, beltStartZ + 0.22);
    root.add(sideGear);
    mechanicalGears.push(sideGear);
  }

  // Sleek steel tie-bar linking the two parallel lanes
  const bridgeTie = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.08, 0.18),
    steelMat,
  );
  bridgeTie.position.set(factoryX, 0.26, beltMidZ);
  root.add(bridgeTie);

  // 2. Two independent weapon meshes gliding straight forward on Lane 1 & Lane 2
  const lane1WeaponMesh = createWeaponMeshById(weaponId, mats, 1);
  lane1WeaponMesh.scale.setScalar(0.68);
  lane1WeaponMesh.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  lane1WeaponMesh.visible = false;
  root.add(lane1WeaponMesh);

  const lane2WeaponMesh = createWeaponMeshById(weaponId, mats, 1);
  lane2WeaponMesh.scale.setScalar(0.68);
  lane2WeaponMesh.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  lane2WeaponMesh.visible = false;
  root.add(lane2WeaponMesh);

  return {
    root,
    mechanicalGears,
    dualBeltTextures,
    dualRollers,
    lane1WeaponMesh,
    lane2WeaponMesh,
    factoryX,
    machineZ,
    collectionZ,
  };
}

function createThemedMaxBadge(mats: ShopMaterials): THREE.Sprite {
  void mats;
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(8, 8, 176, 68, 20);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAX', 96, 44);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  sprite.scale.set(1.15, 0.5, 1);
  sprite.renderOrder = 25;
  sprite.visible = false;
  return sprite;
}

function createCompactMechanicalArm(
  weaponId: TycoonWeaponId,
  accentMat: THREE.Material,
  darkMat: THREE.Material,
  mats: ShopMaterials,
): MechanicalArmRig {
  const root = new THREE.Group();

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.34, 10), darkMat);
  ped.position.y = 0.17;
  ped.castShadow = true;
  root.add(ped);

  const turretPivot = new THREE.Group();
  turretPivot.position.y = 0.36;
  root.add(turretPivot);

  const turretCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 10), accentMat);
  turretCap.position.y = 0.08;
  turretPivot.add(turretCap);

  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(0, 0.16, 0);
  turretPivot.add(shoulderPivot);

  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.12), accentMat);
  upperArm.position.y = 0.36;
  upperArm.castShadow = true;
  shoulderPivot.add(upperArm);

  const elbowPivot = new THREE.Group();
  elbowPivot.position.y = 0.72;
  shoulderPivot.add(elbowPivot);

  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mats.brass);
  elbowPivot.add(elbowJoint);

  const foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.64, 0.1), darkMat);
  foreArm.position.y = 0.32;
  foreArm.castShadow = true;
  elbowPivot.add(foreArm);

  const wristPivot = new THREE.Group();
  wristPivot.position.y = 0.64;
  elbowPivot.add(wristPivot);

  const clawGeo = new THREE.BoxGeometry(0.04, 0.18, 0.08);
  const clawLeft = new THREE.Mesh(clawGeo, mats.brass);
  clawLeft.position.set(-0.07, 0.1, 0);
  wristPivot.add(clawLeft);

  const clawRight = new THREE.Mesh(clawGeo, mats.brass);
  clawRight.position.set(0.07, 0.1, 0);
  wristPivot.add(clawRight);

  const heldSword = createWeaponMeshById(weaponId, mats, 1);
  heldSword.scale.setScalar(0.75);
  heldSword.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  heldSword.position.set(0, 0.14, 0);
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
    currentTurretY: 0.48,
    currentShoulderX: -0.35,
    currentElbowX: 1.05,
    currentWristX: 0.35,
    currentClawOpen: 0.12,
  };
}

/**
 * Builds Factories #2..#6 with truly distinct architectural silhouettes & authentic craft identities
 * (zero repetitive yellow/gold roofs), straight single conveyor belt -> straight parallel dual belts,
 * and rich live VFX hooks (forge fire/smoke, shield press impact sparks, spear honing wheel,
 * bow animated strings, and Arcane Reactor floating glowing blue sphere + dynamic lightning arcs).
 */
export function createThemedWeaponFactoryRig(
  config: WeaponLineConfig,
  mats: ShopMaterials,
): ExtendedWeaponFactoryRig {
  const root = new THREE.Group();
  root.visible = false;

  const fx = config.factoryX;
  const machineZ = config.machineZ;
  const collectionZ = config.collectionZ;
  const compactScale = SHOP_LAYOUT.factories[config.weaponId].footprintScale;
  const beltStartZ = machineZ + 0.78;
  const beltEndZ = collectionZ - 0.52;
  const beltMidZ = (beltStartZ + beltEndZ) * 0.5;
  const beltLen = Math.max(1.06, beltEndZ - beltStartZ);

  // Refined material palette: obsidian slate, brushed silver steel, dark walnut, masonry stone — NO generic yellow roofs!
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e2633,
    roughness: 0.42,
    metalness: 0.48,
  });
  const slateStoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.82,
    metalness: 0.08,
  });
  const darkMasonryMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.88,
    metalness: 0.05,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xc4cedb,
    roughness: 0.24,
    metalness: 0.86,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x2d3748,
    roughness: 0.36,
    metalness: 0.74,
  });
  const darkWalnutMat = new THREE.MeshStandardMaterial({
    color: 0x432a1c,
    roughness: 0.52,
    metalness: 0.06,
  });
  const warmIronMat = new THREE.MeshStandardMaterial({
    color: 0x222936,
    roughness: 0.48,
    metalness: 0.68,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: config.glowHex,
    emissive: config.glowHex,
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });

  // Compact Base machine group hugging back wall cleanly
  const machineGroup = new THREE.Group();
  machineGroup.position.set(fx, 0, machineZ);
  machineGroup.scale.setScalar(compactScale);
  root.add(machineGroup);

  // Clean chamfered stone/obsidian foundation plinth
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.62, 0.22, 2.2),
    config.hall === 2 ? obsidianMat : slateStoneMat,
  );
  basePlinth.position.y = 0.11;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  machineGroup.add(basePlinth);

  const plinthLip = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.06, 2.08),
    config.hall === 2 ? brushedSteelMat : gunmetalMat,
  );
  plinthLip.position.y = 0.24;
  machineGroup.add(plinthLip);

  // Common contract animated parts (customized per factory below)
  const furnaceGlowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), glowMat);
  furnaceGlowMesh.visible = false;
  machineGroup.add(furnaceGlowMesh);

  const pressRamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), gunmetalMat);
  pressRamMesh.visible = false;
  machineGroup.add(pressRamMesh);

  const rotatingGears: THREE.Mesh[] = [];
  const themeExtra: ThemedFactoryExtraAnim = { themeKind: config.themeKind };

  // =========================================================================
  // DISTINCT ARCHITECTURAL BUILD PER FACTORY (#2 .. #6)
  // =========================================================================
  if (config.themeKind === 'iron_forge') {
    // FACTORY #2: GLOWING STONE BLACKSMITH FORGE + FIERY MOUTH + CHIMNEY + SIDE ANVIL
    const hearthBody = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.48, 1.62), darkMasonryMat);
    hearthBody.position.set(-0.26, 0.96, -0.06);
    hearthBody.castShadow = true;
    hearthBody.receiveShadow = true;
    machineGroup.add(hearthBody);

    // Individual stacked stone arch voussoirs & iron reinforcement straps
    for (const sy of [0.56, 1.18, 1.68]) {
      const ironBand = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.7), warmIronMat);
      ironBand.position.set(-0.26, sy, -0.06);
      machineGroup.add(ironBand);
    }
    const stoneHood = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 1.14, 0.68, 4), slateStoneMat);
    stoneHood.rotation.y = Math.PI / 4;
    stoneHood.position.set(-0.26, 2.02, -0.08);
    stoneHood.castShadow = true;
    machineGroup.add(stoneHood);

    // Tall tapered stone & riveted iron chimney stack
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.55, 8), darkMasonryMat);
    chimney.position.set(-0.56, 2.95, -0.34);
    chimney.castShadow = true;
    machineGroup.add(chimney);

    const chimneyCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 8), warmIronMat);
    chimneyCollar.position.set(-0.56, 3.65, -0.34);
    machineGroup.add(chimneyCollar);

    const chimneyRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 8), new THREE.MeshBasicMaterial({ color: 0x111827 }));
    chimneyRim.position.set(-0.56, 3.74, -0.34);
    machineGroup.add(chimneyRim);

    // Deep recessed fiery furnace mouth facing front (+Z)
    const mouthFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.88, 0.26), warmIronMat);
    mouthFrame.position.set(-0.26, 0.86, 0.78);
    mouthFrame.castShadow = true;
    machineGroup.add(mouthFrame);

    const fireMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff4500,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    const fireBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.64, 0.12), fireMat);
    fireBack.position.set(-0.26, 0.82, 0.82);
    machineGroup.add(fireBack);
    themeExtra.emberMat = fireMat;

    // Animated flickering 3D flame tongues inside the furnace mouth
    const flameMeshes: THREE.Mesh[] = [];
    const flameColors = [0xff4500, 0xff8c00, 0xfacc15];
    for (let f = 0; f < 3; f++) {
      const fMat = new THREE.MeshBasicMaterial({ color: flameColors[f] });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.17 - f * 0.02, 0.54 + f * 0.08, 6), fMat);
      flame.position.set(-0.26 + (f - 1) * 0.22, 0.78, 0.92);
      machineGroup.add(flame);
      flameMeshes.push(flame);
    }
    themeExtra.flameMeshes = flameMeshes;

    // Glowing coal bed + real warm orange PointLight casting firelight onto anvil & floor
    const coalBed = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.28), fireMat);
    coalBed.position.set(-0.26, 0.52, 0.88);
    machineGroup.add(coalBed);

    const forgeLight = new THREE.PointLight(0xff7b24, 2.4, 6.8, 1.7);
    forgeLight.position.set(-0.2, 1.05, 1.35);
    machineGroup.add(forgeLight);
    themeExtra.forgeLight = forgeLight;
    themeExtra.chimneyTopLocal = new THREE.Vector3(-0.56, 3.82, -0.34);
    themeExtra.hearthFrontLocal = new THREE.Vector3(-0.26, 0.9, 1.02);

    // Authentic Blacksmith Anvil seated on a thick oak stump right beside the furnace (+X)
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.54, 10), mats.darkWood);
    stump.position.set(0.92, 0.5, 0.36);
    stump.castShadow = true;
    machineGroup.add(stump);

    const anvilFoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.32), gunmetalMat);
    anvilFoot.position.set(0.92, 0.84, 0.36);
    machineGroup.add(anvilFoot);

    const anvilWaist = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.24), gunmetalMat);
    anvilWaist.position.set(0.92, 0.98, 0.36);
    machineGroup.add(anvilWaist);

    const anvilFace = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.32), brushedSteelMat);
    anvilFace.position.set(0.9, 1.14, 0.36);
    anvilFace.castShadow = true;
    machineGroup.add(anvilFace);

    const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), brushedSteelMat);
    anvilHorn.rotation.z = Math.PI / 2;
    anvilHorn.position.set(0.48, 1.15, 0.36);
    machineGroup.add(anvilHorn);
  } else if (config.themeKind === 'shield_press') {
    // FACTORY #3: HEAVY VERTICAL MECHANICAL SHIELD STAMPING PRESS (Gunmetal + Brushed Steel + Shield Die)
    const anvilBed = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.68, 1.78), gunmetalMat);
    anvilBed.position.set(0, 0.58, -0.04);
    anvilBed.castShadow = true;
    anvilBed.receiveShadow = true;
    machineGroup.add(anvilBed);

    // Shield-shaped forged die mold recessed on top of the anvil bed
    const dieMold = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.16, 6), warmIronMat);
    dieMold.position.set(0, 0.98, 0.1);
    machineGroup.add(dieMold);

    const dieInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.06, 6),
      brushedSteelMat,
    );
    dieInner.position.set(0, 1.07, 0.1);
    machineGroup.add(dieInner);

    // Impact flash disc (lights up sharply on exact ram slam!)
    const pressFlashMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 0.05, 16),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pressFlashMesh.position.set(0, 1.12, 0.1);
    machineGroup.add(pressFlashMesh);
    themeExtra.pressFlashMesh = pressFlashMesh;

    // Massive twin hydraulic/mechanical steel guide columns
    for (const sx of [-0.94, 0.94]) {
      const mainCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.38, 0.44), gunmetalMat);
      mainCol.position.set(sx, 1.92, -0.06);
      mainCol.castShadow = true;
      machineGroup.add(mainCol);

      const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.15, 12), brushedSteelMat);
      guideRod.position.set(sx * 0.74, 1.95, 0.1);
      machineGroup.add(guideRod);
    }

    // Heavy overhead mechanical crown bridge + crimson safety strip
    const overheadCrown = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.46, 0.86), obsidianMat);
    overheadCrown.position.set(0, 3.12, -0.02);
    overheadCrown.castShadow = true;
    machineGroup.add(overheadCrown);

    const safetyStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.1, 0.88),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.25 }),
    );
    safetyStripe.position.set(0, 3.12, -0.02);
    machineGroup.add(safetyStripe);

    // Massive side flywheel driving the vertical press
    const pressFlywheel = createMechanicalToothedGearMesh(0.46, 0.14, brushedSteelMat, gunmetalMat);
    pressFlywheel.rotation.z = Math.PI / 2;
    pressFlywheel.position.set(-1.18, 2.72, -0.02);
    machineGroup.add(pressFlywheel);
    themeExtra.pressFlywheel = pressFlywheel;
    rotatingGears.push(pressFlywheel);

    // Heavy reciprocating vertical press ram that slams onto the shield die mold!
    const stampingHead = new THREE.Group();
    stampingHead.position.set(0, 2.15, 0.1);
    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.05, 12), brushedSteelMat);
    pistonRod.position.y = 0.56;
    stampingHead.add(pistonRod);
    const ramCollar = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 0.76), gunmetalMat);
    ramCollar.position.y = 0.12;
    ramCollar.castShadow = true;
    stampingHead.add(ramCollar);
    const ramDiePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.46, 0.22, 6), brushedSteelMat);
    ramDiePlate.position.y = -0.14;
    ramDiePlate.castShadow = true;
    stampingHead.add(ramDiePlate);
    machineGroup.add(stampingHead);
    themeExtra.stampingHead = stampingHead;
    themeExtra.pressPrevPhase = 0;
    themeExtra.pressRecoil = 0;
  } else if (config.themeKind === 'axe_hammer') {
    // FACTORY #4 (HALL 2 RIGHT): OBSIDIAN & BRUSHED SILVER SPEAR HONING & POLISHING MACHINE
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.28, 1.08, 1.72), obsidianMat);
    chassis.position.set(0, 0.78, -0.06);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    machineGroup.add(chassis);

    // Brushed steel deck & dark walnut inlay panels (modern refined Hall 2 look, zero yellow!)
    const steelDeck = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 1.78), brushedSteelMat);
    steelDeck.position.set(0, 1.34, -0.06);
    machineGroup.add(steelDeck);

    for (const sx of [-1.15, 1.15]) {
      const walnutPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 1.24), darkWalnutMat);
      walnutPanel.position.set(sx, 0.78, -0.06);
      machineGroup.add(walnutPanel);
    }

    // Precision whetstone grinding wheel housing & fast-spinning stone wheel
    const wheelMountL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.52), gunmetalMat);
    wheelMountL.position.set(-0.56, 1.66, 0.08);
    machineGroup.add(wheelMountL);
    const wheelMountR = wheelMountL.clone();
    wheelMountR.position.x = 0.08;
    machineGroup.add(wheelMountR);

    // Spark-guard hood arched over the rear of the whetstone wheel
    const sparkHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.52, 16, 1, true, Math.PI * 0.9, Math.PI * 0.95),
      obsidianMat,
    );
    sparkHood.rotation.z = Math.PI / 2;
    sparkHood.position.set(-0.24, 1.74, 0.08);
    machineGroup.add(sparkHood);

    // Spinning precision whetstone grinding wheel (fast RPM!)
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x9fb3c8,
      roughness: 0.62,
      metalness: 0.28,
    });
    const grindingWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.36, 18), stoneMat);
    grindingWheel.rotation.z = Math.PI / 2;
    grindingWheel.position.set(-0.24, 1.74, 0.08);
    grindingWheel.castShadow = true;
    // Steel axle & spokes so high-RPM rotation is unmistakably readable
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 10), brushedSteelMat);
    grindingWheel.add(wheelHub);
    for (let s = 0; s < 4; s++) {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.38, 0.05), gunmetalMat);
      mark.rotation.y = (s * Math.PI) / 4;
      grindingWheel.add(mark);
    }
    machineGroup.add(grindingWheel);
    themeExtra.grindingWheel = grindingWheel;

    // Metallic spear rack on the right flank holding gleaming vertical spears
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.95), gunmetalMat);
    rackBase.position.set(0.76, 1.44, -0.18);
    machineGroup.add(rackBase);
    const rackBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.12), brushedSteelMat);
    rackBar.position.set(0.76, 2.28, -0.34);
    machineGroup.add(rackBar);
    for (const rx of [0.48, 1.04]) {
      const rackPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.96, 8), brushedSteelMat);
      rackPost.position.set(rx, 1.88, -0.34);
      machineGroup.add(rackPost);
    }
    for (const spx of [0.62, 0.9]) {
      const displaySpear = createWeaponMeshById('battleAxe', mats, 1);
      displaySpear.scale.setScalar(0.72);
      displaySpear.position.set(spx, 2.08, -0.24);
      displaySpear.rotation.set(0.08, 0, 0);
      machineGroup.add(displaySpear);
    }

    // Cool ice-blue work lamp illuminating the sharpening wheel
    const lampGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.08, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
    );
    lampGlow.position.set(-0.24, 2.46, 0.24);
    machineGroup.add(lampGlow);
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), brushedSteelMat);
    lampArm.position.set(-0.24, 2.1, -0.52);
    machineGroup.add(lampArm);
    const lampTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.86), obsidianMat);
    lampTop.position.set(-0.24, 2.52, -0.12);
    machineGroup.add(lampTop);
  } else if (config.themeKind === 'fletcher_bow') {
    // FACTORY #5 (HALL 2 CENTER): DARK WALNUT & BRUSHED SILVER BOW SHAPING & STRINGING MACHINE
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.02, 1.72), darkWalnutMat);
    bench.position.set(0, 0.74, -0.06);
    bench.castShadow = true;
    bench.receiveShadow = true;
    machineGroup.add(bench);

    const steelInlay = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.1, 1.78), brushedSteelMat);
    steelInlay.position.set(0, 1.28, -0.06);
    machineGroup.add(steelInlay);

    const obsidianTrim = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 1.76), obsidianMat);
    obsidianTrim.position.set(0, 0.36, -0.06);
    machineGroup.add(obsidianTrim);

    // Twin sleek brushed-steel upright stringing towers
    const pulleyWheels: THREE.Mesh[] = [];
    for (const sx of [-0.88, 0.88]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.48, 0.24), obsidianMat);
      tower.position.set(sx, 2.04, -0.08);
      tower.castShadow = true;
      machineGroup.add(tower);

      const steelSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.28), brushedSteelMat);
      steelSleeve.position.set(sx, 2.66, -0.08);
      machineGroup.add(steelSleeve);

      const pulley = createMechanicalToothedGearMesh(0.22, 0.08, brushedSteelMat, obsidianMat);
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(sx, 2.56, 0.14);
      machineGroup.add(pulley);
      pulleyWheels.push(pulley);
    }
    themeExtra.pulleyWheels = pulleyWheels;

    // Curved dark-walnut & silver recurve shaping jig in the center
    const bowFlexLimbs: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const limb = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.12, 0.16),
        darkWalnutMat,
      );
      limb.position.set(side * 0.44, 2.26, 0.12);
      limb.rotation.z = side * -0.34;
      limb.castShadow = true;
      machineGroup.add(limb);
      bowFlexLimbs.push(limb);
    }
    themeExtra.bowFlexLimbs = bowFlexLimbs;

    const riserGrip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.24), brushedSteelMat);
    riserGrip.position.set(0, 2.38, 0.12);
    machineGroup.add(riserGrip);

    // Emerald-teal optical tension emitter
    const opticalEmitter = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.08, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf }),
    );
    opticalEmitter.position.set(0, 1.42, 0.62);
    machineGroup.add(opticalEmitter);

    // Visible taut animated silver bowstrings spanning across the recurve jig!
    const bowStringLines: THREE.Line[] = [];
    const stringMat = new THREE.LineBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.95,
    });
    for (let l = 0; l < 2; l++) {
      const pts = new Float32Array(9); // 3 vertices: left tip -> center nock -> right tip
      pts[0] = -0.84;
      pts[1] = 2.08 - l * 0.14;
      pts[2] = 0.16;
      pts[3] = 0;
      pts[4] = 1.94 - l * 0.14;
      pts[5] = 0.16;
      pts[6] = 0.84;
      pts[7] = 2.08 - l * 0.14;
      pts[8] = 0.16;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      const line = new THREE.Line(geo, stringMat);
      machineGroup.add(line);
      bowStringLines.push(line);
    }
    themeExtra.bowStringLines = bowStringLines;
  } else if (config.themeKind === 'arcane_reactor') {
    // FACTORY #6 (HALL 2 LEFT — HERO PIECE): OBSIDIAN SLATE ARCANE REACTOR + FLOATING BLUE ENERGY SPHERE + DYNAMIC LIGHTNING
    const reactorBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.28, 0.92, 8),
      obsidianMat,
    );
    reactorBase.position.set(0, 0.68, -0.06);
    reactorBase.castShadow = true;
    reactorBase.receiveShadow = true;
    machineGroup.add(reactorBase);

    const reactorDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.12, 0.24, 8),
      slateStoneMat,
    );
    reactorDeck.position.set(0, 1.22, -0.06);
    reactorDeck.castShadow = true;
    machineGroup.add(reactorDeck);

    // Glowing cyan rune channel embedded into the stone reactor rim
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.2,
      roughness: 0.12,
    });
    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.036, 8, 24), cyanGlowMat);
    runeRing.rotation.x = Math.PI / 2;
    runeRing.position.set(0, 1.18, -0.06);
    machineGroup.add(runeRing);

    const coreWell = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 16), cyanGlowMat);
    coreWell.position.set(0, 1.36, -0.06);
    machineGroup.add(coreWell);

    // 4 angled brushed-steel containment electrodes curving around the floating blue orb
    const electrodeTips: THREE.Vector3[] = [];
    const baseTargets: THREE.Vector3[] = [];
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const bx = Math.cos(ang) * 0.96;
      const bz = -0.06 + Math.sin(ang) * 0.96;
      const tx = Math.cos(ang) * 0.72;
      const tz = -0.06 + Math.sin(ang) * 0.72;

      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(bx, 1.22, bz);
      pylonGroup.rotation.y = -ang;

      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), gunmetalMat);
      lowerArm.position.set(0, 0.48, 0);
      lowerArm.rotation.z = 0.22;
      lowerArm.castShadow = true;
      pylonGroup.add(lowerArm);

      const upperSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 0.72, 8), brushedSteelMat);
      upperSpire.position.set(-0.18, 1.16, 0);
      upperSpire.rotation.z = 0.42;
      upperSpire.castShadow = true;
      pylonGroup.add(upperSpire);

      const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), cyanGlowMat);
      tipOrb.position.set(-0.34, 1.46, 0);
      pylonGroup.add(tipOrb);
      machineGroup.add(pylonGroup);

      electrodeTips.push(new THREE.Vector3(tx, 2.66, tz));
      baseTargets.push(new THREE.Vector3(Math.cos(ang) * 0.62, 1.38, -0.06 + Math.sin(ang) * 0.62));
    }

    // Centerpiece: Floating, rotating, pulsing glowing electric-blue energy sphere!
    const orbCenter = new THREE.Vector3(0, 2.74, -0.06);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.45,
      roughness: 0.14,
      metalness: 0.12,
    });
    const arcaneOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 2), orbMat);
    arcaneOrb.position.copy(orbCenter);
    const innerCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
    );
    arcaneOrb.add(innerCore);
    machineGroup.add(arcaneOrb);
    themeExtra.arcaneOrb = arcaneOrb;

    // Attach Dynamic Animated Lightning Arcs + Pulsing Blue PointLight + Energy Rings!
    const arcaneLightning = createArcaneLightningRig(orbCenter, electrodeTips, baseTargets);
    machineGroup.add(arcaneLightning.group);
    themeExtra.arcaneLightning = arcaneLightning;
  }

  // Sleek front output chute arch (obsidian & brushed steel — blends seamlessly with straight belts)
  const chuteFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.64, 0.28), gunmetalMat);
  chuteFrame.position.set(0, 0.58, 0.94);
  chuteFrame.castShadow = true;
  machineGroup.add(chuteFrame);

  const chuteTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.065, 0.32), brushedSteelMat);
  chuteTrim.position.set(0, 0.9, 0.94);
  machineGroup.add(chuteTrim);

  const chuteOpening = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.44, 0.32),
    new THREE.MeshBasicMaterial({ color: 0x090d16 }),
  );
  chuteOpening.position.set(0, 0.54, 0.96);
  machineGroup.add(chuteOpening);

  // Visual Level Upgrade Groups (Lv.1 .. Lv.5 progressive industrial/craft upgrades — zero yellow roofs!)
  const levelGroups = {
    1: new THREE.Group(),
    2: new THREE.Group(),
    3: new THREE.Group(),
    4: new THREE.Group(),
    5: new THREE.Group(),
  } as Record<FactoryLevel, THREE.Group>;

  // Lv.2: Side steel material hopper
  const lv2Hopper = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.72), gunmetalMat);
  lv2Hopper.position.set(-1.32, 0.95, -0.2);
  lv2Hopper.castShadow = true;
  levelGroups[2].add(lv2Hopper);

  // Lv.3: Right brushed-steel capacitor / pressure cylinder
  const lv3Tank = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.02, 10), brushedSteelMat);
  lv3Tank.position.set(1.32, 1.0, -0.18);
  lv3Tank.castShadow = true;
  levelGroups[3].add(lv3Tank);

  // Lv.4: Twin subtle theme-lit side conduit bars
  for (const sx of [-1.08, 1.08]) {
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.1, 8), glowMat);
    conduit.position.set(sx, 1.48, 0.68);
    levelGroups[4].add(conduit);
  }

  // Lv.5: Brushed steel & theme-glow master status beacons (sleek, no yellow crown!)
  for (const sx of [-1.14, 1.14]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 8), brushedSteelMat);
    cap.position.set(sx, 2.08, 0.68);
    levelGroups[5].add(cap);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), glowMat);
    tip.position.set(sx, 2.22, 0.68);
    levelGroups[5].add(tip);
  }

  for (const lv of [1, 2, 3, 4, 5] as FactoryLevel[]) {
    levelGroups[lv].visible = lv === 1;
    machineGroup.add(levelGroups[lv]);
  }

  // =========================================================================
  // STRAIGHT SINGLE CONVEYOR BELT (Normal mode -> swaps live to Dual Parallel Belts!)
  // =========================================================================
  const singleConveyorGroup = new THREE.Group();
  root.add(singleConveyorGroup);

  const beltTex = createThemedConveyorBeltTexture(config.badgeColorCss);
  const beltFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.22, beltLen + 0.08),
    obsidianMat,
  );
  beltFrame.position.set(fx, 0.29, beltMidZ);
  beltFrame.castShadow = true;
  beltFrame.receiveShadow = true;
  singleConveyorGroup.add(beltFrame);

  for (const lz of [beltStartZ + 0.24, beltEndZ - 0.16]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.12), gunmetalMat);
    leg.position.set(fx, 0.1, lz);
    singleConveyorGroup.add(leg);
  }

  for (const sx of [-0.41, 0.41]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.1, beltLen + 0.08), brushedSteelMat);
    rail.position.set(fx + sx, 0.44, beltMidZ);
    singleConveyorGroup.add(rail);
  }

  const conveyorBeltStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, beltLen),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.68, metalness: 0.15 }),
  );
  conveyorBeltStrip.rotation.x = -Math.PI / 2;
  conveyorBeltStrip.position.set(fx, 0.415, beltMidZ);
  singleConveyorGroup.add(conveyorBeltStrip);

  const conveyorRollers: THREE.Mesh[] = [];
  const rollerGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.76, 10);
  for (let r = 0; r < 4; r++) {
    const roller = new THREE.Mesh(rollerGeo, brushedSteelMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(fx, 0.39, beltStartZ + 0.08 + (r / 3) * (beltLen - 0.16));
    singleConveyorGroup.add(roller);
    conveyorRollers.push(roller);
  }

  const beltSlatGroup = new THREE.Group();
  beltSlatGroup.position.set(fx, 0, beltMidZ);
  singleConveyorGroup.add(beltSlatGroup);

  const conveyorSlats: THREE.Mesh[] = [];
  const slatGeo = new THREE.BoxGeometry(0.7, 0.016, 0.044);
  for (let s = 0; s < 6; s++) {
    const slat = new THREE.Mesh(slatGeo, brushedSteelMat);
    slat.position.set(0, 0.425, -0.5 + s * (1.0 / 6));
    beltSlatGroup.add(slat);
    conveyorSlats.push(slat);
  }

  // Weapon gliding straight along the single conveyor belt directly into the front tray
  const conveyorSword = createWeaponMeshById(config.weaponId, mats, 1);
  conveyorSword.scale.setScalar(0.68);
  conveyorSword.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  conveyorSword.position.set(fx, 0.52, beltStartZ + 0.06);
  conveyorSword.visible = false;
  singleConveyorGroup.add(conveyorSword);

  // Keep mechanicalArm contract stub hidden so the straight belt feeds cleanly & unobstructed
  const mechanicalArm = createCompactMechanicalArm(config.weaponId, brushedSteelMat, obsidianMat, mats);
  mechanicalArm.root.visible = false;
  singleConveyorGroup.add(mechanicalArm.root);

  // Straight Parallel Dual-Line Upgrade Assembly (swaps in instantly live without refresh!)
  const mechanicalUpgrade = createMechanicalDualLineAssembly({
    weaponId: config.weaponId,
    factoryX: fx,
    machineZ,
    collectionZ,
    badgeColorCss: config.badgeColorCss,
    accentMat: brushedSteelMat,
    darkMetalMat: obsidianMat,
    glowMat,
    mats,
  });
  root.add(mechanicalUpgrade.root);

  // Clean Slate-Stone & Brushed-Steel Front Output Platform (widens automatically on Dual-Line!)
  const collectionTrayGroup = new THREE.Group();
  collectionTrayGroup.position.set(fx, 0.02, collectionZ);
  collectionTrayGroup.scale.set(0.82, 0.82, 0.82);
  root.add(collectionTrayGroup);

  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 1.48), obsidianMat);
  trayBase.position.y = 0.17;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  collectionTrayGroup.add(trayBase);

  const trayTop = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 1.38), slateStoneMat);
  trayTop.position.y = 0.37;
  trayTop.receiveShadow = true;
  collectionTrayGroup.add(trayTop);

  const traySteelRim = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.055, 1.54), brushedSteelMat);
  traySteelRim.position.y = 0.35;
  collectionTrayGroup.add(traySteelRim);

  const collectionStateStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.055, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
  );
  collectionStateStrip.position.set(0, 0.38, 0.76);
  collectionTrayGroup.add(collectionStateStrip);

  const pickupZoneRing = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  pickupZoneRing.visible = false;
  collectionTrayGroup.add(pickupZoneRing);

  const collectionSlotCradles: THREE.Group[] = [];
  const collectionSwords: THREE.Group[] = [];
  const collectionSwordAnimScales: number[] = [];

  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4) % 2;
    const layer = Math.floor(i / 8);
    const sx = (col - 1.5) * 0.48;
    const sz = (row - 0.5) * 0.54;
    const sy = 0.45 + layer * 0.22;

    const cradle = new THREE.Group();
    cradle.position.set(sx, 0.41, sz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.026, 0.42), gunmetalMat);
    cradle.add(pad);
    cradle.visible = i < 3;
    collectionTrayGroup.add(cradle);
    collectionSlotCradles.push(cradle);

    const slotHolder = new THREE.Group();
    slotHolder.position.set(sx, sy, sz);
    slotHolder.visible = false;
    const wMesh = createWeaponMeshById(config.weaponId, mats, 1);
    wMesh.scale.setScalar(0.58);
    wMesh.rotation.set(Math.PI / 2, 0, Math.PI / 6);
    slotHolder.add(wMesh);
    collectionTrayGroup.add(slotHolder);
    collectionSwords.push(slotHolder);
    collectionSwordAnimScales.push(1);
  }

  // Floating status billboard & MAX badge kept hidden for clean visual-only floor
  const statusCanvas = document.createElement('canvas');
  statusCanvas.width = 64;
  statusCanvas.height = 64;
  const statusTexture = new THREE.CanvasTexture(statusCanvas);
  statusTexture.colorSpace = THREE.SRGBColorSpace;
  const statusBillboard = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: statusTexture, transparent: true, depthTest: false }),
  );
  statusBillboard.visible = false;

  const maxBadgeSprite = createThemedMaxBadge(mats);
  maxBadgeSprite.visible = false;

  return {
    weaponId: config.weaponId,
    root,
    machineGroup,
    levelGroups,
    rotatingGears,
    pressRamMesh,
    furnaceGlowMesh,
    conveyorRollers,
    conveyorSlats,
    conveyorBeltStrip,
    conveyorBeltTexture: beltTex,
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
    collectionWorldPos: { x: fx, z: SHOP_LAYOUT.factories[config.weaponId].pickupSpot.z },
    singleConveyorGroup,
    mechanicalUpgrade,
    themeExtra,
  };
}

const _worldPosTmp = new THREE.Vector3();

export function animateThemedFactoryExtra(
  rig: ExtendedWeaponFactoryRig,
  dt: number,
  elapsed: number,
  isRunning: boolean,
  vfx?: FactoryVfxManager,
): void {
  const extra = rig.themeExtra;
  if (!extra) return;

  const fx = rig.machineGroup.position.x;
  const fz = rig.machineGroup.position.z;
  const sc = rig.machineGroup.scale.x || 0.78;

  // 1. Wooden Sword Carpentry Sawbench: fast-spinning circular saw blade + flying sawdust!
  if (extra.sawBlade) {
    if (isRunning) {
      extra.sawBlade.rotation.x += dt * 16.5;
      extra.sawdustTimer = (extra.sawdustTimer ?? 0) - dt;
      if (vfx && extra.sawdustTimer <= 0) {
        extra.sawdustTimer = 0.14 + Math.random() * 0.08;
        vfx.emitSawdust(fx + 0.04, 1.05 * sc, fz + 0.25 * sc, 3);
      }
    }
  }

  // 2. Iron Forge: flickering orange hearth fire + warm PointLight + rising embers + billowing chimney smoke!
  if (extra.emberMat) {
    const flicker = Math.sin(elapsed * 11.4) * 0.35 + Math.sin(elapsed * 19.3) * 0.2;
    extra.emberMat.emissiveIntensity = isRunning ? 1.85 + flicker : 0.75 + flicker * 0.25;
  }
  if (extra.forgeLight) {
    extra.forgeLight.visible = rig.root.visible;
    if (rig.root.visible) {
      const firePulse = Math.sin(elapsed * 12.5) * 0.45 + Math.sin(elapsed * 21.0) * 0.25;
      extra.forgeLight.intensity = isRunning ? 2.6 + firePulse : 1.1 + firePulse * 0.2;
    }
  }
  if (extra.flameMeshes) {
    for (let i = 0; i < extra.flameMeshes.length; i++) {
      const fm = extra.flameMeshes[i];
      const wave = 0.8 + Math.sin(elapsed * (13 + i * 3.7) + i * 1.9) * 0.34;
      fm.scale.set(1, isRunning ? wave : 0.45, 1);
    }
  }
  if (extra.chimneyTopLocal && vfx && rig.root.visible) {
    extra.smokeTimer = (extra.smokeTimer ?? 0) - dt;
    if (extra.smokeTimer <= 0) {
      extra.smokeTimer = isRunning ? 0.28 + Math.random() * 0.14 : 0.75;
      vfx.emitChimneySmoke(
        fx + extra.chimneyTopLocal.x * sc,
        extra.chimneyTopLocal.y * sc,
        fz + extra.chimneyTopLocal.z * sc,
      );
    }
  }
  if (extra.hearthFrontLocal && vfx && isRunning && rig.root.visible) {
    extra.emberTimer = (extra.emberTimer ?? 0) - dt;
    if (extra.emberTimer <= 0) {
      extra.emberTimer = 0.2 + Math.random() * 0.14;
      vfx.emitForgeEmbers(
        fx + extra.hearthFrontLocal.x * sc,
        extra.hearthFrontLocal.y * sc,
        fz + extra.hearthFrontLocal.z * sc,
        2,
      );
    }
  }

  // 3. Shield Press: crisp vertical mechanical ram slam + impact spark explosion + flash + machine recoil!
  if (extra.stampingHead) {
    if (extra.pressFlywheel && isRunning) {
      extra.pressFlywheel.rotation.x += dt * 4.8;
    }
    const cycleRate = 1.15; // crisp heavy press strokes every ~0.87s
    const phase = (elapsed * cycleRate) % 1;
    const prev = extra.pressPrevPhase ?? 0;
    extra.pressPrevPhase = phase;

    if (isRunning) {
      // Fast power-downstroke (0..0.22), firm press hold (0.22..0.34), smooth return lift (0.34..1.0)
      let lift01: number;
      if (phase < 0.22) {
        const u = phase / 0.22;
        lift01 = 1 - u * u;
      } else if (phase < 0.34) {
        lift01 = 0;
      } else {
        const u = (phase - 0.34) / 0.66;
        lift01 = Math.sin(u * Math.PI * 0.5);
      }
      extra.stampingHead.position.y = 1.28 + lift01 * 0.92;

      // Exact bottom impact moment!
      if (prev < 0.22 && phase >= 0.22) {
        extra.pressRecoil = 1.0;
        if (vfx && rig.root.visible) {
          vfx.emitPressImpactSparks(fx, 1.12 * sc, fz + 0.12 * sc);
        }
      }
    } else {
      extra.stampingHead.position.y = THREE.MathUtils.lerp(extra.stampingHead.position.y, 2.2, Math.min(1, dt * 6));
    }

    // Decaying mechanical recoil & impact die flash
    extra.pressRecoil = Math.max(0, (extra.pressRecoil ?? 0) - dt * 6.5);
    const rec = extra.pressRecoil;
    if (extra.pressFlashMesh) {
      (extra.pressFlashMesh.material as THREE.MeshBasicMaterial).opacity = rec * 0.92;
      extra.pressFlashMesh.scale.setScalar(0.8 + (1 - rec) * 0.7);
    }
    const baseSc = rig.machineGroup.userData.baseScale ?? sc;
    rig.machineGroup.scale.set(
      baseSc * (1 + rec * 0.032),
      baseSc * (1 - rec * 0.048),
      baseSc * (1 + rec * 0.032),
    );
  }

  // 4. Spear Honing Machine: high-RPM whetstone wheel + bright silver/cyan grinding sparks!
  if (extra.grindingWheel && isRunning) {
    extra.grindingWheel.rotation.x -= dt * 18.0;
    extra.grindSparkTimer = (extra.grindSparkTimer ?? 0) - dt;
    if (vfx && rig.root.visible && extra.grindSparkTimer <= 0) {
      extra.grindSparkTimer = 0.09 + Math.random() * 0.06;
      vfx.emitGrindingSparks(fx - 0.24 * sc, 1.68 * sc, fz + 0.35 * sc, 4);
    }
  }

  // 5. Bow Shaping & Stringing Machine: rotating pulleys + flexing limbs + live taut bowstrings!
  if (extra.pulleyWheels) {
    if (isRunning) {
      for (let i = 0; i < extra.pulleyWheels.length; i++) {
        extra.pulleyWheels[i].rotation.z += (i === 0 ? 1 : -1) * dt * 4.4;
      }
    }
    const pull = isRunning ? Math.pow(Math.sin(elapsed * 3.8) * 0.5 + 0.5, 1.6) : 0.15;
    if (extra.bowFlexLimbs) {
      for (let i = 0; i < extra.bowFlexLimbs.length; i++) {
        const side = i === 0 ? -1 : 1;
        extra.bowFlexLimbs[i].rotation.z = side * (-0.28 - pull * 0.22);
      }
    }
    if (extra.bowStringLines) {
      for (let i = 0; i < extra.bowStringLines.length; i++) {
        const line = extra.bowStringLines[i];
        const attr = line.geometry.attributes.position as THREE.BufferAttribute;
        // Pull the middle nock vertex downward/backward smoothly
        attr.setXYZ(1, 0, 1.98 - i * 0.14 - pull * 0.32, 0.16 - pull * 0.12);
        attr.needsUpdate = true;
      }
    }
  }

  // 6. Arcane Staff Reactor: floating pulsing blue energy sphere + dynamic cyan lightning arcs + rising motes!
  if (extra.arcaneOrb && extra.arcaneLightning) {
    const hoverY = 2.74 + Math.sin(elapsed * 3.2) * 0.14;
    extra.arcaneOrb.position.y = hoverY;
    extra.arcaneOrb.rotation.y += dt * (isRunning ? 2.6 : 0.8);
    extra.arcaneOrb.rotation.x += dt * (isRunning ? 1.4 : 0.4);
    const orbScale = 1 + Math.sin(elapsed * 6.8) * 0.08 + (isRunning ? 0.06 : 0);
    extra.arcaneOrb.scale.setScalar(orbScale);

    _worldPosTmp.copy(extra.arcaneOrb.position);
    updateArcaneLightningRig(
      extra.arcaneLightning,
      _worldPosTmp,
      dt,
      elapsed,
      isRunning,
      rig.root.visible,
    );

    if (vfx && rig.root.visible) {
      extra.arcaneMoteTimer = (extra.arcaneMoteTimer ?? 0) - dt;
      if (extra.arcaneMoteTimer <= 0) {
        extra.arcaneMoteTimer = isRunning ? 0.14 : 0.32;
        vfx.emitArcaneMotes(fx, hoverY * sc, fz - 0.06 * sc, isRunning ? 3 : 1);
      }
    }
  }
}

/**
 * Builds sleek Pizza-Ready style Display Racks for Weapons #2..#6 with 8 real weapon slots.
 */
export function createWeaponDisplayRackRig(
  config: WeaponLineConfig,
  mats: ShopMaterials,
): WeaponDisplayRackRig {
  const root = new THREE.Group();
  root.position.set(config.rackX, 0, config.rackZ);
  root.visible = false;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: config.primaryHex,
    roughness: 0.45,
    metalness: 0.25,
  });
  const velvetClothMat = new THREE.MeshStandardMaterial({
    color: config.primaryHex,
    roughness: 0.62,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accentHex,
    roughness: 0.3,
    metalness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Subtle rounded-feeling floor mat beneath the rack
  const floorMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.02, 1.65),
    new THREE.MeshStandardMaterial({
      color: config.primaryHex,
      roughness: 0.85,
      transparent: true,
      opacity: 0.24,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  floorMat.position.y = 0.015;
  floorMat.receiveShadow = true;
  root.add(floorMat);

  // Royal Dark-Oak & Carved Stone Display Plinth with Gilded Gold Mouldings (no plain yellow/gray blocks!)
  const royalOakMat = new THREE.MeshStandardMaterial({
    color: 0x5c361e,
    roughness: 0.56,
    metalness: 0.08,
  });
  const gildedMat = new THREE.MeshStandardMaterial({
    color: 0xe6b843,
    roughness: 0.28,
    metalness: 0.82,
  });

  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.2, 1.32), mats.carvedStone);
  stonePlinth.position.y = 0.1;
  stonePlinth.castShadow = true;
  stonePlinth.receiveShadow = true;
  root.add(stonePlinth);

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.56, 1.18), royalOakMat);
  base.position.y = 0.48;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const woodTop = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.1, 1.3), mats.darkWood);
  woodTop.position.y = 0.81; // Top surface at y = 0.860
  woodTop.castShadow = true;
  woodTop.receiveShadow = true;
  root.add(woodTop);

  // Gilded outer edge band seated cleanly around the wood top edge (top = 0.862, never coplanar with cloth)
  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.044, 1.34), gildedMat);
  trimBar.position.y = 0.84;
  root.add(trimBar);

  // Plush royal cloth runner elevated cleanly (+0.032m above wood top) with polygonOffset to guarantee zero Z-fighting
  const velvetTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.026, 1.08), velvetClothMat);
  velvetTop.position.y = 0.896; // bottom 0.883, top 0.909
  velvetTop.receiveShadow = true;
  root.add(velvetTop);

  // Gilded front medallion ribbon & vertical bronze pilasters
  const frontRibbon = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 0.05), primaryMat);
  frontRibbon.position.set(0, 0.48, 0.6);
  root.add(frontRibbon);

  const frontGoldFrame = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.055, 0.065), gildedMat);
  frontGoldFrame.position.set(0, 0.67, 0.605);
  root.add(frontGoldFrame);
  const frontGoldBottom = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.055, 0.065), gildedMat);
  frontGoldBottom.position.set(0, 0.29, 0.605);
  root.add(frontGoldBottom);

  // Back royal oak display frame pushed to rear edge and raised cleanly above tall upper-tier weapons
  for (const sx of [-1.32, 1.32]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.48, 10), royalOakMat);
    post.position.set(sx, 1.58, -0.56);
    post.castShadow = true;
    root.add(post);

    const postRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.08, 10), gildedMat);
    postRing.position.set(sx, 2.28, -0.56);
    root.add(postRing);

    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), gildedMat);
    finialOrb.position.set(sx, 2.4, -0.56);
    root.add(finialOrb);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.16), primaryMat);
  topRail.position.set(0, 2.22, -0.56);
  topRail.castShadow = true;
  root.add(topRail);
  const topGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.045, 0.18), gildedMat);
  topGoldTrim.position.set(0, 2.31, -0.56);
  root.add(topGoldTrim);

  // 6 real physical weapon display slots + gilded circular pads raised cleanly (+0.022m) above cloth
  const slots: THREE.Group[] = [];
  const slotPads: THREE.Mesh[] = [];
  const padGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.036, 14);
  const pres = getWeaponShelfPresentation(config.weaponId);

  for (let i = 0; i < 6; i++) {
    const pad = new THREE.Mesh(padGeo, accentMat);
    pad.position.set(0, 0.932, 0.24); // bottom 0.914, top 0.950
    pad.visible = i < 2;
    root.add(pad);
    slotPads.push(pad);

    const slot = new THREE.Group();
    slot.position.set(0, 0.952, 0.24);
    const wMesh = createWeaponMeshById(config.weaponId, mats, 1);
    wMesh.scale.setScalar(pres.scale);
    wMesh.rotation.set(pres.rotX, pres.rotY, pres.rotZ);
    slot.add(wMesh);
    alignWeaponMeshFlushOnSurface(wMesh, 0.015);
    slot.visible = false;
    root.add(slot);
    slots.push(slot);
  }

  // Gilded Upper-Tier Riser Shelf (revealed automatically when Display Rack is upgraded to Lv.2 = 4 or Lv.3 = 6)
  const upperTierShelf = new THREE.Group();
  upperTierShelf.visible = false;
  const riserBoard = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.06, 0.44), royalOakMat);
  riserBoard.position.set(0, 1.15, -0.24); // top = 1.180
  riserBoard.castShadow = true;
  riserBoard.receiveShadow = true;
  upperTierShelf.add(riserBoard);
  const riserGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.04, 0.48), gildedMat);
  riserGoldTrim.position.set(0, 1.145, -0.24); // top = 1.165 (never coplanar with riser cloth)
  upperTierShelf.add(riserGoldTrim);
  const riserVelvet = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.022, 0.36), velvetClothMat);
  riserVelvet.position.set(0, 1.204, -0.24); // bottom 1.193, top 1.215 (+0.024m above wood)
  riserVelvet.receiveShadow = true;
  upperTierShelf.add(riserVelvet);
  for (const sx of [-1.02, 1.02]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.28, 8), gildedMat);
    strut.position.set(sx, 1.01, -0.24);
    upperTierShelf.add(strut);
  }
  root.add(upperTierShelf);

  const rackRig: WeaponDisplayRackRig = {
    weaponId: config.weaponId,
    root,
    slots,
    slotPads,
    upperTierShelf,
    worldPos: { x: config.rackX, z: config.rackZ },
    standSpot: { ...config.rackStandSpot },
    lastCount: -1,
    lastCapacity: -1,
  };
  syncWeaponDisplayRackVisual(rackRig, 0, 2);
  return rackRig;
}

const RACK_SLOT_LAYOUTS: Record<2 | 4 | 6, Array<{ x: number; padY: number; slotY: number; z: number }>> = {
  2: [
    { x: -0.66, padY: 0.932, slotY: 0.952, z: 0.08 },
    { x: 0.66, padY: 0.932, slotY: 0.952, z: 0.08 },
  ],
  4: [
    { x: -0.68, padY: 0.932, slotY: 0.952, z: 0.28 },
    { x: 0.68, padY: 0.932, slotY: 0.952, z: 0.28 },
    { x: -0.68, padY: 1.236, slotY: 1.256, z: -0.24 },
    { x: 0.68, padY: 1.236, slotY: 1.256, z: -0.24 },
  ],
  6: [
    { x: -0.92, padY: 0.932, slotY: 0.952, z: 0.28 },
    { x: 0, padY: 0.932, slotY: 0.952, z: 0.28 },
    { x: 0.92, padY: 0.932, slotY: 0.952, z: 0.28 },
    { x: -0.92, padY: 1.236, slotY: 1.256, z: -0.24 },
    { x: 0, padY: 1.236, slotY: 1.256, z: -0.24 },
    { x: 0.92, padY: 1.236, slotY: 1.256, z: -0.24 },
  ],
};

export function syncWeaponDisplayRackVisual(
  rig: WeaponDisplayRackRig,
  inventoryCount: number,
  rackCapacity = 2,
): void {
  const cap: 2 | 4 | 6 = rackCapacity >= 6 ? 6 : rackCapacity >= 4 ? 4 : 2;
  const clamped = Math.max(0, Math.min(cap, Math.floor(inventoryCount)));
  if (rig.lastCount === clamped && rig.lastCapacity === cap) return;

  if (rig.lastCapacity !== cap) {
    rig.lastCapacity = cap;
    if (rig.upperTierShelf) {
      rig.upperTierShelf.visible = cap >= 4;
    }
    const layout = RACK_SLOT_LAYOUTS[cap];
    for (let i = 0; i < rig.slots.length; i++) {
      const active = i < cap;
      if (rig.slotPads[i]) {
        rig.slotPads[i].visible = active;
      }
      if (active && layout[i]) {
        const pt = layout[i];
        rig.slots[i].position.set(pt.x, pt.slotY, pt.z);
        if (rig.slotPads[i]) {
          rig.slotPads[i].position.set(pt.x, pt.padY, pt.z);
        }
      }
    }
  }

  rig.lastCount = clamped;
  for (let i = 0; i < rig.slots.length; i++) {
    rig.slots[i].visible = i < clamped;
  }
}

/**
 * Builds Hall 2 (Left Expansion Wing: X in [-11.0, +4.0], Z in [-10.0, +8.0])
 * seamlessly extending Hall 1 westward with identical two-zone floors, crisp light-ivory walls,
 * oak & matte-gold Wall Top Trim, subtle Contact Shadow AO strips, Cash Pile #2,
 * and the Army Drive-Thru window toggle on its Left Outer Wall (X = -11.2).
 */
export function createHall2RoyalWingRig(
  mats: ShopMaterials,
  createCashPileAt: (x: number, z: number) => CashPileRig,
): Hall2RoyalWingRig {
  const root = new THREE.Group();
  root.name = 'hall2_royal_wing';
  root.visible = false;

  const h2 = SHOP_LAYOUT.hall2;
  const fz = SHOP_LAYOUT.floorZones;
  const w = SHOP_LAYOUT.walls;
  const ad = SHOP_LAYOUT.armyDriveThru;
  const wallT = w.thickness;

  // 1. Seamless Two-Zone Floor matching Hall 1 identically
  const workDepth = fz.workMaxZ - fz.workMinZ;
  const workCenterZ = (fz.workMinZ + fz.workMaxZ) * 0.5;
  const workFloorTex = createWorkZoneTileTexture(3.75, 2.6);
  const workFloor = new THREE.Mesh(
    new THREE.BoxGeometry(h2.width, 0.08, workDepth),
    new THREE.MeshStandardMaterial({
      map: workFloorTex,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  workFloor.position.set(h2.centerX, -0.02, workCenterZ);
  workFloor.receiveShadow = true;
  root.add(workFloor);

  const custDepth = fz.customerMaxZ - fz.customerMinZ;
  const custCenterZ = (fz.customerMinZ + fz.customerMaxZ) * 0.5;
  const custFloorTex = createCustomerSandFloorTexture(3.75, 1.9);
  const custFloor = new THREE.Mesh(
    new THREE.BoxGeometry(h2.width, 0.08, custDepth),
    new THREE.MeshStandardMaterial({
      map: custFloorTex,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  custFloor.position.set(h2.centerX, -0.02, custCenterZ);
  custFloor.receiveShadow = true;
  root.add(custFloor);

  const wallIvoryMat = new THREE.MeshStandardMaterial({
    color: fz.colors.wallIvory,
    roughness: 0.82,
    metalness: 0.0,
  });
  const wallBaseTrimMat = new THREE.MeshStandardMaterial({
    color: fz.colors.wallBaseTrim,
    roughness: 0.85,
    metalness: 0.02,
  });
  const wallTopOakMat = new THREE.MeshStandardMaterial({
    color: fz.colors.wallTopTrimOak,
    roughness: 0.62,
    metalness: 0.06,
  });
  const wallTopGoldMat = new THREE.MeshStandardMaterial({
    color: fz.colors.wallTopTrimGold,
    roughness: 0.36,
    metalness: 0.58,
  });
  const contactAoMat = new THREE.MeshBasicMaterial({
    color: 0x3c2c1e,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // Sleek carved slate-stone & brushed steel floor divider strip at the Hall 2 <-> Hall 1 transition (X = +4.0)
  const transitionStoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.68,
    metalness: 0.16,
  });
  const transitionSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb8c4d4,
    roughness: 0.32,
    metalness: 0.72,
  });
  const transitionStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.016, h2.depth - 0.5),
    transitionStoneMat,
  );
  transitionStrip.position.set(h2.maxX, 0.02, h2.centerZ);
  transitionStrip.receiveShadow = true;
  root.add(transitionStrip);

  const transitionSteelInlay = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.018, h2.depth - 0.6),
    transitionSteelMat,
  );
  transitionSteelInlay.position.set(h2.maxX, 0.022, h2.centerZ);
  transitionSteelInlay.receiveShadow = true;
  root.add(transitionSteelInlay);

  // Subtle stone divider line on floor seam between tiled work zone & sandy customer hall
  const zoneSeam = new THREE.Mesh(
    new THREE.BoxGeometry(h2.width, 0.012, 0.08),
    wallBaseTrimMat,
  );
  zoneSeam.position.set(h2.centerX, 0.022, fz.dividerZ);
  zoneSeam.receiveShadow = true;
  root.add(zoneSeam);

  const addWallSeg = (
    parent: THREE.Group,
    cx: number,
    cz: number,
    sx: number,
    height: number,
    sz: number,
    addTopTrim = true,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, height, sz), wallIvoryMat);
    mesh.position.set(cx, height * 0.5, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(sx + 0.04, 0.14, sz + 0.04),
      wallBaseTrimMat,
    );
    base.position.set(cx, 0.07, cz);
    base.receiveShadow = true;
    parent.add(base);

    if (addTopTrim) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(sx + 0.08, 0.15, sz + 0.08),
        wallTopOakMat,
      );
      cap.position.set(cx, height + 0.075, cz);
      cap.castShadow = true;
      parent.add(cap);

      const goldLip = new THREE.Mesh(
        new THREE.BoxGeometry(sx + 0.1, 0.04, sz + 0.1),
        wallTopGoldMat,
      );
      goldLip.position.set(cx, height - 0.01, cz);
      parent.add(goldLip);
    }
  };

  // 2. Crisp Light-Ivory Perimeter Walls + Bold Oak/Gold Top Trim
  // Back North Wall (Z = -10.2, X from -11.41 to +4.0)
  const backW = h2.width + wallT;
  const backCenterX = h2.centerX - wallT * 0.5;
  addWallSeg(root, backCenterX, w.backZ, backW, w.backHeight, wallT);

  const backAo = new THREE.Mesh(new THREE.PlaneGeometry(h2.width, 0.42), contactAoMat);
  backAo.rotation.x = -Math.PI / 2;
  backAo.position.set(h2.centerX, 0.024, h2.minZ + 0.21);
  root.add(backAo);

  // West Outer Wall (X = -11.2, Z from -10.41 to +8.41 — toggles seamlessly to framed Army Drive-Thru window!)
  const sideLen = h2.depth + wallT * 2;
  const leftWallClosed = new THREE.Group();
  leftWallClosed.name = 'hall2_left_wall_closed';
  root.add(leftWallClosed);
  addWallSeg(leftWallClosed, w.leftX, h2.centerZ, wallT, w.sideHeight, sideLen);

  const leftWallDriveThru = new THREE.Group();
  leftWallDriveThru.name = 'hall2_left_wall_army_drive_thru';
  leftWallDriveThru.visible = false;
  root.add(leftWallDriveThru);

  const winZ = ad.windowCenter.z;
  const winHalfW = 1.65;
  const northSegMinZ = w.backZ - wallT * 0.5;
  const northSegMaxZ = winZ - winHalfW;
  const northSegLen = Math.max(0.5, northSegMaxZ - northSegMinZ);
  addWallSeg(
    leftWallDriveThru,
    w.leftX,
    (northSegMinZ + northSegMaxZ) * 0.5,
    wallT,
    w.sideHeight,
    northSegLen,
  );

  const southSegMinZ = winZ + winHalfW;
  const southSegMaxZ = w.frontZ + wallT * 0.5;
  const southSegLen = Math.max(0.5, southSegMaxZ - southSegMinZ);
  addWallSeg(
    leftWallDriveThru,
    w.leftX,
    (southSegMinZ + southSegMaxZ) * 0.5,
    wallT,
    w.sideHeight,
    southSegLen,
  );

  // Knee wall + lintel + warm oak & gold window casing around Army Drive-Thru opening
  addWallSeg(leftWallDriveThru, w.leftX, winZ, wallT, 1.04, winHalfW * 2, false);
  const winLintelH = w.sideHeight - 2.48;
  const winLintel = new THREE.Mesh(
    new THREE.BoxGeometry(wallT, winLintelH, winHalfW * 2 + 0.06),
    wallIvoryMat,
  );
  winLintel.position.set(w.leftX, 2.48 + winLintelH * 0.5, winZ);
  winLintel.castShadow = true;
  leftWallDriveThru.add(winLintel);

  const winTopCap = new THREE.Mesh(
    new THREE.BoxGeometry(wallT + 0.08, 0.15, winHalfW * 2 + 0.12),
    wallTopOakMat,
  );
  winTopCap.position.set(w.leftX, w.sideHeight + 0.075, winZ);
  leftWallDriveThru.add(winTopCap);

  const winSill = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.12, winHalfW * 2 + 0.24),
    wallTopOakMat,
  );
  winSill.position.set(w.leftX, 1.06, winZ);
  winSill.castShadow = true;
  leftWallDriveThru.add(winSill);

  const winHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.14, winHalfW * 2 + 0.24),
    wallTopOakMat,
  );
  winHeader.position.set(w.leftX, 2.48, winZ);
  leftWallDriveThru.add(winHeader);

  for (const jz of [winZ - winHalfW, winZ + winHalfW]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.48, 0.14), wallTopOakMat);
    jamb.position.set(w.leftX, 1.77, jz);
    leftWallDriveThru.add(jamb);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.18), wallTopGoldMat);
    goldBand.position.set(w.leftX, 1.77, jz);
    leftWallDriveThru.add(goldBand);
  }

  const westAo = new THREE.Mesh(new THREE.PlaneGeometry(0.42, h2.depth), contactAoMat);
  westAo.rotation.x = -Math.PI / 2;
  westAo.position.set(h2.minX + 0.21, 0.024, h2.centerZ);
  root.add(westAo);

  // South Low Parapet Wall (Z = +8.2, continuous across Hall 2)
  addWallSeg(root, backCenterX, w.frontZ, backW, w.frontParapetHeight, wallT);

  const southAo = new THREE.Mesh(new THREE.PlaneGeometry(h2.width, 0.36), contactAoMat);
  southAo.rotation.x = -Math.PI / 2;
  southAo.position.set(h2.centerX, 0.024, h2.maxZ - 0.18);
  root.add(southAo);

  // 3. Modern Brushed-Steel Wall Banners over Hall 2's 3 Expansion Factories (Right -> Left)
  const bannerSpecs: Array<{ x: number; color: number }> = [
    { x: SHOP_LAYOUT.factories.battleAxe.factoryX, color: 0x334155 }, // Right: Spear Honing (slate-steel)
    { x: SHOP_LAYOUT.factories.royalBow.factoryX, color: 0x1e5245 }, // Center: Bow Workshop (deep emerald-teal)
    { x: SHOP_LAYOUT.factories.arcaneStaff.factoryX, color: 0x163a5f }, // Left: Arcane Reactor (electric cobalt)
  ];
  for (const b of bannerSpecs) {
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, 2.25, w.backZ + wallT * 0.5 + 0.06);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.05, 8), transitionSteelMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 0.45;
    bGroup.add(rod);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.88, 0.036),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.72 }),
    );
    cloth.castShadow = true;
    bGroup.add(cloth);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), transitionSteelMat);
    emblem.scale.set(1, 1.2, 0.3);
    emblem.position.z = 0.025;
    bGroup.add(emblem);
    root.add(bGroup);
  }

  // Legacy cashier2CounterGroup retained as hidden stub (Unified Counter #2 owns the standalone cashier)
  const cashier2CounterGroup = new THREE.Group();
  cashier2CounterGroup.visible = false;
  root.add(cashier2CounterGroup);

  // Organized Cash Pile #2 beside Standalone Cashier #2
  const cashPile2 = createCashPileAt(CASHIER_2_CASH_PILE_POS.x, CASHIER_2_CASH_PILE_POS.z);
  root.add(cashPile2.group);

  return {
    root,
    cashier2CounterGroup,
    cashPile2,
    setArmyDriveThruOpen: (open: boolean) => {
      leftWallClosed.visible = !open;
      leftWallDriveThru.visible = open;
    },
  };
}
