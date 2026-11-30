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
  },
): THREE.Group {
  const g = new THREE.Group();
  const { width, depth, height, roofMat, trimMat, rotY = 0 } = opts;

  // Heavy beveled stone plinth foundation
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.35, 0.56, depth + 0.35),
    mats.wall,
  );
  plinth.position.y = 0.28;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Warm stucco plaster walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mats.plaster);
  body.position.y = 0.56 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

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

  // Diagonal timber braces on front & back upper half-timber bays (matching attached village house)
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
  const roofH = 1.95;
  const roofHalfSpan = depth / 2 + 0.48;
  const slopeLen = Math.hypot(roofHalfSpan, roofH);
  const slopeAngle = Math.atan2(roofH, roofHalfSpan);

  const slopeFront = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.72, 0.2, slopeLen),
    roofMat,
  );
  slopeFront.position.set(0, 0.56 + height + roofH * 0.46, roofHalfSpan * 0.48);
  slopeFront.rotation.x = slopeAngle;
  slopeFront.castShadow = true;
  slopeFront.receiveShadow = true;
  g.add(slopeFront);

  const slopeBack = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.72, 0.2, slopeLen),
    roofMat,
  );
  slopeBack.position.set(0, 0.56 + height + roofH * 0.46, -roofHalfSpan * 0.48);
  slopeBack.rotation.x = -slopeAngle;
  slopeBack.castShadow = true;
  slopeBack.receiveShadow = true;
  g.add(slopeBack);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.78, 0.24, 0.26), trimMat);
  ridge.position.y = 0.56 + height + roofH * 0.94;
  g.add(ridge);

  // Masonry Stone Chimney with stepped cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.85, 0.68), mats.wall);
  chimney.position.set(width * 0.28, 0.56 + height + 1.25, -depth * 0.18);
  chimney.castShadow = true;
  g.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.84), mats.hearthStone);
  chimneyCap.position.set(width * 0.28, 0.56 + height + 2.2, -depth * 0.18);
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

function createStylizedTree(mats: ShopMaterials, scale: number, kind: 'oak' | 'pine'): THREE.Group {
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

function addStylizedGrassTufts(root: THREE.Group, mats: ShopMaterials) {
  // Faceted angular grass blades along exterior courtyard grass edges (matching attached screenshot 1!)
  const bladeGeo = new THREE.ConeGeometry(0.16, 0.62, 4);
  const clusters: Array<[number, number]> = [
    [-11.2, 8.6],
    [-10.4, 9.2],
    [-12.0, 6.2],
    [-11.8, 2.4],
    [-12.0, -3.5],
    [-11.4, -7.8],
    [12.4, -5.5],
    [12.8, -1.5],
    [12.4, 3.2],
    [12.0, 6.4],
    [8.8, 8.2],
    [-9.6, 14.4],
    [9.8, 14.6],
    [-3.8, 14.4],
    [3.8, 14.4],
  ];

  const bladesPerCluster = 10;
  const total = clusters.length * bladesPerCluster;
  const inst = new THREE.InstancedMesh(bladeGeo, mats.foliageLight, total);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let idx = 0;

  clusters.forEach(([cx, cz], cIdx) => {
    for (let b = 0; b < bladesPerCluster; b++) {
      const angle = ((cIdx * 7 + b * 2.3) % 6.28);
      const radius = ((b % 3) * 0.28 + 0.18);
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
  root.add(inst);
}

export function buildMedievalVillageSurroundings(
  root: THREE.Group,
  mats: ShopMaterials,
) {
  // 1. Lush Meadow Grass Ground Plane
  const grassGround = new THREE.Mesh(new THREE.PlaneGeometry(94, 94), mats.grass);
  grassGround.rotation.x = -Math.PI / 2;
  grassGround.position.y = -0.06;
  grassGround.receiveShadow = true;
  root.add(grassGround);

  // 2. Cobblestone Village Plaza & Streets around Enlarged Armory
  const frontPlaza = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.06, 6.2), mats.cobble);
  frontPlaza.position.set(0.5, -0.025, 9.8);
  frontPlaza.receiveShadow = true;
  root.add(frontPlaza);

  const mainStreet = new THREE.Mesh(new THREE.BoxGeometry(50.0, 0.055, 4.0), mats.cobble);
  mainStreet.position.set(0, -0.032, 11.8);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

  const southRoad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.055, 16.0), mats.cobble);
  southRoad.position.set(0, -0.037, 19.5);
  southRoad.receiveShadow = true;
  root.add(southRoad);

  // Stone sidewalk curbs & wooden garden fence border along lawn edges
  const curbN1 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 0.28), mats.hearthStone);
  curbN1.position.set(-15.0, 0.03, 9.9);
  root.add(curbN1);
  const curbN2 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 0.28), mats.hearthStone);
  curbN2.position.set(17.0, 0.03, 9.9);
  root.add(curbN2);

  addWoodenFenceRun(root, mats, -13.2, -9.8, 9.5);
  addWoodenFenceRun(root, mats, 12.2, 16.5, 9.5);
  addStylizedGrassTufts(root, mats);

  // 3. Village Stone Fountain/Well on left courtyard corner
  const well = createVillageWell(mats);
  well.position.set(-8.2, 0, 15.0);
  root.add(well);

  // 4. Tudor Half-Timbered Houses & Market Stalls around the Village
  const houses: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    roof: THREE.Material;
    rotY: number;
  }> = [
    { x: -16.5, z: 16.5, w: 5.0, d: 3.8, h: 2.8, roof: mats.roofTerracotta, rotY: 0 },
    { x: 15.5, z: 16.5, w: 5.2, d: 4.0, h: 3.0, roof: mats.roofSlate, rotY: 0 },
    { x: -17.0, z: -2.0, w: 4.6, d: 5.4, h: 2.9, roof: mats.roofSlate, rotY: Math.PI / 2 },
    { x: 17.8, z: -2.6, w: 4.8, d: 5.0, h: 2.7, roof: mats.roofTerracotta, rotY: -Math.PI / 2 },
    { x: -7.5, z: -15.5, w: 5.4, d: 3.8, h: 3.1, roof: mats.roofTerracotta, rotY: 0 },
    { x: 6.5, z: -15.5, w: 4.8, d: 3.8, h: 2.7, roof: mats.roofSlate, rotY: 0 },
  ];
  houses.forEach((h) => {
    const house = createMedievalHouse(mats, {
      width: h.w,
      depth: h.d,
      height: h.h,
      roofMat: h.roof,
      trimMat: mats.darkWood,
      rotY: h.rotY,
    });
    house.position.set(h.x, -0.05, h.z);
    root.add(house);
  });

  const stallWest = createMarketStall(mats, mats.crimson, 0);
  stallWest.position.set(-4.8, -0.04, 15.8);
  root.add(stallWest);

  const stallEast = createMarketStall(mats, mats.cobalt, 0);
  stallEast.position.set(5.4, -0.04, 15.8);
  root.add(stallEast);

  const cartLeft = createSupplyCart(mats, 0.12);
  cartLeft.position.set(-12.6, -0.03, 7.6);
  root.add(cartLeft);

  const cartRight = createSupplyCart(mats, -0.25);
  cartRight.position.set(11.6, -0.03, 7.8);
  root.add(cartRight);

  const propSpots: Array<[number, number]> = [
    [-10.6, 8.2],
    [13.6, 8.2],
    [-6.6, 15.9],
    [7.4, 15.9],
  ];
  propSpots.forEach(([px, pz]) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.78, 10), mats.wood);
    barrel.position.set(px, 0.36, pz);
    barrel.castShadow = true;
    root.add(barrel);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), mats.darkWood);
    crate.position.set(px + 0.65, 0.3, pz + 0.2);
    crate.castShadow = true;
    root.add(crate);
  });

  // 5. Medieval Castle Stone Perimeter Wall & Corner Watchtowers
  const wallHeight = 2.8;
  const wallNorth = new THREE.Mesh(new THREE.BoxGeometry(52, wallHeight, 1.2), mats.wall);
  wallNorth.position.set(0, wallHeight / 2 - 0.05, -23.5);
  root.add(wallNorth);

  const wallWest = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallHeight, 48), mats.wall);
  wallWest.position.set(-25.5, wallHeight / 2 - 0.05, 0);
  root.add(wallWest);

  const wallEast = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallHeight, 48), mats.wall);
  wallEast.position.set(25.5, wallHeight / 2 - 0.05, 0);
  root.add(wallEast);

  const wallSouthL = new THREE.Mesh(new THREE.BoxGeometry(22, wallHeight, 1.2), mats.wall);
  wallSouthL.position.set(-14.5, wallHeight / 2 - 0.05, 23.5);
  root.add(wallSouthL);

  const wallSouthR = new THREE.Mesh(new THREE.BoxGeometry(22, wallHeight, 1.2), mats.wall);
  wallSouthR.position.set(14.5, wallHeight / 2 - 0.05, 23.5);
  root.add(wallSouthR);

  const towers: Array<[number, number]> = [
    [-25.5, -23.5],
    [25.5, -23.5],
    [-25.5, 23.5],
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

  // 6. Oak & Pine Trees + Courtyard Shrubs
  const treeDefs: Array<{ x: number; z: number; s: number; kind: 'oak' | 'pine' }> = [
    { x: -13.0, z: -2.0, s: 1.15, kind: 'pine' },
    { x: -12.8, z: -9.5, s: 1.25, kind: 'oak' },
    { x: 14.6, z: -9.5, s: 1.18, kind: 'oak' },
    { x: 14.8, z: 3.6, s: 1.08, kind: 'pine' },
    { x: -11.4, z: 19.2, s: 1.15, kind: 'oak' },
    { x: 11.2, z: 19.4, s: 1.12, kind: 'pine' },
    { x: -1.5, z: -13.8, s: 1.22, kind: 'pine' },
    { x: 14.5, z: -16.5, s: 1.28, kind: 'pine' },
    { x: -16.5, z: -16.5, s: 1.2, kind: 'oak' },
    { x: -19.8, z: 8.2, s: 1.25, kind: 'pine' },
    { x: 20.0, z: 8.4, s: 1.18, kind: 'oak' },
  ];
  treeDefs.forEach((td) => {
    const tree = createStylizedTree(mats, td.s, td.kind);
    tree.position.set(td.x, -0.05, td.z);
    root.add(tree);
  });

  const shrubSpots: Array<[number, number]> = [
    [-8.8, 8.4],
    [-8.1, 9.0],
    [7.4, 8.4],
    [8.2, 9.0],
    [-3.4, 8.2],
    [3.4, 8.2],
  ];
  shrubSpots.forEach(([sx, sz]) => {
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mats.foliageLight);
    shrub.scale.set(1.2, 0.85, 1.1);
    shrub.position.set(sx, 0.25, sz);
    shrub.castShadow = true;
    root.add(shrub);
  });
}
