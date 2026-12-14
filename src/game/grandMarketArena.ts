import * as THREE from 'three';
import type { ShopMaterials } from './models';
import { GRAND_MARKET_GATE_POS } from './pathfinding';

export const GRAND_MARKET_ORIGIN = new THREE.Vector3(0, 0, -220);

export const GRAND_MARKET_PLAYER_SPAWN_LOCAL = {
  x: 0,
  z: 8.2,
  rotY: Math.PI,
} as const;

export const GRAND_MARKET_RETURN_STAND_LOCAL = {
  x: 0,
  z: 9.8,
} as const;

const ARENA_HALF_W = 12.2;
const ARENA_MIN_Z = -10.0;
const ARENA_MAX_Z = 10.6;

/**
 * Keeps the player cleanly inside the Grand Market marble plaza and prevents
 * walking through the central Royal Fountain or perimeter pillars.
 */
export function resolveGrandMarketObstacles(
  localX: number,
  localZ: number,
  radius: number,
): { x: number; z: number } {
  let x = THREE.MathUtils.clamp(localX, -ARENA_HALF_W + radius, ARENA_HALF_W - radius);
  let z = THREE.MathUtils.clamp(localZ, ARENA_MIN_Z + radius, ARENA_MAX_Z - radius);

  // Central Royal Fountain circular obstacle (radius 2.15m at local 0, 0)
  const fountainR = 2.15 + radius;
  const distF = Math.hypot(x, z);
  if (distF < fountainR) {
    if (distF < 0.001) {
      z = fountainR;
    } else {
      x = (x / distF) * fountainR;
      z = (z / distF) * fountainR;
    }
  }

  return { x, z };
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geos.add(mesh.geometry);
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => mats.add(m));
      } else {
        mats.add(mesh.material);
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

export interface GrandMarketCourtyardGate {
  root: THREE.Group;
  syncUnlocked: (unlocked: boolean, percent: number) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

/**
 * Builds the ornate stone-and-gold Grand Market Courtyard Gate along Stage 1's
 * exterior East road (`GRAND_MARKET_GATE_POS`). Clickable via raycaster
 * (`interactType: 'grand_market_gate'`).
 */
export function createGrandMarketCourtyardGate(
  interactables: THREE.Object3D[],
): GrandMarketCourtyardGate {
  const root = new THREE.Group();
  root.name = 'grand_market_courtyard_gate';
  root.position.set(GRAND_MARKET_GATE_POS.x, 0, GRAND_MARKET_GATE_POS.z);

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.62 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x707784, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xebc049,
    roughness: 0.28,
    metalness: 0.78,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b4250,
    roughness: 0.48,
    metalness: 0.72,
  });

  // Left & right carved pillars
  for (const sz of [-1.45, 1.45]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.95), stoneMat);
    plinth.position.set(0, 0.17, sz);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 3.1, 0.72), marbleMat);
    pillar.position.set(0, 1.85, sz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    root.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), goldMat);
    cap.position.set(0, 3.48, sz);
    cap.castShadow = true;
    root.add(cap);
  }

  // Grand arched lintel + royal crest
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 3.9), marbleMat);
  lintel.position.set(0, 3.82, 0);
  lintel.castShadow = true;
  root.add(lintel);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 4.02), goldMat);
  goldTrim.position.set(0, 4.14, 0);
  root.add(goldTrim);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), goldMat);
  crest.position.set(0, 4.55, 0);
  root.add(crest);

  // Iron gate bars visible while Stage 1 is not yet 100% completed
  const lockedBarsGroup = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.25, 8), ironMat);
    bar.position.set(0, 1.65, i * 0.34);
    lockedBarsGroup.add(bar);
  }
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 2.3), ironMat);
  crossBar.position.set(0, 1.6, 0);
  lockedBarsGroup.add(crossBar);
  root.add(lockedBarsGroup);

  // Subtle luminous portal shimmer visible once unlocked
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 3.3), portalMat);
  portalPlane.rotation.y = Math.PI / 2;
  portalPlane.position.set(0, 1.72, 0);
  portalPlane.visible = false;
  root.add(portalPlane);

  // Clickable raycaster proxy
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 4.4, 3.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 2.2, 0);
  hitMesh.userData.interactType = 'grand_market_gate';
  root.add(hitMesh);
  interactables.push(hitMesh);

  let isUnlocked = false;

  return {
    root,
    syncUnlocked(unlocked: boolean, _percent: number) {
      isUnlocked = unlocked;
      lockedBarsGroup.visible = !unlocked;
      portalPlane.visible = unlocked;
    },
    update(_dt: number, elapsed: number) {
      crest.rotation.y = elapsed * (isUnlocked ? 1.5 : 0.4);
      crest.position.y = 4.55 + Math.sin(elapsed * 2.2) * (isUnlocked ? 0.1 : 0.03);
      if (isUnlocked) {
        portalMat.opacity = 0.22 + (0.5 + 0.5 * Math.sin(elapsed * 2.8)) * 0.14;
      }
    },
    dispose() {
      const idx = interactables.indexOf(hitMesh);
      if (idx >= 0) interactables.splice(idx, 1);
      disposeObjectTree(root);
    },
  };
}

/**
 * Stage 2: Royal Grand Market Arena — sculpted marble citadel plaza isolated at
 * `GRAND_MARKET_ORIGIN` with a royal carpet, central fountain, gilded exhibition
 * pavilions, fluttering banners, and a clickable South Return Gate back to Stage 1.
 */
export class GrandMarketArena {
  public readonly root = new THREE.Group();
  public readonly interactables: THREE.Object3D[] = [];

  private readonly brazierFlames: THREE.Mesh[] = [];
  private readonly fountainCrystal: THREE.Mesh;

  constructor(_mats: ShopMaterials) {
    this.root.name = 'grand_market_arena_root';
    this.root.position.copy(GRAND_MARKET_ORIGIN);
    this.root.visible = false;

    const marbleFloorMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe4,
      roughness: 0.62,
      metalness: 0.04,
    });
    const borderStoneMat = new THREE.MeshStandardMaterial({
      color: 0xd9cfbe,
      roughness: 0.72,
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0x9b1c2c,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xeec148,
      roughness: 0.28,
      metalness: 0.78,
    });
    const wallIvoryMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e7,
      roughness: 0.7,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x6fb34f,
      roughness: 0.9,
    });

    // Exterior lush royal gardens surrounding the plaza
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(76, 68), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.05;
    lawn.receiveShadow = true;
    this.root.add(lawn);

    // Main ivory marble plaza slab
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.24, 22.8), marbleFloorMat);
    plaza.position.set(0, -0.12, 0.2);
    plaza.receiveShadow = true;
    this.root.add(plaza);

    // Perimeter stone trim border
    const border = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.16, 23.6), borderStoneMat);
    border.position.set(0, -0.14, 0.2);
    border.receiveShadow = true;
    this.root.add(border);

    // Royal crimson carpet runner from South Return Gate to central Fountain
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 18.6), carpetMat);
    carpet.position.set(0, 0.02, 0.6);
    carpet.receiveShadow = true;
    this.root.add(carpet);

    for (const sx of [-1.62, 1.62]) {
      const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 18.6), goldMat);
      goldEdge.position.set(sx, 0.025, 0.6);
      this.root.add(goldEdge);
    }

    // Central Royal Marble & Gold Fountain
    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.62, 20), wallIvoryMat);
    basinOuter.position.set(0, 0.31, 0);
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    this.root.add(basinOuter);

    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 0.08, 20),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.24,
        roughness: 0.18,
        metalness: 0.15,
      }),
    );
    waterDisc.position.set(0, 0.56, 0);
    this.root.add(waterDisc);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.65, 12), wallIvoryMat);
    spire.position.set(0, 1.15, 0);
    spire.castShadow = true;
    this.root.add(spire);

    this.fountainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    this.fountainCrystal.position.set(0, 2.38, 0);
    this.fountainCrystal.castShadow = true;
    this.root.add(this.fountainCrystal);

    // 6 Gilded Royal Exhibition Pavilions flanking the plaza (3 West + 3 East)
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x264380, roughness: 0.72 });
    const pavilionPositions: Array<[number, number]> = [
      [-8.2, -5.8],
      [-8.2, 0.2],
      [-8.2, 6.2],
      [8.2, -5.8],
      [8.2, 0.2],
      [8.2, 6.2],
    ];
    for (const [px, pz] of pavilionPositions) {
      const pav = new THREE.Group();
      pav.position.set(px, 0, pz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.6), borderStoneMat);
      base.position.y = 0.12;
      base.receiveShadow = true;
      pav.add(base);

      const dais = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.5), wallIvoryMat);
      dais.position.y = 0.56;
      dais.castShadow = true;
      dais.receiveShadow = true;
      pav.add(dais);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.6), goldMat);
      trim.position.y = 0.94;
      pav.add(trim);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 0.9, 4), canopyMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 3.2;
      roof.castShadow = true;
      pav.add(roof);

      for (const cx of [-1.35, 1.35]) {
        for (const cz of [-1.0, 1.0]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.65, 8), goldMat);
          col.position.set(cx, 1.48, cz);
          pav.add(col);
        }
      }
      this.root.add(pav);
    }

    // North Citadel Colonnade Wall
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(26.4, 3.2, 0.6), wallIvoryMat);
    northWall.position.set(0, 1.6, -11.0);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    this.root.add(northWall);

    const northTrim = new THREE.Mesh(new THREE.BoxGeometry(26.6, 0.22, 0.72), goldMat);
    northTrim.position.set(0, 3.25, -11.0);
    this.root.add(northTrim);

    // 4 Royal Braziers with warm animated flames
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffb732,
      emissive: 0xff6b00,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const brazierSpots: Array<[number, number]> = [
      [-4.2, -7.8],
      [4.2, -7.8],
      [-3.4, 9.6],
      [3.4, 9.6],
    ];
    for (const [bx, bz] of brazierSpots) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.05, 8), goldMat);
      stand.position.set(bx, 0.525, bz);
      stand.castShadow = true;
      this.root.add(stand);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 7), flameMat);
      flame.position.set(bx, 1.32, bz);
      this.root.add(flame);
      this.brazierFlames.push(flame);
    }

    // South Return Archway leading back to Stage 1 Workshop (`return_stage1_gate`)
    const returnGate = new THREE.Group();
    returnGate.position.set(
      GRAND_MARKET_RETURN_STAND_LOCAL.x,
      0,
      GRAND_MARKET_RETURN_STAND_LOCAL.z + 1.1,
    );
    for (const sx of [-1.75, 1.75]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.76, 3.2, 0.76), wallIvoryMat);
      p.position.set(sx, 1.6, 0);
      p.castShadow = true;
      returnGate.add(p);
    }
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.52, 0.86), goldMat);
    archTop.position.set(0, 3.35, 0);
    archTop.castShadow = true;
    returnGate.add(archTop);

    const returnHit = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.8, 1.8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    returnHit.position.set(0, 1.9, 0);
    returnHit.userData.interactType = 'return_stage1_gate';
    returnGate.add(returnHit);
    this.interactables.push(returnHit);

    this.root.add(returnGate);
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  public update(_dt: number, elapsed: number): void {
    this.fountainCrystal.rotation.y = elapsed * 1.1;
    this.fountainCrystal.position.y = 2.38 + Math.sin(elapsed * 2.4) * 0.1;

    for (let i = 0; i < this.brazierFlames.length; i++) {
      const f = this.brazierFlames[i];
      const pulse = 0.88 + 0.18 * Math.sin(elapsed * 6.5 + i * 1.4);
      f.scale.set(0.95, pulse, 0.95);
    }
  }

  public dispose(): void {
    this.interactables.length = 0;
    disposeObjectTree(this.root);
  }
}
