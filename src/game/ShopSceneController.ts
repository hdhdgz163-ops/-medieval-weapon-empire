import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  computeForgeFlickerIntensity,
  createMedievalWorkshopEnvironment,
  getTierLightingConfig,
  TierLightingConfig,
  WORKSHOP_SHADOW_FRUSTUM,
} from './lightingRig';
import {
  createFramePacer,
  DisplayFpsStatus,
  expSmoothingFactor,
  FramePacer,
  TargetFps,
} from './framePacer';
import { soundEngine } from './audio';
import {
  beginOrAdvanceManualCheckout,
  CHECKOUT_PAYING_HYSTERESIS_RADIUS,
  completeCheckoutSaleForAgent,
  isAgentReadyAtFrontCheckout,
  isCheckoutQueueFull,
  isPointNearCheckoutCounter,
  repackCheckoutQueue,
  selectFreeQueueSlot,
  selectFrontCheckoutCustomer,
} from './checkout';
import {
  advanceAllBlacksmiths,
  advanceBlacksmithCrafting,
  applySalaryCycle,
  BLACKSMITH_UNLOCK_COSTS,
  canPlaceWeaponOnRackType,
  canUnlockOffice,
  createZeroWeaponMap,
  getBlacksmithVisualTier,
  getCustomerSpawnInterval,
  getDisplaySlotsPerWeapon,
  getEffectiveCheckoutDuration,
  getEffectiveSellPrice,
  getMaxConcurrentCustomers,
  getRackTypeForShopTier,
  getShopLevel,
  getStockerWalkSpeed,
  getTier2UpgradeEligibility,
  getTier3UpgradeEligibility,
  getTopSellingWeapon,
  getTotalDisplayedStock,
  getTotalReadyCount,
  getTotalSalaryPerCycle,
  getUnlockedWeaponsForTier,
  getVisibleBlacksmithCount,
  getWeaponVisualTier,
  hireStaff,
  isWeaponCraftableForTier,
  isWeaponUnlockedForTier,
  OFFICE_UNLOCK_COST,
  pickAutoCraftWeaponForSmith,
  pickAvailableWeaponForCustomer,
  pickNextReadyWeaponForStocker,
  pickWeaponForCustomerProfile,
  placeWeaponOnRack,
  purchaseProductUpgrade,
  purchaseRegisterUpgrade,
  purchaseShopTierUpgrade,
  purchaseUpgrade,
  recordCustomerLeftWithoutBuying,
  reserveWeaponFromRack,
  rollCustomerBuyerProfile,
  SALARY_CYCLE_SECONDS,
  saveGameState,
  startCraftOnBlacksmith,
  startOrQueueCraft,
  takeReadyWeapon,
  takeReadyWeaponForStocker,
  unlockBlacksmith,
  unlockOffice,
  upgradeBlacksmith,
  upgradeStaff,
  WEAPON_ORDER,
  WEAPONS,
} from './economy';
import { STRINGS } from './i18n';
import {
  CharacterRig,
  createCustomerCharacter,
  createFirstPersonViewmodel,
  createGoldenCustomerCharacter,
  createShopMaterials,
  createShopWorld,
  createSpecialCustomerCharacter,
  createWeaponMeshById,
  drawCustomerBadge,
  FirstPersonViewmodelRig,
  freezeStaticSubtree,
  ShopMaterials,
  ShopWorldRefs,
  StaffRig,
} from './models';
import {
  acceptSpecialOrder,
  assignStockToOrder,
  canCraftForOrder,
  cancelSpecialOrder,
  completeGoldenCheckout,
  deliverSpecialOrder,
  depositWeaponToOrderCollection,
  ensureBoardOrders,
  generateRandomSpecialOrder,
  getTotalOrderCollectedItems,
  pickNextOrderReadyForStocker,
  recordCustomerKindSpawned,
  refreshOrderStatuses,
  shouldSpawnGoldenCustomer,
  startCraftForOrder,
  takeOrderReadyForStocker,
  tickActiveOrders,
} from './orders';
import {
  advanceAgentAlongPath,
  applyCustomerPersonalSpace,
  buildBrowseToCheckoutPath,
  buildEnterAndBrowsePath,
  buildLeaveShopPath,
  buildRackToRackPath,
  buildSpecialCustomerEnterPath,
  buildSpecialCustomerLeavePath,
  buildStockerOrderCollectionToOutputPath,
  buildStockerToOrderCollectionPath,
  buildStockerToOutputPath,
  buildStockerToRackPath,
  CHECKOUT_QUEUE_SLOTS,
  detectNearbyZone,
  getRackCategoryForWeapon,
  getRackLookTarget,
  getRackStandWaypoint,
  isClearanceWeaponForTier,
  Point2D,
  resolveCircleObstacles,
  selectFreeRackBrowseSlot,
  SMITH_BAY_POSITIONS,
  WAYPOINTS,
} from './pathfinding';
import { createShopTextures, disposeShopTextures, MaterialTextureSet } from './textures';
import {
  CameraViewMode,
  ContextualPrompt,
  CustomerAgent,
  CustomerKind,
  GameScreenState,
  GoldenCheckoutOffer,
  HudSnapshot,
  InteractionZoneId,
  RackCategoryId,
  ShopSaveState,
  SpecialCustomerArchetype,
  SpecialOrder,
  StaffRole,
  UpgradeId,
  WeaponId,
  WeaponMaterial,
  WeaponVisualTier,
} from './types';

// Reusable scratch math objects (Zero GC inside tick)
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _euler = new THREE.Euler();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  isCoin: boolean;
}

interface ActiveCustomerEntity {
  agent: CustomerAgent;
  rig: CharacterRig;
  hitbox?: THREE.Mesh;
}

interface StockerAgentState {
  phase: 'idle' | 'to_output' | 'to_rack' | 'to_order_collection' | 'returning';
  x: number;
  z: number;
  rotY: number;
  walkCycle: number;
  carrying: WeaponId | null;
  carryingOrderId: string | null;
  lastRack: WeaponId | null;
  waypoints: Point2D[];
}

export interface SceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (message: string, tone: 'gold' | 'craft' | 'upgrade' | 'warn') => void;
  onFocusWeapon?: (weaponId: WeaponId) => void;
  onFocusCategory?: (category: RackCategoryId) => void;
  onOpenOfficeModal?: () => void;
  onOpenSmithsModal?: (smithIndex?: 0 | 1 | 2) => void;
  onShopTierUpgraded?: (newTier: number) => void;
  onGoldenCheckoutReady?: (offer: GoldenCheckoutOffer) => void;
  onSpecialCustomerOffer?: (order: SpecialOrder) => void;
  onOpenOrdersModal?: (initialTab?: 'active' | 'board') => void;
}

const MAX_PARTICLES = 64;
const BASE_ISO_OFFSET = new THREE.Vector3(7.8, 17.1, 14.9);
const PLAYER_EYE_Y = 0.8;
const FP_EYE_HEIGHT = 1.48;
const PLAYER_RADIUS = 0.36;
const PLAYER_SPEED = 4.9;

export class ShopSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private fpCamera: THREE.PerspectiveCamera;
  private activeCamera: THREE.Camera;
  private cameraMode: CameraViewMode = 'third';
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private textures: MaterialTextureSet;
  private materials: ShopMaterials;
  private world: ShopWorldRefs;
  private fpViewmodel: FirstPersonViewmodelRig;
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  private state: ShopSaveState;
  private screenState: GameScreenState = 'title';
  private callbacks: SceneCallbacks;

  private customers: ActiveCustomerEntity[] = [];
  private spawnTimer = 3.2;
  private specialSpawnTimer = 14;
  private doorOpenAmount = 1;
  private autoCraftCheckTimer = 0;
  private salaryTimer = 0;
  private smithHammerPhases: [number, number, number] = [0, 1.3, 2.7];
  private smithLastHits: [boolean, boolean, boolean] = [false, false, false];
  private cachedWeaponTiers: Partial<Record<WeaponId, WeaponVisualTier>> = {};
  private cachedOrderCollectionSig = '';
  private lastEventText: string | null = null;
  private hudSyncAccumulator = 0;
  private framePacer: FramePacer = createFramePacer(60);
  private currentLightCfg: TierLightingConfig = getTierLightingConfig(1);
  private frozenStaticNodeCount = 0;
  private cameraResetting = false;
  private targetZoom = 1.0;
  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private goldenOfferAutoOpenedTxIds = new Set<string>();
  private specialVisitorAutoOpenedIds = new Set<string>();
  private incomingSpecialOffer: SpecialOrder | null = null;

  // Player state & input
  private playerX = -0.5;
  private playerZ = 3.0;
  private playerRotY = Math.PI;
  private playerWalkCycle = 0;
  private playerCarrying: WeaponId | null = null;
  private playerCarryingOrderId: string | null = null;
  private playerWorkSwing = 0;
  private nearbyZone: ContextualPrompt | null = null;
  private keysDown = new Set<string>();
  private joystickVec = { x: 0, y: 0 };
  private moveSensitivity = 1.0;

  // First-person camera state
  private fpYaw = 0;
  private fpPitch = -0.08;
  private fpHeadBob = 0;
  private fpLookPointerId: number | null = null;
  private fpLastLookPos = { x: 0, y: 0 };
  private fpDragTravel = 0;
  private fpCarriedWeapon: WeaponId | null = null;
  private fpCarriedTier: WeaponVisualTier = 1;

  // Stocker NPC state
  private stocker: StockerAgentState = {
    phase: 'idle',
    x: WAYPOINTS.stockerIdleSpot.x,
    z: WAYPOINTS.stockerIdleSpot.z,
    rotY: 0,
    walkCycle: 0,
    carrying: null,
    carryingOrderId: null,
    lastRack: null,
    waypoints: [],
  };

  private lastFrameMs = 0;
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, initialState: ShopSaveState, callbacks: SceneCallbacks) {
    this.container = container;
    this.state = initialState;
    ensureBoardOrders(this.state);
    refreshOrderStatuses(this.state);
    this.callbacks = callbacks;
    soundEngine.setMuted(initialState.muted);

    this.doorOpenAmount = initialState.shopOpen ? 1 : 0;

    const hasInitClearance = this.hasClearanceStock(
      initialState.shopTier,
      initialState.inventory,
      null,
    );
    const safePos = resolveCircleObstacles(
      initialState.playerPos?.x ?? WAYPOINTS.playerSpawn.x,
      initialState.playerPos?.z ?? WAYPOINTS.playerSpawn.z,
      PLAYER_RADIUS,
      initialState.officeUnlocked,
      initialState.shopTier,
      hasInitClearance,
    );
    this.playerX = safePos.x;
    this.playerZ = safePos.z;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Sunlit Cerulean Medieval Sky & Warm Horizon Fog (matching Courtyard Reference)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5aaee0);
    this.scene.fog = new THREE.Fog(0x8ec8e8, 44, 88);

    // Procedural medieval courtyard + forge-hearth PMREM reflection environment (zero extra runtime cost)
    this.scene.environment = createMedievalWorkshopEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.44;

    // Fixed-Angle Tilted Isometric Orthographic Camera centered on Player
    const frustum = this.computeFrustumSize(width, height);
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      1.0,
      92,
    );
    const initialTarget = new THREE.Vector3(this.playerX, PLAYER_EYE_Y, this.playerZ);
    this.camera.position.copy(initialTarget).add(BASE_ISO_OFFSET);
    this.camera.lookAt(initialTarget);

    // First-Person Perspective Camera attached to scene (for FP hands viewmodel)
    this.fpCamera = new THREE.PerspectiveCamera(aspect < 0.75 ? 74 : 66, aspect, 0.1, 90);
    this.fpCamera.rotation.order = 'YXZ';
    this.fpCamera.position.set(this.playerX, FP_EYE_HEIGHT, this.playerZ);
    this.fpCamera.rotation.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
    this.scene.add(this.fpCamera);
    this.activeCamera = this.camera;

    // Lock Orbit Rotation & Pan so the isometric angle stays rock-solid while following player
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(initialTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enableRotate = false;
    this.controls.enablePan = false;
    this.controls.enableZoom = true;
    this.controls.minZoom = 0.75;
    this.controls.maxZoom = 1.9;
    this.controls.addEventListener('change', () => {
      this.targetZoom = this.camera.zoom;
    });

    // Warm Golden Sunlit Courtyard + Cool Sky Bounce + Subtle Forge Rim Rig (calibrated per tier)
    const initLight = getTierLightingConfig(initialState.shopTier);
    this.currentLightCfg = initLight;
    this.renderer.toneMappingExposure = initLight.exposure;
    this.scene.environmentIntensity = initLight.environmentIntensity;

    this.hemiLight = new THREE.HemisphereLight(
      initLight.hemi.skyColor,
      initLight.hemi.groundColor,
      initLight.hemi.intensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(initLight.key.color, initLight.key.intensity);
    this.keyLight.position.set(...initLight.key.position);
    this.keyLight.target.position.set(...WORKSHOP_SHADOW_FRUSTUM.target);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = WORKSHOP_SHADOW_FRUSTUM.left;
    this.keyLight.shadow.camera.right = WORKSHOP_SHADOW_FRUSTUM.right;
    this.keyLight.shadow.camera.top = WORKSHOP_SHADOW_FRUSTUM.top;
    this.keyLight.shadow.camera.bottom = WORKSHOP_SHADOW_FRUSTUM.bottom;
    this.keyLight.shadow.camera.near = WORKSHOP_SHADOW_FRUSTUM.near;
    this.keyLight.shadow.camera.far = WORKSHOP_SHADOW_FRUSTUM.far;
    this.keyLight.shadow.bias = WORKSHOP_SHADOW_FRUSTUM.bias;
    this.keyLight.shadow.normalBias = WORKSHOP_SHADOW_FRUSTUM.normalBias;
    this.keyLight.shadow.radius = WORKSHOP_SHADOW_FRUSTUM.radius;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Cool sky-bounced fill from opposite quadrant preserves crisp warm/cool shadow contrast
    this.fillLight = new THREE.DirectionalLight(initLight.fill.color, initLight.fill.intensity);
    this.fillLight.position.set(...initLight.fill.position);
    this.scene.add(this.fillLight);

    // Subtle warm forge-side back-rim separating weapon silhouettes, stone piers & iron hoods
    this.rimLight = new THREE.DirectionalLight(initLight.rim.color, initLight.rim.intensity);
    this.rimLight.position.set(...initLight.rim.position);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createShopTextures(maxAniso);
    this.materials = createShopMaterials(this.textures);
    this.world = createShopWorld(this.materials, this.isSoftwareGl);
    this.scene.add(this.world.root);

    this.fpViewmodel = createFirstPersonViewmodel(this.materials);
    this.fpViewmodel.root.visible = false;
    this.fpCamera.add(this.fpViewmodel.root);

    // Pooled InstancedMesh Particle Ring Buffer (sparks & coins)
    const particleGeo = new THREE.OctahedronGeometry(0.055, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0,
        isCoin: false,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffa73b));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.world.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.world.playerRig.group.rotation.y = this.playerRotY;

    this.syncRackVisuals();
    this.syncWorldUpgradesAndStaff();
    this.freezeStaticWorldNodes();
    this.refreshNearbyZone();
    this.emitHudSnapshot();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.onPointerCancel);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearHeldInputs);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Expose read-only camera & player coordinates for automated verification (zero visible UI)
    (window as unknown as { __armoryDebug?: () => unknown }).__armoryDebug = () => ({
      gold: this.state.gold,
      shopTier: this.state.shopTier,
      shopOpen: this.state.shopOpen,
      doorOpenAmount: Number(this.doorOpenAmount.toFixed(3)),
      activeCustomerCount: this.customers.length,
      tier2Eligible: getTier2UpgradeEligibility(this.state).eligible,
      tier3Eligible: getTier3UpgradeEligibility(this.state).eligible,
      cameraMode: this.cameraMode,
      cameraPos: {
        x: Number(this.camera.position.x.toFixed(4)),
        y: Number(this.camera.position.y.toFixed(4)),
        z: Number(this.camera.position.z.toFixed(4)),
      },
      fpCameraPos: {
        x: Number(this.fpCamera.position.x.toFixed(4)),
        y: Number(this.fpCamera.position.y.toFixed(4)),
        z: Number(this.fpCamera.position.z.toFixed(4)),
      },
      fpYaw: Number(this.fpYaw.toFixed(4)),
      fpPitch: Number(this.fpPitch.toFixed(4)),
      playerBodyVisible: this.world.playerRig.group.visible,
      playerCarrying: this.playerCarrying,
      nearbyZone: this.nearbyZone?.zone ?? null,
      targetPos: {
        x: Number(this.controls.target.x.toFixed(4)),
        y: Number(this.controls.target.y.toFixed(4)),
        z: Number(this.controls.target.z.toFixed(4)),
      },
      playerPos: {
        x: Number(this.playerX.toFixed(3)),
        z: Number(this.playerZ.toFixed(3)),
      },
      zoom: Number(this.camera.zoom.toFixed(3)),
      weaponTiers: { ...this.cachedWeaponTiers },
      stockerPhase: this.stocker.phase,
      stockerCarrying: this.stocker.carrying,
      stockerCarryingOrderId: this.stocker.carryingOrderId,
      woodClearanceVisible:
        this.world.tier2WoodClearanceRack.visible || this.world.tier3ClearanceRack.visible,
      tier3ClearanceVisible: this.world.tier3ClearanceRack.visible,
      inventory: { ...this.state.inventory },
      readyBuffer: { ...this.state.readyBuffer },
      orderReadyBuffer: [...this.state.orderReadyBuffer],
      regularSinceGolden: this.state.regularSinceGolden,
      goldenOffer: this.getActiveGoldenOffer(),
      activeOrders: this.state.activeOrders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it })) })),
      boardOrders: this.state.boardOrders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it })) })),
      incomingSpecialOffer: this.incomingSpecialOffer ? { ...this.incomingSpecialOffer } : null,
      playerCarryingOrderId: this.playerCarryingOrderId,
      blacksmithsUnlocked: [
        this.state.blacksmiths[0].unlocked,
        this.state.blacksmiths[1].unlocked,
        this.state.blacksmiths[2].unlocked,
      ],
      blacksmithActiveCraft: this.state.blacksmiths[0].activeCraft
        ? { ...this.state.blacksmiths[0].activeCraft }
        : null,
      blacksmith1ActiveCraft: this.state.blacksmiths[1].activeCraft
        ? { ...this.state.blacksmiths[1].activeCraft }
        : null,
      blacksmithQueue: [...this.state.blacksmiths[0].craftQueue],
      blacksmith1Queue: [...this.state.blacksmiths[1].craftQueue],
      fpsStatus: this.framePacer.getStatus(),
      frozenStaticNodes: this.frozenStaticNodeCount,
    });

    (window as unknown as {
      __armoryDebugSpawnGolden?: () => boolean;
      __armoryDebugSpawnSpecial?: (archetype?: SpecialCustomerArchetype) => boolean;
    }).__armoryDebugSpawnGolden = () => {
      if (this.screenState !== 'playing') return false;
      this.state.shopOpen = true;
      this.doorOpenAmount = 1;
      return this.spawnCustomer(true);
    };
    (window as unknown as {
      __armoryDebugSpawnSpecial?: (archetype?: SpecialCustomerArchetype) => boolean;
    }).__armoryDebugSpawnSpecial = (archetype?: SpecialCustomerArchetype) => {
      if (this.screenState !== 'playing') return false;
      this.state.shopOpen = true;
      this.doorOpenAmount = 1;
      return this.spawnSpecialCustomer(archetype);
    };

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private computeFrustumSize(width: number, height: number): number {
    const aspect = width / Math.max(height, 1);
    return aspect < 0.85
      ? Math.max(14.0, Math.min(21.0, 10.2 / Math.max(aspect, 0.42)))
      : 13.2;
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const frustum = this.computeFrustumSize(width, height);
    const aspect = width / height;

    this.camera.left = (-frustum * aspect) / 2;
    this.camera.right = (frustum * aspect) / 2;
    this.camera.top = frustum / 2;
    this.camera.bottom = -frustum / 2;
    this.camera.updateProjectionMatrix();

    this.fpCamera.fov = aspect < 0.75 ? 74 : 66;
    this.fpCamera.aspect = aspect;
    this.fpCamera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.activeCamera);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private clearHeldInputs = () => {
    this.keysDown.clear();
    this.joystickVec.x = 0;
    this.joystickVec.y = 0;
    this.fpLookPointerId = null;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearHeldInputs();
    } else {
      this.framePacer.resetTiming();
      this.lastFrameMs = performance.now();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.screenState !== 'playing') return;
    const k = e.key.toLowerCase();
    if (
      k === 'w' ||
      k === 'a' ||
      k === 's' ||
      k === 'd' ||
      k === 'arrowup' ||
      k === 'arrowdown' ||
      k === 'arrowleft' ||
      k === 'arrowright'
    ) {
      this.keysDown.add(k);
    } else if ((k === 'e' || e.code === 'Space') && !e.repeat) {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'BUTTON' || activeTag === 'INPUT' || activeTag === 'SELECT') return;
      e.preventDefault();
      this.triggerPrimaryInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.key.toLowerCase());
  };

  public setJoystickInput(dx: number, dy: number) {
    this.joystickVec.x = Math.max(-1, Math.min(1, dx));
    this.joystickVec.y = Math.max(-1, Math.min(1, dy));
  }

  public adjustZoom(delta: number) {
    this.cameraResetting = false;
    this.targetZoom = THREE.MathUtils.clamp(this.camera.zoom + delta, 0.65, 1.9);
    this.camera.zoom = this.targetZoom;
    this.camera.updateProjectionMatrix();
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    if (this.cameraMode === 'first' && this.screenState === 'playing' && this.fpLookPointerId === null) {
      this.fpLookPointerId = e.pointerId;
      this.fpLastLookPos = { x: e.clientX, y: e.clientY };
      this.fpDragTravel = 0;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (
      this.cameraMode !== 'first' ||
      this.screenState !== 'playing' ||
      e.pointerId !== this.fpLookPointerId
    ) {
      return;
    }
    const dx = e.clientX - this.fpLastLookPos.x;
    const dy = e.clientY - this.fpLastLookPos.y;
    this.fpLastLookPos = { x: e.clientX, y: e.clientY };
    this.fpDragTravel += Math.hypot(dx, dy);

    const lookSens = e.pointerType === 'touch' ? 0.0052 : 0.0042;
    this.fpYaw -= dx * lookSens;
    this.fpPitch = THREE.MathUtils.clamp(this.fpPitch - dy * lookSens, -0.95, 0.72);
    this.playerRotY = this.fpYaw + Math.PI;
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (e.pointerId === this.fpLookPointerId) {
      this.fpLookPointerId = null;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    const isLookPointer = e.pointerId === this.fpLookPointerId;
    const dist = isLookPointer
      ? this.fpDragTravel
      : Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (isLookPointer) {
      this.fpLookPointerId = null;
    }
    if (this.screenState !== 'playing') return;
    if (dist > 8) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.activeCamera);
    const hits = this.raycaster.intersectObjects(this.world.interactables, false);
    const validHit = hits.find((h) => {
      let cur: THREE.Object3D | null = h.object;
      while (cur) {
        if (cur !== h.object && !cur.visible) return false;
        cur = cur.parent;
      }
      const ud = h.object.userData;
      if (ud.interactType === 'rack' && ud.minTier !== undefined) {
        return ud.minTier === this.state.shopTier;
      }
      if (ud.interactType === 'smith' && ud.smithIndex !== undefined) {
        return (ud.smithIndex as number) + 1 <= getVisibleBlacksmithCount(this.state.shopTier);
      }
      return true;
    });
    if (!validHit) return;

    const hitData = validHit.object.userData;
    if (hitData.interactType === 'rack' && hitData.category) {
      const cat = hitData.category as RackCategoryId;
      if (this.playerCarrying) {
        if (hitData.isClearance && this.state.shopTier >= 3) {
          if (isClearanceWeaponForTier(this.playerCarrying, this.state.shopTier)) {
            this.tryPlaceCarriedWeapon(this.playerCarrying, WEAPONS[this.playerCarrying].material);
          } else {
            const t = STRINGS[this.state.language];
            this.callbacks.onToast(t.wrongRackMaterialToast, 'warn');
            soundEngine.playUiClick(0.7);
          }
          return;
        }
        const rackType =
          (hitData.rackType as WeaponMaterial | undefined) ??
          getRackTypeForShopTier(this.state.shopTier);
        if (!canPlaceWeaponOnRackType(this.playerCarrying, rackType)) {
          const t = STRINGS[this.state.language];
          this.callbacks.onToast(t.wrongRackMaterialToast, 'warn');
          soundEngine.playUiClick(0.7);
          return;
        }
        if (rackType === 'wood' && this.state.shopTier >= 2) {
          this.tryPlaceCarriedWeapon(this.playerCarrying, 'wood');
          return;
        }
        if (WEAPONS[this.playerCarrying].category === cat) {
          this.tryPlaceCarriedWeapon(this.playerCarrying, rackType);
          return;
        }
      }
      this.callbacks.onFocusCategory?.(cat);
      if (hitData.weaponId) {
        this.callbacks.onFocusWeapon?.(hitData.weaponId as WeaponId);
      }
    } else if (hitData.interactType === 'smith' && hitData.smithIndex !== undefined) {
      const idx = hitData.smithIndex as 0 | 1 | 2;
      const smith = this.state.blacksmiths[idx];
      if (smith.unlocked && smith.activeCraft) {
        this.hammerSmithCraft(idx, 0.35);
      } else {
        this.callbacks.onOpenSmithsModal?.(idx);
      }
    } else if (hitData.interactType === 'checkout') {
      if (!this.isPlayerAtCheckout()) {
        const t = STRINGS[this.state.language];
        this.callbacks.onToast(t.moveCloserToCheckoutToast, 'warn');
        soundEngine.playUiClick(0.8);
      } else {
        this.tryStartManualCheckout();
      }
    } else if (hitData.interactType === 'office_door') {
      if (!this.state.officeUnlocked) {
        this.triggerUnlockOffice();
      }
    } else if (hitData.interactType === 'office_desk') {
      if (this.state.officeUnlocked) {
        this.callbacks.onOpenOfficeModal?.();
      }
    } else if (hitData.interactType === 'order_board') {
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOrdersModal?.('board');
    } else if (hitData.interactType === 'order_collection') {
      if (this.playerCarrying && this.playerCarryingOrderId) {
        this.tryPlaceOrderCarriedWeapon();
      } else {
        soundEngine.playUiClick(1.05);
        this.callbacks.onOpenOrdersModal?.('active');
      }
    } else if (hitData.interactType === 'special_customer') {
      if (this.incomingSpecialOffer) {
        soundEngine.playUiClick(1.08);
        this.callbacks.onSpecialCustomerOffer?.({ ...this.incomingSpecialOffer, items: this.incomingSpecialOffer.items.map((it) => ({ ...it })) });
      }
    }
  };

  public setCameraMode(mode: CameraViewMode) {
    const changed = this.cameraMode !== mode;
    this.cameraMode = mode;
    this.fpLookPointerId = null;

    if (mode === 'first') {
      this.controls.enabled = false;
      this.world.playerRig.group.visible = false;
      this.fpViewmodel.root.visible = true;
      if (changed) {
        let yaw = this.playerRotY - Math.PI;
        while (yaw > Math.PI) yaw -= Math.PI * 2;
        while (yaw < -Math.PI) yaw += Math.PI * 2;
        this.fpYaw = yaw;
        this.fpPitch = -0.08;
      }
      this.fpHeadBob = 0;
      this.fpCamera.position.set(this.playerX, FP_EYE_HEIGHT, this.playerZ);
      this.fpCamera.rotation.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
      this.activeCamera = this.fpCamera;
    } else {
      this.world.playerRig.group.visible = true;
      this.fpViewmodel.root.visible = false;
      this.controls.enabled = this.screenState === 'playing';
      this.activeCamera = this.camera;
      this.controls.target.set(this.playerX, PLAYER_EYE_Y, this.playerZ);
      this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);
      this.controls.update();
    }
    this.renderer.render(this.scene, this.activeCamera);
  }

  public setScreenState(next: GameScreenState) {
    this.screenState = next;
    this.controls.enabled = next === 'playing' && this.cameraMode === 'third';
    if (next !== 'playing') {
      this.clearHeldInputs();
    }
    if (next === 'playing' && this.cameraMode === 'third') {
      this.cameraResetting = true;
    }
    soundEngine.setForgeAmbient(
      this.screenState === 'playing' && this.state.shopTier >= 3 && !this.state.muted,
    );
  }

  public resetCamera() {
    this.targetZoom = 1.0;
    this.cameraResetting = true;
  }

  public getState(): ShopSaveState {
    return this.state;
  }

  public setLanguage(lang: 'ar' | 'en') {
    this.state.language = lang;
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public setMuted(muted: boolean) {
    this.state.muted = muted;
    soundEngine.setMuted(muted);
    soundEngine.setForgeAmbient(
      this.screenState === 'playing' && this.state.shopTier >= 3 && !muted,
    );
    saveGameState(this.state);
  }

  public setMoveSensitivity(sensitivity: number) {
    this.moveSensitivity = Math.max(0.7, Math.min(1.4, sensitivity));
  }

  public setGraphicsQuality(quality: 'low' | 'medium' | 'high') {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      if (this.keyLight.shadow.mapSize.x !== 1024) {
        this.keyLight.shadow.mapSize.set(1024, 1024);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      if (this.keyLight.shadow.mapSize.x !== 2048) {
        this.keyLight.shadow.mapSize.set(2048, 2048);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setTargetFps(fps: TargetFps) {
    // Only updates frame pacing cap — never reduces textures, shadows, AO, lighting, or geometry
    this.framePacer.setTargetFps(fps);
  }

  public getDisplayFpsStatus(): DisplayFpsStatus {
    return this.framePacer.getStatus();
  }

  private freezeStaticWorldNodes() {
    const dynamicRoots = new Set<THREE.Object3D>([
      this.world.doorLeftPivot,
      this.world.doorRightPivot,
      this.world.playerRig.group,
      this.world.staffRigs.cashier.group,
      this.world.staffRigs.producer.group,
      this.world.staffRigs.stocker.group,
      this.world.registerGroup,
      this.world.interactionRing,
      this.world.officeDoorBarrier,
      this.world.tier2WoodClearanceRack,
      this.world.tier3ClearanceRack,
      this.world.forgeLight,
      this.world.forgeLightBay1,
    ]);
    for (const bay of this.world.blacksmithBays) {
      dynamicRoots.add(bay.root);
    }
    for (const light of this.world.torchLights) {
      dynamicRoots.add(light);
    }
    for (const flame of this.world.torchFlames) {
      dynamicRoots.add(flame);
    }
    for (const smoke of this.world.tier3SmokeSprites) {
      dynamicRoots.add(smoke.mesh);
    }
    for (const heat of this.world.tier3HeatMeshes) {
      dynamicRoots.add(heat);
    }
    for (const glow of this.world.hearthGlowMeshes) {
      dynamicRoots.add(glow);
    }
    for (const slot of this.world.orderCollectionSlots) {
      dynamicRoots.add(slot);
    }
    for (const wId of WEAPON_ORDER) {
      for (const tierKey of [1, 2, 3] as const) {
        for (const s of this.world.rackSlotsByTier[tierKey][wId]) {
          dynamicRoots.add(s);
        }
        for (const p of this.world.rackPedestalsByTier[tierKey][wId]) {
          dynamicRoots.add(p);
        }
      }
      for (const s of this.world.forgeOutputSlots[wId]) {
        dynamicRoots.add(s);
      }
    }

    this.frozenStaticNodeCount = freezeStaticSubtree(this.world.root, dynamicRoots);
  }

  public replaceState(nextState: ShopSaveState) {
    for (const c of this.customers) {
      if (c.hitbox) {
        const idx = this.world.interactables.indexOf(c.hitbox);
        if (idx >= 0) this.world.interactables.splice(idx, 1);
      }
      this.scene.remove(c.rig.group);
      c.rig.badgeTexture.dispose();
    }
    this.customers = [];
    this.state = nextState;
    ensureBoardOrders(this.state);
    refreshOrderStatuses(this.state);
    this.doorOpenAmount = nextState.shopOpen ? 1 : 0;
    this.spawnTimer = 3.0;
    this.specialSpawnTimer = 14;
    this.salaryTimer = 0;
    this.autoCraftCheckTimer = 0;
    this.lastEventText = null;
    this.goldenOfferAutoOpenedTxIds.clear();
    this.specialVisitorAutoOpenedIds.clear();
    this.incomingSpecialOffer = null;

    this.playerX = nextState.playerPos?.x ?? WAYPOINTS.playerSpawn.x;
    this.playerZ = nextState.playerPos?.z ?? WAYPOINTS.playerSpawn.z;
    this.playerRotY = Math.PI;
    this.fpYaw = 0;
    this.fpPitch = -0.08;
    this.fpHeadBob = 0;
    this.clearCarryMesh(this.world.playerRig);
    this.playerCarrying = null;
    this.playerCarryingOrderId = null;

    this.stocker = {
      phase: 'idle',
      x: WAYPOINTS.stockerIdleSpot.x,
      z: WAYPOINTS.stockerIdleSpot.z,
      rotY: 0,
      walkCycle: 0,
      carrying: null,
      carryingOrderId: null,
      lastRack: null,
      waypoints: [],
    };
    this.clearCarryMesh(this.world.staffRigs.stocker);
    this.world.staffRigs.stocker.group.position.set(this.stocker.x, 0, this.stocker.z);

    this.world.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.world.playerRig.group.rotation.y = this.playerRotY;
    this.world.playerRig.group.visible = this.cameraMode === 'third';
    this.fpViewmodel.root.visible = this.cameraMode === 'first';
    this.fpCamera.position.set(this.playerX, FP_EYE_HEIGHT, this.playerZ);
    this.fpCamera.rotation.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
    this.controls.target.set(this.playerX, PLAYER_EYE_Y, this.playerZ);
    this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);
    this.controls.update();

    soundEngine.setMuted(nextState.muted);
    saveGameState(this.state);
    this.syncRackVisuals();
    this.syncWorldUpgradesAndStaff();
    this.refreshNearbyZone();
    this.emitHudSnapshot();
  }

  private clearCarryMesh(rig: StaffRig) {
    while (rig.carryMount.children.length > 0) {
      const child = rig.carryMount.children[0];
      rig.carryMount.remove(child);
      this.disposeChildGeometries(child);
    }
  }

  private setCarryMesh(rig: StaffRig, weaponId: WeaponId | null) {
    this.clearCarryMesh(rig);
    if (weaponId) {
      const tier = getWeaponVisualTier(this.state.productLevels[weaponId] ?? 1);
      const m = createWeaponMeshById(weaponId, this.materials, tier);
      rig.carryMount.add(m);
    }
  }

  private disposeChildGeometries(root: THREE.Object3D) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
  }

  private replaceAnchorWeaponMesh(anchor: THREE.Group, weaponId: WeaponId, tier: WeaponVisualTier) {
    while (anchor.children.length > 0) {
      const child = anchor.children[0];
      anchor.remove(child);
      this.disposeChildGeometries(child);
    }
    anchor.add(createWeaponMeshById(weaponId, this.materials, tier));
  }

  public triggerCraft(weaponId: WeaponId, smithIndex?: 0 | 1 | 2): boolean {
    const t = STRINGS[this.state.language];
    if (!isWeaponUnlockedForTier(weaponId, this.state.shopTier)) {
      this.callbacks.onToast(
        WEAPONS[weaponId].unlockTier >= 3 ? t.unlocksAtIronShop : t.unlocksAtStoneShop,
        'warn',
      );
      soundEngine.playUiClick(0.7);
      return false;
    }
    if (!isWeaponCraftableForTier(weaponId, this.state.shopTier)) {
      this.callbacks.onToast(
        this.state.shopTier >= 3 ? t.discontinuedInIronShop : t.discontinuedInStoneShop,
        'warn',
      );
      soundEngine.playUiClick(0.7);
      return false;
    }
    const ok =
      smithIndex !== undefined
        ? startCraftOnBlacksmith(this.state, smithIndex, weaponId)
        : startOrQueueCraft(this.state, weaponId);
    if (!ok) {
      const maxSlots = getDisplaySlotsPerWeapon(this.state);
      let current = this.state.inventory[weaponId] + this.state.readyBuffer[weaponId];
      for (const smith of this.state.blacksmiths) {
        if (!smith.unlocked) continue;
        if (smith.activeCraft?.weaponId === weaponId) current += 1;
        current += smith.craftQueue.filter((w) => w === weaponId).length;
      }
      if (current >= maxSlots) {
        this.callbacks.onToast(t.rackFull, 'warn');
      } else if (this.state.gold < WEAPONS[weaponId].craftCost) {
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.7);
      return false;
    }

    const bayPos = SMITH_BAY_POSITIONS[smithIndex ?? 0];
    soundEngine.playForgeStrike(this.state.shopTier >= 3);
    this.emitParticles(bayPos.anvilX, 1.15, bayPos.anvilZ, 6, false);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUnlockBlacksmith(smithIndex: 0 | 1 | 2): boolean {
    const t = STRINGS[this.state.language];
    const ok = unlockBlacksmith(this.state, smithIndex);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }
    const msg = t.smithUnlockedToast(smithIndex + 1);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const bay = SMITH_BAY_POSITIONS[smithIndex];
    this.emitParticles(bay.centerX, 1.35, bay.anvilZ, 18, true);
    this.syncWorldUpgradesAndStaff();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeBlacksmith(smithIndex: 0 | 1 | 2): boolean {
    const t = STRINGS[this.state.language];
    const prevTier = getBlacksmithVisualTier(this.state.blacksmiths[smithIndex].level);
    const ok = upgradeBlacksmith(this.state, smithIndex);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }
    const nextLvl = this.state.blacksmiths[smithIndex].level;
    const nextTier = getBlacksmithVisualTier(nextLvl);
    const tierChanged = nextTier > prevTier;
    const msg = t.smithUpgradedToast(smithIndex + 1, nextLvl, tierChanged);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const bay = SMITH_BAY_POSITIONS[smithIndex];
    this.emitParticles(bay.centerX, 1.45, bay.anvilZ, tierChanged ? 24 : 12, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerToggleBlacksmithAuto(smithIndex: 0 | 1 | 2) {
    const smith = this.state.blacksmiths[smithIndex];
    if (!smith.unlocked) return;
    smith.autoActive = !smith.autoActive;
    soundEngine.playUiClick(1.0);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public triggerSetBlacksmithSpecialty(smithIndex: 0 | 1 | 2, weaponId: WeaponId | 'auto') {
    const smith = this.state.blacksmiths[smithIndex];
    if (!smith.unlocked) return;
    smith.preferredWeapon =
      weaponId === 'auto' || isWeaponCraftableForTier(weaponId, this.state.shopTier)
        ? weaponId
        : 'auto';
    soundEngine.playUiClick(1.05);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public triggerUpgradeProduct(weaponId: WeaponId): boolean {
    const t = STRINGS[this.state.language];
    const ok = purchaseProductUpgrade(this.state, weaponId);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }
    const newLevel = this.state.productLevels[weaponId];
    const msg = t.productUpgradedToast(t.weapons[weaponId].name, newLevel);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const rackTarget = getRackLookTarget(weaponId, this.state.shopTier);
    this.emitParticles(rackTarget.x, 1.45, rackTarget.z, 16, true);
    this.syncRackVisuals();
    if (this.playerCarrying === weaponId) {
      this.setCarryMesh(this.world.playerRig, weaponId);
    }
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgrade(upgradeId: UpgradeId): boolean {
    const t = STRINGS[this.state.language];
    const ok = purchaseUpgrade(this.state, upgradeId);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const newLevel = this.state.upgrades[upgradeId];
    const msg = t.upgradedToast(t.upgrades[upgradeId].name, newLevel);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(0, 1.6, 0.2, 12, true);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerRegisterUpgrade(): boolean {
    const t = STRINGS[this.state.language];
    const ok = purchaseRegisterUpgrade(this.state);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const msg = t.registerUpgradedToast(this.state.registerLevel);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(4.85, 1.45, 4.0, 14, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUnlockOffice(): boolean {
    const t = STRINGS[this.state.language];
    const check = canUnlockOffice(this.state);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.7);
      return false;
    }

    unlockOffice(this.state);
    this.lastEventText = t.officeUnlockedToast;
    this.callbacks.onToast(t.officeUnlockedToast, 'upgrade');
    soundEngine.playUpgradeFanfare();
    this.emitParticles(7.65, 1.4, -0.4, 16, true);
    this.syncWorldUpgradesAndStaff();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerHireStaff(role: StaffRole): boolean {
    const t = STRINGS[this.state.language];
    const ok = hireStaff(this.state, role);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const roleName = t.staffRoles[role].name;
    const msg = t.staffHiredToast(roleName);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    const fxPos =
      role === 'cashier'
        ? { x: 6.25, z: 4.0 }
        : role === 'producer'
          ? { x: 3.8, z: -5.8 }
          : { x: 3.2, z: -4.8 };
    this.emitParticles(fxPos.x, 1.2, fxPos.z, 12, true);
    this.syncWorldUpgradesAndStaff();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerUpgradeStaff(role: StaffRole): boolean {
    const t = STRINGS[this.state.language];
    const ok = upgradeStaff(this.state, role);
    if (!ok) {
      soundEngine.playUiClick(0.7);
      this.callbacks.onToast(t.noGold, 'warn');
      return false;
    }

    const roleName = t.staffRoles[role].name;
    const msg = t.staffUpgradedToast(roleName, this.state.staff[role].level);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'upgrade');
    soundEngine.playUpgradeFanfare();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerToggleStaffAuto(role: StaffRole) {
    if (!this.state.staff[role].hired) return;
    this.state.staff[role].autoActive = !this.state.staff[role].autoActive;
    soundEngine.playUiClick(1.0);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public setShopOpen(open: boolean) {
    if (this.state.shopOpen === open) return;
    this.state.shopOpen = open;
    const t = STRINGS[this.state.language];
    soundEngine.playWoodenDoor(open);
    const msg = open ? t.shopOpenedToast : t.shopClosedToast;
    this.lastEventText = msg;
    this.callbacks.onToast(msg, open ? 'upgrade' : 'warn');
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public toggleShopOpen(): boolean {
    const next = !this.state.shopOpen;
    this.setShopOpen(next);
    return next;
  }

  public triggerUpgradeShopTier(): boolean {
    const t = STRINGS[this.state.language];
    if (!purchaseShopTierUpgrade(this.state)) {
      soundEngine.playUiClick(0.75);
      return false;
    }

    this.cachedWeaponTiers = {};
    this.syncWorldUpgradesAndStaff();
    this.syncRackVisuals();
    this.refreshNearbyZone();

    const newTier = this.state.shopTier;
    if (newTier >= 3) {
      soundEngine.playIronEmpireUpgradeFanfare();
    } else {
      soundEngine.playCrowdCheerApplause();
    }
    this.emitParticles(-1.0, 2.0, 1.5, 22, true);
    this.emitParticles(-6.8, 1.8, -7.2, 20, true);
    if (newTier >= 3) {
      this.emitParticles(-3.95, 1.8, -7.2, 20, true);
    }
    this.emitParticles(4.8, 1.8, 3.8, 20, true);
    this.updateParticles(0.016);
    this.renderer.render(this.scene, this.activeCamera);

    const celebrationMsg = newTier >= 3 ? t.tier3CelebrationTitle : t.tier2CelebrationTitle;
    this.lastEventText = celebrationMsg;
    this.callbacks.onToast(celebrationMsg, 'upgrade');
    this.callbacks.onShopTierUpgraded?.(newTier);
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public triggerPrimaryInteract(): boolean {
    if (this.screenState !== 'playing') return false;
    this.refreshNearbyZone();
    const zone: InteractionZoneId | undefined = this.nearbyZone?.zone;

    if (zone === 'checkout') {
      return this.tryStartManualCheckout();
    }
    if (zone === 'office_door') {
      return this.triggerUnlockOffice();
    }
    if (zone === 'office_desk') {
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOfficeModal?.();
      return true;
    }
    if (zone === 'order_board') {
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOrdersModal?.('board');
      return true;
    }
    if (zone === 'order_collection') {
      if (this.playerCarrying && this.playerCarryingOrderId) {
        return this.tryPlaceOrderCarriedWeapon();
      }
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenOrdersModal?.('active');
      return true;
    }
    if (zone === 'special_customer') {
      if (this.incomingSpecialOffer) {
        soundEngine.playUiClick(1.08);
        this.callbacks.onSpecialCustomerOffer?.({
          ...this.incomingSpecialOffer,
          items: this.incomingSpecialOffer.items.map((it) => ({ ...it })),
        });
        return true;
      }
      return false;
    }
    if (zone === 'forge_pickup') {
      return this.tryPickUpReadyWeapon();
    }
    if (zone === 'rack_swords' || zone === 'rack_daggers' || zone === 'rack_heavy') {
      const wId = this.nearbyZone?.weaponId;
      if (wId && this.playerCarrying === wId && !this.playerCarryingOrderId) {
        return this.tryPlaceCarriedWeapon(wId, getRackTypeForShopTier(this.state.shopTier));
      }
    }
    if (zone === 'rack_wood_clearance') {
      if (
        this.playerCarrying &&
        !this.playerCarryingOrderId &&
        isClearanceWeaponForTier(this.playerCarrying, this.state.shopTier)
      ) {
        return this.tryPlaceCarriedWeapon(this.playerCarrying, WEAPONS[this.playerCarrying].material);
      }
    }
    if (zone === 'smith_0' || zone === 'smith_1' || zone === 'smith_2') {
      const idx = this.nearbyZone?.smithIndex ?? 0;
      if (idx + 1 > getVisibleBlacksmithCount(this.state.shopTier)) {
        return false;
      }
      const smith = this.state.blacksmiths[idx];
      if (!smith.unlocked) {
        return this.triggerUnlockBlacksmith(idx);
      }
      if (smith.activeCraft) {
        return this.hammerSmithCraft(idx, 0.45);
      }
      soundEngine.playUiClick(1.05);
      this.callbacks.onOpenSmithsModal?.(idx);
      return true;
    }
    return false;
  }

  private hammerSmithCraft(smithIndex: 0 | 1 | 2, boostSeconds: number): boolean {
    const smith = this.state.blacksmiths[smithIndex];
    if (!smith.unlocked || !smith.activeCraft) return false;
    const bay = SMITH_BAY_POSITIONS[smithIndex];
    this.playerWorkSwing = 0.25;
    if (this.cameraMode === 'third') {
      this.playerRotY = Math.atan2(bay.anvilX - this.playerX, bay.anvilZ - this.playerZ);
    }
    const completed = advanceBlacksmithCrafting(this.state, smithIndex, boostSeconds);
    this.emitParticles(bay.anvilX, 1.15, bay.anvilZ, 6, false);
    soundEngine.playForgeStrike(this.state.shopTier >= 3);
    if (completed.length > 0) {
      this.handleCraftFinished(completed);
    }
    this.emitHudSnapshot();
    return true;
  }

  private tryPickUpReadyWeapon(): boolean {
    if (this.playerCarrying) return false;
    const t = STRINGS[this.state.language];
    const picked = takeReadyWeapon(this.state);
    if (picked) {
      this.playerCarrying = picked;
      this.playerCarryingOrderId = null;
      this.setCarryMesh(this.world.playerRig, picked);
      const msg = t.pickedUpToast(t.weapons[picked].name);
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'craft');
      soundEngine.playUiClick(1.1);
      this.syncRackVisuals();
      this.refreshNearbyZone();
      saveGameState(this.state);
      this.emitHudSnapshot();
      return true;
    }

    const orderEntry = takeOrderReadyForStocker(this.state);
    if (orderEntry) {
      this.playerCarrying = orderEntry.weaponId;
      this.playerCarryingOrderId = orderEntry.orderId;
      this.setCarryMesh(this.world.playerRig, orderEntry.weaponId);
      const msg = t.specialOrderPickedUpToast(t.weapons[orderEntry.weaponId].name);
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'craft');
      soundEngine.playUiClick(1.1);
      this.syncRackVisuals();
      this.refreshNearbyZone();
      saveGameState(this.state);
      this.emitHudSnapshot();
      return true;
    }

    return false;
  }

  private tryPlaceOrderCarriedWeapon(): boolean {
    if (!this.playerCarrying || !this.playerCarryingOrderId) return false;
    const wId = this.playerCarrying;
    const orderId = this.playerCarryingOrderId;
    const ok = depositWeaponToOrderCollection(this.state, orderId, wId);
    if (!ok) {
      // Order cancelled/expired while carrying — return cleanly to regular stock or buffer
      this.playerCarryingOrderId = null;
      if (!placeWeaponOnRack(this.state, wId, WEAPONS[wId].material)) {
        this.state.readyBuffer[wId] += 1;
      }
    }
    this.playerCarrying = null;
    this.playerCarryingOrderId = null;
    this.clearCarryMesh(this.world.playerRig);
    const t = STRINGS[this.state.language];
    if (ok) {
      const msg = t.specialOrderPlacedZoneToast(t.weapons[wId].name);
      this.lastEventText = msg;
      this.callbacks.onToast(msg, 'craft');
      soundEngine.playCraftComplete();
      this.emitParticles(1.85, 1.25, -8.45, 8, false);
    }
    this.syncRackVisuals();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private tryPlaceCarriedWeapon(targetWeapon: WeaponId, targetRackType?: WeaponMaterial): boolean {
    if (this.playerCarrying !== targetWeapon || this.playerCarryingOrderId) return false;
    if (!placeWeaponOnRack(this.state, targetWeapon, targetRackType)) {
      const t = STRINGS[this.state.language];
      if (targetRackType && !canPlaceWeaponOnRackType(targetWeapon, targetRackType)) {
        this.callbacks.onToast(t.wrongRackMaterialToast, 'warn');
      } else {
        this.callbacks.onToast(t.rackFull, 'warn');
      }
      return false;
    }
    this.playerCarrying = null;
    this.playerCarryingOrderId = null;
    this.clearCarryMesh(this.world.playerRig);
    const t = STRINGS[this.state.language];
    const msg = t.stockedRackToast(t.weapons[targetWeapon].name);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'craft');
    soundEngine.playCraftComplete();
    this.syncRackVisuals();
    this.refreshNearbyZone();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private isPlayerAtCheckout(): boolean {
    return isPointNearCheckoutCounter(this.playerX, this.playerZ);
  }

  private getFrontCheckoutCustomer(): ActiveCustomerEntity | undefined {
    return selectFrontCheckoutCustomer(this.customers);
  }

  private getActiveGoldenOffer(): GoldenCheckoutOffer | null {
    const golden = this.customers.find(
      (c) =>
        c.agent.kind === 'golden' &&
        c.agent.phase === 'waiting_golden_decision' &&
        !c.agent.despawned &&
        Boolean(c.agent.goldenTxId) &&
        Boolean(c.agent.carryingWeapon),
    );
    if (!golden || !golden.agent.goldenTxId || !golden.agent.carryingWeapon) {
      return null;
    }
    return {
      txId: golden.agent.goldenTxId,
      customerId: golden.agent.id,
      weaponId: golden.agent.carryingWeapon,
      originalPrice: getEffectiveSellPrice(golden.agent.carryingWeapon, this.state),
    };
  }

  private tryStartManualCheckout(): boolean {
    const playerNearCheckout = this.isPlayerAtCheckout();
    const front = this.getFrontCheckoutCustomer();
    const { outcome } = beginOrAdvanceManualCheckout({
      state: this.state,
      playerNearCheckout,
      frontAgent: front?.agent,
    });

    if (outcome === 'out_of_range') {
      return false;
    }
    if (outcome === 'no_customer') {
      soundEngine.playUiClick(0.8);
      return false;
    }
    if (!front) return false;

    if (outcome === 'golden_activate') {
      this.activateGoldenOfferForCustomer(front);
      soundEngine.playUiClick(1.15);
      return true;
    }
    if (outcome === 'golden_reopen') {
      const offer = this.getActiveGoldenOffer();
      if (offer) {
        this.callbacks.onGoldenCheckoutReady?.(offer);
      }
      soundEngine.playUiClick(1.15);
      return true;
    }

    if (this.cameraMode === 'third') {
      this.playerRotY = Math.atan2(front.agent.x - this.playerX, front.agent.z - this.playerZ);
    }
    if (outcome === 'started_paying') {
      this.playerWorkSwing = 0.25;
      soundEngine.playUiClick(1.15);
    } else {
      this.playerWorkSwing = 0.16;
      soundEngine.playUiClick(1.22);
    }
    this.emitHudSnapshot();
    return true;
  }

  private activateGoldenOfferForCustomer(entity: ActiveCustomerEntity) {
    const { agent } = entity;
    if (!agent.carryingWeapon) return;
    agent.phase = 'waiting_golden_decision';
    agent.rotY = Math.PI / 2;
    if (!agent.goldenTxId) {
      agent.goldenTxId = `golden_tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }
    const offer: GoldenCheckoutOffer = {
      txId: agent.goldenTxId,
      customerId: agent.id,
      weaponId: agent.carryingWeapon,
      originalPrice: getEffectiveSellPrice(agent.carryingWeapon, this.state),
    };
    if (!this.goldenOfferAutoOpenedTxIds.has(agent.goldenTxId)) {
      this.goldenOfferAutoOpenedTxIds.add(agent.goldenTxId);
      this.callbacks.onGoldenCheckoutReady?.(offer);
    }
    this.emitHudSnapshot();
  }

  public resolveGoldenCheckout(
    txId: string,
    mode: 'normal' | 'ad_reward' | 'golden_10x',
    adRewardAmount?: number,
  ): { ok: boolean; payout: number } {
    const t = STRINGS[this.state.language];
    const entity = this.customers.find(
      (c) =>
        c.agent.kind === 'golden' &&
        c.agent.goldenTxId === txId &&
        c.agent.phase === 'waiting_golden_decision' &&
        !c.agent.despawned,
    );
    if (!entity || !entity.agent.carryingWeapon || entity.agent.paymentCompleted) {
      return { ok: false, payout: 0 };
    }

    const res = completeGoldenCheckout(
      this.state,
      txId,
      entity.agent.carryingWeapon,
      mode,
      adRewardAmount,
    );
    if (!res.ok) {
      this.callbacks.onToast(t.goldenAlreadyClaimedToast, 'warn');
      return { ok: false, payout: 0 };
    }

    entity.agent.paymentCompleted = true;
    entity.agent.carryingWeapon = null;
    entity.agent.carryingWeapons = [];

    const msg =
      mode === 'ad_reward' || mode === 'golden_10x'
        ? t.goldenRewardToast(res.payout)
        : t.goldenNormalToast(res.payout);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'gold');
    if (mode === 'ad_reward' || mode === 'golden_10x') {
      soundEngine.playGoldenRewardChime();
      this.emitParticles(4.85, 1.45, 4.0, 26, true);
    } else {
      soundEngine.playCoinSale();
      this.emitParticles(4.85, 1.35, 4.0, 14, true);
    }

    while (entity.rig.carryMount.children.length > 0) {
      const child = entity.rig.carryMount.children[0];
      entity.rig.carryMount.remove(child);
      this.disposeChildGeometries(child);
    }
    drawCustomerBadge(entity.rig.badgeCanvas, entity.rig.badgeTexture, 'happy', null);
    entity.agent.phase = 'leaving';
    entity.agent.queueSlot = 99;
    entity.agent.waypoints = buildLeaveShopPath('south');
    this.packCustomerQueue();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return { ok: true, payout: res.payout };
  }

  public acceptIncomingSpecialOrder(): boolean {
    const t = STRINGS[this.state.language];
    const offer = this.incomingSpecialOffer;
    if (!offer) return false;
    const res = acceptSpecialOrder(this.state, offer);
    if (!res.ok) {
      this.callbacks.onToast(t.specialMaxActiveWarning, 'warn');
      soundEngine.playUiClick(0.75);
      return false;
    }

    const title = t.specialOrderTitles[offer.titleKey] ?? offer.titleKey;
    this.callbacks.onToast(t.specialOrderAcceptedToast(title), 'upgrade');
    soundEngine.playOrderCompleteChime();
    this.dismissSpecialVisitor('happy');
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public declineIncomingSpecialOrder(): void {
    if (!this.incomingSpecialOffer) return;
    soundEngine.playUiClick(0.85);
    this.dismissSpecialVisitor('none');
    this.emitHudSnapshot();
  }

  private dismissSpecialVisitor(badge: 'happy' | 'none') {
    const visitor = this.customers.find(
      (c) => c.agent.kind === 'special' && !c.agent.despawned && c.agent.phase !== 'leaving',
    );
    this.incomingSpecialOffer = null;
    if (visitor) {
      if (badge === 'happy') {
        drawCustomerBadge(visitor.rig.badgeCanvas, visitor.rig.badgeTexture, 'happy', null);
      } else {
        visitor.rig.badgePlane.visible = false;
      }
      visitor.agent.phase = 'leaving';
      visitor.agent.waypoints = buildSpecialCustomerLeavePath('south');
    }
  }

  public acceptBoardOrder(orderId: string): boolean {
    const t = STRINGS[this.state.language];
    const target = this.state.boardOrders.find((o) => o.id === orderId);
    if (!target) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    const res = acceptSpecialOrder(this.state, target);
    if (!res.ok) {
      if (res.reason === 'max_orders') {
        this.callbacks.onToast(t.specialMaxActiveWarning, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    ensureBoardOrders(this.state);
    const title = target ? t.specialOrderTitles[target.titleKey] ?? target.titleKey : t.ordersLabel;
    this.callbacks.onToast(t.specialOrderAcceptedToast(title), 'upgrade');
    soundEngine.playCraftComplete();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public refreshBoardOffers(): void {
    this.state.boardOrders = [];
    ensureBoardOrders(this.state);
    soundEngine.playUiClick(1.05);
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  public assignStockToSpecialOrder(orderId: string, weaponId: WeaponId): boolean {
    const t = STRINGS[this.state.language];
    const ok = assignStockToOrder(this.state, orderId, weaponId);
    if (!ok) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    this.callbacks.onToast(t.specialStockAssignedToast(t.weapons[weaponId].name), 'craft');
    soundEngine.playCraftComplete();
    this.emitParticles(1.85, 1.2, -8.45, 8, false);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public craftForSpecialOrder(orderId: string, weaponId: WeaponId): boolean {
    const t = STRINGS[this.state.language];
    const check = canCraftForOrder(this.state, orderId, weaponId);
    if (!check.ok) {
      if (check.reason === 'no_gold') {
        this.callbacks.onToast(t.noGold, 'warn');
      }
      soundEngine.playUiClick(0.75);
      return false;
    }
    if (!startCraftForOrder(this.state, orderId, weaponId)) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    const bayPos = SMITH_BAY_POSITIONS[0];
    soundEngine.playForgeStrike(this.state.shopTier >= 3);
    this.emitParticles(bayPos.anvilX, 1.15, bayPos.anvilZ, 6, false);
    this.callbacks.onToast(t.specialOrderCraftStartedToast(t.weapons[weaponId].name), 'craft');
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public deliverActiveSpecialOrder(orderId: string): boolean {
    const t = STRINGS[this.state.language];
    const order = this.state.activeOrders.find((o) => o.id === orderId);
    const res = deliverSpecialOrder(this.state, orderId);
    if (!res.ok) {
      soundEngine.playUiClick(0.75);
      return false;
    }
    const title = order ? t.specialOrderTitles[order.titleKey] ?? order.titleKey : t.ordersLabel;
    const msg = t.specialOrderDeliveredToast(title, res.rewardGold);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'gold');
    soundEngine.playOrderCompleteChime();
    this.emitParticles(1.85, 1.35, -8.45, 22, true);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  public cancelActiveSpecialOrder(orderId: string): boolean {
    const t = STRINGS[this.state.language];
    const order = this.state.activeOrders.find((o) => o.id === orderId);
    const ok = cancelSpecialOrder(this.state, orderId);
    if (!ok) return false;
    const title = order ? t.specialOrderTitles[order.titleKey] ?? order.titleKey : t.ordersLabel;
    this.callbacks.onToast(t.specialOrderCancelledToast(title), 'warn');
    soundEngine.playUiClick(0.85);
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
    return true;
  }

  private hasClearanceStock(
    shopTier = this.state.shopTier,
    inventory = this.state.inventory,
    carrying: WeaponId | null = this.playerCarrying,
  ): boolean {
    if (shopTier === 1) return false;
    if (shopTier === 2) {
      return (
        (inventory.woodenSword ?? 0) > 0 ||
        (inventory.woodenDagger ?? 0) > 0 ||
        (carrying !== null && WEAPONS[carrying].material === 'wood')
      );
    }
    return (
      WEAPON_ORDER.some((w) => WEAPONS[w].material !== 'iron' && (inventory[w] ?? 0) > 0) ||
      (carrying !== null && WEAPONS[carrying].material !== 'iron')
    );
  }

  private syncRackVisuals() {
    const maxSlots = getDisplaySlotsPerWeapon(this.state);
    for (const wId of WEAPON_ORDER) {
      const tier = getWeaponVisualTier(this.state.productLevels[wId] ?? 1);
      const tierChanged = this.cachedWeaponTiers[wId] !== tier;
      const unlocked = isWeaponUnlockedForTier(wId, this.state.shopTier);
      const count = unlocked ? this.state.inventory[wId] ?? 0 : 0;

      for (const tierKey of [1, 2, 3] as const) {
        const slots = this.world.rackSlotsByTier[tierKey][wId];
        const pedestals = this.world.rackPedestalsByTier[tierKey][wId];
        for (let i = 0; i < slots.length; i++) {
          if (tierChanged) {
            this.replaceAnchorWeaponMesh(slots[i], wId, tier);
          }
          slots[i].visible = i < count;
          pedestals[i].visible = i < maxSlots;
        }
      }

      const readyCount = unlocked ? this.state.readyBuffer[wId] ?? 0 : 0;
      const orderReadyCount = this.state.orderReadyBuffer.filter((e) => e.weaponId === wId).length;
      const outSlots = this.world.forgeOutputSlots[wId];
      for (let i = 0; i < outSlots.length; i++) {
        if (tierChanged) {
          this.replaceAnchorWeaponMesh(outSlots[i], wId, tier);
        }
        outSlots[i].visible = (unlocked && i < readyCount) || i < readyCount + orderReadyCount;
      }
      this.cachedWeaponTiers[wId] = tier;
    }

    // Sync Order Collection Zone 3D weapon slots
    const collectedWeapons = getTotalOrderCollectedItems(this.state);
    const sig = collectedWeapons
      .map((wId) => `${wId}:${getWeaponVisualTier(this.state.productLevels[wId] ?? 1)}`)
      .join('|');
    if (sig !== this.cachedOrderCollectionSig) {
      this.cachedOrderCollectionSig = sig;
      const slots = this.world.orderCollectionSlots;
      for (let i = 0; i < slots.length; i++) {
        const anchor = slots[i];
        while (anchor.children.length > 0) {
          const child = anchor.children[0];
          anchor.remove(child);
          this.disposeChildGeometries(child);
        }
        if (i < collectedWeapons.length) {
          const wId = collectedWeapons[i];
          const wTier = getWeaponVisualTier(this.state.productLevels[wId] ?? 1);
          anchor.add(createWeaponMeshById(wId, this.materials, wTier));
          anchor.visible = true;
        } else {
          anchor.visible = false;
        }
      }
    }

    const clearanceVisible = this.hasClearanceStock();
    this.world.tier2WoodClearanceRack.visible = this.state.shopTier === 2 && clearanceVisible;
    this.world.tier3ClearanceRack.visible = this.state.shopTier >= 3 && clearanceVisible;
  }

  private syncWorldUpgradesAndStaff() {
    const tier = this.state.shopTier;
    const isWoodShop = tier === 1;
    const isStoneShop = tier === 2;
    const isIronShop = tier >= 3;

    this.world.tier1Group.visible = isWoodShop;
    this.world.tier2Group.visible = isStoneShop;
    this.world.tier3Group.visible = isIronShop;
    this.world.doorLeftWood.visible = isWoodShop;
    this.world.doorRightWood.visible = isWoodShop;
    this.world.doorLeftStone.visible = isStoneShop;
    this.world.doorRightStone.visible = isStoneShop;
    this.world.doorLeftIron.visible = isIronShop;
    this.world.doorRightIron.visible = isIronShop;
    this.world.doorLeftPivot.rotation.y = this.doorOpenAmount * 1.42;
    this.world.doorRightPivot.rotation.y = -this.doorOpenAmount * 1.42;
    this.world.registerGroup.position.y = tier >= 2 ? 1.17 : 1.04;

    const lightCfg = getTierLightingConfig(tier);
    this.currentLightCfg = lightCfg;
    this.renderer.toneMappingExposure = lightCfg.exposure;
    this.scene.environmentIntensity = lightCfg.environmentIntensity;
    this.hemiLight.color.setHex(lightCfg.hemi.skyColor);
    this.hemiLight.groundColor.setHex(lightCfg.hemi.groundColor);
    this.hemiLight.intensity = lightCfg.hemi.intensity;
    this.keyLight.color.setHex(lightCfg.key.color);
    this.keyLight.intensity = lightCfg.key.intensity;
    this.keyLight.position.set(...lightCfg.key.position);
    this.fillLight.color.setHex(lightCfg.fill.color);
    this.fillLight.intensity = lightCfg.fill.intensity;
    this.fillLight.position.set(...lightCfg.fill.position);
    this.rimLight.color.setHex(lightCfg.rim.color);
    this.rimLight.intensity = lightCfg.rim.intensity;
    this.rimLight.position.set(...lightCfg.rim.position);

    this.world.forgeLight.color.setHex(lightCfg.forgeBay0.color);
    this.world.forgeLight.distance = lightCfg.forgeBay0.distance;
    this.world.forgeLight.decay = lightCfg.forgeBay0.decay;
    this.world.forgeLight.intensity = this.state.blacksmiths[0]?.unlocked
      ? lightCfg.forgeBay0.baseIntensity
      : 0;

    this.world.forgeLightBay1.color.setHex(lightCfg.forgeBay1.color);
    this.world.forgeLightBay1.distance = lightCfg.forgeBay1.distance;
    this.world.forgeLightBay1.decay = lightCfg.forgeBay1.decay;
    this.world.forgeLightBay1.intensity =
      isIronShop && this.state.blacksmiths[1]?.unlocked
        ? lightCfg.forgeBay1.baseIntensity
        : 0;

    soundEngine.setForgeAmbient(
      this.screenState === 'playing' && isIronShop && !this.state.muted,
    );

    for (let i = 0; i < this.world.registerTiers.length; i++) {
      this.world.registerTiers[i].visible = i < this.state.registerLevel;
    }

    this.world.officeDoorBarrier.visible = !this.state.officeUnlocked;

    this.world.staffRigs.cashier.group.visible = this.state.staff.cashier.hired;
    this.world.staffRigs.producer.group.visible = this.state.staff.producer.hired;
    this.world.staffRigs.stocker.group.visible = this.state.staff.stocker.hired;

    const visibleSmiths = getVisibleBlacksmithCount(this.state.shopTier);
    for (let idx = 0; idx < 3; idx++) {
      const smith = this.state.blacksmiths[idx];
      const bay = this.world.blacksmithBays[idx];
      bay.root.visible = idx < visibleSmiths;
      bay.lockedCover.visible = !smith.unlocked;
      bay.activeBay.visible = smith.unlocked;
      bay.woodWorkshopGroup.visible = isWoodShop;
      bay.stoneForgeGroup.visible = isStoneShop;
      bay.ironForgeGroup.visible = isIronShop;
      bay.smithRig.woodMalletGroup.visible = isWoodShop;
      bay.smithRig.steelHammerGroup.visible = !isWoodShop;
      bay.smithRig.ironForgeOutfit.visible = isIronShop;

      const visualTierIdx = getBlacksmithVisualTier(smith.level, this.state.shopTier) - 1;
      for (let t = 0; t < 4; t++) {
        bay.stationTiers[t].visible = t === visualTierIdx;
        bay.smithRig.characterTiers[t].visible = t === visualTierIdx;
      }
    }
  }

  private emitParticles(x: number, y: number, z: number, count: number, isCoin: boolean) {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;

      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.35;
      slot.y = y + Math.random() * 0.2;
      slot.z = z + (Math.random() - 0.5) * 0.35;
      slot.vx = (Math.random() - 0.5) * (isCoin ? 1.4 : 2.2);
      slot.vy = isCoin ? 2.4 + Math.random() * 1.4 : 1.6 + Math.random() * 2.0;
      slot.vz = (Math.random() - 0.5) * (isCoin ? 1.4 : 2.2);
      slot.life = 0;
      slot.maxLife = isCoin ? 0.85 : 0.55;
      slot.size = isCoin ? 0.78 : 0.62;
      slot.isCoin = isCoin;

      _color.setHex(isCoin ? 0xffd54f : 0xff7b24);
      this.particleMesh.setColorAt(
        (this.particleCursor - 1 + MAX_PARTICLES) % MAX_PARTICLES,
        _color,
      );
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateParticles(dt: number) {
    let anyActive = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }

      p.vy -= (p.isCoin ? 3.8 : 6.2) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = 1 - p.life / p.maxLife;
      const s = p.size * t;
      _vec3.set(p.x, p.y, p.z);
      _euler.set(p.life * 6, p.life * 8, 0);
      _quat.setFromEuler(_euler);
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updatePlayer(dt: number) {
    let inX = this.joystickVec.x;
    let inY = this.joystickVec.y;

    if (this.cameraMode === 'first') {
      // In First Person: ArrowLeft/Right smoothly rotate view yaw; WASD + ArrowUp/Down + Joystick move relative to view
      const turnDir =
        (this.keysDown.has('arrowleft') ? 1 : 0) - (this.keysDown.has('arrowright') ? 1 : 0);
      if (turnDir !== 0) {
        this.fpYaw += turnDir * 2.2 * dt;
      }
      if (this.keysDown.has('a')) inX -= 1;
      if (this.keysDown.has('d')) inX += 1;
      if (this.keysDown.has('w') || this.keysDown.has('arrowup')) inY += 1;
      if (this.keysDown.has('s') || this.keysDown.has('arrowdown')) inY -= 1;
    } else {
      if (this.keysDown.has('a') || this.keysDown.has('arrowleft')) inX -= 1;
      if (this.keysDown.has('d') || this.keysDown.has('arrowright')) inX += 1;
      if (this.keysDown.has('w') || this.keysDown.has('arrowup')) inY += 1;
      if (this.keysDown.has('s') || this.keysDown.has('arrowdown')) inY -= 1;
    }

    const mag = Math.hypot(inX, inY);
    let movedDist = 0;
    if (mag > 0.05) {
      const clampedMag = Math.min(1, mag);
      const nx = inX / mag;
      const ny = inY / mag;

      if (this.cameraMode === 'first') {
        _camFwd.set(-Math.sin(this.fpYaw), 0, -Math.cos(this.fpYaw));
        _camRight.set(Math.cos(this.fpYaw), 0, -Math.sin(this.fpYaw));
      } else {
        this.camera.getWorldDirection(_camFwd);
        _camFwd.y = 0;
        if (_camFwd.lengthSq() < 1e-6) _camFwd.set(-1, 0, -1);
        _camFwd.normalize();
        _camRight.crossVectors(_camFwd, _up).normalize();
      }

      const worldDx = _camRight.x * nx + _camFwd.x * ny;
      const worldDz = _camRight.z * nx + _camFwd.z * ny;

      const speed = PLAYER_SPEED * this.moveSensitivity;
      const targetX = this.playerX + worldDx * speed * clampedMag * dt;
      const targetZ = this.playerZ + worldDz * speed * clampedMag * dt;
      const resolved = resolveCircleObstacles(
        targetX,
        targetZ,
        PLAYER_RADIUS,
        this.state.officeUnlocked,
        this.state.shopTier,
        this.hasClearanceStock(),
      );

      movedDist = Math.hypot(resolved.x - this.playerX, resolved.z - this.playerZ);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;
      this.state.playerPos.x = Number(this.playerX.toFixed(3));
      this.state.playerPos.z = Number(this.playerZ.toFixed(3));

      if (this.cameraMode === 'third' && Math.hypot(worldDx, worldDz) > 0.001) {
        const targetRot = Math.atan2(worldDx, worldDz);
        let diff = targetRot - this.playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerRotY += diff * expSmoothingFactor(14, dt);
      }
      this.playerWalkCycle += movedDist * 3.6;
    }

    if (this.cameraMode === 'first') {
      this.playerRotY = this.fpYaw + Math.PI;
      const targetBob = movedDist > 0.002 ? Math.sin(this.playerWalkCycle * 1.4) * 0.032 : 0;
      this.fpHeadBob = THREE.MathUtils.lerp(this.fpHeadBob, targetBob, expSmoothingFactor(14, dt));
    } else {
      this.fpHeadBob = 0;
    }

    // Auto-pickup from forge output bench when walking near with empty hands
    if (!this.playerCarrying && getTotalReadyCount(this.state) > 0) {
      const dOut = Math.hypot(
        this.playerX - WAYPOINTS.forgeOutputPickupSpot.x,
        this.playerZ - WAYPOINTS.forgeOutputPickupSpot.z,
      );
      if (dOut <= 1.2) {
        this.tryPickUpReadyWeapon();
      }
    }

    // Auto-place weapon onto matching zone when walking up to it
    if (this.playerCarrying) {
      if (this.playerCarryingOrderId) {
        if (
          Math.hypot(
            this.playerX - WAYPOINTS.orderCollectionSpot.x,
            this.playerZ - WAYPOINTS.orderCollectionSpot.z,
          ) <= 1.35
        ) {
          this.tryPlaceOrderCarriedWeapon();
        }
      } else {
        const rackPt = getRackStandWaypoint(this.playerCarrying, this.state.shopTier);
        if (Math.hypot(this.playerX - rackPt.x, this.playerZ - rackPt.z) <= 1.35) {
          this.tryPlaceCarriedWeapon(this.playerCarrying, WEAPONS[this.playerCarrying].material);
        }
      }
    }

    const rig = this.world.playerRig;
    rig.group.position.set(this.playerX, 0, this.playerZ);
    rig.group.rotation.y = this.playerRotY;

    if (this.playerWorkSwing > 0) {
      this.playerWorkSwing = Math.max(0, this.playerWorkSwing - dt);
    }

    if (movedDist > 0.002) {
      const swing = Math.sin(this.playerWalkCycle) * 0.48;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.leftArm.rotation.x = this.playerCarrying ? -0.6 : -swing * 0.55;
      rig.rightArm.rotation.x = this.playerCarrying ? -0.6 : swing * 0.55;
      rig.body.position.y = 0.36 + Math.abs(Math.cos(this.playerWalkCycle)) * 0.05;
    } else {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = this.playerCarrying ? -0.6 : 0;
      rig.rightArm.rotation.x =
        this.playerWorkSwing > 0
          ? -0.9 * Math.sin((this.playerWorkSwing / 0.25) * Math.PI)
          : this.playerCarrying
            ? -0.6
            : 0;
      rig.body.position.y = 0.36;
    }

    this.refreshNearbyZone();
  }

  private refreshNearbyZone() {
    const front = this.getFrontCheckoutCustomer();
    const next = detectNearbyZone({
      playerX: this.playerX,
      playerZ: this.playerZ,
      shopTier: this.state.shopTier,
      officeUnlocked: this.state.officeUnlocked,
      officeUnlockCost: OFFICE_UNLOCK_COST,
      playerCarrying: this.playerCarrying,
      playerCarryingOrderId: this.playerCarryingOrderId,
      hasWaitingCustomer: Boolean(front),
      totalReadyCount: getTotalReadyCount(this.state),
      canAffordOffice: this.state.gold >= OFFICE_UNLOCK_COST,
      blacksmithsUnlocked: [
        this.state.blacksmiths[0].unlocked,
        this.state.blacksmiths[1].unlocked,
        this.state.blacksmiths[2].unlocked,
      ],
      blacksmithUnlockCosts: BLACKSMITH_UNLOCK_COSTS,
      gold: this.state.gold,
      specialCustomerWaiting: this.incomingSpecialOffer
        ? {
            x: WAYPOINTS.specialCustomerWaitSpot.x,
            z: WAYPOINTS.specialCustomerWaitSpot.z,
            orderId: this.incomingSpecialOffer.id,
          }
        : null,
    });
    this.nearbyZone = next;

    const ring = this.world.interactionRing;
    if (!next) {
      ring.visible = false;
      return;
    }
    ring.visible = true;
    const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.08;
    ring.scale.set(pulse, pulse, 1);
    switch (next.zone) {
      case 'checkout':
        ring.position.set(this.playerX < 4.85 ? 3.45 : 6.15, 0.044, 4.0);
        break;
      case 'smith_0':
        ring.position.set(SMITH_BAY_POSITIONS[0].standSpot.x, 0.044, SMITH_BAY_POSITIONS[0].standSpot.z);
        break;
      case 'smith_1':
        ring.position.set(SMITH_BAY_POSITIONS[1].standSpot.x, 0.044, SMITH_BAY_POSITIONS[1].standSpot.z);
        break;
      case 'smith_2':
        ring.position.set(SMITH_BAY_POSITIONS[2].standSpot.x, 0.044, SMITH_BAY_POSITIONS[2].standSpot.z);
        break;
      case 'forge_pickup':
        ring.position.set(WAYPOINTS.forgeOutputPickupSpot.x, 0.044, WAYPOINTS.forgeOutputPickupSpot.z);
        break;
      case 'rack_swords':
        ring.position.set(WAYPOINTS.rackSwordsSpot.x, 0.044, WAYPOINTS.rackSwordsSpot.z);
        break;
      case 'rack_daggers':
        ring.position.set(WAYPOINTS.rackDaggersSpot.x, 0.044, WAYPOINTS.rackDaggersSpot.z);
        break;
      case 'rack_heavy':
        ring.position.set(WAYPOINTS.rackHeavySpot.x, 0.044, WAYPOINTS.rackHeavySpot.z);
        break;
      case 'rack_wood_clearance':
        ring.position.set(WAYPOINTS.rackWoodClearanceSpot.x, 0.044, WAYPOINTS.rackWoodClearanceSpot.z);
        break;
      case 'office_door':
        ring.position.set(WAYPOINTS.officeDoorSpot.x, 0.044, WAYPOINTS.officeDoorSpot.z);
        break;
      case 'office_desk':
        ring.position.set(WAYPOINTS.officeDeskSpot.x, 0.044, WAYPOINTS.officeDeskSpot.z);
        break;
      case 'order_board':
        ring.position.set(WAYPOINTS.orderBoardSpot.x, 0.044, WAYPOINTS.orderBoardSpot.z);
        break;
      case 'order_collection':
        ring.position.set(WAYPOINTS.orderCollectionSpot.x, 0.044, WAYPOINTS.orderCollectionSpot.z);
        break;
      case 'special_customer':
        ring.position.set(WAYPOINTS.specialCustomerWaitSpot.x, 0.044, WAYPOINTS.specialCustomerWaitSpot.z);
        break;
    }
  }

  private getFreeQueueSlot(): number {
    return selectFreeQueueSlot(this.customers.map((c) => c.agent));
  }

  private packCustomerQueue() {
    repackCheckoutQueue(this.customers.map((c) => c.agent));
  }

  private spawnCustomer(forceGolden = false): boolean {
    const totalStock = getTotalDisplayedStock(this.state);
    if (totalStock <= 0) return false;

    const hasActiveGolden = this.customers.some(
      (c) => c.agent.kind === 'golden' && !c.agent.despawned && c.agent.phase !== 'leaving',
    );
    const isGolden =
      forceGolden ? !hasActiveGolden : shouldSpawnGoldenCustomer(this.state, hasActiveGolden);
    const kind: CustomerKind = isGolden ? 'golden' : 'regular';

    const profileRoll = rollCustomerBuyerProfile(kind, totalStock);
    const targetWeapon =
      pickWeaponForCustomerProfile(this.state, profileRoll.buyerProfile) ??
      pickAvailableWeaponForCustomer(this.state);
    if (!targetWeapon) return false;

    recordCustomerKindSpawned(this.state, kind);

    const r = Math.random();
    const side: 'left' | 'right' | 'south' = isGolden
      ? 'south'
      : r < 0.36
        ? 'left'
        : r < 0.72
          ? 'right'
          : 'south';
    const rackSlotIndex = selectFreeRackBrowseSlot(
      targetWeapon,
      this.state.shopTier,
      this.customers.map((c) => c.agent),
    );
    const path = buildEnterAndBrowsePath(side, targetWeapon, this.state.shopTier, rackSlotIndex);
    const variant = Math.floor(Math.random() * 12);
    const rig = isGolden
      ? createGoldenCustomerCharacter(this.materials)
      : createCustomerCharacter(variant, this.materials);

    const start = path[0];
    rig.group.position.set(start.x, 0, start.z);
    drawCustomerBadge(
      rig.badgeCanvas,
      rig.badgeTexture,
      isGolden ? 'golden' : 'want',
      targetWeapon,
      profileRoll.desiredQuantity,
    );
    rig.badgePlane.visible = true;
    this.scene.add(rig.group);

    const agent: CustomerAgent = {
      id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      variant,
      phase: 'entering',
      targetWeapon,
      carryingWeapon: null,
      carryingWeapons: [],
      buyerProfile: profileRoll.buyerProfile,
      walkSpeedMultiplier: profileRoll.walkSpeedMultiplier,
      desiredQuantity: profileRoll.desiredQuantity,
      browsedRacksCount: 0,
      maxBrowseRacks: profileRoll.maxBrowseRacks,
      rackSlotIndex,
      paymentCompleted: false,
      leftEmptyHanded: false,
      queueWaitTimer: 0,
      x: start.x,
      z: start.z,
      rotY: 0,
      walkCycle: 0,
      waypoints: path.slice(1),
      queueSlot: 0,
      phaseTimer: 0,
      phaseDuration: profileRoll.browseDurationSeconds,
      hasReservedCheckout: false,
      despawned: false,
    };

    this.customers.push({ agent, rig });
    soundEngine.playDoorBell();
    return true;
  }

  private spawnSpecialCustomer(forcedArchetype?: SpecialCustomerArchetype): boolean {
    const alreadyPresent = this.customers.some(
      (c) => c.agent.kind === 'special' && !c.agent.despawned,
    );
    if (alreadyPresent) return false;

    const order = generateRandomSpecialOrder(this.state.shopTier, {
      archetype: forcedArchetype,
    });
    const path = buildSpecialCustomerEnterPath('south');
    const rig = createSpecialCustomerCharacter(order.archetype, this.materials);

    const start = path[0];
    rig.group.position.set(start.x, 0, start.z);
    drawCustomerBadge(rig.badgeCanvas, rig.badgeTexture, 'order_offer', null);
    rig.badgePlane.visible = true;

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.8, 0.95),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.position.set(0, 0.9, 0);
    hitbox.userData = { interactType: 'special_customer', orderId: order.id };
    rig.group.add(hitbox);
    this.world.interactables.push(hitbox);

    this.scene.add(rig.group);

    const agent: CustomerAgent = {
      id: `spec_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'special',
      specialArchetype: order.archetype,
      specialOrderId: order.id,
      variant: 0,
      phase: 'walking_to_order_spot',
      targetWeapon: null,
      carryingWeapon: null,
      carryingWeapons: [],
      x: start.x,
      z: start.z,
      rotY: 0,
      walkCycle: 0,
      waypoints: path.slice(1),
      queueSlot: 99,
      phaseTimer: 0,
      phaseDuration: 38,
      hasReservedCheckout: false,
      despawned: false,
    };

    this.customers.push({ agent, rig, hitbox });
    this.incomingSpecialOffer = order;
    soundEngine.playDoorBell();
    return true;
  }

  private attachCustomerCarriedWeapons(rig: CharacterRig, weapons: WeaponId[]) {
    while (rig.carryMount.children.length > 0) {
      const child = rig.carryMount.children[0];
      rig.carryMount.remove(child);
      this.disposeChildGeometries(child);
    }
    for (let idx = 0; idx < weapons.length; idx++) {
      const wId = weapons[idx];
      const tier = getWeaponVisualTier(this.state.productLevels[wId] ?? 1);
      const mesh = createWeaponMeshById(wId, this.materials, tier);
      if (idx > 0) {
        mesh.position.set(-0.18 * idx, 0.04 * idx, -0.08 * idx);
        mesh.rotation.z += 0.22 * idx;
      }
      rig.carryMount.add(mesh);
    }
  }

  private transitionCustomerToCheckoutOrWait(agent: CustomerAgent, rig: CharacterRig) {
    const pickedList =
      agent.carryingWeapons && agent.carryingWeapons.length > 0
        ? agent.carryingWeapons
        : agent.carryingWeapon
          ? [agent.carryingWeapon]
          : [];
    const primaryWeapon = pickedList[0] ?? agent.targetWeapon;
    if (!primaryWeapon) return;

    drawCustomerBadge(
      rig.badgeCanvas,
      rig.badgeTexture,
      agent.kind === 'golden' ? 'golden' : 'pay',
      primaryWeapon,
      pickedList.length,
    );

    const allAgents = this.customers.map((c) => c.agent);
    if (isCheckoutQueueFull(allAgents) && (agent.queueWaitTimer ?? 0) < 2.2) {
      // Wait briefly near rack browsing spot while checkout queue clears a slot
      agent.queueWaitTimer = (agent.queueWaitTimer ?? 0) + 0.45;
      agent.phaseTimer = Math.max(0, agent.phaseDuration - 0.35);
      return;
    }

    const slotIdx = this.getFreeQueueSlot();
    agent.queueSlot = slotIdx;
    agent.phase = 'walking_to_checkout';
    agent.waypoints = buildBrowseToCheckoutPath(
      agent.targetWeapon ?? primaryWeapon,
      slotIdx,
      this.state.shopTier,
    );
  }

  private updateCustomers(dt: number) {
    const t = STRINGS[this.state.language];
    const maxCust = getMaxConcurrentCustomers(this.state);
    const spawnInterval = getCustomerSpawnInterval(this.state);

    if (this.state.shopOpen && this.doorOpenAmount >= 0.99) {
      this.spawnTimer += dt;
      const regularCount = this.customers.filter((c) => c.agent.kind !== 'special').length;
      if (this.spawnTimer >= spawnInterval && regularCount < maxCust) {
        const hasStock = getTotalDisplayedStock(this.state) > 0;
        if (hasStock) {
          this.spawnTimer = 0;
          this.spawnCustomer();
        } else {
          this.spawnTimer = spawnInterval * 0.7;
        }
      }

      // Periodically invite a walk-in Special Customer if none is currently visiting
      const hasVisitor = this.customers.some((c) => c.agent.kind === 'special' && !c.agent.despawned);
      if (!hasVisitor) {
        this.specialSpawnTimer -= dt;
        if (this.specialSpawnTimer <= 0) {
          this.specialSpawnTimer = 26 + Math.random() * 14;
          this.spawnSpecialCustomer();
        }
      }
    } else {
      this.spawnTimer = 0;
    }

    const baseWalkSpeed = 3.25;
    const cashierHired = this.state.staff.cashier.hired;
    const playerNearCheckout = this.isPlayerAtCheckout();
    const playerNearCheckoutHysteresis = isPointNearCheckoutCounter(
      this.playerX,
      this.playerZ,
      CHECKOUT_PAYING_HYSTERESIS_RADIUS,
    );

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const entity = this.customers[i];
      const { agent, rig } = entity;
      const agentWalkSpeed = baseWalkSpeed * (agent.walkSpeedMultiplier ?? 1);
      let isMoving = false;

      if (agent.phase === 'walking_to_order_spot') {
        if ((!this.state.shopOpen || this.doorOpenAmount < 0.95) && agent.z > 7.1) {
          if (this.incomingSpecialOffer?.id === agent.specialOrderId) {
            this.incomingSpecialOffer = null;
          }
          rig.badgePlane.visible = false;
          agent.phase = 'leaving';
          agent.waypoints = buildSpecialCustomerLeavePath('south');
        } else {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, baseWalkSpeed * 0.95, dt);
          if (arrived) {
            agent.phase = 'waiting_order_decision';
            agent.phaseTimer = 0;
            agent.rotY = Math.PI;
            if (
              this.incomingSpecialOffer &&
              this.incomingSpecialOffer.id === agent.specialOrderId &&
              !this.specialVisitorAutoOpenedIds.has(agent.specialOrderId)
            ) {
              this.specialVisitorAutoOpenedIds.add(agent.specialOrderId);
              this.callbacks.onSpecialCustomerOffer?.({
                ...this.incomingSpecialOffer,
                items: this.incomingSpecialOffer.items.map((it) => ({ ...it })),
              });
              this.emitHudSnapshot();
            }
          }
        }
      } else if (agent.phase === 'waiting_order_decision') {
        agent.phaseTimer += dt;
        agent.rotY = Math.atan2(this.playerX - agent.x, this.playerZ - agent.z);
        if (agent.phaseTimer >= agent.phaseDuration) {
          if (this.incomingSpecialOffer?.id === agent.specialOrderId) {
            this.incomingSpecialOffer = null;
          }
          rig.badgePlane.visible = false;
          agent.phase = 'leaving';
          agent.waypoints = buildSpecialCustomerLeavePath('south');
          this.emitHudSnapshot();
        }
      } else if (agent.phase === 'entering' || agent.phase === 'walking_to_rack') {
        if ((!this.state.shopOpen || this.doorOpenAmount < 0.95) && agent.z > 7.1) {
          rig.badgePlane.visible = false;
          agent.phase = 'leaving';
          agent.waypoints = buildLeaveShopPath('south');
        } else {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.phase = 'browsing';
            agent.phaseTimer = 0;
            agent.browsedRacksCount = (agent.browsedRacksCount ?? 0) + 1;
            const desired = agent.targetWeapon;
            if (desired) {
              const look = getRackLookTarget(desired, this.state.shopTier);
              agent.rotY = Math.atan2(look.x - agent.x, look.z - agent.z);
            }
          }
        }
      } else if (agent.phase === 'browsing') {
        agent.phaseTimer += dt;

        // If already holding items and waiting briefly for a checkout queue slot
        if (agent.carryingWeapon) {
          if (agent.phaseTimer >= agent.phaseDuration) {
            this.transitionCustomerToCheckoutOrWait(agent, rig);
          }
        } else {
          // Subtle rack inspection scan angle while browsing
          const desired = agent.targetWeapon;
          if (desired) {
            const look = getRackLookTarget(desired, this.state.shopTier);
            const baseYaw = Math.atan2(look.x - agent.x, look.z - agent.z);
            agent.rotY = baseYaw + Math.sin(agent.phaseTimer * 3.6) * 0.16;
          }

          if (agent.phaseTimer >= agent.phaseDuration) {
            const browsedSoFar = agent.browsedRacksCount ?? 1;
            const maxRacks = agent.maxBrowseRacks ?? 1;

            // Browser archetype compares a second rack if another category has stock
            if (
              agent.buyerProfile === 'browser' &&
              browsedSoFar < maxRacks &&
              desired &&
              getTotalDisplayedStock(this.state) > 1
            ) {
              const currentCat = getRackCategoryForWeapon(desired);
              const secondChoice = pickWeaponForCustomerProfile(this.state, 'browser', {
                excludeCategories: [currentCat],
              });
              if (secondChoice) {
                const nextSlot = selectFreeRackBrowseSlot(
                  secondChoice,
                  this.state.shopTier,
                  this.customers.map((c) => c.agent),
                  agent.id,
                );
                agent.rackSlotIndex = nextSlot;
                agent.waypoints = buildRackToRackPath(
                  desired,
                  secondChoice,
                  this.state.shopTier,
                  nextSlot,
                );
                agent.targetWeapon = secondChoice;
                agent.phase = 'walking_to_rack';
                agent.phaseTimer = 0;
                drawCustomerBadge(
                  rig.badgeCanvas,
                  rig.badgeTexture,
                  agent.kind === 'golden' ? 'golden' : 'want',
                  secondChoice,
                  agent.desiredQuantity ?? 1,
                );
                continue;
              }
            }

            // Attempt to reserve 1 or 2 weapons from rack stock according to customer profile
            const pickedWeapons: WeaponId[] = [];
            let firstPick = agent.targetWeapon;
            if (!firstPick || !reserveWeaponFromRack(this.state, firstPick)) {
              firstPick = pickWeaponForCustomerProfile(
                this.state,
                agent.buyerProfile ?? 'direct',
              );
              if (firstPick && !reserveWeaponFromRack(this.state, firstPick)) {
                firstPick = null;
              }
            }
            if (firstPick) {
              pickedWeapons.push(firstPick);
              const wantQty = agent.kind === 'golden' ? 1 : (agent.desiredQuantity ?? 1);
              if (wantQty > 1) {
                let secondPick: WeaponId | null = firstPick;
                if (!secondPick || !reserveWeaponFromRack(this.state, secondPick)) {
                  secondPick = pickWeaponForCustomerProfile(
                    this.state,
                    agent.buyerProfile ?? 'bulk',
                  );
                  if (secondPick && !reserveWeaponFromRack(this.state, secondPick)) {
                    secondPick = null;
                  }
                }
                if (secondPick) {
                  pickedWeapons.push(secondPick);
                }
              }
            }

            if (pickedWeapons.length > 0) {
              agent.carryingWeapon = pickedWeapons[0];
              agent.carryingWeapons = pickedWeapons;
              this.attachCustomerCarriedWeapons(rig, pickedWeapons);
              soundEngine.playItemPickup();
              this.syncRackVisuals();
              this.transitionCustomerToCheckoutOrWait(agent, rig);
              saveGameState(this.state);
              this.emitHudSnapshot();
            } else {
              // No stock available on racks: customer leaves empty-handed
              agent.leftEmptyHanded = true;
              recordCustomerLeftWithoutBuying(this.state);
              drawCustomerBadge(rig.badgeCanvas, rig.badgeTexture, 'empty_handed', null);
              soundEngine.playCustomerLeaveEmpty();
              agent.phase = 'leaving';
              agent.waypoints = buildLeaveShopPath(Math.random() > 0.5 ? 'left' : 'right');
              saveGameState(this.state);
              this.emitHudSnapshot();
            }
          }
        }
      } else if (agent.phase === 'walking_to_checkout') {
        isMoving = true;
        const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
        if (arrived) {
          agent.phase = 'waiting_checkout';
          agent.rotY = Math.PI / 2;
          this.packCustomerQueue();
          this.emitHudSnapshot();
        }
      } else if (agent.phase === 'waiting_checkout') {
        if (agent.waypoints.length > 0) {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.rotY = Math.PI / 2;
          }
        }
        const frontEntity = this.getFrontCheckoutCustomer();
        const isFrontWaiting = frontEntity?.agent.id === agent.id && isAgentReadyAtFrontCheckout(agent);
        if (isFrontWaiting) {
          if (agent.kind === 'golden' && (cashierHired || playerNearCheckout)) {
            this.activateGoldenOfferForCustomer(entity);
          } else if (agent.kind !== 'golden' && cashierHired) {
            agent.phase = 'paying';
            agent.phaseTimer = 0;
            agent.phaseDuration = getEffectiveCheckoutDuration(this.state, true);
            agent.rotY = Math.PI / 2;
          }
        }
      } else if (agent.phase === 'waiting_golden_decision') {
        agent.rotY = Math.PI / 2;
      } else if (agent.phase === 'paying') {
        if (agent.waypoints.length > 0) {
          isMoving = true;
          const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
          if (arrived) {
            agent.rotY = Math.PI / 2;
          }
        }
        if (!cashierHired && !playerNearCheckoutHysteresis) {
          agent.phase = 'waiting_checkout';
          agent.phaseTimer = 0;
        } else {
          agent.phaseTimer += dt;
          if (agent.phaseTimer >= agent.phaseDuration) {
            const sale = completeCheckoutSaleForAgent(this.state, agent);
            if (sale) {
              const firstWeaponName = t.weapons[sale.soldWeapon].name;
              const itemSummary =
                sale.soldWeapons.length > 1
                  ? `${firstWeaponName} ×${sale.soldWeapons.length}`
                  : firstWeaponName;
              const msg = t.soldToast(itemSummary, sale.earned);
              this.lastEventText = msg;
              this.callbacks.onToast(msg, 'gold');
              soundEngine.playCoinSale();
              this.emitParticles(4.85, 1.35, 4.0, 12 + (sale.soldWeapons.length - 1) * 5, true);
              saveGameState(this.state);
              this.emitHudSnapshot();
            }
            while (rig.carryMount.children.length > 0) {
              const child = rig.carryMount.children[0];
              rig.carryMount.remove(child);
              this.disposeChildGeometries(child);
            }
            drawCustomerBadge(rig.badgeCanvas, rig.badgeTexture, 'happy', null);
            agent.phase = 'leaving';
            agent.queueSlot = 99;
            const exitChoice: 'left' | 'right' | 'south' =
              Math.random() < 0.35 ? 'left' : Math.random() < 0.7 ? 'right' : 'south';
            agent.waypoints = buildLeaveShopPath(exitChoice);
            this.packCustomerQueue();
            this.emitHudSnapshot();
          }
        }
      } else if (agent.phase === 'leaving') {
        isMoving = true;
        const arrived = advanceAgentAlongPath(agent, agentWalkSpeed, dt);
        if (arrived) {
          agent.despawned = true;
        }
      }

      if (agent.despawned) {
        if (entity.hitbox) {
          const idx = this.world.interactables.indexOf(entity.hitbox);
          if (idx >= 0) this.world.interactables.splice(idx, 1);
        }
        if (agent.kind === 'special' && this.incomingSpecialOffer?.id === agent.specialOrderId) {
          this.incomingSpecialOffer = null;
        }
        while (rig.carryMount.children.length > 0) {
          const child = rig.carryMount.children[0];
          rig.carryMount.remove(child);
          this.disposeChildGeometries(child);
        }
        this.scene.remove(rig.group);
        rig.badgeTexture.dispose();
        this.customers.splice(i, 1);
        continue;
      }

      if (isMoving) {
        const swing = Math.sin(agent.walkCycle) * 0.42;
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = -swing * 0.6;
        rig.rightArm.rotation.x = agent.carryingWeapon ? -0.55 : swing * 0.6;
        rig.body.position.y = 0.36 + Math.abs(Math.cos(agent.walkCycle)) * 0.045;
      } else if (agent.phase === 'browsing') {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = -0.22 + Math.sin(agent.phaseTimer * 4.5) * 0.12;
        rig.rightArm.rotation.x = agent.carryingWeapon
          ? -0.55
          : -0.35 + Math.cos(agent.phaseTimer * 4.5) * 0.15;
        rig.body.position.y = 0.36 + Math.sin(agent.phaseTimer * 3.2) * 0.015;
      } else if (agent.phase === 'paying') {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = -0.3 + Math.sin(this.elapsed * 8) * 0.14;
        rig.rightArm.rotation.x = -0.55;
        rig.body.position.y = 0.36;
      } else {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = 0;
        rig.rightArm.rotation.x = agent.carryingWeapon ? -0.55 : 0;
        rig.body.position.y = 0.36;
      }
    }

    // Apply subtle personal-space separation between customers and around the player
    applyCustomerPersonalSpace(
      this.customers.map((c) => c.agent),
      dt,
      {
        playerPos: { x: this.playerX, z: this.playerZ },
        officeUnlocked: this.state.officeUnlocked,
        shopTier: this.state.shopTier,
        hasWoodClearance: this.hasClearanceStock(),
      },
    );

    for (let i = 0; i < this.customers.length; i++) {
      const { agent, rig } = this.customers[i];
      rig.group.position.set(agent.x, 0, agent.z);
      rig.group.rotation.y = agent.rotY;
      rig.badgePlane.quaternion.copy(this.activeCamera.quaternion);
    }
  }

  private updateStaff(dt: number) {
    // 1. Cashier animation
    if (this.state.staff.cashier.hired) {
      const cashierRig = this.world.staffRigs.cashier;
      const front = this.getFrontCheckoutCustomer();
      if (front && front.agent.phase === 'paying') {
        cashierRig.rightArm.rotation.x = -0.45 + Math.sin(this.elapsed * 9) * 0.2;
      } else {
        cashierRig.rightArm.rotation.x = 0;
      }
    }

    // 2. Forge Overseer auto-assigns all unlocked idle Blacksmiths
    if (this.state.staff.producer.hired && this.state.staff.producer.autoActive) {
      this.autoCraftCheckTimer += dt;
      if (this.autoCraftCheckTimer >= 0.7) {
        this.autoCraftCheckTimer = 0;
        let startedAny = false;
        const visibleSmiths = getVisibleBlacksmithCount(this.state.shopTier);
        for (let sIdx = 0; sIdx < visibleSmiths; sIdx++) {
          const smith = this.state.blacksmiths[sIdx];
          if (!smith.unlocked) continue;
          const autoWeapon = pickAutoCraftWeaponForSmith(this.state, smith.id);
          if (autoWeapon && startCraftOnBlacksmith(this.state, smith.id, autoWeapon)) {
            startedAny = true;
          }
        }
        if (startedAny) {
          soundEngine.playForgeStrike(this.state.shopTier >= 3);
          saveGameState(this.state);
          this.emitHudSnapshot();
        }
      }
    }

    // 3. Stock Clerk walking between Forge Output Bench, Display Racks, and Special Order Collection Zone
    if (this.state.staff.stocker.hired) {
      const st = this.stocker;
      const rig = this.world.staffRigs.stocker;
      const speed = getStockerWalkSpeed(this.state);
      let moving = false;

      const hasPendingWork = () =>
        pickNextOrderReadyForStocker(this.state) !== null ||
        pickNextReadyWeaponForStocker(this.state) !== null;

      if (st.phase === 'idle') {
        if (hasPendingWork()) {
          st.phase = 'to_output';
          st.waypoints = buildStockerToOutputPath(st.lastRack);
        }
      } else if (st.phase === 'to_output') {
        moving = true;
        if (advanceAgentAlongPath(st, speed, dt)) {
          const orderPick = takeOrderReadyForStocker(this.state);
          if (orderPick) {
            st.carrying = orderPick.weaponId;
            st.carryingOrderId = orderPick.orderId;
            this.setCarryMesh(rig, orderPick.weaponId);
            this.syncRackVisuals();
            st.phase = 'to_order_collection';
            st.waypoints = buildStockerToOrderCollectionPath();
            saveGameState(this.state);
          } else {
            const picked = takeReadyWeaponForStocker(this.state);
            if (picked) {
              st.carrying = picked;
              st.carryingOrderId = null;
              this.setCarryMesh(rig, picked);
              this.syncRackVisuals();
              st.phase = 'to_rack';
              st.waypoints = buildStockerToRackPath(picked);
              saveGameState(this.state);
            } else {
              st.phase = 'returning';
              st.waypoints = [{ ...WAYPOINTS.northAisle }, { ...WAYPOINTS.stockerIdleSpot }];
            }
          }
        }
      } else if (st.phase === 'to_order_collection') {
        moving = true;
        if (advanceAgentAlongPath(st, speed, dt)) {
          if (st.carrying && st.carryingOrderId) {
            const carriedWeapon = st.carrying;
            const orderId = st.carryingOrderId;
            const deposited = depositWeaponToOrderCollection(this.state, orderId, carriedWeapon);
            if (!deposited) {
              // Order expired/cancelled mid-walk: return safely to normal stock or readyBuffer
              const targetRackType = getRackTypeForShopTier(this.state.shopTier);
              if (!placeWeaponOnRack(this.state, carriedWeapon, targetRackType)) {
                this.state.readyBuffer[carriedWeapon] += 1;
              }
            } else {
              soundEngine.playUiClick(1.22);
              this.emitParticles(1.85, 1.25, -8.45, 6, false);
            }
            st.lastRack = null;
            st.carrying = null;
            st.carryingOrderId = null;
            this.clearCarryMesh(rig);
            this.syncRackVisuals();
            saveGameState(this.state);
            this.emitHudSnapshot();
          }
          if (hasPendingWork()) {
            st.phase = 'to_output';
            st.waypoints = buildStockerOrderCollectionToOutputPath();
          } else {
            st.phase = 'returning';
            st.waypoints = [{ ...WAYPOINTS.hubCenter }, { ...WAYPOINTS.stockerIdleSpot }];
          }
        }
      } else if (st.phase === 'to_rack') {
        moving = true;
        if (advanceAgentAlongPath(st, speed, dt)) {
          if (st.carrying) {
            const carriedWeapon = st.carrying;
            const targetRackType = getRackTypeForShopTier(this.state.shopTier);
            const placed = placeWeaponOnRack(this.state, carriedWeapon, targetRackType);
            if (!placed) {
              this.state.readyBuffer[carriedWeapon] += 1;
            }
            st.lastRack = placed ? carriedWeapon : null;
            st.carrying = null;
            st.carryingOrderId = null;
            this.clearCarryMesh(rig);
            this.syncRackVisuals();
            if (placed) {
              soundEngine.playUiClick(1.18);
            }
            saveGameState(this.state);
            this.emitHudSnapshot();
          }
          if (hasPendingWork()) {
            st.phase = 'to_output';
            st.waypoints = buildStockerToOutputPath(st.lastRack);
          } else {
            st.phase = 'returning';
            st.waypoints = [{ ...WAYPOINTS.hubCenter }, { ...WAYPOINTS.stockerIdleSpot }];
          }
        }
      } else if (st.phase === 'returning') {
        moving = true;
        if (advanceAgentAlongPath(st, speed, dt)) {
          st.phase = 'idle';
          st.lastRack = null;
        }
      }

      rig.group.position.set(st.x, 0, st.z);
      rig.group.rotation.y = st.rotY;
      if (moving) {
        const swing = Math.sin(st.walkCycle) * 0.45;
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = st.carrying ? -0.58 : -swing * 0.55;
        rig.rightArm.rotation.x = st.carrying ? -0.58 : swing * 0.55;
        rig.body.position.y = 0.36 + Math.abs(Math.cos(st.walkCycle)) * 0.04;
      } else {
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
        rig.leftArm.rotation.x = 0;
        rig.rightArm.rotation.x = 0;
        rig.body.position.y = 0.36;
      }
    }

    // 4. Periodic Staff Salary Cycle
    if (getTotalSalaryPerCycle(this.state) > 0) {
      this.salaryTimer += dt;
      if (this.salaryTimer >= SALARY_CYCLE_SECONDS) {
        this.salaryTimer -= SALARY_CYCLE_SECONDS;
        const paid = applySalaryCycle(this.state);
        if (paid > 0) {
          const t = STRINGS[this.state.language];
          this.callbacks.onToast(t.salaryPaidToast(paid), 'warn');
          saveGameState(this.state);
          this.emitHudSnapshot();
        }
      }
    } else {
      this.salaryTimer = 0;
    }
  }

  private handleCraftFinished(completed: WeaponId[]) {
    const t = STRINGS[this.state.language];
    const doneId = completed[completed.length - 1];
    const msg = t.craftedReadyToast(t.weapons[doneId].name);
    this.lastEventText = msg;
    this.callbacks.onToast(msg, 'craft');
    soundEngine.playCraftComplete();
    this.syncRackVisuals();
    saveGameState(this.state);
    this.emitHudSnapshot();
  }

  private updateAtmosphereAndForge(dt: number) {
    this.elapsed += dt;

    // Smooth double entrance door animation
    const targetDoor = this.state.shopOpen ? 1 : 0;
    if (Math.abs(this.doorOpenAmount - targetDoor) > 0.001) {
      const dir = targetDoor > this.doorOpenAmount ? 1 : -1;
      const nextDoor = this.doorOpenAmount + dir * 1.6 * dt;
      this.doorOpenAmount = dir > 0 ? Math.min(1, nextDoor) : Math.max(0, nextDoor);
      this.world.doorLeftPivot.rotation.y = this.doorOpenAmount * 1.42;
      this.world.doorRightPivot.rotation.y = -this.doorOpenAmount * 1.42;
    }

    const lightCfg = this.currentLightCfg;
    const bay0Active = Boolean(this.state.blacksmiths[0]?.unlocked);
    const bay1Active = this.state.shopTier >= 3 && Boolean(this.state.blacksmiths[1]?.unlocked);
    const bay0Intensity = bay0Active
      ? computeForgeFlickerIntensity(lightCfg.forgeBay0.baseIntensity, this.elapsed, 0)
      : 0;
    const bay1Intensity = bay1Active
      ? computeForgeFlickerIntensity(lightCfg.forgeBay1.baseIntensity, this.elapsed, 2.35)
      : 0;

    this.world.forgeLight.intensity = bay0Intensity;
    this.world.forgeLightBay1.intensity = bay1Intensity;

    for (let i = 0; i < this.world.torchLights.length; i++) {
      this.world.torchLights[i].intensity = computeForgeFlickerIntensity(
        lightCfg.torchBaseIntensity,
        this.elapsed,
        1.1 + i * 2.1,
      );
      this.world.torchFlames[i].scale.y = 0.92 + Math.sin(this.elapsed * 11 + i) * 0.14;
    }

    // Subtle flicker on hearth apron floor bounce glow pools synchronized with firebox heat
    const glowFactor =
      lightCfg.forgeBay0.baseIntensity > 0 ? bay0Intensity / lightCfg.forgeBay0.baseIntensity : 1;
    for (let i = 0; i < this.world.hearthGlowMeshes.length; i++) {
      const gm = this.world.hearthGlowMeshes[i];
      const baseOp = typeof gm.userData?.baseGlowOpacity === 'number' ? gm.userData.baseGlowOpacity : 0.28;
      const mat = gm.material as THREE.MeshBasicMaterial;
      mat.opacity = baseOp * (0.88 + 0.12 * glowFactor);
    }

    if (this.state.shopTier >= 3) {
      for (const mat of this.world.tier3FireMaterials) {
        mat.uniforms.uTime.value = this.elapsed;
      }
      for (const heatMesh of this.world.tier3HeatMeshes) {
        const shaderMat = heatMesh.material as THREE.ShaderMaterial;
        if (shaderMat.uniforms?.uTime) {
          shaderMat.uniforms.uTime.value = this.elapsed;
        }
      }
      for (const s of this.world.tier3SmokeSprites) {
        const cycle = (this.elapsed * s.speed + s.phase) % 1;
        s.mesh.position.set(
          s.baseX + Math.sin(this.elapsed * 1.4 + s.phase) * 0.14,
          s.baseY + cycle * 1.4,
          s.baseZ,
        );
        const sc = 0.65 + cycle * 0.9;
        s.mesh.scale.setScalar(sc);
      }
    }

    const visibleSmiths = getVisibleBlacksmithCount(this.state.shopTier);
    for (let i = 0; i < visibleSmiths; i++) {
      const smith = this.state.blacksmiths[i];
      const bay = this.world.blacksmithBays[i];
      if (!smith.unlocked) continue;

      const isCrafting = smith.activeCraft !== null;
      bay.hotBilletMesh.visible = this.state.shopTier >= 3 && isCrafting;
      bay.forgeWorkpiece.visible = this.state.shopTier < 3 && isCrafting;
      bay.forgeEmbers.scale.y = 0.94 + Math.sin(this.elapsed * 7.2 + i * 1.4) * 0.08;

      const arm = bay.smithRig.hammerArm;
      if (isCrafting) {
        this.smithHammerPhases[i] += dt * (7.2 + smith.level * 0.35);
        const strike = Math.sin(this.smithHammerPhases[i]);
        arm.rotation.x = -0.38 + strike * 0.78;
        const hitDown = strike > 0.88;
        if (hitDown && !this.smithLastHits[i]) {
          const pos = SMITH_BAY_POSITIONS[i];
          this.emitParticles(pos.anvilX, 1.1, pos.anvilZ, 3, false);
        }
        this.smithLastHits[i] = hitDown;
      } else {
        this.smithHammerPhases[i] += dt * 1.5;
        arm.rotation.x = -0.14 + Math.sin(this.smithHammerPhases[i]) * 0.1;
        this.smithLastHits[i] = false;
      }
    }
  }

  private updateFirstPersonViewmodel() {
    if (this.cameraMode !== 'first') return;
    const vm = this.fpViewmodel;
    const desiredTier = this.playerCarrying
      ? getWeaponVisualTier(this.state.productLevels[this.playerCarrying] ?? 1)
      : 1;

    if (this.fpCarriedWeapon !== this.playerCarrying || this.fpCarriedTier !== desiredTier) {
      while (vm.carryAnchor.children.length > 0) {
        const child = vm.carryAnchor.children[0];
        vm.carryAnchor.remove(child);
        this.disposeChildGeometries(child);
      }
      if (this.playerCarrying) {
        vm.carryAnchor.add(createWeaponMeshById(this.playerCarrying, this.materials, desiredTier));
      }
      this.fpCarriedWeapon = this.playerCarrying;
      this.fpCarriedTier = desiredTier;
    }

    const breathe = Math.sin(this.elapsed * 2.4) * 0.006;
    const swayY = Math.sin(this.playerWalkCycle * 1.4) * 0.012;
    const swayX = Math.cos(this.playerWalkCycle * 0.7) * 0.01;

    if (this.playerCarrying) {
      vm.carryAnchor.visible = true;
      vm.hammerGroup.visible = false;
      vm.leftHand.position.set(-0.16 + swayX, -0.21 + breathe + swayY, -0.43);
      vm.rightHand.position.set(0.16 + swayX, -0.21 + breathe - swayY, -0.43);
      vm.leftHand.rotation.set(0.2, 0.36, -0.24);
      vm.rightHand.rotation.set(0.2, -0.36, 0.24);
      vm.carryAnchor.position.set(-0.07 + swayX, -0.18 + breathe + swayY, -0.49);
    } else {
      vm.carryAnchor.visible = false;
      const nearSmith = Boolean(this.nearbyZone?.zone.startsWith('smith_'));
      const swingArc =
        this.playerWorkSwing > 0 ? Math.sin((this.playerWorkSwing / 0.25) * Math.PI) : 0;
      const holdingHammer = nearSmith || swingArc > 0;
      vm.hammerGroup.visible = holdingHammer;
      vm.leftHand.position.set(-0.19 + swayX, (holdingHammer ? -0.31 : -0.285) + breathe + swayY, -0.44);
      vm.rightHand.position.set(
        (holdingHammer ? 0.17 : 0.19) + swayX,
        (holdingHammer ? -0.2 : -0.285) + breathe - swayY,
        -0.43 - swingArc * 0.06,
      );
      vm.leftHand.rotation.set(0.08, 0.28, -0.22);
      vm.rightHand.rotation.set(
        (holdingHammer ? 0.2 : 0.08) - swingArc * 0.92,
        -0.24,
        (holdingHammer ? 0.14 : 0.22) + swingArc * 0.14,
      );
    }
  }

  private updateCameraFraming(dt: number) {
    if (this.cameraMode === 'first') {
      const followAlpha = 1 - Math.exp(-18.0 * dt);
      this.fpCamera.position.x = THREE.MathUtils.lerp(this.fpCamera.position.x, this.playerX, followAlpha);
      this.fpCamera.position.y = THREE.MathUtils.lerp(
        this.fpCamera.position.y,
        FP_EYE_HEIGHT + this.fpHeadBob,
        followAlpha,
      );
      this.fpCamera.position.z = THREE.MathUtils.lerp(this.fpCamera.position.z, this.playerZ, followAlpha);
      this.fpCamera.rotation.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
      return;
    }

    // SMOOTH FOLLOW-PLAYER ISOMETRIC CAMERA (locked angle, zero auto-rotation, crisp tracking)
    const followAlpha = 1 - Math.exp(-12.5 * dt);
    this.controls.target.x = THREE.MathUtils.lerp(this.controls.target.x, this.playerX, followAlpha);
    this.controls.target.y = THREE.MathUtils.lerp(this.controls.target.y, PLAYER_EYE_Y, followAlpha);
    this.controls.target.z = THREE.MathUtils.lerp(this.controls.target.z, this.playerZ, followAlpha);
    this.camera.position.copy(this.controls.target).add(BASE_ISO_OFFSET);

    if (this.cameraResetting) {
      this.camera.zoom = THREE.MathUtils.damp(this.camera.zoom, this.targetZoom, 6.0, dt);
      this.camera.updateProjectionMatrix();
      if (Math.abs(this.camera.zoom - this.targetZoom) < 0.01) {
        this.camera.zoom = this.targetZoom;
        this.camera.updateProjectionMatrix();
        this.cameraResetting = false;
      }
    }

    this.controls.update();
  }

  private emitHudSnapshot() {
    const maxPerWeapon = getDisplaySlotsPerWeapon(this.state);
    const unlockedCount = getUnlockedWeaponsForTier(this.state.shopTier).length;
    const totalStock = getTotalDisplayedStock(this.state);
    const maxTotalStock = maxPerWeapon * unlockedCount;
    const front = this.getFrontCheckoutCustomer();
    const waitingQueueCount = this.customers.filter(
      (c) =>
        !c.agent.despawned &&
        (c.agent.phase === 'waiting_checkout' ||
          c.agent.phase === 'paying' ||
          c.agent.phase === 'waiting_golden_decision'),
    ).length;

    const checkoutProgress =
      front && front.agent.phase === 'paying'
        ? {
            active: true,
            progress: front.agent.phaseTimer,
            duration: front.agent.phaseDuration,
            byCashier: this.state.staff.cashier.hired,
            weaponId: front.agent.carryingWeapon,
          }
        : {
            active: false,
            progress: 0,
            duration: getEffectiveCheckoutDuration(this.state, this.state.staff.cashier.hired),
            byCashier: this.state.staff.cashier.hired,
            weaponId: front?.agent.carryingWeapon ?? null,
          };

    const totalSalaryPerCycle = getTotalSalaryPerCycle(this.state);
    const smith0 = this.state.blacksmiths[0];

    this.callbacks.onHudUpdate({
      shopTier: this.state.shopTier,
      shopLevel: getShopLevel(this.state),
      shopOpen: this.state.shopOpen,
      doorOpenAmount: Number(this.doorOpenAmount.toFixed(2)),
      tier2Eligibility: getTier2UpgradeEligibility(this.state),
      tier3Eligibility: getTier3UpgradeEligibility(this.state),
      gold: this.state.gold,
      totalRevenue: this.state.totalRevenue,
      totalProfit: this.state.totalProfit,
      totalCraftSpent: this.state.totalCraftSpent,
      totalSalariesPaid: this.state.totalSalariesPaid,
      customersServed: this.state.customersServed,
      weaponsSoldCount: this.state.weaponsSoldCount,
      customersLeftWithoutBuying: this.state.customersLeftWithoutBuying ?? 0,
      regularSalesRevenue: this.state.regularSalesRevenue ?? 0,
      goldenSalesRevenue: this.state.goldenSalesRevenue ?? 0,
      soldByWeapon: { ...(this.state.soldByWeapon ?? createZeroWeaponMap(0)) },
      topSellingWeapon: getTopSellingWeapon(this.state),
      inventory: { ...this.state.inventory },
      readyBuffer: { ...this.state.readyBuffer },
      orderReadyBuffer: this.state.orderReadyBuffer.map((e) => ({ ...e })),
      productLevels: { ...this.state.productLevels },
      totalReadyCount: getTotalReadyCount(this.state),
      playerCarrying: this.playerCarrying,
      playerCarryingOrderId: this.playerCarryingOrderId,
      maxPerWeapon,
      totalStock,
      maxTotalStock,
      upgrades: { ...this.state.upgrades },
      registerLevel: this.state.registerLevel,
      officeUnlocked: this.state.officeUnlocked,
      staff: {
        cashier: { ...this.state.staff.cashier },
        producer: { ...this.state.staff.producer },
        stocker: { ...this.state.staff.stocker },
      },
      blacksmiths: [
        { ...this.state.blacksmiths[0], craftQueue: [...this.state.blacksmiths[0].craftQueue], craftQueueOrderIds: [...(this.state.blacksmiths[0].craftQueueOrderIds ?? [])], activeCraft: this.state.blacksmiths[0].activeCraft ? { ...this.state.blacksmiths[0].activeCraft } : null },
        { ...this.state.blacksmiths[1], craftQueue: [...this.state.blacksmiths[1].craftQueue], craftQueueOrderIds: [...(this.state.blacksmiths[1].craftQueueOrderIds ?? [])], activeCraft: this.state.blacksmiths[1].activeCraft ? { ...this.state.blacksmiths[1].activeCraft } : null },
        { ...this.state.blacksmiths[2], craftQueue: [...this.state.blacksmiths[2].craftQueue], craftQueueOrderIds: [...(this.state.blacksmiths[2].craftQueueOrderIds ?? [])], activeCraft: this.state.blacksmiths[2].activeCraft ? { ...this.state.blacksmiths[2].activeCraft } : null },
      ],
      totalSalaryPerCycle,
      salaryCycleProgress:
        totalSalaryPerCycle > 0 ? Math.min(1, this.salaryTimer / SALARY_CYCLE_SECONDS) : 0,
      activeCraft: smith0.activeCraft ? { ...smith0.activeCraft } : null,
      craftQueue: [...smith0.craftQueue],
      activeCustomerCount: this.customers.length,
      waitingQueueCount,
      checkoutProgress,
      nearbyZone: this.nearbyZone ? { ...this.nearbyZone } : null,
      lastEventText: this.lastEventText,
      activeOrders: this.state.activeOrders.map((o) => ({
        ...o,
        items: o.items.map((it) => ({ ...it })),
      })),
      boardOrders: this.state.boardOrders.map((o) => ({
        ...o,
        items: o.items.map((it) => ({ ...it })),
      })),
      goldenOffer: this.getActiveGoldenOffer(),
      incomingSpecialOffer: this.incomingSpecialOffer
        ? {
            ...this.incomingSpecialOffer,
            items: this.incomingSpecialOffer.items.map((it) => ({ ...it })),
          }
        : null,
    });
  }

  private tick = () => {
    if (this.disposed) return;

    const nowMs = performance.now();
    if (!this.isSoftwareGl) {
      this.framePacer.recordRafSample(nowMs);
      if (!this.framePacer.shouldRender(nowMs)) {
        this.scheduleNextFrame();
        return;
      }
    }

    const rawDt = Math.max(0.001, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;
    const totalDt = Math.min(rawDt, 0.35);

    this.updateAtmosphereAndForge(Math.min(totalDt, 0.05));
    this.updateParticles(Math.min(totalDt, 0.08));

    if (this.screenState === 'playing') {
      let remaining = totalDt;
      while (remaining > 0.0001) {
        const step = Math.min(remaining, 0.05);
        remaining -= step;

        this.updatePlayer(step);

        const events = advanceAllBlacksmiths(this.state, step);
        if (events.length > 0) {
          this.handleCraftFinished(events.map((e) => e.weaponId));
        }

        const { failedOrders } = tickActiveOrders(this.state, step);
        if (failedOrders.length > 0) {
          const t = STRINGS[this.state.language];
          for (const exp of failedOrders) {
            const title = t.specialOrderTitles[exp.titleKey] ?? exp.titleKey;
            this.callbacks.onToast(t.specialOrderExpiredToast(title), 'warn');
          }
          this.syncRackVisuals();
          saveGameState(this.state);
          this.emitHudSnapshot();
        }

        this.updateCustomers(step);
        this.updateStaff(step);
      }

      this.hudSyncAccumulator += totalDt;
      if (this.hudSyncAccumulator >= 0.1) {
        this.hudSyncAccumulator = 0;
        this.emitHudSnapshot();
      }
    }

    this.updateFirstPersonViewmodel();
    this.updateCameraFraming(totalDt);
    this.renderer.render(this.scene, this.activeCamera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const intervalMs = this.framePacer.getSoftwareIntervalMs(this.screenState === 'playing');
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, intervalMs);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, intervalMs);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    delete (window as unknown as { __armoryDebug?: unknown }).__armoryDebug;
    delete (window as unknown as { __armoryDebugSpawnGolden?: unknown }).__armoryDebugSpawnGolden;
    delete (window as unknown as { __armoryDebugSpawnSpecial?: unknown }).__armoryDebugSpawnSpecial;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.onPointerCancel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearHeldInputs);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    for (const c of this.customers) {
      c.rig.badgeTexture.dispose();
    }
    this.controls.dispose();
    disposeShopTextures(this.textures);
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
