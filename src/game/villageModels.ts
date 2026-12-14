import * as THREE from 'three';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import { createSereneGrassTexture } from './unifiedCounterModels';
import { ShopMaterials } from './weaponModels';

export interface VillageHouseSpec {
  id: string;
  labelAr: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  stories: 1 | 2;
  roofTone: 'terracotta' | 'warm_brown' | 'crimson_tile';
  hasGableDormer: boolean;
  hasPorchAwning: boolean;
  hasSideAnnex: boolean;
  rotY: number;
}

/**
 * Curated limited expansion around Shop #1 & the Royal Portal Plaza (5 distinct houses).
 * Strictly outside Hall 1, Hall 2 expansion footprint, HR Room, Army Drive-Thru road,
 * customer walkways, and the Royal Portal Plaza itself.
 */
export const WORLD1_VILLAGE_HOUSES: readonly VillageHouseSpec[] = [
  {
    id: 'house_ne_craftsman',
    labelAr: 'بيت الحرفي الشمالي الشرقي',
    x: 29.8,
    z: -6.4,
    width: 4.8,
    depth: 3.8,
    height: 2.6,
    stories: 1,
    roofTone: 'terracotta',
    hasGableDormer: true,
    hasPorchAwning: true,
    hasSideAnnex: false,
    rotY: -Math.PI * 0.42,
  },
  {
    id: 'house_east_merchant',
    labelAr: 'منزل التاجر الشرقي (طابقان)',
    x: 33.4,
    z: 5.8,
    width: 5.4,
    depth: 4.4,
    height: 2.75,
    stories: 2,
    roofTone: 'warm_brown',
    hasGableDormer: true,
    hasPorchAwning: false,
    hasSideAnnex: true,
    rotY: -Math.PI * 0.52,
  },
  {
    id: 'house_se_bakery',
    labelAr: 'كوخ الخباز الجنوبي الشرقي',
    x: 25.8,
    z: 20.6,
    width: 4.6,
    depth: 3.6,
    height: 2.45,
    stories: 1,
    roofTone: 'crimson_tile',
    hasGableDormer: false,
    hasPorchAwning: true,
    hasSideAnnex: false,
    rotY: Math.PI,
  },
  {
    id: 'house_south_inn',
    labelAr: 'نُزل القرية الجنوبي (طابقان)',
    x: 11.4,
    z: 21.4,
    width: 5.8,
    depth: 4.1,
    height: 2.65,
    stories: 2,
    roofTone: 'terracotta',
    hasGableDormer: true,
    hasPorchAwning: false,
    hasSideAnnex: true,
    rotY: Math.PI,
  },
  {
    id: 'house_north_watchman',
    labelAr: 'منزل الحارس الشمالي',
    x: 13.8,
    z: -16.8,
    width: 5.0,
    depth: 3.9,
    height: 2.55,
    stories: 1,
    roofTone: 'warm_brown',
    hasGableDormer: false,
    hasPorchAwning: false,
    hasSideAnnex: true,
    rotY: 0.08,
  },
] as const;

function createMedievalHouse(
  mats: ShopMaterials,
  opts: {
    width: number;
    depth: number;
    height: number;
    roofMat: THREE.Material;
    trimMat: THREE.Material;
    rotY?: number;
    stories?: 1 | 2;
    hasGableDormer?: boolean;
    hasPorchAwning?: boolean;
    hasSideAnnex?: boolean;
  },
): THREE.Group {
  const g = new THREE.Group();
  const {
    width,
    depth,
    height,
    roofMat,
    trimMat,
    rotY = 0,
    stories = 1,
    hasGableDormer = false,
  } = opts;

  // Heavy beveled stone plinth foundation
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.35, 0.56, depth + 0.35),
    mats.wall,
  );
  plinth.position.y = 0.28;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // First story warm stucco plaster walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mats.plaster);
  body.position.y = 0.56 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  let topWallY = 0.56 + height;
  let upperWidth = width;
  let upperDepth = depth;

  // Optional 2nd story overhanging Tudor jetty
  if (stories === 2) {
    upperWidth = width + 0.42;
    upperDepth = depth + 0.42;
    const upperH = height * 0.78;
    const jettySupport = new THREE.Mesh(
      new THREE.BoxGeometry(upperWidth + 0.14, 0.18, upperDepth + 0.14),
      trimMat,
    );
    jettySupport.position.y = topWallY + 0.04;
    jettySupport.castShadow = true;
    g.add(jettySupport);

    const upperBody = new THREE.Mesh(
      new THREE.BoxGeometry(upperWidth, upperH, upperDepth),
      mats.plaster,
    );
    upperBody.position.y = topWallY + 0.1 + upperH / 2;
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    g.add(upperBody);

    // Upper corner timber studs
    [
      [-upperWidth / 2, -upperDepth / 2],
      [upperWidth / 2, -upperDepth / 2],
      [-upperWidth / 2, upperDepth / 2],
      [upperWidth / 2, upperDepth / 2],
    ].forEach(([bx, bz]) => {
      const uPost = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, upperH + 0.1, 0.18),
        mats.darkWood,
      );
      uPost.position.set(bx, topWallY + 0.1 + upperH / 2, bz);
      uPost.castShadow = true;
      g.add(uPost);
    });

    topWallY += 0.1 + upperH;
  }

  // Rich Tudor Half-Timber Framing (Corner posts, mid studs, belt beams & diagonal X-bracing)
  const beamThick = 0.18;
  [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [-width / 2, depth / 2],
    [width / 2, depth / 2],
    [0, -depth / 2],
    [0, depth / 2],
  ].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(beamThick, height + 0.1, beamThick),
      mats.darkWood,
    );
    post.position.set(bx, 0.56 + height / 2, bz);
    post.castShadow = true;
    g.add(post);
  });

  [0.56 + height * 0.5, 0.56 + height - 0.08].forEach((by) => {
    const beltBeam = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.18, 0.16, depth + 0.18),
      mats.darkWood,
    );
    beltBeam.position.y = by;
    g.add(beltBeam);
  });

  // Diagonal timber braces on front & back upper half-timber bays
  const braceLen = Math.hypot(width * 0.42, height * 0.44);
  const braceAngle = Math.atan2(height * 0.44, width * 0.42);
  [-1, 1].forEach((sideZ) => {
    [-1, 1].forEach((sideX) => {
      const brace = new THREE.Mesh(
        new THREE.BoxGeometry(braceLen, 0.12, 0.1),
        mats.darkWood,
      );
      brace.position.set(
        sideX * width * 0.25,
        0.56 + height * 0.74,
        sideZ * (depth / 2 + 0.02),
      );
      brace.rotation.z = sideX * braceAngle;
      g.add(brace);
    });
  });

  // Overhanging Pitched Shingle Roof + Gable Timber Vergeboards
  const roofH = stories === 2 ? 2.15 : 1.95;
  const roofHalfSpan = upperDepth / 2 + 0.48;
  const slopeLen = Math.hypot(roofHalfSpan, roofH);
  const slopeAngle = Math.atan2(roofH, roofHalfSpan);

  const slopeFront = new THREE.Mesh(
    new THREE.BoxGeometry(upperWidth + 0.72, 0.2, slopeLen),
    roofMat,
  );
  slopeFront.position.set(0, topWallY + roofH * 0.46, roofHalfSpan * 0.48);
  slopeFront.rotation.x = slopeAngle;
  slopeFront.castShadow = true;
  slopeFront.receiveShadow = true;
  g.add(slopeFront);

  const slopeBack = new THREE.Mesh(
    new THREE.BoxGeometry(upperWidth + 0.72, 0.2, slopeLen),
    roofMat,
  );
  slopeBack.position.set(0, topWallY + roofH * 0.46, -roofHalfSpan * 0.48);
  slopeBack.rotation.x = -slopeAngle;
  slopeBack.castShadow = true;
  slopeBack.receiveShadow = true;
  g.add(slopeBack);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(upperWidth + 0.78, 0.24, 0.26), trimMat);
  ridge.position.y = topWallY + roofH * 0.94;
  g.add(ridge);

  if (hasGableDormer) {
    const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.1), mats.plaster);
    dormer.position.set(0, topWallY + roofH * 0.44, roofHalfSpan * 0.42);
    dormer.castShadow = true;
    g.add(dormer);
    const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.72, 4), roofMat);
    dormerRoof.rotation.y = Math.PI / 4;
    dormerRoof.position.set(0, topWallY + roofH * 0.44 + 0.75, roofHalfSpan * 0.42);
    dormerRoof.castShadow = true;
    g.add(dormerRoof);
  }

  // Masonry Stone Chimney with stepped cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.85, 0.68), mats.wall);
  chimney.position.set(upperWidth * 0.28, topWallY + 1.25, -upperDepth * 0.18);
  chimney.castShadow = true;
  g.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.84), mats.hearthStone);
  chimneyCap.position.set(upperWidth * 0.28, topWallY + 2.2, -upperDepth * 0.18);
  g.add(chimneyCap);

  // Arched Heavy Timber Door with warm brown wooden surround & glowing timber-framed windows
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 1.72, 0.16),
    mats.darkWood,
  );
  doorFrame.position.set(0, 0.56 + 0.86, depth / 2 + 0.03);
  g.add(doorFrame);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.54, 0.16), mats.wood);
  door.position.set(0, 0.56 + 0.78, depth / 2 + 0.06);
  g.add(door);
  const doorBand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.18), mats.iron);
  doorBand.position.set(0, 0.56 + 1.1, depth / 2 + 0.07);
  g.add(doorBand);

  if (opts.hasPorchAwning) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.82), roofMat);
    awning.position.set(0, 0.56 + 1.92, depth / 2 + 0.42);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    g.add(awning);
    [-0.64, 0.64].forEach((px) => {
      const porchPost = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.72, 0.11), mats.darkWood);
      porchPost.position.set(px, 0.56 + 0.86, depth / 2 + 0.72);
      porchPost.castShadow = true;
      g.add(porchPost);
    });
  }

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xffa834,
    emissiveIntensity: 0.82,
    roughness: 0.28,
  });
  [-width * 0.29, width * 0.29].forEach((wx) => {
    const winSurround = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.12), mats.darkWood);
    winSurround.position.set(wx, 0.56 + height * 0.68, depth / 2 + 0.03);
    g.add(winSurround);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.12), winMat);
    win.position.set(wx, 0.56 + height * 0.68, depth / 2 + 0.06);
    g.add(win);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.18), mats.wood);
    sill.position.set(wx, 0.56 + height * 0.68 - 0.38, depth / 2 + 0.08);
    g.add(sill);

    if (stories === 2) {
      const uSurround = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.12), mats.darkWood);
      uSurround.position.set(wx, topWallY - height * 0.36, upperDepth / 2 + 0.03);
      g.add(uSurround);

      const uWin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.12), winMat);
      uWin.position.set(wx, topWallY - height * 0.36, upperDepth / 2 + 0.06);
      g.add(uWin);
    }
  });

  // Side glowing window for visual warmth from angled isometric camera
  const sideWinSurround = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.72), mats.darkWood);
  sideWinSurround.position.set(-width / 2 - 0.03, 0.56 + height * 0.65, 0);
  g.add(sideWinSurround);
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.56), winMat);
  sideWin.position.set(-width / 2 - 0.06, 0.56 + height * 0.65, 0);
  g.add(sideWin);

  // Optional side annex wing to break up box silhouettes across houses
  if (opts.hasSideAnnex) {
    const annexW = 1.65;
    const annexH = height * 0.72;
    const annexD = depth * 0.66;
    const annexBase = new THREE.Mesh(
      new THREE.BoxGeometry(annexW + 0.16, 0.42, annexD + 0.16),
      mats.wall,
    );
    annexBase.position.set(width / 2 + annexW / 2 - 0.06, 0.21, -depth * 0.1);
    annexBase.castShadow = true;
    annexBase.receiveShadow = true;
    g.add(annexBase);

    const annexBody = new THREE.Mesh(
      new THREE.BoxGeometry(annexW, annexH, annexD),
      mats.plaster,
    );
    annexBody.position.set(width / 2 + annexW / 2 - 0.06, 0.42 + annexH / 2, -depth * 0.1);
    annexBody.castShadow = true;
    annexBody.receiveShadow = true;
    g.add(annexBody);

    const annexRoof = new THREE.Mesh(
      new THREE.BoxGeometry(annexW + 0.42, 0.18, annexD + 0.46),
      roofMat,
    );
    annexRoof.position.set(width / 2 + annexW / 2, 0.42 + annexH + 0.24, -depth * 0.1);
    annexRoof.rotation.z = -0.32;
    annexRoof.castShadow = true;
    g.add(annexRoof);
  }

  g.rotation.y = rotY;
  return g;
}

function createMarketStall(
  mats: ShopMaterials,
  awningMat: THREE.Material,
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.9, 1.35), mats.wood);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.12, 1.5), mats.darkWood);
  counterTop.position.y = 0.94;
  g.add(counterTop);

  [
    [-1.25, -0.58],
    [1.25, -0.58],
    [-1.25, 0.58],
    [1.25, 0.58],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 0.14), mats.darkWood);
    post.position.set(px, 1.76, pz);
    post.castShadow = true;
    g.add(post);
  });

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 1.7), awningMat);
  canopy.position.set(0, 2.58, 0.05);
  canopy.rotation.x = 0.18;
  canopy.castShadow = true;
  g.add(canopy);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 1.72), mats.plaster);
  stripe.position.set(0, 2.59, 0.05);
  stripe.rotation.x = 0.18;
  g.add(stripe);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.52), mats.wood);
  crate.position.set(-0.68, 1.2, 0);
  g.add(crate);
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mats.plaster);
  sack.scale.set(1, 0.8, 0.9);
  sack.position.set(0.45, 1.18, 0.08);
  g.add(sack);

  g.rotation.y = rotY;
  return g;
}

function createSupplyCart(mats: ShopMaterials, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.28), mats.wood);
  bed.position.y = 0.55;
  bed.castShadow = true;
  g.add(bed);

  const railL = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.44, 0.11), mats.darkWood);
  railL.position.set(0, 0.85, -0.58);
  g.add(railL);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.44, 0.11), mats.darkWood);
  railR.position.set(0, 0.85, 0.58);
  g.add(railR);

  [
    [-0.65, -0.7],
    [0.65, -0.7],
    [-0.65, 0.7],
    [0.65, 0.7],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.13, 12), mats.darkWood);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.38, wz);
    wheel.castShadow = true;
    g.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 6, 14), mats.iron);
    rim.position.set(wx, 0.38, wz);
    g.add(rim);
  });

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.6, 0.76), mats.wood);
  cargo.position.set(-0.35, 0.94, 0);
  cargo.castShadow = true;
  g.add(cargo);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.68, 10), mats.darkWood);
  barrel.position.set(0.45, 0.98, 0.05);
  barrel.castShadow = true;
  g.add(barrel);

  g.rotation.y = rotY;
  return g;
}

function createVillageWell(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.12, 0.78, 10), mats.wall);
  base.position.y = 0.39;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const water = new THREE.Mesh(new THREE.CircleGeometry(0.76, 12), mats.water);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.72;
  g.add(water);

  [-0.82, 0.82].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), mats.darkWood);
    post.position.set(px, 1.42, 0);
    g.add(post);
  });

  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 1.2), mats.roofTerracotta);
  roofL.position.set(0, 2.3, 0.36);
  roofL.rotation.x = 0.55;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 1.2), mats.roofTerracotta);
  roofR.position.set(0, 2.3, -0.36);
  roofR.rotation.x = -0.55;
  roofR.castShadow = true;
  g.add(roofR);
  return g;
}

function createVillageLanternPost(mats: ShopMaterials, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.44), mats.hearthStone);
  plinth.position.y = 0.17;
  plinth.castShadow = true;
  g.add(plinth);

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.65, 0.16), mats.darkWood);
  post.position.y = 1.62;
  post.castShadow = true;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.12), mats.darkWood);
  arm.position.set(0.28, 2.78, 0);
  arm.castShadow = true;
  g.add(arm);

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.09, 0.09), mats.darkWood);
  brace.position.set(0.18, 2.58, 0);
  brace.rotation.z = Math.PI / 4;
  g.add(brace);

  const lanternCage = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), mats.iron);
  lanternCage.position.set(0.55, 2.52, 0);
  g.add(lanternCage);

  const lanternCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.22, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0xffe29a,
      emissive: 0xff9d2e,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }),
  );
  lanternCore.position.set(0.55, 2.52, 0);
  g.add(lanternCore);

  g.rotation.y = rotY;
  return g;
}

function createTownGateArchway(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  [-2.5, 2.5].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.2, 1.55), mats.hearthStone);
    pier.position.set(px, 2.1, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.1, 1.65), mats.wall);
  lintel.position.set(0, 4.55, 0);
  lintel.castShadow = true;
  g.add(lintel);

  for (let c = -3; c <= 3; c++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 1.5), mats.hearthStone);
    merlon.position.set(c * 0.92, 5.36, 0);
    merlon.castShadow = true;
    g.add(merlon);
  }

  // Heraldic Guild Banners hanging on gate piers
  [-2.45, 2.45].forEach((bx, idx) => {
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.65, 0.06),
      idx === 0 ? mats.crimson : mats.cobalt,
    );
    banner.position.set(bx, 2.65, -0.82);
    banner.castShadow = true;
    g.add(banner);

    const goldBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.1), mats.brass);
    goldBar.position.set(bx, 3.5, -0.82);
    g.add(goldBar);
  });

  return g;
}

function createStylizedTree(
  mats: ShopMaterials,
  scale: number,
  kind: 'oak' | 'pine' | 'cypress',
): THREE.Group {
  const tree = new THREE.Group();
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.45, 7), mats.darkWood);
  trunk.position.y = 0.72;
  trunk.castShadow = true;
  tree.add(trunk);

  if (kind === 'pine') {
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.65, 7), mats.foliage);
    t1.position.y = 1.85;
    t1.castShadow = true;
    tree.add(t1);
    const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.84, 1.35, 7), mats.foliageLight);
    t2.position.y = 2.75;
    t2.castShadow = true;
    tree.add(t2);
  } else if (kind === 'cypress') {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.45, 7), mats.foliage);
    c1.position.y = 2.25;
    c1.castShadow = true;
    tree.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.55, 7), mats.foliageLight);
    c2.position.y = 3.15;
    c2.castShadow = true;
    tree.add(c2);
  } else {
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 1), mats.foliage);
    c1.position.set(0, 1.95, 0);
    c1.castShadow = true;
    tree.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), mats.foliageLight);
    c2.position.set(0.45, 2.35, 0.25);
    c2.castShadow = true;
    tree.add(c2);
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), mats.foliageLight);
    c3.position.set(-0.48, 2.15, -0.2);
    c3.castShadow = true;
    tree.add(c3);
  }
  return tree;
}

function addWoodenFenceRun(
  root: THREE.Group,
  mats: ShopMaterials,
  startX: number,
  endX: number,
  z: number,
) {
  const posts = Math.max(2, Math.round(Math.abs(endX - startX) / 1.8) + 1);
  for (let i = 0; i < posts; i++) {
    const px = startX + ((endX - startX) * i) / (posts - 1);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), mats.darkWood);
    post.position.set(px, 0.42, z);
    post.castShadow = true;
    root.add(post);
  }
  const len = Math.abs(endX - startX);
  const cx = (startX + endX) / 2;
  [0.34, 0.68].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.08), mats.wood);
    rail.position.set(cx, ry, z);
    rail.castShadow = true;
    root.add(rail);
  });
}

function addNaturalRockOutcropsInstanced(
  root: THREE.Group,
  mats: ShopMaterials,
  westPreGroup?: THREE.Group,
) {
  const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const placements: Array<{ x: number; z: number; sx: number; sy: number; sz: number; rotY: number }> = [
    { x: -14.2, z: 9.6, sx: 1.25, sy: 0.78, sz: 1.05, rotY: 0.4 },
    { x: -13.6, z: 9.9, sx: 0.72, sy: 0.55, sz: 0.68, rotY: 1.1 },
    { x: 11.8, z: 9.4, sx: 1.3, sy: 0.82, sz: 1.1, rotY: 2.1 },
    { x: 12.4, z: 9.65, sx: 0.78, sy: 0.58, sz: 0.74, rotY: 0.8 },
    { x: -14.6, z: 4.5, sx: 1.45, sy: 0.92, sz: 1.2, rotY: 1.7 },
    { x: -14.4, z: -6.2, sx: 1.35, sy: 0.85, sz: 1.15, rotY: 0.3 },
    { x: 14.2, z: -5.8, sx: 1.4, sy: 0.88, sz: 1.18, rotY: 2.6 },
    { x: 13.8, z: 5.1, sx: 1.22, sy: 0.76, sz: 1.04, rotY: 1.4 },
    { x: -9.8, z: 18.2, sx: 1.35, sy: 0.85, sz: 1.12, rotY: 0.9 },
    { x: 9.8, z: 18.2, sx: 1.3, sy: 0.8, sz: 1.08, rotY: 2.3 },
    { x: -4.2, z: -14.2, sx: 1.5, sy: 0.95, sz: 1.25, rotY: 1.9 },
    { x: 4.6, z: -14.4, sx: 1.42, sy: 0.88, sz: 1.18, rotY: 0.5 },
  ];

  const mainPlacements = placements.filter((p) => !(p.x < -13.0 && p.x > -34.0 && p.z > -13.2 && p.z < 9.5));
  const westPlacements = placements.filter((p) => p.x < -13.0 && p.x > -34.0 && p.z > -13.2 && p.z < 9.5);

  const buildBatch = (target: THREE.Group, items: typeof placements) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(rockGeo, mats.hearthStone, items.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    items.forEach((p, idx) => {
      dummy.position.set(p.x, p.sy * 0.22 - 0.04, p.z);
      dummy.rotation.set(0.08 * ((idx % 3) - 1), p.rotY, 0.06 * ((idx % 2) - 0.5));
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      tint.setHex(idx % 2 === 0 ? 0x8f897f : 0x777168);
      inst.setColorAt(idx, tint);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    target.add(inst);
  };

  buildBatch(root, mainPlacements);
  buildBatch(westPreGroup ?? root, westPlacements);
}

function addStylizedGrassTufts(
  root: THREE.Group,
  mats: ShopMaterials,
  westPreGroup?: THREE.Group,
) {
  const bladeGeo = new THREE.ConeGeometry(0.16, 0.62, 4);
  const clusters: Array<[number, number]> = [
    [-14.6, 8.6],
    [-13.8, 9.6],
    [-14.8, 6.2],
    [-14.8, 2.4],
    [-14.8, -3.5],
    [-14.4, -7.8],
    [12.4, -5.5],
    [12.8, -1.5],
    [12.4, 3.2],
    [12.0, 6.4],
    [11.4, 9.4],
    [-9.6, 14.4],
    [9.8, 14.6],
    [-3.8, 14.4],
    [3.8, 14.4],
    [-14.5, 14.8],
    [14.5, 14.8],
    [-6.2, 19.2],
    [6.2, 19.2],
  ];

  const isInsideHall2 = ([cx, cz]: [number, number]) =>
    cx < -13.0 && cx > -34.0 && cz > -16.2 && cz < 9.5;
  const mainClusters = clusters.filter((c) => !isInsideHall2(c));
  const westClusters = clusters.filter((c) => isInsideHall2(c));

  const buildBatch = (target: THREE.Group, list: Array<[number, number]>) => {
    if (list.length === 0) return;
    const bladesPerCluster = 10;
    const total = list.length * bladesPerCluster;
    const inst = new THREE.InstancedMesh(bladeGeo, mats.foliageLight, total);
    inst.castShadow = true;
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    let idx = 0;

    list.forEach(([cx, cz], cIdx) => {
      for (let b = 0; b < bladesPerCluster; b++) {
        const angle = (cIdx * 7 + b * 2.3) % 6.28;
        const radius = (b % 3) * 0.28 + 0.18;
        const bx = cx + Math.cos(angle) * radius;
        const bz = cz + Math.sin(angle) * radius;
        const hScale = 0.72 + ((cIdx + b) % 4) * 0.22;
        dummy.position.set(bx, 0.22 * hScale - 0.04, bz);
        dummy.rotation.set(
          ((b % 3) - 1) * 0.16,
          angle,
          (((cIdx + b) % 3) - 1) * 0.14,
        );
        dummy.scale.set(0.85, hScale, 0.85);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        tint.setHex(b % 2 === 0 ? 0x5c9c3c : 0x437c2d);
        inst.setColorAt(idx, tint);
        idx++;
      }
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    target.add(inst);
  };

  buildBatch(root, mainClusters);
  buildBatch(westPreGroup ?? root, westClusters);
}

function addLowStoneBoundaryWall(
  root: THREE.Group,
  stoneMat: THREE.Material,
  capMat: THREE.Material,
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
): void {
  const dx = endX - startX;
  const dz = endZ - startZ;
  const len = Math.hypot(dx, dz);
  if (len < 0.8) return;
  const angle = Math.atan2(dx, dz);
  const midX = (startX + endX) * 0.5;
  const midZ = (startZ + endZ) * 0.5;

  const g = new THREE.Group();
  g.position.set(midX, 0, midZ);
  g.rotation.y = angle;

  const wallBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.84, len), stoneMat);
  wallBody.position.y = 0.42;
  wallBody.castShadow = true;
  wallBody.receiveShadow = true;
  g.add(wallBody);

  const wallCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, len + 0.1), capMat);
  wallCap.position.y = 0.9;
  wallCap.castShadow = true;
  g.add(wallCap);

  const pierCount = Math.max(2, Math.round(len / 4.2) + 1);
  for (let i = 0; i < pierCount; i++) {
    const t = i / (pierCount - 1) - 0.5;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.12, 0.68), stoneMat);
    pier.position.set(0, 0.56, t * len);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);

    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.78), capMat);
    pierCap.position.set(0, 1.18, t * len);
    g.add(pierCap);
  }

  root.add(g);
}

function addCrateAndBarrelCluster(
  root: THREE.Group,
  mats: ShopMaterials,
  x: number,
  z: number,
  rotY = 0,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const crateA = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.72), mats.wood);
  crateA.position.set(-0.36, 0.34, 0.08);
  crateA.castShadow = true;
  crateA.receiveShadow = true;
  g.add(crateA);

  const crateTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), mats.darkWood);
  crateTrim.position.set(-0.36, 0.64, 0.08);
  g.add(crateTrim);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.82, 10), mats.darkWood);
  barrel.position.set(0.38, 0.41, -0.06);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  g.add(barrel);

  const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.08, 10), mats.iron);
  hoop.position.set(0.38, 0.58, -0.06);
  g.add(hoop);

  const smallCrate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.48), mats.wood);
  smallCrate.position.set(-0.26, 0.9, 0.04);
  smallCrate.rotation.y = 0.28;
  smallCrate.castShadow = true;
  g.add(smallCrate);

  root.add(g);
}

export function buildMedievalVillageSurroundings(
  root: THREE.Group,
  mats: ShopMaterials,
): { hall2PreExpansionProps: THREE.Group } {
  const hall2PreExpansionProps = new THREE.Group();
  hall2PreExpansionProps.name = 'hall2_pre_expansion_props';
  hall2PreExpansionProps.userData.dynamic = true;
  root.add(hall2PreExpansionProps);

  // 1. Serene, Clean Medium-Green Exterior Lawn (#72B452) framing the entire shop cleanly
  const sereneGrassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createSereneGrassTexture(26, 20),
    roughness: 0.94,
    metalness: 0.0,
  });
  const grassGround = new THREE.Mesh(new THREE.PlaneGeometry(170, 134), sereneGrassMat);
  grassGround.rotation.x = -Math.PI / 2;
  grassGround.position.set(6, -0.06, 0);
  grassGround.receiveShadow = true;
  root.add(grassGround);

  // 2. Cobblestone Entrance Apron, Main Village Street & Royal Portal Stone Avenue
  const entX = SHOP_LAYOUT.entrance.centerX;
  const frontZ = SHOP_LAYOUT.walls.frontZ;

  const entryApron = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.055, 3.6), mats.cobble);
  entryApron.position.set(entX, -0.028, frontZ + 1.85);
  entryApron.receiveShadow = true;
  root.add(entryApron);

  // Front village stone promenade running past Shop #1 toward the Royal Portal Avenue
  const mainStreet = new THREE.Mesh(new THREE.BoxGeometry(96.0, 0.05, 4.4), mats.cobble);
  mainStreet.position.set(7.0, -0.032, frontZ + 5.2);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

  // Subtle light-stone curbs framing the main village street cleanly
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.86,
    metalness: 0.02,
  });
  const sandstoneSlabMat = new THREE.MeshStandardMaterial({
    color: 0xe8dcc4,
    roughness: 0.82,
    metalness: 0.04,
  });

  const southCurb = new THREE.Mesh(new THREE.BoxGeometry(96.0, 0.08, 0.24), curbMat);
  southCurb.position.set(7.0, -0.01, frontZ + 7.45);
  southCurb.receiveShadow = true;
  root.add(southCurb);

  // Dedicated Paved Royal Stone Avenue & Plaza connecting main street to the Royal Portal Gate (X=24.4, Z=6.8)
  const portalPlazaBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.058, 9.2), mats.cobble);
  portalPlazaBase.position.set(24.4, -0.026, 9.1);
  portalPlazaBase.receiveShadow = true;
  root.add(portalPlazaBase);

  // Dressed sandstone central ceremonial walkway runner leading up to the Royal Portal steps
  const royalRunner = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.068, 5.2), sandstoneSlabMat);
  royalRunner.position.set(24.4, -0.02, 11.4);
  royalRunner.receiveShadow = true;
  root.add(royalRunner);

  // Instanced cream-sandstone border curb blocks flanking the Royal Portal Avenue (1 draw call)
  const curbBlockGeo = new THREE.BoxGeometry(0.32, 0.14, 0.92);
  const curbCoords: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const cz = 5.4 + i * 1.12;
    curbCoords.push([20.25, cz]);
    curbCoords.push([28.55, cz]);
  }
  const plazaCurbs = new THREE.InstancedMesh(curbBlockGeo, curbMat, curbCoords.length);
  plazaCurbs.receiveShadow = true;
  plazaCurbs.castShadow = true;
  const curbDummy = new THREE.Object3D();
  curbCoords.forEach(([cx, cz], idx) => {
    curbDummy.position.set(cx, 0.04, cz);
    curbDummy.updateMatrix();
    plazaCurbs.setMatrixAt(idx, curbDummy.matrix);
  });
  plazaCurbs.instanceMatrix.needsUpdate = true;
  root.add(plazaCurbs);

  // Street Lantern Posts flanking the entrance promenade, street corners & Royal Portal Avenue
  const lanternCoords: Array<{ x: number; z: number; rotY: number }> = [
    { x: entX - 2.35, z: frontZ + 2.6, rotY: 0 },
    { x: entX + 2.35, z: frontZ + 2.6, rotY: Math.PI },
    { x: -10.8, z: frontZ + 2.6, rotY: 0 },
    { x: 18.8, z: frontZ + 2.6, rotY: Math.PI },
    // Royal Portal Avenue flanking lanterns
    { x: 20.5, z: 10.6, rotY: 0 },
    { x: 28.3, z: 10.6, rotY: Math.PI },
    { x: 20.5, z: 16.0, rotY: 0 },
    { x: 28.3, z: 16.0, rotY: Math.PI },
  ];
  lanternCoords.forEach((lp) => {
    const post = createVillageLanternPost(mats, lp.rotY);
    post.position.set(lp.x, -0.02, lp.z);
    root.add(post);
  });

  // 3. Limited World 1 Perimeter Village Expansion: 5 Distinct Stylized Low-Poly Medieval Houses
  const roofWarmBrownMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a2b,
    roughness: 0.78,
    metalness: 0.04,
  });
  const roofCrimsonTileMat = new THREE.MeshStandardMaterial({
    color: 0xa63a2a,
    roughness: 0.74,
    metalness: 0.05,
  });
  const roofMap = {
    terracotta: mats.roofTerracotta,
    warm_brown: roofWarmBrownMat,
    crimson_tile: roofCrimsonTileMat,
  } as const;

  WORLD1_VILLAGE_HOUSES.forEach((spec) => {
    const house = createMedievalHouse(mats, {
      width: spec.width,
      depth: spec.depth,
      height: spec.height,
      roofMat: roofMap[spec.roofTone],
      trimMat: mats.darkWood,
      rotY: spec.rotY,
      stories: spec.stories,
      hasGableDormer: spec.hasGableDormer,
      hasPorchAwning: spec.hasPorchAwning,
      hasSideAnnex: spec.hasSideAnnex,
    });
    house.name = spec.id;
    house.position.set(spec.x, -0.04, spec.z);
    root.add(house);
  });

  // 4. Low Stone Perimeter Boundary Walls defining the hamlet edges (keeping all paths wide open)
  addLowStoneBoundaryWall(root, mats.wall, curbMat, 20.4, 3.6, 28.4, 3.6); // behind Royal Portal Plaza
  addLowStoneBoundaryWall(root, mats.wall, curbMat, 29.2, 12.2, 35.8, 12.2); // east garden border
  addLowStoneBoundaryWall(root, mats.wall, curbMat, 16.6, 17.6, 22.2, 17.6); // south street garden divider
  addLowStoneBoundaryWall(root, mats.wall, curbMat, 2.2, 17.6, 7.2, 17.6); // south-west garden border
  addLowStoneBoundaryWall(root, mats.wall, curbMat, 19.6, -13.2, 26.8, -13.2); // north-east perimeter border

  // 5. Tasteful Crates & Barrels tucked beside houses and village wall corners (off all walkways)
  addCrateAndBarrelCluster(root, mats, 26.6, -4.6, 0.35);
  addCrateAndBarrelCluster(root, mats, 29.9, 8.6, -0.45);
  addCrateAndBarrelCluster(root, mats, 22.5, 18.8, 0.2);
  addCrateAndBarrelCluster(root, mats, 15.2, 18.9, -0.3);
  addCrateAndBarrelCluster(root, mats, 18.2, -13.6, 0.15);

  // 6. Pre-Expansion Left-Side Lawn Props (cleanly hidden when Hall 2 expands LEFT into X in [-11.0, +4.0])
  addWoodenFenceRun(hall2PreExpansionProps, mats, -9.4, 2.2, 7.6);
  const preExpansionTrees: Array<{ x: number; z: number; s: number; kind: 'oak' | 'pine' | 'cypress' }> = [
    { x: -6.8, z: -5.4, s: 1.04, kind: 'oak' },
    { x: -2.2, z: 2.2, s: 1.0, kind: 'pine' },
    { x: -8.6, z: 2.6, s: 0.96, kind: 'cypress' },
  ];
  preExpansionTrees.forEach((td) => {
    const tree = createStylizedTree(mats, td.s, td.kind);
    tree.position.set(td.x, -0.05, td.z);
    hall2PreExpansionProps.add(tree);
  });

  // 7. Outer Stylized Trees framing the hamlet (100% clear of shop, HR Room, Army Drive-Thru, Portal Plaza & 5 Houses)
  const outerTrees: Array<{ x: number; z: number; s: number; kind: 'oak' | 'pine' | 'cypress' }> = [
    // Behind North Back Wall (Z < -13.5, clear of house_north_watchman at 13.8, -16.8)
    { x: -9.5, z: -15.4, s: 1.12, kind: 'oak' },
    { x: -2.2, z: -16.2, s: 1.18, kind: 'pine' },
    { x: 5.5, z: -15.6, s: 1.1, kind: 'oak' },
    { x: 22.0, z: -15.6, s: 1.14, kind: 'cypress' },
    // West of Army Drive-Thru Road (X < -19.5)
    { x: -21.2, z: -10.0, s: 1.16, kind: 'pine' },
    { x: -22.0, z: -1.5, s: 1.18, kind: 'oak' },
    { x: -21.0, z: 7.2, s: 1.12, kind: 'cypress' },
    // East Perimeter framing the Royal Portal Plaza & Eastern Cottages
    { x: 26.8, z: -10.6, s: 1.1, kind: 'oak' },
    { x: 29.6, z: 0.8, s: 1.12, kind: 'pine' },
    { x: 31.8, z: 12.8, s: 1.08, kind: 'cypress' },
    { x: 35.8, z: -1.8, s: 1.14, kind: 'oak' },
    // South of Village Street (clear of house_south_inn & house_se_bakery)
    { x: -12.0, z: 18.5, s: 1.12, kind: 'oak' },
    { x: 3.4, z: 19.2, s: 1.12, kind: 'pine' },
    { x: 18.8, z: 19.6, s: 1.08, kind: 'oak' },
    { x: 31.4, z: 19.8, s: 1.1, kind: 'pine' },
  ];
  outerTrees.forEach((td) => {
    const tree = createStylizedTree(mats, td.s, td.kind);
    tree.position.set(td.x, -0.05, td.z);
    root.add(tree);
  });

  // 8. Neat Shrubs flanking Hall 1's front wall & Royal Portal Plaza edges
  const shrubSpots: Array<[number, number]> = [
    [8.6, frontZ + 0.9],
    [12.4, frontZ + 0.9],
    [16.2, frontZ + 0.9],
    [18.2, frontZ + 1.05],
    [20.2, 4.2],
    [28.6, 4.2],
    [29.4, 9.6],
    [19.2, 18.0],
    [21.6, 18.0],
  ];
  const sharedShrubGeo = new THREE.IcosahedronGeometry(0.42, 0);
  shrubSpots.forEach(([sx, sz]) => {
    const shrub = new THREE.Mesh(sharedShrubGeo, mats.foliageLight);
    shrub.scale.set(1.18, 0.82, 1.08);
    shrub.position.set(sx, 0.24, sz);
    shrub.castShadow = true;
    root.add(shrub);
  });

  return { hall2PreExpansionProps };
}

