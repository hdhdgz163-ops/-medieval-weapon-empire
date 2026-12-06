import * as THREE from 'three';
import { createWeaponMeshById, ShopMaterials } from './models';
import { createWallDecorativeShieldMesh } from './weaponModels';
import { FactoryLevel } from './tycoon';
import {
  CASHIER_2_CASH_PILE_POS,
  CASHIER_2_PAD_POS,
  CASHIER_2_QUEUE_SLOTS,
  TycoonWeaponId,
  WeaponLineConfig,
} from './weaponCatalog';
import type { CashPileRig, MechanicalArmRig, WoodenSwordFactoryRig } from './tycoonFactoryModels';

export interface ThemedFactoryExtraAnim {
  themeKind: WeaponLineConfig['themeKind'];
  emberMat?: THREE.MeshStandardMaterial;
  stampingHead?: THREE.Group;
  hammerPivot?: THREE.Group;
  pulleyWheel?: THREE.Mesh;
  crystalMesh?: THREE.Mesh;
  orbitRing?: THREE.Mesh;
}

export interface MechanicalDualLineRig {
  root: THREE.Group;
  mechanicalGears: THREE.Mesh[];
  dualBeltTextures: THREE.CanvasTexture[];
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

/**
 * Evaluates a smooth world-space point & heading angle along one of the two
 * curved side conveyor belts of a Mechanical Dual-Line Factory (side = -1 left, +1 right).
 */
export function getDualConveyorPathPoint(
  side: -1 | 1,
  progress01: number,
  factoryX: number,
  machineZ: number,
  collectionZ: number,
): { x: number; y: number; z: number; yaw: number } {
  const t = Math.max(0, Math.min(1, progress01));
  const outStartX = factoryX + side * 1.08;
  const sideRunX = factoryX + side * 1.72;
  const chuteZ = machineZ + 0.22;
  const turnFrontZ = collectionZ - 0.56;
  const trayEntryX = factoryX + side * 0.58;
  const trayEntryZ = collectionZ - 0.08;
  const beltY = 0.58;

  if (t < 0.22) {
    const u = t / 0.22;
    return {
      x: THREE.MathUtils.lerp(outStartX, sideRunX, u),
      y: beltY,
      z: chuteZ,
      yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2,
    };
  }
  if (t < 0.76) {
    const u = (t - 0.22) / 0.54;
    return {
      x: sideRunX,
      y: beltY,
      z: THREE.MathUtils.lerp(chuteZ, turnFrontZ, u),
      yaw: 0,
    };
  }
  const u = (t - 0.76) / 0.24;
  return {
    x: THREE.MathUtils.lerp(sideRunX, trayEntryX, u),
    y: THREE.MathUtils.lerp(beltY, beltY - 0.06, u),
    z: THREE.MathUtils.lerp(turnFrontZ, trayEntryZ, u),
    yaw: side > 0 ? -Math.PI / 4 : Math.PI / 4,
  };
}

/**
 * Builds the Mechanical Dual-Line Factory 3D upgrade (unlocked after Factory Lv.5):
 * reinforced metallic armor plates, dual exhaust pipes, 4 interlocking rotating gears,
 * and two symmetric side output chutes with curved side conveyor belts converging into
 * the shared front collection platform.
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
    accentMat,
    darkMetalMat,
    glowMat,
    mats,
  } = options;

  const root = new THREE.Group();
  root.visible = false;

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.72,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6b843,
    roughness: 0.26,
    metalness: 0.82,
  });

  // 1. Reinforced metallic armor side cheeks + heavy rear dual industrial chimneys
  for (const side of [-1, 1] as const) {
    const armorPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.44, 1.76),
      armorMat,
    );
    armorPlate.position.set(factoryX + side * 1.18, 1.02, machineZ - 0.04);
    armorPlate.castShadow = true;
    armorPlate.receiveShadow = true;
    root.add(armorPlate);

    const armorGoldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.1, 1.84),
      goldTrimMat,
    );
    armorGoldTrim.position.set(factoryX + side * 1.18, 1.72, machineZ - 0.04);
    root.add(armorGoldTrim);

    // Industrial dual exhaust pipes / chimneys at rear corners
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 1.55, 10),
      darkMetalMat,
    );
    pipe.position.set(factoryX + side * 0.94, 2.38, machineZ - 0.68);
    pipe.castShadow = true;
    root.add(pipe);

    const pipeCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.14, 10),
      goldTrimMat,
    );
    pipeCollar.position.set(factoryX + side * 0.94, 3.04, machineZ - 0.68);
    root.add(pipeCollar);

    const pipeGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10),
      glowMat,
    );
    pipeGlow.position.set(factoryX + side * 0.94, 3.16, machineZ - 0.68);
    root.add(pipeGlow);
  }

  // Front armored mechanical plate sealing the old center chute cleanly
  const frontArmorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.96, 0.24),
    armorMat,
  );
  frontArmorPlate.position.set(factoryX, 0.74, machineZ + 0.92);
  frontArmorPlate.castShadow = true;
  root.add(frontArmorPlate);

  const frontEmblemBand = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.1, 0.28),
    goldTrimMat,
  );
  frontEmblemBand.position.set(factoryX, 1.18, machineZ + 0.92);
  root.add(frontEmblemBand);

  // 2. 4 Interlocking Large Rotating Gears (2 prominent side fly-gears + 2 front-top interlocking drive gears)
  const mechanicalGears: THREE.Mesh[] = [];
  const gearboxCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.24, 0.56),
    armorMat,
  );
  gearboxCap.position.set(factoryX, 2.22, machineZ + 0.36);
  gearboxCap.castShadow = true;
  root.add(gearboxCap);

  for (const side of [-1, 1] as const) {
    const sideFlyGear = createMechanicalToothedGearMesh(0.48, 0.14, goldTrimMat, darkMetalMat);
    sideFlyGear.rotation.z = Math.PI / 2;
    sideFlyGear.position.set(factoryX + side * 1.34, 1.48, machineZ + 0.16);
    root.add(sideFlyGear);
    mechanicalGears.push(sideFlyGear);

    const topDriveGear = createMechanicalToothedGearMesh(0.38, 0.12, goldTrimMat, darkMetalMat);
    topDriveGear.position.set(factoryX + side * 0.36, 2.4, machineZ + 0.36);
    root.add(topDriveGear);
    mechanicalGears.push(topDriveGear);
  }

  // 3. Two Symmetric Side Output Chutes + Two Seamless 90-Degree Corner-Joined Side Conveyor Belts
  const dualBeltTextures: THREE.CanvasTexture[] = [];
  const chuteZ = machineZ + 0.22;
  const turnFrontZ = collectionZ - 0.56;
  const forwardSpan = Math.max(1.2, turnFrontZ - chuteZ);
  const forwardMidZ = (chuteZ + turnFrontZ) * 0.5;
  const cornerBeltMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.66,
    metalness: 0.08,
  });
  const cornerAccentMat = new THREE.MeshStandardMaterial({
    color: badgeColorCss,
    roughness: 0.5,
    metalness: 0.18,
  });

  for (const side of [-1, 1] as const) {
    const sideRunX = factoryX + side * 1.72;
    const beltTexOut = createThemedConveyorBeltTexture(badgeColorCss);
    beltTexOut.repeat.set(1, 0.8);
    const beltTexRun = createThemedConveyorBeltTexture(badgeColorCss);
    beltTexRun.repeat.set(1, 2.2);
    const beltTexIn = createThemedConveyorBeltTexture(badgeColorCss);
    beltTexIn.repeat.set(1, 1.0);
    dualBeltTextures.push(beltTexOut, beltTexRun, beltTexIn);

    // Side Output Chute Portal on left/right machine wall
    const chuteArch = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.74, 0.86),
      darkMetalMat,
    );
    chuteArch.position.set(factoryX + side * 1.24, 0.72, chuteZ);
    chuteArch.castShadow = true;
    root.add(chuteArch);

    const chuteHood = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.12, 0.94),
      goldTrimMat,
    );
    chuteHood.position.set(factoryX + side * 1.26, 1.1, chuteZ);
    root.add(chuteHood);

    const chuteDark = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.5, 0.62),
      new THREE.MeshBasicMaterial({ color: 0x0b1120 }),
    );
    chuteDark.position.set(factoryX + side * 1.26, 0.68, chuteZ);
    root.add(chuteDark);

    // Segment A: Outward horizontal chute conveyor (machine wall -> Rear 90° Corner Joint)
    const outStartX = factoryX + side * 1.12;
    const outEndX = sideRunX - side * 0.34;
    const outSpan = Math.max(0.24, Math.abs(outEndX - outStartX));
    const outMidX = (outStartX + outEndX) * 0.5;
    const outFrame = new THREE.Mesh(
      new THREE.BoxGeometry(outSpan + 0.08, 0.22, 0.76),
      darkMetalMat,
    );
    outFrame.position.set(outMidX, 0.36, chuteZ);
    outFrame.castShadow = true;
    outFrame.receiveShadow = true;
    root.add(outFrame);

    const outBelt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, outSpan + 0.06),
      new THREE.MeshStandardMaterial({ map: beltTexOut, roughness: 0.66 }),
    );
    outBelt.rotation.x = -Math.PI / 2;
    outBelt.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    outBelt.position.set(outMidX, 0.485, chuteZ);
    root.add(outBelt);

    // Continuous back outer brass rail across Segment A + Rear 90° Corner Joint
    const outBackRailStart = outStartX;
    const outBackRailEnd = sideRunX + side * 0.39;
    const outBackRailLen = Math.abs(outBackRailEnd - outBackRailStart);
    const outBackRail = new THREE.Mesh(
      new THREE.BoxGeometry(outBackRailLen, 0.12, 0.06),
      goldTrimMat,
    );
    outBackRail.position.set((outBackRailStart + outBackRailEnd) * 0.5, 0.52, chuteZ - 0.36);
    root.add(outBackRail);

    // Inner front brass rail on Segment A meeting Segment B's inner rail cleanly
    const outFrontRailEnd = sideRunX - side * 0.36;
    const outFrontRailLen = Math.abs(outFrontRailEnd - outStartX) + 0.04;
    const outFrontRail = new THREE.Mesh(
      new THREE.BoxGeometry(outFrontRailLen, 0.12, 0.06),
      goldTrimMat,
    );
    outFrontRail.position.set((outStartX + outFrontRailEnd) * 0.5, 0.52, chuteZ + 0.36);
    root.add(outFrontRail);

    // Corner Joint #1 (Rear 90° Square Joint matching belt width 0.76, height 0.22, and brass trim)
    const rearCornerBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, 0.76),
      darkMetalMat,
    );
    rearCornerBlock.position.set(sideRunX, 0.36, chuteZ);
    rearCornerBlock.castShadow = true;
    rearCornerBlock.receiveShadow = true;
    root.add(rearCornerBlock);

    const rearCornerPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.26, 0.62),
      armorMat,
    );
    rearCornerPedestal.position.set(sideRunX, 0.13, chuteZ);
    rearCornerPedestal.castShadow = true;
    root.add(rearCornerPedestal);

    const rearCornerDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.64),
      cornerBeltMat,
    );
    rearCornerDeck.rotation.x = -Math.PI / 2;
    rearCornerDeck.position.set(sideRunX, 0.487, chuteZ);
    root.add(rearCornerDeck);

    const rearTurnStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.01, 0.08),
      cornerAccentMat,
    );
    rearTurnStripe.rotation.y = side > 0 ? Math.PI / 4 : -Math.PI / 4;
    rearTurnStripe.position.set(sideRunX, 0.491, chuteZ);
    root.add(rearTurnStripe);

    // Mitered brass corner posts at Rear outer & inner 90° intersections
    const rearOuterPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, 0.085),
      goldTrimMat,
    );
    rearOuterPost.position.set(sideRunX + side * 0.36, 0.525, chuteZ - 0.36);
    root.add(rearOuterPost);

    const rearInnerPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, 0.085),
      goldTrimMat,
    );
    rearInnerPost.position.set(sideRunX - side * 0.36, 0.525, chuteZ + 0.36);
    root.add(rearInnerPost);

    // Segment B: Main Forward Side Conveyor Run (+Z toward front collection tray)
    const runFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, forwardSpan),
      darkMetalMat,
    );
    runFrame.position.set(sideRunX, 0.36, forwardMidZ);
    runFrame.castShadow = true;
    runFrame.receiveShadow = true;
    root.add(runFrame);

    // Support legs under side conveyor
    for (const legZ of [chuteZ + 0.68, turnFrontZ - 0.68]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.26, 0.14),
        armorMat,
      );
      leg.position.set(sideRunX, 0.13, legZ);
      root.add(leg);
    }

    // Outer brass guide rail spanning continuously from Rear Corner Joint to Front Corner Joint
    const outerRailLen = forwardSpan + 0.72;
    const outerRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, outerRailLen),
      goldTrimMat,
    );
    outerRail.position.set(sideRunX + side * 0.36, 0.52, forwardMidZ);
    root.add(outerRail);

    // Inner brass guide rail running cleanly between Rear inner corner and Front inner corner
    const innerRailLen = Math.max(0.4, forwardSpan - 0.72);
    const innerRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, innerRailLen),
      goldTrimMat,
    );
    innerRail.position.set(sideRunX - side * 0.36, 0.52, forwardMidZ);
    root.add(innerRail);

    const runBelt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, Math.max(0.5, forwardSpan - 0.58)),
      new THREE.MeshStandardMaterial({ map: beltTexRun, roughness: 0.66 }),
    );
    runBelt.rotation.x = -Math.PI / 2;
    runBelt.position.set(sideRunX, 0.485, forwardMidZ);
    root.add(runBelt);

    // Corner Joint #2 (Front Corner Joint seamlessly welding Segment B into Segment C with zero gap)
    const frontCornerBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, 0.76),
      darkMetalMat,
    );
    frontCornerBlock.position.set(sideRunX, 0.36, turnFrontZ);
    frontCornerBlock.castShadow = true;
    frontCornerBlock.receiveShadow = true;
    root.add(frontCornerBlock);

    const frontCornerFillet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16),
      darkMetalMat,
    );
    frontCornerFillet.position.set(sideRunX, 0.36, turnFrontZ);
    frontCornerFillet.receiveShadow = true;
    root.add(frontCornerFillet);

    const frontCornerPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.26, 0.62),
      armorMat,
    );
    frontCornerPedestal.position.set(sideRunX, 0.13, turnFrontZ);
    frontCornerPedestal.castShadow = true;
    root.add(frontCornerPedestal);

    const frontCornerDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.64),
      cornerBeltMat,
    );
    frontCornerDeck.rotation.x = -Math.PI / 2;
    frontCornerDeck.position.set(sideRunX, 0.487, turnFrontZ);
    root.add(frontCornerDeck);

    const frontCornerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.325, 16),
      cornerBeltMat,
    );
    frontCornerDisc.rotation.x = -Math.PI / 2;
    frontCornerDisc.position.set(sideRunX, 0.488, turnFrontZ);
    root.add(frontCornerDisc);

    const frontTurnStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.01, 0.08),
      cornerAccentMat,
    );
    frontTurnStripe.rotation.y = side > 0 ? -Math.PI / 4 : Math.PI / 4;
    frontTurnStripe.position.set(sideRunX, 0.491, turnFrontZ);
    root.add(frontTurnStripe);

    // Front Corner outer brass guard & corner posts sealing the bend
    const frontOuterCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.12, 0.06),
      goldTrimMat,
    );
    frontOuterCap.position.set(sideRunX + side * 0.16, 0.52, turnFrontZ + 0.36);
    root.add(frontOuterCap);

    const frontOuterPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, 0.085),
      goldTrimMat,
    );
    frontOuterPost.position.set(sideRunX + side * 0.36, 0.525, turnFrontZ + 0.36);
    root.add(frontOuterPost);

    const frontInnerPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, 0.085),
      goldTrimMat,
    );
    frontInnerPost.position.set(sideRunX - side * 0.36, 0.525, turnFrontZ - 0.36);
    root.add(frontInnerPost);

    // Segment C: Converging chute feeding seamlessly from Front Corner Joint into collection tray
    const dx = factoryX + side * 0.68 - sideRunX;
    const dz = collectionZ - 0.14 - turnFrontZ;
    const inLen = Math.hypot(dx, dz);
    const inAngle = Math.atan2(dx, dz);
    const inMidX = (sideRunX + (factoryX + side * 0.68)) * 0.5;
    const inMidZ = (turnFrontZ + (collectionZ - 0.14)) * 0.5;

    const inGroup = new THREE.Group();
    inGroup.position.set(inMidX, 0, inMidZ);
    inGroup.rotation.y = inAngle;

    const inFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, inLen + 0.16),
      darkMetalMat,
    );
    inFrame.position.y = 0.36;
    inFrame.castShadow = true;
    inFrame.receiveShadow = true;
    inGroup.add(inFrame);

    for (const rx of [-0.36, 0.36]) {
      const inRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.12, inLen + 0.08),
        goldTrimMat,
      );
      inRail.position.set(rx, 0.52, 0);
      inGroup.add(inRail);
    }

    const inBelt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, inLen + 0.04),
      new THREE.MeshStandardMaterial({ map: beltTexIn, roughness: 0.66 }),
    );
    inBelt.rotation.x = -Math.PI / 2;
    inBelt.position.y = 0.485;
    inGroup.add(inBelt);
    root.add(inGroup);
  }

  // 4. Two independent weapon meshes gliding on Left (Lane 1) and Right (Lane 2) belts
  const lane1WeaponMesh = createWeaponMeshById(weaponId, mats, 1);
  lane1WeaponMesh.scale.setScalar(0.78);
  lane1WeaponMesh.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  lane1WeaponMesh.visible = false;
  root.add(lane1WeaponMesh);

  const lane2WeaponMesh = createWeaponMeshById(weaponId, mats, 1);
  lane2WeaponMesh.scale.setScalar(0.78);
  lane2WeaponMesh.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  lane2WeaponMesh.visible = false;
  root.add(lane2WeaponMesh);

  return {
    root,
    mechanicalGears,
    dualBeltTextures,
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
 * Builds Factories #2..#6 with distinct cartoon-tycoon silhouettes, animations,
 * Lv.1 -> Lv.5 visual upgrades, moving conveyor belt, mechanical arm, and 16-slot collection platform.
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
  const beltMidZ = (machineZ + 1.02 + collectionZ - 0.85) * 0.5;
  const beltLen = Math.max(1.4, (collectionZ - 0.85) - (machineZ + 1.02));

  const primaryMat = new THREE.MeshStandardMaterial({
    color: config.primaryHex,
    roughness: 0.42,
    metalness: 0.32,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: config.secondaryHex,
    roughness: 0.48,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accentHex,
    roughness: 0.28,
    metalness: 0.65,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: config.glowHex,
    emissive: config.glowHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.6,
  });

  // Base machine group
  const machineGroup = new THREE.Group();
  machineGroup.position.set(fx, 0, machineZ);
  root.add(machineGroup);

  // Clean chamfered plinth + machine body
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.26, 2.25), darkMetalMat);
  basePlinth.position.y = 0.13;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  machineGroup.add(basePlinth);

  const mainHousing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.5, 1.85), primaryMat);
  mainHousing.position.set(0, 1.01, -0.05);
  mainHousing.castShadow = true;
  mainHousing.receiveShadow = true;
  machineGroup.add(mainHousing);

  // Brass corner trim rails
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.14, 1.98), accentMat);
  topTrim.position.set(0, 1.8, -0.05);
  topTrim.castShadow = true;
  machineGroup.add(topTrim);

  // Front output chute arch
  const chuteFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.38), secondaryMat);
  chuteFrame.position.set(0, 0.72, 0.94);
  chuteFrame.castShadow = true;
  machineGroup.add(chuteFrame);

  const chuteOpening = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.42), darkMetalMat);
  chuteOpening.position.set(0, 0.64, 0.96);
  machineGroup.add(chuteOpening);

  // Core glowing energy / ember window + animated press ram (common contract fields)
  const furnaceGlowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.46, 0.08), glowMat);
  furnaceGlowMesh.position.set(0, 1.38, 0.91);
  machineGroup.add(furnaceGlowMesh);

  const pressRamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.68), accentMat);
  pressRamMesh.position.set(0, 1.35, 0.25);
  machineGroup.add(pressRamMesh);

  // Side rotating gears
  const rotatingGears: THREE.Mesh[] = [];
  const gearGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 8);
  for (const side of [-1, 1]) {
    const gear = new THREE.Mesh(gearGeo, accentMat);
    gear.rotation.z = Math.PI / 2;
    gear.position.set(side * 1.24, 1.05, 0.18);
    gear.castShadow = true;
    machineGroup.add(gear);
    rotatingGears.push(gear);
  }

  // Distinct signature silhouette & animated feature per factory theme
  const themeExtra: ThemedFactoryExtraAnim = { themeKind: config.themeKind };
  if (config.themeKind === 'iron_forge') {
    // Tall steel-blue & charcoal forge chimney + warm glowing orange ember hearth
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.75, 8), darkMetalMat);
    chimney.position.set(-0.62, 2.65, -0.35);
    chimney.castShadow = true;
    machineGroup.add(chimney);

    const chimneyBand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 8), accentMat);
    chimneyBand.position.set(-0.62, 3.25, -0.35);
    machineGroup.add(chimneyBand);

    const emberCore = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 8), glowMat);
    emberCore.position.set(-0.62, 3.55, -0.35);
    machineGroup.add(emberCore);
    themeExtra.emberMat = glowMat;

    // Anvil crest sign on roof
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.34), secondaryMat);
    anvilBase.position.set(0.45, 2.02, 0);
    machineGroup.add(anvilBase);
  } else if (config.themeKind === 'shield_press') {
    // Royal Purple & Gold twin-column vertical stamping press
    for (const sx of [-0.75, 0.75]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.38, 10), accentMat);
      col.position.set(sx, 2.52, 0);
      col.castShadow = true;
      machineGroup.add(col);
    }
    const crownBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.28, 0.56), primaryMat);
    crownBar.position.set(0, 3.22, 0);
    crownBar.castShadow = true;
    machineGroup.add(crownBar);

    const stampingHead = new THREE.Group();
    stampingHead.position.set(0, 2.55, 0);
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 10), darkMetalMat);
    piston.position.y = 0.25;
    stampingHead.add(piston);
    const dieBlock = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 0.78), accentMat);
    dieBlock.castShadow = true;
    stampingHead.add(dieBlock);
    machineGroup.add(stampingHead);
    themeExtra.stampingHead = stampingHead;
  } else if (config.themeKind === 'axe_hammer') {
    // Royal Spear Workshop (ورشة الرماح الملكية): crimson & gold forge arch, striking smith arm & crossed royal spears emblem
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4, 0.3), secondaryMat);
    archL.position.set(-0.88, 2.5, -0.2);
    machineGroup.add(archL);
    const archR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4, 0.3), secondaryMat);
    archR.position.set(0.88, 2.5, -0.2);
    machineGroup.add(archR);

    // Crossed Royal Spears rooftop crest
    for (const dir of [-1, 1]) {
      const crestSpear = createWeaponMeshById('battleAxe', mats, 1);
      crestSpear.scale.setScalar(0.95);
      crestSpear.position.set(dir * 0.14, 2.75, -0.15);
      crestSpear.rotation.z = dir * -0.58;
      machineGroup.add(crestSpear);
    }

    const hammerPivot = new THREE.Group();
    hammerPivot.position.set(0, 2.45, -0.45);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.25), mats.darkWood);
    handle.position.set(0, 0, 0.58);
    hammerPivot.add(handle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 0.44), secondaryMat);
    head.position.set(0, 0, 1.15);
    head.castShadow = true;
    hammerPivot.add(head);
    const headBand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.48), accentMat);
    headBand.position.set(0, 0, 1.15);
    hammerPivot.add(headBand);
    machineGroup.add(hammerPivot);
    themeExtra.hammerPivot = hammerPivot;
  } else if (config.themeKind === 'fletcher_bow') {
    // Emerald Green & Gold Fletcher Workshop with upright bow-stringing frame & pulley wheel
    for (const sx of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.42, 0.18), mats.wood);
      post.position.set(sx, 2.52, -0.1);
      post.castShadow = true;
      machineGroup.add(post);
    }
    const bowArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.08, 8, 16, Math.PI),
      accentMat,
    );
    bowArc.position.set(0, 2.48, -0.1);
    machineGroup.add(bowArc);

    const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 14), accentMat);
    pulleyWheel.position.set(0, 2.42, 0.25);
    machineGroup.add(pulleyWheel);
    themeExtra.pulleyWheel = pulleyWheel;
  } else if (config.themeKind === 'arcane_reactor') {
    // Obsidian, Cyan & Gold Arcane Crystal Reactor with floating rotating crystal & orbit ring
    for (const sx of [-0.76, 0.76]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 6), accentMat);
      spire.position.set(sx, 2.45, -0.1);
      spire.castShadow = true;
      machineGroup.add(spire);
    }
    const crystalMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    crystalMesh.scale.set(0.82, 1.42, 0.82);
    crystalMesh.position.set(0, 2.95, 0);
    machineGroup.add(crystalMesh);

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.048, 8, 24), accentMat);
    orbitRing.position.set(0, 2.95, 0);
    orbitRing.rotation.x = Math.PI / 3;
    machineGroup.add(orbitRing);
    themeExtra.crystalMesh = crystalMesh;
    themeExtra.orbitRing = orbitRing;
  }

  // Visual Level Upgrade Groups (Lv.1 .. Lv.5 progressive machine upgrades)
  const levelGroups = {
    1: new THREE.Group(),
    2: new THREE.Group(),
    3: new THREE.Group(),
    4: new THREE.Group(),
    5: new THREE.Group(),
  } as Record<FactoryLevel, THREE.Group>;

  // Lv.2: Side brass hopper & gauge
  const lv2Hopper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.82), secondaryMat);
  lv2Hopper.position.set(-1.38, 1.15, -0.2);
  lv2Hopper.castShadow = true;
  levelGroups[2].add(lv2Hopper);

  // Lv.3: Right auxiliary energy tank + brass collar
  const lv3Tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.18, 10), accentMat);
  lv3Tank.position.set(1.38, 1.18, -0.15);
  lv3Tank.castShadow = true;
  levelGroups[3].add(lv3Tank);

  // Lv.4: Twin glowing conduit tubes on roof
  for (const sx of [-1.06, 1.06]) {
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.32, 8), glowMat);
    conduit.position.set(sx, 1.85, 0.65);
    levelGroups[4].add(conduit);
  }

  // Lv.5: Royal gilded crest halo / twin golden finials
  for (const sx of [-1.14, 1.14]) {
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
    finial.position.set(sx, 2.68, 0.65);
    levelGroups[5].add(finial);
  }

  for (const lv of [1, 2, 3, 4, 5] as FactoryLevel[]) {
    levelGroups[lv].visible = lv === 1;
    machineGroup.add(levelGroups[lv]);
  }

  // Single-Line Center Conveyor Group (hidden automatically once Mechanical Dual-Line upgrade is activated)
  const singleConveyorGroup = new THREE.Group();
  root.add(singleConveyorGroup);

  const beltTex = createThemedConveyorBeltTexture(config.badgeColorCss);
  const beltFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.16, beltLen + 0.18),
    darkMetalMat,
  );
  beltFrame.position.set(fx, 0.42, beltMidZ);
  beltFrame.castShadow = true;
  beltFrame.receiveShadow = true;
  singleConveyorGroup.add(beltFrame);

  for (const sx of [-0.54, 0.54]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, beltLen + 0.16), accentMat);
    rail.position.set(fx + sx, 0.56, beltMidZ);
    singleConveyorGroup.add(rail);
  }

  const conveyorBeltStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, beltLen),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.7 }),
  );
  conveyorBeltStrip.rotation.x = -Math.PI / 2;
  conveyorBeltStrip.position.set(fx, 0.515, beltMidZ);
  singleConveyorGroup.add(conveyorBeltStrip);

  const conveyorRollers: THREE.Mesh[] = [];
  const rollerGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8);
  for (let r = 0; r < 4; r++) {
    const roller = new THREE.Mesh(rollerGeo, mats.steel);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(fx, 0.46, machineZ + 1.15 + (r / 3) * (beltLen - 0.15));
    singleConveyorGroup.add(roller);
    conveyorRollers.push(roller);
  }

  const beltSlatGroup = new THREE.Group();
  beltSlatGroup.position.set(fx, 0, beltMidZ);
  singleConveyorGroup.add(beltSlatGroup);

  const conveyorSlats: THREE.Mesh[] = [];
  const slatGeo = new THREE.BoxGeometry(0.94, 0.02, 0.055);
  for (let s = 0; s < 6; s++) {
    const slat = new THREE.Mesh(slatGeo, accentMat);
    slat.position.set(0, 0.525, -0.75 + s * (1.5 / 6));
    beltSlatGroup.add(slat);
    conveyorSlats.push(slat);
  }

  // Weapon riding single conveyor belt
  const conveyorSword = createWeaponMeshById(config.weaponId, mats, 1);
  conveyorSword.scale.setScalar(0.8);
  conveyorSword.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  conveyorSword.position.set(fx, 0.62, machineZ + 1.1);
  conveyorSword.visible = false;
  singleConveyorGroup.add(conveyorSword);

  // Articulated Mechanical Arm beside single conveyor
  const mechanicalArm = createCompactMechanicalArm(config.weaponId, accentMat, darkMetalMat, mats);
  mechanicalArm.root.position.set(fx + 0.92, 0.04, collectionZ - 0.92);
  singleConveyorGroup.add(mechanicalArm.root);

  // Mechanical Dual-Line Upgrade Assembly (hidden until unlocked after Lv.5)
  const mechanicalUpgrade = createMechanicalDualLineAssembly({
    weaponId: config.weaponId,
    factoryX: fx,
    machineZ,
    collectionZ,
    badgeColorCss: config.badgeColorCss,
    accentMat,
    darkMetalMat,
    glowMat,
    mats,
  });
  root.add(mechanicalUpgrade.root);

  // Organized 16-slot Collection Platform
  const collectionTrayGroup = new THREE.Group();
  collectionTrayGroup.position.set(fx, 0.04, collectionZ);
  root.add(collectionTrayGroup);

  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.44, 1.56), primaryMat);
  trayBase.position.y = 0.22;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  collectionTrayGroup.add(trayBase);

  const trayTop = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 1.46), secondaryMat);
  trayTop.position.y = 0.46;
  trayTop.receiveShadow = true;
  collectionTrayGroup.add(trayTop);

  const collectionStateStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 0.06, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
  );
  collectionStateStrip.position.set(0, 0.49, 0.74);
  collectionTrayGroup.add(collectionStateStrip);

  const pickupZoneRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.32, 28),
    new THREE.MeshBasicMaterial({
      color: config.accentHex,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pickupZoneRing.rotation.x = -Math.PI / 2;
  pickupZoneRing.position.set(0, 0.012, 0.42);
  collectionTrayGroup.add(pickupZoneRing);

  const collectionSlotCradles: THREE.Group[] = [];
  const collectionSwords: THREE.Group[] = [];
  const collectionSwordAnimScales: number[] = [];

  for (let i = 0; i < 16; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4) % 2;
    const layer = Math.floor(i / 8);
    const sx = (col - 1.5) * 0.48;
    const sz = (row - 0.5) * 0.56;
    const sy = 0.53 + layer * 0.24;

    const cradle = new THREE.Group();
    cradle.position.set(sx, 0.49, sz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.42), darkMetalMat);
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

  // Status billboard floating cleanly above machine
  const statusCanvas = document.createElement('canvas');
  statusCanvas.width = 384;
  statusCanvas.height = 192;
  const statusTexture = new THREE.CanvasTexture(statusCanvas);
  statusTexture.colorSpace = THREE.SRGBColorSpace;
  const statusBillboard = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: statusTexture, transparent: true, depthTest: false }),
  );
  statusBillboard.position.set(fx, 3.85, machineZ + 0.35);
  statusBillboard.scale.set(2.15, 1.06, 1);
  statusBillboard.renderOrder = 22;
  root.add(statusBillboard);

  const maxBadgeSprite = createThemedMaxBadge(mats);
  maxBadgeSprite.position.set(fx, 1.55, collectionZ);
  root.add(maxBadgeSprite);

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
    collectionWorldPos: { x: fx, z: collectionZ + 0.65 },
    singleConveyorGroup,
    mechanicalUpgrade,
    themeExtra,
  };
}

export function animateThemedFactoryExtra(
  rig: ExtendedWeaponFactoryRig,
  dt: number,
  elapsed: number,
  isRunning: boolean,
): void {
  const extra = rig.themeExtra;
  if (!extra) return;

  if (extra.emberMat) {
    extra.emberMat.emissiveIntensity = isRunning
      ? 0.85 + Math.sin(elapsed * 7.2) * 0.35
      : 0.35;
  }
  if (extra.stampingHead) {
    const cycle = isRunning ? Math.abs(Math.sin(elapsed * 3.8)) : 1;
    extra.stampingHead.position.y = 2.15 + cycle * 0.45;
  }
  if (extra.hammerPivot) {
    const strike = isRunning ? Math.pow(Math.abs(Math.sin(elapsed * 3.2)), 3) : 0.2;
    extra.hammerPivot.rotation.x = -0.52 + strike * 0.68;
  }
  if (extra.pulleyWheel && isRunning) {
    extra.pulleyWheel.rotation.z += dt * 3.4;
  }
  if (extra.crystalMesh) {
    extra.crystalMesh.rotation.y += dt * (isRunning ? 2.4 : 0.6);
    extra.crystalMesh.position.y = 2.95 + Math.sin(elapsed * 2.8) * 0.14;
  }
  if (extra.orbitRing) {
    extra.orbitRing.rotation.z += dt * (isRunning ? 1.9 : 0.45);
    extra.orbitRing.rotation.y += dt * 0.9;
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
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accentHex,
    roughness: 0.3,
    metalness: 0.6,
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
  woodTop.position.y = 0.81;
  woodTop.castShadow = true;
  woodTop.receiveShadow = true;
  root.add(woodTop);

  // Recessed plush royal cloth runner atop the display counter
  const velvetTop = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.03, 1.06), primaryMat);
  velvetTop.position.y = 0.875;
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

  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.05, 1.32), gildedMat);
  trimBar.position.y = 0.86;
  root.add(trimBar);

  // Back royal oak display frame pushed to rear edge and raised cleanly above tall upper-tier weapons
  for (const sx of [-1.32, 1.32]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.34, 10), royalOakMat);
    post.position.set(sx, 1.5, -0.56);
    post.castShadow = true;
    root.add(post);

    const postRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.08, 10), gildedMat);
    postRing.position.set(sx, 2.14, -0.56);
    root.add(postRing);

    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), gildedMat);
    finialOrb.position.set(sx, 2.26, -0.56);
    root.add(finialOrb);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.16), primaryMat);
  topRail.position.set(0, 2.08, -0.56);
  topRail.castShadow = true;
  root.add(topRail);
  const topGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.045, 0.18), gildedMat);
  topGoldTrim.position.set(0, 2.17, -0.56);
  root.add(topGoldTrim);

  // 6 real physical weapon display slots + gilded display pads (spacious non-overlapping 2 / 4 / 6 layouts)
  const slots: THREE.Group[] = [];
  const slotPads: THREE.Mesh[] = [];
  const padGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.04, 12);
  for (let i = 0; i < 6; i++) {
    const pad = new THREE.Mesh(padGeo, accentMat);
    pad.position.set(0, 0.9, 0.24);
    pad.visible = i < 2;
    root.add(pad);
    slotPads.push(pad);

    const slot = new THREE.Group();
    slot.position.set(0, 1.02, 0.24);
    const wMesh = createWeaponMeshById(config.weaponId, mats, 1);
    wMesh.scale.setScalar(0.66);
    if (config.weaponId === 'knightShield') {
      wMesh.rotation.set(-0.14, 0, 0);
    } else if (config.weaponId === 'royalBow') {
      wMesh.rotation.set(-0.08, 0, 0.14);
    } else {
      wMesh.rotation.set(-0.14, 0.12, -0.14);
    }
    slot.add(wMesh);
    slot.visible = false;
    root.add(slot);
    slots.push(slot);
  }

  // Gilded Upper-Tier Riser Shelf (revealed automatically when Display Rack is upgraded to Lv.2 = 4 or Lv.3 = 6)
  const upperTierShelf = new THREE.Group();
  upperTierShelf.visible = false;
  const riserBoard = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.06, 0.42), royalOakMat);
  riserBoard.position.set(0, 1.15, -0.24);
  riserBoard.castShadow = true;
  riserBoard.receiveShadow = true;
  upperTierShelf.add(riserBoard);
  const riserGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.04, 0.46), gildedMat);
  riserGoldTrim.position.set(0, 1.16, -0.24);
  upperTierShelf.add(riserGoldTrim);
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

const RACK_SLOT_LAYOUTS: Record<2 | 4 | 6, Array<{ x: number; y: number; z: number }>> = {
  2: [
    { x: -0.62, y: 1.02, z: 0.08 },
    { x: 0.62, y: 1.02, z: 0.08 },
  ],
  4: [
    { x: -0.66, y: 1.0, z: 0.28 },
    { x: 0.66, y: 1.0, z: 0.28 },
    { x: -0.66, y: 1.3, z: -0.24 },
    { x: 0.66, y: 1.3, z: -0.24 },
  ],
  6: [
    { x: -0.9, y: 1.0, z: 0.28 },
    { x: 0, y: 1.0, z: 0.28 },
    { x: 0.9, y: 1.0, z: 0.28 },
    { x: -0.9, y: 1.3, z: -0.24 },
    { x: 0, y: 1.3, z: -0.24 },
    { x: 0.9, y: 1.3, z: -0.24 },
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
        rig.slots[i].position.set(pt.x, pt.y, pt.z);
        if (rig.slotPads[i]) {
          rig.slotPads[i].position.set(pt.x, pt.y - 0.1, pt.z);
        }
      }
    }
  }

  rig.lastCount = clamped;
  for (let i = 0; i < rig.slots.length; i++) {
    rig.slots[i].visible = i < clamped;
  }
}

function createCleanCreamTileFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Smooth matte warm beige floor matching Hall 1 (no stone noise, eye-friendly)
    ctx.fillStyle = '#c8b699';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 256;
    const seam = 3;
    const tones = ['#d5c4a8', '#d2c0a3', '#d4c3a6', '#d6c6aa'];
    for (let gy = 0; gy < 2; gy++) {
      for (let gx = 0; gx < 2; gx++) {
        ctx.fillStyle = tones[gy * 2 + gx];
        ctx.beginPath();
        ctx.roundRect(gx * tile + seam * 0.5, gy * tile + seam * 0.5, tile - seam, tile - seam, 6);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6.4, 6.85);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds Hall 2 (الجناح الملكي — West Royal Wing) seamlessly connected to Hall 1
 * with matching matte warm beige floor, widened spacing for pushed-back factories,
 * warm matte royal carpets under display racks, polished Cashier #2 counter, and Cash Pile #2.
 */
export function createHall2RoyalWingRig(
  mats: ShopMaterials,
  createCashPileAt: (x: number, z: number) => CashPileRig,
): Hall2RoyalWingRig {
  const root = new THREE.Group();
  root.name = 'hall2_royal_wing';
  root.visible = false;

  // Expanded Hall 2 footprint: X in [-35.2, -13.1], Z in [-15.60, +8.94] (+3.0m north matching Hall 1)
  const hallW = 22.1;
  const hallD = 24.54;
  const centerX = -24.15;
  const centerZ = -3.33;

  const tileTex = createCleanCreamTileFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.93,
    metalness: 0.0,
  });
  const ivoryWallMat = new THREE.MeshStandardMaterial({
    color: 0xf1e6d2,
    roughness: 0.84,
    metalness: 0.0,
  });
  const sandstonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xdccaa8,
    roughness: 0.82,
    metalness: 0.02,
  });
  const bronzeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    roughness: 0.42,
    metalness: 0.55,
  });
  const lightOakMat = new THREE.MeshStandardMaterial({
    color: 0xc29560,
    roughness: 0.72,
    metalness: 0.02,
  });

  // 1. Matte Warm Beige Floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(hallW, 0.08, hallD), floorMat);
  floor.position.set(centerX, -0.02, centerZ);
  floor.receiveShadow = true;
  root.add(floor);

  // Matte-gold transition threshold strip at X = -13.20 connecting Hall 1 & Hall 2
  const thresholdStrip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 22.6), bronzeTrimMat);
  thresholdStrip.position.set(-13.2, 0.016, centerZ);
  thresholdStrip.receiveShadow = true;
  root.add(thresholdStrip);

  // 2. Warm Ivory Perimeter Walls (Back -Z = -15.60, West -X = -35.2, Low South Parapet +Z = 8.94)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.4, 3.55, 0.42), ivoryWallMat);
  backWall.position.set(centerX, 1.775, -15.6);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  root.add(backWall);

  const backCornice = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.6, 0.22, 0.62), sandstonePlinthMat);
  backCornice.position.set(centerX, 3.6, -15.58);
  root.add(backCornice);

  const backDado = new THREE.Mesh(new THREE.BoxGeometry(hallW, 0.1, 0.08), lightOakMat);
  backDado.position.set(centerX, 1.08, -15.34);
  root.add(backDado);

  // Solid West Wall (visible before Army Drive-Thru is built)
  const westWallClosed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, hallD + 0.2), ivoryWallMat);
  westWallClosed.position.set(-35.2, 1.775, centerZ);
  westWallClosed.castShadow = true;
  westWallClosed.receiveShadow = true;
  root.add(westWallClosed);

  // Drive-Thru West Wall with real framed delivery window cutout at Z in [-4.65, -1.35], Y in [1.05, 2.65]
  const westWallDriveThru = new THREE.Group();
  westWallDriveThru.visible = false;
  root.add(westWallDriveThru);

  // North solid segment: Z in [-15.70, -4.65] (len = 11.05, center = -10.175)
  const westNorthSeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, 11.05), ivoryWallMat);
  westNorthSeg.position.set(-35.2, 1.775, -10.175);
  westNorthSeg.castShadow = true;
  westNorthSeg.receiveShadow = true;
  westWallDriveThru.add(westNorthSeg);

  // South solid segment: Z in [-1.35, +9.04] (len = 10.39, center = +3.845)
  const westSouthSeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, 10.39), ivoryWallMat);
  westSouthSeg.position.set(-35.2, 1.775, 3.845);
  westSouthSeg.castShadow = true;
  westSouthSeg.receiveShadow = true;
  westWallDriveThru.add(westSouthSeg);

  // Lower wall sill under window: Z in [-4.65, -1.35] (len = 3.30, center = -3.0), Y in [0, 1.05]
  const westWindowBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 3.3), ivoryWallMat);
  westWindowBase.position.set(-35.2, 0.525, -3.0);
  westWindowBase.castShadow = true;
  westWindowBase.receiveShadow = true;
  westWallDriveThru.add(westWindowBase);

  // Upper lintel above window: Y in [2.65, 3.55] (h = 0.90, center = 3.10)
  const westWindowLintel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 3.3), ivoryWallMat);
  westWindowLintel.position.set(-35.2, 3.1, -3.0);
  westWindowLintel.castShadow = true;
  westWindowLintel.receiveShadow = true;
  westWallDriveThru.add(westWindowLintel);

  // Heavy dark timber & bronze window casing around the Drive-Thru opening
  const windowSillBoard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 3.56), mats.darkWood);
  windowSillBoard.position.set(-35.2, 1.08, -3.0);
  windowSillBoard.castShadow = true;
  westWallDriveThru.add(windowSillBoard);

  const windowHeaderBeam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 3.58), mats.darkWood);
  windowHeaderBeam.position.set(-35.2, 2.66, -3.0);
  westWallDriveThru.add(windowHeaderBeam);

  for (const jz of [-4.68, -1.32]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.66, 0.16), mats.darkWood);
    jamb.position.set(-35.2, 1.86, jz);
    westWallDriveThru.add(jamb);
    const bronzeBand = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.2), bronzeTrimMat);
    bronzeBand.position.set(-35.2, 1.86, jz);
    westWallDriveThru.add(bronzeBand);
  }

  const westCornice = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, hallD + 0.4), sandstonePlinthMat);
  westCornice.position.set(-35.18, 3.6, centerZ);
  root.add(westCornice);

  const southParapet = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.4, 0.92, 0.38), ivoryWallMat);
  southParapet.position.set(centerX, 0.46, 8.94);
  southParapet.castShadow = true;
  southParapet.receiveShadow = true;
  root.add(southParapet);

  const southCap = new THREE.Mesh(new THREE.BoxGeometry(hallW + 0.55, 0.14, 0.54), sandstonePlinthMat);
  southCap.position.set(centerX, 0.98, 8.94);
  root.add(southCap);

  // Decorative Stone Columns along Back & West walls (kept clear of Drive-Thru window Z in [-4.8, -1.2])
  for (const px of [-34.6, -28.0, -21.4, -14.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.45, 0.38), sandstonePlinthMat);
    col.position.set(px, 1.725, -15.32);
    col.castShadow = true;
    root.add(col);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.44), bronzeTrimMat);
    band.position.set(px, 1.08, -15.32);
    root.add(band);
  }
  for (const pz of [-11.5, -5.15, 2.0, 8.4]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.45, 0.38), sandstonePlinthMat);
    col.position.set(-34.88, 1.725, pz);
    col.castShadow = true;
    root.add(col);
  }

  // Royal Wing Wall Banners aligned cleanly behind Hall 2's 3 weapon lines
  const bannerColors = [0x8b2e35, 0x26634b, 0x243b63];
  [-18.2, -24.6, -31.0].forEach((bx, idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 2.28, -15.3);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8), bronzeTrimMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 0.6;
    bGroup.add(rod);
    for (const fx of [-0.68, 0.68]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bronzeTrimMat);
      cap.position.set(fx, 0.6, 0);
      bGroup.add(cap);
    }
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.03), bronzeTrimMat);
    bGroup.add(border);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 1.08, 0.042),
      new THREE.MeshStandardMaterial({ color: bannerColors[idx], roughness: 0.78 }),
    );
    cloth.castShadow = true;
    bGroup.add(cloth);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), bronzeTrimMat);
    emblem.scale.set(1, 1.2, 0.3);
    emblem.position.z = 0.03;
    bGroup.add(emblem);
    root.add(bGroup);
  });

  // Decorative Round Royal Wall Shields between banners & on West wall
  for (const sx of [-21.4, -27.8, -33.2]) {
    const shield = createWallDecorativeShieldMesh(mats);
    shield.position.set(sx, 2.28, -15.28);
    shield.scale.setScalar(1.05);
    root.add(shield);
  }
  for (const sz of [1.2, 5.4]) {
    const westShield = createWallDecorativeShieldMesh(mats);
    westShield.position.set(-34.9, 2.28, sz);
    westShield.rotation.y = Math.PI / 2;
    westShield.scale.setScalar(1.05);
    root.add(westShield);
  }

  // Banded Oak Barrels tucked cleanly in Hall 2 corners (zero pathfinding block)
  const addOakBarrel = (bx: number, bz: number, scale = 1) => {
    const barrel = new THREE.Group();
    barrel.position.set(bx, 0, bz);
    barrel.scale.setScalar(scale);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.86, 12), mats.wood);
    body.position.y = 0.43;
    body.castShadow = true;
    body.receiveShadow = true;
    barrel.add(body);
    for (const ry of [0.18, 0.43, 0.68]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.02, 6, 14), mats.forgedIron);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = ry;
      barrel.add(hoop);
    }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 12), mats.darkWood);
    lid.position.y = 0.85;
    barrel.add(lid);
    root.add(barrel);
  };
  addOakBarrel(-34.2, -14.45, 1.0);
  addOakBarrel(-33.4, -14.6, 0.85);
  addOakBarrel(-34.2, 7.85, 1.0);
  addOakBarrel(-14.1, -14.45, 0.96);
  addOakBarrel(-14.1, 7.85, 0.96);

  // Alchemist Table with Glowing Potion Flasks beside Arcane Staff Factory (#6 at x=-31.0)
  const alchemistGroup = new THREE.Group();
  alchemistGroup.position.set(-33.85, 0, -11.5);
  alchemistGroup.rotation.y = Math.PI / 2;
  const tblTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.11, 0.92), mats.darkWood);
  tblTop.position.y = 0.88;
  tblTop.castShadow = true;
  tblTop.receiveShadow = true;
  alchemistGroup.add(tblTop);
  const tblTrim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.045, 0.96), bronzeTrimMat);
  tblTrim.position.y = 0.82;
  alchemistGroup.add(tblTrim);
  for (const lx of [-0.88, 0.88]) {
    for (const lz of [-0.34, 0.34]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.84, 0.11), mats.wood);
      leg.position.set(lx, 0.42, lz);
      leg.castShadow = true;
      alchemistGroup.add(leg);
    }
  }
  const tblShelf = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.06, 0.72), mats.wood);
  tblShelf.position.y = 0.28;
  alchemistGroup.add(tblShelf);
  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.05, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x3b1d5e, roughness: 0.65 }),
  );
  book.position.set(-0.56, 0.96, 0.04);
  book.rotation.y = 0.18;
  alchemistGroup.add(book);
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.055, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf5efe2, roughness: 0.88 }),
  );
  pages.position.set(-0.56, 0.97, 0.04);
  pages.rotation.y = 0.18;
  alchemistGroup.add(pages);
  const potionSpecs = [
    { x: 0.05, z: -0.1, r: 0.11, color: 0x22d3ee, emissive: 0x06b6d4 },
    { x: 0.38, z: 0.12, r: 0.095, color: 0x2eb872, emissive: 0x16804d },
    { x: 0.66, z: -0.08, r: 0.105, color: 0xe05263, emissive: 0x9b2235 },
    { x: -0.12, z: 0.18, r: 0.08, color: 0xa78bfa, emissive: 0x6d28d9 },
  ];
  for (const p of potionSpecs) {
    const pMat = new THREE.MeshStandardMaterial({
      color: p.color,
      emissive: p.emissive,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.08,
    });
    const flask = new THREE.Mesh(new THREE.SphereGeometry(p.r, 12, 10), pMat);
    flask.position.set(p.x, 0.94 + p.r * 0.82, p.z);
    flask.castShadow = true;
    alchemistGroup.add(flask);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.36, p.r * 0.44, 0.11, 8), pMat);
    neck.position.set(p.x, 0.94 + p.r * 1.75, p.z);
    alchemistGroup.add(neck);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.05, 8), mats.lightWood);
    cork.position.set(p.x, 0.94 + p.r * 2.25, p.z);
    alchemistGroup.add(cork);
  }
  root.add(alchemistGroup);

  // 3. Dedicated Back Production Line Strip + Bronze Divider (seamlessly aligned with Hall 1 at Z = -7.86)
  const mfgZoneMat = new THREE.MeshStandardMaterial({
    color: 0xc5b394,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const hall2MfgStrip = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.014, 7.38), mfgZoneMat);
  hall2MfgStrip.position.set(-24.2, 0.022, -11.55);
  hall2MfgStrip.receiveShadow = true;
  root.add(hall2MfgStrip);

  const hall2ProdDivider = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.018, 0.14), bronzeTrimMat);
  hall2ProdDivider.position.set(-24.2, 0.024, -7.86);
  hall2ProdDivider.receiveShadow = true;
  root.add(hall2ProdDivider);

  // Warm Matte Royal Carpets beneath Hall 2's 3 Display Racks (battleAxe, royalBow, arcaneStaff)
  const hall2RackCarpets: Array<{ x: number; z: number; color: number }> = [
    { x: -18.2, z: 0.7, color: 0x7f3138 },
    { x: -24.6, z: 0.7, color: 0x2b5d4a },
    { x: -31.0, z: 0.7, color: 0x2b3e5e },
  ];
  for (const rc of hall2RackCarpets) {
    const rugBorder = new THREE.Mesh(
      new THREE.BoxGeometry(3.62, 0.014, 2.52),
      bronzeTrimMat,
    );
    rugBorder.position.set(rc.x, 0.016, rc.z);
    rugBorder.receiveShadow = true;
    root.add(rugBorder);

    const rugCloth = new THREE.Mesh(
      new THREE.BoxGeometry(3.42, 0.018, 2.32),
      new THREE.MeshStandardMaterial({
        color: rc.color,
        roughness: 0.9,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    rugCloth.position.set(rc.x, 0.02, rc.z);
    rugCloth.receiveShadow = true;
    root.add(rugCloth);
  }

  const cashierZoneMat = new THREE.MeshStandardMaterial({
    color: 0x2a664d,
    roughness: 0.88,
    metalness: 0.0,
    transparent: true,
    opacity: 0.36,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const cashier2FloorMat = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.016, 3.6), cashierZoneMat);
  cashier2FloorMat.position.set(-19.8, 0.023, CASHIER_2_PAD_POS.z);
  cashier2FloorMat.receiveShadow = true;
  root.add(cashier2FloorMat);

  const cashier2FloorBorder = new THREE.Mesh(
    new THREE.BoxGeometry(8.38, 0.012, 3.78),
    bronzeTrimMat,
  );
  cashier2FloorBorder.position.set(-19.8, 0.016, CASHIER_2_PAD_POS.z);
  cashier2FloorBorder.receiveShadow = true;
  root.add(cashier2FloorBorder);

  // 4. Polished Royal 2nd Checkout Counter Rig (hidden until checkout_counter_2 is built)
  const cashier2CounterGroup = new THREE.Group();
  cashier2CounterGroup.position.set(CASHIER_2_PAD_POS.x, 0, CASHIER_2_PAD_POS.z);
  cashier2CounterGroup.visible = false;
  root.add(cashier2CounterGroup);

  const royalCounterOak = new THREE.MeshStandardMaterial({
    color: 0x5c3720,
    roughness: 0.58,
    metalness: 0.06,
  });
  const royalCounterVelvet = new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.72,
    metalness: 0.05,
  });
  const warmStoneTopMat = new THREE.MeshStandardMaterial({
    color: 0xf0e7d6,
    roughness: 0.62,
    metalness: 0.04,
  });

  const counterPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 2.74), mats.carvedStone);
  counterPlinth.position.y = 0.08;
  counterPlinth.castShadow = true;
  counterPlinth.receiveShadow = true;
  cashier2CounterGroup.add(counterPlinth);

  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.84, 2.56), royalCounterOak);
  counterBody.position.y = 0.56;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  cashier2CounterGroup.add(counterBody);

  // Matte-gold corner pilasters on Counter #2
  for (const px of [-0.58, 0.58]) {
    for (const pz of [-1.24, 1.24]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 0.14), mats.darkWood);
      post.position.set(px, 0.56, pz);
      cashier2CounterGroup.add(post);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), bronzeTrimMat);
      collar.position.set(px, 0.92, pz);
      cashier2CounterGroup.add(collar);
    }
  }

  // Recessed slate-navy & matte-gold front panels + embossed gold coin emblem facing customers (-X)
  for (const pz of [-0.62, 0.62]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.96), royalCounterVelvet);
    panel.position.set(-0.62, 0.55, pz);
    cashier2CounterGroup.add(panel);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 1.04), bronzeTrimMat);
    frame.position.set(-0.61, 0.55, pz);
    cashier2CounterGroup.add(frame);
  }
  const frontCoin2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), bronzeTrimMat);
  frontCoin2.rotation.z = Math.PI / 2;
  frontCoin2.position.set(-0.64, 0.55, 0);
  cashier2CounterGroup.add(frontCoin2);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 2.76), warmStoneTopMat);
  counterTop.position.y = 1.03;
  counterTop.castShadow = true;
  cashier2CounterGroup.add(counterTop);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.055, 2.8), bronzeTrimMat);
  counterTrim.position.y = 0.96;
  cashier2CounterGroup.add(counterTrim);

  // Gilded medieval cash register + glowing lantern + ledger book on Counter #2
  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.5), bronzeTrimMat);
  regBase.position.set(0, 1.24, -0.35);
  regBase.castShadow = true;
  cashier2CounterGroup.add(regBase);

  const regScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1e2538, emissive: 0x2eb872, emissiveIntensity: 0.45 }),
  );
  regScreen.position.set(0, 1.46, -0.35);
  cashier2CounterGroup.add(regScreen);

  const counterLedger = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.06, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
  );
  counterLedger.position.set(0.04, 1.12, 0.48);
  counterLedger.rotation.y = 0.16;
  cashier2CounterGroup.add(counterLedger);

  const lamp2Base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 10), bronzeTrimMat);
  lamp2Base.position.set(-0.24, 1.12, -1.08);
  cashier2CounterGroup.add(lamp2Base);
  const lamp2Glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xe0b354, emissiveIntensity: 1.25 }),
  );
  lamp2Glow.position.set(-0.24, 1.24, -1.08);
  cashier2CounterGroup.add(lamp2Glow);

  // Calm olive-emerald queue tiles in front of Cashier #2
  for (const qSlot of CASHIER_2_QUEUE_SLOTS) {
    const qTile = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.02, 0.82),
      new THREE.MeshStandardMaterial({
        color: 0x2eb872,
        roughness: 0.82,
        transparent: true,
        opacity: 0.34,
      }),
    );
    qTile.position.set(qSlot.x - CASHIER_2_PAD_POS.x, 0.028, qSlot.z - CASHIER_2_PAD_POS.z);
    cashier2CounterGroup.add(qTile);
  }

  // 5. Cash Pile #2 beside Cashier #2
  const cashPile2 = createCashPileAt(CASHIER_2_CASH_PILE_POS.x, CASHIER_2_CASH_PILE_POS.z);
  root.add(cashPile2.group);

  return {
    root,
    cashier2CounterGroup,
    cashPile2,
    setArmyDriveThruOpen: (open: boolean) => {
      westWallClosed.visible = !open;
      westWallDriveThru.visible = open;
    },
  };
}
