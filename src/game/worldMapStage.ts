import * as THREE from 'three';
import type { WorldStageId } from './types';

export type WorldMapNodeId = 'stage1' | 'stage2_market' | 'world2_desert';

export interface WorldMapSyncState {
  progress01: number;
  percent: number;
  stage1Completed: boolean;
  activeStage: WorldStageId;
  selectedNode: WorldMapNodeId;
}

const WORLD_MAP_ORIGIN = new THREE.Vector3(-240, 0, 0);

const NODE_LOCAL_POSITIONS: Record<WorldMapNodeId, THREE.Vector3> = {
  stage1: new THREE.Vector3(-6.2, 0.72, 1.4),
  stage2_market: new THREE.Vector3(1.2, 0.85, -1.2),
  world2_desert: new THREE.Vector3(8.4, 0.72, -3.4),
};

interface MapNodeRig {
  id: WorldMapNodeId;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  lockGroup?: THREE.Group;
  hitMesh: THREE.Mesh;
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

/**
 * Isolated 2.5D Fantasy Kingdom World Map Diorama rendered inside the single
 * shared WebGL context (offset at WORLD_MAP_ORIGIN so it never collides with
 * Stage 1, HR Room, or Grand Market geometry).
 */
export class WorldMapStage {
  public readonly root = new THREE.Group();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly background = new THREE.Color(0x6fb7e8);

  private readonly nodes: Record<WorldMapNodeId, MapNodeRig>;
  private readonly pickables: THREE.Object3D[] = [];
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly roadUnlockedMat: THREE.MeshStandardMaterial;

  private readonly camTarget = new THREE.Vector3();
  private readonly desiredTarget = new THREE.Vector3();
  private readonly camOffset = new THREE.Vector3(0, 14.5, 13.5);
  private elapsed = 0;

  private lastState: WorldMapSyncState = {
    progress01: 0,
    percent: 0,
    stage1Completed: false,
    activeStage: 'stage1',
    selectedNode: 'stage1',
  };

  constructor() {
    this.root.name = 'world_map_stage_root';
    this.root.position.copy(WORLD_MAP_ORIGIN);
    this.root.visible = false;

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 160);

    // Dedicated warm-sky diorama lighting (active when shop lights are hidden)
    const hemi = new THREE.HemisphereLight(0xf3f9ff, 0x4b7840, 1.25);
    hemi.position.set(0, 26, 0);
    this.root.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.5);
    sun.position.set(16, 28, 14);
    this.root.add(sun);

    const fill = new THREE.DirectionalLight(0xaad6ff, 0.45);
    fill.position.set(-14, 12, -10);
    this.root.add(fill);

    // Stylized azure sea plane
    const seaGeo = new THREE.PlaneGeometry(70, 52);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0x3b96d6,
      roughness: 0.42,
      metalness: 0.08,
    });
    const sea = new THREE.Mesh(seaGeo, seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.18;
    this.root.add(sea);

    // Main sculpted emerald island plateau
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.88 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x67b54c, roughness: 0.85 });
    const highlandMat = new THREE.MeshStandardMaterial({ color: 0x7bc759, roughness: 0.82 });

    const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.8, 0.82, 24), cliffMat);
    islandBase.scale.set(1.32, 1, 0.72);
    islandBase.position.set(0.6, 0.14, -0.6);
    this.root.add(islandBase);

    const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(13.1, 13.4, 0.24, 24), grassMat);
    islandTop.scale.set(1.32, 1, 0.72);
    islandTop.position.set(0.6, 0.62, -0.6);
    this.root.add(islandTop);

    // Elevated central marble terrace for Stage 2 Grand Market
    const marketHill = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 0.3, 18), highlandMat);
    marketHill.position.set(1.2, 0.76, -1.2);
    this.root.add(marketHill);

    // Connecting royal cobblestone road (Stage 1 -> Stage 2)
    this.roadUnlockedMat = new THREE.MeshStandardMaterial({
      color: 0xd9c29c,
      roughness: 0.82,
      metalness: 0.04,
      emissive: 0x3a2a10,
      emissiveIntensity: 0.0,
    });
    const roadSteps = 9;
    for (let i = 1; i < roadSteps; i++) {
      const t = i / roadSteps;
      const px = THREE.MathUtils.lerp(
        NODE_LOCAL_POSITIONS.stage1.x,
        NODE_LOCAL_POSITIONS.stage2_market.x,
        t,
      );
      const pz =
        THREE.MathUtils.lerp(
          NODE_LOCAL_POSITIONS.stage1.z,
          NODE_LOCAL_POSITIONS.stage2_market.z,
          t,
        ) + Math.sin(t * Math.PI) * 0.65;
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.09, 10),
        this.roadUnlockedMat,
      );
      stone.position.set(px, 0.77, pz);
      this.root.add(stone);
    }

    // Dotted misty trail to World 2 teaser
    const lockedRoadMat = new THREE.MeshStandardMaterial({
      color: 0x7c8798,
      roughness: 0.88,
    });
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const px = THREE.MathUtils.lerp(
        NODE_LOCAL_POSITIONS.stage2_market.x,
        NODE_LOCAL_POSITIONS.world2_desert.x,
        t,
      );
      const pz = THREE.MathUtils.lerp(
        NODE_LOCAL_POSITIONS.stage2_market.z,
        NODE_LOCAL_POSITIONS.world2_desert.z,
        t,
      );
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 8), lockedRoadMat);
      dot.position.set(px, 0.76, pz);
      this.root.add(dot);
    }

    // Decorative miniature pine groves around the island perimeter
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d3a, roughness: 0.82 });
    const treeCoords: Array<[number, number, number]> = [
      [-10.2, 0.74, -2.0],
      [-9.2, 0.74, 3.6],
      [-3.5, 0.74, -4.4],
      [-2.2, 0.74, 4.4],
      [4.5, 0.74, 3.5],
      [6.4, 0.74, 1.4],
      [11.2, 0.74, -1.2],
      [4.6, 0.74, -5.2],
    ];
    for (const [tx, ty, tz] of treeCoords) {
      const tree = new THREE.Group();
      tree.position.set(tx, ty, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.55, 6), trunkMat);
      trunk.position.y = 0.28;
      tree.add(trunk);
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.05, 7), leafMat);
      cone1.position.y = 0.88;
      tree.add(cone1);
      const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 7), leafMat);
      cone2.position.y = 1.45;
      tree.add(cone2);
      this.root.add(tree);
    }

    // Build all 3 clickable kingdom stage nodes
    this.nodes = {
      stage1: this.buildStage1WorkshopNode(),
      stage2_market: this.buildStage2GrandMarketNode(),
      world2_desert: this.buildWorld2TeaserNode(),
    };

    this.focusNode('stage1', true);
  }

  private createNodeBase(
    id: WorldMapNodeId,
    ringHex: number,
    beaconHex: number,
  ): {
    group: THREE.Group;
    ringMesh: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    beaconMesh: THREE.Mesh;
    beaconMat: THREE.MeshStandardMaterial;
    hitMesh: THREE.Mesh;
  } {
    const pos = NODE_LOCAL_POSITIONS[id];
    const group = new THREE.Group();
    group.name = `world_map_node_${id}`;
    group.position.copy(pos);
    this.root.add(group);

    const ringMat = new THREE.MeshBasicMaterial({
      color: ringHex,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.2, 28), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.08;
    group.add(ringMesh);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: beaconHex,
      emissive: beaconHex,
      emissiveIntensity: 0.5,
      roughness: 0.28,
      metalness: 0.3,
    });
    const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), beaconMat);
    beaconMesh.position.y = 3.1;
    group.add(beaconMesh);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 3.4, 14),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.y = 1.6;
    hitMesh.userData.worldMapNodeId = id;
    group.add(hitMesh);
    this.pickables.push(hitMesh);

    return { group, ringMesh, ringMat, beaconMesh, beaconMat, hitMesh };
  }

  private buildStage1WorkshopNode(): MapNodeRig {
    const base = this.createNodeBase('stage1', 0x52d669, 0x4ade80);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xa44a2a, roughness: 0.72 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x626b78, roughness: 0.85 });

    const hall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 1.55), wallMat);
    hall.position.y = 0.58;
    base.group.add(hall);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.92, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.62;
    base.group.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.38), stoneMat);
    chimney.position.set(0.65, 1.55, -0.35);
    base.group.add(chimney);

    return { id: 'stage1', ...base };
  }

  private buildStage2GrandMarketNode(): MapNodeRig {
    const base = this.createNodeBase('stage2_market', 0xf6c84c, 0xfbbf24);
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf0be42,
      roughness: 0.26,
      metalness: 0.76,
    });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x9e1b2c, roughness: 0.7 });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.32, 12), marbleMat);
    plinth.position.y = 0.16;
    base.group.add(plinth);

    const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.25, 12), marbleMat);
    rotunda.position.y = 0.94;
    base.group.add(rotunda);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      goldMat,
    );
    dome.position.y = 1.52;
    base.group.add(dome);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 8), goldMat);
    spire.position.y = 2.85;
    base.group.add(spire);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.75), crimsonMat);
    canopy.position.set(0, 0.92, 1.38);
    base.group.add(canopy);

    // Padlock badge displayed while Stage 1 is incomplete
    const lockGroup = new THREE.Group();
    lockGroup.position.set(0, 3.65, 0);
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.24), goldMat);
    lockGroup.add(lockBody);
    const shackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.06, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x9aa6b5, roughness: 0.35, metalness: 0.75 }),
    );
    shackle.position.y = 0.25;
    lockGroup.add(shackle);
    base.group.add(lockGroup);

    return { id: 'stage2_market', ...base, lockGroup };
  }

  private buildWorld2TeaserNode(): MapNodeRig {
    const base = this.createNodeBase('world2_desert', 0x94a3b8, 0x94a3b8);
    const mistStoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
      metalness: 0.1,
    });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.4, 6), mistStoneMat);
    spire.position.y = 1.2;
    base.group.add(spire);

    const lockGroup = new THREE.Group();
    lockGroup.position.set(0, 2.85, 0);
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.2), mistStoneMat);
    lockGroup.add(lockBody);
    base.group.add(lockGroup);

    return { id: 'world2_desert', ...base, lockGroup };
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  public syncState(state: WorldMapSyncState): void {
    this.lastState = { ...state };

    const s2 = this.nodes.stage2_market;
    if (s2.lockGroup) {
      s2.lockGroup.visible = !state.stage1Completed;
    }
    this.roadUnlockedMat.color.setHex(state.stage1Completed ? 0xecd49a : 0x9da5b0);
    this.roadUnlockedMat.emissiveIntensity = state.stage1Completed ? 0.16 : 0.0;

    for (const id of ['stage1', 'stage2_market', 'world2_desert'] as const) {
      const rig = this.nodes[id];
      const isSelected = state.selectedNode === id;
      const isActive =
        (id === 'stage1' && state.activeStage === 'stage1') ||
        (id === 'stage2_market' && state.activeStage === 'stage2_market');
      rig.ringMat.opacity = isSelected ? 0.95 : isActive ? 0.72 : 0.35;
      rig.ringMesh.scale.setScalar(isSelected ? 1.14 : 1.0);
      rig.beaconMat.emissiveIntensity = isSelected ? 0.95 : isActive ? 0.55 : 0.25;
    }
  }

  public focusNode(nodeId: WorldMapNodeId, instant: boolean): void {
    const local = NODE_LOCAL_POSITIONS[nodeId] ?? NODE_LOCAL_POSITIONS.stage1;
    this.desiredTarget.copy(WORLD_MAP_ORIGIN).add(local);
    if (instant) {
      this.camTarget.copy(this.desiredTarget);
      this.camera.position.copy(this.camTarget).add(this.camOffset);
      this.camera.lookAt(this.camTarget);
    }
  }

  public panByScreenDelta(dxPx: number, dyPx: number, width: number, height: number): void {
    const scaleX = 18 / Math.max(width, 320);
    const scaleZ = 14 / Math.max(height, 240);
    this.desiredTarget.x = THREE.MathUtils.clamp(
      this.desiredTarget.x - dxPx * scaleX,
      WORLD_MAP_ORIGIN.x - 10.5,
      WORLD_MAP_ORIGIN.x + 11.5,
    );
    this.desiredTarget.z = THREE.MathUtils.clamp(
      this.desiredTarget.z - dyPx * scaleZ,
      WORLD_MAP_ORIGIN.z - 6.5,
      WORLD_MAP_ORIGIN.z + 6.5,
    );
  }

  public pickNodeAtNdc(ndcX: number, ndcY: number): WorldMapNodeId | null {
    this.pointerNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    const hitId = hits[0]?.object?.userData?.worldMapNodeId as WorldMapNodeId | undefined;
    return hitId ?? null;
  }

  public update(dt: number, width: number, height: number): void {
    this.elapsed += dt;
    const safeAspect = Math.max(width, 1) / Math.max(height, 1);
    if (Math.abs(this.camera.aspect - safeAspect) > 0.002) {
      this.camera.aspect = safeAspect;
      this.camera.updateProjectionMatrix();
    }

    const alpha = 1 - Math.exp(-8 * Math.max(dt, 0.001));
    this.camTarget.lerp(this.desiredTarget, alpha);
    this.camera.position.copy(this.camTarget).add(this.camOffset);
    this.camera.lookAt(this.camTarget);

    for (const id of ['stage1', 'stage2_market', 'world2_desert'] as const) {
      const rig = this.nodes[id];
      const selected = this.lastState.selectedNode === id;
      const phase = id === 'stage1' ? 0 : id === 'stage2_market' ? 1.8 : 3.4;
      rig.beaconMesh.position.y = 3.05 + Math.sin(this.elapsed * 2.6 + phase) * 0.18;
      rig.beaconMesh.rotation.y = this.elapsed * (selected ? 2.2 : 1.1);
      if (rig.lockGroup?.visible) {
        rig.lockGroup.position.y = 3.55 + Math.sin(this.elapsed * 2.1) * 0.1;
      }
    }
  }

  public dispose(): void {
    disposeObjectTree(this.root);
  }
}
