import * as THREE from 'three';
import { ShopTier } from './types';

export interface DirectionalRigSpec {
  color: number;
  intensity: number;
  position: [number, number, number];
}

export interface TierLightingConfig {
  tier: ShopTier;
  exposure: number;
  environmentIntensity: number;
  hemi: {
    skyColor: number;
    groundColor: number;
    intensity: number;
  };
  key: DirectionalRigSpec;
  fill: DirectionalRigSpec;
  rim: DirectionalRigSpec;
  forgeBay0: {
    color: number;
    baseIntensity: number;
    distance: number;
    decay: number;
  };
  forgeBay1: {
    color: number;
    baseIntensity: number;
    distance: number;
    decay: number;
  };
  torchBaseIntensity: number;
}

export interface ShadowFrustumSpec {
  target: [number, number, number];
  left: number;
  right: number;
  top: number;
  bottom: number;
  near: number;
  far: number;
  bias: number;
  normalBias: number;
  radius: number;
}

/**
 * Tight orthographic shadow frustum centered on the workshop footprint
 * (X in [-9.8, 11.4], Z in [-9.8, 8.5]) for crisp architectural, rack,
 * forge, and character shadows with maximum texel density and zero shadow cutoff.
 */
export const WORKSHOP_SHADOW_FRUSTUM: ShadowFrustumSpec = {
  target: [-0.4, 0, -1.0],
  left: -15.5,
  right: 15.5,
  top: 14.5,
  bottom: -14.5,
  near: 6,
  far: 48,
  bias: -0.0005,
  normalBias: 0.028,
  radius: 2.5,
};

/**
 * Pure, tier-calibrated 3-point + hemisphere + physically-attenuated hearth lighting presets.
 * Preserves warm sunlit medieval identity while eliminating flat fill, keeping shadow detail
 * readable, preventing blown highlights on marble/steel, and giving Iron Smithy hearths
 * authentic distance-attenuated orange glow.
 */
export function getTierLightingConfig(tier: ShopTier): TierLightingConfig {
  if (tier === 1) {
    // Tier 1: Sunlit Warm Oak Carpentry Workshop — rich warm sun vs. soft cool-sky shadows
    return {
      tier: 1,
      exposure: 1.1,
      environmentIntensity: 0.46,
      hemi: {
        skyColor: 0x96cae8,
        groundColor: 0x6a4d32,
        intensity: 0.78,
      },
      key: {
        color: 0xffe3b4,
        intensity: 2.28,
        position: [-14, 24, 15],
      },
      fill: {
        color: 0x94bce0,
        intensity: 0.48,
        position: [13, 12, 8],
      },
      rim: {
        color: 0xffd29d,
        intensity: 0.28,
        position: [10, 14, -14],
      },
      forgeBay0: {
        color: 0xff9a44,
        baseIntensity: 3.4,
        distance: 6.8,
        decay: 2.0,
      },
      forgeBay1: {
        color: 0xff7b2c,
        baseIntensity: 0,
        distance: 6.5,
        decay: 2.0,
      },
      torchBaseIntensity: 2.9,
    };
  }

  if (tier === 2) {
    // Tier 2: Ornate Carved Stone & Marble Armory — crisp limestone relief contrast, no blown white marble
    return {
      tier: 2,
      exposure: 1.05,
      environmentIntensity: 0.54,
      hemi: {
        skyColor: 0x92c6ea,
        groundColor: 0x625548,
        intensity: 0.74,
      },
      key: {
        color: 0xffead0,
        intensity: 2.16,
        position: [-14, 24, 15],
      },
      fill: {
        color: 0x8eb8dc,
        intensity: 0.48,
        position: [13, 12, 8],
      },
      rim: {
        color: 0xffe1bd,
        intensity: 0.3,
        position: [10, 14, -14],
      },
      forgeBay0: {
        color: 0xff7e2b,
        baseIntensity: 11.5,
        distance: 7.6,
        decay: 2.0,
      },
      forgeBay1: {
        color: 0xff7426,
        baseIntensity: 0,
        distance: 7.2,
        decay: 2.0,
      },
      torchBaseIntensity: 3.2,
    };
  }

  // Tier 3: Iron Weapons Empire — dramatic sunlit steel/basalt contrast + readable dark iron + warm dual-bay forge bounce
  return {
    tier: 3,
    exposure: 1.1,
    environmentIntensity: 0.94,
    hemi: {
      skyColor: 0x94c2e0,
      groundColor: 0x5f4b3c,
      intensity: 0.74,
    },
    key: {
      color: 0xffe2bc,
      intensity: 2.24,
      position: [-14, 24, 15],
    },
    fill: {
      color: 0x8eb6d8,
      intensity: 0.52,
      position: [13, 12, 8],
    },
    rim: {
      color: 0xffb36c,
      intensity: 0.36,
      position: [-6, 9, -15],
    },
    forgeBay0: {
      color: 0xff6d1c,
      baseIntensity: 16.5,
      distance: 8.2,
      decay: 2.0,
    },
    forgeBay1: {
      color: 0xff6518,
      baseIntensity: 14.2,
      distance: 7.5,
      decay: 2.0,
    },
    torchBaseIntensity: 3.5,
  };
}

/**
 * Smooth, organic multi-harmonic fire flicker factor keeping forge light lively
 * without harsh strobe spikes or sudden dark drops.
 */
export function computeForgeFlickerIntensity(
  baseIntensity: number,
  elapsed: number,
  phaseOffset = 0,
): number {
  if (baseIntensity <= 0) return 0;
  const t = elapsed + phaseOffset;
  const wave =
    Math.sin(t * 7.4) * 0.065 +
    Math.sin(t * 13.1 + 1.2) * 0.042 +
    Math.cos(t * 19.3 + 0.5) * 0.023;
  return Math.max(baseIntensity * 0.82, baseIntensity * (1 + wave));
}

/**
 * Generates a lightweight procedural medieval courtyard & blacksmith smithy PMREM
 * environment map once at startup using Three.js's built-in PMREMGenerator.
 * Gives brushed steel, forged iron, brass, and bronze realistic sunlit-sky zenith
 * highlights, warm masonry/oak walls, and subtle amber-orange hearth glints on the
 * north (-Z) side instead of a sterile white studio box. Zero per-frame cost.
 */
export function createMedievalWorkshopEnvironment(
  renderer: THREE.WebGLRenderer,
): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x3a4756);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // 1. Balanced daylight sky overhead broken up by warm workshop timber-rafter shadows
  // so flat horizontal honed-steel counters reflect natural silvery steel rather than saturated blue
  const skyPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(24, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xb7c6d4, side: THREE.DoubleSide })),
  );
  skyPlane.position.set(0, 10, 0);
  skyPlane.rotation.x = Math.PI / 2;
  envScene.add(skyPlane);

  // Subtle warm dark-oak overhead beam reflections adding realistic specular variation on steel tops
  const beamReflMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x52453a, side: THREE.DoubleSide }),
  );
  [-5.2, 0, 5.2].forEach((bz) => {
    const beamStrip = new THREE.Mesh(track(new THREE.PlaneGeometry(22, 1.8)), beamReflMat);
    beamStrip.position.set(0, 9.6, bz);
    beamStrip.rotation.x = Math.PI / 2;
    envScene.add(beamStrip);
  });

  // 2. Warm directional sun highlight panel matching keyLight (-14, 24, 15)
  const sunPanel = new THREE.Mesh(
    track(new THREE.CircleGeometry(4.2, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfff0d0, side: THREE.DoubleSide })),
  );
  sunPanel.position.set(-6.5, 8.8, 6.8);
  sunPanel.lookAt(0, 0, 0);
  envScene.add(sunPanel);

  // 3. Soft warm stone & oak horizon bounce walls (East, West, South)
  const wallPanels: Array<{ pos: [number, number, number]; color: number; size: [number, number] }> = [
    { pos: [10, 1.5, 0], color: 0x6a5c4c, size: [22, 12] },
    { pos: [-10, 1.5, 0], color: 0x5c5042, size: [22, 12] },
    { pos: [0, 1.5, 10], color: 0x786c5c, size: [22, 12] },
    { pos: [0, 1.5, -10], color: 0x4b3b30, size: [22, 12] },
  ];
  for (const wp of wallPanels) {
    const m = new THREE.Mesh(
      track(new THREE.PlaneGeometry(wp.size[0], wp.size[1])),
      trackMat(new THREE.MeshBasicMaterial({ color: wp.color, side: THREE.DoubleSide })),
    );
    m.position.set(...wp.pos);
    m.lookAt(0, 1.5, 0);
    envScene.add(m);
  }

  // 4. Warm orange hearth-glow reflection strips on the north (-Z) forge horizon
  // so iron hoods, steel blades, and iron racks pick up subtle firelight glints
  const hearthGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff7b28, side: THREE.DoubleSide }),
  );
  const hearthCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffb35c, side: THREE.DoubleSide }),
  );
  [-3.8, -0.6].forEach((hx) => {
    const outerGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, 2.8)), hearthGlowMat);
    outerGlow.position.set(hx, -0.5, -9.6);
    envScene.add(outerGlow);
    const innerGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.8, 1.2)), hearthCoreMat);
    innerGlow.position.set(hx, -0.7, -9.4);
    envScene.add(innerGlow);
  });

  // 5. Ground warm flagstone / timber floor bounce underneath
  const groundPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(24, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x3b3127, side: THREE.DoubleSide })),
  );
  groundPlane.position.set(0, -8, 0);
  groundPlane.rotation.x = -Math.PI / 2;
  envScene.add(groundPlane);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(envScene, 0.045).texture;
  pmrem.dispose();

  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();

  return envTex;
}
