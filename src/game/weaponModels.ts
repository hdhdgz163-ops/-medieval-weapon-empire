import * as THREE from 'three';
import { MaterialTextureSet } from './textures';
import { WeaponId, WeaponVisualTier } from './types';
import { isTycoonWeaponId } from './weaponCatalog';
import { attachWorld1WeaponToGroup } from './world1AssetRegistry';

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

// 1. WOODEN SWORD (السيف الخشبي) — upgraded heroic sword silhouette with matte warm carved wood
function buildWoodenSword(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = getTrimMaterial(mats, tier);
  const warmWoodBladeMat = new THREE.MeshStandardMaterial({
    color: 0xc88d52,
    roughness: 0.82,
    metalness: 0.02,
  });
  const warmWoodSpineMat = new THREE.MeshStandardMaterial({
    color: 0xa66b35,
    roughness: 0.85,
    metalness: 0.02,
  });

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.25, 10), mats.leather);
  grip.position.y = 0.125;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), trim);
  pommel.position.y = -0.01;
  g.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.052, 0.082), mats.darkWood);
  guard.position.y = 0.26;
  g.add(guard);
  for (const gx of [-0.165, 0.165]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), mats.darkWood);
    cap.position.set(gx, 0.265, 0);
    g.add(cap);
  }

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.65, 0.03), warmWoodBladeMat);
  blade.position.y = 0.61;
  blade.castShadow = true;
  g.add(blade);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.59, 0.042), warmWoodSpineMat);
  spine.position.y = 0.59;
  g.add(spine);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.16, 4), warmWoodBladeMat);
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1.08, 1, 0.36);
  tip.position.y = 1.015;
  g.add(tip);

  if (tier >= 2) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.04, 0.088), trim);
    collar.position.y = 0.285;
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
// 2. IRON SWORD (السيف الحديدي) — matching heroic sword silhouette in bright metallic steel + gilded bronze/gold guard
function buildIronSword(mats: ShopMaterials, tier: WeaponVisualTier): THREE.Group {
  const g = new THREE.Group();
  const trim = tier >= 2 ? mats.brass : mats.goldTrimAccent;
  const brightSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef7,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.35,
  });

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.27, 10), mats.leather);
  grip.position.y = 0.135;
  g.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), trim);
  pommel.position.y = -0.015;
  g.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.052, 0.08), trim);
  guard.position.y = 0.29;
  guard.castShadow = true;
  g.add(guard);

  [-0.205, 0.205].forEach((gx) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), trim);
    cap.position.set(gx, 0.295, 0);
    g.add(cap);
  });

  const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.arcaneGlow);
  centerGem.position.set(0, 0.29, 0.044);
  g.add(centerGem);

  // Gleaming metallic steel blade with chamfered central ridge
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.74, 0.026), brightSteelMat);
  blade.position.y = 0.68;
  blade.castShadow = true;
  g.add(blade);

  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.036), mats.forgedIron);
  fuller.position.y = 0.64;
  g.add(fuller);

  const point = new THREE.Mesh(new THREE.ConeGeometry(0.076, 0.21, 4), brightSteelMat);
  point.rotation.y = Math.PI / 4;
  point.scale.set(1.02, 1, 0.34);
  point.position.y = 1.155;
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

// 3. KNIGHT SHIELD (درع الفارس) — sculpted royal heater shield with gilded border, heraldic crest & rivets
function buildKnightShield(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const purpleMat = new THREE.MeshStandardMaterial({
    color: 0x5b21b6,
    roughness: 0.32,
    metalness: 0.28,
  });
  const goldMat = mats.brass;

  // Outer gilded bevel frame
  const rimShape = new THREE.Shape();
  rimShape.moveTo(-0.245, 0.305);
  rimShape.lineTo(0.245, 0.305);
  rimShape.lineTo(0.245, 0.02);
  rimShape.quadraticCurveTo(0.235, -0.225, 0, -0.375);
  rimShape.quadraticCurveTo(-0.235, -0.225, -0.245, 0.02);
  rimShape.closePath();

  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  rimGeo.center();
  const rimMesh = new THREE.Mesh(rimGeo, goldMat);
  rimMesh.castShadow = true;
  g.add(rimMesh);

  // Inner royal violet heraldic field
  const shape = new THREE.Shape();
  shape.moveTo(-0.205, 0.265);
  shape.lineTo(0.205, 0.265);
  shape.lineTo(0.205, 0.02);
  shape.quadraticCurveTo(0.195, -0.185, 0, -0.318);
  shape.quadraticCurveTo(-0.195, -0.185, -0.205, 0.02);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  bodyGeo.center();
  const body = new THREE.Mesh(bodyGeo, purpleMat);
  body.position.z = 0.008;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Gold heraldic cross, central steel-rimmed boss & ruby gem
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.48, 0.024), goldMat);
  crossV.position.set(0, -0.02, 0.036);
  g.add(crossV);

  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.056, 0.024), goldMat);
  crossH.position.set(0, 0.07, 0.036);
  g.add(crossH);

  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 8), mats.steel);
  boss.scale.set(1, 1, 0.55);
  boss.position.set(0, 0.07, 0.046);
  g.add(boss);

  const bossGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.ruby);
  bossGem.position.set(0, 0.07, 0.076);
  g.add(bossGem);

  // Rear leather grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.058), mats.leather);
  grip.position.set(0, 0, -0.048);
  g.add(grip);

  g.position.y = 0.08;
  return g;
}

/**
 * Second distinct Decorative Shield style (Round Crimson & Gold Royal Buckler)
 * mounted purely as decorative heraldry on Hall 1 & Hall 2 walls.
 */
export function createWallDecorativeShieldMesh(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const crimsonField = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.38,
    metalness: 0.25,
  });
  const navyAccent = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.36,
    metalness: 0.25,
  });

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.042, 10, 24), mats.brass);
  outerRim.castShadow = true;
  g.add(outerRim);

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.045, 24), crimsonField);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 20), navyAccent);
  innerRing.position.z = 0.024;
  g.add(innerRing);

  // 8 brass border studs around the perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), mats.brass);
    stud.position.set(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.028);
    g.add(stud);
  }

  const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 8), mats.brass);
  centerBoss.scale.set(1, 1, 0.58);
  centerBoss.position.z = 0.035;
  g.add(centerBoss);

  const centerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.steel);
  centerStar.position.z = 0.088;
  g.add(centerStar);

  return g;
}

// 4. ROYAL SPEAR (الرمح الملكي — internal save key 'battleAxe')
// Sleek oak polearm, gilded winged spear collar, honed steel diamond spearhead, crimson royal tassel
function buildBattleAxe(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const polishedSteel = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    roughness: 0.2,
    metalness: 0.92,
  });
  const royalCrimson = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.55,
    metalness: 0.08,
  });
  const goldMat = mats.brass;

  // Long dark-oak spear shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.02, 10), mats.darkWood);
  shaft.position.y = 0.02;
  shaft.castShadow = true;
  g.add(shaft);

  // Golden bottom butt-cap & wrapped leather hand-grip
  const buttCap = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 8), goldMat);
  buttCap.rotation.x = Math.PI;
  buttCap.position.y = -0.52;
  g.add(buttCap);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.22, 10), mats.leather);
  grip.position.y = -0.18;
  g.add(grip);

  // Gilded decorative spear collar + twin royal winged lugs
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.11, 10), goldMat);
  collar.position.y = 0.48;
  g.add(collar);

  for (const side of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 4), goldMat);
    lug.position.set(side * 0.068, 0.495, 0);
    lug.rotation.z = side * -1.15;
    g.add(lug);
  }

  // Flowing crimson royal pennant tassel hanging right below the collar
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 6), royalCrimson);
  tassel.rotation.x = Math.PI;
  tassel.position.set(0.048, 0.36, 0);
  tassel.rotation.z = 0.28;
  g.add(tassel);

  // Gleaming forged-steel sculpted diamond spearhead + golden central rib
  const headBase = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.11, 4), polishedSteel);
  headBase.rotation.x = Math.PI;
  headBase.rotation.y = Math.PI / 4;
  headBase.scale.set(1.0, 1.0, 0.36);
  headBase.position.y = 0.56;
  g.add(headBase);

  const spearBlade = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.34, 4), polishedSteel);
  spearBlade.rotation.y = Math.PI / 4;
  spearBlade.scale.set(1.0, 1.0, 0.36);
  spearBlade.position.y = 0.785;
  spearBlade.castShadow = true;
  g.add(spearBlade);

  const goldRib = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.24, 0.032), goldMat);
  goldRib.position.y = 0.67;
  g.add(goldRib);

  return g;
}

// 5. ROYAL BOW (القوس الملكي) — graceful emerald & gold recurve war bow with taut string & nocked royal arrow
function buildRoyalBow(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.28,
    metalness: 0.36,
  });
  const goldMat = mats.brass;

  // Sculpted recurve limbs
  const limbArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.028, 10, 22, Math.PI * 1.18),
    emeraldMat,
  );
  limbArc.rotation.z = Math.PI * 0.41;
  limbArc.position.set(0.12, 0.06, 0);
  limbArc.castShadow = true;
  g.add(limbArc);

  // Decorative gold inner inlay along bow arc
  const goldArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.352, 0.012, 8, 18, Math.PI * 1.06),
    goldMat,
  );
  goldArc.rotation.z = Math.PI * 0.47;
  goldArc.position.set(0.12, 0.06, 0);
  g.add(goldArc);

  // Gold & leather riser grip + recurve tip finials
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.17, 10), goldMat);
  riser.position.set(-0.24, 0.06, 0);
  g.add(riser);
  const riserWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.1, 10), mats.leather);
  riserWrap.position.set(-0.24, 0.06, 0);
  g.add(riserWrap);

  for (const sy of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.095, 6), goldMat);
    tip.position.set(0.2, 0.06 + sy * 0.36, 0);
    tip.rotation.z = sy * -0.42;
    g.add(tip);
  }

  // Taut bowstring
  const stringMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.74, 6),
    mats.whiteMarble,
  );
  stringMesh.position.set(0.165, 0.06, 0);
  g.add(stringMesh);

  // Nocked golden royal arrow with white/emerald fletching
  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), goldMat);
  arrowShaft.rotation.z = Math.PI / 2;
  arrowShaft.position.set(-0.08, 0.06, 0.02);
  g.add(arrowShaft);

  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.105, 4), mats.steel);
  arrowHead.rotation.z = Math.PI / 2;
  arrowHead.position.set(-0.4, 0.06, 0.02);
  g.add(arrowHead);

  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.012), mats.feathers);
  fletch.position.set(0.17, 0.06, 0.02);
  g.add(fletch);

  return g;
}

// 6. ARCANE STAFF (العصا السحرية) — obsidian & gold-ringed luxury staff with glowing rotating cyan crystal & orbiting sparkle motes
function buildArcaneStaff(mats: ShopMaterials): THREE.Group {
  const g = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.24,
    metalness: 0.68,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.45,
    roughness: 0.1,
    metalness: 0.22,
  });
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
  });

  // Obsidian shaft + golden base finial
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.96, 10), obsidianMat);
  shaft.position.y = 0.04;
  shaft.castShadow = true;
  g.add(shaft);

  const baseTip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.09, 8), mats.brass);
  baseTip.rotation.x = Math.PI;
  baseTip.position.y = -0.48;
  g.add(baseTip);

  // Gold filigree rings along shaft
  for (const ry of [-0.34, 0.02, 0.36]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.013, 6, 12), mats.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }

  // Sculpted golden crescent cradle embracing the crystal
  const cradleArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.02, 8, 16, Math.PI * 1.15),
    mats.brass,
  );
  cradleArc.rotation.z = Math.PI * 0.92;
  cradleArc.position.set(0, 0.56, 0);
  g.add(cradleArc);

  // Glowing rotating faceted cyan arcane crystal
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.108, 0), crystalMat);
  crystal.scale.set(0.84, 1.42, 0.84);
  crystal.position.y = 0.62;
  crystal.userData.arcaneCrystal = true;
  g.add(crystal);

  // Subtle translucent energy aura halo + 3 orbiting sparkle motes
  const orbiterGroup = new THREE.Group();
  orbiterGroup.position.y = 0.62;
  orbiterGroup.userData.arcaneOrbiter = true;
  for (let m = 0; m < 3; m++) {
    const a = (m * Math.PI * 2) / 3;
    const mote = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.024, 0),
      m % 2 === 0 ? moteMat : mats.brass,
    );
    mote.position.set(Math.cos(a) * 0.16, (m - 1) * 0.045, Math.sin(a) * 0.16);
    orbiterGroup.add(mote);
  }
  g.add(orbiterGroup);

  return g;
}

function buildProceduralWeaponMeshById(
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
    case 'knightShield':
      return buildKnightShield(mats);
    case 'battleAxe':
      return buildBattleAxe(mats);
    case 'royalBow':
      return buildRoyalBow(mats);
    case 'arcaneStaff':
      return buildArcaneStaff(mats);
  }
}

export function createWeaponMeshById(
  weaponId: WeaponId,
  mats: ShopMaterials,
  tier: WeaponVisualTier = 1,
): THREE.Group {
  const procedural = buildProceduralWeaponMeshById(weaponId, mats, tier);
  if (!isTycoonWeaponId(weaponId)) {
    return procedural;
  }

  const container = new THREE.Group();
  container.userData.dynamic = true;
  container.add(procedural);
  attachWorld1WeaponToGroup(container, procedural, weaponId);
  return container;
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
      ? 'rgba(29, 75, 55, 0.94)'
      : mode === 'golden'
        ? 'rgba(46, 34, 18, 0.95)'
        : mode === 'order_offer'
          ? 'rgba(30, 37, 56, 0.95)'
          : mode === 'empty_handed'
            ? 'rgba(30, 37, 56, 0.94)'
            : 'rgba(30, 37, 56, 0.94)';
  ctx.beginPath();
  ctx.roundRect(10, 6, canvas.width - 20, canvas.height - 12, 16);
  ctx.fill();

  ctx.lineWidth = mode === 'golden' ? 4.0 : 3.2;
  ctx.strokeStyle =
    mode === 'happy'
      ? '#2eb872'
      : mode === 'golden'
        ? '#e0b354'
        : mode === 'order_offer'
          ? '#8ec7ff'
          : mode === 'empty_handed'
            ? '#e0b354'
            : '#e0b354';
  ctx.stroke();

  ctx.save();
  if (mode === 'empty_handed') {
    // Clean Amber Hourglass icon (waiting / empty rack — zero text)
    ctx.translate(64, 32);
    ctx.strokeStyle = '#e0b354';
    ctx.fillStyle = '#e0b354';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Top & bottom caps
    ctx.fillRect(-13, -17, 26, 4);
    ctx.fillRect(-13, 13, 26, 4);
    // Glass frame
    ctx.beginPath();
    ctx.moveTo(-10, -13);
    ctx.lineTo(10, -13);
    ctx.lineTo(2, 0);
    ctx.lineTo(10, 13);
    ctx.lineTo(-10, 13);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.stroke();
    // Amber sand inside lower & upper bulb
    ctx.fillStyle = '#f5c767';
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(0, -3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7, 11);
    ctx.lineTo(7, 11);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
  } else if (mode === 'golden') {
    // Royal crown + golden coin glow
    ctx.translate(64, 34);
    ctx.fillStyle = '#e0b354';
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

    ctx.fillStyle = '#d93848';
    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'order_offer') {
    // Sealed parchment scroll icon
    ctx.translate(64, 32);
    ctx.fillStyle = '#f5efe2';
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
    ctx.fillStyle = '#e0b354';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#8c5a12';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(64, 32, 9.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#7a4b0b';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (mode === 'happy') {
    // Vibrant Heart + Twin Golden Sparkle Stars icon (zero text)
    ctx.translate(64, 34);
    ctx.fillStyle = '#ef5365';
    ctx.strokeStyle = '#f5efe2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-18, 0, -18, -15, -7, -15);
    ctx.bezierCurveTo(-2, -15, 0, -10, 0, -8);
    ctx.bezierCurveTo(0, -10, 2, -15, 7, -15);
    ctx.bezierCurveTo(18, -15, 18, 0, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const drawMiniStar = (sx: number, sy: number, r: number) => {
      ctx.fillStyle = '#e0b354';
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.34, sy - r * 0.34);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx + r * 0.34, sy + r * 0.34);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.34, sy + r * 0.34);
      ctx.lineTo(sx - r, sy);
      ctx.lineTo(sx - r * 0.34, sy - r * 0.34);
      ctx.closePath();
      ctx.fill();
    };
    drawMiniStar(-24, -8, 8);
    drawMiniStar(24, -6, 7);
    drawMiniStar(20, 10, 4.5);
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
  } else if (weaponId === 'knightShield') {
    ctx.translate(64, 32);
    ctx.fillStyle = '#7e22ce';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(15, -13);
    ctx.lineTo(15, 2);
    ctx.quadraticCurveTo(14, 14, 0, 20);
    ctx.quadraticCurveTo(-14, 14, -15, 2);
    ctx.lineTo(-15, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 12);
    ctx.moveTo(-8, -2);
    ctx.lineTo(8, -2);
    ctx.stroke();
  } else if (weaponId === 'battleAxe') {
    // Royal Spear badge icon
    ctx.translate(64, 32);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(-2.5, -10, 5, 30);
    // Crimson royal tassel
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(2.5, -5);
    ctx.lineTo(10, 4);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();
    // Golden collar
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -10, 12, 4);
    // Diamond steel spearhead
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, -10);
    ctx.lineTo(0, -6);
    ctx.lineTo(-7, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponId === 'royalBow') {
    ctx.translate(64, 32);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(8, 0, 18, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(2, -16);
    ctx.lineTo(2, 16);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
  } else if (weaponId === 'arcaneStaff') {
    ctx.translate(64, 32);
    ctx.rotate(-Math.PI / 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-2.5, -6, 5, 26);
    ctx.fillStyle = '#22d3ee';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(10, -10);
    ctx.lineTo(0, 0);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
