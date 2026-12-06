import * as THREE from 'three';
import { ShopMaterials } from './weaponModels';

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

  // Arched Heavy Timber Door & Timber-Framed Warm Windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.55, 0.14), mats.wood);
  door.position.set(0, 0.56 + 0.78, depth / 2 + 0.05);
  g.add(door);
  const doorBand = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.16), mats.iron);
  doorBand.position.set(0, 0.56 + 1.1, depth / 2 + 0.06);
  g.add(doorBand);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xffa834,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  [-width * 0.29, width * 0.29].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.1), winMat);
    win.position.set(wx, 0.56 + height * 0.72, depth / 2 + 0.05);
    g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.16), mats.darkWood);
    frame.position.set(wx, 0.56 + height * 0.72 - 0.34, depth / 2 + 0.07);
    g.add(frame);

    if (stories === 2) {
      const uWin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.1), winMat);
      uWin.position.set(wx, topWallY - height * 0.36, upperDepth / 2 + 0.05);
      g.add(uWin);
    }
  });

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

export function buildMedievalVillageSurroundings(
  root: THREE.Group,
  mats: ShopMaterials,
): { hall2PreExpansionProps: THREE.Group } {
  const hall2PreExpansionProps = new THREE.Group();
  hall2PreExpansionProps.name = 'hall2_pre_expansion_props';
  hall2PreExpansionProps.userData.dynamic = true;
  root.add(hall2PreExpansionProps);

  // 1. Lush Meadow Grass Ground Plane (widened west for Hall 2 + Army Drive-Thru road)
  const grassGround = new THREE.Mesh(new THREE.PlaneGeometry(132, 100), mats.grass);
  grassGround.rotation.x = -Math.PI / 2;
  grassGround.position.set(-14, -0.06, 0);
  grassGround.receiveShadow = true;
  root.add(grassGround);

  // 2. Cobblestone Village Plaza & Streets around Enlarged Armory
  const frontPlaza = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.06, 6.2), mats.cobble);
  frontPlaza.position.set(0.5, -0.025, 9.8);
  frontPlaza.receiveShadow = true;
  root.add(frontPlaza);

  const mainStreet = new THREE.Mesh(new THREE.BoxGeometry(74.0, 0.055, 4.0), mats.cobble);
  mainStreet.position.set(-10, -0.032, 11.8);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

  const southRoad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.055, 16.0), mats.cobble);
  southRoad.position.set(0, -0.037, 19.5);
  southRoad.receiveShadow = true;
  root.add(southRoad);

  // Stone sidewalk curbs & wooden garden fence border along lawn edges
  const curbN1 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 0.28), mats.hearthStone);
  curbN1.position.set(-15.0, 0.03, 9.9);
  hall2PreExpansionProps.add(curbN1);
  const curbN2 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 0.28), mats.hearthStone);
  curbN2.position.set(17.0, 0.03, 9.9);
  root.add(curbN2);

  addWoodenFenceRun(hall2PreExpansionProps, mats, -16.8, -13.6, 9.5);
  addWoodenFenceRun(root, mats, 12.2, 16.5, 9.5);
  addStylizedGrassTufts(root, mats, hall2PreExpansionProps);
  addNaturalRockOutcropsInstanced(root, mats, hall2PreExpansionProps);

  // 3. Village Stone Fountain/Well on left courtyard corner + Town Gate Archway at South Entrance
  const well = createVillageWell(mats);
  well.position.set(-8.2, 0, 15.0);
  root.add(well);

  const southGate = createTownGateArchway(mats);
  southGate.position.set(0, -0.04, 23.5);
  root.add(southGate);

  // Street Lantern Posts lighting the cobblestone plaza and south approach road
  const lanternCoords: Array<{ x: number; z: number; rotY: number }> = [
    { x: -3.6, z: 10.6, rotY: 0 },
    { x: 3.6, z: 10.6, rotY: Math.PI },
    { x: -2.8, z: 15.6, rotY: 0 },
    { x: 2.8, z: 15.6, rotY: Math.PI },
    { x: -12.5, z: 10.6, rotY: -Math.PI / 2 },
    { x: 12.5, z: 10.6, rotY: -Math.PI / 2 },
  ];
  lanternCoords.forEach((lp) => {
    const post = createVillageLanternPost(mats, lp.rotY);
    post.position.set(lp.x, -0.02, lp.z);
    root.add(post);
  });

  // 4. Varied 1-Story & 2-Story Tudor Half-Timbered Houses & Guild Halls around the Village
  const houses: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    roof: THREE.Material;
    rotY: number;
    stories?: 1 | 2;
    hasGableDormer?: boolean;
  }> = [
    { x: -16.5, z: 16.5, w: 5.0, d: 3.8, h: 2.8, roof: mats.roofTerracotta, rotY: 0, stories: 2, hasGableDormer: true },
    { x: 15.5, z: 16.5, w: 5.2, d: 4.0, h: 3.0, roof: mats.roofSlate, rotY: 0, stories: 2 },
    { x: -17.0, z: -2.0, w: 4.6, d: 5.4, h: 2.9, roof: mats.roofSlate, rotY: Math.PI / 2, stories: 1, hasGableDormer: true },
    { x: 17.8, z: -2.6, w: 4.8, d: 5.0, h: 2.7, roof: mats.roofTerracotta, rotY: -Math.PI / 2, stories: 2 },
    { x: -7.5, z: -20.2, w: 5.4, d: 3.8, h: 3.1, roof: mats.roofTerracotta, rotY: 0, stories: 1, hasGableDormer: true },
    { x: 6.5, z: -20.2, w: 4.8, d: 3.8, h: 2.7, roof: mats.roofSlate, rotY: 0, stories: 2, hasGableDormer: true },
    { x: -17.2, z: 7.2, w: 4.4, d: 3.8, h: 2.6, roof: mats.roofTerracotta, rotY: Math.PI / 2, stories: 1 },
    { x: 17.8, z: 6.8, w: 4.6, d: 4.0, h: 2.8, roof: mats.roofSlate, rotY: -Math.PI / 2, stories: 1, hasGableDormer: true },
  ];
  houses.forEach((h) => {
    const house = createMedievalHouse(mats, {
      width: h.w,
      depth: h.d,
      height: h.h,
      roofMat: h.roof,
      trimMat: mats.darkWood,
      rotY: h.rotY,
      stories: h.stories,
      hasGableDormer: h.hasGableDormer,
    });
    house.position.set(h.x, -0.05, h.z);
    if (h.x < -13.0 && h.z > -16.2 && h.z < 10.5) {
      hall2PreExpansionProps.add(house);
    } else {
      root.add(house);
    }
  });

  const stallWest = createMarketStall(mats, mats.crimson, 0);
  stallWest.position.set(-4.8, -0.04, 15.8);
  root.add(stallWest);

  const stallEast = createMarketStall(mats, mats.cobalt, 0);
  stallEast.position.set(5.4, -0.04, 15.8);
  root.add(stallEast);

  const cartLeft = createSupplyCart(mats, 0.12);
  cartLeft.position.set(-13.4, -0.03, 9.6);
  hall2PreExpansionProps.add(cartLeft);

  const cartRight = createSupplyCart(mats, -0.25);
  cartRight.position.set(13.2, -0.03, 9.6);
  root.add(cartRight);

  const propSpots: Array<[number, number]> = [
    [-12.2, 9.8],
    [14.2, 9.8],
    [-6.6, 15.9],
    [7.4, 15.9],
  ];
  propSpots.forEach(([px, pz]) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.78, 10), mats.wood);
    barrel.position.set(px, 0.36, pz);
    barrel.castShadow = true;
    const target = px < -11.0 && pz < 11.0 ? hall2PreExpansionProps : root;
    target.add(barrel);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), mats.darkWood);
    crate.position.set(px + 0.65, 0.3, pz + 0.2);
    crate.castShadow = true;
    target.add(crate);
  });

  // 5. Medieval Castle Stone Perimeter Wall & Corner Watchtowers (West wall expanded to -44.8 for Army Drive-Thru road)
  const wallHeight = 2.8;
  const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(71.5, wallHeight, 1.2), mats.wall);
  wallNorth.position.set(-9.65, wallHeight / 2 - 0.05, -25.8);
  root.add(wallNorth);

  const wallWest = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallHeight, 50), mats.wall);
  wallWest.position.set(-44.8, wallHeight / 2 - 0.05, -1);
  root.add(wallWest);

  const wallEast = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallHeight, 50), mats.wall);
  wallEast.position.set(25.5, wallHeight / 2 - 0.05, -1);
  root.add(wallEast);

  const wallSouthL = new THREE.Mesh(new THREE.BoxGeometry(41.5, wallHeight, 1.2), mats.wall);
  wallSouthL.position.set(-24.15, wallHeight / 2 - 0.05, 23.5);
  root.add(wallSouthL);

  const wallSouthR = new THREE.Mesh(new THREE.BoxGeometry(22, wallHeight, 1.2), mats.wall);
  wallSouthR.position.set(14.5, wallHeight / 2 - 0.05, 23.5);
  root.add(wallSouthR);

  const towers: Array<[number, number]> = [
    [-44.8, -25.8],
    [25.5, -25.8],
    [-44.8, 23.5],
    [25.5, 23.5],
    [-3.1, 23.5],
    [3.1, 23.5],
  ];
  towers.forEach(([tx, tz]) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 5.4, 8), mats.hearthStone);
    tower.position.set(tx, 2.65, tz);
    root.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.78, 2.1, 8), mats.roofSlate);
    roof.position.set(tx, 6.3, tz);
    root.add(roof);
  });

  // 6. Oak, Pine & Cypress Trees + Courtyard Shrubs (shifted north of expanded Z = -15.60 back wall)
  const treeDefs: Array<{ x: number; z: number; s: number; kind: 'oak' | 'pine' | 'cypress' }> = [
    { x: -13.8, z: -2.0, s: 1.15, kind: 'pine' },
    { x: -13.6, z: -10.5, s: 1.25, kind: 'oak' },
    { x: -32.6, z: -3.0, s: 1.22, kind: 'pine' },
    { x: -32.4, z: 6.5, s: 1.15, kind: 'oak' },
    { x: 15.2, z: -10.5, s: 1.18, kind: 'oak' },
    { x: 15.2, z: 3.6, s: 1.08, kind: 'pine' },
    { x: -11.4, z: 19.2, s: 1.15, kind: 'oak' },
    { x: 11.2, z: 19.4, s: 1.12, kind: 'pine' },
    { x: -1.5, z: -19.8, s: 1.22, kind: 'pine' },
    { x: 14.5, z: -20.0, s: 1.28, kind: 'pine' },
    { x: -16.5, z: -20.2, s: 1.2, kind: 'oak' },
    { x: -24.5, z: -19.8, s: 1.24, kind: 'pine' },
    { x: -19.8, z: 12.2, s: 1.25, kind: 'pine' },
    { x: 20.0, z: 12.4, s: 1.18, kind: 'oak' },
    { x: -5.4, z: 21.2, s: 1.15, kind: 'cypress' },
    { x: 5.4, z: 21.2, s: 1.15, kind: 'cypress' },
    { x: -13.4, z: 13.8, s: 1.08, kind: 'cypress' },
    { x: 13.4, z: 13.8, s: 1.08, kind: 'cypress' },
  ];
  treeDefs.forEach((td) => {
    const tree = createStylizedTree(mats, td.s, td.kind);
    tree.position.set(td.x, -0.05, td.z);
    if (td.x < -13.0 && td.x > -34.0 && td.z > -16.2 && td.z < 9.5) {
      hall2PreExpansionProps.add(tree);
    } else {
      root.add(tree);
    }
  });

  const shrubSpots: Array<[number, number]> = [
    [-10.2, 9.8],
    [-9.4, 10.4],
    [8.6, 9.8],
    [9.4, 10.4],
    [-3.8, 9.8],
    [3.8, 9.8],
    [-10.2, 14.8],
    [10.2, 14.8],
  ];
  shrubSpots.forEach(([sx, sz]) => {
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mats.foliageLight);
    shrub.scale.set(1.2, 0.85, 1.1);
    shrub.position.set(sx, 0.25, sz);
    shrub.castShadow = true;
    root.add(shrub);
  });

  return { hall2PreExpansionProps };
}
