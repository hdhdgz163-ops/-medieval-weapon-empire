import * as THREE from 'three';
import { MaterialTextureSet } from './textures';
import { WeaponId, WeaponVisualTier } from './types';

export interface ShopMaterials {
  floor: THREE.MeshStandardMaterial;
  woodFloor: THREE.MeshStandardMaterial;
  cobble: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  woodWall: THREE.MeshStandardMaterial;
  stoneRelief: THREE.MeshStandardMaterial;
  stoneRackTrim: THREE.MeshStandardMaterial;
  whiteMarble: THREE.MeshStandardMaterial;
  carvedStone: THREE.MeshStandardMaterial;
  darkStone: THREE.MeshStandardMaterial;
  cobwebMat: THREE.MeshBasicMaterial;
  plaster: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  lightWood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  obsidianIron: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  cobalt: THREE.MeshStandardMaterial;
  emerald: THREE.MeshStandardMaterial;
  ruby: THREE.MeshStandardMaterial;
  rug: THREE.MeshStandardMaterial;
  hearthStone: THREE.MeshStandardMaterial;
  ember: THREE.MeshStandardMaterial;
  arcaneGlow: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  feathers: THREE.MeshStandardMaterial;
  shadowDisc: THREE.MeshBasicMaterial;
  // Tier 3 Realistic Iron Blacksmith PBR Materials
  forgedIron: THREE.MeshStandardMaterial;
  honedSteel: THREE.MeshStandardMaterial;
  basaltStone: THREE.MeshStandardMaterial;
  ashlarStone: THREE.MeshStandardMaterial;
  limestoneInlay: THREE.MeshStandardMaterial;
  ironFloorSlab: THREE.MeshStandardMaterial;
  charredOak: THREE.MeshStandardMaterial;
  ashWood: THREE.MeshStandardMaterial;
  goldTrimAccent: THREE.MeshStandardMaterial;
  coalBed: THREE.MeshStandardMaterial;
  hotBillet: THREE.MeshStandardMaterial;
  // Photorealistic 3D Masonry & Mortar Bed Materials
  mortarBed: THREE.MeshStandardMaterial;
  realStoneBlock: THREE.MeshStandardMaterial;
  // Photorealistic 3D Wood Plank & Timber Seam Materials
  realWoodPlank: THREE.MeshStandardMaterial;
  woodSubfloor: THREE.MeshStandardMaterial;
  woodJoineryPeg: THREE.MeshStandardMaterial;
  // Photorealistic 3D Red Brick Masonry & Firebox Materials
  realBrickBlock: THREE.MeshStandardMaterial;
  realBrickSurface: THREE.MeshStandardMaterial;
  realBrickFirebox: THREE.MeshStandardMaterial;
  // Shared fabric/leather PBR maps for tinted character garments & equipment
  fabricNormalMap: THREE.CanvasTexture;
  fabricRoughnessMap: THREE.CanvasTexture;
  leatherNormalMap: THREE.CanvasTexture;
  leatherRoughnessMap: THREE.CanvasTexture;
}

export function createTintedFabricMaterial(
  mats: ShopMaterials,
  color: number,
  roughness = 0.86,
  metalness = 0.03,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    normalMap: mats.fabricNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: mats.fabricRoughnessMap,
    roughness,
    metalness,
  });
}

export function createTintedLeatherMaterial(
  mats: ShopMaterials,
  color: number,
  roughness = 0.74,
  metalness = 0.04,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    normalMap: mats.leatherNormalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: mats.leatherRoughnessMap,
    roughness,
    metalness,
  });
}

export function createShopMaterials(textures: MaterialTextureSet): ShopMaterials {
  return {
    floor: new THREE.MeshStandardMaterial({
      color: 0xb2ab9b,
      map: textures.floorAlbedo,
      bumpMap: textures.floorBump,
      bumpScale: 0.048,
      roughness: 0.84,
      metalness: 0.02,
    }),
    woodFloor: new THREE.MeshStandardMaterial({
      color: 0xdcc2a4,
      map: textures.woodFloorAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: textures.realWoodRoughness,
      bumpMap: textures.woodFloorBump,
      bumpScale: 0.042,
      roughness: 0.86,
      metalness: 0.0,
    }),
    cobble: new THREE.MeshStandardMaterial({
      color: 0xe6dfd4,
      map: textures.cobbleAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: textures.realStoneRoughness,
      bumpMap: textures.cobbleBump,
      bumpScale: 0.045,
      roughness: 0.92,
      metalness: 0.03,
    }),
    wall: new THREE.MeshStandardMaterial({
      color: 0xc8c3b6,
      map: textures.wallAlbedo,
      bumpMap: textures.wallBump,
      bumpScale: 0.048,
      roughness: 0.88,
      metalness: 0.02,
    }),
    woodWall: new THREE.MeshStandardMaterial({
      color: 0xd8c0a6,
      map: textures.woodWallAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.realWoodRoughness,
      bumpMap: textures.woodBump,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.0,
    }),
    stoneRelief: new THREE.MeshStandardMaterial({
      color: 0xf4f1e8,
      map: textures.stoneReliefAlbedo,
      roughness: 0.72,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    stoneRackTrim: new THREE.MeshStandardMaterial({
      color: 0xf5f2ea,
      map: textures.stoneRackTrimAlbedo,
      roughness: 0.7,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    whiteMarble: new THREE.MeshStandardMaterial({
      color: 0xe7dfd0,
      map: textures.chiseledStoneAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughnessMap: textures.realStoneRoughness,
      roughness: 0.78,
      metalness: 0.02,
    }),
    carvedStone: new THREE.MeshStandardMaterial({
      color: 0x9da2aa,
      map: textures.chiseledStoneAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughnessMap: textures.realStoneRoughness,
      roughness: 0.85,
      metalness: 0.03,
    }),
    darkStone: new THREE.MeshStandardMaterial({
      color: 0x5c6069,
      map: textures.chiseledStoneAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.76, 0.76),
      roughnessMap: textures.realStoneRoughness,
      roughness: 0.89,
      metalness: 0.03,
    }),
    cobwebMat: new THREE.MeshBasicMaterial({
      map: textures.cobwebAlpha,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    plaster: new THREE.MeshStandardMaterial({
      color: 0xdccaa9,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0xe3cfb8,
      map: textures.woodAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.realWoodRoughness,
      bumpMap: textures.woodBump,
      bumpScale: 0.042,
      roughness: 0.82,
      metalness: 0.0,
    }),
    lightWood: new THREE.MeshStandardMaterial({
      color: 0xf0dcc2,
      map: textures.woodAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: textures.realWoodRoughness,
      roughness: 0.8,
      metalness: 0.0,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      color: 0x7c5b40,
      map: textures.realWoodAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.realWoodRoughness,
      bumpMap: textures.realWoodBump,
      bumpScale: 0.04,
      roughness: 0.85,
      metalness: 0.0,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x3b414b,
      normalMap: textures.forgedIronNormal,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: textures.forgedIronRoughness,
      roughness: 0.48,
      metalness: 0.82,
      envMapIntensity: 1.05,
    }),
    obsidianIron: new THREE.MeshStandardMaterial({
      color: 0x262b33,
      normalMap: textures.forgedIronNormal,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: textures.forgedIronRoughness,
      roughness: 0.54,
      metalness: 0.78,
      envMapIntensity: 1.02,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xbac4cf,
      roughnessMap: textures.brushedSteelRoughness,
      bumpMap: textures.brushedSteelBump,
      bumpScale: 0.016,
      roughness: 0.36,
      metalness: 0.88,
      envMapIntensity: 1.02,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xdba53e,
      roughnessMap: textures.brushedSteelRoughness,
      bumpMap: textures.brushedSteelBump,
      bumpScale: 0.014,
      roughness: 0.33,
      metalness: 0.86,
      envMapIntensity: 1.08,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xac6a32,
      roughnessMap: textures.brushedSteelRoughness,
      bumpMap: textures.brushedSteelBump,
      bumpScale: 0.016,
      roughness: 0.4,
      metalness: 0.82,
      envMapIntensity: 1.05,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x734024,
      map: textures.leatherAlbedo,
      normalMap: textures.leatherNormal,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: textures.leatherRoughness,
      roughness: 0.76,
      metalness: 0.04,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0x942f1e,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.fabricRoughness,
      roughness: 0.84,
      metalness: 0.03,
    }),
    cobalt: new THREE.MeshStandardMaterial({
      color: 0x2c567d,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.fabricRoughness,
      roughness: 0.82,
      metalness: 0.04,
    }),
    emerald: new THREE.MeshStandardMaterial({
      color: 0x326e47,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.fabricRoughness,
      roughness: 0.84,
      metalness: 0.03,
    }),
    ruby: new THREE.MeshStandardMaterial({
      color: 0xe62943,
      emissive: 0xa81126,
      emissiveIntensity: 1.2,
      roughness: 0.16,
      metalness: 0.24,
    }),
    rug: new THREE.MeshStandardMaterial({
      color: 0x7d2618,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.fabricRoughness,
      roughness: 0.92,
      metalness: 0.01,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    hearthStone: new THREE.MeshStandardMaterial({
      color: 0x736e66,
      map: textures.wallAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: textures.realStoneRoughness,
      bumpMap: textures.wallBump,
      bumpScale: 0.048,
      roughness: 0.9,
      metalness: 0.02,
    }),
    ember: new THREE.MeshStandardMaterial({
      color: 0xff6e1a,
      emissive: 0xff4d08,
      emissiveIntensity: 2.2,
      roughness: 0.48,
      metalness: 0.1,
    }),
    arcaneGlow: new THREE.MeshStandardMaterial({
      color: 0x62d9ff,
      emissive: 0x26b2f2,
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.2,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x3f97ba,
      roughness: 0.14,
      metalness: 0.2,
    }),
    grass: new THREE.MeshStandardMaterial({
      color: 0x456f2d,
      roughness: 0.92,
      metalness: 0.0,
    }),
    foliage: new THREE.MeshStandardMaterial({
      color: 0x376627,
      roughness: 0.86,
      metalness: 0.02,
    }),
    foliageLight: new THREE.MeshStandardMaterial({
      color: 0x4c7e32,
      roughness: 0.84,
      metalness: 0.02,
    }),
    roofTerracotta: new THREE.MeshStandardMaterial({
      color: 0xb94a2e,
      roughness: 0.78,
      metalness: 0.02,
    }),
    roofSlate: new THREE.MeshStandardMaterial({
      color: 0x455a6e,
      roughness: 0.76,
      metalness: 0.08,
    }),
    feathers: new THREE.MeshStandardMaterial({
      color: 0xf4eee0,
      roughness: 0.84,
      metalness: 0.0,
    }),
    shadowDisc: new THREE.MeshBasicMaterial({
      map: textures.shadowDisc,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    }),
    forgedIron: new THREE.MeshStandardMaterial({
      color: 0xc2ccd8,
      map: textures.forgedIronAlbedo,
      normalMap: textures.forgedIronNormal,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughnessMap: textures.forgedIronRoughness,
      roughness: 0.54,
      metalness: 0.68,
      envMapIntensity: 1.32,
    }),
    honedSteel: new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      map: textures.brushedSteelAlbedo,
      roughnessMap: textures.brushedSteelRoughness,
      bumpMap: textures.brushedSteelBump,
      bumpScale: 0.018,
      roughness: 0.34,
      metalness: 0.86,
      envMapIntensity: 1.3,
    }),
    basaltStone: new THREE.MeshStandardMaterial({
      color: 0x9fa2a8,
      map: textures.basaltWallAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.82, 0.82),
      bumpMap: textures.basaltWallBump,
      bumpScale: 0.05,
      roughnessMap: textures.basaltWallRoughness,
      roughness: 0.9,
      metalness: 0.04,
    }),
    ashlarStone: new THREE.MeshStandardMaterial({
      color: 0xa29c90,
      map: textures.wallAlbedo,
      bumpMap: textures.wallBump,
      bumpScale: 0.05,
      roughness: 0.84,
      metalness: 0.04,
    }),
    limestoneInlay: new THREE.MeshStandardMaterial({
      color: 0xd9cdb8,
      bumpMap: textures.floorBump,
      bumpScale: 0.025,
      roughness: 0.66,
      metalness: 0.06,
    }),
    ironFloorSlab: new THREE.MeshStandardMaterial({
      color: 0x94918c,
      map: textures.ironFloorSlabAlbedo,
      bumpMap: textures.ironFloorSlabBump,
      bumpScale: 0.052,
      roughnessMap: textures.ironFloorSlabRoughness,
      roughness: 0.78,
      metalness: 0.08,
    }),
    charredOak: new THREE.MeshStandardMaterial({
      color: 0xa68973,
      map: textures.charredOakAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughnessMap: textures.realWoodRoughness,
      bumpMap: textures.charredOakBump,
      bumpScale: 0.042,
      roughness: 0.89,
      metalness: 0.0,
    }),
    ashWood: new THREE.MeshStandardMaterial({
      color: 0xc29e7e,
      map: textures.woodAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.realWoodRoughness,
      bumpMap: textures.woodBump,
      bumpScale: 0.032,
      roughness: 0.85,
      metalness: 0.0,
    }),
    goldTrimAccent: new THREE.MeshStandardMaterial({
      color: 0xb88c3e,
      roughnessMap: textures.brushedSteelRoughness,
      bumpMap: textures.brushedSteelBump,
      bumpScale: 0.014,
      roughness: 0.44,
      metalness: 0.78,
      envMapIntensity: 1.2,
    }),
    coalBed: new THREE.MeshStandardMaterial({
      color: 0x241712,
      emissive: 0xff3b04,
      emissiveIntensity: 1.65,
      roughness: 0.72,
      metalness: 0.08,
    }),
    hotBillet: new THREE.MeshStandardMaterial({
      color: 0xff8d29,
      emissive: 0xff4500,
      emissiveIntensity: 2.35,
      roughness: 0.36,
      metalness: 0.4,
    }),
    mortarBed: new THREE.MeshStandardMaterial({
      color: 0x766e62,
      map: textures.mortarBedAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.97,
      metalness: 0.0,
    }),
    realStoneBlock: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.realStoneAlbedo,
      normalMap: textures.realStoneNormal,
      normalScale: new THREE.Vector2(1.12, 1.12),
      roughnessMap: textures.realStoneRoughness,
      aoMap: textures.realStoneAo,
      aoMapIntensity: 0.72,
      roughness: 0.9,
      metalness: 0.02,
      vertexColors: true,
    }),
    realWoodPlank: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.realWoodAlbedo,
      normalMap: textures.realWoodNormal,
      normalScale: new THREE.Vector2(1.18, 1.18),
      roughnessMap: textures.realWoodRoughness,
      aoMap: textures.realWoodAo,
      aoMapIntensity: 0.68,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 1.05,
      vertexColors: true,
    }),
    woodSubfloor: new THREE.MeshStandardMaterial({
      color: 0x22160e,
      roughness: 0.96,
      metalness: 0.0,
    }),
    woodJoineryPeg: new THREE.MeshStandardMaterial({
      color: 0x4c3422,
      roughness: 0.86,
      metalness: 0.02,
    }),
    realBrickBlock: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.realBrickAlbedo,
      normalMap: textures.realBrickNormal,
      normalScale: new THREE.Vector2(1.18, 1.18),
      roughnessMap: textures.realBrickRoughness,
      aoMap: textures.realBrickAo,
      aoMapIntensity: 0.78,
      roughness: 0.91,
      metalness: 0.02,
      vertexColors: true,
    }),
    realBrickSurface: new THREE.MeshStandardMaterial({
      color: 0xe6d6cc,
      map: textures.realBrickAlbedo,
      normalMap: textures.realBrickNormal,
      normalScale: new THREE.Vector2(1.12, 1.12),
      roughnessMap: textures.realBrickRoughness,
      bumpMap: textures.realBrickBump,
      bumpScale: 0.04,
      roughness: 0.92,
      metalness: 0.02,
    }),
    realBrickFirebox: new THREE.MeshStandardMaterial({
      color: 0x947466,
      map: textures.realBrickAlbedo,
      normalMap: textures.realBrickNormal,
      normalScale: new THREE.Vector2(1.16, 1.16),
      roughnessMap: textures.realBrickRoughness,
      bumpMap: textures.realBrickBump,
      bumpScale: 0.044,
      roughness: 0.95,
      metalness: 0.02,
    }),
    fabricNormalMap: textures.fabricNormal,
    fabricRoughnessMap: textures.fabricRoughness,
    leatherNormalMap: textures.leatherNormal,
    leatherRoughnessMap: textures.leatherRoughness,
  };
}

function getTrimMaterial(mats: ShopMaterials, tier: WeaponVisualTier): THREE.MeshStandardMaterial {
  if (tier >= 3) return mats.brass;
  if (tier === 2) return mats.bronze;
  return mats.darkWood;
}

// 1. WOODEN SWORD (سيف خشبي) — carved oak blade, central ridge, wooden crossguard, wrapped grip
function buildWoodenSword(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = getTrimMaterial(mats, tier);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.24, 8), mats.leather);
  grip.position.y = 0.12;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), trim);
  pommel.position.y = 0.0;
  g.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.048, 0.075), mats.darkWood);
  guard.position.y = 0.25;
  g.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.62, 0.028), mats.lightWood);
  blade.position.y = 0.58;
  g.add(blade);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.56, 0.038), mats.wood);
  spine.position.y = 0.56;
  g.add(spine);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.14, 4), mats.lightWood);
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1.1, 1, 0.38);
  tip.position.y = 0.96;
  g.add(tip);

  if (tier >= 2) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.082), trim);
    collar.position.y = 0.26;
    g.add(collar);
  }
  return g;
}

// 2. WOODEN DAGGER (خنجر خشبي) — compact carved leaf blade, twine handle
function buildWoodenDagger(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = getTrimMaterial(mats, tier);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.18, 8), mats.leather);
  grip.position.y = 0.1;
  g.add(grip);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.045, 8), trim);
  cap.position.y = 0.0;
  g.add(cap);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.055), mats.darkWood);
  guard.position.y = 0.2;
  g.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.31, 0.024), mats.lightWood);
  blade.position.y = 0.37;
  g.add(blade);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 4), mats.lightWood);
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1.0, 1, 0.4);
  tip.position.y = 0.59;
  g.add(tip);

  return g;
}

// 3. STONE DAGGER (خنجر حجري) — chiseled dark basalt blade + sinew lashing + timber grip
function buildStoneDagger(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.brass : mats.leather;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.2, 8), mats.wood);
  grip.position.y = 0.11;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036, 0), mats.darkStone);
  pommel.position.y = 0.0;
  g.add(pommel);

  // Sinew/leather cross-lashing collar instead of metal crossguard
  const lash = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.052, 0.068), trim);
  lash.position.y = 0.22;
  g.add(lash);

  // Tapered chiseled basalt blade
  const bladeCore = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.44, 4), mats.darkStone);
  bladeCore.rotation.y = Math.PI / 4;
  bladeCore.scale.set(1.05, 1, 0.42);
  bladeCore.position.y = 0.46;
  g.add(bladeCore);

  const edgeHighlight = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.38, 4), mats.carvedStone);
  edgeHighlight.rotation.y = Math.PI / 4;
  edgeHighlight.scale.set(0.85, 1, 0.52);
  edgeHighlight.position.y = 0.45;
  g.add(edgeHighlight);

  return g;
}

// 4. STONE AXE (فأس حجري) — sturdy ash haft, heavy chiseled granite double/bearded head + bindings
function buildStoneAxe(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.brass : mats.leather;

  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.94, 8), mats.darkWood);
  haft.position.y = 0.47;
  g.add(haft);

  const buttCap = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.08, 6), mats.carvedStone);
  buttCap.rotation.x = Math.PI;
  buttCap.position.y = -0.02;
  g.add(buttCap);

  // Heavy chiseled stone axe head socket & curved blades
  const socket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.11), mats.darkStone);
  socket.position.y = 0.78;
  g.add(socket);

  const mainBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.058), mats.carvedStone);
  mainBlade.position.set(0.15, 0.79, 0);
  mainBlade.rotation.z = -0.1;
  g.add(mainBlade);

  const bevelEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.032), mats.whiteMarble);
  bevelEdge.position.set(0.27, 0.79, 0);
  bevelEdge.rotation.z = -0.1;
  g.add(bevelEdge);

  const backLug = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.075), mats.darkStone);
  backLug.position.set(-0.11, 0.79, 0);
  g.add(backLug);

  // Crossed leather / bronze bindings locking stone head to haft
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.125), trim);
  strap1.position.y = 0.85;
  strap1.rotation.z = 0.38;
  g.add(strap1);
  const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.125), trim);
  strap2.position.y = 0.72;
  strap2.rotation.z = -0.38;
  g.add(strap2);

  return g;
}

// 5. STONE WARHAMMER (مطرقة حجرية) — thick carved monolith granite hammerhead + iron bands
function buildStoneWarhammer(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const collarMat = tier >= 3 ? mats.brass : mats.iron;

  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.96, 8), mats.darkWood);
  haft.position.y = 0.48;
  g.add(haft);

  const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8), mats.leather);
  gripWrap.position.y = 0.2;
  g.add(gripWrap);

  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.07, 8), collarMat);
  pommel.position.y = 0.02;
  g.add(pommel);

  // Massive monolithic granite hammerhead
  const headCenter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.24), mats.carvedStone);
  headCenter.position.y = 0.84;
  g.add(headCenter);

  // Chamfered striking faces
  [-0.245, 0.245].forEach((fx) => {
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.26), mats.darkStone);
    face.position.set(fx, 0.84, 0);
    g.add(face);
  });

  // Reinforcing metal straps around stone block
  [-0.12, 0.12].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.26), collarMat);
    band.position.set(bx, 0.84, 0);
    g.add(band);
  });

  const topSpike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 4), mats.darkStone);
  topSpike.rotation.y = Math.PI / 4;
  topSpike.position.y = 1.01;
  g.add(topSpike);

  return g;
}

// 6. STONE SWORD (سيف حجري) — broad chiseled limestone/basalt greatsword blade with bronze crossguard
function buildStoneSword(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const guardMat = tier >= 3 ? mats.brass : mats.bronze;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.28, 8), mats.leather);
  grip.position.y = 0.14;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), mats.carvedStone);
  pommel.position.y = 0.0;
  g.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.064, 0.092), guardMat);
  guard.position.y = 0.29;
  g.add(guard);

  // Winged guard tips
  [-0.19, 0.19].forEach((gx) => {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.08, 4), mats.darkStone);
    tip.rotation.z = gx < 0 ? Math.PI / 2 : -Math.PI / 2;
    tip.position.set(gx, 0.29, 0);
    g.add(tip);
  });

  // Broad chiseled stone blade with beveled pale ridge
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.68, 0.042), mats.carvedStone);
  blade.position.y = 0.66;
  g.add(blade);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.056), mats.whiteMarble);
  ridge.position.y = 0.65;
  g.add(ridge);

  const point = new THREE.Mesh(new THREE.ConeGeometry(0.086, 0.19, 4), mats.carvedStone);
  point.rotation.y = Math.PI / 4;
  point.scale.set(1.1, 1, 0.42);
  point.position.y = 1.09;
  g.add(point);

  return g;
}

// 7. IRON DAGGER (خنجر حديدي) — forged double-edged steel dagger, curved guard, leather grip, iron pommel
function buildIronDagger(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.goldTrimAccent : mats.forgedIron;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 10), mats.leather);
  grip.position.y = 0.11;
  g.add(grip);

  // Leather cord rings
  for (const ry of [0.06, 0.11, 0.16]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 12), mats.obsidianIron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }

  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.055, 8), trim);
  pommel.position.y = 0.0;
  g.add(pommel);

  // Curved forged crossguard
  const guardCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.056), mats.forgedIron);
  guardCore.position.y = 0.215;
  g.add(guardCore);
  [-0.095, 0.095].forEach((qx) => {
    const quillon = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), trim);
    quillon.position.set(qx, 0.206, 0);
    g.add(quillon);
  });

  // Tapered double-edged forged steel blade + central fuller ridge
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.34, 0.022), mats.honedSteel);
  blade.position.y = 0.4;
  g.add(blade);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.029), mats.forgedIron);
  spine.position.y = 0.385;
  g.add(spine);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 4), mats.honedSteel);
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1.02, 1, 0.34);
  tip.position.y = 0.65;
  g.add(tip);

  return g;
}

// 8. IRON AXE (فأس حديدي) — bearded forged iron axe head with bright honed cutting bevel & riveted straps
function buildIronAxe(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.goldTrimAccent : mats.forgedIron;

  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.96, 10), mats.charredOak);
  haft.position.y = 0.48;
  g.add(haft);

  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.026, 0.075, 8), mats.forgedIron);
  buttCap.position.y = 0.0;
  g.add(buttCap);

  // Iron socket & riveted side langets
  const socket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.088), mats.forgedIron);
  socket.position.y = 0.8;
  g.add(socket);

  const langet = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.32, 0.074), mats.forgedIron);
  langet.position.y = 0.72;
  g.add(langet);

  // Crescent bearded iron axe cheek + bright honed cutting bevel
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.25, 0.042), mats.forgedIron);
  cheek.position.set(0.125, 0.79, 0);
  cheek.rotation.z = -0.1;
  g.add(cheek);

  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.034), mats.forgedIron);
  beard.position.set(0.145, 0.65, 0);
  beard.rotation.z = 0.22;
  g.add(beard);

  const edgeArc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.024, 14, 1, false, -0.78, 1.56), mats.honedSteel);
  edgeArc.rotation.x = Math.PI / 2;
  edgeArc.rotation.z = -Math.PI / 2;
  edgeArc.scale.set(1.0, 1.0, 0.65);
  edgeArc.position.set(0.11, 0.78, 0);
  g.add(edgeArc);

  const pollHammer = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.068), trim);
  pollHammer.position.set(-0.085, 0.8, 0);
  g.add(pollHammer);

  return g;
}

// 9. IRON WARHAMMER (مطرقة حديدية) — chamfered iron hammerhead block, rear spike & riveted shaft straps
function buildIronWarhammer(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.goldTrimAccent : mats.forgedIron;

  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.98, 10), mats.charredOak);
  haft.position.y = 0.49;
  g.add(haft);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.3, 10), mats.leather);
  grip.position.y = 0.21;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.085, 6), trim);
  pommel.rotation.x = Math.PI;
  pommel.position.y = -0.01;
  g.add(pommel);

  // Heavy forged iron head block + chamfered steel face + rear armor-piercing spike
  const headCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.16), mats.forgedIron);
  headCore.position.set(-0.01, 0.85, 0);
  g.add(headCore);

  const strikeFace = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.19, 0.18), mats.honedSteel);
  strikeFace.position.set(0.14, 0.85, 0);
  g.add(strikeFace);

  const rearSpike = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.22, 4), mats.honedSteel);
  rearSpike.rotation.y = Math.PI / 4;
  rearSpike.rotation.z = Math.PI / 2;
  rearSpike.position.set(-0.22, 0.85, 0);
  g.add(rearSpike);

  const topFinial = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 4), mats.forgedIron);
  topFinial.rotation.y = Math.PI / 4;
  topFinial.position.y = 1.01;
  g.add(topFinial);

  const langet = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.34, 0.086), trim);
  langet.position.y = 0.72;
  g.add(langet);

  return g;
}

// 10. IRON SWORD (سيف حديدي) — cruciform longsword with tapered steel blade, fuller groove, wheel pommel
function buildIronSword(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.goldTrimAccent : mats.forgedIron;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.28, 10), mats.leather);
  grip.position.y = 0.14;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.042, 12), trim);
  pommel.rotation.x = Math.PI / 2;
  pommel.position.y = -0.01;
  g.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.042, 0.074), mats.forgedIron);
  guard.position.y = 0.29;
  g.add(guard);

  [-0.195, 0.195].forEach((gx) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.056, 0.058), trim);
    cap.position.set(gx, 0.29, 0);
    g.add(cap);
  });

  // Tapered double-edged forged steel blade + recessed central fuller
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.74, 0.024), mats.honedSteel);
  blade.position.y = 0.68;
  g.add(blade);

  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.56, 0.028), mats.forgedIron);
  fuller.position.y = 0.62;
  g.add(fuller);

  const point = new THREE.Mesh(new THREE.ConeGeometry(0.074, 0.2, 4), mats.honedSteel);
  point.rotation.y = Math.PI / 4;
  point.scale.set(1.02, 1, 0.34);
  point.position.y = 1.15;
  g.add(point);

  return g;
}

// 11. IRON SICKLE (المنجل الحديدي) — multi-segment curved forged-iron war sickle with razor inner bevel
function buildIronSickle(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 3 ? mats.goldTrimAccent : mats.forgedIron;

  // Ergonomic turned ash grip & bolster ferrule
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.34, 10), mats.charredOak);
  handle.position.y = 0.18;
  g.add(handle);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), trim);
  cap.position.y = 0.01;
  g.add(cap);

  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.075, 10), trim);
  ferrule.position.y = 0.37;
  g.add(ferrule);

  // Curved crescent blade built from smoothly overlapping forged spine + honed steel inner crescent
  const outerSpine = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.026, 8, 18, Math.PI * 1.08),
    mats.forgedIron,
  );
  outerSpine.position.set(0.16, 0.62, 0);
  outerSpine.rotation.z = -Math.PI * 0.46;
  g.add(outerSpine);

  const innerEdge = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.016, 8, 18, Math.PI * 1.06),
    mats.honedSteel,
  );
  innerEdge.position.set(0.16, 0.62, 0);
  innerEdge.rotation.z = -Math.PI * 0.45;
  innerEdge.scale.set(1.0, 1.0, 0.42);
  g.add(innerEdge);

  const tangStem = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.024), mats.forgedIron);
  tangStem.position.set(0.03, 0.45, 0);
  tangStem.rotation.z = -0.32;
  g.add(tangStem);

  const sicklePoint = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 4), mats.honedSteel);
  sicklePoint.rotation.y = Math.PI / 4;
  sicklePoint.rotation.z = Math.PI * 0.62;
  sicklePoint.scale.set(1.0, 1, 0.4);
  sicklePoint.position.set(0.21, 0.855, 0);
  g.add(sicklePoint);

  return g;
}

export function createWeaponMeshById(
  weaponId: WeaponId,
  mats: ShopMaterials,
  tier: WeaponVisualTier = 1,
): THREE.Group {
  switch (weaponId) {
    case 'woodenSword':
      return buildWoodenSword(mats, tier);
    case 'woodenDagger':
      return buildWoodenDagger(mats, tier);
    case 'stoneDagger':
      return buildStoneDagger(mats, tier);
    case 'stoneAxe':
      return buildStoneAxe(mats, tier);
    case 'stoneWarhammer':
      return buildStoneWarhammer(mats, tier);
    case 'stoneSword':
      return buildStoneSword(mats, tier);
    case 'ironDagger':
      return buildIronDagger(mats, tier);
    case 'ironAxe':
      return buildIronAxe(mats, tier);
    case 'ironWarhammer':
      return buildIronWarhammer(mats, tier);
    case 'ironSword':
      return buildIronSword(mats, tier);
    case 'ironSickle':
      return buildIronSickle(mats, tier);
  }
}

export function drawCustomerBadge(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  mode: 'want' | 'pay' | 'happy' | 'golden' | 'order_offer' | 'empty_handed',
  weaponId: WeaponId | null,
  quantity = 1,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle =
    mode === 'happy'
      ? 'rgba(34, 96, 52, 0.94)'
      : mode === 'golden'
        ? 'rgba(54, 34, 10, 0.96)'
        : mode === 'order_offer'
          ? 'rgba(28, 38, 62, 0.95)'
          : mode === 'empty_handed'
            ? 'rgba(72, 24, 24, 0.94)'
            : 'rgba(29, 20, 14, 0.94)';
  ctx.beginPath();
  ctx.roundRect(10, 6, canvas.width - 20, canvas.height - 12, 16);
  ctx.fill();

  ctx.lineWidth = mode === 'golden' ? 4.0 : 3.2;
  ctx.strokeStyle =
    mode === 'happy'
      ? '#7fe39f'
      : mode === 'golden'
        ? '#ffd95e'
        : mode === 'order_offer'
          ? '#8ec7ff'
          : mode === 'empty_handed'
            ? '#f87171'
            : '#e5ae42';
  ctx.stroke();

  ctx.save();
  if (mode === 'empty_handed') {
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(52, 20);
    ctx.lineTo(76, 44);
    ctx.moveTo(76, 20);
    ctx.lineTo(52, 44);
    ctx.stroke();
  } else if (mode === 'golden') {
    // Royal crown + golden coin glow
    ctx.translate(64, 34);
    ctx.fillStyle = '#ffd95e';
    ctx.strokeStyle = '#8b570f';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-20, 10);
    ctx.lineTo(-22, -10);
    ctx.lineTo(-9, -1);
    ctx.lineTo(0, -16);
    ctx.lineTo(9, -1);
    ctx.lineTo(22, -10);
    ctx.lineTo(20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e62943';
    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'order_offer') {
    // Sealed parchment scroll icon
    ctx.translate(64, 32);
    ctx.fillStyle = '#f2dec0';
    ctx.strokeStyle = '#8f5d2a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-20, -14, 40, 28, 5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#754d29';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(12, -5);
    ctx.moveTo(-12, 3);
    ctx.lineTo(6, 3);
    ctx.stroke();

    ctx.fillStyle = '#d1382e';
    ctx.beginPath();
    ctx.arc(12, 7, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'pay') {
    ctx.beginPath();
    ctx.arc(64, 32, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#f2bf49';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#8c5a12';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(64, 24);
    ctx.lineTo(64, 40);
    ctx.strokeStyle = '#7a4b0b';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else if (mode === 'happy') {
    ctx.beginPath();
    ctx.moveTo(34, 33);
    ctx.lineTo(44, 42);
    ctx.lineTo(60, 22);
    ctx.strokeStyle = '#9ef0b5';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(84, 32, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#f2bf49';
    ctx.fill();
  } else if (weaponId === 'woodenSword' || weaponId === 'stoneSword' || weaponId === 'ironSword') {
    const isStone = weaponId === 'stoneSword';
    const isIron = weaponId === 'ironSword';
    ctx.translate(64, 32);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = isIron ? '#e2ecf5' : isStone ? '#c9cfd8' : '#deb27a';
    ctx.fillRect(-3.5, -16, 7, 22);
    ctx.beginPath();
    ctx.moveTo(-4.5, -16);
    ctx.lineTo(0, -25);
    ctx.lineTo(4.5, -16);
    ctx.fill();
    ctx.fillStyle = isIron ? '#38404a' : isStone ? '#b87b3c' : '#6f421f';
    ctx.fillRect(-10, 6, 20, 4);
  } else if (weaponId === 'ironSickle') {
    ctx.translate(64, 34);
    ctx.fillStyle = '#5c3c22';
    ctx.fillRect(-3, 4, 6, 13);
    ctx.strokeStyle = '#e2ecf5';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(4, -5, 13, Math.PI * 0.72, -Math.PI * 0.2, false);
    ctx.stroke();
  } else if (weaponId === 'woodenDagger' || weaponId === 'stoneDagger' || weaponId === 'ironDagger') {
    const isStone = weaponId === 'stoneDagger';
    const isIron = weaponId === 'ironDagger';
    ctx.translate(64, 32);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = isIron ? '#dce6f0' : isStone ? '#8f96a2' : '#deb27a';
    ctx.fillRect(-3, -11, 6, 16);
    ctx.beginPath();
    ctx.moveTo(-3.8, -11);
    ctx.lineTo(0, -19);
    ctx.lineTo(3.8, -11);
    ctx.fill();
    ctx.fillStyle = isIron ? '#3d454f' : '#6f421f';
    ctx.fillRect(-7, 5, 14, 3.5);
  } else if (
    weaponId === 'stoneAxe' ||
    weaponId === 'stoneWarhammer' ||
    weaponId === 'ironAxe' ||
    weaponId === 'ironWarhammer'
  ) {
    const isIron = weaponId === 'ironAxe' || weaponId === 'ironWarhammer';
    ctx.translate(64, 32);
    ctx.fillStyle = isIron ? '#543822' : '#754724';
    ctx.fillRect(-2.5, -15, 5, 32);
    ctx.fillStyle = isIron ? '#4d5561' : '#a2a8b2';
    if (weaponId === 'stoneAxe' || weaponId === 'ironAxe') {
      ctx.fillRect(-13, -15, 24, 12);
      ctx.fillStyle = '#edf0f5';
      ctx.fillRect(9, -15, 4, 12);
    } else {
      ctx.fillRect(-15, -15, 30, 13);
      ctx.fillStyle = isIron ? '#dce6f0' : '#4e545e';
      ctx.fillRect(-16, -15, 4, 13);
      ctx.fillRect(12, -15, 4, 13);
    }
  }
  ctx.restore();

  if (quantity > 1 && (mode === 'want' || mode === 'pay')) {
    ctx.save();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(82, 10, 32, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`×${quantity}`, 98, 21);
    ctx.restore();
  }

  texture.needsUpdate = true;
}
