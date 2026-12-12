import * as THREE from 'three';
import { createStaffCharacter, ShopMaterials, StaffRig } from './models';
import { EMPLOYEE_IDS, EmployeeId, TycoonSaveExtension } from './tycoon';

export const HR_STAGE_ORIGIN = new THREE.Vector3(160, 0, 0);

interface HrPedestalSlot {
  empId: EmployeeId;
  localPos: THREE.Vector3;
  pedestalGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  discMesh: THREE.Mesh;
  discMat: THREE.MeshStandardMaterial;
  characterRig: StaffRig;
  baseScale: THREE.Vector3;
  levelBadgeSprite: THREE.Sprite;
  levelBadgeTexture: THREE.CanvasTexture;
  levelBadgeCanvas: HTMLCanvasElement;
  lastBadgeText: string;
  lockGroup: THREE.Group;
  hired: boolean;
  celebrateTimer: number;
  celebrateDuration: number;
}

interface StageSpark {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
}

const _targetVec = new THREE.Vector3();

function drawLevelBadgeCanvas(
  canvas: HTMLCanvasElement,
  label: string,
  highlighted: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Rounded warm slate badge with matte gold trim
  const pad = 10;
  const rx = 24;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, rx);
  ctx.fillStyle = highlighted ? '#2A3550' : '#1E2538';
  ctx.fill();
  ctx.lineWidth = highlighted ? 7 : 5;
  ctx.strokeStyle = highlighted ? '#F0C76B' : '#E0B354';
  ctx.stroke();

  ctx.fillStyle = '#F5EFE2';
  ctx.font = '800 44px Cairo, Tajawal, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2 + 2);
}

function createPadlockMesh(goldMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.14), goldMat);
  body.position.y = 0.14;
  body.castShadow = true;
  g.add(body);

  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.032, 8, 16, Math.PI),
    goldMat,
  );
  shackle.position.y = 0.28;
  g.add(shackle);

  const keyholeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 10), darkMat);
  keyholeTop.rotation.x = Math.PI / 2;
  keyholeTop.position.set(0, 0.16, 0);
  g.add(keyholeTop);

  const keyholeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.08, 0.155), darkMat);
  keyholeSlot.position.set(0, 0.105, 0);
  g.add(keyholeSlot);

  return g;
}

function createBannerMesh(
  fabricHex: number,
  goldMat: THREE.Material,
  woodMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.08, 8), woodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.y = 0.92;
  g.add(rod);

  for (const sx of [-0.55, 0.55]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), goldMat);
    finial.position.set(sx, 0.92, 0);
    g.add(finial);
  }

  const clothMat = new THREE.MeshStandardMaterial({
    color: fabricHex,
    roughness: 0.82,
    metalness: 0.04,
  });
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.55, 0.04), clothMat);
  cloth.position.y = 0.14;
  g.add(cloth);

  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.05), goldMat);
  trimTop.position.y = 0.86;
  g.add(trimTop);

  const trimBot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.05), goldMat);
  trimBot.position.y = -0.6;
  g.add(trimBot);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  crest.scale.set(1, 1.25, 0.3);
  crest.position.set(0, 0.22, 0.04);
  g.add(crest);

  return g;
}

/**
 * Isolated 3D Wooden Barracks / HR Room Amphitheater rendered through the
 * main single WebGLRenderer via viewport switching — zero second WebGL context,
 * zero runtime allocations on open/close, and clean full disposal.
 */
export class HrRoomStage {
  public readonly root: THREE.Group;
  public readonly camera: THREE.PerspectiveCamera;
  private readonly slots = new Map<EmployeeId, HrPedestalSlot>();
  private readonly spotlight: THREE.SpotLight;
  private readonly spotlightTarget: THREE.Object3D;
  private readonly spotConeMesh: THREE.Mesh;
  private readonly spotConeMat: THREE.MeshBasicMaterial;
  private readonly sparks: StageSpark[] = [];
  private readonly cameraLookTarget = new THREE.Vector3();
  private readonly desiredLookTarget = new THREE.Vector3();
  private selectedEmpId: EmployeeId = 1;
  private elapsed = 0;

  constructor(scene: THREE.Scene, mats: ShopMaterials) {
    this.root = new THREE.Group();
    this.root.name = 'hr_room_3d_stage';
    this.root.position.copy(HR_STAGE_ORIGIN);
    this.root.visible = false;
    scene.add(this.root);

    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 60);
    this.camera.position.set(HR_STAGE_ORIGIN.x, 3.85, HR_STAGE_ORIGIN.z + 7.45);
    this.cameraLookTarget.set(HR_STAGE_ORIGIN.x, 1.15, HR_STAGE_ORIGIN.z - 0.15);
    this.desiredLookTarget.copy(this.cameraLookTarget);
    this.camera.lookAt(this.cameraLookTarget);

    // Warm matte architectural materials for the wooden barracks amphitheater
    const warmWoodFloorMat = new THREE.MeshStandardMaterial({
      color: 0x6f4e35,
      roughness: 0.86,
      metalness: 0.02,
    });
    const darkBeamMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a1e,
      roughness: 0.82,
      metalness: 0.04,
    });
    const warmWallMat = new THREE.MeshStandardMaterial({
      color: 0x262f45,
      roughness: 0.88,
      metalness: 0.03,
    });
    const stoneTrimMat = new THREE.MeshStandardMaterial({
      color: 0x454f69,
      roughness: 0.84,
      metalness: 0.04,
    });
    const matteGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe0b354,
      roughness: 0.34,
      metalness: 0.62,
    });
    const padlockDarkMat = new THREE.MeshStandardMaterial({
      color: 0x161b29,
      roughness: 0.72,
      metalness: 0.08,
    });

    // Dedicated warm stage lighting (active only while root.visible === true)
    const stageHemi = new THREE.HemisphereLight(0xf6e9cf, 0x242c42, 1.15);
    stageHemi.position.set(0, 6, 1);
    this.root.add(stageHemi);

    const stageFill = new THREE.PointLight(0xffdfaa, 1.35, 16, 1.4);
    stageFill.position.set(0, 4.4, 3.6);
    this.root.add(stageFill);

    // Base warm wooden amphitheater floor + elevated back tier
    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.24, 6.2), warmWoodFloorMat);
    baseDeck.position.set(0, -0.12, 0.2);
    baseDeck.receiveShadow = true;
    this.root.add(baseDeck);

    // Subtle timber floor bevel trim
    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.14, 0.16), darkBeamMat);
    frontTrim.position.set(0, -0.04, 3.25);
    this.root.add(frontTrim);

    // Elevated back row riser (accommodates 4 symmetrical back-row pedestals)
    const backRiser = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 2.2), warmWoodFloorMat);
    backRiser.position.set(0, 0.18, -1.05);
    backRiser.receiveShadow = true;
    this.root.add(backRiser);

    const riserGoldEdge = new THREE.Mesh(new THREE.BoxGeometry(8.24, 0.055, 0.07), matteGoldMat);
    riserGoldEdge.position.set(0, 0.36, 0.04);
    this.root.add(riserGoldEdge);

    // Back wall + timber rafters + stone pilasters
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.8, 0.35), warmWallMat);
    backWall.position.set(0, 2.3, -2.55);
    this.root.add(backWall);

    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(11.3, 1.35, 0.42), darkBeamMat);
    wainscot.position.set(0, 0.65, -2.5);
    this.root.add(wainscot);

    for (const px of [-4.15, -1.5, 1.5, 4.15]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 0.48), stoneTrimMat);
      pillar.position.set(px, 2.25, -2.35);
      this.root.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.56), matteGoldMat);
      cap.position.set(px, 4.45, -2.35);
      this.root.add(cap);
    }

    // Two royal medieval guild banners on the back wall
    const leftBanner = createBannerMesh(0x8c2e38, matteGoldMat, darkBeamMat);
    leftBanner.position.set(-2.82, 2.45, -2.26);
    this.root.add(leftBanner);

    const rightBanner = createBannerMesh(0x28436e, matteGoldMat, darkBeamMat);
    rightBanner.position.set(2.82, 2.45, -2.26);
    this.root.add(rightBanner);

    // Left flank prop: small medieval guild table + warm brass lantern
    const guildTable = new THREE.Group();
    guildTable.position.set(-3.75, 0, 0.55);
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.72), darkBeamMat);
    tableTop.position.y = 0.68;
    guildTable.add(tableTop);
    for (const [lx, lz] of [
      [-0.46, -0.26],
      [0.46, -0.26],
      [-0.46, 0.26],
      [0.46, 0.26],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.66, 0.09), darkBeamMat);
      leg.position.set(lx, 0.33, lz);
      guildTable.add(leg);
    }
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 8), matteGoldMat);
    lanternBase.position.set(0.1, 0.77, 0);
    guildTable.add(lanternBase);
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.22, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffdf99,
        emissive: 0xe6a840,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      }),
    );
    lanternGlass.position.set(0.1, 0.92, 0);
    guildTable.add(lanternGlass);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 8), matteGoldMat);
    lanternCap.position.set(0.1, 1.09, 0);
    guildTable.add(lanternCap);
    this.root.add(guildTable);

    // Right flank prop: compact gilded treasury chest
    const chest = new THREE.Group();
    chest.position.set(3.72, 0, 0.55);
    chest.rotation.y = -0.35;
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.62), darkBeamMat);
    chestBody.position.y = 0.25;
    chest.add(chestBody);
    const chestLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.95, 10, 1, false, 0, Math.PI),
      darkBeamMat,
    );
    chestLid.rotation.z = Math.PI / 2;
    chestLid.position.y = 0.5;
    chest.add(chestLid);
    for (const bx of [-0.32, 0.32]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.66), matteGoldMat);
      band.position.set(bx, 0.27, 0);
      chest.add(band);
    }
    const chestLock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), matteGoldMat);
    chestLock.position.set(0, 0.44, 0.32);
    chest.add(chestLock);
    this.root.add(chest);

    // 8 Circular Pedestals in 2 clean symmetrical amphitheater rows (RTL: Front 1,2,3,8 | Back 4,5,6,7)
    const slotCoords: Record<EmployeeId, { x: number; y: number; z: number }> = {
      1: { x: 2.55, y: 0.0, z: 1.08 },
      2: { x: 0.85, y: 0.0, z: 1.08 },
      3: { x: -0.85, y: 0.0, z: 1.08 },
      8: { x: -2.55, y: 0.0, z: 1.08 },
      4: { x: 2.4, y: 0.36, z: -0.95 },
      5: { x: 0.8, y: 0.36, z: -0.95 },
      6: { x: -0.8, y: 0.36, z: -0.95 },
      7: { x: -2.4, y: 0.36, z: -0.95 },
    };

    const roleByEmpId: Record<
      EmployeeId,
      'cashier' | 'stocker' | 'producer' | 'treasurer' | 'armyCashier'
    > = {
      1: 'cashier',
      2: 'stocker',
      3: 'producer',
      8: 'cashier',
      4: 'producer',
      5: 'stocker',
      6: 'treasurer',
      7: 'armyCashier',
    };

    for (const empId of EMPLOYEE_IDS) {
      const pos = slotCoords[empId];
      const pedestalGroup = new THREE.Group();
      pedestalGroup.position.set(pos.x, pos.y, pos.z);
      this.root.add(pedestalGroup);

      const discMat = new THREE.MeshStandardMaterial({
        color: 0x26314a,
        emissive: 0x101726,
        emissiveIntensity: 0.25,
        roughness: 0.72,
        metalness: 0.1,
      });
      const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 0.14, 24), discMat);
      discMesh.position.y = 0.07;
      pedestalGroup.add(discMesh);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xe0b354,
        emissive: 0xb8862c,
        emissiveIntensity: 0.22,
        roughness: 0.34,
        metalness: 0.58,
      });
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 10, 28), ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.14;
      pedestalGroup.add(ringMesh);

      // Authentic unified slim 3D character rig on the pedestal
      const characterRig = createStaffCharacter(roleByEmpId[empId], mats);
      characterRig.group.position.set(0, 0.14, 0);
      characterRig.group.rotation.y = 0; // Face the viewer cleanly
      const baseScale = characterRig.group.scale.clone();
      characterRig.group.visible = false;
      pedestalGroup.add(characterRig.group);

      // Level badge sprite above head
      const levelBadgeCanvas = document.createElement('canvas');
      levelBadgeCanvas.width = 160;
      levelBadgeCanvas.height = 84;
      drawLevelBadgeCanvas(levelBadgeCanvas, 'م.1', false);
      const levelBadgeTexture = new THREE.CanvasTexture(levelBadgeCanvas);
      levelBadgeTexture.colorSpace = THREE.SRGBColorSpace;
      const badgeMat = new THREE.SpriteMaterial({
        map: levelBadgeTexture,
        transparent: true,
        depthWrite: false,
      });
      const levelBadgeSprite = new THREE.Sprite(badgeMat);
      levelBadgeSprite.position.set(0, 1.92, 0);
      levelBadgeSprite.scale.set(0.68, 0.36, 1);
      levelBadgeSprite.visible = false;
      pedestalGroup.add(levelBadgeSprite);

      // Sleek 3D padlock for unhired / locked slot
      const lockGroup = createPadlockMesh(matteGoldMat, padlockDarkMat);
      lockGroup.position.set(0, 0.42, 0);
      pedestalGroup.add(lockGroup);

      this.slots.set(empId, {
        empId,
        localPos: new THREE.Vector3(pos.x, pos.y, pos.z),
        pedestalGroup,
        ringMesh,
        ringMat,
        discMesh,
        discMat,
        characterRig,
        baseScale,
        levelBadgeSprite,
        levelBadgeTexture,
        levelBadgeCanvas,
        lastBadgeText: 'م.1:0',
        lockGroup,
        hired: false,
        celebrateTimer: 0,
        celebrateDuration: 0.72,
      });
    }

    // Warm interactive Spotlight + soft volumetric beam cone
    this.spotlightTarget = new THREE.Object3D();
    this.spotlightTarget.position.set(slotCoords[1].x, slotCoords[1].y + 0.3, slotCoords[1].z);
    this.root.add(this.spotlightTarget);

    this.spotlight = new THREE.SpotLight(0xffe0a3, 4.2, 12, Math.PI / 5.5, 0.65, 1.2);
    this.spotlight.position.set(slotCoords[1].x, 4.6, slotCoords[1].z + 0.6);
    this.spotlight.target = this.spotlightTarget;
    this.root.add(this.spotlight);

    this.spotConeMat = new THREE.MeshBasicMaterial({
      color: 0xf4cf78,
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.spotConeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.88, 4.2, 20, 1, true),
      this.spotConeMat,
    );
    this.spotConeMesh.position.set(slotCoords[1].x, 2.25, slotCoords[1].z);
    this.root.add(this.spotConeMesh);

    // Pooled 3D golden spark cubes for hire/upgrade celebration (zero per-frame allocation)
    const sparkGeo = new THREE.OctahedronGeometry(0.065, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xf7d478,
      transparent: true,
      opacity: 0.95,
    });
    for (let i = 0; i < 28; i++) {
      const mesh = new THREE.Mesh(sparkGeo, sparkMat.clone());
      mesh.visible = false;
      this.root.add(mesh);
      this.sparks.push({
        mesh,
        active: false,
        age: 0,
        life: 0.6,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
  }

  public setVisible(visible: boolean): void {
    this.root.visible = visible;
    if (!visible) {
      for (const slot of this.slots.values()) {
        slot.celebrateTimer = 0;
        slot.characterRig.group.position.y = 0.14;
        slot.characterRig.group.rotation.y = 0;
        slot.characterRig.group.scale.copy(slot.baseScale);
      }
    }
  }

  public selectEmployee(empId: EmployeeId): void {
    this.selectedEmpId = empId;
  }

  public triggerCelebrate(empId: EmployeeId): void {
    this.selectedEmpId = empId;
    const slot = this.slots.get(empId);
    if (!slot) return;
    slot.celebrateTimer = slot.celebrateDuration;

    // Emit golden sparks burst around the pedestal
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < 18; i++) {
      const sp = this.sparks[i];
      if (sp.active) continue;
      sp.active = true;
      sp.age = 0;
      sp.life = 0.55 + (spawned % 4) * 0.09;
      const angle = (spawned / 18) * Math.PI * 2 + Math.random() * 0.35;
      const speed = 1.3 + Math.random() * 1.1;
      sp.vx = Math.cos(angle) * speed;
      sp.vy = 2.0 + Math.random() * 1.4;
      sp.vz = Math.sin(angle) * speed;
      sp.mesh.position.set(
        slot.localPos.x + Math.cos(angle) * 0.2,
        slot.localPos.y + 0.85,
        slot.localPos.z + Math.sin(angle) * 0.2,
      );
      sp.mesh.scale.setScalar(1);
      sp.mesh.visible = true;
      spawned++;
    }
  }

  public syncFromTycoon(tycoon: TycoonSaveExtension): void {
    for (const empId of EMPLOYEE_IDS) {
      const slot = this.slots.get(empId);
      const emp = tycoon.employees[empId];
      if (!slot || !emp) continue;

      const isHired = Boolean(emp.hired);
      slot.hired = isHired;
      slot.characterRig.group.visible = isHired;
      slot.levelBadgeSprite.visible = isHired;
      slot.lockGroup.visible = !isHired;

      if (isHired) {
        const displayLevel = 1 + Math.max(emp.speedLevel ?? 0, emp.carryLevel ?? 0);
        const isSel = empId === this.selectedEmpId;
        const badgeKey = `م.${displayLevel}:${isSel ? 1 : 0}`;
        if (slot.lastBadgeText !== badgeKey) {
          slot.lastBadgeText = badgeKey;
          drawLevelBadgeCanvas(slot.levelBadgeCanvas, `م.${displayLevel}`, isSel);
          slot.levelBadgeTexture.needsUpdate = true;
        }
      }
    }
  }

  public update(dt: number, viewportWidth: number, viewportHeight: number): void {
    if (!this.root.visible) return;
    this.elapsed += dt;

    const aspect = Math.max(0.5, viewportWidth / Math.max(1, viewportHeight));
    if (Math.abs(this.camera.aspect - aspect) > 0.002) {
      this.camera.aspect = aspect;
      this.camera.fov = aspect < 1.35 ? 43 : 36;
      this.camera.updateProjectionMatrix();
    }

    const activeSlot = this.slots.get(this.selectedEmpId);
    const damp = 1 - Math.exp(-8.5 * dt);

    if (activeSlot) {
      // Glide spotlight & volumetric cone smoothly onto selected pedestal
      this.spotlightTarget.position.x = THREE.MathUtils.lerp(
        this.spotlightTarget.position.x,
        activeSlot.localPos.x,
        damp,
      );
      this.spotlightTarget.position.y = THREE.MathUtils.lerp(
        this.spotlightTarget.position.y,
        activeSlot.localPos.y + 0.35,
        damp,
      );
      this.spotlightTarget.position.z = THREE.MathUtils.lerp(
        this.spotlightTarget.position.z,
        activeSlot.localPos.z,
        damp,
      );
      this.spotlight.position.x = this.spotlightTarget.position.x;
      this.spotlight.position.z = this.spotlightTarget.position.z + 0.45;
      this.spotConeMesh.position.set(
        this.spotlightTarget.position.x,
        activeSlot.localPos.y + 2.25,
        this.spotlightTarget.position.z,
      );
      this.spotConeMat.opacity = 0.08 + Math.sin(this.elapsed * 2.4) * 0.015;

      // Subtle camera focus shift toward selected pedestal
      this.desiredLookTarget.set(
        HR_STAGE_ORIGIN.x + activeSlot.localPos.x * 0.14,
        1.12 + activeSlot.localPos.y * 0.28,
        HR_STAGE_ORIGIN.z + activeSlot.localPos.z * 0.12 - 0.1,
      );
    }

    this.cameraLookTarget.lerp(this.desiredLookTarget, damp * 0.7);
    this.camera.position.set(
      HR_STAGE_ORIGIN.x + (this.cameraLookTarget.x - HR_STAGE_ORIGIN.x) * 0.25,
      3.85,
      HR_STAGE_ORIGIN.z + 7.45,
    );
    this.camera.lookAt(this.cameraLookTarget);

    // Animate each pedestal & character (idle breathing, looking, padlock hover, celebrate jump+spin)
    for (const empId of EMPLOYEE_IDS) {
      const slot = this.slots.get(empId);
      if (!slot) continue;
      const isSelected = empId === this.selectedEmpId;

      // Pedestal ring & disc glow smoothly
      const targetRingEmissive = isSelected ? 0.85 : slot.hired ? 0.26 : 0.06;
      slot.ringMat.emissiveIntensity = THREE.MathUtils.lerp(
        slot.ringMat.emissiveIntensity,
        targetRingEmissive,
        damp,
      );
      slot.discMat.emissiveIntensity = THREE.MathUtils.lerp(
        slot.discMat.emissiveIntensity,
        isSelected ? 0.42 : slot.hired ? 0.14 : 0.04,
        damp,
      );

      if (!slot.hired) {
        slot.lockGroup.position.y = 0.44 + Math.sin(this.elapsed * 2.2 + empId * 1.1) * 0.05;
        slot.lockGroup.rotation.y = Math.sin(this.elapsed * 1.2 + empId) * 0.35;
        continue;
      }

      const rig = slot.characterRig;
      if (rig.mixer) {
        rig.mixer.update(Math.min(dt, 0.05));
      }
      const effectiveBaseX = rig.glbRoot ? 1 : slot.baseScale.x;
      const effectiveBaseY = rig.glbRoot ? 1 : slot.baseScale.y;
      const effectiveBaseZ = rig.glbRoot ? 1 : slot.baseScale.z;

      if (slot.celebrateTimer > 0) {
        slot.celebrateTimer = Math.max(0, slot.celebrateTimer - dt);
        const t = 1 - slot.celebrateTimer / slot.celebrateDuration; // 0..1
        const jumpHeight = Math.sin(t * Math.PI) * 0.36;
        const spinAngle = slot.celebrateTimer === 0 ? 0 : t * Math.PI * 2;
        const squash = t > 0.82 ? 1 - Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.14 : 1 + Math.sin(t * Math.PI) * 0.07;
        const stretchXZ = 1 / Math.sqrt(Math.max(0.78, squash));

        rig.group.position.y = 0.14 + jumpHeight;
        rig.group.rotation.y = spinAngle;
        rig.group.scale.set(
          effectiveBaseX * stretchXZ,
          effectiveBaseY * squash,
          effectiveBaseZ * stretchXZ,
        );
        rig.leftArm.rotation.x = -Math.sin(t * Math.PI) * 1.25;
        rig.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.25;
        rig.leftLeg.rotation.x = Math.sin(t * Math.PI) * 0.22;
        rig.rightLeg.rotation.x = -Math.sin(t * Math.PI) * 0.22;
      } else {
        // Calm idle breathing & gentle forward-facing looking around
        const phase = this.elapsed * 2.1 + empId * 1.37;
        const breathe = Math.sin(phase) * 0.02;
        const lookYaw = Math.sin(this.elapsed * 0.9 + empId * 2.1) * 0.2;
        // Keep angle normalized near 0 so characters NEVER spin backwards after celebration
        let curY = rig.group.rotation.y % (Math.PI * 2);
        if (curY > Math.PI) curY -= Math.PI * 2;
        if (curY < -Math.PI) curY += Math.PI * 2;

        rig.group.position.y = 0.14;
        rig.group.rotation.y = THREE.MathUtils.lerp(curY, lookYaw, damp);
        rig.group.scale.set(
          effectiveBaseX * (1 - breathe * 0.35),
          effectiveBaseY * (1 + breathe),
          effectiveBaseZ * (1 - breathe * 0.35),
        );
        rig.body.position.y = 0.36 + Math.sin(phase) * 0.014;
        rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, Math.sin(phase) * 0.06, damp);
        rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -Math.sin(phase) * 0.06, damp);
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
      }

      slot.levelBadgeSprite.position.y =
        1.82 + (slot.celebrateTimer > 0 ? Math.sin((1 - slot.celebrateTimer / slot.celebrateDuration) * Math.PI) * 0.26 : Math.sin(this.elapsed * 2.0 + empId) * 0.025);
    }

    // Update golden spark particles
    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i];
      if (!sp.active) continue;
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      sp.vy -= 5.8 * dt;
      _targetVec.set(sp.vx * dt, sp.vy * dt, sp.vz * dt);
      sp.mesh.position.add(_targetVec);
      sp.mesh.rotation.x += dt * 7;
      sp.mesh.rotation.y += dt * 5;
      const lifeLeft = 1 - sp.age / sp.life;
      sp.mesh.scale.setScalar(0.35 + lifeLeft * 0.9);
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, lifeLeft * 1.4);
    }
  }

  public dispose(): void {
    for (const slot of this.slots.values()) {
      slot.levelBadgeTexture.dispose();
    }
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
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
    this.slots.clear();
  }
}
