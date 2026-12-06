import * as THREE from 'three';
import { RACK_CATEGORIES, WEAPON_ORDER } from './economy';
import { SMITH_BAY_POSITIONS } from './pathfinding';
import { buildMedievalVillageSurroundings } from './villageModels';
import {
  createShopMaterials,
  createTintedFabricMaterial,
  createTintedLeatherMaterial,
  createWallDecorativeShieldMesh,
  createWeaponMeshById,
  drawCustomerBadge,
  ShopMaterials,
} from './weaponModels';
import {
  buildTier3BayForgeStation,
  createTier3IronWorkshop,
  SmokeSpriteRef,
} from './ironWorkshopModels';
import {
  addContactAoBox,
  addContactAoStrip,
  addCornerCreviceAo,
  addHearthFloorGlow,
  buildIrregularFloorPavers,
  buildStoneMasonryInstanced,
  createBeveledBoxGeometry,
  MasonryWallSegment,
  StoneFloorTrafficZone,
} from './masonryBuilder';
import {
  buildTimberPegsInstanced,
  buildWoodFloorPlanks,
  buildWoodPlankPanelsInstanced,
  TimberPegSpec,
  WoodFloorTrafficZone,
  WoodPlankPanelSpec,
} from './woodBuilder';
import {
  BrickArchSpec,
  BrickWallSegment,
  buildBrickArchInstanced,
  buildBrickMasonryInstanced,
} from './brickBuilder';
import {
  buildForgeWingAndHallDecals,
  buildSurfaceDecals,
  buildWorkshopFloorDecals,
  generateWallSootPlacements,
} from './decalSystem';
import { RackCategoryId, ShopTier, SpecialCustomerArchetype, WeaponId } from './types';
import type {
  CharacterGlbClipName,
  CharacterGlbId,
} from './characterGlbLoader';

const WARM_WOOD_PALETTE = [0xffffff, 0xf3e5d2, 0xe4d0b6, 0xd8c0a2, 0xcab090, 0xecdecb, 0xdfc8ab];
const DARK_TIMBER_PALETTE = [0x9f7c5b, 0x88674a, 0xab8866, 0x765940, 0x927051, 0x6c513a];
const OLD_FLOOR_PALETTE = [0xf8ebda, 0xe8d5bc, 0xd9c1a2, 0xc9ae8c, 0xdfcab0, 0xbea382, 0xd0b695, 0xb39675];

export { createShopMaterials, createWeaponMeshById, drawCustomerBadge };
export type { ShopMaterials, SmokeSpriteRef };

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  body: THREE.Group;
  carryMount: THREE.Group;
  badgePlane: THREE.Mesh;
  badgeCanvas: HTMLCanvasElement;
  badgeTexture: THREE.CanvasTexture;
  glbModelKey?: CharacterGlbId;
  glbRoot?: THREE.Group;
  mixer?: THREE.AnimationMixer;
  glbActions?: Partial<Record<CharacterGlbClipName, THREE.AnimationAction>>;
  activeGlbClip?: CharacterGlbClipName;
  groundRing?: THREE.Group;
  floatingCrown?: THREE.Group;
}

const CUSTOMER_PALETTES = [
  { tunic: 0x2563eb, cloak: 0x1e3a8a, hat: 0x92400e },
  { tunic: 0x16a34a, cloak: 0x14532d, hat: 0x78350f },
  { tunic: 0xdc2626, cloak: 0x7f1d1d, hat: 0x475569 },
  { tunic: 0x9333ea, cloak: 0x581c87, hat: 0xb45309 },
  { tunic: 0xd97706, cloak: 0x78350f, hat: 0x1e293b },
  { tunic: 0x0d9488, cloak: 0x134e4a, hat: 0x7c2d12 },
  { tunic: 0xe11d48, cloak: 0x881337, hat: 0x334155 },
  { tunic: 0x0284c7, cloak: 0x0c4a6e, hat: 0x9a3412 },
];

interface CharacterGeoPool {
  shadowDisc: THREE.CircleGeometry;
  leg: THREE.BoxGeometry;
  bootSole: THREE.BoxGeometry;
  bootCuff: THREE.BoxGeometry;
  torso: THREE.CylinderGeometry;
  belt: THREE.CylinderGeometry;
  buckle: THREE.BoxGeometry;
  collar: THREE.CylinderGeometry;
  neck: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  eye: THREE.SphereGeometry;
  brow: THREE.BoxGeometry;
  nose: THREE.BoxGeometry;
  arm: THREE.BoxGeometry;
  shoulderCap: THREE.SphereGeometry;
  wristCuff: THREE.CylinderGeometry;
  hand: THREE.SphereGeometry;
  pouch: THREE.BoxGeometry;
  rivet: THREE.SphereGeometry;
  darkEyeMat: THREE.MeshStandardMaterial;
  darkBrowMat: THREE.MeshStandardMaterial;
  bootSoleMat: THREE.MeshStandardMaterial;
}

const characterGeoPools = new WeakMap<ShopMaterials, CharacterGeoPool>();

function getCharacterGeoPool(mats: ShopMaterials): CharacterGeoPool {
  let pool = characterGeoPools.get(mats);
  if (!pool) {
    pool = {
      shadowDisc: new THREE.CircleGeometry(0.41, 18),
      leg: new THREE.BoxGeometry(0.125, 0.31, 0.135),
      bootSole: new THREE.BoxGeometry(0.142, 0.052, 0.192),
      bootCuff: new THREE.BoxGeometry(0.145, 0.062, 0.154),
      torso: new THREE.CylinderGeometry(0.185, 0.222, 0.48, 10),
      belt: new THREE.CylinderGeometry(0.208, 0.218, 0.072, 10),
      buckle: new THREE.BoxGeometry(0.085, 0.072, 0.042),
      collar: new THREE.CylinderGeometry(0.155, 0.195, 0.062, 10),
      neck: new THREE.CylinderGeometry(0.066, 0.074, 0.072, 8),
      head: new THREE.SphereGeometry(0.158, 12, 10),
      eye: new THREE.SphereGeometry(0.017, 6, 5),
      brow: new THREE.BoxGeometry(0.042, 0.014, 0.018),
      nose: new THREE.BoxGeometry(0.022, 0.032, 0.024),
      arm: new THREE.BoxGeometry(0.098, 0.275, 0.098),
      shoulderCap: new THREE.SphereGeometry(0.066, 8, 6),
      wristCuff: new THREE.CylinderGeometry(0.055, 0.051, 0.058, 8),
      hand: new THREE.SphereGeometry(0.047, 8, 6),
      pouch: new THREE.BoxGeometry(0.082, 0.092, 0.052),
      rivet: new THREE.SphereGeometry(0.013, 6, 5),
      darkEyeMat: new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.35, metalness: 0.1 }),
      darkBrowMat: new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.85, metalness: 0.02 }),
      bootSoleMat: new THREE.MeshStandardMaterial({ color: 0x241913, roughness: 0.92, metalness: 0.04 }),
    };
    characterGeoPools.set(mats, pool);
  }
  return pool;
}

function attachBootDetails(
  leg: THREE.Mesh,
  pool: CharacterGeoPool,
  cuffMat: THREE.Material,
): void {
  const sole = new THREE.Mesh(pool.bootSole, pool.bootSoleMat);
  sole.position.set(0, -0.145, 0.022);
  sole.castShadow = true;
  leg.add(sole);

  const cuff = new THREE.Mesh(pool.bootCuff, cuffMat);
  cuff.position.set(0, 0.1, 0);
  leg.add(cuff);
}

function attachArmDetails(
  armGroup: THREE.Group,
  pool: CharacterGeoPool,
  sleeveMat: THREE.Material,
  cuffMat: THREE.Material,
  handMat: THREE.Material,
): void {
  const shoulder = new THREE.Mesh(pool.shoulderCap, sleeveMat);
  shoulder.position.set(0, -0.01, 0);
  shoulder.castShadow = true;
  armGroup.add(shoulder);

  const armMesh = new THREE.Mesh(pool.arm, sleeveMat);
  armMesh.position.y = -0.135;
  armMesh.castShadow = true;
  armGroup.add(armMesh);

  const cuff = new THREE.Mesh(pool.wristCuff, cuffMat);
  cuff.position.y = -0.255;
  armGroup.add(cuff);

  const hand = new THREE.Mesh(pool.hand, handMat);
  hand.position.y = -0.305;
  hand.castShadow = true;
  armGroup.add(hand);
}

function attachFacialDetails(
  body: THREE.Group,
  pool: CharacterGeoPool,
  skinMat: THREE.Material,
  collarMat: THREE.Material,
  headY: number,
  browMat?: THREE.Material,
): void {
  const collar = new THREE.Mesh(pool.collar, collarMat);
  collar.position.y = 0.465;
  body.add(collar);

  const neck = new THREE.Mesh(pool.neck, skinMat);
  neck.position.y = headY - 0.125;
  body.add(neck);

  const nose = new THREE.Mesh(pool.nose, skinMat);
  nose.position.set(0, headY - 0.012, 0.154);
  body.add(nose);

  const bMat = browMat ?? pool.darkBrowMat;
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(pool.eye, pool.darkEyeMat);
    eye.position.set(side * 0.052, headY + 0.018, 0.143);
    body.add(eye);

    const brow = new THREE.Mesh(pool.brow, bMat);
    brow.position.set(side * 0.052, headY + 0.048, 0.146);
    brow.rotation.z = side * -0.08;
    body.add(brow);
  }
}

/**
 * Freezes static scene subtrees (`matrixAutoUpdate = false`) after computing world matrices,
 * eliminating redundant per-frame matrix recomputations at zero visual cost.
 */
export function freezeStaticSubtree(
  root: THREE.Object3D,
  dynamicRoots: ReadonlySet<THREE.Object3D>,
): number {
  root.updateMatrixWorld(true);
  let frozenCount = 0;

  const walk = (node: THREE.Object3D) => {
    if (dynamicRoots.has(node) || node.userData?.dynamic === true) {
      return;
    }
    node.updateMatrix();
    node.matrixAutoUpdate = false;
    frozenCount += 1;
    for (let i = 0; i < node.children.length; i++) {
      walk(node.children[i]);
    }
  };

  walk(root);
  return frozenCount;
}

export function createCustomerCharacter(variant: number, mats: ShopMaterials): CharacterRig {
  const visualSlot = Math.abs(Math.floor(variant)) % 7;
  const isLittleKnight = visualSlot === 5;
  const isGreenGoblin = visualSlot === 6;

  const palette = CUSTOMER_PALETTES[variant % CUSTOMER_PALETTES.length];
  const pool = getCharacterGeoPool(mats);
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(pool.shadowDisc, mats.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.052;
  shadow.renderOrder = 3;
  group.add(shadow);

  const tunicMat = isLittleKnight
    ? createTintedFabricMaterial(mats, 0x2559a6, 0.65, 0.08)
    : isGreenGoblin
      ? createTintedLeatherMaterial(mats, 0x6b4423, 0.78, 0.05)
      : createTintedFabricMaterial(mats, palette.tunic, 0.86, 0.03);
  const cloakMat = isLittleKnight
    ? createTintedFabricMaterial(mats, 0x1a3868, 0.72, 0.05)
    : isGreenGoblin
      ? createTintedFabricMaterial(mats, 0x4b331d, 0.88, 0.02)
      : createTintedFabricMaterial(mats, palette.cloak, 0.9, 0.02);
  const hatMat = createTintedLeatherMaterial(mats, palette.hat, 0.68, 0.06);
  const skinMat = isGreenGoblin
    ? new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.62, metalness: 0.04 })
    : new THREE.MeshStandardMaterial({ color: 0xefc29c, roughness: 0.72, metalness: 0.02 });
  const bootMat = isLittleKnight ? mats.steel : mats.leather;

  const leftLeg = new THREE.Mesh(pool.leg, bootMat);
  leftLeg.position.set(-0.1, 0.18, 0);
  leftLeg.castShadow = true;
  attachBootDetails(leftLeg, pool, isLittleKnight ? mats.forgedIron : mats.darkWood);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(pool.leg, bootMat);
  rightLeg.position.set(0.1, 0.18, 0);
  rightLeg.castShadow = true;
  attachBootDetails(rightLeg, pool, isLittleKnight ? mats.forgedIron : mats.darkWood);
  group.add(rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  const torso = new THREE.Mesh(pool.torso, tunicMat);
  torso.position.y = 0.24;
  torso.castShadow = true;
  body.add(torso);

  const belt = new THREE.Mesh(pool.belt, mats.leather);
  belt.position.y = 0.14;
  body.add(belt);
  const buckle = new THREE.Mesh(pool.buckle, mats.brass);
  buckle.position.set(0, 0.14, 0.202);
  body.add(buckle);

  const hipPouch = new THREE.Mesh(pool.pouch, hatMat);
  hipPouch.position.set(-0.19, 0.11, 0.09);
  hipPouch.rotation.y = -0.35;
  body.add(hipPouch);

  const head = new THREE.Mesh(pool.head, skinMat);
  head.position.y = 0.62;
  head.castShadow = true;
  body.add(head);

  if (isLittleKnight) {
    // Stylized Little Knight: polished steel chestplate, shoulder pauldrons, visored helm, blue plume, back buckler
    const plate = new THREE.Mesh(createBeveledBoxGeometry(0.35, 0.32, 0.27, 0.018), mats.steel);
    plate.position.set(0, 0.28, 0.02);
    plate.castShadow = true;
    body.add(plate);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.02), mats.brass);
    crossV.position.set(0, 0.29, 0.16);
    body.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.02), mats.brass);
    crossH.position.set(0, 0.32, 0.16);
    body.add(crossH);
    [-0.22, 0.22].forEach((px) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mats.steel);
      pauldron.position.set(px, 0.46, 0);
      pauldron.castShadow = true;
      body.add(pauldron);
    });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), mats.steel);
    helm.position.y = 0.635;
    helm.castShadow = true;
    body.add(helm);
    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.052, 0.08), mats.forgedIron);
    visorSlit.position.set(0, 0.635, 0.155);
    body.add(visorSlit);
    const miniPlume = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.16, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 }),
    );
    miniPlume.rotation.x = Math.PI / 2;
    miniPlume.position.set(0, 0.84, -0.02);
    miniPlume.castShadow = true;
    body.add(miniPlume);
    const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 12), mats.wood);
    buckler.rotation.x = Math.PI / 2;
    buckler.position.set(0, 0.29, -0.21);
    buckler.castShadow = true;
    body.add(buckler);
    const bucklerRim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.022, 6, 14), mats.brass);
    bucklerRim.position.set(0, 0.29, -0.225);
    body.add(bucklerRim);
    // Compact slim adorable Mini-Knight silhouette
    group.scale.set(0.8, 1.04, 0.8);
  } else if (isGreenGoblin) {
    // Stylized Green Goblin: long pointed green ears, glowing amber eyes, mischievous grin, ragged scarf
    const goblinEarGeo = new THREE.ConeGeometry(0.055, 0.24, 6);
    const leftEar = new THREE.Mesh(goblinEarGeo, skinMat);
    leftEar.position.set(-0.22, 0.65, -0.01);
    leftEar.rotation.z = 1.25;
    leftEar.castShadow = true;
    body.add(leftEar);
    const rightEar = new THREE.Mesh(goblinEarGeo, skinMat);
    rightEar.position.set(0.22, 0.65, -0.01);
    rightEar.rotation.z = -1.25;
    rightEar.castShadow = true;
    body.add(rightEar);

    const goblinNose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), skinMat);
    goblinNose.rotation.x = Math.PI / 2;
    goblinNose.position.set(0, 0.61, 0.19);
    body.add(goblinNose);

    const goblinEyeMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    for (const ex of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), goblinEyeMat);
      eye.position.set(ex, 0.65, 0.145);
      body.add(eye);
    }
    const grin = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.028, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.4 }),
    );
    grin.position.set(0, 0.555, 0.155);
    body.add(grin);

    const tatteredScarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.045, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 }),
    );
    tatteredScarf.rotation.x = Math.PI / 2;
    tatteredScarf.position.y = 0.46;
    body.add(tatteredScarf);

    // Nimble shorter slim Mini-Goblin proportions
    group.scale.set(0.78, 0.96, 0.78);
  } else {
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.1), cloakMat);
    cloak.position.set(0, 0.28, -0.15);
    cloak.rotation.x = 0.15;
    cloak.castShadow = true;
    body.add(cloak);
    attachFacialDetails(body, pool, skinMat, cloakMat, 0.62);

    if (variant % 3 === 0) {
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        mats.steel,
      );
      helm.position.y = 0.63;
      helm.castShadow = true;
      body.add(helm);
      const helmRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.174, 0.174, 0.032, 12),
        mats.forgedIron,
      );
      helmRim.position.y = 0.645;
      body.add(helmRim);
      const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.085, 0.026), mats.steel);
      nasal.position.set(0, 0.615, 0.165);
      body.add(nasal);
    } else if (variant % 3 === 1) {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12), hatMat);
      brim.position.y = 0.72;
      brim.castShadow = true;
      body.add(brim);
      const hatBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.156, 0.16, 0.035, 10),
        mats.brass,
      );
      hatBand.position.y = 0.75;
      body.add(hatBand);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.22, 10), hatMat);
      crown.position.y = 0.83;
      crown.castShadow = true;
      body.add(crown);
    } else {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.26, 8), cloakMat);
      hood.position.set(0, 0.73, -0.02);
      hood.rotation.x = -0.25;
      hood.castShadow = true;
      body.add(hood);
      const clasp = new THREE.Mesh(pool.rivet, mats.brass);
      clasp.scale.setScalar(2.1);
      clasp.position.set(0, 0.45, 0.195);
      body.add(clasp);
    }
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.24, 0.42, 0);
  attachArmDetails(
    leftArm,
    pool,
    isLittleKnight ? mats.steel : tunicMat,
    mats.leather,
    isLittleKnight ? mats.forgedIron : skinMat,
  );
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.24, 0.42, 0);
  attachArmDetails(
    rightArm,
    pool,
    isLittleKnight ? mats.steel : tunicMat,
    mats.leather,
    isLittleKnight ? mats.forgedIron : skinMat,
  );
  body.add(rightArm);

  const carryMount = new THREE.Group();
  carryMount.position.set(0.22, 0.28, 0.24);
  carryMount.rotation.set(0, 0, 0);
  carryMount.scale.setScalar(0.76);
  body.add(carryMount);

  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 128;
  badgeCanvas.height = 64;
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.MeshBasicMaterial({
    map: badgeTexture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const badgePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), badgeMat);
  badgePlane.position.y = isGreenGoblin ? 1.46 : 1.5;
  badgePlane.visible = false;
  group.add(badgePlane);

  if (!isLittleKnight && !isGreenGoblin) {
    // Unified slim Mini-Arcade proportions for all villagers & nobles
    group.scale.set(0.82, 1.14, 0.82);
  }

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    body,
    carryMount,
    badgePlane,
    badgeCanvas,
    badgeTexture,
  };
}

export function createGoldenCustomerCharacter(mats: ShopMaterials): CharacterRig {
  const pool = getCharacterGeoPool(mats);
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(pool.shadowDisc, mats.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.052;
  shadow.renderOrder = 3;
  group.add(shadow);

  const royalCrimson = createTintedFabricMaterial(mats, 0x9e1f2c, 0.74, 0.08);
  const velvetCloak = createTintedFabricMaterial(mats, 0x5c111b, 0.84, 0.05);
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xf6c94d,
    emissive: 0x6b4b08,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.9,
    envMapIntensity: 1.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a1, roughness: 0.7 });

  const leftLeg = new THREE.Mesh(pool.leg, mats.darkWood);
  leftLeg.position.set(-0.1, 0.18, 0);
  leftLeg.castShadow = true;
  attachBootDetails(leftLeg, pool, goldTrim);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(pool.leg, mats.darkWood);
  rightLeg.position.set(0.1, 0.18, 0);
  rightLeg.castShadow = true;
  attachBootDetails(rightLeg, pool, goldTrim);
  group.add(rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  const torso = new THREE.Mesh(pool.torso, royalCrimson);
  torso.position.y = 0.25;
  torso.castShadow = true;
  body.add(torso);

  // Diagonal golden sash + medallion
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.42), goldTrim);
  sash.position.set(0, 0.27, 0.01);
  sash.rotation.z = 0.42;
  body.add(sash);

  const belt = new THREE.Mesh(pool.belt, goldTrim);
  belt.position.y = 0.14;
  body.add(belt);

  const medallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), mats.ruby);
  medallion.position.set(0, 0.32, 0.22);
  body.add(medallion);

  // Velvet cape with gilded collar
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.1), velvetCloak);
  cape.position.set(0, 0.26, -0.17);
  cape.rotation.x = 0.16;
  cape.castShadow = true;
  body.add(cape);

  [-0.23, 0.23].forEach((ex) => {
    const epaulette = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), goldTrim);
    epaulette.position.set(ex, 0.48, 0);
    epaulette.castShadow = true;
    body.add(epaulette);
  });

  const head = new THREE.Mesh(pool.head, skinMat);
  head.position.y = 0.63;
  head.castShadow = true;
  body.add(head);
  attachFacialDetails(body, pool, skinMat, goldTrim, 0.63);

  // Royal Golden Crown with 4 points, ruby gems & feather plume
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.09, 12), goldTrim);
  crownBand.position.y = 0.77;
  body.add(crownBand);
  for (let p = 0; p < 4; p++) {
    const ang = (p * Math.PI) / 2 + Math.PI / 4;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 4), goldTrim);
    spike.position.set(Math.cos(ang) * 0.125, 0.85, Math.sin(ang) * 0.125);
    body.add(spike);
    const gem = new THREE.Mesh(pool.rivet, mats.ruby);
    gem.scale.setScalar(1.35);
    gem.position.set(Math.cos(ang) * 0.162, 0.77, Math.sin(ang) * 0.162);
    body.add(gem);
  }
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), mats.feathers);
  plume.position.set(0, 0.88, -0.12);
  plume.rotation.x = -0.55;
  body.add(plume);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.25, 0.43, 0);
  attachArmDetails(leftArm, pool, royalCrimson, goldTrim, skinMat);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.25, 0.43, 0);
  attachArmDetails(rightArm, pool, royalCrimson, goldTrim, skinMat);
  body.add(rightArm);

  const carryMount = new THREE.Group();
  carryMount.position.set(0.22, 0.28, 0.24);
  carryMount.rotation.set(0, 0, 0);
  carryMount.scale.setScalar(0.76);
  body.add(carryMount);

  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 128;
  badgeCanvas.height = 64;
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.MeshBasicMaterial({
    map: badgeTexture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const badgePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.44), badgeMat);
  badgePlane.position.y = 1.88;
  badgePlane.visible = false;
  group.add(badgePlane);

  // Shimmering Matte-Gold VIP Ground Aura Ring
  const groundRing = new THREE.Group();
  groundRing.position.y = 0.042;
  const vipInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.58, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe0b354,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  vipInnerRing.rotation.x = -Math.PI / 2;
  groundRing.add(vipInnerRing);
  const vipOuterGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xc99636,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  vipOuterGlow.rotation.x = -Math.PI / 2;
  groundRing.add(vipOuterGlow);
  group.add(groundRing);

  // Floating Animated Golden Crown above VIP King's head
  const floatingCrown = new THREE.Group();
  floatingCrown.position.y = 1.46;
  const floatCrownMat = new THREE.MeshStandardMaterial({
    color: 0xe0b354,
    emissive: 0xa16207,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.82,
  });
  const fcBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.1, 14), floatCrownMat);
  floatingCrown.add(fcBand);
  for (let p = 0; p < 5; p++) {
    const a = (p * Math.PI * 2) / 5;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.15, 4), floatCrownMat);
    spike.position.set(Math.cos(a) * 0.145, 0.1, Math.sin(a) * 0.145);
    floatingCrown.add(spike);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), mats.ruby);
    orb.position.set(Math.cos(a) * 0.145, 0.18, Math.sin(a) * 0.145);
    floatingCrown.add(orb);
  }
  group.add(floatingCrown);

  // Slim tall Royal VIP silhouette
  group.scale.set(0.86, 1.2, 0.86);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    body,
    carryMount,
    badgePlane,
    badgeCanvas,
    badgeTexture,
    groundRing,
    floatingCrown,
  };
}

export function createSpecialCustomerCharacter(
  archetype: SpecialCustomerArchetype,
  mats: ShopMaterials,
): CharacterRig {
  const pool = getCharacterGeoPool(mats);
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(pool.shadowDisc, mats.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.052;
  shadow.renderOrder = 3;
  group.add(shadow);

  const tunicHex =
    archetype === 'merchant' ? 0x2d6a4f : archetype === 'traveler' ? 0x2c4268 : 0x8f2c22;
  const cloakHex =
    archetype === 'merchant' ? 0x5c3e26 : archetype === 'traveler' ? 0x1e2c47 : 0x454b54;
  const tunicMat = createTintedFabricMaterial(mats, tunicHex, 0.85, 0.04);
  const cloakMat = createTintedFabricMaterial(mats, cloakHex, 0.89, 0.03);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc29c, roughness: 0.72 });

  const leftLeg = new THREE.Mesh(pool.leg, mats.leather);
  leftLeg.position.set(-0.1, 0.18, 0);
  leftLeg.castShadow = true;
  attachBootDetails(leftLeg, pool, archetype === 'warrior' ? mats.steel : mats.darkWood);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(pool.leg, mats.leather);
  rightLeg.position.set(0.1, 0.18, 0);
  rightLeg.castShadow = true;
  attachBootDetails(rightLeg, pool, archetype === 'warrior' ? mats.steel : mats.darkWood);
  group.add(rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  const torso = new THREE.Mesh(pool.torso, tunicMat);
  torso.position.y = 0.245;
  torso.castShadow = true;
  body.add(torso);

  const belt = new THREE.Mesh(pool.belt, mats.leather);
  belt.position.y = 0.14;
  body.add(belt);
  const buckle = new THREE.Mesh(pool.buckle, mats.brass);
  buckle.position.set(0, 0.14, 0.205);
  body.add(buckle);

  const head = new THREE.Mesh(pool.head, skinMat);
  head.position.y = 0.625;
  head.castShadow = true;
  body.add(head);
  attachFacialDetails(body, pool, skinMat, cloakMat, 0.625);

  if (archetype === 'merchant') {
    // Merchant: wide feathered brim hat, leather satchel strap, brass coin pouch, banded backpack crate
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.035, 12), mats.leather);
    brim.position.y = 0.74;
    brim.castShadow = true;
    body.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.18, 10), cloakMat);
    crown.position.y = 0.84;
    crown.castShadow = true;
    body.add(crown);
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), mats.brass);
    feather.position.set(0.14, 0.88, -0.05);
    feather.rotation.z = -0.5;
    body.add(feather);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.42), mats.leather);
    strap.position.set(0, 0.27, 0.01);
    strap.rotation.z = -0.44;
    body.add(strap);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.18), mats.wood);
    pack.position.set(0, 0.28, -0.23);
    pack.castShadow = true;
    body.add(pack);
    const packBand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.2), mats.brass);
    packBand.position.set(0, 0.34, -0.23);
    body.add(packBand);
    const coinPouch = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.brass);
    coinPouch.position.set(0.2, 0.13, 0.12);
    body.add(coinPouch);
  } else if (archetype === 'traveler') {
    // Adventurous Traveler: deep midnight hood + layered scarf + brass-capped scroll tube
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.1), cloakMat);
    cape.position.set(0, 0.26, -0.17);
    cape.rotation.x = 0.15;
    cape.castShadow = true;
    body.add(cape);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 7, 12), mats.crimson);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.47;
    body.add(scarf);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 8), cloakMat);
    hood.position.set(0, 0.74, -0.02);
    hood.rotation.x = -0.28;
    hood.castShadow = true;
    body.add(hood);
    const scrollTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 8), mats.plaster);
    scrollTube.position.set(-0.18, 0.3, -0.22);
    scrollTube.rotation.z = 0.52;
    body.add(scrollTube);
    for (const endY of [-0.21, 0.21]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 8), mats.brass);
      cap.position.y = endY;
      scrollTube.add(cap);
    }
  } else {
    // Noble Warrior: beveled riveted steel breastplate, pauldrons, crested helmet, bossed back shield
    const chestPlate = new THREE.Mesh(createBeveledBoxGeometry(0.35, 0.34, 0.28, 0.018), mats.steel);
    chestPlate.position.set(0, 0.29, 0.02);
    chestPlate.castShadow = true;
    body.add(chestPlate);
    for (const rx of [-0.11, 0.11]) {
      for (const ry of [0.2, 0.38]) {
        const rv = new THREE.Mesh(pool.rivet, mats.brass);
        rv.position.set(rx, ry, 0.165);
        body.add(rv);
      }
    }
    [-0.24, 0.24].forEach((px) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), mats.steel);
      pauldron.position.set(px, 0.46, 0);
      pauldron.castShadow = true;
      body.add(pauldron);
    });
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      mats.steel,
    );
    helm.position.y = 0.64;
    helm.castShadow = true;
    body.add(helm);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.26), mats.crimson);
    crest.position.set(0, 0.81, -0.02);
    crest.castShadow = true;
    body.add(crest);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 10), mats.brass);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0, 0.3, -0.22);
    shield.castShadow = true;
    body.add(shield);
    const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), mats.steel);
    shieldBoss.position.set(0, 0.3, -0.26);
    body.add(shieldBoss);
  }

  const armCuffMat = archetype === 'warrior' ? mats.steel : mats.leather;
  const handMat = archetype === 'warrior' ? mats.forgedIron : skinMat;
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.245, 0.42, 0);
  attachArmDetails(leftArm, pool, tunicMat, armCuffMat, handMat);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.245, 0.42, 0);
  attachArmDetails(rightArm, pool, tunicMat, armCuffMat, handMat);
  body.add(rightArm);

  const carryMount = new THREE.Group();
  carryMount.position.set(0.22, 0.28, 0.24);
  carryMount.rotation.set(0, 0, 0);
  carryMount.scale.setScalar(0.76);
  body.add(carryMount);

  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 128;
  badgeCanvas.height = 64;
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.MeshBasicMaterial({
    map: badgeTexture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const badgePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.43), badgeMat);
  badgePlane.position.y = 1.62;
  badgePlane.visible = false;
  group.add(badgePlane);

  group.scale.set(0.83, 1.15, 0.83);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    body,
    carryMount,
    badgePlane,
    badgeCanvas,
    badgeTexture,
  };
}

export interface StaffRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  body: THREE.Group;
  carryMount: THREE.Group;
  glbModelKey?: CharacterGlbId;
  glbRoot?: THREE.Group;
  mixer?: THREE.AnimationMixer;
  glbActions?: Partial<Record<CharacterGlbClipName, THREE.AnimationAction>>;
  activeGlbClip?: CharacterGlbClipName;
  groundRing?: THREE.Group;
}

export interface BlacksmithBayRig {
  id: 0 | 1 | 2;
  root: THREE.Group;
  lockedCover: THREE.Group;
  activeBay: THREE.Group;
  woodWorkshopGroup: THREE.Group;
  stoneForgeGroup: THREE.Group;
  ironForgeGroup: THREE.Group;
  hotBilletMesh: THREE.Mesh;
  stationTiers: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  forgeEmbers: THREE.Mesh;
  forgeWorkpiece: THREE.Group;
  smithRig: StaffRig & {
    hammerArm: THREE.Group;
    woodMalletGroup: THREE.Group;
    steelHammerGroup: THREE.Group;
    ironForgeOutfit: THREE.Group;
    characterTiers: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  };
  hitbox: THREE.Mesh;
}

export interface ShopWorldRefs {
  root: THREE.Group;
  tier1Group: THREE.Group;
  tier2Group: THREE.Group;
  tier3Group: THREE.Group;
  doorLeftPivot: THREE.Group;
  doorRightPivot: THREE.Group;
  doorLeftWood: THREE.Group;
  doorRightWood: THREE.Group;
  doorLeftStone: THREE.Group;
  doorRightStone: THREE.Group;
  doorLeftIron: THREE.Group;
  doorRightIron: THREE.Group;
  forgeLight: THREE.PointLight;
  forgeLightBay1: THREE.PointLight;
  hearthGlowMeshes: THREE.Mesh[];
  torchLights: THREE.PointLight[];
  torchFlames: THREE.Mesh[];
  tier3FireMaterials: THREE.ShaderMaterial[];
  tier3SmokeSprites: SmokeSpriteRef[];
  tier3HeatMeshes: THREE.Mesh[];
  blacksmithBays: [BlacksmithBayRig, BlacksmithBayRig, BlacksmithBayRig];
  forgeOutputSlots: Record<WeaponId, THREE.Group[]>;
  orderCollectionSlots: THREE.Group[];
  rackSlotsByTier: {
    1: Record<WeaponId, THREE.Group[]>;
    2: Record<WeaponId, THREE.Group[]>;
    3: Record<WeaponId, THREE.Group[]>;
  };
  rackPedestalsByTier: {
    1: Record<WeaponId, THREE.Mesh[]>;
    2: Record<WeaponId, THREE.Mesh[]>;
    3: Record<WeaponId, THREE.Mesh[]>;
  };
  tier2WoodClearanceRack: THREE.Group;
  tier3ClearanceRack: THREE.Group;
  t1Counter: THREE.Group;
  t1SwordRackGroup: THREE.Group;
  t1DaggerRackGroup: THREE.Group;
  t1ForgeOutputBenchGroup: THREE.Group;
  orderBoardGroup: THREE.Group;
  orderCollectionGroup: THREE.Group;
  registerGroup: THREE.Group;
  registerTiers: THREE.Group[];
  officeDoorBarrier: THREE.Group;
  officeDoorHitbox: THREE.Mesh;
  officeDeskHitbox: THREE.Mesh;
  checkoutHitbox: THREE.Mesh;
  interactionRing: THREE.Mesh;
  playerRig: StaffRig;
  staffRigs: {
    cashier: StaffRig;
    cashier2: StaffRig;
    producer: StaffRig;
    stocker: StaffRig;
    employee4: StaffRig;
    employee5: StaffRig;
    treasurer: StaffRig;
    armyCashier: StaffRig;
  };
  hall2DividingWallGroup: THREE.Group;
  hall2PreExpansionProps: THREE.Group;
  interactables: THREE.Object3D[];
}

export interface FirstPersonViewmodelRig {
  root: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  hammerGroup: THREE.Group;
  carryAnchor: THREE.Group;
}

export function createShopWorld(mats: ShopMaterials, isSoftwareGl: boolean): ShopWorldRefs {
  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];

  // 1. Living Medieval Village Surroundings
  const { hall2PreExpansionProps } = buildMedievalVillageSurroundings(root, mats);

  // 2. Unified Store Architecture Shell (+20% physical 3D area expansion)
  const tier1Group = new THREE.Group();
  tier1Group.scale.set(1.2, 1, 1.2);
  const tier2Group = new THREE.Group();
  tier2Group.visible = false;
  root.add(tier1Group);
  root.add(tier2Group);

  // =========================================================================
  // PHASE 3 STEP 1A: CLEAN "PIZZA READY" CARTOON TYCOON SHOP INTERIOR
  // Clean Bright Warm-Cream Tile Floor, Sleek Rounded Muted Zones with Subtle
  // Bronze/Gold Trim & Soft Interaction Outlines, Warm Ivory/Sandstone Walls
  // =========================================================================
  const createCartoonTileFloorTexture = (repeatX: number, repeatY: number): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Smooth matte warm beige base (no stone noise, no glare for long play sessions)
      ctx.fillStyle = '#c8b699';
      ctx.fillRect(0, 0, 512, 512);

      const tilePalette = ['#d5c4a8', '#d2c0a3', '#d4c3a6', '#d6c6aa'];
      const cell = 256;
      const seam = 3;
      for (let gx = 0; gx < 2; gx++) {
        for (let gy = 0; gy < 2; gy++) {
          const x = gx * cell + seam * 0.5;
          const y = gy * cell + seam * 0.5;
          const w = cell - seam;
          const h = cell - seam;
          ctx.fillStyle = tilePalette[gx * 2 + gy];
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 6);
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  };

  const createCartoonWallMasonryTexture = (repeatX: number, repeatY: number): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Soft warm cream mortar lines
      ctx.fillStyle = '#ddd1bc';
      ctx.fillRect(0, 0, 512, 512);

      const rows = 4;
      const cols = 2;
      const rowH = 512 / rows;
      const colW = 512 / cols;
      const stoneTones = ['#f7efe0', '#f3e9d6', '#f5ecdb', '#efe3cc', '#f8f1e3', '#f2e7d3'];
      const gap = 4;

      for (let r = 0; r < rows; r++) {
        const offsetX = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const bx = c * colW + offsetX + gap * 0.5;
          const by = r * rowH + gap * 0.5;
          const bw = colW - gap;
          const bh = rowH - gap;
          const tone = stoneTones[(r * 3 + (c + 2)) % stoneTones.length];
          ctx.fillStyle = tone;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 7);
          ctx.fill();

          // Subtle top warm highlight on each sandstone ashlar block
          ctx.fillStyle = 'rgba(255, 253, 248, 0.35)';
          ctx.fillRect(bx + 6, by + 3, bw - 12, 5);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    return tex;
  };

  // Rounded-corner floor geometry helpers (zero harsh boxy corners!)
  const makeRoundedRectShape = (w: number, d: number, radius: number): THREE.Shape => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const r = Math.min(radius, hw * 0.9, hd * 0.9);
    const s = new THREE.Shape();
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return s;
  };

  const createRoundedZoneFloorMat = (
    w: number,
    d: number,
    radius: number,
    mat: THREE.Material,
  ): THREE.Mesh => {
    const geo = new THREE.ShapeGeometry(makeRoundedRectShape(w, d, radius), 8);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  };

  const createRoundedOutlineBand = (
    w: number,
    d: number,
    radius: number,
    thickness: number,
    mat: THREE.Material,
  ): THREE.Mesh => {
    const outer = makeRoundedRectShape(w, d, radius);
    const iw = Math.max(0.1, w - thickness * 2);
    const id = Math.max(0.1, d - thickness * 2);
    const ir = Math.max(0.04, radius - thickness);
    const hole = makeRoundedRectShape(iw, id, ir);
    outer.holes.push(hole);
    const geo = new THREE.ShapeGeometry(outer, 8);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  };

  const sandstoneSubfloorMat = new THREE.MeshStandardMaterial({
    color: 0xcfbb9c,
    roughness: 0.93,
    metalness: 0.0,
  });
  const hallSubfloorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(19.9, 0.1, 20.7),
    sandstoneSubfloorMat,
  );
  hallSubfloorMesh.position.set(-1.175, -0.05, -2.775);
  hallSubfloorMesh.receiveShadow = true;
  tier1Group.add(hallSubfloorMesh);

  // Smooth matte warm beige shop floor (eye-comfortable, roughness 0.93, zero metalness)
  const cartoonTileFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createCartoonTileFloorTexture(6.0, 6.38),
    roughness: 0.93,
    metalness: 0.0,
  });
  const mainShopTileFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(19.65, 20.45),
    cartoonTileFloorMat,
  );
  mainShopTileFloor.rotation.x = -Math.PI / 2;
  mainShopTileFloor.position.set(-1.175, 0.008, -2.775);
  mainShopTileFloor.receiveShadow = true;
  tier1Group.add(mainShopTileFloor);

  // Cohesive muted Premium Cartoon Tycoon zone materials (no harsh solid white!)
  const royalNavyMat = new THREE.MeshStandardMaterial({
    color: 0x2c4566,
    roughness: 0.68,
    metalness: 0.05,
  });
  const mutedCrimsonZoneMat = new THREE.MeshStandardMaterial({
    color: 0xa24046,
    roughness: 0.72,
    metalness: 0.03,
  });
  const emeraldZoneMat = new THREE.MeshStandardMaterial({
    color: 0x2e6f56,
    roughness: 0.68,
    metalness: 0.04,
  });
  const warmSlateZoneMat = new THREE.MeshStandardMaterial({
    color: 0x586675,
    roughness: 0.7,
    metalness: 0.1,
  });
  const warmSandstoneZoneMat = new THREE.MeshStandardMaterial({
    color: 0xe7d8be,
    roughness: 0.72,
    metalness: 0.02,
  });
  const thinBronzeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc9a054,
    roughness: 0.36,
    metalness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const softInteractionGlowMat = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const warmGoldGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfbd36d,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Warm ivory/sandstone wall materials + light warm oak secondary wood trim
  const ivoryWallCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead8,
    roughness: 0.76,
    metalness: 0.02,
  });
  const ivoryStonePillarMat = new THREE.MeshStandardMaterial({
    color: 0xf7efe1,
    roughness: 0.7,
    metalness: 0.03,
  });
  const sandstonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xe6d7bc,
    roughness: 0.74,
    metalness: 0.02,
  });
  const lightOakTrimMat = new THREE.MeshStandardMaterial({
    color: 0xbc8850,
    roughness: 0.64,
    metalness: 0.04,
  });

  const makeWallMasonryMat = (repX: number, repY: number) =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createCartoonWallMasonryTexture(repX, repY),
      roughness: 0.78,
      metalness: 0.02,
    });
  const wallMasonryLongMat = makeWallMasonryMat(6.0, 1.45);
  const wallMasonryShortMat = makeWallMasonryMat(3.0, 1.25);
  const wallMasonryLowMat = makeWallMasonryMat(3.0, 0.42);

  // 2. Sleek Rounded-Corner Functional Zone Mats (Expanded Hall 1 + Clear Production vs Showroom Separation)
  // 2A. Unified Back Production Line Floor Zone (Local Z in [-12.70, -6.55] => World Z in [-15.24, -7.86])
  const prodLineFloorMat = new THREE.MeshStandardMaterial({
    color: 0xc5b293,
    roughness: 0.93,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const hall1ProdStrip = new THREE.Mesh(new THREE.PlaneGeometry(19.25, 6.12), prodLineFloorMat);
  hall1ProdStrip.rotation.x = -Math.PI / 2;
  hall1ProdStrip.position.set(-1.175, 0.015, -9.62);
  hall1ProdStrip.receiveShadow = true;
  tier1Group.add(hall1ProdStrip);

  // Crisp subtle bronze architectural divider line separating Back Production Zone from Front Showroom Aisle
  const hall1ProdDivider = new THREE.Mesh(
    new THREE.BoxGeometry(19.25, 0.014, 0.11),
    thinBronzeTrimMat,
  );
  hall1ProdDivider.position.set(-1.175, 0.02, -6.56);
  hall1ProdDivider.receiveShadow = true;
  tier1Group.add(hall1ProdDivider);

  // Subtle manufacturing pad accent beneath Wooden Sword Factory (#1 at local x = -6.85)
  const mfgZoneCenter = { x: -6.85, z: -9.62, w: 4.1, d: 5.25 };
  const mfgBase = createRoundedZoneFloorMat(mfgZoneCenter.w, mfgZoneCenter.d, 0.42, warmSlateZoneMat);
  mfgBase.position.set(mfgZoneCenter.x, 0.019, mfgZoneCenter.z);
  tier1Group.add(mfgBase);

  const mfgRim = createRoundedOutlineBand(
    mfgZoneCenter.w + 0.08,
    mfgZoneCenter.d + 0.08,
    0.45,
    0.06,
    thinBronzeTrimMat,
  );
  mfgRim.position.set(mfgZoneCenter.x, 0.024, mfgZoneCenter.z);
  tier1Group.add(mfgRim);

  // Soft glowing standing pad outline right at the Factory Weapon Collection Platform pickup spot
  const factoryStandGlow = createRoundedOutlineBand(2.05, 1.05, 0.24, 0.075, softInteractionGlowMat);
  factoryStandGlow.position.set(-6.85, 0.029, -6.92);
  tier1Group.add(factoryStandGlow);

  // 2B. Weapon Display & Browsing Zone (Front-Left around Sword Display Rack)
  const dispZone = { x: -6.85, z: 2.25, w: 3.65, d: 4.15 };
  const dispNavyZone = createRoundedZoneFloorMat(dispZone.w, dispZone.d, 0.45, royalNavyMat);
  dispNavyZone.position.set(dispZone.x, 0.018, dispZone.z);
  tier1Group.add(dispNavyZone);

  const dispBronzeRim = createRoundedOutlineBand(
    dispZone.w + 0.08,
    dispZone.d + 0.08,
    0.48,
    0.065,
    thinBronzeTrimMat,
  );
  dispBronzeRim.position.set(dispZone.x, 0.024, dispZone.z);
  tier1Group.add(dispBronzeRim);

  // Sleek rounded muted crimson browsing carpet in front of the Sword Display Rack
  const dispCarpet = createRoundedZoneFloorMat(1.5, 2.85, 0.3, mutedCrimsonZoneMat);
  dispCarpet.position.set(-5.85, 0.026, 2.25);
  tier1Group.add(dispCarpet);

  const dispCarpetTrim = createRoundedOutlineBand(1.56, 2.91, 0.32, 0.05, thinBronzeTrimMat);
  dispCarpetTrim.position.set(-5.85, 0.031, 2.25);
  tier1Group.add(dispCarpetTrim);

  // Subtle golden interaction outline where player/workers restock the Display Rack
  const rackStandGlow = createRoundedOutlineBand(1.3, 2.5, 0.26, 0.06, warmGoldGlowMat);
  rackStandGlow.position.set(-5.85, 0.035, 2.25);
  tier1Group.add(rackStandGlow);

  // 2C. Cashier & Selling Zone Floor Section (Front-Right)
  const cashZone = { x: 4.35, z: 3.45, w: 5.5, d: 4.15 };
  const cashEmeraldBase = createRoundedZoneFloorMat(cashZone.w, cashZone.d, 0.45, emeraldZoneMat);
  cashEmeraldBase.position.set(cashZone.x, 0.018, cashZone.z);
  tier1Group.add(cashEmeraldBase);

  const cashBronzeRim = createRoundedOutlineBand(
    cashZone.w + 0.08,
    cashZone.d + 0.08,
    0.48,
    0.065,
    thinBronzeTrimMat,
  );
  cashBronzeRim.position.set(cashZone.x, 0.024, cashZone.z);
  tier1Group.add(cashBronzeRim);

  // Subtle rounded customer queue stepping markers cleanly inside the Checkout zone
  [0, 1, 2].forEach((qIdx) => {
    const qx = 3.79 - qIdx * 0.83;
    const qTile = createRoundedZoneFloorMat(
      0.58,
      0.56,
      0.15,
      qIdx === 0 ? warmSandstoneZoneMat : royalNavyMat,
    );
    qTile.position.set(qx, 0.027, 3.33);
    tier1Group.add(qTile);

    const qRim = createRoundedOutlineBand(
      0.62,
      0.6,
      0.17,
      0.04,
      qIdx === 0 ? warmGoldGlowMat : thinBronzeTrimMat,
    );
    qRim.position.set(qx, 0.032, 3.33);
    tier1Group.add(qRim);
  });

  // Soft glowing cashier standing outline behind the counter
  const cashierStandGlow = createRoundedOutlineBand(0.95, 1.45, 0.24, 0.06, softInteractionGlowMat);
  cashierStandGlow.position.set(6.2, 0.029, 3.25);
  tier1Group.add(cashierStandGlow);

  // 2D. Entrance Promenade Rounded Welcome Runner
  const t1Runner = createRoundedZoneFloorMat(1.88, 5.45, 0.34, mutedCrimsonZoneMat);
  t1Runner.position.set(0, 0.022, 4.1);
  tier1Group.add(t1Runner);

  const t1RunnerNavyRim = createRoundedOutlineBand(2.04, 5.61, 0.38, 0.08, royalNavyMat);
  t1RunnerNavyRim.position.set(0, 0.025, 4.1);
  tier1Group.add(t1RunnerNavyRim);

  const t1RunnerGoldLine = createRoundedOutlineBand(1.74, 5.3, 0.28, 0.045, thinBronzeTrimMat);
  t1RunnerGoldLine.position.set(0, 0.029, 4.1);
  tier1Group.add(t1RunnerGoldLine);

  // Removable West Dividing Wall Group (opens smoothly when Hall 2 Royal Wing is built)
  const hall2DividingWallGroup = new THREE.Group();
  hall2DividingWallGroup.name = 'hall2_dividing_wall';
  hall2DividingWallGroup.userData.dynamic = true;
  tier1Group.add(hall2DividingWallGroup);

  // Soft, light floor-to-wall grounding strips (Expanded Hall 1: local Z in [-13.00, +7.45])
  addContactAoStrip(hall2DividingWallGroup, -10.6, 0.014, -2.775, 20.5, 0.44, Math.PI / 2, 0.14);
  addContactAoStrip(tier1Group, -1.175, 0.014, -12.62, 19.65, 0.44, 0, 0.14);
  addContactAoStrip(tier1Group, 8.28, 0.014, -7.2, 11.5, 0.4, Math.PI / 2, 0.13);
  addContactAoStrip(tier1Group, 8.28, 0.014, 4.05, 6.85, 0.36, Math.PI / 2, 0.12);
  addContactAoStrip(tier1Group, -6.3, 0.014, 7.08, 9.4, 0.36, 0, 0.12);
  addContactAoStrip(tier1Group, 5.1, 0.014, 7.08, 7.1, 0.36, 0, 0.12);

  // 3. Warm Ivory/Sandstone Masonry Walls (Expanded Hall 1: local X in [-11.0, +8.65], Z in [-13.00, +7.45])
  const t1LeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.55, 20.8), wallMasonryLongMat);
  t1LeftWall.position.set(-11.0, 1.775, -2.775);
  t1LeftWall.castShadow = true;
  t1LeftWall.receiveShadow = true;
  hall2DividingWallGroup.add(t1LeftWall);

  const t1BackWall = new THREE.Mesh(new THREE.BoxGeometry(20.1, 3.55, 0.38), wallMasonryLongMat);
  t1BackWall.position.set(-1.175, 1.775, -13.0);
  t1BackWall.castShadow = true;
  t1BackWall.receiveShadow = true;
  tier1Group.add(t1BackWall);

  const t1RightBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.9, 11.65), wallMasonryShortMat);
  t1RightBack.position.set(8.65, 1.45, -7.2);
  t1RightBack.castShadow = true;
  t1RightBack.receiveShadow = true;
  tier1Group.add(t1RightBack);

  const t1RightFront = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.92, 6.9), wallMasonryLowMat);
  t1RightFront.position.set(8.65, 0.46, 4.05);
  t1RightFront.castShadow = true;
  t1RightFront.receiveShadow = true;
  tier1Group.add(t1RightFront);

  const t1FrontLeft = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.92, 0.34), wallMasonryLowMat);
  t1FrontLeft.position.set(-6.3, 0.46, 7.45);
  t1FrontLeft.castShadow = true;
  t1FrontLeft.receiveShadow = true;
  tier1Group.add(t1FrontLeft);

  const t1FrontRight = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.92, 0.34), wallMasonryLowMat);
  t1FrontRight.position.set(5.1, 0.46, 7.45);
  t1FrontRight.castShadow = true;
  t1FrontRight.receiveShadow = true;
  tier1Group.add(t1FrontRight);

  // Helper for architectural wall trim bars
  const addWallTrimBar = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    parent: THREE.Group = tier1Group,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
  };

  // Molded Warm Sandstone Skirting Baseboards with Subtle Bronze Trim
  addWallTrimBar(-10.75, 0.09, -2.775, 0.14, 0.18, 20.5, sandstonePlinthMat, hall2DividingWallGroup);
  addWallTrimBar(-10.67, 0.17, -2.775, 0.04, 0.035, 20.5, thinBronzeTrimMat, hall2DividingWallGroup);
  addWallTrimBar(-1.175, 0.09, -12.76, 19.65, 0.18, 0.14, sandstonePlinthMat);
  addWallTrimBar(-1.175, 0.17, -12.68, 19.65, 0.035, 0.04, thinBronzeTrimMat);
  addWallTrimBar(8.44, 0.09, -7.2, 0.14, 0.18, 11.5, sandstonePlinthMat);
  addWallTrimBar(8.44, 0.09, 4.05, 0.14, 0.18, 6.82, sandstonePlinthMat);
  addWallTrimBar(-6.3, 0.09, 7.24, 9.45, 0.18, 0.14, sandstonePlinthMat);
  addWallTrimBar(5.1, 0.09, 7.24, 7.1, 0.18, 0.14, sandstonePlinthMat);

  // Light Warm Oak Dado Rails with Thin Bronze Inlay Strips
  addWallTrimBar(-10.75, 1.08, -2.775, 0.08, 0.1, 20.5, lightOakTrimMat, hall2DividingWallGroup);
  addWallTrimBar(-10.7, 1.08, -2.775, 0.03, 0.035, 20.48, thinBronzeTrimMat, hall2DividingWallGroup);
  addWallTrimBar(-1.175, 1.08, -12.76, 19.65, 0.1, 0.08, lightOakTrimMat);
  addWallTrimBar(-1.175, 1.08, -12.71, 19.63, 0.035, 0.03, thinBronzeTrimMat);
  addWallTrimBar(8.44, 1.08, -7.2, 0.08, 0.1, 11.5, lightOakTrimMat);

  // Bright Ivory Top Cornice Moldings & Low Parapet Caps with Bronze Trim
  addWallTrimBar(-1.175, 3.6, -12.96, 20.2, 0.22, 0.56, ivoryStonePillarMat);
  addWallTrimBar(-1.175, 3.47, -12.74, 20.0, 0.06, 0.12, thinBronzeTrimMat);
  addWallTrimBar(-10.94, 3.6, -2.775, 0.56, 0.22, 20.9, ivoryStonePillarMat, hall2DividingWallGroup);
  addWallTrimBar(-10.72, 3.47, -2.775, 0.12, 0.06, 20.7, thinBronzeTrimMat, hall2DividingWallGroup);
  addWallTrimBar(8.62, 2.94, -7.2, 0.48, 0.18, 11.78, ivoryStonePillarMat);
  addWallTrimBar(8.44, 2.83, -7.2, 0.1, 0.05, 11.6, thinBronzeTrimMat);

  // Low Front & Right Parapet Ivory Caps + Bronze Edges
  addWallTrimBar(8.65, 0.98, 4.05, 0.54, 0.13, 7.02, ivoryStonePillarMat);
  addWallTrimBar(8.42, 0.91, 4.05, 0.08, 0.04, 6.88, thinBronzeTrimMat);
  addWallTrimBar(-6.3, 0.98, 7.45, 9.7, 0.13, 0.54, ivoryStonePillarMat);
  addWallTrimBar(-6.3, 0.91, 7.22, 9.55, 0.04, 0.08, thinBronzeTrimMat);
  addWallTrimBar(5.1, 0.98, 7.45, 7.32, 0.13, 0.54, ivoryStonePillarMat);
  addWallTrimBar(5.1, 0.91, 7.22, 7.14, 0.04, 0.08, thinBronzeTrimMat);

  // Clean Ivory Stone Pillars (Pilasters) with Sandstone Bases, Bronze Accents & Light Oak Corbels
  const addDecorativeStoneColumn = (
    x: number,
    z: number,
    height: number,
    wallNormal: '+x' | '+z' | '-x',
    hasArchCorbels: boolean,
    parent: THREE.Group = tier1Group,
  ) => {
    const colGroup = new THREE.Group();
    colGroup.position.set(x, 0, z);
    parent.add(colGroup);

    const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), sandstonePlinthMat);
    baseFoot.position.y = 0.11;
    baseFoot.castShadow = true;
    baseFoot.receiveShadow = true;
    colGroup.add(baseFoot);

    const baseBrassRing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), thinBronzeTrimMat);
    baseBrassRing.position.y = 0.245;
    colGroup.add(baseBrassRing);

    const shaftH = height - 0.42;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.3, shaftH, 0.3), ivoryStonePillarMat);
    shaft.position.y = 0.27 + shaftH * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    colGroup.add(shaft);

    const midBand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), thinBronzeTrimMat);
    midBand.position.y = 1.08;
    colGroup.add(midBand);

    const capCollar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), thinBronzeTrimMat);
    capCollar.position.y = height - 0.14;
    colGroup.add(capCollar);

    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), sandstonePlinthMat);
    capTop.position.y = height - 0.04;
    capTop.castShadow = true;
    colGroup.add(capTop);

    // Light warm oak corbel brackets flanking the column top
    if (hasArchCorbels) {
      for (const dir of [-1, 1]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.11), lightOakTrimMat);
        const braceY = height - 0.32;
        if (wallNormal === '+z') {
          brace.position.set(dir * 0.28, braceY, 0.04);
          brace.rotation.z = -dir * (Math.PI / 4);
        } else {
          const inward = wallNormal === '+x' ? 0.04 : -0.04;
          brace.position.set(inward, braceY, dir * 0.28);
          brace.rotation.x = dir * (Math.PI / 4);
        }
        brace.castShadow = true;
        colGroup.add(brace);
      }
    }
  };

  // Left wall decorative stone columns (expanded north to -12.6)
  addDecorativeStoneColumn(-10.7, -12.6, 3.45, '+x', false);
  addDecorativeStoneColumn(-10.7, -7.2, 3.45, '+x', true, hall2DividingWallGroup);
  addDecorativeStoneColumn(-10.7, 3.0, 3.45, '+x', true, hall2DividingWallGroup);
  addDecorativeStoneColumn(-10.7, 7.1, 3.45, '+x', false);

  // Back wall decorative stone columns (pushed back to -12.7)
  addDecorativeStoneColumn(-6.2, -12.7, 3.45, '+z', true);
  addDecorativeStoneColumn(-1.1, -12.7, 3.45, '+z', true);
  addDecorativeStoneColumn(4.0, -12.7, 3.45, '+z', true);
  addDecorativeStoneColumn(8.35, -12.7, 3.45, '+z', false);

  // Right-back wall stone columns (expanded north)
  addDecorativeStoneColumn(8.38, -7.6, 2.82, '-x', true);
  addDecorativeStoneColumn(8.38, -1.75, 2.82, '-x', false);

  // Front-right & Front-left parapet corner stone piers with golden finials
  [
    [-10.85, 7.45],
    [8.65, 7.45],
  ].forEach(([px, pz]) => {
    const cornerPier = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.12, 0.54), mats.carvedStone);
    cornerPier.position.set(px, 0.56, pz);
    cornerPier.castShadow = true;
    cornerPier.receiveShadow = true;
    tier1Group.add(cornerPier);

    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.64), mats.whiteMarble);
    pierCap.position.set(px, 1.16, pz);
    tier1Group.add(pierCap);

    const pierOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.brass);
    pierOrb.position.set(px, 1.32, pz);
    tier1Group.add(pierOrb);
  });

  // Royal Guild Heraldic Wall Banners (Royal Navy & Crimson with Gold Trim & Crossed Swords)
  const addGuildWallBanner = (
    bx: number,
    by: number,
    bz: number,
    rotY: number,
    isNavy: boolean,
    parent: THREE.Group = tier1Group,
  ) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);
    bGroup.rotation.y = rotY;
    parent.add(bGroup);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.18, 8), mats.brass);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 0.58, 0.04);
    bGroup.add(rod);

    const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.16, 0.025), mats.brass);
    goldBorder.position.set(0, 0, 0.03);
    bGroup.add(goldBorder);

    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 1.06, 0.032),
      isNavy ? royalNavyMat : mats.crimson,
    );
    cloth.position.set(0, 0, 0.035);
    cloth.castShadow = true;
    bGroup.add(cloth);

    const crestMedallion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12),
      mats.brass,
    );
    crestMedallion.rotation.x = Math.PI / 2;
    crestMedallion.position.set(0, 0.05, 0.045);
    bGroup.add(crestMedallion);
  };

  addGuildWallBanner(-3.65, 2.28, -12.74, 0, true);
  addGuildWallBanner(6.35, 2.28, -12.74, 0, false);
  addGuildWallBanner(-10.72, 2.28, -9.8, Math.PI / 2, false, hall2DividingWallGroup);
  addGuildWallBanner(-10.72, 2.28, 5.05, Math.PI / 2, true, hall2DividingWallGroup);

  // Ornate Round Royal Wall Shields (2nd distinct shield style) on Hall 1 walls
  for (const [sx, sz, rotY] of [
    [-8.5, -12.7, 0],
    [1.45, -12.7, 0],
    [8.36, -4.6, -Math.PI / 2],
  ] as const) {
    const wallShield = createWallDecorativeShieldMesh(mats);
    wallShield.position.set(sx, 2.25, sz);
    wallShield.rotation.y = rotY;
    wallShield.scale.setScalar(0.98);
    tier1Group.add(wallShield);
  }

  // Banded Oak Barrels neatly tucked into Hall 1 far corners (clear of navigation lanes)
  const addCornerOakBarrel = (bx: number, bz: number, scale = 1) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0, bz);
    bGroup.scale.setScalar(scale);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.82, 12), mats.wood);
    body.position.y = 0.41;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);
    for (const ry of [0.16, 0.41, 0.65]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.018, 6, 14), mats.forgedIron);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = ry;
      bGroup.add(hoop);
    }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.04, 12), mats.darkWood);
    lid.position.y = 0.81;
    bGroup.add(lid);
    tier1Group.add(bGroup);
  };
  addCornerOakBarrel(7.75, -12.05, 0.98);
  addCornerOakBarrel(7.05, -12.18, 0.82);
  addCornerOakBarrel(-9.95, -12.05, 0.95);

  // Ornate Royal Treasure Chest overflowing with golden coins beside Cashier #1 / reward corner
  const chestGroup = new THREE.Group();
  chestGroup.position.set(7.45, 0.02, 5.95);
  chestGroup.rotation.y = -Math.PI * 0.72;
  const chestWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3419,
    roughness: 0.54,
    metalness: 0.08,
  });
  const chestGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    emissive: 0x7c4d04,
    emissiveIntensity: 0.28,
    roughness: 0.2,
    metalness: 0.9,
  });
  const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 0.68), chestWoodMat);
  chestBase.position.y = 0.26;
  chestBase.castShadow = true;
  chestBase.receiveShadow = true;
  chestGroup.add(chestBase);
  for (const bx of [-0.36, 0.36]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.72), mats.brass);
    band.position.set(bx, 0.26, 0);
    chestGroup.add(band);
  }
  // Slightly propped open arched chest lid revealing gleaming gold coins inside
  const chestLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 1.06, 12, 1, false, 0, Math.PI),
    chestWoodMat,
  );
  chestLid.rotation.z = Math.PI / 2;
  chestLid.rotation.x = -0.58;
  chestLid.position.set(0, 0.58, -0.22);
  chestLid.castShadow = true;
  chestGroup.add(chestLid);
  const chestLockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.06), chestGoldMat);
  chestLockPlate.position.set(0, 0.42, 0.35);
  chestGroup.add(chestLockPlate);
  // Gleaming mound of gold coins + ruby inside the treasure chest
  const goldMound = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), chestGoldMat);
  goldMound.scale.set(1.1, 0.45, 0.65);
  goldMound.position.set(0, 0.54, 0.02);
  chestGroup.add(goldMound);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mats.ruby);
  chestGem.position.set(0.14, 0.72, 0.06);
  chestGroup.add(chestGem);
  tier1Group.add(chestGroup);

  // Two Large, Bright, Readable Medieval Arched Windows (Back Wall & Left Wall)
  const addArchedMedievalWindow = (
    wx: number,
    wy: number,
    wz: number,
    rotY: number,
    parent: THREE.Group = tier1Group,
  ) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    wGroup.rotation.y = rotY;
    parent.add(wGroup);

    // Carved Cream Marble Window Surround + Arch Crown
    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.56, 0.22), mats.whiteMarble);
    outerFrame.castShadow = true;
    outerFrame.receiveShadow = true;
    wGroup.add(outerFrame);

    const innerRecess = new THREE.Mesh(new THREE.BoxGeometry(1.84, 1.32, 0.15), royalNavyMat);
    innerRecess.position.z = 0.04;
    wGroup.add(innerRecess);

    // Warm sunlit golden window glass
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffb84d,
      emissiveIntensity: 0.92,
      roughness: 0.25,
    });
    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.22), glassMat);
    glassPane.position.z = 0.12;
    wGroup.add(glassPane);

    // Carved stone mullions & bronze transom dividing window into 6 bright panes
    [-0.32, 0.32].forEach((mx) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.28, 0.09), mats.carvedStone);
      mullion.position.set(mx, 0, 0.11);
      wGroup.add(mullion);
    });
    const transom = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.075, 0.1), mats.brass);
    transom.position.set(0, 0.06, 0.115);
    wGroup.add(transom);

    // Top arched pediment + bronze keystone
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.2, 0.28), mats.carvedStone);
    archHeader.position.set(0, 0.84, 0.02);
    archHeader.castShadow = true;
    wGroup.add(archHeader);

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.32), mats.brass);
    keystone.position.set(0, 0.86, 0.03);
    wGroup.add(keystone);

    // Projecting stone sill + twin bronze/stone corbels
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.13, 0.32), mats.whiteMarble);
    sill.position.set(0, -0.82, 0.04);
    sill.castShadow = true;
    wGroup.add(sill);

    [-0.76, 0.76].forEach((cx) => {
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.22), mats.brass);
      corbel.position.set(cx, -0.96, 0.02);
      wGroup.add(corbel);
    });
  };

  // Large Back-Wall & Left-Wall Windows filling the shop with warm daylight
  addArchedMedievalWindow(1.8, 2.22, -12.76, 0);
  addArchedMedievalWindow(-10.74, 2.22, -1.1, Math.PI / 2, hall2DividingWallGroup);

  // Grand Stone, Royal Navy & Bronze Entrance Portal (Z = 7.45)
  [-1.62, 1.62].forEach((jx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.92, 0.56), mats.whiteMarble);
    pillar.position.set(jx, 1.46, 7.45);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    tier1Group.add(pillar);

    const pillarBase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.66), mats.carvedStone);
    pillarBase.position.set(jx, 0.12, 7.45);
    pillarBase.castShadow = true;
    tier1Group.add(pillarBase);

    const pillarBrassCollar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.62), mats.brass);
    pillarBrassCollar.position.set(jx, 2.76, 7.45);
    tier1Group.add(pillarBrassCollar);
    addContactAoStrip(tier1Group, jx, 0.035, 7.45, 0.82, 0.82, 0, 0.38);
  });

  const t1Lintel = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.38, 0.62), mats.whiteMarble);
  t1Lintel.position.set(0, 2.94, 7.45);
  t1Lintel.castShadow = true;
  tier1Group.add(t1Lintel);
  const t1LintelCap = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.11, 0.68), mats.brass);
  t1LintelCap.position.set(0, 3.16, 7.45);
  tier1Group.add(t1LintelCap);

  // Royal Navy & Gold Guild Signboard above the main entrance
  const t1SignFrame = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.78, 0.14), mats.brass);
  t1SignFrame.position.set(0, 3.56, 7.55);
  t1SignFrame.castShadow = true;
  tier1Group.add(t1SignFrame);

  const t1Sign = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.62, 0.16), royalNavyMat);
  t1Sign.position.set(0, 3.56, 7.56);
  tier1Group.add(t1Sign);

  const t1SignTopMold = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.12, 0.22), mats.whiteMarble);
  t1SignTopMold.position.set(0, 3.98, 7.57);
  tier1Group.add(t1SignTopMold);

  [-0.42, 0.42].forEach((sx, idx) => {
    const signSword = createWeaponMeshById('woodenSword', mats, 1);
    signSword.scale.setScalar(0.84);
    signSword.position.set(sx * 0.32, 3.28, 7.7);
    signSword.rotation.z = idx === 0 ? -0.64 : 0.64;
    tier1Group.add(signSword);
  });

  // =========================================================================
  // PART 11: PREMIUM CARTOON MEDIEVAL CHECKOUT COUNTER (Cream Stone, Royal Navy, Bronze & Warm Oak)
  // =========================================================================
  const t1Counter = new THREE.Group();
  t1Counter.position.set(6.05, 0, 4.0);
  addContactAoBox(t1Counter, 0, 0.038, 0, 1.66, 3.06, 0, 0.45);

  // Stepped carved stone & bronze base plinth
  const t1CounterPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.14, 2.66),
    mats.carvedStone,
  );
  t1CounterPlinth.position.y = 0.07;
  t1CounterPlinth.castShadow = true;
  t1CounterPlinth.receiveShadow = true;
  t1Counter.add(t1CounterPlinth);

  const t1CounterBrassSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.045, 2.62),
    mats.brass,
  );
  t1CounterBrassSkirt.position.y = 0.155;
  t1Counter.add(t1CounterBrassSkirt);

  // Main cream sandstone counter body
  const t1CounterBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 0.78, 2.52),
    mats.whiteMarble,
  );
  t1CounterBody.position.y = 0.56;
  t1CounterBody.castShadow = true;
  t1CounterBody.receiveShadow = true;
  t1Counter.add(t1CounterBody);

  // Royal Navy front & side decorative inset panels framed in polished bronze
  const frontGoldFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.62, 2.08),
    mats.brass,
  );
  frontGoldFrame.position.set(-0.515, 0.56, 0);
  t1Counter.add(frontGoldFrame);

  const frontNavyPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.52, 1.96),
    royalNavyMat,
  );
  frontNavyPanel.position.set(-0.52, 0.56, 0);
  t1Counter.add(frontNavyPanel);

  // Gold coin emblem on front of Checkout Counter so selling area is unmistakable
  const frontCoinDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14),
    mats.brass,
  );
  frontCoinDisc.rotation.z = Math.PI / 2;
  frontCoinDisc.position.set(-0.545, 0.56, 0);
  t1Counter.add(frontCoinDisc);

  // 4 Corner Bronze- & Oak-Capped Pilasters
  [-0.49, 0.49].forEach((px) => {
    [-1.22, 1.22].forEach((pz) => {
      const cPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.84, 0.14), mats.darkWood);
      cPost.position.set(px, 0.56, pz);
      cPost.castShadow = true;
      t1Counter.add(cPost);

      const postRing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), mats.brass);
      postRing.position.set(px, 0.92, pz);
      t1Counter.add(postRing);
    });
  });

  // Warm Natural Oak & Bronze-Rimmed Overhanging Countertop Slab
  const t1CounterApron = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.055, 2.66),
    mats.brass,
  );
  t1CounterApron.position.y = 0.96;
  t1Counter.add(t1CounterApron);

  const t1CounterTop = new THREE.Mesh(
    createBeveledBoxGeometry(1.24, 0.095, 2.74, 0.018),
    mats.darkWood,
  );
  t1CounterTop.position.y = 1.01;
  t1CounterTop.castShadow = true;
  t1CounterTop.receiveShadow = true;
  t1Counter.add(t1CounterTop);

  // Dedicated Emerald & Gold Weapon Handover / Payment Mat on customer side of counter
  const handoverMatFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.016, 0.88),
    mats.brass,
  );
  handoverMatFrame.position.set(-0.22, 1.062, -0.05);
  t1Counter.add(handoverMatFrame);

  const handoverMatFelt = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.02, 0.8),
    emeraldZoneMat,
  );
  handoverMatFelt.position.set(-0.22, 1.065, -0.05);
  t1Counter.add(handoverMatFelt);

  // Merchant Ledger & Glowing Brass Cashier Lamp
  const t1LedgerCover = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.46), mats.crimson);
  t1LedgerCover.position.set(-0.14, 1.075, -0.82);
  t1LedgerCover.rotation.y = 0.16;
  t1Counter.add(t1LedgerCover);

  const t1Ledger = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.42), mats.plaster);
  t1Ledger.position.set(-0.13, 1.085, -0.82);
  t1Ledger.rotation.y = 0.16;
  t1Counter.add(t1Ledger);

  const t1LampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 10), mats.brass);
  t1LampBase.position.set(-0.24, 1.09, -1.16);
  t1Counter.add(t1LampBase);
  const t1LampGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.18, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffb338,
      emissiveIntensity: 1.65,
    }),
  );
  t1LampGlow.position.set(-0.24, 1.21, -1.16);
  t1Counter.add(t1LampGlow);
  const t1LampDome = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 10), mats.brass);
  t1LampDome.position.set(-0.24, 1.33, -1.16);
  t1Counter.add(t1LampDome);

  const t1Stool = createWoodenStool(mats);
  t1Stool.position.set(0.92, 0, 0.95);
  t1Counter.add(t1Stool);
  root.add(t1Counter);

  // =========================================================================
  // TIER 2: THE ORNATE STONE SHOP (حجر فخم + زخارف تنين ونباتات بيضاء + كرسي جيمينج حجري)
  // =========================================================================
  // Recessed dark mortar subfloor beneath independent 3D beveled stone flagstones
  const stoneFloor = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.1, 17.0), mats.mortarBed);
  stoneFloor.position.set(-0.9, -0.05, -1.0);
  stoneFloor.receiveShadow = true;
  tier2Group.add(stoneFloor);

  // Calibrated Limestone & Granite PBR materials derived from the reference stone photo
  const warmStoneBlockMat = mats.realStoneBlock.clone();
  warmStoneBlockMat.color.setRGB(2.28, 2.12, 1.84);
  warmStoneBlockMat.roughness = 0.9;

  const stoneFloorBlockMat = mats.realStoneBlock.clone();
  stoneFloorBlockMat.color.setRGB(1.88, 1.78, 1.6);
  stoneFloorBlockMat.roughness = 0.86;
  stoneFloorBlockMat.normalScale.set(1.02, 1.02);

  const hearthFloorBlockMat = mats.realStoneBlock.clone();
  hearthFloorBlockMat.color.setRGB(1.42, 1.38, 1.32);
  hearthFloorBlockMat.roughness = 0.92;
  hearthFloorBlockMat.normalScale.set(1.08, 1.08);

  const t2TrafficZones: StoneFloorTrafficZone[] = [
    // Entrance doorway foot-traffic apron
    { x: 0.0, z: 5.7, radiusX: 2.3, radiusZ: 1.9, intensity: 0.2 },
    // Main central stone hall promenade
    { x: -1.3, z: 1.2, radiusX: 2.6, radiusZ: 4.8, intensity: 0.16 },
    // Left display rack browsing lane
    { x: -5.3, z: 0.5, radiusX: 2.0, radiusZ: 4.2, intensity: 0.18 },
    // Checkout counter waiting queue
    { x: 2.8, z: 4.0, radiusX: 2.0, radiusZ: 2.2, intensity: 0.2 },
    // Central archway threshold into forge wing
    { x: -3.2, z: -5.3, radiusX: 3.4, radiusZ: 1.4, intensity: 0.16 },
  ];

  // Independent 3D beveled limestone flagstones laid continuously across the Tier 2 hall
  buildIrregularFloorPavers(
    tier2Group,
    [{ minX: -9.42, maxX: 7.48, minZ: -6.12, maxZ: 7.28 }],
    stoneFloorBlockMat,
    {
      seed: 2219,
      palette: [0xffffff, 0xf2ece1, 0xe1dad0, 0xf6ebd7, 0xd4d8de, 0xe7dfd0, 0xc9c4b9],
      y: 0.002,
      thickness: 0.028,
      stoneScale: 1.04,
      mortarGap: 0.032,
      trafficZones: t2TrafficZones,
      receiveShadow: true,
    },
  );

  // Subtle floor contact AO & elevated woven crimson runners (cleanly above 3D flagstone tops)
  addContactAoStrip(tier2Group, -1.3, 0.034, 1.4, 3.88, 9.88, 0, 0.34);
  const runnerBorder = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.014, 9.6), mats.brass);
  runnerBorder.position.set(-1.3, 0.038, 1.4);
  runnerBorder.receiveShadow = true;
  tier2Group.add(runnerBorder);
  const runnerCarpet = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.02, 9.3), mats.rug);
  runnerCarpet.position.set(-1.3, 0.044, 1.4);
  runnerCarpet.receiveShadow = true;
  tier2Group.add(runnerCarpet);

  addContactAoStrip(tier2Group, 2.1, 0.034, 3.8, 4.06, 2.46, 0, 0.32);
  const eastCarpet = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.018, 2.2), mats.rug);
  eastCarpet.position.set(2.1, 0.042, 3.8);
  eastCarpet.receiveShadow = true;
  tier2Group.add(eastCarpet);

  // Heat-hardened dark granite flagstone hearth pad along the back forge wing + chamfered curb
  const forgePad = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.016, 3.25), mats.mortarBed);
  forgePad.position.set(-1.4, 0.008, -7.75);
  forgePad.receiveShadow = true;
  tier2Group.add(forgePad);

  buildIrregularFloorPavers(
    tier2Group,
    [{ minX: -8.88, maxX: 6.08, minZ: -9.35, maxZ: -6.16 }],
    hearthFloorBlockMat,
    {
      seed: 2237,
      palette: [0xf4f0ea, 0xe2ddd4, 0xd1cdc6, 0xe8e0d3, 0xc3c6cb],
      y: 0.014,
      thickness: 0.024,
      stoneScale: 0.92,
      mortarGap: 0.028,
      trafficZones: [
        { x: -6.8, z: -7.1, radiusX: 2.1, radiusZ: 1.4, intensity: 0.26 },
        { x: -3.9, z: -8.0, radiusX: 1.4, radiusZ: 1.2, intensity: 0.2 },
        { x: 5.05, z: -7.6, radiusX: 1.7, radiusZ: 1.5, intensity: 0.2 },
      ],
      receiveShadow: true,
    },
  );

  // Chamfered stone curb separating the forge hearth pad from the main shop hall
  const forgePadCurb = new THREE.Mesh(new THREE.BoxGeometry(15.06, 0.044, 0.14), mats.darkStone);
  forgePadCurb.position.set(-1.4, 0.022, -6.14);
  forgePadCurb.receiveShadow = true;
  tier2Group.add(forgePadCurb);
  addContactAoStrip(tier2Group, -1.4, 0.035, -6.04, 15.1, 0.28, 0, 0.44);

  // Tier 2 Stone Workshop Work-Wear Floor Decals (cleanly above 3D flagstones)
  buildForgeWingAndHallDecals(tier2Group, {
    seed: 2202,
    activeBays: [{ x: -6.8 }],
    isWoodFloor: false,
    hallY: 0.039,
    forgePadY: 0.044,
  });

  // Dressed 3D Stone Walls + Molded Stone Skirting Plinths + White Cornice Molding Trim
  const t2LeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.68, 17.16), mats.mortarBed);
  t2LeftWall.position.set(-9.6, 1.84, -1.0);
  t2LeftWall.castShadow = true;
  t2LeftWall.receiveShadow = true;
  tier2Group.add(t2LeftWall);

  const t2BackWall = new THREE.Mesh(new THREE.BoxGeometry(17.56, 3.68, 0.38), mats.mortarBed);
  t2BackWall.position.set(-0.9, 1.84, -9.58);
  t2BackWall.castShadow = true;
  t2BackWall.receiveShadow = true;
  tier2Group.add(t2BackWall);

  const t2RightBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.94, 8.16), mats.mortarBed);
  t2RightBack.position.set(7.65, 1.47, -5.5);
  t2RightBack.castShadow = true;
  t2RightBack.receiveShadow = true;
  tier2Group.add(t2RightBack);

  const t2RightFront = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.96, 6.86), mats.mortarBed);
  t2RightFront.position.set(7.65, 0.48, 4.05);
  t2RightFront.receiveShadow = true;
  tier2Group.add(t2RightFront);
  const t2RightFrontCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 6.96), mats.whiteMarble);
  t2RightFrontCap.position.set(7.65, 1.025, 4.05);
  t2RightFrontCap.castShadow = true;
  t2RightFrontCap.receiveShadow = true;
  tier2Group.add(t2RightFrontCap);
  const t2RightFrontCove = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 6.9), mats.darkStone);
  t2RightFrontCove.position.set(7.65, 0.94, 4.05);
  tier2Group.add(t2RightFrontCove);

  const t2FrontLeft = new THREE.Mesh(new THREE.BoxGeometry(8.12, 0.96, 0.36), mats.mortarBed);
  t2FrontLeft.position.set(-5.58, 0.48, 7.45);
  t2FrontLeft.receiveShadow = true;
  tier2Group.add(t2FrontLeft);
  const t2FrontLeftCap = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.13, 0.56), mats.whiteMarble);
  t2FrontLeftCap.position.set(-5.58, 1.025, 7.45);
  t2FrontLeftCap.castShadow = true;
  t2FrontLeftCap.receiveShadow = true;
  tier2Group.add(t2FrontLeftCap);
  const t2FrontLeftCove = new THREE.Mesh(new THREE.BoxGeometry(8.16, 0.05, 0.46), mats.darkStone);
  t2FrontLeftCove.position.set(-5.58, 0.94, 7.45);
  tier2Group.add(t2FrontLeftCove);

  const t2FrontRight = new THREE.Mesh(new THREE.BoxGeometry(6.16, 0.96, 0.36), mats.mortarBed);
  t2FrontRight.position.set(4.6, 0.48, 7.45);
  t2FrontRight.receiveShadow = true;
  tier2Group.add(t2FrontRight);
  const t2FrontRightCap = new THREE.Mesh(new THREE.BoxGeometry(6.28, 0.13, 0.56), mats.whiteMarble);
  t2FrontRightCap.position.set(4.6, 1.025, 7.45);
  t2FrontRightCap.castShadow = true;
  t2FrontRightCap.receiveShadow = true;
  tier2Group.add(t2FrontRightCap);
  const t2FrontRightCove = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.46), mats.darkStone);
  t2FrontRightCove.position.set(4.6, 0.94, 7.45);
  tier2Group.add(t2FrontRightCove);

  // Subtle coping stone joint ribs along parapet caps so caps read as dressed stone slabs
  for (let cz = 1.1; cz <= 7.0; cz += 1.45) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.025, 0.025), mats.mortarBed);
    seam.position.set(7.65, 1.09, cz);
    tier2Group.add(seam);
  }
  for (let cx = -8.8; cx <= -2.4; cx += 1.55) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.57), mats.mortarBed);
    seam.position.set(cx, 1.09, 7.45);
    tier2Group.add(seam);
  }
  for (let cx = 2.4; cx <= 6.8; cx += 1.45) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.57), mats.mortarBed);
    seam.position.set(cx, 1.09, 7.45);
    tier2Group.add(seam);
  }

  const t2WallSegments: MasonryWallSegment[] = [
    {
      cx: -9.6,
      cy: 0.14,
      cz: -1.0,
      rotY: Math.PI / 2,
      length: 17.16,
      height: 3.48,
      depthOffset: 0.176,
      cutouts: [
        { uMin: 2.45, uMax: 5.55, vMin: 1.34, vMax: 2.94 },
        { uMin: -3.0, uMax: 0.1, vMin: 1.34, vMax: 2.94 },
        { uMin: -7.25, uMax: -4.55, vMin: 1.36, vMax: 2.91 },
        { uMin: 0.42, uMax: 0.78, vMin: 2.01, vMax: 2.61 },
      ],
    },
    { cx: -9.6, cy: 0, cz: -1.0, rotY: -Math.PI / 2, length: 17.16, height: 3.62, depthOffset: 0.176 },
    {
      cx: -0.9,
      cy: 0.14,
      cz: -9.58,
      rotY: 0,
      length: 17.56,
      height: 3.48,
      depthOffset: 0.176,
      cutouts: [
        { uMin: -3.25, uMax: 0.25, vMin: 1.24, vMax: 2.98 },
        { uMin: 1.15, uMax: 4.65, vMin: 1.24, vMax: 2.98 },
        // Expanded cutout for back window + integrated 3D red-brick surround & arch
        { uMin: 5.48, uMax: 7.92, vMin: 1.26, vMax: 3.28 },
        // Fireproof red-brick hearth backing behind Bay 0 forge & chimney
        { uMin: -7.12, uMax: -4.68, vMin: 0.14, vMax: 3.0 },
        // Horizontal architectural brick soldier-course band across production wing
        { uMin: -8.52, uMax: 5.4, vMin: 0.92, vMax: 1.14 },
        { uMin: -3.86, uMax: -3.54, vMin: 2.01, vMax: 2.61 },
        { uMin: 4.94, uMax: 5.26, vMin: 2.01, vMax: 2.61 },
      ],
    },
    { cx: 7.65, cy: 0.14, cz: -5.5, rotY: -Math.PI / 2, length: 8.16, height: 2.76, depthOffset: 0.166 },
    { cx: 7.65, cy: 0, cz: -5.5, rotY: Math.PI / 2, length: 8.16, height: 2.9, depthOffset: 0.166 },
    { cx: 7.65, cy: 0.14, cz: 4.05, rotY: -Math.PI / 2, length: 6.86, height: 0.78, depthOffset: 0.166 },
    { cx: 7.65, cy: 0, cz: 4.05, rotY: Math.PI / 2, length: 6.86, height: 0.92, depthOffset: 0.166 },
    { cx: -5.58, cy: 0.14, cz: 7.45, rotY: Math.PI, length: 8.1, height: 0.78, depthOffset: 0.166 },
    { cx: -5.58, cy: 0, cz: 7.45, rotY: 0, length: 8.1, height: 0.92, depthOffset: 0.166 },
    { cx: 4.6, cy: 0.14, cz: 7.45, rotY: Math.PI, length: 6.14, height: 0.78, depthOffset: 0.166 },
    { cx: 4.6, cy: 0, cz: 7.45, rotY: 0, length: 6.14, height: 0.92, depthOffset: 0.166 },
  ];

  buildStoneMasonryInstanced(tier2Group, t2WallSegments, warmStoneBlockMat, {
    seed: 2201,
    palette: [0xffffff, 0xf3ece0, 0xe2dbd0, 0xf7ecd7, 0xd4d7db, 0xe8dfd0, 0xccc6ba],
    courseScale: 1.0,
    minProtrusion: 0.038,
    maxProtrusion: 0.076,
    mortarGap: 0.018,
    cornerDarkening: 0.24,
    castShadow: true,
    receiveShadow: true,
  });

  // Molded chamfered stone skirting plinths grounding every Tier 2 interior wall onto the flagstone floor
  const addWallStonePlinth = (x: number, z: number, lenX: number, lenZ: number) => {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.16, lenZ), mats.darkStone);
    basePlinth.position.set(x, 0.08, z);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    tier2Group.add(basePlinth);
    const bevelCap = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.08, lenX - 0.03), 0.04, Math.max(0.08, lenZ - 0.03)),
      mats.hearthStone,
    );
    bevelCap.position.set(x, 0.175, z);
    bevelCap.receiveShadow = true;
    tier2Group.add(bevelCap);
  };
  addWallStonePlinth(-9.36, -1.0, 0.18, 16.96);
  addWallStonePlinth(-0.9, -9.34, 17.16, 0.18);
  addWallStonePlinth(7.42, -5.5, 0.16, 8.08);
  addWallStonePlinth(7.42, 4.05, 0.16, 6.76);
  addWallStonePlinth(-5.58, 7.22, 8.0, 0.16);
  addWallStonePlinth(4.6, 7.22, 6.06, 0.16);

  // Carved alternating 3D stone corner quoins reinforcing Tier 2 interior wall corners with rich shadow rhythm
  const addCornerQuoins = (cx: number, cz: number, dirX: 1 | -1, dirZ: 1 | -1, maxH: number) => {
    const courseH = 0.34;
    const count = Math.floor((maxH - 0.22) / courseH);
    for (let i = 0; i < count; i++) {
      const longAlongX = i % 2 === 0;
      const sx = longAlongX ? 0.36 : 0.24;
      const sz = longAlongX ? 0.24 : 0.36;
      const qMat = i % 3 === 0 ? mats.carvedStone : mats.hearthStone;
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(sx, courseH - 0.025, sz), qMat);
      quoin.position.set(
        cx + dirX * (sx * 0.5 - 0.04),
        0.2 + i * courseH + courseH * 0.5,
        cz + dirZ * (sz * 0.5 - 0.04),
      );
      quoin.castShadow = true;
      quoin.receiveShadow = true;
      tier2Group.add(quoin);
    }
  };
  addCornerQuoins(-9.38, -9.36, 1, 1, 3.58);
  addCornerQuoins(7.44, -9.36, -1, 1, 2.86);
  addCornerQuoins(7.44, 7.24, -1, -1, 0.92);
  addCornerQuoins(-9.38, 7.24, 1, -1, 0.92);

  // Integrated 3D Red-Brick Architectural Masonry on Tier 2 (Forge Backing, String-Course Band & Back Window Surround)
  const t2BrickSegments: BrickWallSegment[] = [
    // Fireproof red-brick hearth backing behind Bay 0 forge & chimney (with radial heat-soot gradient)
    {
      cx: -6.8,
      cy: 0.26,
      cz: -9.58,
      rotY: 0,
      length: 2.5,
      height: 2.9,
      depthOffset: 0.176,
      bond: 'running',
      soot: { mode: 'radial', uCenter: 0, vCenter: 1.25, radius: 1.45, intensity: 0.34 },
    },
    // Horizontal red-brick soldier-course architectural band flanking the Bay 0 panel
    {
      cx: -8.765,
      cy: 1.04,
      cz: -9.58,
      rotY: 0,
      length: 1.37,
      height: 0.26,
      depthOffset: 0.176,
      bond: 'soldier',
    },
    {
      cx: -0.5,
      cy: 1.04,
      cz: -9.58,
      rotY: 0,
      length: 10.04,
      height: 0.26,
      depthOffset: 0.176,
      bond: 'soldier',
    },
    // Back window red-brick jambs & soldier-course sill framing the marble window
    {
      cx: 4.76,
      cy: 1.64,
      cz: -9.58,
      rotY: 0,
      length: 0.32,
      height: 1.42,
      depthOffset: 0.176,
      bond: 'header',
    },
    {
      cx: 6.84,
      cy: 1.64,
      cz: -9.58,
      rotY: 0,
      length: 0.32,
      height: 1.42,
      depthOffset: 0.176,
      bond: 'header',
    },
    {
      cx: 5.8,
      cy: 1.4,
      cz: -9.58,
      rotY: 0,
      length: 2.4,
      height: 0.24,
      depthOffset: 0.176,
      bond: 'soldier',
    },
  ];
  buildBrickMasonryInstanced(tier2Group, t2BrickSegments, mats.realBrickBlock, {
    seed: 2241,
    minProtrusion: 0.034,
    maxProtrusion: 0.054,
    mortarGap: 0.012,
    castShadow: true,
    receiveShadow: true,
  });

  // 3D Radial Red-Brick Arch crowning the Tier 2 Back Window
  buildBrickArchInstanced(
    tier2Group,
    [
      {
        cx: 5.8,
        cy: 2.94,
        cz: -9.36,
        radiusX: 1.0,
        radiusY: 0.38,
        archThickness: 0.2,
        depth: 0.16,
        brickCount: 15,
        startAngle: 0.12,
        endAngle: Math.PI - 0.12,
      },
    ],
    mats.realBrickBlock,
    { seed: 2267, castShadow: true, receiveShadow: true },
  );

  addContactAoStrip(tier2Group, -9.14, 0.036, -1.0, 16.7, 0.52, Math.PI / 2, 0.62);
  addContactAoStrip(tier2Group, -0.9, 0.041, -9.16, 17.1, 0.52, 0, 0.62);
  addContactAoStrip(tier2Group, 7.26, 0.036, -5.5, 8.0, 0.44, Math.PI / 2, 0.54);
  addContactAoStrip(tier2Group, 7.26, 0.036, 4.05, 6.7, 0.42, Math.PI / 2, 0.52);
  addContactAoStrip(tier2Group, -5.58, 0.036, 7.08, 7.8, 0.42, 0, 0.52);
  addContactAoStrip(tier2Group, 4.6, 0.036, 7.08, 5.9, 0.42, 0, 0.52);

  // Mobile-friendly vertical interior corner crevice AO for Tier 2 Stone hall
  addCornerCreviceAo(tier2Group, -9.14, 1.84, -9.14, 3.6, 0.86, Math.PI / 4, 0.38);
  addCornerCreviceAo(tier2Group, 7.22, 1.46, -9.14, 2.82, 0.8, -Math.PI / 4, 0.35);
  addCornerCreviceAo(tier2Group, -9.14, 0.54, 7.02, 0.94, 0.7, (3 * Math.PI) / 4, 0.32);
  addCornerCreviceAo(tier2Group, 7.22, 0.54, 7.02, 0.94, 0.7, -(3 * Math.PI) / 4, 0.32);

  // Carved 3D Coursed-Stone Pillars & Deep Stone Archways (preserving inner red-brick soffit rings)
  [-6.85, -2.4, 1.88].forEach((archCenterX) => {
    const span = archCenterX === -6.85 ? 4.4 : 4.28;
    const arch = createStoneArchSpan(span, 2.15, mats, warmStoneBlockMat);
    arch.position.set(archCenterX, 0, -6.52);
    tier2Group.add(arch);
  });

  // White Dragon & Botanical Bas-Relief Plaques recessed cleanly into dark-stone shadow frames
  const addDragonBotanicalReliefPlaque = (
    px: number,
    py: number,
    pz: number,
    rotY: number,
    width = 3.1,
    height = 1.45,
  ) => {
    const g = new THREE.Group();
    g.position.set(px, py, pz);
    g.rotation.y = rotY;
    const shadowBack = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.32, height + 0.32, 0.055),
      mats.darkStone,
    );
    shadowBack.position.z = -0.015;
    shadowBack.castShadow = true;
    shadowBack.receiveShadow = true;
    g.add(shadowBack);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, height + 0.22, 0.085), mats.whiteMarble);
    frame.castShadow = true;
    frame.receiveShadow = true;
    g.add(frame);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.stoneRelief);
    face.position.z = 0.049;
    g.add(face);
    // Corner carved stone rosette bosses anchoring the plaque frame into the masonry wall
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sy) => {
        const boss = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.04), mats.carvedStone);
        boss.position.set(sx * (width * 0.5 + 0.055), sy * (height * 0.5 + 0.055), 0.045);
        g.add(boss);
      });
    });
    tier2Group.add(g);
  };

  // Back wall grand white dragon & botanical stone reliefs
  addDragonBotanicalReliefPlaque(-2.4, 2.25, -9.32, 0, 3.25, 1.5);
  addDragonBotanicalReliefPlaque(2.0, 2.25, -9.32, 0, 3.25, 1.5);
  // Left wall white dragon & botanical stone reliefs
  addDragonBotanicalReliefPlaque(-9.34, 2.28, -5.0, Math.PI / 2, 2.8, 1.35);
  addDragonBotanicalReliefPlaque(-9.34, 2.28, 0.45, Math.PI / 2, 2.8, 1.35);
  addDragonBotanicalReliefPlaque(-9.34, 2.28, 4.9, Math.PI / 2, 2.4, 1.3);

  // White Cornice Molding Top Trim + Recessed Shadow Cove Fillet on Stone Walls
  const t2BackCorniceCove = new THREE.Mesh(new THREE.BoxGeometry(17.64, 0.1, 0.46), mats.darkStone);
  t2BackCorniceCove.position.set(-0.9, 3.59, -9.56);
  tier2Group.add(t2BackCorniceCove);
  const t2BackCornice = new THREE.Mesh(new THREE.BoxGeometry(17.82, 0.24, 0.58), mats.whiteMarble);
  t2BackCornice.position.set(-0.9, 3.74, -9.58);
  t2BackCornice.castShadow = true;
  tier2Group.add(t2BackCornice);

  const t2LeftCorniceCove = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 17.24), mats.darkStone);
  t2LeftCorniceCove.position.set(-9.58, 3.59, -1.0);
  tier2Group.add(t2LeftCorniceCove);
  const t2LeftCornice = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 17.42), mats.whiteMarble);
  t2LeftCornice.position.set(-9.6, 3.74, -1.0);
  t2LeftCornice.castShadow = true;
  tier2Group.add(t2LeftCornice);

  // Grand Stone Entrance Jambs (3D Ashlar Courses + Stepped Plinths + Preserved Red-Brick Bands & Arch)
  const t2JambL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.9, 0.6), mats.mortarBed);
  t2JambL.position.set(-1.62, 1.45, 7.45);
  t2JambL.castShadow = true;
  t2JambL.receiveShadow = true;
  tier2Group.add(t2JambL);
  const t2JambR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.9, 0.6), mats.mortarBed);
  t2JambR.position.set(1.62, 1.45, 7.45);
  t2JambR.castShadow = true;
  t2JambR.receiveShadow = true;
  tier2Group.add(t2JambR);

  const t2EntranceStoneSegments: MasonryWallSegment[] = [];
  [-1.62, 1.62].forEach((jx, jIdx) => {
    // Contact AO + Stepped stone plinth base + carved abacus capital on each entrance jamb
    addContactAoStrip(tier2Group, jx, 0.036, 7.45, 0.9, 0.94, 0, 0.56);
    const jambFooting = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.74), mats.darkStone);
    jambFooting.position.set(jx, 0.07, 7.45);
    jambFooting.castShadow = true;
    jambFooting.receiveShadow = true;
    tier2Group.add(jambFooting);
    const jambDado = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.66), mats.carvedStone);
    jambDado.position.set(jx, 0.18, 7.45);
    tier2Group.add(jambDado);
    const jambCap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.7), mats.whiteMarble);
    jambCap.position.set(jx, 2.78, 7.45);
    jambCap.castShadow = true;
    tier2Group.add(jambCap);

    // 3D ashlar stone bands between the existing red-brick header courses (y = 0.74..1.20 & 1.92..2.38)
    const bands: Array<{ y: number; h: number }> = [
      { y: 0.22, h: 0.5 },
      { y: 1.22, h: 0.68 },
      { y: 2.4, h: 0.34 },
    ];
    bands.forEach((b) => {
      t2EntranceStoneSegments.push(
        { cx: jx, cy: b.y, cz: 7.45, rotY: 0, length: 0.54, height: b.h, depthOffset: 0.285 },
        { cx: jx, cy: b.y, cz: 7.45, rotY: Math.PI, length: 0.54, height: b.h, depthOffset: 0.285 },
        { cx: jx, cy: b.y, cz: 7.45, rotY: jIdx === 0 ? Math.PI / 2 : -Math.PI / 2, length: 0.6, height: b.h, depthOffset: 0.255 },
      );
    });
  });
  buildStoneMasonryInstanced(tier2Group, t2EntranceStoneSegments, warmStoneBlockMat, {
    seed: 2283,
    palette: [0xf7f2e8, 0xe7dfd1, 0xd9d2c5, 0xeee4d2],
    courseScale: 0.74,
    minProtrusion: 0.024,
    maxProtrusion: 0.042,
    mortarGap: 0.013,
    cornerDarkening: 0.18,
    castShadow: true,
    receiveShadow: true,
  });

  const t2LintelSoffit = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.08, 0.54), mats.darkStone);
  t2LintelSoffit.position.set(0, 2.75, 7.45);
  tier2Group.add(t2LintelSoffit);
  const t2Lintel = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.44, 0.66), mats.whiteMarble);
  t2Lintel.position.set(0, 3.0, 7.45);
  t2Lintel.castShadow = true;
  t2Lintel.receiveShadow = true;
  tier2Group.add(t2Lintel);

  // Integrated Red-Brick Jamb Banding & Doorway Header Trim on Tier 2 Entrance (preserved!)
  const t2EntranceBrickSegments: BrickWallSegment[] = [];
  [-1.62, 1.62].forEach((jx, jIdx) => {
    [0.74, 1.92].forEach((bandY) => {
      t2EntranceBrickSegments.push(
        { cx: jx, cy: bandY, cz: 7.45, rotY: 0, length: 0.54, height: 0.46, depthOffset: 0.288, bond: 'header', brickScale: 0.9 },
        { cx: jx, cy: bandY, cz: 7.45, rotY: Math.PI, length: 0.54, height: 0.46, depthOffset: 0.288, bond: 'header', brickScale: 0.9 },
        { cx: jx, cy: bandY, cz: 7.45, rotY: jIdx === 0 ? Math.PI / 2 : -Math.PI / 2, length: 0.6, height: 0.46, depthOffset: 0.258, bond: 'header', brickScale: 0.9 },
      );
    });
  });
  buildBrickMasonryInstanced(tier2Group, t2EntranceBrickSegments, mats.realBrickBlock, {
    seed: 2289,
    minProtrusion: 0.024,
    maxProtrusion: 0.038,
    mortarGap: 0.011,
    castShadow: true,
    receiveShadow: true,
  });
  buildBrickArchInstanced(
    tier2Group,
    [
      {
        cx: 0,
        cy: 2.46,
        cz: 7.45,
        radiusX: 1.32,
        radiusY: 0.3,
        archThickness: 0.15,
        depth: 0.42,
        brickCount: 15,
        startAngle: 0.22,
        endAngle: Math.PI - 0.22,
      },
    ],
    mats.realBrickBlock,
    { seed: 2293, castShadow: true, receiveShadow: true },
  );

  const t2SignOuter = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.82, 0.14), mats.hearthStone);
  t2SignOuter.position.set(0, 3.55, 7.54);
  t2SignOuter.castShadow = true;
  tier2Group.add(t2SignOuter);
  const t2Sign = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.66, 0.12), mats.darkStone);
  t2Sign.position.set(0, 3.55, 7.6);
  tier2Group.add(t2Sign);
  const t2SignTrim = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.12, 0.2), mats.whiteMarble);
  t2SignTrim.position.set(0, 3.96, 7.58);
  t2SignTrim.castShadow = true;
  tier2Group.add(t2SignTrim);
  [-1.3, 1.3].forEach((bx) => {
    [-0.26, 0.26].forEach((by) => {
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), mats.brass);
      stud.position.set(bx, 3.55 + by, 7.66);
      tier2Group.add(stud);
    });
  });
  [-0.5, 0.5].forEach((sx, idx) => {
    const signStoneSword = createWeaponMeshById('stoneSword', mats, 3);
    signStoneSword.scale.setScalar(0.84);
    signStoneSword.position.set(sx * 0.28, 3.25, 7.74);
    signStoneSword.rotation.z = idx === 0 ? -0.64 : 0.64;
    tier2Group.add(signStoneSword);
  });

  // Tier 2 Back Window (deep stone reveal shadow, carved limestone mullions & sill corbels + preserved red-brick arch)
  const t2WinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.42, 0.22), mats.whiteMarble);
  t2WinFrame.position.set(5.8, 2.35, -9.35);
  t2WinFrame.castShadow = true;
  t2WinFrame.receiveShadow = true;
  tier2Group.add(t2WinFrame);
  const t2WinRecess = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.22, 0.14), mats.darkStone);
  t2WinRecess.position.set(5.8, 2.35, -9.29);
  tier2Group.add(t2WinRecess);
  const t2WinGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, 1.12),
    new THREE.MeshStandardMaterial({ color: 0xffdf9a, emissive: 0xffb347, emissiveIntensity: 0.85 }),
  );
  t2WinGlass.position.set(5.8, 2.35, -9.21);
  tier2Group.add(t2WinGlass);
  // Carved stone mullions & transom dividing the window into 6 medieval leaded lights
  [-0.25, 0.25].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.18, 0.1), mats.carvedStone);
    mullion.position.set(5.8 + mx, 2.35, -9.22);
    tier2Group.add(mullion);
  });
  const transom = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.11), mats.carvedStone);
  transom.position.set(5.8, 2.38, -9.21);
  tier2Group.add(transom);
  // Projecting stone sill + twin carved stone corbel brackets
  const t2WinSill = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.1, 0.3), mats.whiteMarble);
  t2WinSill.position.set(5.8, 1.62, -9.3);
  t2WinSill.castShadow = true;
  tier2Group.add(t2WinSill);
  [-0.64, 0.64].forEach((cx) => {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.22), mats.carvedStone);
    corbel.position.set(5.8 + cx, 1.48, -9.32);
    corbel.castShadow = true;
    tier2Group.add(corbel);
  });

  // Larger Ornate Stone Checkout Counter (Tier 2 — grounded with contact AO, 3D stone masonry & wood/metal contrast)
  const t2Counter = new THREE.Group();
  t2Counter.position.set(4.85, 0, 4.0);
  addContactAoBox(t2Counter, 0, 0.036, 0, 1.84, 3.62, 0, 0.62);
  const t2CounterBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.06, 2.94), mats.mortarBed);
  t2CounterBase.position.y = 0.53;
  t2CounterBase.castShadow = true;
  t2CounterBase.receiveShadow = true;
  t2Counter.add(t2CounterBase);

  buildStoneMasonryInstanced(
    t2Counter,
    [
      { cx: 0, cy: 0.18, cz: 0, rotY: Math.PI / 2, length: 2.9, height: 0.84, depthOffset: 0.575 },
      { cx: 0, cy: 0.18, cz: 0, rotY: 0, length: 1.16, height: 0.84, depthOffset: 1.455 },
      { cx: 0, cy: 0.18, cz: 0, rotY: Math.PI, length: 1.16, height: 0.84, depthOffset: 1.455 },
    ],
    warmStoneBlockMat,
    {
      seed: 2299,
      palette: [0xf4eee3, 0xe4ddd0, 0xd8d2c6, 0xeee4d2],
      courseScale: 0.7,
      minProtrusion: 0.022,
      maxProtrusion: 0.038,
      mortarGap: 0.012,
      cornerDarkening: 0.2,
      castShadow: true,
      receiveShadow: true,
    },
  );

  // Corner carved stone pilasters framing the front relief panel
  [-1.36, 1.36].forEach((pz) => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.22), mats.carvedStone);
    pilaster.position.set(-0.56, 0.6, pz);
    pilaster.castShadow = true;
    t2Counter.add(pilaster);
  });

  const t2CounterPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.18, 3.12), mats.darkStone);
  t2CounterPlinth.position.y = 0.09;
  t2CounterPlinth.castShadow = true;
  t2CounterPlinth.receiveShadow = true;
  t2Counter.add(t2CounterPlinth);
  const t2CounterCove = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 3.04), mats.darkStone);
  t2CounterCove.position.y = 1.03;
  t2Counter.add(t2CounterCove);
  const t2CounterTop = new THREE.Mesh(createBeveledBoxGeometry(1.4, 0.12, 3.16, 0.018), mats.whiteMarble);
  t2CounterTop.position.y = 1.11;
  t2CounterTop.castShadow = true;
  t2CounterTop.receiveShadow = true;
  t2Counter.add(t2CounterTop);

  // Subtle coin/weapon usage scuffs & oil-lantern ring on the marble checkout slab
  buildWorkshopFloorDecals(t2Counter, [
    { kind: 'table_wear', x: -0.1, z: 0.2, scaleX: 0.92, scaleZ: 1.56, rotY: 0.06, strength: 0.56, y: 1.174 },
    { kind: 'drag_scratches', x: -0.16, z: -0.25, scaleX: 0.78, scaleZ: 1.25, rotY: -0.08, strength: 0.46, y: 1.175 },
  ]);

  // Recessed shadow border + White ornamental relief along front face of stone counter
  const t2CounterReliefFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 2.28), mats.darkStone);
  t2CounterReliefFrame.position.set(-0.6, 0.56, 0);
  t2Counter.add(t2CounterReliefFrame);
  const t2CounterRelief = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.72), mats.stoneRelief);
  t2CounterRelief.rotation.y = -Math.PI / 2;
  t2CounterRelief.position.set(-0.632, 0.56, 0);
  t2Counter.add(t2CounterRelief);

  // Distinct wooden & metal counter props (oak coin tray + leather-bound ledger + brass lantern)
  const t2CoinTray = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.34), mats.darkWood);
  t2CoinTray.position.set(-0.34, 1.19, 0.85);
  t2CoinTray.rotation.y = -0.14;
  t2Counter.add(t2CoinTray);
  const t2CoinTrayRim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.3), mats.brass);
  t2CoinTrayRim.position.set(-0.34, 1.21, 0.85);
  t2CoinTrayRim.rotation.y = -0.14;
  t2Counter.add(t2CoinTrayRim);

  const t2LedgerCover = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.55), mats.leather);
  t2LedgerCover.position.set(-0.16, 1.198, -0.82);
  t2LedgerCover.rotation.y = 0.18;
  t2Counter.add(t2LedgerCover);
  const t2Ledger = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.49), mats.plaster);
  t2Ledger.position.set(-0.15, 1.22, -0.82);
  t2Ledger.rotation.y = 0.18;
  t2Counter.add(t2Ledger);

  const t2LanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 8), mats.brass);
  t2LanternBase.position.set(-0.28, 1.2, -1.24);
  t2Counter.add(t2LanternBase);
  const t2LanternGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffa834, emissiveIntensity: 1.8 }),
  );
  t2LanternGlow.position.set(-0.28, 1.32, -1.24);
  t2Counter.add(t2LanternGlow);
  const t2LanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 8), mats.brass);
  t2LanternCap.position.set(-0.28, 1.45, -1.24);
  t2Counter.add(t2LanternCap);
  tier2Group.add(t2Counter);

  // Surface-aligned vertical torch soot plumes on Tier 2 stone masonry walls
  buildSurfaceDecals(
    tier2Group,
    generateWallSootPlacements(
      [
        { x: -9.31, y: 2.86, z: -1.6, facing: 'west', scaleU: 0.68, scaleV: 1.12, strength: 0.78 },
        { x: -4.6, y: 2.86, z: -9.31, facing: 'north', scaleU: 0.72, scaleV: 1.16, strength: 0.8 },
        { x: 4.2, y: 2.86, z: -9.31, facing: 'north', scaleU: 0.68, scaleV: 1.1, strength: 0.76 },
      ],
      2907,
    ),
  );

  // Decorative Gaming-Chair-Inspired Carved Stone Throne behind Stone Checkout Counter (Non-sittable!)
  const stoneGamingChair = createCarvedStoneGamingChair(mats);
  stoneGamingChair.position.set(6.35, 0, 5.28);
  stoneGamingChair.rotation.y = -Math.PI * 0.58;
  tier2Group.add(stoneGamingChair);

  // =========================================================================
  // SHARED CASH REGISTER TIERS (mount height tracks both Tier 1 & Tier 2 counters)
  // =========================================================================
  const { registerGroup, registerTiers } = createCashRegisterTiers(mats);
  registerGroup.position.set(4.81, 1.12, 4.22);
  root.add(registerGroup);

  const checkoutHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.8, 3.05),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  checkoutHitbox.position.set(4.85, 0.9, 4.0);
  checkoutHitbox.userData = { interactType: 'checkout' };
  root.add(checkoutHitbox);
  interactables.push(checkoutHitbox);

  // =========================================================================
  // ANIMATED DOUBLE ENTRANCE DOORS (Z = 8.94 in 20% expanded store)
  // =========================================================================
  const doorLeftPivot = new THREE.Group();
  doorLeftPivot.position.set(-1.42 * 1.2, 0, 7.45 * 1.2);
  doorLeftPivot.scale.set(1.2, 1, 1);
  root.add(doorLeftPivot);

  const doorRightPivot = new THREE.Group();
  doorRightPivot.position.set(1.42 * 1.2, 0, 7.45 * 1.2);
  doorRightPivot.scale.set(1.2, 1, 1);
  root.add(doorRightPivot);

  const buildDoorWingVisual = (side: -1 | 1, style: 'wood' | 'stone'): THREE.Group => {
    const g = new THREE.Group();
    const width = 1.4;
    const cx = side === -1 ? width / 2 : -width / 2;
    const panelMat = style === 'wood' ? mats.wood : mats.darkStone;
    const frameMat = style === 'wood' ? mats.darkWood : mats.whiteMarble;

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.02, 2.55, style === 'wood' ? 0.12 : 0.14),
      style === 'wood' ? mats.woodSubfloor : panelMat,
    );
    panel.position.set(cx, 1.28, 0);
    panel.castShadow = true;
    g.add(panel);

    if (style === 'wood') {
      buildWoodPlankPanelsInstanced(
        g,
        [
          { cx, cy: 1.28, cz: 0.058, rotY: 0, width: width - 0.04, height: 2.5, grainAxis: 'vertical', plankWidth: 0.21, plankThickness: 0.024, gap: 0.01, palette: WARM_WOOD_PALETTE },
          { cx, cy: 1.28, cz: -0.058, rotY: Math.PI, width: width - 0.04, height: 2.5, grainAxis: 'vertical', plankWidth: 0.21, plankThickness: 0.024, gap: 0.01, palette: WARM_WOOD_PALETTE },
        ],
        mats.realWoodPlank,
        { seed: side === -1 ? 1051 : 1052, castShadow: true, receiveShadow: true },
      );

      // Vertical timber door stiles & diagonal Z-braces with wooden dowel pegs
      const stileOffset = width * 0.5 - 0.06;
      [-stileOffset, stileOffset].forEach((sx) => {
        const stile = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.48, 0.175), mats.darkWood);
        stile.position.set(cx + sx, 1.28, 0);
        g.add(stile);
      });
      [0.72, 1.86].forEach((by, idx) => {
        const zBrace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.22, 0.17), mats.darkWood);
        zBrace.position.set(cx, by, 0);
        zBrace.rotation.z = (idx === 0 ? 1 : -1) * side * 0.72;
        g.add(zBrace);
      });
      const doorPegs: TimberPegSpec[] = [];
      [-0.44, 0, 0.44].forEach((px) => {
        [0.16, 2.45].forEach((py) => {
          doorPegs.push(
            { x: cx + px, y: py, z: 0.095, axis: 'z', radius: 0.017, length: 0.032 },
            { x: cx + px, y: py, z: -0.095, axis: 'z', radius: 0.017, length: 0.032 },
          );
        });
      });
      buildTimberPegsInstanced(g, doorPegs, mats.woodJoineryPeg);
    } else {
      // Carved Tier 2 Stone Door Wing: chamfered limestone coffer borders, iron hinge straps & brass rivets
      const stileOffset = width * 0.5 - 0.08;
      [-stileOffset, stileOffset].forEach((sx) => {
        const stile = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 0.175), mats.carvedStone);
        stile.position.set(cx + sx, 1.28, 0);
        g.add(stile);
      });
      [0.72, 1.86].forEach((cy) => {
        const cofferBorder = new THREE.Mesh(new THREE.BoxGeometry(width - 0.34, 0.84, 0.168), mats.hearthStone);
        cofferBorder.position.set(cx, cy, 0);
        g.add(cofferBorder);
        const cofferInner = new THREE.Mesh(new THREE.BoxGeometry(width - 0.48, 0.68, 0.174), mats.darkStone);
        cofferInner.position.set(cx, cy, 0);
        g.add(cofferInner);
      });
      // Forged iron hinge straps & brass rivets near hinge side
      const hingeEdgeX = side === -1 ? 0.32 : -0.32;
      [0.52, 2.04].forEach((hy) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.185), mats.iron);
        strap.position.set(hingeEdgeX, hy, 0);
        g.add(strap);
        [-0.22, 0, 0.22].forEach((rx) => {
          const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.195, 6), mats.brass);
          rivet.rotation.x = Math.PI / 2;
          rivet.position.set(hingeEdgeX + rx, hy, 0);
          g.add(rivet);
        });
      });
    }

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.16, 0.18), frameMat);
    topRail.position.set(cx, 2.45, 0);
    g.add(topRail);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.16, 0.18), frameMat);
    botRail.position.set(cx, 0.16, 0);
    g.add(botRail);
    const midBand = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, 0.12, 0.18),
      style === 'wood' ? mats.iron : mats.brass,
    );
    midBand.position.set(cx, 1.28, 0);
    g.add(midBand);

    // Door ring handle near center meeting seam
    const handleX = side === -1 ? width - 0.18 : -width + 0.18;
    if (style === 'stone') {
      const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.185, 8), mats.iron);
      escutcheon.rotation.x = Math.PI / 2;
      escutcheon.position.set(handleX, 1.12, 0);
      g.add(escutcheon);
    }
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.022, 6, 12),
      style === 'wood' ? mats.iron : mats.brass,
    );
    handle.position.set(handleX, 1.12, 0.11);
    g.add(handle);
    return g;
  };

  const doorLeftWood = buildDoorWingVisual(-1, 'wood');
  const doorRightWood = buildDoorWingVisual(1, 'wood');
  const doorLeftStone = buildDoorWingVisual(-1, 'stone');
  const doorRightStone = buildDoorWingVisual(1, 'stone');
  doorLeftStone.visible = false;
  doorRightStone.visible = false;

  doorLeftPivot.add(doorLeftWood);
  doorLeftPivot.add(doorLeftStone);
  doorRightPivot.add(doorRightWood);
  doorRightPivot.add(doorRightStone);

  // =========================================================================
  // OFFICE ANNEX & LOCKED DOORWAY (aligned with widened right wall at X = 10.38)
  // =========================================================================
  const officeAnnexGroup = new THREE.Group();
  officeAnnexGroup.position.set(2.73, 0, 0);
  root.add(officeAnnexGroup);

  const officeJambN = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.65, 0.32), mats.whiteMarble);
  officeJambN.position.set(7.65, 1.32, -1.45);
  officeAnnexGroup.add(officeJambN);
  const officeJambS = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.65, 0.32), mats.whiteMarble);
  officeJambS.position.set(7.65, 1.32, 0.65);
  officeAnnexGroup.add(officeJambS);
  const officeLintel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 2.46), mats.brass);
  officeLintel.position.set(7.65, 2.66, -0.4);
  officeAnnexGroup.add(officeLintel);

  const officeDoorBarrier = new THREE.Group();
  officeDoorBarrier.position.set(7.65, 0, -0.4);
  const gatePanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 1.88), mats.darkWood);
  gatePanel.position.y = 0.42;
  officeDoorBarrier.add(gatePanel);
  const gateRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.88), mats.brass);
  gateRailTop.position.y = 1.65;
  officeDoorBarrier.add(gateRailTop);
  for (let b = -3; b <= 3; b++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.05, 0.08), mats.iron);
    bar.position.set(0, 1.04, b * 0.26);
    bar.castShadow = true;
    officeDoorBarrier.add(bar);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 4), mats.brass);
    spike.rotation.y = Math.PI / 4;
    spike.position.set(0, 2.18, b * 0.26);
    officeDoorBarrier.add(spike);
  }
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.3), mats.brass);
  lockPlate.position.set(0, 1.15, 0);
  officeDoorBarrier.add(lockPlate);
  officeAnnexGroup.add(officeDoorBarrier);

  const officeDoorHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.4, 2.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  officeDoorHitbox.position.set(7.45, 1.2, -0.4);
  officeDoorHitbox.userData = { interactType: 'office_door' };
  officeAnnexGroup.add(officeDoorHitbox);
  interactables.push(officeDoorHitbox);

  // HR Room Expansion Annex Floor: Matching Clean Warm-Cream Stylized Tile Floor & Sleek Rounded Rug
  const officeFloor = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.1, 9.0), sandstoneSubfloorMat);
  officeFloor.position.set(9.55, -0.045, -1.85);
  officeFloor.receiveShadow = true;
  officeAnnexGroup.add(officeFloor);

  const officeTileFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createCartoonTileFloorTexture(1.3, 3.0),
    roughness: 0.93,
    metalness: 0.0,
  });
  const officeTileFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 8.7), officeTileFloorMat);
  officeTileFloor.rotation.x = -Math.PI / 2;
  officeTileFloor.position.set(9.52, 0.009, -1.85);
  officeTileFloor.receiveShadow = true;
  officeAnnexGroup.add(officeTileFloor);

  const officeRug = createRoundedZoneFloorMat(2.26, 3.55, 0.34, royalNavyMat);
  officeRug.position.set(9.6, 0.022, -1.6);
  officeAnnexGroup.add(officeRug);
  const officeRugTrim = createRoundedOutlineBand(2.34, 3.63, 0.36, 0.055, thinBronzeTrimMat);
  officeRugTrim.position.set(9.6, 0.027, -1.6);
  officeAnnexGroup.add(officeRugTrim);

  const officeBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.96, 3.48, 0.34), wallMasonryShortMat);
  officeBackWall.position.set(9.55, 1.74, -6.35);
  officeBackWall.castShadow = true;
  officeBackWall.receiveShadow = true;
  officeAnnexGroup.add(officeBackWall);

  const officeRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.94, 9.02), wallMasonryLowMat);
  officeRightWall.position.set(11.45, 0.47, -1.85);
  officeRightWall.receiveShadow = true;
  officeAnnexGroup.add(officeRightWall);
  const officeRightCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 9.12), ivoryStonePillarMat);
  officeRightCap.position.set(11.45, 0.98, -1.85);
  officeAnnexGroup.add(officeRightCap);

  const officeFrontWall = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.94, 0.3), wallMasonryLowMat);
  officeFrontWall.position.set(9.55, 0.47, 2.65);
  officeFrontWall.receiveShadow = true;
  officeAnnexGroup.add(officeFrontWall);
  const officeFrontCap = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.12, 0.48), ivoryStonePillarMat);
  officeFrontCap.position.set(9.55, 0.98, 2.65);
  officeAnnexGroup.add(officeFrontCap);

  addContactAoStrip(officeAnnexGroup, 9.55, 0.015, -6.05, 3.8, 0.32, 0, 0.16);
  addContactAoStrip(officeAnnexGroup, 11.2, 0.015, -1.85, 8.8, 0.3, Math.PI / 2, 0.15);
  addContactAoStrip(officeAnnexGroup, 9.55, 0.015, 2.4, 3.7, 0.3, 0, 0.15);

  const officeDeskGroup = new THREE.Group();
  officeDeskGroup.position.set(9.6, 0, -4.6);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 1.02), mats.woodSubfloor);
  deskTop.position.y = 0.77;
  deskTop.castShadow = true;
  officeDeskGroup.add(deskTop);
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.74, 0.84), mats.woodSubfloor);
  deskBody.position.y = 0.37;
  deskBody.castShadow = true;
  officeDeskGroup.add(deskBody);
  buildWoodPlankPanelsInstanced(
    officeDeskGroup,
    [
      { cx: 0, cy: 0.808, cz: 0, rotX: -Math.PI / 2, width: 1.84, height: 1.04, grainAxis: 'horizontal', plankWidth: 0.22, plankThickness: 0.02, palette: DARK_TIMBER_PALETTE },
      { cx: 0, cy: 0.37, cz: 0.418, rotY: 0, width: 1.62, height: 0.72, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.02, palette: WARM_WOOD_PALETTE },
      { cx: 0, cy: 0.37, cz: -0.418, rotY: Math.PI, width: 1.62, height: 0.72, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.02, palette: WARM_WOOD_PALETTE },
      { cx: -0.808, cy: 0.37, cz: 0, rotY: -Math.PI / 2, width: 0.84, height: 0.72, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.02, palette: WARM_WOOD_PALETTE },
      { cx: 0.808, cy: 0.37, cz: 0, rotY: Math.PI / 2, width: 0.84, height: 0.72, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.02, palette: WARM_WOOD_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 9646, castShadow: true, receiveShadow: true },
  );
  const deskLedger = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.36), mats.plaster);
  deskLedger.position.set(-0.25, 0.865, 0.05);
  officeDeskGroup.add(deskLedger);
  const deskLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 8), mats.brass);
  deskLampBase.position.set(0.58, 0.95, -0.2);
  officeDeskGroup.add(deskLampBase);
  const deskLampOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb338, emissiveIntensity: 1.4 }),
  );
  deskLampOrb.position.set(0.58, 1.12, -0.2);
  officeDeskGroup.add(deskLampOrb);
  officeAnnexGroup.add(officeDeskGroup);

  const officeShelf = createBookshelfWithProps(mats, 1.95);
  officeShelf.position.set(9.55, 0, -6.02);
  officeAnnexGroup.add(officeShelf);
  const officeStool = createWoodenStool(mats);
  officeStool.position.set(8.2, 0, -4.6);
  officeAnnexGroup.add(officeStool);

  const officeDeskHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.6, 1.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  officeDeskHitbox.position.set(9.6, 0.8, -4.6);
  officeDeskHitbox.userData = { interactType: 'office_desk' };
  officeAnnexGroup.add(officeDeskHitbox);
  interactables.push(officeDeskHitbox);

  // =========================================================================
  // LIGHTING & TORCHES (Strictly <= 3 PointLights total!)
  // =========================================================================
  const torchLights: THREE.PointLight[] = [];
  const torchFlames: THREE.Mesh[] = [];
  const torchSpots: Array<[number, number, number]> = [
    [-9.25 * 1.2, 2.35, -1.6 * 1.2],
    [-4.6 * 1.2, 2.35, -9.25 * 1.2],
    [4.2 * 1.2, 2.35, -9.25 * 1.2],
  ];
  torchSpots.forEach(([tx, ty, tz], idx) => {
    const isWestWall = tx < -8;
    const torchParent = isWestWall ? hall2PreExpansionProps : root;
    // Forged-iron wall backing plate & sconce collar grounding the torch onto the wall
    const wallPlate = new THREE.Mesh(
      new THREE.BoxGeometry(isWestWall ? 0.04 : 0.22, 0.36, isWestWall ? 0.22 : 0.04),
      mats.obsidianIron,
    );
    wallPlate.position.set(isWestWall ? tx - 0.11 : tx, ty - 0.02, isWestWall ? tz : tz - 0.11);
    torchParent.add(wallPlate);
    const sconceArm = new THREE.Mesh(
      new THREE.BoxGeometry(isWestWall ? 0.14 : 0.05, 0.05, isWestWall ? 0.05 : 0.14),
      mats.iron,
    );
    sconceArm.position.set(isWestWall ? tx - 0.05 : tx, ty - 0.08, isWestWall ? tz : tz - 0.05);
    torchParent.add(sconceArm);
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.046, 0.28, 8), mats.iron);
    bracket.position.set(tx, ty, tz);
    torchParent.add(bracket);
    const cupCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.074, 0.06, 8), mats.obsidianIron);
    cupCollar.position.set(tx, ty + 0.13, tz);
    torchParent.add(cupCollar);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), mats.ember);
    flame.position.set(tx, ty + 0.25, tz);
    torchParent.add(flame);
    torchFlames.push(flame);
    if (idx < 2) {
      const pLight = new THREE.PointLight(0xffb15c, 4.6, 9.2, 2.0);
      pLight.position.set(tx + (isWestWall ? 0.52 : 0), ty + 0.18, tz + (tz < -8 ? 0.52 : 0));
      torchParent.add(pLight);
      torchLights.push(pLight);
    }
  });

  [-2.35 * 1.2, 2.35 * 1.2].forEach((lx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.5, 8), mats.darkWood);
    post.position.set(lx, 1.25, 8.25 * 1.2);
    post.castShadow = true;
    root.add(post);
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xffdc8a, emissive: 0xffa438, emissiveIntensity: 1.4 }),
    );
    lantern.position.set(lx, 2.54, 8.25 * 1.2);
    root.add(lantern);
  });

  // Physically attenuated dual-bay forge lights positioned directly outside Bay 0 & Bay 1 fireboxes
  const forgeLight = new THREE.PointLight(0xff7824, 11.5, 8.2, 2.0);
  forgeLight.position.set(-6.8, 1.48, -7.42);
  root.add(forgeLight);

  const forgeLightBay1 = new THREE.PointLight(0xff7320, 0, 7.5, 2.0);
  forgeLightBay1.position.set(-3.95, 1.46, -7.42);
  root.add(forgeLightBay1);

  // =========================================================================
  // BLACKSMITH WORKSTATIONS (Bay #0 active; Bay #1 unlocks in Tier 3 Iron Empire!)
  // =========================================================================
  const tier3FireMaterials: THREE.ShaderMaterial[] = [];
  const tier3SmokeSprites: SmokeSpriteRef[] = [];
  const tier3HeatMeshes: THREE.Mesh[] = [];
  const hearthGlowMeshes: THREE.Mesh[] = [];

  const blacksmithBays: [BlacksmithBayRig, BlacksmithBayRig, BlacksmithBayRig] = [
    createBlacksmithBayStation(0, mats, root, interactables, tier3FireMaterials, tier3SmokeSprites, tier3HeatMeshes, hearthGlowMeshes),
    createBlacksmithBayStation(1, mats, root, interactables, tier3FireMaterials, tier3SmokeSprites, tier3HeatMeshes, hearthGlowMeshes),
    createBlacksmithBayStation(2, mats, root, interactables, tier3FireMaterials, tier3SmokeSprites, tier3HeatMeshes, hearthGlowMeshes),
  ];

  // Decorative Stone Grindstone & Trestle near Forge Wing (Tier 2 — clear stone/wood/iron separation + AO)
  const grindGroup = new THREE.Group();
  grindGroup.position.set(-3.9, 0, -8.35);
  addContactAoBox(grindGroup, 0, 0.041, 0, 1.24, 1.02, 0, 0.6);
  // Mortised dark-wood A-frame trestle legs & lower stretchers
  [-0.3, 0.3].forEach((gx) => {
    [-0.22, 0.22].forEach((gz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), mats.darkWood);
      leg.position.set(gx, 0.34, gz);
      leg.rotation.z = gx < 0 ? -0.14 : 0.14;
      leg.rotation.x = gz < 0 ? 0.1 : -0.1;
      leg.castShadow = true;
      grindGroup.add(leg);
    });
    const bearingCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.12), mats.iron);
    bearingCap.position.set(gx * 0.85, 0.72, 0);
    grindGroup.add(bearingCap);
  });
  [-0.2, 0.2].forEach((gz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.07), mats.darkWood);
    rail.position.set(0, 0.62, gz);
    grindGroup.add(rail);
  });
  // Wooden water-cooling trough resting under the sandstone wheel
  const grindTrough = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.34), mats.wood);
  grindTrough.position.set(0, 0.42, 0);
  grindTrough.castShadow = true;
  grindGroup.add(grindTrough);
  const grindWater = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.26), mats.water);
  grindWater.position.set(0, 0.51, 0);
  grindGroup.add(grindWater);
  // Forged iron axle shaft & hand crank
  const grindAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.76, 8), mats.iron);
  grindAxle.rotation.z = Math.PI / 2;
  grindAxle.position.set(0.06, 0.72, 0);
  grindGroup.add(grindAxle);
  const grindCrankArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), mats.iron);
  grindCrankArm.position.set(0.42, 0.8, 0);
  grindGroup.add(grindCrankArm);
  const grindHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 8), mats.lightWood);
  grindHandle.rotation.z = Math.PI / 2;
  grindHandle.position.set(0.5, 0.88, 0);
  grindGroup.add(grindHandle);
  // Carved sandstone sharpening wheel + iron hub flange
  const grindWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 18), mats.carvedStone);
  grindWheel.rotation.z = Math.PI / 2;
  grindWheel.position.set(0, 0.72, 0);
  grindWheel.castShadow = true;
  grindWheel.receiveShadow = true;
  grindGroup.add(grindWheel);
  const grindHub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.17, 10), mats.iron);
  grindHub.rotation.z = Math.PI / 2;
  grindHub.position.set(0, 0.72, 0);
  grindGroup.add(grindHub);
  // Floor stabilizer timber foot blocks & subtle damp splash decal under the water trough
  [-0.33, 0.33].forEach((fx) => {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.58), mats.darkWood);
    skid.position.set(fx, 0.02, 0);
    skid.castShadow = true;
    grindGroup.add(skid);
  });
  buildWorkshopFloorDecals(grindGroup, [
    { kind: 'wood_stain', x: 0, z: 0.04, scaleX: 0.85, scaleZ: 0.68, rotY: 0.32, strength: 0.62, y: 0.042 },
  ]);
  tier2Group.add(grindGroup);

  // Central Forge Output Bench (X = 5.05, Z = -7.8) — Tier 1 Heavy Timber Bench with Legs, Corbels, Pegs & AO
  const t1ForgeOutputBenchGroup = new THREE.Group();
  root.add(t1ForgeOutputBenchGroup);
  addContactAoBox(t1ForgeOutputBenchGroup, 5.05, 0.035, -7.8, 2.16, 2.16, 0, 0.62);
  const outBenchWood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.74, 1.62), mats.woodSubfloor);
  outBenchWood.position.set(5.05, 0.37, -7.8);
  outBenchWood.castShadow = true;
  outBenchWood.receiveShadow = true;
  t1ForgeOutputBenchGroup.add(outBenchWood);

  const outBenchPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 1.68), mats.darkWood);
  outBenchPlinth.position.set(5.05, 0.05, -7.8);
  t1ForgeOutputBenchGroup.add(outBenchPlinth);

  const outBenchPegs: TimberPegSpec[] = [];
  [-0.78, 0.78].forEach((ox) => {
    [-0.78, 0.78].forEach((oz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), mats.darkWood);
      leg.position.set(5.05 + ox, 0.38, -7.8 + oz);
      leg.castShadow = true;
      t1ForgeOutputBenchGroup.add(leg);
      outBenchPegs.push(
        { x: 5.05 + ox, y: 0.68, z: -7.8 + oz + (oz > 0 ? 0.072 : -0.072), axis: 'z', radius: 0.015, length: 0.028 },
        { x: 5.05 + ox + (ox > 0 ? 0.072 : -0.072), y: 0.68, z: -7.8 + oz, axis: 'x', radius: 0.015, length: 0.028 },
      );
    });
  });

  const outBenchWoodTop = new THREE.Mesh(createBeveledBoxGeometry(1.76, 0.095, 1.76, 0.016), mats.darkWood);
  outBenchWoodTop.position.set(5.05, 0.775, -7.8);
  outBenchWoodTop.castShadow = true;
  outBenchWoodTop.receiveShadow = true;
  t1ForgeOutputBenchGroup.add(outBenchWoodTop);
  buildWoodPlankPanelsInstanced(
    t1ForgeOutputBenchGroup,
    [
      { cx: 5.05, cy: 0.4, cz: -7.8 + 0.808, rotY: 0, width: 1.5, height: 0.64, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.022, palette: WARM_WOOD_PALETTE },
      { cx: 5.05, cy: 0.4, cz: -7.8 - 0.808, rotY: Math.PI, width: 1.5, height: 0.64, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.022, palette: WARM_WOOD_PALETTE },
      { cx: 5.05 - 0.808, cy: 0.4, cz: -7.8, rotY: -Math.PI / 2, width: 1.5, height: 0.64, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.022, palette: WARM_WOOD_PALETTE },
      { cx: 5.05 + 0.808, cy: 0.4, cz: -7.8, rotY: Math.PI / 2, width: 1.5, height: 0.64, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.022, palette: WARM_WOOD_PALETTE },
      { cx: 5.05, cy: 0.822, cz: -7.8, rotX: -Math.PI / 2, width: 1.76, height: 1.76, grainAxis: 'horizontal', plankWidth: 0.24, plankThickness: 0.026, wearDarkening: 0.06, palette: DARK_TIMBER_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 1309, castShadow: true, receiveShadow: true },
  );
  buildTimberPegsInstanced(t1ForgeOutputBenchGroup, outBenchPegs, mats.woodJoineryPeg);
  buildWorkshopFloorDecals(t1ForgeOutputBenchGroup, [
    { kind: 'table_wear', x: 5.05, z: -7.8, scaleX: 1.36, scaleZ: 1.34, rotY: -0.14, strength: 0.62, y: 0.853 },
    { kind: 'drag_scratches', x: 5.05, z: -7.8, scaleX: 1.38, scaleZ: 1.38, rotY: 0.22, strength: 0.56, y: 0.854 },
  ]);

  // Tier 2 Stone Forge Output Bench (grounded with AO, 3D dressed stone masonry, marble slab & iron corner straps)
  const outBenchStoneGroup = new THREE.Group();
  outBenchStoneGroup.position.set(5.05, 0, -7.8);
  addContactAoBox(outBenchStoneGroup, 0, 0.041, 0, 2.26, 2.26, 0, 0.64);
  const outBenchStonePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.78), mats.darkStone);
  outBenchStonePlinth.position.y = 0.07;
  outBenchStonePlinth.castShadow = true;
  outBenchStonePlinth.receiveShadow = true;
  outBenchStoneGroup.add(outBenchStonePlinth);

  const outBenchStone = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.66, 1.64), mats.mortarBed);
  outBenchStone.position.y = 0.42;
  outBenchStone.castShadow = true;
  outBenchStone.receiveShadow = true;
  outBenchStoneGroup.add(outBenchStone);

  buildStoneMasonryInstanced(
    outBenchStoneGroup,
    [
      { cx: 0, cy: 0.14, cz: 0, rotY: 0, length: 1.62, height: 0.56, depthOffset: 0.805 },
      { cx: 0, cy: 0.14, cz: 0, rotY: Math.PI, length: 1.62, height: 0.56, depthOffset: 0.805 },
      { cx: 0, cy: 0.14, cz: 0, rotY: -Math.PI / 2, length: 1.62, height: 0.56, depthOffset: 0.805 },
      { cx: 0, cy: 0.14, cz: 0, rotY: Math.PI / 2, length: 1.62, height: 0.56, depthOffset: 0.805 },
    ],
    warmStoneBlockMat,
    {
      seed: 2309,
      palette: [0xf4eee3, 0xe4ddd0, 0xd8d2c6, 0xeee4d2],
      courseScale: 0.68,
      minProtrusion: 0.022,
      maxProtrusion: 0.036,
      mortarGap: 0.012,
      cornerDarkening: 0.22,
      castShadow: true,
      receiveShadow: true,
    },
  );
  // Corner stone pilasters + forged iron corner brackets
  [-0.78, 0.78].forEach((ox) => {
    [-0.78, 0.78].forEach((oz) => {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.62, 0.17), mats.carvedStone);
      pilaster.position.set(ox, 0.44, oz);
      pilaster.castShadow = true;
      outBenchStoneGroup.add(pilaster);
      const ironBracket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), mats.iron);
      ironBracket.position.set(ox, 0.73, oz);
      outBenchStoneGroup.add(ironBracket);
    });
  });

  const outBenchStoneCove = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 1.74), mats.darkStone);
  outBenchStoneCove.position.y = 0.725;
  outBenchStoneGroup.add(outBenchStoneCove);
  const outBenchStoneTop = new THREE.Mesh(createBeveledBoxGeometry(1.84, 0.11, 1.84, 0.018), mats.whiteMarble);
  outBenchStoneTop.position.y = 0.795;
  outBenchStoneTop.castShadow = true;
  outBenchStoneTop.receiveShadow = true;
  outBenchStoneGroup.add(outBenchStoneTop);
  buildWorkshopFloorDecals(outBenchStoneGroup, [
    { kind: 'table_wear', x: 0, z: 0, scaleX: 1.38, scaleZ: 1.36, rotY: -0.18, strength: 0.54, y: 0.853 },
    { kind: 'drag_scratches', x: 0, z: 0, scaleX: 1.44, scaleZ: 1.44, rotY: 0.16, strength: 0.44, y: 0.854 },
  ]);
  tier2Group.add(outBenchStoneGroup);

  const forgeOutputSlots = {} as Record<WeaponId, THREE.Group[]>;
  WEAPON_ORDER.forEach((wId, wIdx) => {
    forgeOutputSlots[wId] = [];
    const col = wIdx % 4;
    const row = Math.floor(wIdx / 4);
    for (let s = 0; s < 2; s++) {
      const anchor = new THREE.Group();
      anchor.position.set(4.46 + col * 0.37 + s * 0.05, 0.88 + s * 0.14, -8.25 + row * 0.44);
      anchor.rotation.y = 0.35;
      anchor.scale.setScalar(0.58);
      anchor.visible = false;
      anchor.add(createWeaponMeshById(wId, mats, 1));
      root.add(anchor);
      forgeOutputSlots[wId].push(anchor);
    }
  });

  // Back-Right Storage Crates & Barrels built from individual 3D beveled planks & staves
  const cratePanels: WoodPlankPanelSpec[] = [];
  const addCrate = (x: number, y: number, z: number, sz: number, isDark = false) => {
    const coreSz = sz - 0.04;
    const c = new THREE.Mesh(new THREE.BoxGeometry(coreSz, coreSz, coreSz), mats.woodSubfloor);
    c.position.set(x, y + sz / 2, z);
    c.castShadow = true;
    c.receiveShadow = true;
    root.add(c);

    // Corner frame battens for authentic timber crate silhouette
    const trim = new THREE.Mesh(new THREE.BoxGeometry(sz + 0.015, 0.075, sz + 0.015), mats.darkWood);
    trim.position.set(x, y + sz - 0.04, z);
    root.add(trim);

    const pal = isDark ? DARK_TIMBER_PALETTE : WARM_WOOD_PALETTE;
    const cy = y + sz / 2;
    const half = coreSz / 2;
    const pw = Math.max(0.14, sz / 4);
    cratePanels.push(
      { cx: x, cy, cz: z + half, rotY: 0, width: sz, height: sz - 0.06, grainAxis: 'vertical', plankWidth: pw, plankThickness: 0.02, gap: 0.01, palette: pal },
      { cx: x, cy, cz: z - half, rotY: Math.PI, width: sz, height: sz - 0.06, grainAxis: 'vertical', plankWidth: pw, plankThickness: 0.02, gap: 0.01, palette: pal },
      { cx: x - half, cy, cz: z, rotY: -Math.PI / 2, width: sz, height: sz - 0.06, grainAxis: 'vertical', plankWidth: pw, plankThickness: 0.02, gap: 0.01, palette: pal },
      { cx: x + half, cy, cz: z, rotY: Math.PI / 2, width: sz, height: sz - 0.06, grainAxis: 'vertical', plankWidth: pw, plankThickness: 0.02, gap: 0.01, palette: pal },
      { cx: x, cy: y + sz - 0.016, cz: z, rotX: -Math.PI / 2, width: sz - 0.02, height: sz - 0.02, grainAxis: 'horizontal', plankWidth: pw, plankThickness: 0.018, gap: 0.01, palette: pal },
    );
  };
  addCrate(12.1, 0, -14.25, 0.88, false);
  addCrate(11.25, 0, -14.35, 0.76, false);
  addCrate(12.05, 0.88, -14.2, 0.62, true);
  // Soft floor contact shadows grounding the back-right storage crates across all tiers
  addContactAoBox(root, 12.1, 0.041, -14.25, 1.12, 1.12, 0, 0.58);
  addContactAoBox(root, 11.25, 0.041, -14.35, 0.98, 0.98, 0, 0.56);
  buildWoodPlankPanelsInstanced(root, cratePanels, mats.realWoodPlank, {
    seed: 1348,
    castShadow: true,
    receiveShadow: true,
  });

  const storageBarrelStaves: WoodPlankPanelSpec[] = [];
  for (let i = 0; i < 3; i++) {
    const bx = 12.12 - (i % 2) * 0.74;
    const bz = -12.65 - Math.floor(i / 2) * 0.68;
    addContactAoBox(root, bx, 0.041, bz, 0.78, 0.78, 0, 0.56);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.82, 12), mats.woodSubfloor);
    barrel.position.set(bx, 0.41, bz);
    barrel.castShadow = true;
    root.add(barrel);
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2;
      storageBarrelStaves.push({
        cx: bx + Math.sin(ang) * 0.285,
        cy: 0.41,
        cz: bz + Math.cos(ang) * 0.285,
        rotY: ang,
        width: 0.175,
        height: 0.8,
        grainAxis: 'vertical',
        plankWidth: 0.17,
        plankThickness: 0.018,
        gap: 0.008,
        palette: WARM_WOOD_PALETTE,
      });
    }
    [0.18, 0.64].forEach((hy) => {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.328, 0.318, 0.045, 14), mats.iron);
      hoop.position.set(bx, hy, bz);
      root.add(hoop);
    });
  }
  buildWoodPlankPanelsInstanced(root, storageBarrelStaves, mats.realWoodPlank, {
    seed: 1353,
    castShadow: true,
    receiveShadow: true,
  });

  // Tier 2 Stone blocks & decorative vase in storage corner
  const stoneBlock1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.46, 0.58), mats.carvedStone);
  stoneBlock1.position.set(11.25, 0.98, -14.35);
  tier2Group.add(stoneBlock1);
  const storageBookshelf = createBookshelfWithProps(mats, 1.45);
  storageBookshelf.position.set(11.75, 0, -15.05);
  tier2Group.add(storageBookshelf);

  // =========================================================================
  // MEDIEVAL SPECIAL ORDERS BOARD (-1.8, 0, -8.95) & ORDER COLLECTION ZONE (1.85, 0, -8.45)
  // =========================================================================
  const orderBoardGroup = new THREE.Group();
  orderBoardGroup.position.set(-1.8, 0, -8.95);
  root.add(orderBoardGroup);

  [-0.64, 0.64].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.05, 0.14), mats.darkWood);
    post.position.set(px, 1.025, 0);
    post.castShadow = true;
    orderBoardGroup.add(post);
  });
  const boardBacking = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.06, 0.09), mats.woodSubfloor);
  boardBacking.position.set(0, 1.38, 0.015);
  boardBacking.castShadow = true;
  orderBoardGroup.add(boardBacking);
  buildWoodPlankPanelsInstanced(
    orderBoardGroup,
    [
      { cx: 0, cy: 1.38, cz: 0.058, rotY: 0, width: 1.24, height: 1.06, grainAxis: 'vertical', plankWidth: 0.2, plankThickness: 0.018, gap: 0.01, palette: WARM_WOOD_PALETTE },
      { cx: 0, cy: 1.38, cz: -0.028, rotY: Math.PI, width: 1.24, height: 1.06, grainAxis: 'vertical', plankWidth: 0.2, plankThickness: 0.018, gap: 0.01, palette: WARM_WOOD_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 1380, castShadow: true, receiveShadow: true },
  );
  const boardFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, 0.34), mats.darkWood);
  boardFrameTop.position.set(0, 2.04, 0.04);
  boardFrameTop.castShadow = true;
  orderBoardGroup.add(boardFrameTop);
  const boardRoof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 0.48), mats.roofTerracotta);
  boardRoof.position.set(0, 2.15, 0.08);
  boardRoof.rotation.x = 0.2;
  orderBoardGroup.add(boardRoof);
  const boardCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.brass);
  boardCrest.position.set(0, 2.26, 0.12);
  orderBoardGroup.add(boardCrest);

  // Three pinned parchment notices with crimson wax seals
  [-0.36, 0, 0.36].forEach((nx, idx) => {
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.022), mats.plaster);
    paper.position.set(nx, idx === 1 ? 1.48 : 1.34, 0.1);
    paper.rotation.z = idx === 0 ? 0.06 : idx === 2 ? -0.05 : 0.01;
    orderBoardGroup.add(paper);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 8), mats.crimson);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(nx, idx === 1 ? 1.62 : 1.48, 0.118);
    orderBoardGroup.add(seal);
  });

  const orderBoardHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.2, 0.9),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  orderBoardHitbox.position.set(-1.8, 1.1, -8.95);
  orderBoardHitbox.userData = { interactType: 'order_board' };
  root.add(orderBoardHitbox);
  interactables.push(orderBoardHitbox);

  // Order Collection Zone at (1.85, 0, -8.45)
  const orderCollectionGroup = new THREE.Group();
  orderCollectionGroup.position.set(1.85, 0, -8.45);
  root.add(orderCollectionGroup);

  const collPlatform = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.2, 1.3), mats.hearthStone);
  collPlatform.position.y = 0.1;
  collPlatform.castShadow = true;
  collPlatform.receiveShadow = true;
  orderCollectionGroup.add(collPlatform);

  const collTrim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.06, 1.38), mats.brass);
  collTrim.position.y = 0.21;
  orderCollectionGroup.add(collTrim);

  const collTable = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 0.92), mats.woodSubfloor);
  collTable.position.set(0, 0.52, -0.04);
  collTable.castShadow = true;
  collTable.receiveShadow = true;
  orderCollectionGroup.add(collTable);

  const collTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.075, 1.06), mats.darkWood);
  collTop.position.set(0, 0.822, -0.04);
  collTop.castShadow = true;
  orderCollectionGroup.add(collTop);

  buildWoodPlankPanelsInstanced(
    orderCollectionGroup,
    [
      { cx: 0, cy: 0.52, cz: 0.418, rotY: 0, width: 1.38, height: 0.54, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.02, palette: DARK_TIMBER_PALETTE },
      { cx: 0, cy: 0.52, cz: -0.498, rotY: Math.PI, width: 1.38, height: 0.54, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.02, palette: DARK_TIMBER_PALETTE },
      { cx: -0.688, cy: 0.52, cz: -0.04, rotY: -Math.PI / 2, width: 0.92, height: 0.54, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.02, palette: DARK_TIMBER_PALETTE },
      { cx: 0.688, cy: 0.52, cz: -0.04, rotY: Math.PI / 2, width: 0.92, height: 0.54, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.02, palette: DARK_TIMBER_PALETTE },
      { cx: 0, cy: 0.858, cz: -0.04, rotX: -Math.PI / 2, width: 1.5, height: 1.06, grainAxis: 'horizontal', plankWidth: 0.21, plankThickness: 0.02, palette: WARM_WOOD_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 1438, castShadow: true, receiveShadow: true },
  );

  // Heraldic banner post beside Order Collection table
  const collPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.85, 8), mats.darkWood);
  collPost.position.set(-0.72, 0.92, -0.46);
  orderCollectionGroup.add(collPost);
  const collPennant = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.04), mats.cobalt);
  collPennant.position.set(-0.46, 1.66, -0.46);
  orderCollectionGroup.add(collPennant);
  const collPennantTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), mats.brass);
  collPennantTrim.position.set(-0.46, 1.66, -0.46);
  orderCollectionGroup.add(collPennantTrim);

  const orderCollectionSlots: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const slot = new THREE.Group();
    slot.position.set(-0.48 + col * 0.32, 0.92, -0.26 + row * 0.42);
    slot.rotation.y = 0.32;
    slot.scale.setScalar(0.58);
    slot.visible = false;
    orderCollectionGroup.add(slot);
    orderCollectionSlots.push(slot);
  }

  const orderCollectionHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 1.85, 1.45),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  orderCollectionHitbox.position.set(1.85, 0.9, -8.45);
  orderCollectionHitbox.userData = { interactType: 'order_collection' };
  root.add(orderCollectionHitbox);
  interactables.push(orderCollectionHitbox);

  // =========================================================================
  // WEAPON DISPLAY RACKS FOR TIER 1 (WOODEN) AND TIER 2 (ORNATE STONE)
  // =========================================================================
  const createEmptySlotMap = () => {
    const map = {} as Record<WeaponId, THREE.Group[]>;
    for (const wId of WEAPON_ORDER) map[wId] = [];
    return map;
  };
  const createEmptyPedMap = () => {
    const map = {} as Record<WeaponId, THREE.Mesh[]>;
    for (const wId of WEAPON_ORDER) map[wId] = [];
    return map;
  };

  const ironWorkshop = createTier3IronWorkshop(mats, isSoftwareGl);
  ironWorkshop.tier3Group.visible = false;
  root.add(ironWorkshop.tier3Group);
  doorLeftPivot.add(ironWorkshop.doorLeftIron);
  doorRightPivot.add(ironWorkshop.doorRightIron);
  tier3FireMaterials.push(...ironWorkshop.fireShaderMaterials);
  tier3SmokeSprites.push(...ironWorkshop.smokeSprites);
  tier3HeatMeshes.push(...ironWorkshop.heatShimmerMeshes);
  interactables.push(...ironWorkshop.interactables);

  const rackSlotsByTier = {
    1: createEmptySlotMap(),
    2: createEmptySlotMap(),
    3: ironWorkshop.rackSlots3,
  };
  const rackPedestalsByTier = {
    1: createEmptyPedMap(),
    2: createEmptyPedMap(),
    3: ironWorkshop.rackPedestals3,
  };

  // --- Tier 1 Wooden Racks (Old rustic wood, slightly cracked/tilted boards) ---
  const buildWoodenDisplayRack = (
    category: RackCategoryId,
    cx: number,
    cz: number,
    rotY: number,
    items: WeaponId[],
    parentGroup: THREE.Group = root,
    slotTierKey: 1 | 2 = 1,
    minTier = 1,
    width = 2.65,
  ) => {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(cx, 0, cz);
    rackGroup.rotation.y = rotY;
    parentGroup.add(rackGroup);

    // Floor contact AO shadow beneath the medieval armory display stand
    addContactAoBox(rackGroup, 0, 0.035, 0, width + 0.46, 1.84, 0, 0.62);

    // 1. Sturdy Stepped Cream-Stone, Forged-Steel & Bronze Plinth Base (Phase 3 Part 8)
    const baseFoot = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.12, 0.08, 1.46),
      mats.carvedStone,
    );
    baseFoot.position.y = 0.04;
    baseFoot.castShadow = true;
    baseFoot.receiveShadow = true;
    rackGroup.add(baseFoot);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.02, 0.22, 1.36),
      mats.whiteMarble,
    );
    base.position.y = 0.18;
    base.castShadow = true;
    base.receiveShadow = true;
    rackGroup.add(base);

    // Warm oak top deck trim + polished bronze front bumper rail + live capacity state indicator strip
    const lowerOakDeck = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.08, 0.03, 1.28),
      mats.darkWood,
    );
    lowerOakDeck.position.set(0, 0.285, 0);
    lowerOakDeck.receiveShadow = true;
    rackGroup.add(lowerOakDeck);

    const frontBrassRail = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.06, 0.06, 0.065),
      mats.brass,
    );
    frontBrassRail.position.set(0, 0.275, 0.68);
    rackGroup.add(frontBrassRail);

    const rackStateStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.42, 0.055, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x334155,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );
    rackStateStrip.position.set(0, 0.15, 0.695);
    rackGroup.add(rackStateStrip);
    rackGroup.userData.statusStrip = rackStateStrip;

    // Crimson guild-velvet runner on lower presentation deck
    const lowerVelvetRunner = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.26, 0.024, 0.52),
      mats.crimson,
    );
    lowerVelvetRunner.position.set(0, 0.3, 0.31);
    lowerVelvetRunner.receiveShadow = true;
    rackGroup.add(lowerVelvetRunner);

    // Base corner bronze & iron brackets
    [-width / 2 + 0.06, width / 2 - 0.06].forEach((bx) => {
      [-0.63, 0.63].forEach((bz) => {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.13), mats.brass);
        corner.position.set(bx, 0.15, bz);
        corner.castShadow = true;
        rackGroup.add(corner);
      });
    });

    // 2. Stepped Upper Presentation Gallery Shelf (Cream Stone Riser + Warm Oak & Velvet Deck)
    const upperRiser = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.16, 0.34, 0.58),
      mats.carvedStone,
    );
    upperRiser.position.set(0, 0.46, -0.22);
    upperRiser.castShadow = true;
    upperRiser.receiveShadow = true;
    rackGroup.add(upperRiser);

    const shelfCore = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.08, 0.075, 0.64),
      mats.darkWood,
    );
    shelfCore.position.set(0, 0.64, -0.21);
    shelfCore.castShadow = true;
    shelfCore.receiveShadow = true;
    rackGroup.add(shelfCore);

    const upperVelvetRunner = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.28, 0.022, 0.48),
      mats.crimson,
    );
    upperVelvetRunner.position.set(0, 0.682, -0.2);
    upperVelvetRunner.receiveShadow = true;
    rackGroup.add(upperVelvetRunner);

    const shelfFrontLip = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.06, 0.055, 0.055),
      mats.brass,
    );
    shelfFrontLip.position.set(0, 0.66, 0.115);
    shelfFrontLip.castShadow = true;
    rackGroup.add(shelfFrontLip);

    // Sculpted side A-frame stanchions with warm oak & bronze capitals
    [-width / 2 + 0.11, width / 2 - 0.11].forEach((px, pIdx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.56, 0.22), mats.darkWood);
      post.position.set(px, 0.81, -0.52);
      post.castShadow = true;
      post.receiveShadow = true;
      rackGroup.add(post);

      const sideCheek = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.18), mats.brass);
      sideCheek.position.set(px, 0.68, -0.12);
      sideCheek.rotation.x = -0.62;
      sideCheek.castShadow = true;
      rackGroup.add(sideCheek);

      const postCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.28), mats.brass);
      postCap.position.set(px, 1.61, -0.52);
      rackGroup.add(postCap);

      const sideSign = pIdx === 0 ? -1 : 1;
      const flankBoss = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10),
        mats.brass,
      );
      flankBoss.rotation.z = Math.PI / 2;
      flankBoss.position.set(px + sideSign * 0.095, 1.05, -0.52);
      rackGroup.add(flankBoss);
    });

    // 3. Royal Navy & Gold Armory Backboard & Overhead Crest Canopy
    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.24, 1.24, 0.08),
      mats.darkWood,
    );
    backBoard.position.set(0, 0.88, -0.55);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    rackGroup.add(backBoard);

    const backNavyTapestry = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.42, 1.0, 0.03),
      royalNavyMat,
    );
    backNavyTapestry.position.set(0, 0.94, -0.505);
    rackGroup.add(backNavyTapestry);

    const backCrimsonInset = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.56, 0.88, 0.035),
      mats.crimson,
    );
    backCrimsonInset.position.set(0, 0.94, -0.5);
    rackGroup.add(backCrimsonInset);

    const headerBeam = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, 0.15, 0.24),
      mats.whiteMarble,
    );
    headerBeam.position.set(0, 1.5, -0.51);
    headerBeam.castShadow = true;
    rackGroup.add(headerBeam);

    const headerCap = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.18, 0.065, 0.32),
      mats.brass,
    );
    headerCap.position.set(0, 1.6, -0.5);
    rackGroup.add(headerCap);

    // Center Overhead Armory Crest Plaque
    const crestPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.24, 0.08),
      mats.brass,
    );
    crestPlaque.position.set(0, 1.56, -0.39);
    rackGroup.add(crestPlaque);

    const crestInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.18, 0.09),
      royalNavyMat,
    );
    crestInner.position.set(0, 1.56, -0.385);
    rackGroup.add(crestInner);

    // 4. Dedicated Physical Weapon Slots (6 wide, evenly spaced slots with Hilt Cradle + Upper Blade Fork)
    const singleWeaponSpread = items.length === 1;
    const colSpacing = items.length > 1 ? 0.78 : 0.82;
    const startX = -((items.length - 1) * colSpacing) / 2;

    items.forEach((wId, itemIdx) => {
      const ix = startX + itemIdx * colSpacing;
      for (let s = 0; s < 6; s++) {
        // Slots 0, 1, 2 fill the front lower deck from left to right; Slots 3, 4, 5 fill the elevated rear gallery from left to right
        const tierRow = singleWeaponSpread ? Math.floor(s / 3) : s % 2;
        const colInTier = singleWeaponSpread ? s % 3 : Math.floor(s / 2);
        const lateralStep = singleWeaponSpread ? 0.68 : 0.24;
        const px = ix + (colInTier - 1) * lateralStep;
        const py = tierRow === 0 ? 0.32 : 0.7;
        const pz = tierRow === 0 ? 0.34 : -0.18;

        // Physical Slot Cradle Mesh (`ped` — toggled by `ped.visible = unlocked && i < maxSlots`)
        const ped = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.045, 0.26),
          mats.darkWood,
        );
        ped.position.set(px, py, pz);
        ped.castShadow = true;
        ped.receiveShadow = true;

        // Brass Hilt Cup Rim on top of the slot cradle
        const hiltCup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.1, 0.04, 10),
          mats.brass,
        );
        hiltCup.position.set(0, 0.032, 0.02);
        ped.add(hiltCup);

        // Angled Back Support Stand + Upper Blade Rest Yoke behind each sword slot
        const supportPost = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.46, 0.045),
          mats.iron,
        );
        supportPost.position.set(0, 0.22, -0.075);
        supportPost.rotation.x = -0.18;
        ped.add(supportPost);

        const bladeFork = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, 0.038, 0.075),
          mats.brass,
        );
        bladeFork.position.set(0, 0.43, -0.1);
        ped.add(bladeFork);

        rackGroup.add(ped);
        rackPedestalsByTier[slotTierKey][wId].push(ped);

        // Dedicated Weapon Anchor resting directly inside the Hilt Cup & leaning against the Upper Blade Fork
        const slotAnchor = new THREE.Group();
        slotAnchor.position.set(px, py + 0.052, pz + 0.02);
        // Slight backward presentation tilt (-0.18 rad) so handle, crossguard, and full blade are 100% visible without clipping
        slotAnchor.rotation.set(-0.18, 0, 0);
        slotAnchor.scale.setScalar(1.18);
        slotAnchor.userData.baseScale = 1.18;
        slotAnchor.userData.baseY = py + 0.052;
        slotAnchor.visible = false;
        slotAnchor.add(createWeaponMeshById(wId, mats, 1));
        rackGroup.add(slotAnchor);
        rackSlotsByTier[slotTierKey][wId].push(slotAnchor);
      }
    });

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, 1.75, 1.65),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.position.set(0, 0.88, 0);
    hitbox.userData = {
      interactType: 'rack',
      rackType: 'wood',
      category,
      weaponId: items[0],
      minTier,
    };
    rackGroup.add(hitbox);
    interactables.push(hitbox);
    return rackGroup;
  };

  const t1SwordRackGroup = buildWoodenDisplayRack('swords', -8.6, 2.7, Math.PI / 2, ['woodenSword']);
  const t1DaggerRackGroup = buildWoodenDisplayRack('daggers', -8.6, -1.7, Math.PI / 2, ['woodenDagger']);

  // --- Tier 2 Larger Ornate Stone Display Racks (3D Coursed Stone Base, Stepped Non-Clipping Shelf & White Reliefs!) ---
  const buildStoneDisplayRack = (
    category: RackCategoryId,
    cx: number,
    cz: number,
    rotY: number,
    items: WeaponId[],
  ) => {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(cx, 0, cz);
    rackGroup.rotation.y = rotY;
    tier2Group.add(rackGroup);

    const width = 3.05;
    // Soft floor contact AO anchoring the heavy stone display rack onto the flagstones
    addContactAoBox(rackGroup, 0, 0.036, 0, width + 0.48, 2.06, 0, 0.64);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.11, 1.66), mats.darkStone);
    plinth.position.y = 0.055;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    rackGroup.add(plinth);

    const base = new THREE.Mesh(new THREE.BoxGeometry(width - 0.04, 0.25, 1.52), mats.mortarBed);
    base.position.y = 0.22;
    base.castShadow = true;
    base.receiveShadow = true;
    rackGroup.add(base);

    const baseTrim = new THREE.Mesh(createBeveledBoxGeometry(width + 0.1, 0.075, 1.64, 0.015), mats.whiteMarble);
    baseTrim.position.y = 0.35;
    baseTrim.castShadow = true;
    baseTrim.receiveShadow = true;
    rackGroup.add(baseTrim);

    // Stepped upper shelf positioned cleanly BEHIND lower pedestals (pz = 0.22..0.44) so stone weapons never clip!
    const shelfMid = new THREE.Mesh(createBeveledBoxGeometry(width - 0.26, 0.12, 0.64, 0.015), mats.darkStone);
    shelfMid.position.set(0, 0.68, -0.24);
    shelfMid.castShadow = true;
    shelfMid.receiveShadow = true;
    rackGroup.add(shelfMid);

    const shelfMidLip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.22, 0.05, 0.09), mats.whiteMarble);
    shelfMidLip.position.set(0, 0.72, 0.09);
    rackGroup.add(shelfMidLip);

    // Carved stone corbel brackets supporting the stepped upper shelf + forged iron weapon rest bar
    [-0.95, 0, 0.95].forEach((bx) => {
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.42), mats.carvedStone);
      corbel.position.set(bx, 0.51, -0.32);
      corbel.castShadow = true;
      rackGroup.add(corbel);
    });
    const restRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, width - 0.42, 8), mats.iron);
    restRail.rotation.z = Math.PI / 2;
    restRail.position.set(0, 1.38, -0.52);
    rackGroup.add(restRail);

    // 3D beveled stone masonry cladding on base front/back & pier front/back faces
    const rackStoneSegs: MasonryWallSegment[] = [
      { cx: 0, cy: 0.1, cz: 0, rotY: 0, length: width - 0.06, height: 0.23, depthOffset: 0.748 },
      { cx: 0, cy: 0.1, cz: 0, rotY: Math.PI, length: width - 0.06, height: 0.23, depthOffset: 0.748 },
      { cx: -width / 2 + 0.14, cy: 0.38, cz: -0.08, rotY: 0, length: 0.26, height: 1.36, depthOffset: 0.678 },
      { cx: width / 2 - 0.14, cy: 0.38, cz: -0.08, rotY: 0, length: 0.26, height: 1.36, depthOffset: 0.678 },
      { cx: -width / 2 + 0.14, cy: 0.38, cz: -0.08, rotY: Math.PI, length: 0.26, height: 1.36, depthOffset: 0.678 },
      { cx: width / 2 - 0.14, cy: 0.38, cz: -0.08, rotY: Math.PI, length: 0.26, height: 1.36, depthOffset: 0.678 },
    ];
    buildStoneMasonryInstanced(rackGroup, rackStoneSegs, warmStoneBlockMat, {
      seed: 2611 + Math.round(Math.abs(cx * 17 + cz * 31)),
      palette: [0xf4eee3, 0xe4ddd0, 0xd8d2c6, 0xeee4d2],
      courseScale: 0.62,
      minProtrusion: 0.018,
      maxProtrusion: 0.032,
      mortarGap: 0.011,
      cornerDarkening: 0.18,
      castShadow: true,
      receiveShadow: true,
    });

    // Side Stone Piers featuring White Ornamental Relief Plaques on the OUTER Sides!
    [-width / 2 + 0.14, width / 2 - 0.14].forEach((px, sideIdx) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.76, 1.38), mats.hearthStone);
      pier.position.set(px, 0.88, -0.08);
      pier.castShadow = true;
      pier.receiveShadow = true;
      rackGroup.add(pier);

      const capCove = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.05, 1.42), mats.darkStone);
      capCove.position.set(px, 1.74, -0.08);
      rackGroup.add(capCove);

      const cap = new THREE.Mesh(createBeveledBoxGeometry(0.34, 0.12, 1.48, 0.016), mats.whiteMarble);
      cap.position.set(px, 1.81, -0.08);
      cap.castShadow = true;
      rackGroup.add(cap);

      // White ornamental relief panel mounted visibly on outer flank of rack
      const sideSign = sideIdx === 0 ? -1 : 1;
      const trimPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.38), mats.stoneRackTrim);
      trimPlane.position.set(px + sideSign * 0.136, 0.92, -0.08);
      trimPlane.rotation.y = sideSign * (Math.PI / 2);
      rackGroup.add(trimPlane);
    });

    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(width - 0.44, 1.52, 0.14), mats.darkStone);
    backBoard.position.set(0, 0.96, -0.62);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    rackGroup.add(backBoard);
    const backInset = new THREE.Mesh(new THREE.BoxGeometry(width - 0.72, 1.18, 0.04), mats.hearthStone);
    backInset.position.set(0, 1.02, -0.54);
    rackGroup.add(backInset);

    const topCorniceCove = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.06, 0.24), mats.darkStone);
    topCorniceCove.position.set(0, 1.72, -0.6);
    rackGroup.add(topCorniceCove);
    const topCornice = new THREE.Mesh(createBeveledBoxGeometry(width + 0.16, 0.18, 0.34, 0.018), mats.whiteMarble);
    topCornice.position.set(0, 1.83, -0.6);
    topCornice.castShadow = true;
    rackGroup.add(topCornice);

    const crestColor =
      category === 'swords' ? mats.crimson : category === 'daggers' ? mats.cobalt : mats.brass;
    const headerFrame = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, 0.26, 0.18), mats.darkStone);
    headerFrame.position.set(0, 1.98, -0.61);
    rackGroup.add(headerFrame);
    const headerPlaque = new THREE.Mesh(new THREE.BoxGeometry(width * 0.6, 0.2, 0.2), crestColor);
    headerPlaque.position.set(0, 1.98, -0.59);
    rackGroup.add(headerPlaque);
    [-width * 0.27, width * 0.27].forEach((bx) => {
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), mats.brass);
      stud.position.set(bx, 1.98, -0.48);
      rackGroup.add(stud);
    });

    // Subtle stone usage scuffs & weapon-rest wear on lower & upper display ledges
    buildWorkshopFloorDecals(rackGroup, [
      { kind: 'table_wear', x: 0, z: 0.35, scaleX: width - 0.7, scaleZ: 0.42, rotY: -0.05, strength: 0.48, y: 0.39 },
      { kind: 'drag_scratches', x: 0, z: 0.35, scaleX: width - 0.65, scaleZ: 0.45, rotY: 0.08, strength: 0.34, y: 0.391 },
      { kind: 'table_wear', x: 0, z: -0.24, scaleX: width - 0.76, scaleZ: 0.4, rotY: 0.06, strength: 0.46, y: 0.743 },
      { kind: 'drag_scratches', x: 0, z: -0.24, scaleX: width - 0.72, scaleZ: 0.42, rotY: -0.1, strength: 0.32, y: 0.744 },
    ]);

    const colSpacing = 1.15;
    const startX = -((items.length - 1) * colSpacing) / 2;

    items.forEach((wId, itemIdx) => {
      const ix = startX + itemIdx * colSpacing;
      for (let s = 0; s < 6; s++) {
        const tierRow = s % 2;
        const depthOffset = Math.floor(s / 2);
        const px = ix + (depthOffset - 1) * 0.26;
        const py = tierRow === 0 ? 0.41 : 0.77;
        const pz = tierRow === 0 ? 0.46 - depthOffset * 0.11 : -0.16 - depthOffset * 0.1;

        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 10), mats.whiteMarble);
        ped.position.set(px, py, pz);
        rackGroup.add(ped);
        rackPedestalsByTier[2][wId].push(ped);

        const slotAnchor = new THREE.Group();
        slotAnchor.position.set(px, py + 0.03, pz);
        slotAnchor.rotation.x = 0.22;
        slotAnchor.scale.setScalar(wId === 'stoneAxe' || wId === 'stoneWarhammer' ? 1.16 : 1.38);
        slotAnchor.visible = false;
        slotAnchor.add(createWeaponMeshById(wId, mats, 1));
        rackGroup.add(slotAnchor);
        rackSlotsByTier[2][wId].push(slotAnchor);
      }
    });

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, 1.95, 1.75),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.position.set(0, 0.96, 0);
    hitbox.userData = { interactType: 'rack', rackType: 'stone', category, weaponId: items[0], minTier: 2 };
    rackGroup.add(hitbox);
    interactables.push(hitbox);
  };

  // Stone Racks strictly hold ONLY Stone Weapons (2 heavy stone weapon types centered inside rack)
  buildStoneDisplayRack('swords', -7.35, 2.7, Math.PI / 2, ['stoneSword']);
  buildStoneDisplayRack('daggers', -7.35, -1.7, Math.PI / 2, ['stoneDagger']);
  buildStoneDisplayRack('heavy', -1.0, -1.6, 0, ['stoneAxe', 'stoneWarhammer']);

  // Separate Wooden Clearance Rack in Tier 2 (visible only while leftover wooden stock remains)
  const tier2WoodClearanceRack = new THREE.Group();
  tier2WoodClearanceRack.visible = false;
  tier2Group.add(tier2WoodClearanceRack);
  buildWoodenDisplayRack(
    'swords',
    -7.55,
    5.6,
    Math.PI / 2,
    ['woodenSword', 'woodenDagger'],
    tier2WoodClearanceRack,
    2,
    2,
    1.55,
  );

  // =========================================================================
  // GROUND INTERACTION RING, PLAYER & STAFF CHARACTERS
  // =========================================================================
  const interactionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.74, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    }),
  );
  interactionRing.rotation.x = -Math.PI / 2;
  interactionRing.position.set(0, 0.044, 0);
  interactionRing.renderOrder = 4;
  interactionRing.visible = false;
  root.add(interactionRing);

  const playerRig = createPlayerCharacter(mats);
  playerRig.group.position.set(-0.5, 0, 3.0);
  root.add(playerRig.group);

  const cashierRig = createStaffCharacter('cashier', mats);
  cashierRig.group.position.set(6.25, 0, 3.85);
  cashierRig.group.rotation.y = -Math.PI / 2;
  cashierRig.group.visible = false;
  root.add(cashierRig.group);

  const producerRig = createStaffCharacter('producer', mats);
  producerRig.group.position.set(3.8, 0, -5.8);
  producerRig.group.visible = false;
  root.add(producerRig.group);

  const stockerRig = createStaffCharacter('stocker', mats);
  stockerRig.group.position.set(3.2, 0, -4.8);
  stockerRig.group.visible = false;
  root.add(stockerRig.group);

  const employee4Rig = createStaffCharacter('producer', mats);
  employee4Rig.group.position.set(-1.6, 0, -4.2);
  employee4Rig.group.visible = false;
  root.add(employee4Rig.group);

  const cashier2Rig = createStaffCharacter('cashier', mats);
  cashier2Rig.group.position.set(-14.1, 0, 4.95);
  cashier2Rig.group.rotation.y = -Math.PI / 2;
  cashier2Rig.group.visible = false;
  root.add(cashier2Rig.group);

  const employee5Rig = createStaffCharacter('stocker', mats);
  employee5Rig.group.position.set(0.6, 0, -4.2);
  employee5Rig.group.visible = false;
  root.add(employee5Rig.group);

  const treasurerRig = createStaffCharacter('treasurer', mats);
  treasurerRig.group.position.set(6.85, 0, -1.65);
  treasurerRig.group.visible = false;
  root.add(treasurerRig.group);

  const armyCashierRig = createStaffCharacter('armyCashier', mats);
  armyCashierRig.group.position.set(-33.35, 0, -3.0);
  armyCashierRig.group.rotation.y = -Math.PI / 2;
  armyCashierRig.group.visible = false;
  root.add(armyCashierRig.group);

  return {
    root,
    tier1Group,
    tier2Group,
    tier3Group: ironWorkshop.tier3Group,
    doorLeftPivot,
    doorRightPivot,
    doorLeftWood,
    doorRightWood,
    doorLeftStone,
    doorRightStone,
    doorLeftIron: ironWorkshop.doorLeftIron,
    doorRightIron: ironWorkshop.doorRightIron,
    forgeLight,
    forgeLightBay1,
    hearthGlowMeshes,
    torchLights,
    torchFlames,
    tier3FireMaterials,
    tier3SmokeSprites,
    tier3HeatMeshes,
    blacksmithBays,
    forgeOutputSlots,
    orderCollectionSlots,
    rackSlotsByTier,
    rackPedestalsByTier,
    tier2WoodClearanceRack,
    tier3ClearanceRack: ironWorkshop.tier3ClearanceRack,
    t1Counter,
    t1SwordRackGroup,
    t1DaggerRackGroup,
    t1ForgeOutputBenchGroup,
    orderBoardGroup,
    orderCollectionGroup,
    registerGroup,
    registerTiers,
    officeDoorBarrier,
    officeDoorHitbox,
    officeDeskHitbox,
    checkoutHitbox,
    interactionRing,
    playerRig,
    staffRigs: {
      cashier: cashierRig,
      cashier2: cashier2Rig,
      producer: producerRig,
      stocker: stockerRig,
      employee4: employee4Rig,
      employee5: employee5Rig,
      treasurer: treasurerRig,
      armyCashier: armyCashierRig,
    },
    hall2DividingWallGroup,
    hall2PreExpansionProps,
    interactables,
  };
}

// =========================================================================
// DECORATIVE CARVED STONE GAMING CHAIR (purely decorative prop behind Tier 2 counter!)
// =========================================================================
function createCarvedStoneGamingChair(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();

  // Floor contact AO shadow beneath the 5-star carved stone pedestal
  const chairAo = new THREE.Mesh(new THREE.CircleGeometry(0.46, 18), mats.shadowDisc);
  chairAo.rotation.x = -Math.PI / 2;
  chairAo.position.y = 0.048;
  chairAo.renderOrder = 3;
  g.add(chairAo);

  // 5-Star Pedestal Base + Forged Iron Column Collar (Carved Granite, White Trim & Iron Hardware)
  for (let i = 0; i < 5; i++) {
    const ang = (i * Math.PI * 2) / 5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.34), mats.darkStone);
    arm.position.set(Math.sin(ang) * 0.16, 0.06, Math.cos(ang) * 0.16);
    arm.rotation.y = ang;
    arm.castShadow = true;
    g.add(arm);
    const casterFork = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.055), mats.iron);
    casterFork.position.set(Math.sin(ang) * 0.31, 0.06, Math.cos(ang) * 0.31);
    g.add(casterFork);
    const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), mats.whiteMarble);
    caster.rotation.z = Math.PI / 2;
    caster.position.set(Math.sin(ang) * 0.31, 0.04, Math.cos(ang) * 0.31);
    g.add(caster);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 10), mats.darkStone);
  stem.position.y = 0.24;
  g.add(stem);
  const stemCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10), mats.iron);
  stemCollar.position.y = 0.39;
  g.add(stemCollar);

  // Racing-style Bucket Seat Cushion + Side Bolsters
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.52), mats.carvedStone);
  seatBase.position.y = 0.44;
  seatBase.castShadow = true;
  seatBase.receiveShadow = true;
  g.add(seatBase);

  [-0.26, 0.26].forEach((bx) => {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.54), mats.whiteMarble);
    bolster.position.set(bx, 0.47, 0);
    g.add(bolster);
  });

  // High Winged Gaming Chair Backrest + Lumbar + White Dragon Crest Headrest
  const backCore = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.11), mats.carvedStone);
  backCore.position.set(0, 0.92, -0.23);
  backCore.rotation.x = -0.09;
  backCore.castShadow = true;
  g.add(backCore);

  [-0.24, 0.24].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.74, 0.14), mats.whiteMarble);
    wing.position.set(wx, 0.95, -0.19);
    wing.rotation.y = wx < 0 ? 0.36 : -0.36;
    wing.rotation.x = -0.09;
    g.add(wing);
  });

  // Headrest Cushion & Decorative Stone Crest
  const headPillow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), mats.darkStone);
  headPillow.position.set(0, 1.26, -0.17);
  g.add(headPillow);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mats.whiteMarble);
  crest.position.set(0, 1.43, -0.26);
  g.add(crest);

  // Carved Stone Armrests
  [-0.31, 0.31].forEach((ax) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), mats.darkStone);
    post.position.set(ax, 0.56, -0.02);
    g.add(post);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.36), mats.whiteMarble);
    pad.position.set(ax, 0.69, 0.02);
    g.add(pad);
  });

  return g;
}

// =========================================================================
// BLACKSMITH STATION (Tier 1 = Wood Carpentry Bench; Tier 2 = Stone Forge + Anvil + Stone Tools)
// =========================================================================
function createBlacksmithBayStation(
  id: 0 | 1 | 2,
  mats: ShopMaterials,
  root: THREE.Group,
  interactables: THREE.Object3D[],
  tier3FireMaterials: THREE.ShaderMaterial[],
  tier3SmokeSprites: SmokeSpriteRef[],
  tier3HeatMeshes: THREE.Mesh[],
  hearthGlowMeshes: THREE.Mesh[],
): BlacksmithBayRig {
  const pos = SMITH_BAY_POSITIONS[id];
  const bayRoot = new THREE.Group();
  bayRoot.position.set(pos.centerX, 0, 0);
  // Hide bays 1 & 2 in Tier 1 & Tier 2 (Bay 1 unlocks in Tier 3 Iron Empire!)
  if (id > 0) {
    bayRoot.visible = false;
  }
  root.add(bayRoot);

  const lockedCover = new THREE.Group();
  lockedCover.visible = false;
  bayRoot.add(lockedCover);

  const activeBay = new THREE.Group();
  bayRoot.add(activeBay);

  // --- TIER 1: WOODEN CRAFTING WORKBENCH (NO Stone Forge / NO Metal Anvil!) ---
  const woodWorkshopGroup = new THREE.Group();
  activeBay.add(woodWorkshopGroup);

  // Grounded floor contact AO shadows under carpentry workbench, lumber rack & barrel
  addContactAoBox(woodWorkshopGroup, 0.15, 0.035, -7.25, 2.34, 1.48, 0, 0.6);
  addContactAoBox(woodWorkshopGroup, 0, 0.035, -8.35, 2.28, 1.24, 0, 0.58);
  addContactAoBox(woodWorkshopGroup, 1.25, 0.035, -7.25, 0.88, 0.88, 0, 0.56);

  const carpBenchBody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.72, 0.89), mats.woodSubfloor);
  carpBenchBody.position.set(0.15, 0.36, -7.25);
  carpBenchBody.castShadow = true;
  carpBenchBody.receiveShadow = true;
  woodWorkshopGroup.add(carpBenchBody);

  // Heavy square oak legs, lower stretcher plinth & under-top apron shadow
  const carpPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.94), mats.darkWood);
  carpPlinth.position.set(0.15, 0.05, -7.25);
  woodWorkshopGroup.add(carpPlinth);

  const carpPegs: TimberPegSpec[] = [];
  [-0.82, 0.82].forEach((lx) => {
    [-0.41, 0.41].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.75, 0.13), mats.darkWood);
      leg.position.set(0.15 + lx, 0.375, -7.25 + lz);
      leg.castShadow = true;
      woodWorkshopGroup.add(leg);
      carpPegs.push(
        { x: 0.15 + lx, y: 0.66, z: -7.25 + lz + (lz > 0 ? 0.068 : -0.068), axis: 'z', radius: 0.015, length: 0.028 },
        { x: 0.15 + lx, y: 0.14, z: -7.25 + lz + (lz > 0 ? 0.068 : -0.068), axis: 'z', radius: 0.015, length: 0.028 },
      );
    });
  });

  // Angled wooden overhang brackets on front of bench
  [-0.52, 0.42].forEach((bx) => {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.12), mats.darkWood);
    br.position.set(0.15 + bx, 0.65, -6.78);
    br.rotation.x = -0.45;
    woodWorkshopGroup.add(br);
  });

  const carpBenchTop = new THREE.Mesh(createBeveledBoxGeometry(1.94, 0.095, 1.06, 0.016), mats.darkWood);
  carpBenchTop.position.set(0.15, 0.76, -7.25);
  carpBenchTop.castShadow = true;
  carpBenchTop.receiveShadow = true;
  woodWorkshopGroup.add(carpBenchTop);

  // Carpenter's wooden screw vise (jaw, wooden spindle, tommy-bar handle)
  const viseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.18), mats.wood);
  viseBlock.position.set(0.95, 0.77, -6.72);
  viseBlock.castShadow = true;
  woodWorkshopGroup.add(viseBlock);
  const viseScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 8), mats.darkWood);
  viseScrew.rotation.x = Math.PI / 2;
  viseScrew.position.set(0.95, 0.73, -6.6);
  woodWorkshopGroup.add(viseScrew);
  const viseHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), mats.lightWood);
  viseHandle.rotation.z = 0.65;
  viseHandle.position.set(0.95, 0.73, -6.54);
  woodWorkshopGroup.add(viseHandle);

  // Hand-saw, wooden carpenter's hand-plane & scattered pale wood-shaving curls
  const sawHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.05), mats.darkWood);
  sawHandle.position.set(-0.45, 0.855, -7.08);
  woodWorkshopGroup.add(sawHandle);
  const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.09), mats.steel);
  sawBlade.position.set(-0.18, 0.845, -7.08);
  woodWorkshopGroup.add(sawBlade);

  const planeBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.09), mats.wood);
  planeBody.position.set(0.48, 0.865, -7.36);
  planeBody.rotation.y = -0.35;
  planeBody.castShadow = true;
  woodWorkshopGroup.add(planeBody);
  const planeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.07), mats.steel);
  planeBlade.position.set(0.49, 0.91, -7.36);
  planeBlade.rotation.set(0, -0.35, -0.45);
  woodWorkshopGroup.add(planeBlade);

  [
    { x: 0.22, z: -7.12, ry: 0.4, sx: 0.14 },
    { x: 0.34, z: -7.04, ry: 1.2, sx: 0.11 },
    { x: 0.08, z: -7.42, ry: -0.6, sx: 0.13 },
    { x: -0.05, z: -6.96, ry: 0.9, sx: 0.1 },
  ].forEach((sh) => {
    const curl = new THREE.Mesh(new THREE.BoxGeometry(sh.sx, 0.014, 0.045), mats.lightWood);
    curl.position.set(sh.x, 0.85, sh.z);
    curl.rotation.y = sh.ry;
    woodWorkshopGroup.add(curl);
  });

  // Subtle tool-gouge scratch, chisel nicks & resin stain patina on benchtop
  buildWorkshopFloorDecals(woodWorkshopGroup, [
    { kind: 'table_wear', x: 0.12, z: -7.24, scaleX: 1.5, scaleZ: 0.74, rotY: -0.04, strength: 0.65, y: 0.833 },
    { kind: 'drag_scratches', x: 0.15, z: -7.25, scaleX: 1.56, scaleZ: 0.78, rotY: 0.05, strength: 0.6, y: 0.834 },
    { kind: 'wood_stain', x: 0.64, z: -7.32, scaleX: 0.42, scaleZ: 0.38, rotY: 0.72, strength: 0.5, y: 0.834 },
  ]);

  // Stacked timber logs with freshly sawn light-oak end-caps & framed lumber rack along back wall
  const logRack = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.82, 0.75), mats.woodSubfloor);
  logRack.position.set(0, 0.41, -8.35);
  logRack.castShadow = true;
  logRack.receiveShadow = true;
  woodWorkshopGroup.add(logRack);
  [-0.86, 0.86].forEach((rx) => {
    [-0.34, 0.34].forEach((rz) => {
      const rackPost = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.18, 0.11), mats.darkWood);
      rackPost.position.set(rx, 0.59, -8.35 + rz);
      rackPost.castShadow = true;
      woodWorkshopGroup.add(rackPost);
    });
  });
  for (let l = 0; l < 4; l++) {
    const ly = 0.92 + Math.floor(l / 2) * 0.2;
    const lz = -8.5 + (l % 2) * 0.26;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.55, 8), mats.wood);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, ly, lz);
    log.castShadow = true;
    woodWorkshopGroup.add(log);
    [-0.78, 0.78].forEach((ex) => {
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.015, 8), mats.lightWood);
      endCap.rotation.z = Math.PI / 2;
      endCap.position.set(ex, ly, lz);
      woodWorkshopGroup.add(endCap);
    });
  }

  const oilBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.62, 10), mats.woodSubfloor);
  oilBarrel.position.set(1.25, 0.31, -7.25);
  oilBarrel.castShadow = true;
  woodWorkshopGroup.add(oilBarrel);
  const oilBarrelLid = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.03, 10), mats.darkWood);
  oilBarrelLid.position.set(1.25, 0.605, -7.25);
  woodWorkshopGroup.add(oilBarrelLid);
  [0.14, 0.48].forEach((hy) => {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.268, 0.038, 12), mats.iron);
    hoop.position.set(1.25, hy, -7.25);
    woodWorkshopGroup.add(hoop);
  });

  const woodBayPlanks: WoodPlankPanelSpec[] = [
    { cx: 0.15, cy: 0.39, cz: -7.25 + 0.442, rotY: 0, width: 1.58, height: 0.62, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
    { cx: 0.15, cy: 0.39, cz: -7.25 - 0.442, rotY: Math.PI, width: 1.58, height: 0.62, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
    { cx: 0.15 - 0.858, cy: 0.39, cz: -7.25, rotY: -Math.PI / 2, width: 0.78, height: 0.62, grainAxis: 'vertical', plankWidth: 0.2, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
    { cx: 0.15 + 0.858, cy: 0.39, cz: -7.25, rotY: Math.PI / 2, width: 0.78, height: 0.62, grainAxis: 'vertical', plankWidth: 0.2, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
    { cx: 0.15, cy: 0.806, cz: -7.25, rotX: -Math.PI / 2, width: 1.94, height: 1.06, grainAxis: 'horizontal', plankWidth: 0.21, plankThickness: 0.026, wearDarkening: 0.07, palette: WARM_WOOD_PALETTE },
    { cx: 0, cy: 0.41, cz: -8.35 + 0.372, rotY: 0, width: 1.72, height: 0.78, grainAxis: 'horizontal', plankWidth: 0.19, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
    { cx: -0.908, cy: 0.41, cz: -8.35, rotY: -Math.PI / 2, width: 0.66, height: 0.78, grainAxis: 'horizontal', plankWidth: 0.19, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
    { cx: 0.908, cy: 0.41, cz: -8.35, rotY: Math.PI / 2, width: 0.66, height: 0.78, grainAxis: 'horizontal', plankWidth: 0.19, plankThickness: 0.022, palette: DARK_TIMBER_PALETTE },
  ];
  for (let s = 0; s < 10; s++) {
    const ang = (s / 10) * Math.PI * 2;
    woodBayPlanks.push({
      cx: 1.25 + Math.sin(ang) * 0.245,
      cy: 0.31,
      cz: -7.25 + Math.cos(ang) * 0.245,
      rotY: ang,
      width: 0.155,
      height: 0.6,
      grainAxis: 'vertical',
      plankWidth: 0.15,
      plankThickness: 0.018,
      gap: 0.006,
      palette: WARM_WOOD_PALETTE,
    });
  }
  buildWoodPlankPanelsInstanced(woodWorkshopGroup, woodBayPlanks, mats.realWoodPlank, {
    seed: 1904 + id * 23,
    castShadow: true,
    receiveShadow: true,
  });
  buildTimberPegsInstanced(woodWorkshopGroup, carpPegs, mats.woodJoineryPeg);

  // --- TIER 2: REAL STONE FORGE + ANVIL + STONEWORKING TOOLS ---
  const stoneForgeGroup = new THREE.Group();
  stoneForgeGroup.visible = false;
  activeBay.add(stoneForgeGroup);

  // Floor contact AO grounding hearth, anvil pedestal, stone stock pile & quench tub
  addContactAoBox(stoneForgeGroup, 0, 0.041, -8.22, 2.46, 1.78, 0, 0.66);
  addContactAoBox(stoneForgeGroup, 0.15, 0.041, -7.15, 1.34, 1.18, 0, 0.6);
  addContactAoBox(stoneForgeGroup, 1.12, 0.041, -7.15, 0.86, 0.86, 0, 0.56);
  addContactAoBox(stoneForgeGroup, 1.22, 0.041, -8.25, 0.78, 0.74, 0, 0.52);
  // Subtle warm stone-hearth floor glow in front of the Tier 2 firebox
  hearthGlowMeshes.push(addHearthFloorGlow(stoneForgeGroup, 0, 0.043, -7.36, 1.55, 1.12, 0.22));

  const hearthPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 1.38), mats.darkStone);
  hearthPlinth.position.set(0, 0.06, -8.26);
  hearthPlinth.castShadow = true;
  hearthPlinth.receiveShadow = true;
  stoneForgeGroup.add(hearthPlinth);

  const hearthBase = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.86, 1.24), mats.mortarBed);
  hearthBase.position.set(0, 0.45, -8.28);
  hearthBase.castShadow = true;
  hearthBase.receiveShadow = true;
  stoneForgeGroup.add(hearthBase);

  // 3D beveled coursed stone masonry cladding the lower hearth body (below the red-brick upper piers & arch!)
  const forgeStoneMat = mats.realStoneBlock.clone();
  forgeStoneMat.color.setRGB(1.82, 1.72, 1.56);
  forgeStoneMat.roughness = 0.92;
  buildStoneMasonryInstanced(
    stoneForgeGroup,
    [
      { cx: 0, cy: 0.12, cz: -8.28, rotY: 0, length: 1.86, height: 0.66, depthOffset: 0.608 },
      { cx: 0, cy: 0.12, cz: -8.28, rotY: -Math.PI / 2, length: 1.22, height: 0.66, depthOffset: 0.928 },
      { cx: 0, cy: 0.12, cz: -8.28, rotY: Math.PI / 2, length: 1.22, height: 0.66, depthOffset: 0.928 },
    ],
    forgeStoneMat,
    {
      seed: 2401 + id * 17,
      palette: [0xefe8dc, 0xddd6ca, 0xd1cbc0, 0xe5dccd],
      courseScale: 0.72,
      minProtrusion: 0.022,
      maxProtrusion: 0.04,
      mortarGap: 0.013,
      cornerDarkening: 0.22,
      wearDarkening: 0.12,
      castShadow: true,
      receiveShadow: true,
    },
  );

  // Projecting chamfered hearth stone ledge + forged iron forge tongs resting on the left corner
  const hearthLedge = new THREE.Mesh(createBeveledBoxGeometry(1.98, 0.09, 1.34, 0.016), mats.carvedStone);
  hearthLedge.position.set(0, 0.88, -8.24);
  hearthLedge.castShadow = true;
  hearthLedge.receiveShadow = true;
  stoneForgeGroup.add(hearthLedge);

  // Scattered cooled charcoal & cinder nuggets along the stone hearth apron and ledge
  const t2CoalMat = new THREE.MeshStandardMaterial({ color: 0x201d1b, roughness: 0.94, metalness: 0.06 });
  const t2CoalGeo = new THREE.DodecahedronGeometry(0.032, 0);
  [
    { x: -0.58, y: 0.055, z: -7.48, sx: 1.1, sy: 0.65, sz: 0.9, ry: 0.4 },
    { x: -0.44, y: 0.05, z: -7.52, sx: 0.85, sy: 0.6, sz: 1.0, ry: 1.3 },
    { x: -0.18, y: 0.05, z: -7.46, sx: 0.95, sy: 0.55, sz: 0.85, ry: 2.1 },
    { x: 0.42, y: 0.055, z: -7.5, sx: 1.05, sy: 0.62, sz: 0.92, ry: 0.9 },
    { x: 0.66, y: 0.05, z: -7.54, sx: 0.8, sy: 0.58, sz: 0.88, ry: 1.9 },
    { x: -0.52, y: 0.935, z: -7.63, sx: 0.85, sy: 0.52, sz: 0.78, ry: 0.7 },
    { x: 0.48, y: 0.935, z: -7.64, sx: 0.78, sy: 0.5, sz: 0.82, ry: 2.4 },
  ].forEach((cn) => {
    const lump = new THREE.Mesh(t2CoalGeo, t2CoalMat);
    lump.position.set(cn.x, cn.y, cn.z);
    lump.scale.set(cn.sx, cn.sy, cn.sz);
    lump.rotation.set(cn.ry * 0.4, cn.ry, cn.ry * 0.25);
    stoneForgeGroup.add(lump);
  });
  buildWorkshopFloorDecals(stoneForgeGroup, [
    { kind: 'coal_dust', x: -0.34, z: -7.48, scaleX: 0.96, scaleZ: 0.66, rotY: 0.28, strength: 0.82, y: 0.043 },
    { kind: 'ash_smudge', x: 0.32, z: -7.52, scaleX: 0.88, scaleZ: 0.58, rotY: -0.35, strength: 0.72, y: 0.043 },
  ]);

  const forgeTongs = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.03), mats.iron);
  forgeTongs.position.set(-0.98, 0.44, -7.82);
  forgeTongs.rotation.z = 0.18;
  stoneForgeGroup.add(forgeTongs);

  [-0.78, 0.78].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.48, 0.42), mats.hearthStone);
    pier.position.set(px, 0.74, -7.82);
    pier.castShadow = true;
    pier.receiveShadow = true;
    stoneForgeGroup.add(pier);
  });
  const archMantelCove = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 0.46), mats.darkStone);
  archMantelCove.position.set(0, 1.43, -7.84);
  stoneForgeGroup.add(archMantelCove);
  const archMantel = new THREE.Mesh(createBeveledBoxGeometry(1.98, 0.26, 0.54, 0.018), mats.whiteMarble);
  archMantel.position.set(0, 1.56, -7.84);
  archMantel.castShadow = true;
  archMantel.receiveShadow = true;
  stoneForgeGroup.add(archMantel);

  // Refractory Red-Brick Firebox Interior Walls (real 4K brick photo, kiln-darkened)
  const fireboxBack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.64, 0.08), mats.realBrickFirebox);
  fireboxBack.position.set(0, 1.24, -8.48);
  fireboxBack.receiveShadow = true;
  stoneForgeGroup.add(fireboxBack);
  [-0.59, 0.59].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.62), mats.realBrickFirebox);
    cheek.position.set(cx, 1.24, -8.14);
    cheek.receiveShadow = true;
    stoneForgeGroup.add(cheek);
  });

  // 3D Red-Brick Upper Hearth Pier Masonry & Radial Firebox Arch framing the forge mouth
  const t2HearthBrickSegments: BrickWallSegment[] = [
    {
      cx: -0.78,
      cy: 0.78,
      cz: -7.82,
      rotY: 0,
      length: 0.34,
      height: 0.64,
      depthOffset: 0.198,
      bond: 'header',
      brickScale: 0.85,
      soot: { mode: 'radial', uCenter: 0.17, vCenter: 0.42, radius: 0.42, intensity: 0.28 },
    },
    {
      cx: 0.78,
      cy: 0.78,
      cz: -7.82,
      rotY: 0,
      length: 0.34,
      height: 0.64,
      depthOffset: 0.198,
      bond: 'header',
      brickScale: 0.85,
      soot: { mode: 'radial', uCenter: -0.17, vCenter: 0.42, radius: 0.42, intensity: 0.28 },
    },
    {
      cx: -0.78,
      cy: 0.78,
      cz: -7.82,
      rotY: -Math.PI / 2,
      length: 0.42,
      height: 0.64,
      depthOffset: 0.158,
      bond: 'header',
      brickScale: 0.85,
    },
    {
      cx: 0.78,
      cy: 0.78,
      cz: -7.82,
      rotY: Math.PI / 2,
      length: 0.42,
      height: 0.64,
      depthOffset: 0.158,
      bond: 'header',
      brickScale: 0.85,
    },
  ];
  buildBrickMasonryInstanced(stoneForgeGroup, t2HearthBrickSegments, mats.realBrickBlock, {
    seed: 2411 + id * 31,
    minProtrusion: 0.026,
    maxProtrusion: 0.042,
    mortarGap: 0.011,
    castShadow: true,
    receiveShadow: true,
  });
  buildBrickArchInstanced(
    stoneForgeGroup,
    [
      {
        cx: 0,
        cy: 1.0,
        cz: -7.76,
        radiusX: 0.61,
        radiusY: 0.39,
        archThickness: 0.15,
        depth: 0.32,
        brickCount: 13,
        startAngle: 0.08,
        endAngle: Math.PI - 0.08,
        sootIntensity: 0.38,
      },
    ],
    mats.realBrickBlock,
    { seed: 2459 + id * 19, castShadow: true, receiveShadow: true },
  );

  for (let gb = -2; gb <= 2; gb++) {
    const grateBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.06), mats.obsidianIron);
    grateBar.position.set(gb * 0.24, 1.15, -7.7);
    stoneForgeGroup.add(grateBar);
  }

  const forgeEmbers = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.2, 0.72), mats.ember);
  forgeEmbers.position.set(0, 1.0, -8.06);
  stoneForgeGroup.add(forgeEmbers);

  [-0.28, 0, 0.28].forEach((fx, idx) => {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, idx === 1 ? 0.46 : 0.34, 7), mats.ember);
    flame.position.set(fx, 1.24, -8.06);
    stoneForgeGroup.add(flame);
  });

  // Stoneworking Props: Chiseled Granite Blocks, Stone Chisels & Quench Tub
  const stonePile1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.38), mats.carvedStone);
  stonePile1.position.set(1.22, 0.17, -8.25);
  stonePile1.castShadow = true;
  stoneForgeGroup.add(stonePile1);
  const stonePile2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.3), mats.whiteMarble);
  stonePile2.position.set(1.22, 0.47, -8.25);
  stoneForgeGroup.add(stonePile2);

  // Masonry Chisel (honed steel) & Wooden-Handled Iron Mallet resting near Anvil
  const chisel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.26, 6), mats.steel);
  chisel.rotation.z = Math.PI / 2;
  chisel.position.set(-0.22, 0.62, -7.05);
  stoneForgeGroup.add(chisel);
  const malletHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.34, 8), mats.wood);
  malletHandle.rotation.z = Math.PI / 2;
  malletHandle.rotation.y = 0.25;
  malletHandle.position.set(-0.26, 0.62, -7.24);
  stoneForgeGroup.add(malletHandle);
  const malletHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), mats.iron);
  malletHead.position.set(-0.1, 0.63, -7.2);
  malletHead.rotation.y = 0.25;
  stoneForgeGroup.add(malletHead);

  // 4 Visual Sub-Tiers inside Stone Forge
  const t1 = new THREE.Group();
  const t1Chimney = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.95, 0.8), mats.mortarBed);
  t1Chimney.position.set(0, 1.85, -8.45);
  t1Chimney.castShadow = true;
  t1.add(t1Chimney);
  buildBrickMasonryInstanced(
    t1,
    [
      { cx: 0, cy: 1.54, cz: -8.45, rotY: 0, length: 1.2, height: 1.28, depthOffset: 0.386, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.85, intensity: 0.34 } },
      { cx: 0, cy: 1.54, cz: -8.45, rotY: -Math.PI / 2, length: 0.8, height: 1.28, depthOffset: 0.586, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.85, intensity: 0.34 } },
      { cx: 0, cy: 1.54, cz: -8.45, rotY: Math.PI / 2, length: 0.8, height: 1.28, depthOffset: 0.586, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.85, intensity: 0.34 } },
    ],
    mats.realBrickBlock,
    { seed: 2511 + id * 23, minProtrusion: 0.03, maxProtrusion: 0.048, mortarGap: 0.011, castShadow: true, receiveShadow: true },
  );
  const t1ChimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.12, 0.94), mats.hearthStone);
  t1ChimneyCap.position.set(0, 2.86, -8.45);
  t1.add(t1ChimneyCap);
  const t1Stump = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.58, 8), mats.hearthStone);
  t1Stump.position.set(0.15, 0.29, -7.15);
  t1.add(t1Stump);
  const t1Anvil = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 0.34), mats.iron);
  t1Anvil.position.set(0.15, 0.7, -7.15);
  t1Anvil.castShadow = true;
  t1.add(t1Anvil);
  stoneForgeGroup.add(t1);

  const t2 = new THREE.Group();
  const t2Hood = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.2, 4), mats.iron);
  t2Hood.rotation.y = Math.PI / 4;
  t2Hood.position.set(0, 1.9, -8.2);
  t2.add(t2Hood);
  const t2Chimney = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.25, 0.86), mats.mortarBed);
  t2Chimney.position.set(0, 2.05, -8.45);
  t2.add(t2Chimney);
  buildBrickMasonryInstanced(
    t2,
    [
      { cx: 0, cy: 1.92, cz: -8.45, rotY: 0, length: 1.32, height: 1.24, depthOffset: 0.416, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.9, intensity: 0.36 } },
      { cx: 0, cy: 1.92, cz: -8.45, rotY: -Math.PI / 2, length: 0.86, height: 1.24, depthOffset: 0.646, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.9, intensity: 0.36 } },
      { cx: 0, cy: 1.92, cz: -8.45, rotY: Math.PI / 2, length: 0.86, height: 1.24, depthOffset: 0.646, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.9, intensity: 0.36 } },
    ],
    mats.realBrickBlock,
    { seed: 2543 + id * 29, minProtrusion: 0.03, maxProtrusion: 0.048, mortarGap: 0.011, castShadow: true, receiveShadow: true },
  );
  const t2ChimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 1.0), mats.hearthStone);
  t2ChimneyCap.position.set(0, 3.2, -8.45);
  t2.add(t2ChimneyCap);
  const t2Pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.6, 8), mats.hearthStone);
  t2Pedestal.position.set(0.15, 0.3, -7.15);
  t2.add(t2Pedestal);
  const t2Anvil = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.3, 0.36), mats.steel);
  t2Anvil.position.set(0.15, 0.74, -7.15);
  t2Anvil.castShadow = true;
  t2.add(t2Anvil);
  const t2Horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 8), mats.steel);
  t2Horn.rotation.z = -Math.PI / 2;
  t2Horn.position.set(0.64, 0.76, -7.15);
  t2.add(t2Horn);
  stoneForgeGroup.add(t2);

  const t3 = new THREE.Group();
  [-0.48, 0.48].forEach((cx) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 2.45, 8), mats.iron);
    stack.position.set(cx, 2.1, -8.4);
    t3.add(stack);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.11, 8), mats.whiteMarble);
    ring.position.set(cx, 3.05, -8.4);
    t3.add(ring);
  });
  const t3Pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.58, 0.78), mats.hearthStone);
  t3Pedestal.position.set(0.15, 0.29, -7.15);
  t3.add(t3Pedestal);
  const t3Trim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.84), mats.whiteMarble);
  t3Trim.position.set(0.15, 0.55, -7.15);
  t3.add(t3Trim);
  const t3Anvil = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.38), mats.steel);
  t3Anvil.position.set(0.15, 0.76, -7.15);
  t3Anvil.castShadow = true;
  t3.add(t3Anvil);
  stoneForgeGroup.add(t3);

  const t4 = new THREE.Group();
  const t4Arch = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.13, 8, 16, Math.PI), mats.whiteMarble);
  t4Arch.position.set(0, 1.5, -8.0);
  t4.add(t4Arch);
  const t4Spire = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.68, 2.7, 8), mats.hearthStone);
  t4Spire.position.set(0, 2.25, -8.45);
  t4.add(t4Spire);
  // Brick masonry flue base collar integrating the marble arch and stone spire
  const t4FlueBase = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.72, 0.82), mats.mortarBed);
  t4FlueBase.position.set(0, 1.92, -8.45);
  t4.add(t4FlueBase);
  buildBrickMasonryInstanced(
    t4,
    [
      { cx: 0, cy: 1.58, cz: -8.45, rotY: 0, length: 1.22, height: 0.68, depthOffset: 0.396, bond: 'running', brickScale: 0.9, soot: { mode: 'top', radius: 0.55, intensity: 0.3 } },
      { cx: 0, cy: 1.58, cz: -8.45, rotY: -Math.PI / 2, length: 0.82, height: 0.68, depthOffset: 0.596, bond: 'running', brickScale: 0.9 },
      { cx: 0, cy: 1.58, cz: -8.45, rotY: Math.PI / 2, length: 0.82, height: 0.68, depthOffset: 0.596, bond: 'running', brickScale: 0.9 },
    ],
    mats.realBrickBlock,
    { seed: 2579 + id * 37, minProtrusion: 0.028, maxProtrusion: 0.046, mortarGap: 0.011, castShadow: true, receiveShadow: true },
  );
  const t4Pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.58, 8), mats.darkStone);
  t4Pedestal.position.set(0.15, 0.29, -7.15);
  t4.add(t4Pedestal);
  const t4Anvil = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.4), mats.brass);
  t4Anvil.position.set(0.15, 0.76, -7.15);
  t4Anvil.castShadow = true;
  t4.add(t4Anvil);
  stoneForgeGroup.add(t4);

  const quench = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.64, 12), mats.darkStone);
  quench.position.set(1.12, 0.32, -7.15);
  quench.castShadow = true;
  quench.receiveShadow = true;
  stoneForgeGroup.add(quench);
  [0.16, 0.5].forEach((hy) => {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.295, 0.045, 12), mats.iron);
    hoop.position.set(1.12, hy, -7.15);
    stoneForgeGroup.add(hoop);
  });
  const qWater = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12), mats.water);
  qWater.rotation.x = -Math.PI / 2;
  qWater.position.set(1.12, 0.65, -7.15);
  stoneForgeGroup.add(qWater);

  // --- TIER 3: REALISTIC IRON HEARTH, HORNED ANVIL & GLOWING HOT BILLET ---
  const { ironForgeGroup, hotBilletMesh } = buildTier3BayForgeStation(
    id,
    mats,
    tier3FireMaterials,
    tier3SmokeSprites,
    tier3HeatMeshes,
    hearthGlowMeshes,
  );
  ironForgeGroup.visible = false;
  activeBay.add(ironForgeGroup);

  // Active Workpiece on bench/anvil (Wood & Stone Tiers)
  const forgeWorkpiece = new THREE.Group();
  forgeWorkpiece.position.set(0.15, 0.94, -7.18);
  forgeWorkpiece.visible = false;
  const hotBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.15), mats.lightWood);
  forgeWorkpiece.add(hotBar);
  activeBay.add(forgeWorkpiece);

  // Blacksmith Character NPC
  const smithRig = createEvolvingBlacksmithRig(id, mats);
  smithRig.group.position.set(-0.62, 0, -7.12);
  smithRig.group.rotation.y = Math.PI / 2;
  activeBay.add(smithRig.group);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(id === 1 ? 2.2 : 3.2, 2.4, 2.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitbox.position.set(0, 1.2, -7.6);
  hitbox.userData = { interactType: 'smith', smithIndex: id };
  bayRoot.add(hitbox);
  interactables.push(hitbox);

  return {
    id,
    root: bayRoot,
    lockedCover,
    activeBay,
    woodWorkshopGroup,
    stoneForgeGroup,
    ironForgeGroup,
    hotBilletMesh,
    stationTiers: [t1, t2, t3, t4],
    forgeEmbers,
    forgeWorkpiece,
    smithRig,
    hitbox,
  };
}

function createEvolvingBlacksmithRig(
  id: 0 | 1 | 2,
  mats: ShopMaterials,
): StaffRig & {
  hammerArm: THREE.Group;
  woodMalletGroup: THREE.Group;
  steelHammerGroup: THREE.Group;
  ironForgeOutfit: THREE.Group;
  characterTiers: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
} {
  const pool = getCharacterGeoPool(mats);
  const tunicHex = id === 0 ? 0x8f372c : id === 1 ? 0x2c4d73 : 0x5d4482;
  const apronHex = id === 0 ? 0x5c331d : id === 1 ? 0x382821 : 0x4b3324;
  const base = createArtisanRigBase(mats, {
    tunicHex,
    apronHex,
    hatHex: 0x4f5560,
    skinHex: id === 1 ? 0xe5b189 : 0xebb991,
    isSmith: true,
  });

  if (id === 0) {
    // Master Smith #1: sculpted thick beard + mustache bar
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.19, 8), mats.darkWood);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.505, 0.118);
    beard.castShadow = true;
    base.body.add(beard);
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.032, 0.042), mats.darkWood);
    mustache.position.set(0, 0.575, 0.148);
    base.body.add(mustache);
  } else {
    // Distinct Master Smith #2 silhouette: sculpted goatee + brass-rimmed forge goggles on iron visor band
    const goatee = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.11, 0.075), mats.charredOak);
    goatee.position.set(0, 0.525, 0.132);
    base.body.add(goatee);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.167, 0.167, 0.054, 12), mats.forgedIron);
    band.position.set(0, 0.675, 0);
    base.body.add(band);
    const goggleLensMat = new THREE.MeshStandardMaterial({
      color: 0xd99b42,
      emissive: 0x7a4212,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.3,
    });
    for (const gx of [-0.056, 0.056]) {
      const gRim = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.01, 6, 12), mats.brass);
      gRim.position.set(gx, 0.682, 0.162);
      base.body.add(gRim);
      const gLens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), goggleLensMat);
      gLens.position.set(gx, 0.682, 0.166);
      base.body.add(gLens);
    }
  }

  // Tier 1 Tool: Handcrafted Wooden Carpenter Mallet (leather grip wrap + iron collar + beveled head)
  const woodMalletGroup = new THREE.Group();
  const wHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.41, 8), mats.wood);
  wHandle.rotation.x = Math.PI / 2;
  wHandle.position.set(0, -0.28, 0.18);
  wHandle.castShadow = true;
  woodMalletGroup.add(wHandle);
  const wGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), mats.leather);
  wGrip.rotation.x = Math.PI / 2;
  wGrip.position.set(0, -0.28, 0.07);
  woodMalletGroup.add(wGrip);
  const wCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 8), mats.forgedIron);
  wCollar.rotation.x = Math.PI / 2;
  wCollar.position.set(0, -0.28, 0.28);
  woodMalletGroup.add(wCollar);
  const wHead = new THREE.Mesh(createBeveledBoxGeometry(0.135, 0.12, 0.205, 0.012), mats.lightWood);
  wHead.position.set(0, -0.28, 0.36);
  wHead.castShadow = true;
  woodMalletGroup.add(wHead);
  base.rightArm.add(woodMalletGroup);

  // Tier 2 & 3 Tool: Cross-Peen Forged Steel Hammer (leather grip + iron ferrule + beveled steel head + rear peen)
  const steelHammerGroup = new THREE.Group();
  const sHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.027, 0.43, 8), mats.darkWood);
  sHandle.rotation.x = Math.PI / 2;
  sHandle.position.set(0, -0.28, 0.18);
  sHandle.castShadow = true;
  steelHammerGroup.add(sHandle);
  const sGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.15, 8), mats.leather);
  sGrip.rotation.x = Math.PI / 2;
  sGrip.position.set(0, -0.28, 0.07);
  steelHammerGroup.add(sGrip);
  const sFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.031, 0.048, 8), mats.brass);
  sFerrule.rotation.x = Math.PI / 2;
  sFerrule.position.set(0, -0.28, 0.285);
  steelHammerGroup.add(sFerrule);
  const sHead = new THREE.Mesh(createBeveledBoxGeometry(0.12, 0.12, 0.185, 0.014), mats.honedSteel);
  sHead.position.set(0, -0.28, 0.365);
  sHead.castShadow = true;
  steelHammerGroup.add(sHead);
  const sPeen = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.068, 0.06), mats.forgedIron);
  sPeen.position.set(0, -0.28, 0.265);
  steelHammerGroup.add(sPeen);
  steelHammerGroup.visible = false;
  base.rightArm.add(steelHammerGroup);

  // Tier 3 Master Iron Forge Outfit (riveted apron harness, trimmed iron shoulder pauldron, steel bracers)
  const ironForgeOutfit = new THREE.Group();
  ironForgeOutfit.visible = false;
  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.128, 10, 8), mats.forgedIron);
  pauldron.position.set(0.25, 0.47, 0);
  pauldron.castShadow = true;
  ironForgeOutfit.add(pauldron);
  const pauldronRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 6, 12), mats.goldTrimAccent);
  pauldronRim.rotation.x = Math.PI / 2;
  pauldronRim.position.set(0.25, 0.43, 0);
  ironForgeOutfit.add(pauldronRim);
  const harness = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.35, 0.42), mats.leather);
  harness.position.set(0, 0.3, 0.01);
  harness.rotation.z = id === 0 ? 0.45 : -0.45;
  ironForgeOutfit.add(harness);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), mats.goldTrimAccent);
  buckle.position.set(0, 0.31, 0.215);
  ironForgeOutfit.add(buckle);
  for (const ry of [0.22, 0.39]) {
    const rv = new THREE.Mesh(pool.rivet, mats.brass);
    rv.position.set(id === 0 ? (ry > 0.3 ? -0.05 : 0.05) : (ry > 0.3 ? 0.05 : -0.05), ry, 0.215);
    ironForgeOutfit.add(rv);
  }
  [-0.24, 0.24].forEach((ax) => {
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.16, 8), mats.honedSteel);
    bracer.position.set(ax, 0.23, 0.02);
    bracer.castShadow = true;
    ironForgeOutfit.add(bracer);
  });
  base.body.add(ironForgeOutfit);

  const c1 = new THREE.Group();
  const c1Band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10), mats.leather);
  c1Band.position.y = 0.72;
  c1.add(c1Band);
  base.body.add(c1);

  const c2 = new THREE.Group();
  [-0.25, 0.25].forEach((sx) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.steel);
    p.position.set(sx, 0.46, 0);
    p.castShadow = true;
    c2.add(p);
  });
  base.body.add(c2);

  const c3 = new THREE.Group();
  const c3Helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.steel,
  );
  c3Helm.position.y = 0.65;
  c3Helm.castShadow = true;
  c3.add(c3Helm);
  const c3Visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.14), mats.brass);
  c3Visor.position.set(0, 0.695, 0.11);
  c3Visor.castShadow = true;
  c3.add(c3Visor);
  base.body.add(c3);

  const c4 = new THREE.Group();
  const c4Helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.192, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.brass,
  );
  c4Helm.position.y = 0.66;
  c4Helm.castShadow = true;
  c4.add(c4Helm);
  const c4Crown = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.19, 6), mats.arcaneGlow);
  c4Crown.position.y = 0.86;
  c4.add(c4Crown);
  base.body.add(c4);

  base.group.scale.set(0.84, 1.14, 0.84);
  return {
    ...base,
    hammerArm: base.rightArm,
    woodMalletGroup,
    steelHammerGroup,
    ironForgeOutfit,
    characterTiers: [c1, c2, c3, c4] as [THREE.Group, THREE.Group, THREE.Group, THREE.Group],
  };
}

function createCashRegisterTiers(mats: ShopMaterials): {
  registerGroup: THREE.Group;
  registerTiers: THREE.Group[];
} {
  const registerGroup = new THREE.Group();
  const registerTiers: THREE.Group[] = [];

  const t1 = new THREE.Group();
  const box1 = new THREE.Mesh(createBeveledBoxGeometry(0.44, 0.25, 0.48, 0.014), mats.darkWood);
  box1.position.y = 0.125;
  box1.castShadow = true;
  t1.add(box1);
  // Small forged brass corner feet grounding the strongbox cleanly on any counter tier
  [-0.19, 0.19].forEach((fx) => {
    [-0.21, 0.21].forEach((fz) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.05), mats.brass);
      foot.position.set(fx, 0.018, fz);
      t1.add(foot);
      const cornerStrap = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.23, 0.054), mats.forgedIron);
      cornerStrap.position.set(fx * 1.03, 0.13, fz * 1.03);
      t1.add(cornerStrap);
    });
  });
  const latch1 = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.06, 0.14), mats.iron);
  latch1.position.set(0, 0.16, 0);
  t1.add(latch1);
  // Top coin-slot brass plate + front keyhole escutcheon
  const coinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.2), mats.brass);
  coinPlate.position.set(0, 0.256, 0);
  t1.add(coinPlate);
  const coinSlot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.11), mats.charredOak);
  coinSlot.position.set(0, 0.26, 0);
  t1.add(coinSlot);
  const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.075, 0.065), mats.brass);
  keyhole.position.set(-0.224, 0.15, 0);
  t1.add(keyhole);
  registerGroup.add(t1);
  registerTiers.push(t1);

  const t2 = new THREE.Group();
  const housing2 = new THREE.Mesh(createBeveledBoxGeometry(0.4, 0.23, 0.44, 0.012), mats.brass);
  housing2.position.set(0.02, 0.35, 0);
  housing2.castShadow = true;
  t2.add(housing2);
  // Sloped key bank with raised metallic key studs
  const keySlope = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.34), mats.darkWood);
  keySlope.position.set(-0.16, 0.31, 0);
  keySlope.rotation.z = 0.42;
  t2.add(keySlope);
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const keyStud = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.022, 6), mats.honedSteel);
      keyStud.position.set(-0.19 + row * 0.045, 0.345 + row * 0.02, col * 0.095);
      keyStud.rotation.z = 0.42;
      t2.add(keyStud);
    }
  }
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), mats.steel);
  crank.rotation.x = Math.PI / 2;
  crank.position.set(0.02, 0.35, 0.27);
  t2.add(crank);
  const crankKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mats.darkWood);
  crankKnob.position.set(0.02, 0.35, 0.355);
  t2.add(crankKnob);
  registerGroup.add(t2);
  registerTiers.push(t2);

  const t3 = new THREE.Group();
  const dialFrame = new THREE.Mesh(createBeveledBoxGeometry(0.14, 0.16, 0.32, 0.01), mats.brass);
  dialFrame.position.set(-0.04, 0.54, 0);
  dialFrame.castShadow = true;
  t3.add(dialFrame);
  const dialGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.1, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x6ce89c, emissive: 0x2cb865, emissiveIntensity: 1.1 }),
  );
  dialGlow.position.set(-0.04, 0.54, 0);
  t3.add(dialGlow);
  registerGroup.add(t3);
  registerTiers.push(t3);

  const t4 = new THREE.Group();
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.24, 8), mats.brass);
  spire.position.set(0.06, 0.58, -0.18);
  t4.add(spire);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.arcaneGlow);
  crystal.position.set(0.06, 0.74, -0.18);
  t4.add(crystal);
  registerGroup.add(t4);
  registerTiers.push(t4);

  const t5 = new THREE.Group();
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 16, Math.PI), mats.brass);
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.6, 0);
  t5.add(arch);
  const crownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.08, 0),
    new THREE.MeshStandardMaterial({ color: 0xffe47a, emissive: 0xffb824, emissiveIntensity: 1.8 }),
  );
  crownGem.position.set(0, 0.86, 0);
  t5.add(crownGem);
  registerGroup.add(t5);
  registerTiers.push(t5);

  return { registerGroup, registerTiers };
}

function createArtisanRigBase(
  mats: ShopMaterials,
  opts: {
    tunicHex: number;
    apronHex?: number;
    hatHex: number;
    skinHex?: number;
    isPlayer?: boolean;
    isSmith?: boolean;
  },
): StaffRig {
  const pool = getCharacterGeoPool(mats);
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(pool.shadowDisc, mats.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.052;
  shadow.renderOrder = 3;
  group.add(shadow);

  const tunicMat = createTintedFabricMaterial(mats, opts.tunicHex, 0.85, 0.04);
  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skinHex ?? 0xefc29c, roughness: 0.72 });
  const hatMat = createTintedLeatherMaterial(mats, opts.hatHex, 0.66, 0.08);

  const leftLeg = new THREE.Mesh(pool.leg, mats.leather);
  leftLeg.position.set(-0.1, 0.18, 0);
  leftLeg.castShadow = true;
  attachBootDetails(leftLeg, pool, mats.darkWood);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(pool.leg, mats.leather);
  rightLeg.position.set(0.1, 0.18, 0);
  rightLeg.castShadow = true;
  attachBootDetails(rightLeg, pool, mats.darkWood);
  group.add(rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  const torso = new THREE.Mesh(pool.torso, tunicMat);
  torso.position.y = 0.24;
  torso.castShadow = true;
  body.add(torso);

  if (opts.apronHex !== undefined) {
    const apronMat = createTintedLeatherMaterial(mats, opts.apronHex, 0.72, 0.05);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.075), apronMat);
    apron.position.set(0, 0.21, 0.19);
    apron.castShadow = true;
    body.add(apron);

    // Apron pocket & brass rivets
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.03), mats.leather);
    pocket.position.set(0, 0.22, 0.232);
    body.add(pocket);
    for (const rx of [-0.11, 0.11]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), mats.leather);
      strap.position.set(rx, 0.41, 0.175);
      body.add(strap);
      const rivet = new THREE.Mesh(pool.rivet, mats.brass);
      rivet.position.set(rx, 0.36, 0.228);
      body.add(rivet);
    }
  }

  const belt = new THREE.Mesh(pool.belt, mats.darkWood);
  belt.position.y = 0.14;
  body.add(belt);
  const buckle = new THREE.Mesh(pool.buckle, mats.brass);
  buckle.position.set(0, 0.14, 0.212);
  body.add(buckle);

  const toolPouch = new THREE.Mesh(pool.pouch, mats.leather);
  toolPouch.position.set(0.195, 0.11, 0.08);
  toolPouch.rotation.y = 0.35;
  body.add(toolPouch);

  if (opts.isPlayer) {
    // Exclusive Mini Roman Centurion Armor (polished steel breastplate, matte-gold pauldrons, crimson cape)
    const goldArmorMat = new THREE.MeshStandardMaterial({
      color: 0xe0b354,
      roughness: 0.32,
      metalness: 0.78,
    });
    const crimsonCapeMat = createTintedFabricMaterial(mats, 0xb8292b, 0.74, 0.05);

    const lorica = new THREE.Mesh(createBeveledBoxGeometry(0.36, 0.34, 0.29, 0.018), mats.steel);
    lorica.position.set(0, 0.28, 0.01);
    lorica.castShadow = true;
    body.add(lorica);

    const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldArmorMat);
    chestEmblem.scale.set(1, 1.2, 0.4);
    chestEmblem.position.set(0, 0.31, 0.165);
    body.add(chestEmblem);

    for (const px of [-0.23, 0.23]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), goldArmorMat);
      pauldron.scale.set(1.05, 0.82, 1.05);
      pauldron.position.set(px, 0.45, 0);
      pauldron.castShadow = true;
      body.add(pauldron);
    }

    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.07), crimsonCapeMat);
    cape.position.set(0, 0.25, -0.18);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    body.add(cape);
  }

  const head = new THREE.Mesh(pool.head, skinMat);
  head.position.y = 0.62;
  head.castShadow = true;
  body.add(head);
  attachFacialDetails(body, pool, skinMat, hatMat, 0.62);

  if (!opts.isPlayer) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.115, 10), hatMat);
    cap.position.y = 0.74;
    cap.castShadow = true;
    body.add(cap);
    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.028, 10), mats.darkWood);
    capBand.position.y = 0.692;
    body.add(capBand);
  } else {
    // Exclusive Mini Roman Centurion Galea Helmet + Cheek Guards + Sweeping Crimson Plume Crest
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe0b354,
      roughness: 0.3,
      metalness: 0.82,
    });
    const crimsonPlumeMat = new THREE.MeshStandardMaterial({
      color: 0xd42c2c,
      emissive: 0x540a0a,
      emissiveIntensity: 0.22,
      roughness: 0.56,
      metalness: 0.06,
    });

    const helmDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.186, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      mats.steel,
    );
    helmDome.position.y = 0.635;
    helmDome.castShadow = true;
    body.add(helmDome);

    const browBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.192, 0.042, 14),
      goldTrimMat,
    );
    browBand.position.y = 0.675;
    body.add(browBand);

    for (const cx of [-0.145, 0.145]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.11, 0.09), mats.steel);
      cheek.position.set(cx, 0.58, 0.05);
      body.add(cheek);
    }

    const plumeGroup = new THREE.Group();
    plumeGroup.position.set(0, 0.82, -0.01);
    const crestBase = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.22), goldTrimMat);
    crestBase.castShadow = true;
    plumeGroup.add(crestBase);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const zOff = 0.12 - t * 0.29;
      const yOff = 0.095 + Math.sin(t * Math.PI) * 0.075 - t * 0.03;
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.095, 5, 8), crimsonPlumeMat);
      seg.position.set(0, yOff, zOff);
      seg.rotation.x = -0.34 + t * 0.88;
      seg.castShadow = true;
      plumeGroup.add(seg);
    }
    body.add(plumeGroup);
  }

  const gloveMat = opts.isSmith ? mats.leather : skinMat;
  const cuffMat = opts.isSmith ? mats.darkWood : mats.leather;

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.24, 0.42, 0);
  attachArmDetails(leftArm, pool, tunicMat, cuffMat, gloveMat);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.24, 0.42, 0);
  attachArmDetails(rightArm, pool, tunicMat, cuffMat, gloveMat);
  body.add(rightArm);

  const carryMount = new THREE.Group();
  // Anchored at the character's right-hand grip position so weapon handles sit directly in the hand
  carryMount.position.set(0.22, 0.28, 0.24);
  carryMount.rotation.set(0, 0, 0);
  carryMount.scale.setScalar(0.76);
  body.add(carryMount);

  return { group, leftLeg, rightLeg, leftArm, rightArm, body, carryMount };
}

function createPlayerCharacter(mats: ShopMaterials): StaffRig {
  const rig = createArtisanRigBase(mats, {
    tunicHex: 0x991b1b,
    hatHex: 0xe0b354,
    isPlayer: true,
  });

  // Exclusive slim & slightly taller (~1.07x) Mini Roman Centurion Shop Owner
  rig.group.scale.set(0.88, 1.23, 0.88);

  // Calm Matte-Gold Ground Ring beneath the Player's feet for instant visual tracking
  const groundRing = new THREE.Group();
  groundRing.position.y = 0.036;
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.44, 0.55, 36),
    new THREE.MeshBasicMaterial({
      color: 0xe0b354,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  innerRing.rotation.x = -Math.PI / 2;
  groundRing.add(innerRing);

  const outerGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 36),
    new THREE.MeshBasicMaterial({
      color: 0xc99636,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  outerGlow.rotation.x = -Math.PI / 2;
  groundRing.add(outerGlow);
  rig.group.add(groundRing);
  rig.groundRing = groundRing;

  return rig;
}

/**
 * Exclusive Cashiers #1 & #2: Bald Bearded Elder Merchant
 * Exclusive Delivery Employees #2..#5: Unified Green Shirt + Leather Suspenders Worker Team
 * Exclusive Treasurer #6: Sleek Black Suit & Crimson-Gold Necktie Executive Collector
 */
export function createStaffCharacter(
  role: 'cashier' | 'producer' | 'stocker' | 'treasurer' | 'armyCashier',
  mats: ShopMaterials,
): StaffRig {
  const pool = getCharacterGeoPool(mats);
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(pool.shadowDisc, mats.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.052;
  shadow.renderOrder = 3;
  group.add(shadow);

  if (role === 'armyCashier') {
    // Royal Army Quartermaster Cashier (#7): Deep Crimson Officer Tunic, Gilded Epaulettes, Brass Belt & Officer Cap
    const tunicMat = new THREE.MeshStandardMaterial({ color: 0x8b1e2d, roughness: 0.72, metalness: 0.06 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: 0x252c3e, roughness: 0.78, metalness: 0.04 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.56, metalness: 0.08 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b354, roughness: 0.3, metalness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.65, metalness: 0.1 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc29a, roughness: 0.62, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2d1f16, roughness: 0.6, metalness: 0.05 });

    const leftLeg = new THREE.Mesh(pool.leg, trouserMat);
    leftLeg.position.set(-0.095, 0.18, 0);
    leftLeg.castShadow = true;
    attachBootDetails(leftLeg, pool, bootMat);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(pool.leg, trouserMat);
    rightLeg.position.set(0.095, 0.18, 0);
    rightLeg.castShadow = true;
    attachBootDetails(rightLeg, pool, bootMat);
    group.add(rightLeg);

    const body = new THREE.Group();
    body.position.y = 0.36;
    group.add(body);

    const torso = new THREE.Mesh(pool.torso, tunicMat);
    torso.position.y = 0.24;
    torso.castShadow = true;
    body.add(torso);

    // Crossed gold military sash & brass belt buckle
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.03), goldMat);
    sash.position.set(0, 0.29, 0.185);
    sash.rotation.z = 0.48;
    body.add(sash);

    for (const side of [-1, 1]) {
      const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.14), goldMat);
      epaulette.position.set(side * 0.21, 0.45, 0);
      body.add(epaulette);
    }

    const belt = new THREE.Mesh(pool.belt, trimMat);
    belt.position.y = 0.13;
    body.add(belt);
    const buckle = new THREE.Mesh(pool.buckle, goldMat);
    buckle.position.set(0, 0.13, 0.206);
    body.add(buckle);

    const head = new THREE.Mesh(pool.head, skinMat);
    head.position.y = 0.63;
    head.castShadow = true;
    body.add(head);
    attachFacialDetails(body, pool, skinMat, hairMat, 0.63);

    // Royal Army Officer Cap with Gold Visor & Emblem
    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.185, 0.11, 14), trimMat);
    capBase.position.set(0, 0.78, 0);
    capBase.castShadow = true;
    body.add(capBase);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.19, 0.06, 14), tunicMat);
    capTop.position.set(0, 0.85, -0.01);
    body.add(capTop);

    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.197, 0.197, 0.032, 14), goldMat);
    capBand.position.set(0, 0.74, 0);
    body.add(capBand);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.12), trimMat);
    visor.position.set(0, 0.725, 0.16);
    visor.rotation.x = 0.18;
    body.add(visor);

    const capBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), goldMat);
    capBadge.position.set(0, 0.795, 0.195);
    body.add(capBadge);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.24, 0.42, 0);
    attachArmDetails(leftArm, pool, tunicMat, goldMat, skinMat);
    body.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.24, 0.42, 0);
    attachArmDetails(rightArm, pool, tunicMat, goldMat, skinMat);
    body.add(rightArm);

    const carryMount = new THREE.Group();
    carryMount.position.set(0.22, 0.28, 0.24);
    carryMount.scale.setScalar(0.76);
    body.add(carryMount);

    group.scale.set(0.83, 1.15, 0.83);
    return { group, leftLeg, rightLeg, leftArm, rightArm, body, carryMount };
  }

  if (role === 'treasurer') {
    // Slim Mini-Arcade Executive Treasurer: Tailored Black Suit, Crisp White Shirt, Crimson-Gold Tie, Gold Coin Pouch
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x1b202d, roughness: 0.76, metalness: 0.06 });
    const lapelMat = new THREE.MeshStandardMaterial({ color: 0x121622, roughness: 0.52, metalness: 0.14 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.28, metalness: 0.16 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.86, metalness: 0.02 });
    const tieMat = new THREE.MeshStandardMaterial({ color: 0xb82936, roughness: 0.54, metalness: 0.08 });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xe0b354,
      roughness: 0.28,
      metalness: 0.72,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c49d, roughness: 0.64, metalness: 0.02 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.58, metalness: 0.06 });

    const leftLeg = new THREE.Mesh(pool.leg, suitMat);
    leftLeg.position.set(-0.095, 0.18, 0);
    leftLeg.castShadow = true;
    attachBootDetails(leftLeg, pool, shoeMat);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(pool.leg, suitMat);
    rightLeg.position.set(0.095, 0.18, 0);
    rightLeg.castShadow = true;
    attachBootDetails(rightLeg, pool, shoeMat);
    group.add(rightLeg);

    const body = new THREE.Group();
    body.position.y = 0.36;
    group.add(body);

    const torso = new THREE.Mesh(pool.torso, suitMat);
    torso.position.y = 0.24;
    torso.castShadow = true;
    body.add(torso);

    // Crisp white collared shirt V-insert
    const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.03), shirtMat);
    shirtFront.position.set(0, 0.33, 0.176);
    body.add(shirtFront);

    // Suit jacket lapels framing the shirt
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.036), lapelMat);
      lapel.position.set(side * 0.095, 0.32, 0.182);
      lapel.rotation.z = side * 0.16;
      body.add(lapel);
    }

    // Crimson Necktie (knot + blade + matte gold tie clip)
    const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.048, 0.034), tieMat);
    tieKnot.position.set(0, 0.42, 0.194);
    body.add(tieKnot);
    const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.20, 0.024), tieMat);
    tieBlade.position.set(0, 0.30, 0.196);
    body.add(tieBlade);
    const tieClip = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.018, 0.03), goldAccentMat);
    tieClip.position.set(0, 0.31, 0.205);
    body.add(tieClip);

    // Matte gold pocket square / lapel coin pin + sleek belt & gold buckle
    const lapelPin = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.015, 10), goldAccentMat);
    lapelPin.rotation.x = Math.PI / 2;
    lapelPin.position.set(-0.115, 0.36, 0.198);
    body.add(lapelPin);

    const belt = new THREE.Mesh(pool.belt, lapelMat);
    belt.position.y = 0.13;
    body.add(belt);
    const buckle = new THREE.Mesh(pool.buckle, goldAccentMat);
    buckle.position.set(0, 0.13, 0.206);
    body.add(buckle);

    // Gilded coin satchel at right hip
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.09), lapelMat);
    satchel.position.set(0.21, 0.11, 0.04);
    satchel.castShadow = true;
    body.add(satchel);
    const satchelClasp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.1), goldAccentMat);
    satchelClasp.position.set(0.21, 0.13, 0.045);
    body.add(satchelClasp);

    // Head + Neat Swept Executive Hair + Expressive Face
    const head = new THREE.Mesh(pool.head, skinMat);
    head.position.y = 0.63;
    head.castShadow = true;
    body.add(head);
    attachFacialDetails(body, pool, skinMat, hairMat, 0.63);

    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hairCrown.position.set(0, 0.655, -0.01);
    hairCrown.castShadow = true;
    body.add(hairCrown);
    const hairSweep = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.12), hairMat);
    hairSweep.position.set(0.02, 0.76, 0.085);
    hairSweep.rotation.z = -0.1;
    body.add(hairSweep);

    // Sleek dark-rimmed executive glasses
    for (const gx of [-0.056, 0.056]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 6, 12), lapelMat);
      frame.position.set(gx, 0.65, 0.168);
      body.add(frame);
    }

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.24, 0.42, 0);
    attachArmDetails(leftArm, pool, suitMat, shirtMat, skinMat);
    body.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.24, 0.42, 0);
    attachArmDetails(rightArm, pool, suitMat, shirtMat, skinMat);
    body.add(rightArm);

    const carryMount = new THREE.Group();
    carryMount.position.set(0.22, 0.28, 0.24);
    carryMount.scale.setScalar(0.76);
    body.add(carryMount);

    // Unified slim Mini-Arcade Executive proportions
    group.scale.set(0.83, 1.15, 0.83);
    return { group, leftLeg, rightLeg, leftArm, rightArm, body, carryMount };
  }

  if (role === 'cashier') {
    // Exclusive Bald Bearded Elder Merchant (never used by customers or delivery workers)
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.56, metalness: 0.03 });
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.78, metalness: 0.02 });
    const vestMat = createTintedFabricMaterial(mats, 0x7c1d32, 0.78, 0.06);
    const sleeveMat = createTintedFabricMaterial(mats, 0xf3ead8, 0.85, 0.02);
    const apronMat = createTintedLeatherMaterial(mats, 0x4e321d, 0.65, 0.08);

    const leftLeg = new THREE.Mesh(pool.leg, mats.darkWood);
    leftLeg.position.set(-0.1, 0.18, 0);
    leftLeg.castShadow = true;
    attachBootDetails(leftLeg, pool, mats.leather);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(pool.leg, mats.darkWood);
    rightLeg.position.set(0.1, 0.18, 0);
    rightLeg.castShadow = true;
    attachBootDetails(rightLeg, pool, mats.leather);
    group.add(rightLeg);

    const body = new THREE.Group();
    body.position.y = 0.36;
    group.add(body);

    const torso = new THREE.Mesh(pool.torso, vestMat);
    torso.position.y = 0.25;
    torso.castShadow = true;
    body.add(torso);

    // Merchant leather coin apron + gold buttons
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.05), apronMat);
    apron.position.set(0, 0.16, 0.185);
    apron.castShadow = true;
    body.add(apron);
    const belt = new THREE.Mesh(pool.belt, mats.leather);
    belt.position.y = 0.16;
    body.add(belt);
    const buckle = new THREE.Mesh(pool.buckle, mats.brass);
    buckle.position.set(0, 0.16, 0.215);
    body.add(buckle);

    // Smooth Bald Head + Silver Side-Tuft Hair + Full Sculpted Elder Beard & Mustache
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), skinMat);
    head.position.y = 0.65;
    head.castShadow = true;
    body.add(head);

    // Silver side & back hair fringe (leaving the top clearly bald!)
    const sideHair = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.036, 7, 14, Math.PI * 1.25),
      beardMat,
    );
    sideHair.rotation.x = Math.PI / 2;
    sideHair.rotation.z = -Math.PI * 0.125;
    sideHair.position.set(0, 0.655, -0.015);
    body.add(sideHair);

    // Full merchant beard + bushy mustache + friendly brows
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.26, 10), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.48, 0.11);
    beard.castShadow = true;
    body.add(beard);
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 4, 8), beardMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 0.58, 0.175);
    body.add(mustache);

    // Brass-rimmed merchant spectacles
    for (const gx of [-0.058, 0.058]) {
      const glassRim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 12), mats.brass);
      glassRim.position.set(gx, 0.66, 0.175);
      body.add(glassRim);
    }

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.245, 0.42, 0);
    attachArmDetails(leftArm, pool, sleeveMat, mats.leather, skinMat);
    body.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.245, 0.42, 0);
    attachArmDetails(rightArm, pool, sleeveMat, mats.leather, skinMat);
    body.add(rightArm);

    const carryMount = new THREE.Group();
    carryMount.position.set(0.22, 0.28, 0.24);
    carryMount.scale.setScalar(0.76);
    body.add(carryMount);

    // Unified slim Mini-Arcade Elder Cashier proportions
    group.scale.set(0.84, 1.14, 0.84);
    return { group, leftLeg, rightLeg, leftArm, rightArm, body, carryMount };
  }

  // Unified Delivery Team Uniform (Employees #2 to #5): Vibrant Green Shirt + Brown Leather Suspenders
  const greenShirtMat = new THREE.MeshStandardMaterial({
    color: 0x2ea85a,
    roughness: 0.72,
    metalness: 0.04,
  });
  const suspenderMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1f,
    roughness: 0.58,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f24,
    roughness: 0.8,
    metalness: 0.03,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc29c, roughness: 0.68, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x432b18, roughness: 0.78, metalness: 0.04 });

  const leftLeg = new THREE.Mesh(pool.leg, pantsMat);
  leftLeg.position.set(-0.1, 0.18, 0);
  leftLeg.castShadow = true;
  attachBootDetails(leftLeg, pool, mats.darkWood);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(pool.leg, pantsMat);
  rightLeg.position.set(0.1, 0.18, 0);
  rightLeg.castShadow = true;
  attachBootDetails(rightLeg, pool, mats.darkWood);
  group.add(rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  const torso = new THREE.Mesh(pool.torso, greenShirtMat);
  torso.position.y = 0.24;
  torso.castShadow = true;
  body.add(torso);

  // Dark trousers waist + leather belt
  const belt = new THREE.Mesh(pool.belt, suspenderMat);
  belt.position.y = 0.12;
  body.add(belt);
  const buckle = new THREE.Mesh(pool.buckle, mats.brass);
  buckle.position.set(0, 0.12, 0.205);
  body.add(buckle);

  // Iconic Brown Leather Suspenders over shoulders (front + back straps + shiny brass buttons!)
  for (const sx of [-0.105, 0.105]) {
    const frontStrap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.37, 0.03), suspenderMat);
    frontStrap.position.set(sx, 0.31, 0.185);
    frontStrap.castShadow = true;
    body.add(frontStrap);

    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.03, 0.39), suspenderMat);
    topStrap.position.set(sx, 0.49, 0);
    body.add(topStrap);

    const backStrap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.37, 0.03), suspenderMat);
    backStrap.position.set(sx, 0.31, -0.185);
    body.add(backStrap);

    const brassButton = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 8), mats.brass);
    brassButton.rotation.x = Math.PI / 2;
    brassButton.position.set(sx, 0.16, 0.204);
    body.add(brassButton);
  }
  // Cross leather brace on back for extra workshop craftsmanship
  const backCross = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.026), suspenderMat);
  backCross.position.set(0, 0.34, -0.195);
  body.add(backCross);

  const head = new THREE.Mesh(pool.head, skinMat);
  head.position.y = 0.63;
  head.castShadow = true;
  body.add(head);
  attachFacialDetails(body, pool, skinMat, hairMat, 0.63);

  // Clean cropped hair + green workshop headband
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.set(0, 0.645, -0.01);
  hairCap.castShadow = true;
  body.add(hairCap);
  const headband = new THREE.Mesh(
    new THREE.CylinderGeometry(0.176, 0.176, 0.038, 12),
    greenShirtMat,
  );
  headband.position.y = 0.68;
  body.add(headband);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.24, 0.42, 0);
  attachArmDetails(leftArm, pool, greenShirtMat, mats.leather, skinMat);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.24, 0.42, 0);
  attachArmDetails(rightArm, pool, greenShirtMat, mats.leather, skinMat);
  body.add(rightArm);

  const carryMount = new THREE.Group();
  carryMount.position.set(0.22, 0.28, 0.24);
  carryMount.rotation.set(0, 0, 0);
  carryMount.scale.setScalar(0.76);
  body.add(carryMount);

  // Unified slim Mini-Arcade Delivery Worker proportions
  group.scale.set(0.83, 1.13, 0.83);
  return { group, leftLeg, rightLeg, leftArm, rightArm, body, carryMount };
}

function createStoneArchSpan(
  span: number,
  pillarH: number,
  mats: ShopMaterials,
  stoneMasonryMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const half = span / 2;
  const shaftStoneSegs: MasonryWallSegment[] = [];

  [-half, half].forEach((px) => {
    // Grounding floor contact AO under each stone archway pillar
    addContactAoBox(g, px, 0.038, 0, 1.0, 1.0, 0, 0.62);

    // Multi-stepped chamfered stone plinth base (broad footing + collar + dado)
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.7), mats.darkStone);
    footing.position.set(px, 0.06, 0);
    footing.castShadow = true;
    footing.receiveShadow = true;
    g.add(footing);

    const plinthCollar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), mats.carvedStone);
    plinthCollar.position.set(px, 0.16, 0);
    plinthCollar.castShadow = true;
    plinthCollar.receiveShadow = true;
    g.add(plinthCollar);

    const plinthDado = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.54), mats.hearthStone);
    plinthDado.position.set(px, 0.26, 0);
    plinthDado.castShadow = true;
    plinthDado.receiveShadow = true;
    g.add(plinthDado);

    // Thicker dressed ashlar column core (0.42 x pillarH x 0.42) clad in 3D coursed stone blocks
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, pillarH, 0.42), mats.mortarBed);
    shaft.position.set(px, 0.32 + pillarH / 2, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    shaftStoneSegs.push(
      { cx: px, cy: 0.32, cz: 0, rotY: 0, length: 0.42, height: pillarH - 0.04, depthOffset: 0.198 },
      { cx: px, cy: 0.32, cz: 0, rotY: Math.PI, length: 0.42, height: pillarH - 0.04, depthOffset: 0.198 },
      { cx: px, cy: 0.32, cz: 0, rotY: Math.PI / 2, length: 0.42, height: pillarH - 0.04, depthOffset: 0.198 },
      { cx: px, cy: 0.32, cz: 0, rotY: -Math.PI / 2, length: 0.42, height: pillarH - 0.04, depthOffset: 0.198 },
    );

    // Detailed 3-tier carved stone capital (astragal necking + flared echinus + molded abacus)
    const capBaseY = 0.32 + pillarH;
    const astragal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), mats.darkStone);
    astragal.position.set(px, capBaseY + 0.02, 0);
    g.add(astragal);

    const echinus = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.56), mats.carvedStone);
    echinus.position.set(px, capBaseY + 0.095, 0);
    echinus.castShadow = true;
    g.add(echinus);

    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.11, 0.64), mats.whiteMarble);
    abacus.position.set(px, capBaseY + 0.195, 0);
    abacus.castShadow = true;
    abacus.receiveShadow = true;
    g.add(abacus);
  });

  buildStoneMasonryInstanced(g, shaftStoneSegs, stoneMasonryMat ?? mats.realStoneBlock, {
    seed: 2819 + Math.round(span * 100),
    palette: [0xf7f2e8, 0xe8e0d2, 0xdad3c7, 0xf0e5d2],
    courseScale: 0.76,
    minProtrusion: 0.024,
    maxProtrusion: 0.042,
    mortarGap: 0.014,
    cornerDarkening: 0.22,
    castShadow: true,
    receiveShadow: true,
  });

  // Smoothly curved dressed stone voussoirs aligned along exact ellipse tangent + sculpted projecting keystone
  const segs = 15;
  const archRx = half - 0.14;
  const archRy = archRx * 0.5;
  const springY = 0.32 + pillarH + 0.22;
  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs;
    const angle = Math.PI * (1 - t);
    const vx = Math.cos(angle) * archRx;
    const vy = springY + Math.sin(angle) * archRy;
    const isKeystone = i === Math.floor(segs / 2);
    // Exact tangent angle of ellipse (archRx * cos(a), archRy * sin(a)) so voussoirs fit flush without stair-stepping
    const tangentRotZ = Math.atan2(-archRy * Math.cos(angle), archRx * Math.sin(angle));

    // Alternating radial stone voussoir depth & tonal contrast for genuine medieval ashlar arch relief
    const altDepth = isKeystone ? 0.58 : i % 2 === 0 ? 0.52 : 0.49;
    const altThick = isKeystone ? 0.42 : i % 2 === 0 ? 0.31 : 0.28;
    const segWidth = isKeystone ? 0.42 : 0.38;
    const vMat = isKeystone ? mats.whiteMarble : i % 2 === 0 ? mats.hearthStone : mats.carvedStone;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(segWidth, altThick, altDepth),
      vMat,
    );
    block.position.set(vx, vy, 0);
    block.rotation.z = tangentRotZ;
    block.castShadow = true;
    block.receiveShadow = true;
    g.add(block);

    if (isKeystone) {
      const keyCrown = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.62), mats.whiteMarble);
      keyCrown.position.set(vx, vy + 0.22, 0);
      keyCrown.castShadow = true;
      g.add(keyCrown);
      const keyBoss = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.62), mats.carvedStone);
      keyBoss.position.set(vx, vy + 0.01, 0);
      g.add(keyBoss);
    }
  }

  // Polychrome medieval stone-and-brick inner soffit arch ring nestled cleanly beneath stone voussoirs
  const innerBrickArch: BrickArchSpec = {
    cx: 0,
    cy: springY - 0.02,
    cz: 0,
    radiusX: Math.max(0.6, archRx - 0.19),
    radiusY: Math.max(0.32, archRy - 0.17),
    archThickness: 0.15,
    depth: 0.45,
    brickCount: 19,
    startAngle: 0.06,
    endAngle: Math.PI - 0.06,
  };
  buildBrickArchInstanced(g, [innerBrickArch], mats.realBrickBlock, {
    seed: 2841 + Math.round(span * 100),
    castShadow: true,
    receiveShadow: true,
  });

  return g;
}

function createClayAmphora(radius: number): THREE.Group {
  const g = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb46241, roughness: 0.78 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.45, radius * 1.9, 9), clayMat);
  body.position.y = radius * 0.95;
  body.castShadow = true;
  g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(radius, 9, 7), clayMat);
  belly.position.y = radius * 1.15;
  belly.scale.y = 1.2;
  g.add(belly);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.5, radius * 0.12, 6, 10), clayMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = radius * 2.0;
  g.add(rim);
  return g;
}

function createWoodenStool(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), mats.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.048;
  shadow.renderOrder = 3;
  g.add(shadow);

  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.22, 0.085, 12), mats.wood);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);
  const seatBevel = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.248, 0.025, 12), mats.darkWood);
  seatBevel.position.y = 0.525;
  g.add(seatBevel);

  const stoolPegs: TimberPegSpec[] = [];
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 + 0.3;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), mats.darkWood);
    leg.position.set(Math.cos(ang) * 0.145, 0.24, Math.sin(ang) * 0.145);
    leg.rotation.z = Math.cos(ang) * 0.14;
    leg.rotation.x = -Math.sin(ang) * 0.14;
    leg.castShadow = true;
    g.add(leg);

    // Mortised leg tenon pins visible on top of stool seat
    stoolPegs.push({
      x: Math.cos(ang) * 0.125,
      y: 0.538,
      z: Math.sin(ang) * 0.125,
      axis: 'y',
      radius: 0.016,
      length: 0.016,
    });

    // Horizontal wooden stretcher rungs tying the 3 splayed legs together
    const nextAng = ((i + 1) * Math.PI * 2) / 3 + 0.3;
    const r = 0.165;
    const x1 = Math.cos(ang) * r;
    const z1 = Math.sin(ang) * r;
    const x2 = Math.cos(nextAng) * r;
    const z2 = Math.sin(nextAng) * r;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const rungLen = Math.hypot(dx, dz);
    const rung = new THREE.Mesh(new THREE.BoxGeometry(rungLen, 0.036, 0.036), mats.darkWood);
    rung.position.set((x1 + x2) * 0.5, 0.17, (z1 + z2) * 0.5);
    rung.rotation.y = -Math.atan2(dz, dx);
    g.add(rung);
  }
  buildTimberPegsInstanced(g, stoolPegs, mats.woodJoineryPeg);
  return g;
}

function createBookshelfWithProps(mats: ShopMaterials, width: number): THREE.Group {
  const g = new THREE.Group();
  const height = 1.65;
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.06), mats.darkWood);
  backPanel.position.set(0, height / 2, -0.17);
  backPanel.castShadow = true;
  backPanel.receiveShadow = true;
  g.add(backPanel);

  [-width / 2 + 0.04, width / 2 - 0.04].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, 0.42), mats.darkWood);
    side.position.set(sx, height / 2, 0.01);
    side.castShadow = true;
    g.add(side);
  });

  buildWoodPlankPanelsInstanced(
    g,
    [
      { cx: 0, cy: height / 2, cz: -0.14, rotY: 0, width: width - 0.12, height: height - 0.08, grainAxis: 'vertical', plankWidth: 0.24, plankThickness: 0.014, gap: 0.01, palette: DARK_TIMBER_PALETTE },
      { cx: -width / 2, cy: height / 2, cz: 0.01, rotY: -Math.PI / 2, width: 0.4, height: height - 0.04, grainAxis: 'vertical', plankWidth: 0.2, plankThickness: 0.014, palette: DARK_TIMBER_PALETTE },
      { cx: width / 2, cy: height / 2, cz: 0.01, rotY: Math.PI / 2, width: 0.4, height: height - 0.04, grainAxis: 'vertical', plankWidth: 0.2, plankThickness: 0.014, palette: DARK_TIMBER_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 2610, castShadow: true, receiveShadow: true },
  );

  const bookColors = [0xa8382b, 0x3b6796, 0x4f7d44, 0xc89a42, 0x6f4b32];
  const shelfYs = [0.06, 0.52, 1.0, 1.56];
  shelfYs.forEach((sy, sIdx) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.06, 0.44), mats.wood);
    plank.position.set(0, sy, 0.02);
    g.add(plank);

    if (sIdx < 3) {
      const bookCount = Math.max(4, Math.floor((width - 0.28) / 0.15));
      for (let b = 0; b < bookCount; b++) {
        const bh = 0.26 + ((b * 7 + sIdx * 3) % 4) * 0.035;
        const bookMat = new THREE.MeshStandardMaterial({
          color: bookColors[(b + sIdx) % bookColors.length],
          roughness: 0.78,
        });
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.095, bh, 0.24), bookMat);
        book.position.set(-width / 2 + 0.18 + b * 0.145, sy + 0.03 + bh / 2, 0.06);
        g.add(book);
      }
    }
  });

  const jar = createClayAmphora(0.14);
  jar.position.set(-width * 0.28, 1.59, 0.03);
  g.add(jar);
  return g;
}

export function createFirstPersonViewmodel(mats: ShopMaterials): FirstPersonViewmodelRig {
  const root = new THREE.Group();
  const gloveMat = createTintedLeatherMaterial(mats, 0x3a2d24, 0.68, 0.06);
  const sleeveMat = createTintedFabricMaterial(mats, 0x69593b, 0.88, 0.03);

  const buildHand = (side: -1 | 1): THREE.Group => {
    const hand = new THREE.Group();
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.16, 8), sleeveMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.02, 0.09);
    hand.add(cuff);

    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.09, 8), mats.leather);
    bracer.rotation.x = Math.PI / 2;
    bracer.position.set(0, -0.01, 0.01);
    hand.add(bracer);

    const ironTrim = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.036, 0.055), mats.iron);
    ironTrim.position.set(0, 0.028, 0.0);
    hand.add(ironTrim);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.056, 0.095), gloveMat);
    palm.position.set(0, 0, -0.055);
    hand.add(palm);

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.058), gloveMat);
    thumb.position.set(-side * 0.044, 0.014, -0.068);
    thumb.rotation.y = side * 0.42;
    hand.add(thumb);

    for (let f = 0; f < 3; f++) {
      const finger = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.055), gloveMat);
      finger.position.set((f - 1) * 0.024, 0.008, -0.112);
      finger.rotation.x = 0.48;
      hand.add(finger);
    }
    return hand;
  };

  const leftHand = buildHand(-1);
  leftHand.position.set(-0.19, -0.28, -0.44);
  leftHand.rotation.set(0.08, 0.28, -0.22);
  root.add(leftHand);

  const rightHand = buildHand(1);
  rightHand.position.set(0.19, -0.28, -0.44);
  rightHand.rotation.set(0.08, -0.28, 0.22);
  root.add(rightHand);

  const hammerGroup = new THREE.Group();
  hammerGroup.position.set(-0.02, 0.02, -0.06);
  hammerGroup.rotation.set(-0.62, 0.12, -0.15);
  const hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.36, 8), mats.wood);
  hShaft.position.y = 0.12;
  hammerGroup.add(hShaft);
  const hCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8), mats.brass);
  hCollar.position.y = 0.25;
  hammerGroup.add(hCollar);
  const hHead = new THREE.Mesh(createBeveledBoxGeometry(0.088, 0.082, 0.175, 0.012), mats.honedSteel);
  hHead.position.y = 0.295;
  hammerGroup.add(hHead);
  hammerGroup.visible = false;
  rightHand.add(hammerGroup);

  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(-0.07, -0.18, -0.49);
  carryAnchor.rotation.set(0.24, 0.14, -Math.PI / 2 + 0.16);
  carryAnchor.scale.setScalar(0.38);
  carryAnchor.visible = false;
  root.add(carryAnchor);

  return { root, leftHand, rightHand, hammerGroup, carryAnchor };
}
