import * as THREE from 'three';
import { spawnEnvGlbProp } from './grandMarketArena';
import type { WorldStageId } from './types';

export type WorldMapNodeId = 'stage1' | 'stage2_market' | 'world2_desert';

export const WORLD_MAP_ORIGIN = new THREE.Vector3(240, 0, 240);

export interface WorldMapNodeCoords {
  id: WorldMapNodeId;
  x: number;
  z: number;
}

export const WORLD_MAP_NODE_COORDS: Record<WorldMapNodeId, WorldMapNodeCoords> = {
  stage1: { id: 'stage1', x: -16.2, z: 2.0 },
  stage2_market: { id: 'stage2_market', x: 1.6, z: 1.0 },
  world2_desert: { id: 'world2_desert', x: 20.8, z: -0.4 },
};

const RIVER_CENTER_X = -9.8;

/**
 * Deterministic terrain elevation (local Y) across the 3-biome World Map:
 * - West Villages (x < -7): rolling pastoral woodland with a river channel around x = -9.8
 * - Center Kingdom (-7 <= x <= +11): elevated citadel plateau (+0.58m)
 * - East Desert (x > +11): undulating golden sand dunes
 */
export function getWorldMapTerrainHeight(x: number, z: number): number {
  let y = 0;

  // Center Kingdom Citadel raised plateau (smoothly beveled cliff rim)
  const kingdomBlendX =
    smoothstep(-7.8, -5.6, x) * (1 - smoothstep(9.2, 11.4, x));
  const kingdomBlendZ =
    smoothstep(-10.8, -8.2, z) * (1 - smoothstep(-9.0, 9.0, Math.abs(z)));
  y += 0.58 * kingdomBlendX * Math.max(0.25, kingdomBlendZ);

  // Rolling village foothills in west outskirts (kept low right near the road & bridge)
  if (x < -5.5) {
    const hillStrength = Math.max(0, Math.min(1, (-x - 6.0) / 14.0));
    const peripheryBoost = smoothstep(3.2, 11.0, Math.abs(z));
    y +=
      hillStrength *
      (0.24 + peripheryBoost * 0.72) *
      (0.5 + 0.5 * Math.sin(x * 0.28 + z * 0.22));
  }

  // River depression around x = -9.8
  const riverZCurve = Math.sin(z * 0.18) * 1.1;
  const distToRiver = Math.abs(x - (RIVER_CENTER_X + riverZCurve));
  if (distToRiver < 2.15) {
    const t = 1 - distToRiver / 2.15;
    y -= 0.42 * t * t;
  }

  // Desert sand dune crests in east
  if (x > 10.5) {
    const duneBlend = smoothstep(10.5, 14.0, x);
    const roadFlatFactor = 0.28 + 0.72 * smoothstep(1.8, 7.5, Math.abs(z + 0.2));
    const ridge1 = Math.sin(x * 0.27 + z * 0.34);
    const ridge2 = Math.cos(x * 0.16 - z * 0.25);
    y += duneBlend * roadFlatFactor * (0.42 + 0.35 * ridge1 + 0.22 * ridge2);
  }

  // Soft outer rim framing mountains along top horizon (z < -11)
  if (z < -10.5) {
    const edgeT = smoothstep(-10.5, -17.5, z);
    y += edgeT * (1.2 + 0.65 * Math.sin(x * 0.35));
  }

  return y;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface PedestalVisual {
  id: WorldMapNodeId;
  pos: THREE.Vector3;
  baseGroup: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  discMat: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  lockGroup: THREE.Group;
  plaqueSprite: THREE.Sprite;
  plaqueCanvas: HTMLCanvasElement;
  plaqueTex: THREE.CanvasTexture;
  lastPlaqueKey: string;
}

export class WorldMapStage {
  public readonly root = new THREE.Group();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly background = new THREE.Color(0x88c2e6);

  private disposed = false;
  private elapsed = 0;

  private panCurrent = new THREE.Vector2(WORLD_MAP_NODE_COORDS.stage1.x, 0.5);
  private panDesired = new THREE.Vector2(WORLD_MAP_NODE_COORDS.stage1.x, 0.5);

  private pedestals = new Map<WorldMapNodeId, PedestalVisual>();
  private pickTargets: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private ndcVec = new THREE.Vector2();

  // Dynamic Stage 1 -> Stage 2 curved road
  private mainRoadCurve!: THREE.CatmullRomCurve3;
  private mainRoadGeo!: THREE.BufferGeometry;
  private mainRoadUAttr!: Float32Array;
  private mainRoadSegCount = 0;
  private frontierOrb!: THREE.Mesh;
  private frontierLight!: THREE.PointLight;

  // Player "أنت" floating crown marker & active selection ring
  private youMarkerGroup = new THREE.Group();
  private youArrowMesh!: THREE.Mesh;
  private selectionRing!: THREE.Mesh;

  // Track synced state for visual styling
  private progress01 = 0;
  private progressPercent = 0;
  private stage1Completed = false;
  private activeStage: WorldStageId = 'stage1';
  private selectedNode: WorldMapNodeId = 'stage1';

  // Animated water & flags
  private riverMesh!: THREE.Mesh;

  constructor() {
    this.root.name = 'world_map_diorama_stage';
    this.root.position.copy(WORLD_MAP_ORIGIN);
    this.root.visible = false;

    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 160);
    this.updateCameraTransform();

    this.buildLighting();
    this.buildTerrainAndRiver();
    this.buildWestVillagesBiome();
    this.buildCenterKingdomBiome();
    this.buildEastDesertBiome();
    this.buildDynamicRoads();
    this.buildStagePedestals();
    this.buildYouMarkerAndSelectionRing();
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  public focusNode(nodeId: WorldMapNodeId, instant = false): void {
    const coords = WORLD_MAP_NODE_COORDS[nodeId];
    this.panDesired.set(
      THREE.MathUtils.clamp(coords.x, -18.5, 22.5),
      THREE.MathUtils.clamp(coords.z * 0.45, -3.5, 3.5),
    );
    if (instant) {
      this.panCurrent.copy(this.panDesired);
      this.updateCameraTransform();
    }
  }

  public panByScreenDelta(
    dxPx: number,
    dyPx: number,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    const safeH = Math.max(240, viewportHeight);
    const aspect = Math.max(0.6, viewportWidth / safeH);
    const scaleX = 28 / Math.max(320, viewportWidth) * (aspect < 1 ? 1.25 : 1);
    const scaleZ = 22 / safeH;

    this.panDesired.x = THREE.MathUtils.clamp(
      this.panDesired.x - dxPx * scaleX,
      -19.5,
      23.0,
    );
    this.panDesired.y = THREE.MathUtils.clamp(
      this.panDesired.y - dyPx * scaleZ,
      -3.8,
      3.8,
    );
  }

  public pickNodeAtNdc(ndcX: number, ndcY: number): WorldMapNodeId | null {
    this.ndcVec.set(ndcX, ndcY);
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.ndcVec, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickTargets, false);
    const first = hits[0];
    if (!first) return null;
    const nodeId = first.object.userData?.mapNodeId as WorldMapNodeId | undefined;
    return nodeId ?? null;
  }

  public syncState(params: {
    progress01: number;
    percent: number;
    stage1Completed: boolean;
    activeStage: WorldStageId;
    selectedNode: WorldMapNodeId;
  }): void {
    this.progress01 = params.stage1Completed
      ? 1
      : Math.max(0, Math.min(0.99, params.progress01));
    this.progressPercent = params.stage1Completed
      ? 100
      : Math.max(0, Math.min(99, Math.round(params.percent)));
    this.stage1Completed = params.stage1Completed;
    this.activeStage = params.activeStage;
    this.selectedNode = params.selectedNode;

    this.updateMainRoadColors();
    this.updatePedestalVisuals();

    const youTargetId: WorldMapNodeId =
      this.activeStage === 'stage2_market' ? 'stage2_market' : 'stage1';
    const youPed = this.pedestals.get(youTargetId);
    if (youPed) {
      this.youMarkerGroup.position.set(youPed.pos.x, youPed.pos.y + 1.45, youPed.pos.z);
    }

    const selPed = this.pedestals.get(this.selectedNode);
    if (selPed) {
      this.selectionRing.position.set(selPed.pos.x, selPed.pos.y + 0.16, selPed.pos.z);
    }
  }

  public update(dt: number, viewportWidth: number, viewportHeight: number): void {
    if (!this.root.visible || this.disposed) return;
    const safeDt = Math.min(dt, 0.08);
    this.elapsed += safeDt;

    const aspect = Math.max(0.55, viewportWidth / Math.max(1, viewportHeight));
    const desiredFov = aspect < 1.1 ? 44 : 36;
    if (Math.abs(this.camera.aspect - aspect) > 0.002 || Math.abs(this.camera.fov - desiredFov) > 0.1) {
      this.camera.aspect = aspect;
      this.camera.fov = desiredFov;
      this.camera.updateProjectionMatrix();
    }

    const panAlpha = 1 - Math.exp(-10 * safeDt);
    this.panCurrent.lerp(this.panDesired, panAlpha);
    this.updateCameraTransform();

    // Gentle shimmering river
    if (this.riverMesh) {
      const mat = this.riverMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.24 + Math.sin(this.elapsed * 2.2) * 0.08;
    }

    // Bobbing player "أنت" crown pin
    if (this.youMarkerGroup) {
      const basePed = this.pedestals.get(
        this.activeStage === 'stage2_market' ? 'stage2_market' : 'stage1',
      );
      if (basePed) {
        this.youMarkerGroup.position.y =
          basePed.pos.y + 1.48 + Math.sin(this.elapsed * 3.1) * 0.14;
        this.youArrowMesh.rotation.y = this.elapsed * 1.4;
      }
    }

    // Pulsing selection halo ring
    if (this.selectionRing) {
      const s = 1 + Math.sin(this.elapsed * 4.2) * 0.08;
      this.selectionRing.scale.set(s, s, 1);
    }

    // Padlock hover & golden unlock beacons on pedestals
    for (const ped of this.pedestals.values()) {
      if (ped.lockGroup.visible) {
        ped.lockGroup.position.y = 0.72 + Math.sin(this.elapsed * 2.4 + ped.pos.x) * 0.07;
        ped.lockGroup.rotation.y = Math.sin(this.elapsed * 1.3 + ped.pos.x) * 0.35;
      }
      if (ped.beaconMesh.visible) {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.0 + ped.pos.x);
        const bs = 0.94 + pulse * 0.18;
        ped.beaconMesh.scale.set(bs, bs, 1);
        ped.beaconMat.opacity = 0.35 + pulse * 0.4;
      }
    }

    // Orbiting frontier spark on progress road
    if (this.frontierOrb && this.frontierOrb.visible) {
      const s = 0.85 + Math.sin(this.elapsed * 5.2) * 0.22;
      this.frontierOrb.scale.setScalar(s);
      this.frontierOrb.rotation.y = this.elapsed * 2.2;
    }
  }

  private updateCameraTransform(): void {
    const lx = WORLD_MAP_ORIGIN.x + this.panCurrent.x;
    const lz = WORLD_MAP_ORIGIN.z + this.panCurrent.y;
    const ly = 0.4;
    // Tilted 2.5D top-down war-map camera angle (Stick War style depth)
    this.camera.position.set(lx, ly + 21.5, lz + 18.8);
    this.camera.lookAt(lx, ly, lz);
  }

  private buildLighting(): void {
    const hemi = new THREE.HemisphereLight(0xfff5db, 0x627c4a, 1.35);
    this.root.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1cf, 2.35);
    sun.position.set(-16, 28, 18);
    sun.target.position.set(WORLD_MAP_ORIGIN.x + 2, 0, WORLD_MAP_ORIGIN.z);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 75;
    sun.shadow.camera.left = -36;
    sun.shadow.camera.right = 36;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    sun.shadow.bias = -0.0007;
    this.root.add(sun);
    this.root.add(sun.target);

    const kingdomGlow = new THREE.PointLight(0xffd269, 1.2, 22, 1.5);
    kingdomGlow.position.set(1.6, 5.2, 1.0);
    this.root.add(kingdomGlow);
  }

  private buildTerrainAndRiver(): void {
    const width = 76;
    const depth = 40;
    const segX = 128;
    const segZ = 64;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cVillageGrass = new THREE.Color(0x64b347);
    const cHighlandGrass = new THREE.Color(0x4c9638);
    const cKingdomStone = new THREE.Color(0xb8ab95);
    const cKingdomTrim = new THREE.Color(0x889968);
    const cSandGold = new THREE.Color(0xe6be6a);
    const cSandWarm = new THREE.Color(0xd9a14a);
    const cRiverBed = new THREE.Color(0x6c5d49);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getWorldMapTerrainHeight(vx, vz);
      pos.setY(i, vy);

      // Smooth vertex biome color blend
      const sandMask = smoothstep(8.2, 12.8, vx);
      const kingdomMask =
        smoothstep(-7.6, -5.0, vx) *
        (1 - smoothstep(9.0, 11.2, vx)) *
        (1 - smoothstep(6.5, 11.5, Math.abs(vz)));

      tmpColor.copy(cVillageGrass);
      if (vy > 0.35 && vx < -6) {
        tmpColor.lerp(cHighlandGrass, Math.min(1, (vy - 0.35) * 0.9));
      }

      // Kingdom border & interior stone plateau
      if (kingdomMask > 0.01) {
        tmpColor.lerp(cKingdomTrim, kingdomMask * 0.4);
        const innerPlaza =
          smoothstep(-6.2, -3.5, vx) *
          (1 - smoothstep(7.5, 9.6, vx)) *
          (1 - smoothstep(5.0, 8.2, Math.abs(vz)));
        tmpColor.lerp(cKingdomStone, innerPlaza * 0.95);
      }

      // Desert sand gradient & dune crest highlights
      if (sandMask > 0.01) {
        const duneShade = THREE.MathUtils.clamp((vy - 0.15) * 0.65, 0, 1);
        const desertTone = cSandWarm.clone().lerp(cSandGold, duneShade);
        tmpColor.lerp(desertTone, sandMask);
      }

      // Darken riverbed slightly
      if (vy < -0.05) {
        tmpColor.lerp(cRiverBed, smoothstep(-0.04, -0.35, vy) * 0.78);
      }

      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );
    terrainMesh.receiveShadow = true;
    this.root.add(terrainMesh);

    // Sculpted flowing stream ribbon dividing Village Outskirts & Kingdom
    const riverGeo = new THREE.PlaneGeometry(2.6, depth, 8, 48);
    riverGeo.rotateX(-Math.PI / 2);
    const rPos = riverGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const rx = rPos.getX(i);
      const rz = rPos.getZ(i);
      rPos.setX(i, rx + RIVER_CENTER_X + Math.sin(rz * 0.18) * 1.1);
    }
    riverGeo.computeVertexNormals();
    this.riverMesh = new THREE.Mesh(
      riverGeo,
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        roughness: 0.16,
        metalness: 0.32,
        transparent: true,
        opacity: 0.88,
      }),
    );
    this.riverMesh.position.y = -0.14;
    this.riverMesh.receiveShadow = true;
    this.root.add(this.riverMesh);
  }

  private placeOnTerrain(
    fileName: string,
    x: number,
    z: number,
    targetHeight: number,
    rotY = 0,
    yOffset = 0,
  ): void {
    const y = getWorldMapTerrainHeight(x, z) + yOffset;
    spawnEnvGlbProp(this.root, fileName, {
      x,
      y,
      z,
      rotY,
      targetHeight,
      isDisposed: () => this.disposed,
    });
  }

  private buildWestVillagesBiome(): void {
    // Rustic workshop cottages & windmill surrounding Stage 1 ("القرى والأطراف الخارجية")
    this.placeOnTerrain('building-sample-house-a.glb', -18.8, -1.8, 3.0, Math.PI * 0.15);
    this.placeOnTerrain('building-sample-house-b.glb', -14.2, -3.4, 2.7, -Math.PI * 0.2);
    this.placeOnTerrain('building-sample-house-a.glb', -20.5, 4.8, 2.6, Math.PI * 0.4);
    this.placeOnTerrain('windmill.glb', -22.8, -5.2, 4.6, Math.PI * 0.18);
    this.placeOnTerrain('watermill.glb', -11.4, -4.4, 3.1, Math.PI * 0.5);

    // Stone bridge spanning the stream where the Stage 1 -> Stage 2 road crosses
    this.placeOnTerrain('bridge_stone.glb', -9.45, 1.85, 1.35, Math.PI / 2, 0.22);

    // Village carts, fences, barrels
    this.placeOnTerrain('cart.glb', -13.6, 3.8, 1.1, Math.PI * 0.35);
    this.placeOnTerrain('barrel.glb', -17.9, -0.3, 0.72, 0);
    this.placeOnTerrain('fence.glb', -18.6, 5.2, 0.85, Math.PI * 0.1);

    // Lush woodland cluster framing the outer villages
    const treePlacements: Array<[string, number, number, number, number]> = [
      ['tree_oak.glb', -24.5, -1.0, 3.4, 0.2],
      ['tree_detailed.glb', -22.4, 1.2, 3.6, 1.1],
      ['tree_pineTallA_detailed.glb', -21.0, -7.8, 4.5, 0.5],
      ['tree_pineTallA_detailed.glb', -17.2, -7.2, 4.2, 1.4],
      ['tree_oak.glb', -14.5, 6.4, 3.2, 2.1],
      ['tree_detailed.glb', -19.0, 7.6, 3.4, 0.8],
      ['tree_pineRoundA.glb', -12.4, 5.8, 3.0, 1.7],
      ['tree_oak.glb', -12.6, -7.4, 3.3, 2.6],
      ['plant_bushDetailed.glb', -15.5, -1.2, 1.0, 0.3],
      ['plant_bushDetailed.glb', -18.2, 3.8, 1.1, 1.5],
      ['rock_largeA.glb', -24.2, 6.2, 1.6, 0.7],
    ];
    for (const [file, tx, tz, h, r] of treePlacements) {
      this.placeOnTerrain(file, tx, tz, h, r);
    }
  }

  private buildCenterKingdomBiome(): void {
    // Elevated Royal Citadel Walls enclosing the Kingdom ("المملكة — السوق الكبير")
    const wallSpots: Array<[number, number, number]> = [
      // West wall flanking Royal Gatehouse (x = -5.6)
      [-5.6, -4.4, Math.PI / 2],
      [-5.6, -1.8, Math.PI / 2],
      [-5.6, 4.4, Math.PI / 2],
      // East wall flanking Desert Gatehouse (x = +9.2)
      [9.2, -4.4, Math.PI / 2],
      [9.2, -1.8, Math.PI / 2],
      [9.2, 3.6, Math.PI / 2],
      // South curtain wall
      [-2.8, 6.2, 0],
      [0.4, 6.2, 0],
      [3.6, 6.2, 0],
      [6.6, 6.2, 0],
      // North flank walls
      [-2.8, -6.8, 0],
      [6.4, -6.8, 0],
    ];
    for (const [wx, wz, rotY] of wallSpots) {
      this.placeOnTerrain('wall.glb', wx, wz, 2.4, rotY);
    }

    // Western & Eastern Gatehouses spanning the Stage road
    this.placeOnTerrain('wall-arch.glb', -5.6, 1.28, 3.1, Math.PI / 2);
    this.placeOnTerrain('banner-red.glb', -6.0, 0.1, 1.4, Math.PI / 2);
    this.placeOnTerrain('banner-red.glb', -6.0, 2.5, 1.4, Math.PI / 2);
    this.placeOnTerrain('wall-arch.glb', 9.2, 0.55, 3.0, Math.PI / 2);

    // Corner Keep Towers
    this.placeOnTerrain('building-sample-tower-c.glb', -5.6, -6.6, 4.8, 0);
    this.placeOnTerrain('building-sample-tower-c.glb', 9.2, -6.6, 4.8, 0);
    this.placeOnTerrain('building-sample-tower-a.glb', -5.6, 6.2, 4.3, 0);
    this.placeOnTerrain('building-sample-tower-b.glb', 9.2, 6.2, 4.3, 0);

    // Grand Royal Palace crowning north side of Kingdom plaza
    this.placeOnTerrain('building-sample-house-c.glb', 1.8, -6.9, 5.2, 0);
    this.placeOnTerrain('building-sample-tower-d.glb', -1.0, -7.2, 5.8, 0);
    this.placeOnTerrain('building-sample-tower-d.glb', 4.6, -7.2, 5.8, 0);

    // Royal Fountain & Market Booths inside the Citadel
    this.placeOnTerrain('fountain-round-detail.glb', -1.8, -1.6, 1.7, 0);
    this.placeOnTerrain('stall-red.glb', -1.6, 3.6, 1.9, Math.PI * 0.25);
    this.placeOnTerrain('stall-green.glb', 4.8, 3.5, 1.9, -Math.PI * 0.25);
    this.placeOnTerrain('tent_detailedOpen.glb', 5.2, -1.8, 2.1, -Math.PI * 0.65);
    this.placeOnTerrain('building-sample-house-b.glb', -2.6, -4.0, 2.8, Math.PI * 0.15);
    this.placeOnTerrain('building-sample-house-a.glb', 6.1, -4.0, 2.8, -Math.PI * 0.2);
    this.placeOnTerrain('lantern.glb', -0.4, 2.4, 1.15, 0);
    this.placeOnTerrain('lantern.glb', 3.6, 2.4, 1.15, 0);

    // Trees framing the Kingdom exterior walls
    this.placeOnTerrain('tree_pineTallA_detailed.glb', -8.0, -7.5, 3.9, 0.3);
    this.placeOnTerrain('tree_oak.glb', 10.6, -8.2, 3.4, 1.2);
    this.placeOnTerrain('tree_oak.glb', 1.6, 8.8, 3.0, 2.0);
  }

  private buildEastDesertBiome(): void {
    // Towering Desert Sandstone Cliffs, Boulders, Ruins, Palms, and Cacti
    const desertProps: Array<[string, number, number, number, number]> = [
      ['cliff_large_rock.glb', 25.8, -6.5, 4.8, 0.4],
      ['cliff_rock.glb', 27.2, 3.8, 3.9, -0.6],
      ['cliff_rock.glb', 15.2, -7.4, 3.4, 0.8],
      ['rock_tallA.glb', 18.4, 5.8, 2.6, 0.2],
      ['rock_largeA.glb', 23.8, 6.2, 1.9, 1.3],
      ['statue_obelisk.glb', 23.8, -3.5, 4.1, -0.2],
      ['statue_columnDamaged.glb', 17.6, -4.6, 2.4, 0.5],
      ['statue_head.glb', 16.2, 4.2, 1.9, -0.7],
      ['tree_palmTall.glb', 14.4, 3.6, 3.8, 0.3],
      ['tree_palmBend.glb', 21.8, -5.2, 3.5, 1.4],
      ['tree_palmTall.glb', 25.5, 1.4, 3.9, 2.2],
      ['cactus_tall.glb', 13.8, -3.2, 1.8, 0.4],
      ['cactus_short.glb', 18.9, 3.1, 1.2, 1.1],
      ['cactus_tall.glb', 22.8, 3.8, 1.7, 2.5],
      ['cactus_short.glb', 26.2, -1.6, 1.3, 0.9],
      ['tent_smallOpen.glb', 15.6, 1.8, 1.9, Math.PI * 0.3],
      ['sign.glb', 17.8, 1.3, 1.35, -0.35],
    ];
    for (const [file, x, z, h, r] of desertProps) {
      this.placeOnTerrain(file, x, z, h, r);
    }
  }

  private buildDynamicRoads(): void {
    // 1. Curved 3D Road connecting Stage 1 Pedestal -> Bridge -> Kingdom Gate -> Stage 2 Pedestal
    this.mainRoadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-16.2, 0, 2.0),
      new THREE.Vector3(-12.6, 0, 2.15),
      new THREE.Vector3(-9.5, 0, 1.85),
      new THREE.Vector3(-5.6, 0, 1.28),
      new THREE.Vector3(-1.8, 0, 1.05),
      new THREE.Vector3(1.6, 0, 1.0),
    ]);

    const segs = 140;
    this.mainRoadSegCount = segs;
    const halfWidth = 0.62;
    const { geometry, uPerVertex } = buildTerrainHuggingRibbonGeometry(
      this.mainRoadCurve,
      segs,
      halfWidth,
      0.08,
    );
    this.mainRoadGeo = geometry;
    this.mainRoadUAttr = uPerVertex;

    const roadMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.56,
      metalness: 0.14,
      emissive: 0x3d2800,
      emissiveIntensity: 0.12,
    });
    const roadMesh = new THREE.Mesh(geometry, roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.castShadow = true;
    this.root.add(roadMesh);

    // Decorative side curb edges along Stage 1 -> Stage 2 road
    const curbGeo = buildTerrainHuggingRibbonGeometry(
      this.mainRoadCurve,
      segs,
      halfWidth + 0.14,
      0.045,
    ).geometry;
    const curbMesh = new THREE.Mesh(
      curbGeo,
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 }),
    );
    curbMesh.receiveShadow = true;
    this.root.add(curbMesh);

    // Glowing golden frontier marker crystal resting on top of the active progression frontier
    this.frontierOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe042,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.15,
        roughness: 0.2,
        metalness: 0.65,
      }),
    );
    this.frontierOrb.castShadow = true;
    this.root.add(this.frontierOrb);

    this.frontierLight = new THREE.PointLight(0xffcb3c, 1.4, 5.5, 1.8);
    this.root.add(this.frontierLight);

    // 2. Gray Stone Road extending from Stage 2 -> Eastern Kingdom Gate -> World 2 Desert
    const desertRoadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.6, 0, 1.0),
      new THREE.Vector3(5.6, 0, 0.78),
      new THREE.Vector3(9.2, 0, 0.55),
      new THREE.Vector3(14.8, 0, 0.15),
      new THREE.Vector3(20.8, 0, -0.4),
    ]);
    const desertRoad = buildTerrainHuggingRibbonGeometry(desertRoadCurve, 96, 0.54, 0.075);
    const dColors = new Float32Array(desertRoad.uPerVertex.length * 3);
    const grayCol = new THREE.Color(0x7c8492);
    for (let i = 0; i < desertRoad.uPerVertex.length; i++) {
      dColors[i * 3] = grayCol.r;
      dColors[i * 3 + 1] = grayCol.g;
      dColors[i * 3 + 2] = grayCol.b;
    }
    desertRoad.geometry.setAttribute('color', new THREE.BufferAttribute(dColors, 3));
    const desertRoadMesh = new THREE.Mesh(
      desertRoad.geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
    );
    desertRoadMesh.receiveShadow = true;
    this.root.add(desertRoadMesh);

    this.updateMainRoadColors();
  }

  private updateMainRoadColors(): void {
    if (!this.mainRoadGeo || !this.mainRoadUAttr) return;
    const colorAttr = this.mainRoadGeo.getAttribute('color') as THREE.BufferAttribute | undefined;
    const count = this.mainRoadUAttr.length;
    const arr = colorAttr ? (colorAttr.array as Float32Array) : new Float32Array(count * 3);

    const goldBright = new THREE.Color(0xffd22e);
    const goldEdge = new THREE.Color(0xf59e0b);
    const stoneGray = new THREE.Color(0x7c8492);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const u = this.mainRoadUAttr[i];
      if (this.progress01 > 0 && u <= this.progress01) {
        // Subtle center gold crest with warm amber highlight near active frontier
        const distFromHead = Math.max(0, this.progress01 - u);
        c.copy(goldEdge).lerp(goldBright, distFromHead < 0.06 ? 1 : 0.72);
      } else {
        c.copy(stoneGray);
      }
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }

    if (colorAttr) {
      colorAttr.needsUpdate = true;
    } else {
      this.mainRoadGeo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }

    if (this.frontierOrb && this.frontierLight) {
      if (this.progress01 > 0.01 && this.progress01 < 0.999) {
        const pt = this.mainRoadCurve.getPointAt(this.progress01);
        const h = getWorldMapTerrainHeight(pt.x, pt.z);
        this.frontierOrb.position.set(pt.x, h + 0.55, pt.z);
        this.frontierLight.position.set(pt.x, h + 0.9, pt.z);
        this.frontierOrb.visible = true;
        this.frontierLight.intensity = 1.4;
      } else {
        this.frontierOrb.visible = false;
        this.frontierLight.intensity = 0;
      }
    }
  }

  private buildStagePedestals(): void {
    const specs: Array<{
      id: WorldMapNodeId;
      title: string;
      subtitle: string;
      tone: 'village' | 'kingdom' | 'desert';
    }> = [
      { id: 'stage1', title: '١. المتجر الأول', subtitle: 'القرى والأطراف', tone: 'village' },
      { id: 'stage2_market', title: '٢. السوق الكبير', subtitle: 'قلب المملكة', tone: 'kingdom' },
      { id: 'world2_desert', title: 'الصحراء — قريباً', subtitle: 'العالم الثاني', tone: 'desert' },
    ];

    for (const s of specs) {
      const coords = WORLD_MAP_NODE_COORDS[s.id];
      const baseY = getWorldMapTerrainHeight(coords.x, coords.z);

      const group = new THREE.Group();
      group.position.set(coords.x, baseY, coords.z);
      this.root.add(group);

      const baseStone = new THREE.Mesh(
        new THREE.CylinderGeometry(1.52, 1.72, 0.36, 28),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.18 }),
      );
      baseStone.position.y = 0.14;
      baseStone.castShadow = true;
      baseStone.receiveShadow = true;
      group.add(baseStone);

      const ringMat = new THREE.MeshStandardMaterial({
        color: s.tone === 'village' ? 0xf59e0b : 0x64748b,
        emissive: s.tone === 'village' ? 0xd97706 : 0x000000,
        emissiveIntensity: s.tone === 'village' ? 0.35 : 0,
        roughness: 0.32,
        metalness: 0.72,
      });
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.14, 14, 36), ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.31;
      ringMesh.castShadow = true;
      group.add(ringMesh);

      const discMat = new THREE.MeshStandardMaterial({
        color: s.tone === 'village' ? 0x1e3a5f : 0x2a3346,
        roughness: 0.45,
        metalness: 0.2,
      });
      const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.08, 28), discMat);
      discMesh.position.y = 0.3;
      discMesh.receiveShadow = true;
      group.add(discMesh);

      // Decorative center emblem per node
      if (s.id === 'stage1') {
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.38, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfcd34d,
            emissive: 0xd97706,
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.8,
          }),
        );
        star.position.y = 0.56;
        group.add(star);
      } else if (s.id === 'stage2_market') {
        const crownTor = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.32, 0.34, 8),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xb45309,
            emissiveIntensity: 0.35,
            roughness: 0.25,
            metalness: 0.85,
          }),
        );
        crownTor.position.y = 0.52;
        group.add(crownTor);
      }

      // Beacon ring (glows when unlocked)
      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beaconMesh = new THREE.Mesh(new THREE.RingGeometry(1.56, 1.86, 36), beaconMat);
      beaconMesh.rotation.x = -Math.PI / 2;
      beaconMesh.position.y = 0.18;
      group.add(beaconMesh);

      // 3D Padlock group for locked stages
      const lockGroup = create3dPadlock();
      lockGroup.position.set(0, 0.75, 0);
      group.add(lockGroup);

      // Floating high-contrast Arabic canvas nameplate sprite
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 148;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
      );
      sprite.position.set(0, 2.35, -0.5);
      sprite.scale.set(4.1, 1.18, 1);
      group.add(sprite);

      // Generous raycast picking cylinder for mouse & touch
      const hitCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(2.25, 2.25, 2.8, 16),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitCyl.position.y = 1.25;
      hitCyl.userData = { mapNodeId: s.id };
      group.add(hitCyl);
      this.pickTargets.push(hitCyl);

      this.pedestals.set(s.id, {
        id: s.id,
        pos: new THREE.Vector3(coords.x, baseY, coords.z),
        baseGroup: group,
        ringMat,
        discMat,
        beaconMesh,
        beaconMat,
        lockGroup,
        plaqueSprite: sprite,
        plaqueCanvas: canvas,
        plaqueTex: tex,
        lastPlaqueKey: '',
      });
    }

    this.updatePedestalVisuals();
  }

  private updatePedestalVisuals(): void {
    const ped1 = this.pedestals.get('stage1');
    if (ped1) {
      const isSelected = this.selectedNode === 'stage1';
      ped1.lockGroup.visible = false;
      ped1.beaconMesh.visible = true;
      ped1.ringMat.color.setHex(0xfbbf24);
      ped1.ringMat.emissive.setHex(0xd97706);
      ped1.ringMat.emissiveIntensity = isSelected ? 0.72 : 0.4;
      ped1.discMat.color.setHex(this.stage1Completed ? 0x166534 : 0x1e3a5f);
      const sub = this.stage1Completed ? 'مكتمل ١٠٠٪ ✦ لعب حر' : `التقدم ${this.progressPercent}%`;
      const key = `1:${this.progressPercent}:${this.stage1Completed ? 1 : 0}:${isSelected ? 1 : 0}`;
      if (ped1.lastPlaqueKey !== key) {
        ped1.lastPlaqueKey = key;
        drawMapNodePlaque(ped1.plaqueCanvas, '١. المتجر الأول', sub, 'gold', isSelected);
        ped1.plaqueTex.needsUpdate = true;
      }
    }

    const ped2 = this.pedestals.get('stage2_market');
    if (ped2) {
      const isSelected = this.selectedNode === 'stage2_market';
      const unlocked = this.stage1Completed;
      ped2.lockGroup.visible = !unlocked;
      ped2.beaconMesh.visible = unlocked;
      ped2.ringMat.color.setHex(unlocked ? 0xfbbf24 : 0x64748b);
      ped2.ringMat.emissive.setHex(unlocked ? 0xeab308 : 0x000000);
      ped2.ringMat.emissiveIntensity = unlocked ? (isSelected ? 0.85 : 0.45) : 0;
      ped2.discMat.color.setHex(unlocked ? 0x7c2d12 : 0x2d3648);
      const sub = unlocked ? 'مفتوح ✦ اضغط للانتقال' : `مقفل — ${this.progressPercent}%`;
      const key = `2:${this.progressPercent}:${unlocked ? 1 : 0}:${isSelected ? 1 : 0}`;
      if (ped2.lastPlaqueKey !== key) {
        ped2.lastPlaqueKey = key;
        drawMapNodePlaque(
          ped2.plaqueCanvas,
          '٢. السوق الكبير',
          sub,
          unlocked ? 'gold' : 'locked',
          isSelected,
        );
        ped2.plaqueTex.needsUpdate = true;
      }
    }

    const ped3 = this.pedestals.get('world2_desert');
    if (ped3) {
      const isSelected = this.selectedNode === 'world2_desert';
      ped3.lockGroup.visible = true;
      ped3.beaconMesh.visible = false;
      ped3.ringMat.color.setHex(0x8a795d);
      ped3.ringMat.emissive.setHex(0x000000);
      ped3.ringMat.emissiveIntensity = 0;
      ped3.discMat.color.setHex(0x473e30);
      const key = `3:${isSelected ? 1 : 0}`;
      if (ped3.lastPlaqueKey !== key) {
        ped3.lastPlaqueKey = key;
        drawMapNodePlaque(
          ped3.plaqueCanvas,
          'الصحراء — قريباً',
          'العالم الثاني (مقفل)',
          'desert',
          isSelected,
        );
        ped3.plaqueTex.needsUpdate = true;
      }
    }
  }

  private buildYouMarkerAndSelectionRing(): void {
    // Glowing 3D Golden Pointer + "أنت" badge
    const pinCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.72, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffcf2e,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.75,
      }),
    );
    pinCone.rotation.x = Math.PI;
    this.youArrowMesh = pinCone;
    this.youMarkerGroup.add(pinCone);

    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 256;
    badgeCanvas.height = 112;
    const ctx = badgeCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(22, 14, 212, 76, 38);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 42px "Cairo", "Tajawal", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('أنت', 128, 54);
    }
    const tex = new THREE.CanvasTexture(badgeCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const youSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
    );
    youSprite.position.set(0, 0.85, 0);
    youSprite.scale.set(2.1, 0.92, 1);
    this.youMarkerGroup.add(youSprite);

    const s1 = WORLD_MAP_NODE_COORDS.stage1;
    this.youMarkerGroup.position.set(
      s1.x,
      getWorldMapTerrainHeight(s1.x, s1.z) + 1.48,
      s1.z,
    );
    this.root.add(this.youMarkerGroup);

    // Selected node bright cyan halo ring
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.02, 40),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.set(s1.x, getWorldMapTerrainHeight(s1.x, s1.z) + 0.16, s1.z);
    this.root.add(this.selectionRing);
  }

  public dispose(): void {
    this.disposed = true;
    for (const ped of this.pedestals.values()) {
      ped.plaqueTex.dispose();
    }
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (!m.userData?.sharedAssetTemplate) {
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        } else if (m.userData?.ownsClonedMaterial) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sp = obj as THREE.Sprite;
        sp.material.map?.dispose();
        sp.material.dispose();
      }
    });
    if (this.root.parent) {
      this.root.parent.remove(this.root);
    }
    this.pedestals.clear();
  }
}

function buildTerrainHuggingRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number,
  yOffset: number,
): { geometry: THREE.BufferGeometry; uPerVertex: Float32Array } {
  const vertexCount = (segments + 1) * 2;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const uPerVertex = new Float32Array(vertexCount);
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    curve.getTangentAt(u, tangent);
    tangent.y = 0;
    if (tangent.lengthSq() < 1e-6) tangent.set(1, 0, 0);
    tangent.normalize();
    side.crossVectors(up, tangent).normalize();

    const lx = pt.x - side.x * halfWidth;
    const lz = pt.z - side.z * halfWidth;
    const ly = getWorldMapTerrainHeight(lx, lz) + yOffset;

    const rx = pt.x + side.x * halfWidth;
    const rz = pt.z + side.z * halfWidth;
    const ry = getWorldMapTerrainHeight(rx, rz) + yOffset;

    const vi = i * 2;
    positions[vi * 3] = lx;
    positions[vi * 3 + 1] = ly;
    positions[vi * 3 + 2] = lz;

    positions[(vi + 1) * 3] = rx;
    positions[(vi + 1) * 3 + 1] = ry;
    positions[(vi + 1) * 3 + 2] = rz;

    uvs[vi * 2] = 0;
    uvs[vi * 2 + 1] = u;
    uvs[(vi + 1) * 2] = 1;
    uvs[(vi + 1) * 2 + 1] = u;

    uPerVertex[vi] = u;
    uPerVertex[vi + 1] = u;

    if (i < segments) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, uPerVertex };
}

function create3dPadlock(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.38, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.3,
      metalness: 0.72,
    }),
  );
  body.castShadow = true;
  g.add(body);

  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.048, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );
  shackle.position.y = 0.18;
  g.add(shackle);
  return g;
}

function drawMapNodePlaque(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
  style: 'gold' | 'locked' | 'desert',
  selected: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 10, 0, h - 10);
  if (style === 'gold') {
    grad.addColorStop(0, '#fff9db');
    grad.addColorStop(1, '#f4d06f');
  } else if (style === 'desert') {
    grad.addColorStop(0, '#fde6c4');
    grad.addColorStop(1, '#d4a360');
  } else {
    grad.addColorStop(0, '#334155');
    grad.addColorStop(1, '#1e293b');
  }

  ctx.fillStyle = grad;
  ctx.strokeStyle = selected
    ? '#38bdf8'
    : style === 'gold'
      ? '#92400e'
      : style === 'desert'
        ? '#78350f'
        : '#94a3b8';
  ctx.lineWidth = selected ? 10 : 7;
  ctx.beginPath();
  ctx.roundRect(12, 12, w - 24, h - 24, 28);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 35px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = style === 'locked' ? '#f8fafc' : '#2b1900';
  ctx.fillText(title, w * 0.5, h * 0.37);

  ctx.font = '700 24px "Cairo", "Tajawal", sans-serif';
  ctx.fillStyle = style === 'locked' ? '#cbd5e1' : style === 'desert' ? '#612d00' : '#7c4300';
  ctx.fillText(subtitle, w * 0.5, h * 0.71);
}
