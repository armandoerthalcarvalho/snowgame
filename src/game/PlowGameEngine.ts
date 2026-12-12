import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActiveShiftSnapshot,
  clearActiveShift,
  CoinGainEvent,
  GamePhase,
  getBladeHalfWidth,
  getShiftConfig,
  HudSnapshot,
  PaintId,
  persistActiveShift,
  ShiftConfig,
  UpgradeLevels,
} from './types';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  buildTownColliders,
  CHALET_PLACEMENTS,
  CircleCollider,
  classifySurface,
  FENCE_BOUND,
  GARAGE_PAD,
  generatePineForest,
  getDistrictAt,
  LAMP_POSTS,
  OrientedBoxCollider,
  PLAYABLE_WORLD_SIZE,
  SKATING_POND,
  SNOWMAN_PLACEMENTS,
} from './townLayout';
import {
  createAlpenglowSkyDome,
  createAlpineChalet,
  createAlpineClocktower,
  createAlpineMountainRing,
  createAlpineWinterMarket,
  createGarageBuilding,
  createGrandAlpineTheater,
  createPerimeterFence,
  createSkatingPond,
  createSnowman,
  createSnowplowTruck,
  createStreetLamp,
  createStringLightGarlands,
  createTownSquareTree,
  createWelcomeArchways,
  DestructiblePineForest,
  TruckVisualRig,
} from './models';
import { SnowFieldSystem } from './snowField';
import { VillageNpcSystem } from './npcs';
import { VillageMinigameSystem } from './minigames';
import { PlowAudioEngine } from './audio';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onShiftCoinsBanked: (
    deltaCoins: number,
    bestCombo: number,
    clearedCells: number,
    minigameWon?: boolean,
    treesFelledDelta?: number,
  ) => void;
  onShiftCompleted: (shiftNumber: number, bonusCoins: number, perfect: boolean) => void;
  onOverthrown: () => void;
  onActiveShiftChange?: (snapshot: ActiveShiftSnapshot | null) => void;
  onToggleShopShortcut: () => void;
  onTogglePauseShortcut: () => void;
  onToggleMuteShortcut: () => void;
  onStartFromTitleShortcut: () => void;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const COLLIDER_BUCKET_SIZE = 24;

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class PlowGameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly textures: ProceduralTextureSet;
  private readonly skyDome: { mesh: THREE.Mesh; setPalette: (top: string, horizon: string) => void };
  private readonly snowField: SnowFieldSystem;
  private readonly forest: DestructiblePineForest;
  private readonly npcs: VillageNpcSystem;
  private readonly minigames: VillageMinigameSystem;
  private readonly truck: TruckVisualRig;
  private readonly garageBeaconRing: THREE.Mesh;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly chimneyTops: THREE.Vector3[] = [];

  private readonly obbColliders: OrientedBoxCollider[];
  private readonly circleColliders: CircleCollider[];
  private readonly obbBuckets = new Map<string, number[]>();
  private readonly circleBuckets = new Map<string, number[]>();
  private readonly obbVisitStamp: Uint32Array;
  private readonly circleVisitStamp: Uint32Array;
  private visitSeq = 1;

  public readonly audio: PlowAudioEngine;

  // Game & Shift state
  private phase: GamePhase = 'title';
  private shiftConfig: ShiftConfig = getShiftConfig(1);
  private upgrades: UpgradeLevels;
  private paint: PaintId;
  private walletCoins: number;
  private shiftCoinsEarned = 0;
  private treesFelledShift = 0;
  private timeRemaining = 185;
  private targetReachedTriggered = false;
  private perfectBonusAwarded = false;
  private keepClearingMode = false;

  // Instant Live Coin crediting & throttled persistence buffers
  private cellCoinFract = 0;
  private coinEventSeq = 0;
  private recentCoinGain: CoinGainEvent | null = null;
  private recentCoinClearAt = 0;
  private pendingSaveCoins = 0;
  private pendingSaveCells = 0;
  private pendingSaveTrees = 0;
  private pendingSaveMinigames = 0;
  private hasActiveShift = false;
  private shiftAutoSaveAccum = 0;
  private prevBladeX = 51.41;
  private prevBladeZ = 0;
  private prevTruckX = 54.0;
  private prevTruckZ = 0.0;
  private prevTruckYaw = -Math.PI / 2;
  private hasPrevSweep = false;

  // Angry villager mob uprising & overthrow state
  private riotActive = false;
  private angryMobCount = 0;
  private overthrowProgress = 0;
  private riotCalmTimer = 0;
  private angryMobPositions: Array<[number, number]> = [];
  private hornCooldown = 0;
  private hornMaxCooldown = 3.0;
  private cabBangTimer = 0;

  // Truck physics state (smooth arcade drift + dual-circle exact collision)
  private truckX = 54.0;
  private truckZ = 0.0;
  private truckYaw = -Math.PI / 2;
  private yawVel = 0;
  private velX = 0;
  private velZ = 0;
  private wheelSpin = 0;
  private steerAngle = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;
  private bounceY = 0;
  private bounceVel = 0;
  private scoopSnowFill = 0;
  private boostCharge = 100;
  private isBoosting = false;
  private miniTurboTimer = 0;
  private isDrifting = false;
  private driftAngleDeg = 0;
  private driftCharge = 0;
  private wasHandbraking = false;
  private driftIntensity = 0;
  private hitstopTimer = 0;
  private cameraShake = 0;

  // Combo state (tracks Drift Bonus multiplier on top of instant live pickups!)
  private comboPoints = 0;
  private comboMultiplier = 1.0;
  private comboTimer = 0;
  private comboMaxTimer = 2.8;
  private lastMilestoneStep = 0;
  private bestShiftCombo = 0;

  // Camera state
  private frustumSize = 35;
  private currentZoom = 1.0;
  private camLookX = 54;
  private camLookZ = 0;
  private titleOrbitAngle = 0.65;

  // Input state
  private readonly heldKeys = new Set<string>();
  private boostWasHeld = false;

  // Callouts & timers
  private calloutSeq = 0;
  private lastCallout: HudSnapshot['lastCallout'] = null;
  private calloutClearAt = 0;
  private hudEmitAccum = 0;
  private chimneySmokeAccum = 0;
  private cocoaSteamAccum = 0;
  private elapsed = 0;
  private lastFrameMs = 0;
  private frameId = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialUpgrades: UpgradeLevels,
    initialPaint: PaintId,
    initialCoins: number,
    initialMuted: boolean,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.upgrades = { ...initialUpgrades };
    this.paint = initialPaint;
    this.walletCoins = initialCoins;
    this.audio = new PlowAudioEngine(initialMuted);

    this.isSoftwareGl = detectSoftwareWebGL();

    // 1. Renderer setup (ACESFilmic PBR + software-WebGL guard)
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
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Horizon Fog, Alpenglow Sky Dome & Studio RoomEnvironment IBL
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.shiftConfig.fogHex);
    this.fog = new THREE.FogExp2(this.shiftConfig.fogHex, 0.0022);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.skyDome = createAlpenglowSkyDome();
    this.skyDome.setPalette(this.shiftConfig.skyTopHex, this.shiftConfig.skyHorizonHex);
    this.scene.add(this.skyDome.mesh);

    // 3. True Isometric Orthographic Camera (expanded far plane for 380m valley + mountain ring)
    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.5,
      620,
    );
    this.camera.position.set(48, 46, 48);
    this.camera.lookAt(0, 1.5, -2);

    // 4. Warm Golden Sun / Cool Periwinkle Sky Alpine Lighting Rig (follows camera across 380m map)
    const hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x6f7f99, 0.94);
    hemiLight.position.set(0, 60, 0);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.shiftConfig.sunHex, this.shiftConfig.sunIntensity);
    this.sunLight.position.set(44, 60, 30);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 190;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.54);
    rimLight.position.set(-54, 30, -48);
    this.scene.add(rimLight);

    // 5. Procedural Textures & Exact Spatially-Bucketed Colliders
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso, classifySurface, PLAYABLE_WORLD_SIZE);
    const { obbs, circles } = buildTownColliders();
    this.obbColliders = obbs;
    this.circleColliders = circles;
    this.obbVisitStamp = new Uint32Array(obbs.length);
    this.circleVisitStamp = new Uint32Array(circles.length);
    this.buildColliderSpatialIndex();

    // 6. Extended 960m Alpine Valley Ground & Wet-Sheen 380m Village Road/Plaza Surface
    const valleyGeo = new THREE.PlaneGeometry(960, 960);
    valleyGeo.rotateX(-Math.PI / 2);
    const valleyMesh = new THREE.Mesh(
      valleyGeo,
      new THREE.MeshStandardMaterial({ color: 0xe7f0fa, roughness: 0.88, metalness: 0.02 }),
    );
    valleyMesh.position.y = -0.06;
    valleyMesh.receiveShadow = true;
    this.scene.add(valleyMesh);

    const roadPlaneGeo = new THREE.PlaneGeometry(PLAYABLE_WORLD_SIZE, PLAYABLE_WORLD_SIZE);
    roadPlaneGeo.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(
      roadPlaneGeo,
      new THREE.MeshStandardMaterial({
        map: this.textures.roadTexture,
        bumpMap: this.textures.roadBump,
        bumpScale: 0.08,
        roughnessMap: this.textures.roadRoughness,
        roughness: 0.82,
        metalness: 0.1,
      }),
    );
    roadMesh.position.y = 0.01;
    roadMesh.receiveShadow = true;
    this.scene.add(roadMesh);

    // 7. Deformable Sparkling Snow Field + Tire Tracks + Particle Pool
    this.snowField = new SnowFieldSystem(this.textures);
    this.scene.add(
      this.snowField.snowMesh,
      this.snowField.driftMesh,
      this.snowField.goldenMesh,
      this.snowField.tireTrackMesh,
      this.snowField.particleMesh,
      this.snowField.snowfallPoints,
    );

    // 8. Handcrafted Mountain Town Scenery & Iconic Central Landmarks
    this.scene.add(createTownSquareTree());
    this.scene.add(createSkatingPond());
    this.scene.add(createAlpineWinterMarket(this.textures));
    this.scene.add(createGrandAlpineTheater(this.textures));
    this.scene.add(createAlpineClocktower(this.textures));
    this.scene.add(createWelcomeArchways());
    this.scene.add(createStringLightGarlands());
    this.scene.add(createPerimeterFence());

    for (const chaletCfg of CHALET_PLACEMENTS) {
      const { group, chimneyTop } = createAlpineChalet(chaletCfg, this.textures);
      this.scene.add(group);
      this.chimneyTops.push(chimneyTop);
    }

    const garage = createGarageBuilding(this.textures);
    this.garageBeaconRing = garage.beaconRing;
    this.scene.add(garage.group);

    for (const lamp of LAMP_POSTS) {
      const l = createStreetLamp(this.textures);
      l.position.set(lamp.x, 0, lamp.z);
      l.rotation.y = lamp.rotationY ?? 0;
      this.scene.add(l);
    }

    for (const sm of SNOWMAN_PLACEMENTS) {
      const man = createSnowman();
      man.position.set(sm.x, 0, sm.z);
      man.rotation.y = sm.rotationY ?? 0;
      if (sm.scale) man.scale.setScalar(sm.scale);
      this.scene.add(man);
    }

    const forestTrees = generatePineForest(this.obbColliders);
    this.forest = new DestructiblePineForest(forestTrees);
    this.scene.add(this.forest.group);
    this.scene.add(createAlpineMountainRing());

    // 9. Animated Villagers (66), Pond Skaters (6), Huskies (7) & Diegetic Minigames
    this.npcs = new VillageNpcSystem();
    this.scene.add(this.npcs.root);

    this.minigames = new VillageMinigameSystem();
    this.scene.add(this.minigames.root);

    // 10. Hero Snowplow Truck
    this.truck = createSnowplowTruck(this.textures);
    this.truck.applyUpgrades(this.upgrades, this.paint);
    this.truck.root.position.set(this.truckX, 0, this.truckZ);
    this.truck.root.rotation.y = this.truckYaw;
    this.scene.add(this.truck.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('pagehide', this.handleUnloadPersist);
    window.addEventListener('beforeunload', this.handleUnloadPersist);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);

    this.lastFrameMs = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private buildColliderSpatialIndex(): void {
    const pad = 2.0;
    for (let i = 0; i < this.obbColliders.length; i++) {
      const b = this.obbColliders[i];
      const maxExtent = Math.hypot(b.halfW, b.halfD) + pad;
      const minBx = Math.floor((b.x - maxExtent) / COLLIDER_BUCKET_SIZE);
      const maxBx = Math.floor((b.x + maxExtent) / COLLIDER_BUCKET_SIZE);
      const minBz = Math.floor((b.z - maxExtent) / COLLIDER_BUCKET_SIZE);
      const maxBz = Math.floor((b.z + maxExtent) / COLLIDER_BUCKET_SIZE);
      for (let bz = minBz; bz <= maxBz; bz++) {
        for (let bx = minBx; bx <= maxBx; bx++) {
          const key = `${bx},${bz}`;
          const list = this.obbBuckets.get(key);
          if (list) list.push(i);
          else this.obbBuckets.set(key, [i]);
        }
      }
    }

    for (let i = 0; i < this.circleColliders.length; i++) {
      const c = this.circleColliders[i];
      const reach = c.radius + pad;
      const minBx = Math.floor((c.x - reach) / COLLIDER_BUCKET_SIZE);
      const maxBx = Math.floor((c.x + reach) / COLLIDER_BUCKET_SIZE);
      const minBz = Math.floor((c.z - reach) / COLLIDER_BUCKET_SIZE);
      const maxBz = Math.floor((c.z + reach) / COLLIDER_BUCKET_SIZE);
      for (let bz = minBz; bz <= maxBz; bz++) {
        for (let bx = minBx; bx <= maxBx; bx++) {
          const key = `${bx},${bz}`;
          const list = this.circleBuckets.get(key);
          if (list) list.push(i);
          else this.circleBuckets.set(key, [i]);
        }
      }
    }
  }

  /**
   * Immediately credits Snow Coins into the player's live treasury upon item/snow pickup,
   * triggers the live HUD coin ticker pop, and buffers persistence for crisp 18Hz flush.
   */
  private creditLiveCoins(
    amount: number,
    source: CoinGainEvent['source'],
    clearedCellsDelta = 0,
    treesDelta = 0,
    minigameWon = false,
  ): void {
    const cleanCoins = Math.max(0, Math.round(amount));
    if (cleanCoins > 0) {
      this.walletCoins += cleanCoins;
      this.shiftCoinsEarned += cleanCoins;
      this.pendingSaveCoins += cleanCoins;

      // Aggregate rapid snow ticks gently so the live ticker reads cleanly, while popping fresh on major pickups
      if (
        source === 'snow' &&
        this.recentCoinGain &&
        this.recentCoinGain.source === 'snow' &&
        this.elapsed < this.recentCoinClearAt - 0.55
      ) {
        this.recentCoinGain = {
          id: this.recentCoinGain.id,
          amount: this.recentCoinGain.amount + cleanCoins,
          source: 'snow',
        };
      } else {
        this.coinEventSeq++;
        this.recentCoinGain = {
          id: this.coinEventSeq,
          amount: cleanCoins,
          source,
        };
      }
      this.recentCoinClearAt = this.elapsed + (source === 'snow' ? 1.15 : 1.75);
    }

    if (clearedCellsDelta > 0) this.pendingSaveCells += clearedCellsDelta;
    if (treesDelta > 0) this.pendingSaveTrees += treesDelta;
    if (minigameWon) this.pendingSaveMinigames += 1;
  }

  private flushPendingSave(): void {
    if (
      this.pendingSaveCoins === 0 &&
      this.pendingSaveCells === 0 &&
      this.pendingSaveTrees === 0 &&
      this.pendingSaveMinigames === 0
    ) {
      return;
    }
    const coins = this.pendingSaveCoins;
    const cells = this.pendingSaveCells;
    const trees = this.pendingSaveTrees;
    const won = this.pendingSaveMinigames > 0;
    this.pendingSaveCoins = 0;
    this.pendingSaveCells = 0;
    this.pendingSaveTrees = 0;
    this.pendingSaveMinigames = 0;
    this.callbacks.onShiftCoinsBanked(coins, this.bestShiftCombo, cells, won, trees);
  }

  public saveActiveShiftSnapshot(): void {
    if (!this.hasActiveShift || this.phase === 'overthrown' || this.phase === 'timeUp') {
      return;
    }
    if (this.phase === 'shiftComplete' && !this.keepClearingMode) {
      return;
    }
    const snowState = this.snowField.exportShiftState();
    const snapshot: ActiveShiftSnapshot = {
      version: 1,
      savedAt: Date.now(),
      shiftNumber: this.shiftConfig.shiftNumber,
      timeRemaining: this.timeRemaining,
      shiftCoinsEarned: this.shiftCoinsEarned,
      treesFelledShift: this.treesFelledShift,
      bestShiftCombo: this.bestShiftCombo,
      keepClearingMode: this.keepClearingMode,
      perfectBonusAwarded: this.perfectBonusAwarded,
      truckX: Math.round(this.truckX * 100) / 100,
      truckZ: Math.round(this.truckZ * 100) / 100,
      truckYaw: Math.round(this.truckYaw * 1000) / 1000,
      boostCharge: Math.round(this.boostCharge * 10) / 10,
      gridSegments: snowState.gridSegments,
      clearedFlagsRle: snowState.clearedFlagsRle,
      clearedPercent: Math.round(this.snowField.getClearedPercent() * 10) / 10,
      drifts: snowState.drifts,
      felledTreeIndices: this.forest.getFelledTreeIndices(),
    };
    if (persistActiveShift(snapshot)) {
      this.callbacks.onActiveShiftChange?.(snapshot);
    }
  }

  public clearSavedShiftSnapshot(): void {
    this.hasActiveShift = false;
    clearActiveShift();
    this.callbacks.onActiveShiftChange?.(null);
  }

  public startShift(shiftNumber: number): void {
    this.audio.unlock();
    this.flushPendingSave();
    this.shiftConfig = getShiftConfig(shiftNumber);
    this.phase = 'playing';
    this.hasActiveShift = true;
    this.shiftAutoSaveAccum = 0;
    this.timeRemaining = this.shiftConfig.durationSeconds;
    this.shiftCoinsEarned = 0;
    this.treesFelledShift = 0;
    this.bestShiftCombo = 0;
    this.cellCoinFract = 0;
    this.recentCoinGain = null;
    this.targetReachedTriggered = false;
    this.perfectBonusAwarded = false;
    this.keepClearingMode = false;

    this.riotActive = false;
    this.angryMobCount = 0;
    this.overthrowProgress = 0;
    this.riotCalmTimer = 0;
    this.angryMobPositions = [];
    this.hornCooldown = 0;
    this.cabBangTimer = 0;

    this.comboPoints = 0;
    this.comboMultiplier = 1.0;
    this.comboTimer = 0;
    this.lastMilestoneStep = 0;

    // Start cleanly on the Timberline Garage pad facing West down East Grand Boulevard!
    this.truckX = 54.0;
    this.truckZ = 0.0;
    this.truckYaw = -Math.PI / 2;
    this.yawVel = 0;
    this.velX = 0;
    this.velZ = 0;
    this.hasPrevSweep = false;
    this.heldKeys.clear();
    this.isBoosting = false;
    this.boostWasHeld = false;
    this.boostCharge = 100;
    this.miniTurboTimer = 0;
    this.driftCharge = 0;
    this.scoopSnowFill = 0;
    this.truck.boostFlameLeft.visible = false;
    this.truck.boostFlameRight.visible = false;
    this.truck.scoopSnowPile.visible = false;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.camLookX = this.truckX;
    this.camLookZ = this.truckZ;

    this.scene.background = new THREE.Color(this.shiftConfig.fogHex);
    this.fog.color.set(this.shiftConfig.fogHex);
    this.skyDome.setPalette(this.shiftConfig.skyTopHex, this.shiftConfig.skyHorizonHex);
    this.sunLight.color.set(this.shiftConfig.sunHex);
    this.sunLight.intensity = this.shiftConfig.sunIntensity;

    this.snowField.resetForShift(
      this.shiftConfig.snowDepthMultiplier,
      this.shiftConfig.driftCount,
    );
    this.forest.resetAllTrees();
    this.npcs.resetPositions();
    this.minigames.reset();

    this.saveActiveShiftSnapshot();
    this.pushCallout(`Shift ${shiftNumber} · ${this.shiftConfig.title}`, 'ice');
    this.emitHud();
  }

  public resumeSavedShift(snapshot: ActiveShiftSnapshot): boolean {
    this.audio.unlock();
    this.flushPendingSave();
    const cfg = getShiftConfig(snapshot.shiftNumber);
    const restored = this.snowField.restoreShiftState(
      cfg.snowDepthMultiplier,
      snapshot.gridSegments,
      snapshot.clearedFlagsRle,
      snapshot.drifts,
    );
    if (!restored) {
      this.clearSavedShiftSnapshot();
      return false;
    }

    this.shiftConfig = cfg;
    this.phase = 'playing';
    this.hasActiveShift = true;
    this.shiftAutoSaveAccum = 0;
    this.timeRemaining = snapshot.timeRemaining;
    this.shiftCoinsEarned = snapshot.shiftCoinsEarned;
    this.treesFelledShift = snapshot.treesFelledShift;
    this.bestShiftCombo = snapshot.bestShiftCombo;
    this.cellCoinFract = 0;
    this.recentCoinGain = null;
    this.keepClearingMode = snapshot.keepClearingMode;
    this.perfectBonusAwarded = snapshot.perfectBonusAwarded;
    this.targetReachedTriggered = snapshot.keepClearingMode;

    this.riotActive = false;
    this.angryMobCount = 0;
    this.overthrowProgress = 0;
    this.riotCalmTimer = 0;
    this.angryMobPositions = [];
    this.hornCooldown = 0;
    this.cabBangTimer = 0;

    this.comboPoints = 0;
    this.comboMultiplier = 1.0;
    this.comboTimer = 0;
    this.lastMilestoneStep = 0;

    this.truckX = THREE.MathUtils.clamp(snapshot.truckX, -180, 180);
    this.truckZ = THREE.MathUtils.clamp(snapshot.truckZ, -180, 180);
    this.truckYaw = snapshot.truckYaw;
    this.yawVel = 0;
    this.velX = 0;
    this.velZ = 0;
    this.hasPrevSweep = false;
    this.heldKeys.clear();
    this.isBoosting = false;
    this.boostWasHeld = false;
    this.boostCharge = snapshot.boostCharge;
    this.miniTurboTimer = 0;
    this.driftCharge = 0;
    this.scoopSnowFill = 0;
    this.truck.boostFlameLeft.visible = false;
    this.truck.boostFlameRight.visible = false;
    this.truck.scoopSnowPile.visible = false;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.truck.root.position.set(this.truckX, 0, this.truckZ);
    this.truck.root.rotation.y = this.truckYaw;
    this.camLookX = this.truckX;
    this.camLookZ = this.truckZ;

    this.scene.background = new THREE.Color(this.shiftConfig.fogHex);
    this.fog.color.set(this.shiftConfig.fogHex);
    this.skyDome.setPalette(this.shiftConfig.skyTopHex, this.shiftConfig.skyHorizonHex);
    this.sunLight.color.set(this.shiftConfig.sunHex);
    this.sunLight.intensity = this.shiftConfig.sunIntensity;

    this.forest.restoreFelledTreeIndices(snapshot.felledTreeIndices);
    this.npcs.resetPositions();
    this.minigames.reset();

    this.pushCallout(`Resumed Shift ${cfg.shiftNumber} · ${Math.floor(this.snowField.getClearedPercent())}% cleared`, 'ice');
    this.emitHud();
    return true;
  }

  public honkHorn(): void {
    if (this.hornCooldown > 0) return;
    this.audio.unlock();
    const hornLvl = this.upgrades.airhorn;
    this.hornMaxCooldown = Math.max(0.95, 3.0 - (hornLvl - 1) * 0.22);
    this.hornCooldown = this.hornMaxCooldown;

    this.audio.playHorn(hornLvl);
    this.bounceVel = Math.max(this.bounceVel, 1.5);

    const blastRadius = 9.0 + (hornLvl - 1) * 2.5;
    const pushPower = 11.5 + (hornLvl - 1) * 2.4;
    const affected = this.npcs.blastHornRepel(
      this.truckX,
      this.truckZ,
      blastRadius,
      pushPower,
      this.riotActive,
    );

    if (this.riotActive) {
      if (affected > 0) {
        this.overthrowProgress = Math.max(0, this.overthrowProgress - (4.5 + hornLvl * 1.9));
        this.riotCalmTimer = Math.max(0.6, this.riotCalmTimer - (0.7 + hornLvl * 0.42));
        this.cameraShake = Math.max(this.cameraShake, 0.28);
        this.pushCallout(`Airhorn Repelled ${affected} Villagers!`, 'ice');
      }
    } else {
      const dogBarked = this.npcs.triggerCheerNear(this.truckX, this.truckZ, 22);
      if (dogBarked) {
        this.audio.playDogBark();
      }
      if (affected > 0) {
        this.pushCallout(`Way Cleared · ${affected} Villagers Stepped Back`, 'ice');
      }
    }
  }

  public setPhase(next: GamePhase): void {
    this.flushPendingSave();
    if (this.hasActiveShift && (next === 'paused' || next === 'shop' || next === 'title')) {
      this.saveActiveShiftSnapshot();
    }
    this.phase = next;
    if (next !== 'playing') {
      this.heldKeys.clear();
      this.isBoosting = false;
      this.audio.updateContinuous(false, 0, false, 0, 0);
    }
    this.emitHud();
  }

  public enableKeepClearing(): void {
    this.keepClearingMode = true;
    this.hasActiveShift = true;
    this.phase = 'playing';
    this.saveActiveShiftSnapshot();
    this.pushCallout('Free Plow · Explore the 380m Valley!', 'gold');
    this.emitHud();
  }

  public syncPlayerState(upgrades: UpgradeLevels, paint: PaintId, coins: number): void {
    this.upgrades = { ...upgrades };
    this.paint = paint;
    this.walletCoins = coins;
    this.truck.applyUpgrades(this.upgrades, this.paint);
    this.bounceVel = 3.2;
    this.emitHud();
  }

  private pushCallout(text: string, tone: 'gold' | 'ice' | 'warn'): void {
    this.calloutSeq++;
    this.lastCallout = { id: this.calloutSeq, text, tone };
    this.calloutClearAt = this.elapsed + 2.4;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.isBoosting = false;
  };

  private handleUnloadPersist = (): void => {
    this.bankActiveCombo();
    this.flushPendingSave();
    this.saveActiveShiftSnapshot();
  };

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      this.flushPendingSave();
      this.saveActiveShiftSnapshot();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.audio.unlock();

    if (e.repeat) return;

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.callbacks.onStartFromTitleShortcut();
      return;
    }

    if (code === 'KeyM') {
      this.callbacks.onToggleMuteShortcut();
      return;
    }

    if (code === 'KeyH' && this.phase === 'playing') {
      this.honkHorn();
      return;
    }

    if (code === 'KeyB' && (this.phase === 'playing' || this.phase === 'shop')) {
      this.callbacks.onToggleShopShortcut();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'shop') {
        this.callbacks.onTogglePauseShortcut();
      }
      return;
    }

    if (this.phase === 'playing') {
      this.heldKeys.add(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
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
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else {
      this.stepSimulation(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.055) {
      this.hudEmitAccum = 0;
      this.flushPendingSave();
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private stepSimulation(dt: number): void {
    this.truck.beaconSpinner.rotation.y += dt * (this.isDrifting ? 10.5 : 5.4);
    const ringMat = this.garageBeaconRing.material as THREE.MeshBasicMaterial;
    ringMat.opacity = 0.55 + Math.sin(this.elapsed * 3.0) * 0.2;

    // Animated village chimney smoke
    this.chimneySmokeAccum += dt;
    if (this.chimneySmokeAccum >= 0.22 && this.chimneyTops.length > 0) {
      this.chimneySmokeAccum = 0;
      const top = this.chimneyTops[Math.floor(Math.random() * this.chimneyTops.length)];
      if (
        this.phase === 'title' ||
        Math.hypot(top.x - this.truckX, top.z - this.truckZ) < 110
      ) {
        this.snowField.spawnChimneySmoke(top);
      }
    }

    // Spring suspension bounce
    const springK = 82;
    const springDamp = 9.5;
    this.bounceVel += (-springK * this.bounceY - springDamp * this.bounceVel) * dt;
    this.bounceY += this.bounceVel * dt;
    this.truck.bodyGroup.position.y = 0.52 + this.bounceY;

    // Animate falling pines across all phases
    this.forest.update(dt);

    // Keep lively village NPCs (66 villagers + 6 skaters + 7 huskies) alive on all screens!
    const currentSpd = Math.hypot(this.velX, this.velZ);
    const npcRes = this.npcs.update(
      dt,
      this.elapsed,
      this.truckX,
      this.truckZ,
      this.velX,
      this.velZ,
      this.phase === 'playing' ? currentSpd : 0,
      this.phase === 'playing',
    );
    this.angryMobCount = npcRes.angryMobCount;
    this.angryMobPositions = npcRes.angryMobPositions;

    if (this.phase !== 'playing') {
      const focusX = this.phase === 'title' ? 0 : this.truckX;
      const focusZ = this.phase === 'title' ? 0 : this.truckZ;
      this.snowField.update(dt, this.elapsed, focusX, focusZ, 0.85);
      return;
    }

    if (this.hornCooldown > 0) {
      this.hornCooldown = Math.max(0, this.hornCooldown - dt);
    }

    if (this.recentCoinGain && this.elapsed > this.recentCoinClearAt) {
      this.recentCoinGain = null;
    }

    // Check if the player accidentally ran over a villager -> triggers Village Uprising!
    if (npcRes.hitCount > 0) {
      this.riotActive = true;
      this.riotCalmTimer = 20.0;
      this.overthrowProgress = Math.min(96, this.overthrowProgress + 8 * npcRes.hitCount);
      this.audio.playVillagerYelp();
      this.cameraShake = Math.max(this.cameraShake, 0.48);
      this.bounceVel = Math.max(this.bounceVel, 2.3);
      for (const pos of npcRes.hitPositions) {
        this.snowField.spawnCelebrationBurst(pos.x, pos.z);
      }
      this.pushCallout('YOU HIT A VILLAGER! HONK (H) & ESCAPE!', 'warn');
    }

    // Angry Mob Overthrow Logic! (10-level Reinforced Cab Armor scaling)
    const armorLvl = this.upgrades.armor;
    const armorResist = 1 + (armorLvl - 1) * 0.26;
    if (this.riotActive) {
      if (npcRes.surroundingCount > 0) {
        this.riotCalmTimer = Math.max(this.riotCalmTimer, 14.0);
        const fillRate = (10.5 + npcRes.surroundingCount * 6.0) / armorResist;
        this.overthrowProgress = Math.min(100, this.overthrowProgress + fillRate * dt);

        // Mob slows and rocks the cab while swarming you
        const mobDrag = Math.exp(-Math.min(3.5, npcRes.surroundingCount * 0.48) * dt);
        this.velX *= mobDrag;
        this.velZ *= mobDrag;
        this.cameraShake = Math.max(this.cameraShake, 0.24);

        this.cabBangTimer -= dt;
        if (this.cabBangTimer <= 0) {
          this.cabBangTimer = 0.32 + Math.random() * 0.16;
          this.audio.playCabBang();
          this.bounceVel = Math.max(this.bounceVel, 1.35);
        }

        if (this.overthrowProgress >= 100) {
          this.overthrowProgress = 100;
          this.pendingSaveCoins = 0;
          this.pendingSaveCells = 0;
          this.pendingSaveTrees = 0;
          this.pendingSaveMinigames = 0;
          this.clearSavedShiftSnapshot();
          this.phase = 'overthrown';
          this.heldKeys.clear();
          this.isBoosting = false;
          this.comboPoints = 0;
          this.comboMultiplier = 1.0;
          this.audio.updateContinuous(false, 0, false, 0, 0);
          this.audio.playOverthrown();
          this.cameraShake = 0.85;
          this.callbacks.onOverthrown();
          this.emitHud();
          return;
        }
      } else {
        this.overthrowProgress = Math.max(0, this.overthrowProgress - 5.4 * dt);
        this.riotCalmTimer = Math.max(0, this.riotCalmTimer - dt);
        if (this.riotCalmTimer <= 0) {
          this.riotActive = false;
          this.overthrowProgress = 0;
          this.npcs.calmAllVillagers();
          this.pushCallout('Village Calmed Down! Watch Crowded Plazas!', 'ice');
        }
      }
    }

    // 1. Read driving inputs & 10-Level Upgrade Curves
    const throttle =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    const steerInput =
      (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft') ? 1 : 0) -
      (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight') ? 1 : 0);
    const handbrake = this.heldKeys.has('Space');
    const wantBoost = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');

    const engineLvl = this.upgrades.engine;
    const tireLvl = this.upgrades.tires;
    const bladeLvl = this.upgrades.blade;
    const spreaderLvl = this.upgrades.spreader;
    const comboLvl = this.upgrades.comboAmp;
    const nitroLvl = this.upgrades.nitroTank;
    const ramBarLvl = this.upgrades.ramBar;
    const tipJarMult = 1 + (this.upgrades.tipJar - 1) * 0.2;

    const maxForwardSpeed = 16.5 + (engineLvl - 1) * 1.95;
    const accelRate = 33 + (engineLvl - 1) * 4.2;
    const bladeHalfWidth = getBladeHalfWidth(bladeLvl);
    const maxComboMult = 4.0 + (comboLvl - 1) * 0.85; // x4.0 (Lv1) -> x11.65 (Lv10)
    this.comboMaxTimer = 2.8 + (comboLvl - 1) * 0.32;

    // Turbo boost + 10-level Cryo Nitrous Tank scaling + drift-release mini-turbo
    if (this.miniTurboTimer > 0) {
      this.miniTurboTimer = Math.max(0, this.miniTurboTimer - dt);
    }

    const boostDrain = 32 / (1 + (nitroLvl - 1) * 0.24);
    const boostRegen = 7.2 + (nitroLvl - 1) * 2.2;
    if (wantBoost && this.boostCharge > 5 && throttle >= 0) {
      if (!this.isBoosting && !this.boostWasHeld) {
        this.audio.playBoostStart();
      }
      this.isBoosting = true;
      this.boostCharge = Math.max(0, this.boostCharge - boostDrain * dt);
    } else {
      this.isBoosting = false;
      this.boostCharge = Math.min(100, this.boostCharge + boostRegen * dt);
    }
    this.boostWasHeld = wantBoost;

    const activeBoostVisual = this.isBoosting || this.miniTurboTimer > 0;
    this.truck.boostFlameLeft.visible = activeBoostVisual && engineLvl >= 2;
    this.truck.boostFlameRight.visible = activeBoostVisual && engineLvl >= 2;
    if (activeBoostVisual) {
      const flicker = 0.8 + Math.sin(this.elapsed * 48) * 0.25;
      this.truck.boostFlameLeft.scale.set(1, flicker, 1);
      this.truck.boostFlameRight.scale.set(1, flicker, 1);
    }

    // Current forward (+Z) and left (+X when yaw=0) unit vectors
    const fx = Math.sin(this.truckYaw);
    const fz = Math.cos(this.truckYaw);
    const lx = Math.cos(this.truckYaw);
    const lz = -Math.sin(this.truckYaw);

    let forwardSpeed = this.velX * fx + this.velZ * fz;
    let lateralSpeed = this.velX * lx + this.velZ * lz;
    const totalSpeed = Math.hypot(this.velX, this.velZ);

    // Smooth angular velocity steering (crisp, predictable, zero twitchiness)
    const speedRatio = THREE.MathUtils.clamp(totalSpeed / 3.8, 0, 1);
    const reverseSign = forwardSpeed < -0.6 ? -1 : 1;
    const maxYawRate = (handbrake ? 3.15 : 2.55) + (tireLvl - 1) * 0.09;
    const targetYawVel =
      totalSpeed > 0.25 ? steerInput * maxYawRate * (0.35 + 0.65 * speedRatio) * reverseSign : 0;
    this.yawVel = THREE.MathUtils.damp(this.yawVel, targetYawVel, handbrake ? 9.5 : 14, dt);
    this.truckYaw += this.yawVel * dt;

    // Re-project existing world velocity onto new heading (natural inertia creates drift slip!)
    const nfx = Math.sin(this.truckYaw);
    const nfz = Math.cos(this.truckYaw);
    const nlx = Math.cos(this.truckYaw);
    const nlz = -Math.sin(this.truckYaw);
    forwardSpeed = this.velX * nfx + this.velZ * nfz;
    lateralSpeed = this.velX * nlx + this.velZ * nlz;

    // Gentle snow drag
    const underDepth = this.snowField.getDepthAt(this.truckX, this.truckZ);
    const snowDrag = underDepth > 0.25 ? Math.max(0.02, 0.14 - (tireLvl - 1) * 0.013) : 0.02;

    const boostMult = this.isBoosting ? 1.4 : this.miniTurboTimer > 0 ? 1.28 : 1.0;
    const effectiveMaxSpeed = maxForwardSpeed * boostMult;

    if (throttle > 0) {
      forwardSpeed += accelRate * boostMult * dt;
    } else if (throttle < 0) {
      if (forwardSpeed > 0.8) {
        forwardSpeed = Math.max(0, forwardSpeed - 38 * dt);
      } else {
        forwardSpeed -= 18 * dt;
      }
    } else {
      forwardSpeed *= Math.exp(-3.2 * dt);
    }

    if (this.miniTurboTimer > 0 && throttle >= 0) {
      forwardSpeed = Math.max(forwardSpeed, maxForwardSpeed * 1.18);
    }

    forwardSpeed *= Math.exp(-snowDrag * 1.8 * dt);
    forwardSpeed = THREE.MathUtils.clamp(forwardSpeed, -9.5, effectiveMaxSpeed);

    // Silky arcade lateral grip
    const lateralGrip = handbrake
      ? 1.9 + (tireLvl - 1) * 0.09
      : 8.2 + (tireLvl - 1) * 0.36;
    lateralSpeed *= Math.exp(-lateralGrip * dt);

    const maxLat = Math.max(4.5, Math.abs(forwardSpeed) * 0.72);
    lateralSpeed = THREE.MathUtils.clamp(lateralSpeed, -maxLat, maxLat);

    this.velX = nfx * forwardSpeed + nlx * lateralSpeed;
    this.velZ = nfz * forwardSpeed + nlz * lateralSpeed;

    // Drift detection + Drift-Release Mini-Turbo charge!
    const slipRad =
      totalSpeed > 4.0
        ? Math.atan2(Math.abs(lateralSpeed), Math.max(2.5, Math.abs(forwardSpeed)))
        : 0;
    this.driftAngleDeg = Math.round(THREE.MathUtils.radToDeg(slipRad));
    this.isDrifting =
      (handbrake && totalSpeed > 4.8 && Math.abs(steerInput) > 0.05) || this.driftAngleDeg >= 15;

    if (this.isDrifting) {
      this.driftCharge = Math.min(1.0, this.driftCharge + dt * 0.85);
      this.boostCharge = Math.min(100, this.boostCharge + 18 * dt);
    } else {
      if (this.wasHandbraking && !handbrake && this.driftCharge >= 0.72 && forwardSpeed > 4.5) {
        this.miniTurboTimer = 0.95;
        this.audio.playMiniTurbo();
        this.bounceVel = Math.max(this.bounceVel, 1.5);
        this.pushCallout('Drift Mini-Turbo!', 'ice');
      }
      this.driftCharge = Math.max(0, this.driftCharge - dt * 2.2);
    }
    this.wasHandbraking = handbrake;

    this.driftIntensity = THREE.MathUtils.damp(
      this.driftIntensity,
      this.isDrifting ? THREE.MathUtils.clamp(this.driftAngleDeg / 38 + 0.25, 0.25, 1.0) : 0,
      9,
      dt,
    );

    // Integrate position & run exact 1:1 visual dual-circle collision resolution
    const nextX = this.truckX + this.velX * dt;
    const nextZ = this.truckZ + this.velZ * dt;
    this.resolveExactCollisions(nextX, nextZ, nfx, nfz);

    // Stamp continuous tire tracks behind rear wheels
    if (totalSpeed > 1.5) {
      this.snowField.stampTireTracks(
        this.truckX,
        this.truckZ,
        this.truckYaw,
        nlx,
        nlz,
        nfx,
        nfz,
        this.isDrifting,
      );
    }

    // 2. Sweep the Snowplow Blade continuously from previous frame pose (pos + yaw) to current pose + chassis footprint!
    const bladeFwd = bladeLvl >= 2 ? 2.66 : 2.59;
    const bladeX = this.truckX + nfx * bladeFwd;
    const bladeZ = this.truckZ + nfz * bladeFwd;
    const prevBX = this.hasPrevSweep ? this.prevBladeX : bladeX;
    const prevBZ = this.hasPrevSweep ? this.prevBladeZ : bladeZ;
    const prevTX = this.hasPrevSweep ? this.prevTruckX : this.truckX;
    const prevTZ = this.hasPrevSweep ? this.prevTruckZ : this.truckZ;
    const prevYaw = this.hasPrevSweep ? this.prevTruckYaw : this.truckYaw;
    const pfx = Math.sin(prevYaw);
    const pfz = Math.cos(prevYaw);
    const plx = Math.cos(prevYaw);
    const plz = -Math.sin(prevYaw);
    const sweep = this.snowField.plowSweep(
      bladeX,
      bladeZ,
      prevBX,
      prevBZ,
      this.truckX,
      this.truckZ,
      nlx,
      nlz,
      bladeHalfWidth,
      nfx,
      nfz,
      totalSpeed,
      this.isDrifting,
      prevTX,
      prevTZ,
      plx,
      plz,
      pfx,
      pfz,
    );
    this.prevBladeX = bladeX;
    this.prevBladeZ = bladeZ;
    this.prevTruckX = this.truckX;
    this.prevTruckZ = this.truckZ;
    this.prevTruckYaw = this.truckYaw;
    this.hasPrevSweep = true;

    // Destructible alpine pine trees at both plow blade & truck chassis -> INSTANT Timber Snow Coins!
    const treeBladeHit = this.forest.checkTruckImpact(
      bladeX,
      bladeZ,
      this.velX,
      this.velZ,
      bladeHalfWidth * 0.68 + 0.52,
      ramBarLvl,
    );
    const treeBodyHit = this.forest.checkTruckImpact(
      this.truckX,
      this.truckZ,
      this.velX,
      this.velZ,
      1.12,
      ramBarLvl,
    );
    const allFelled = [...treeBladeHit.felled, ...treeBodyHit.felled];
    if (allFelled.length > 0) {
      const retain = Math.min(treeBladeHit.speedRetention, treeBodyHit.speedRetention);
      this.velX *= retain;
      this.velZ *= retain;
      this.audio.playTreeSnap();
      this.cameraShake = Math.max(this.cameraShake, 0.34);
      this.bounceVel = Math.max(this.bounceVel, 2.2);
      this.treesFelledShift += allFelled.length;
      for (const ft of allFelled) {
        this.snowField.spawnTreeFellBurst(ft.x, ft.z, ft.scale);
      }
      const timberCoins = Math.round(allFelled.length * 8 * tipJarMult);
      this.creditLiveCoins(timberCoins, 'timber', 0, allFelled.length, false);
      this.comboPoints += timberCoins;
      this.comboTimer = this.comboMaxTimer;
      this.pushCallout(
        allFelled.length > 1
          ? `TIMBER!! ${allFelled.length} Pines · +${timberCoins} SC`
          : `TIMBER! +${timberCoins} SC`,
        'gold',
      );
    }

    // Animate rolling snow mound inside the curved front plow scoop
    const targetScoop = sweep.snowVolume > 0.25 ? Math.min(1, 0.45 + sweep.snowVolume * 0.25) : 0;
    this.scoopSnowFill = THREE.MathUtils.damp(this.scoopSnowFill, targetScoop, 6, dt);
    this.truck.scoopSnowPile.visible = this.scoopSnowFill > 0.08;
    if (this.truck.scoopSnowPile.visible) {
      const bladeScaleX = 1 + (bladeLvl - 1) * 0.135;
      this.truck.scoopSnowPile.scale.set(
        2.3 * bladeScaleX * (0.65 + this.scoopSnowFill * 0.35),
        0.72 * this.scoopSnowFill,
        0.85 * this.scoopSnowFill,
      );
    }

    // Secondary Salt Spreader melt behind truck (Lv 2..10)
    let saltCleared = 0;
    if (spreaderLvl >= 2 && totalSpeed > 1.0) {
      this.truck.spreaderDisc.rotation.y += dt * 14;
      const rearX = this.truckX - nfx * 2.3;
      const rearZ = this.truckZ - nfz * 2.3;
      const meltRadius = 0.9 + (spreaderLvl - 2) * 0.48;
      saltCleared = this.snowField.saltMelt(rearX, rearZ, meltRadius).newlyCleared;
    }

    // Smashable 3D Snowdrifts & Golden Stars (continuous swept segment + chassis hit check)
    const driftHits = this.snowField.checkDrifts(
      bladeX,
      bladeZ,
      prevBX,
      prevBZ,
      this.truckX,
      this.truckZ,
      bladeHalfWidth,
      prevTX,
      prevTZ,
    );

    // 3. Step Graceful In-World Minigames (Instant Live Coins on Gates & Completions!)
    const mg = this.minigames.update(
      dt,
      this.elapsed,
      this.truckX,
      this.truckZ,
      bladeX,
      bladeZ,
      bladeHalfWidth,
      this.isDrifting,
    );

    if (mg.carryingCocoa) {
      this.cocoaSteamAccum += dt;
      if (this.cocoaSteamAccum >= 0.08) {
        this.cocoaSteamAccum = 0;
        this.snowField.spawnCocoaSteam(this.truckX - nfx * 1.1, this.truckZ - nfz * 1.1);
      }
    }
    if (mg.cocoaPickedUp) {
      this.audio.playGateChime(2);
      this.bounceVel = 2.0;
      this.pushCallout('Hot Cider Loaded! Rush to drop-off!', 'gold');
    }
    if (mg.gatePassed) {
      this.audio.playGateChime(mg.gatePassed.gateIndex);
      const gateCoins = Math.round(mg.gatePassed.bonusCoins * tipJarMult);
      this.creditLiveCoins(gateCoins, 'favor');
      this.comboPoints += gateCoins;
      this.comboTimer = this.comboMaxTimer;
      if (mg.gatePassed.driftedThrough) {
        this.comboMultiplier = Math.min(maxComboMult, this.comboMultiplier + 0.45);
        this.pushCallout(`Drift Gate! +${gateCoins} SC`, 'gold');
      }
    }
    if (mg.completed) {
      const c = mg.completed;
      const scaledCoins = Math.round(c.coins * tipJarMult);
      this.creditLiveCoins(scaledCoins, 'favor', 0, 0, true);
      this.timeRemaining += c.bonusTime;
      if (c.fullBoost) this.boostCharge = 100;
      this.audio.playShiftComplete();
      this.snowField.spawnCelebrationBurst(c.x, c.z);
      this.npcs.triggerCheerNear(c.x, c.z, 26);
      this.pushCallout(`${c.title} +${scaledCoins} SC · +${c.bonusTime}s`, 'gold');
    }

    // 4. Instant Automatic Snow Coin Crediting + Drift Combo Bonus Builder!
    const totalClearedRoad = sweep.newlyCleared + saltCleared;
    const totalClearedSnow = totalClearedRoad + sweep.newlyClearedOffroad;
    if (totalClearedSnow > 0 || driftHits.normalHits > 0 || driftHits.goldenHits > 0) {
      const driftWeight = this.isDrifting ? 1.5 : 1.0;
      let instantSnowCoins = 0;

      if (totalClearedSnow > 0) {
        // Road cells pay 0.44 SC and off-road snow banks pay 0.215 SC (calibrated for 320x320 grid density)
        const rawSnowPay =
          (totalClearedRoad * 0.44 + sweep.newlyClearedOffroad * 0.215) * tipJarMult;
        this.cellCoinFract += rawSnowPay;
        instantSnowCoins = Math.floor(this.cellCoinFract);
        this.cellCoinFract -= instantSnowCoins;
        this.creditLiveCoins(instantSnowCoins, 'snow', totalClearedSnow);
      }

      const normalDriftCoins =
        driftHits.normalHits > 0 ? Math.round(driftHits.normalHits * 24 * tipJarMult) : 0;
      if (normalDriftCoins > 0) {
        this.creditLiveCoins(normalDriftCoins, 'drift');
      }

      const goldenStarCoins =
        driftHits.goldenHits > 0 ? Math.round(driftHits.goldenHits * 72 * tipJarMult) : 0;
      if (goldenStarCoins > 0) {
        this.creditLiveCoins(goldenStarCoins, 'star');
      }

      // Accumulate active chain base for the extra Drift Combo Bonus payout when banking!
      const cellBase =
        (totalClearedRoad * 0.44 + sweep.newlyClearedOffroad * 0.215) * driftWeight * tipJarMult;
      this.comboPoints += cellBase + normalDriftCoins + goldenStarCoins;
      this.comboTimer = this.comboMaxTimer;

      this.boostCharge = Math.min(
        100,
        this.boostCharge +
          totalClearedRoad * 0.17 +
          sweep.newlyClearedOffroad * 0.08 +
          driftHits.normalHits * 11 +
          driftHits.goldenHits * 24,
      );

      const rampRate = (this.isDrifting ? 0.08 : 0.022) * (1 + (comboLvl - 1) * 0.14);
      const comboCells = totalClearedRoad * 0.38 + sweep.newlyClearedOffroad * 0.18;
      this.comboMultiplier = Math.min(
        maxComboMult,
        this.comboMultiplier +
          comboCells * rampRate +
          driftHits.normalHits * 0.25 +
          driftHits.goldenHits * 0.55,
      );

      const milestone = Math.floor((this.comboMultiplier - 1.0) * 2);
      if (milestone > this.lastMilestoneStep && milestone > 0) {
        this.lastMilestoneStep = milestone;
        this.audio.playComboTick(milestone - 1);
      }

      if (driftHits.goldenHits > 0) {
        this.audio.playDriftBurst(true);
        this.bounceVel = 2.6;
        this.cameraShake = Math.max(this.cameraShake, 0.32);
        this.pushCallout(`Golden Snow Star! +${goldenStarCoins} SC`, 'gold');
      } else if (driftHits.normalHits > 0) {
        this.audio.playDriftBurst(false);
        this.bounceVel = 1.7;
        this.cameraShake = Math.max(this.cameraShake, 0.2);
      }
    }

    if (this.comboPoints > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.bankActiveCombo();
      }
    }

    // 5. Visual Truck Animation
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerInput * 0.44, 13, dt);
    this.truck.wheelPivots[0].rotation.y = this.steerAngle;
    this.truck.wheelPivots[1].rotation.y = this.steerAngle;

    this.wheelSpin += (forwardSpeed / 0.48) * dt;
    for (const w of this.truck.wheelMeshes) {
      w.rotation.x = this.wheelSpin;
    }

    const targetRoll = -steerInput * Math.min(1, totalSpeed / 12) * (this.isDrifting ? 0.16 : 0.08);
    const targetPitch = -throttle * 0.045 - (activeBoostVisual ? 0.04 : 0);
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 9, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 9, dt);
    this.truck.bodyGroup.rotation.z = this.bodyRoll;
    this.truck.bodyGroup.rotation.x = this.bodyPitch;

    this.truck.plowGroup.position.y =
      0.05 + (sweep.snowVolume > 0.2 ? Math.sin(this.elapsed * 55) * 0.025 : 0);
    this.truck.tailLightMat.emissiveIntensity = throttle < 0 || handbrake ? 2.5 : 0.75;

    this.truck.root.position.set(this.truckX, 0, this.truckZ);
    this.truck.root.rotation.y = this.truckYaw;

    // 6. Continuous Web Audio Modulation
    const speedNorm = THREE.MathUtils.clamp(totalSpeed / maxForwardSpeed, 0, 1);
    const snowAudioRate = THREE.MathUtils.clamp(sweep.snowVolume * 0.31, 0, 1);
    this.audio.updateContinuous(
      true,
      speedNorm,
      activeBoostVisual,
      snowAudioRate,
      this.driftIntensity,
    );

    // 7. Update Snow Field & Particles
    const sfScale = 0.85 + this.shiftConfig.snowfallRate * 18;
    this.snowField.update(dt, this.elapsed, this.truckX, this.truckZ, sfScale);

    // 8. Shift Progress & Timer Check
    const clearedPct = this.snowField.getClearedPercent();
    if (!this.keepClearingMode) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);

      if (clearedPct >= this.shiftConfig.targetPercent && !this.targetReachedTriggered) {
        this.targetReachedTriggered = true;
        this.bankActiveCombo();
        this.flushPendingSave();
        this.clearSavedShiftSnapshot();
        const timeBonus = Math.round(this.timeRemaining * 1.15 * tipJarMult);
        const totalBonus = Math.round(this.shiftConfig.bonusCoins * tipJarMult) + timeBonus;
        this.shiftCoinsEarned += totalBonus;
        this.walletCoins += totalBonus;
        this.audio.playShiftComplete();
        this.audio.updateContinuous(false, 0, false, 0, 0);
        this.npcs.calmAllVillagers();
        this.riotActive = false;
        this.overthrowProgress = 0;
        this.npcs.triggerCheerNear(this.truckX, this.truckZ, 65);
        this.phase = 'shiftComplete';
        this.callbacks.onShiftCompleted(this.shiftConfig.shiftNumber, totalBonus, clearedPct >= 98);
        this.emitHud();
        return;
      }

      if (this.timeRemaining <= 0 && !this.targetReachedTriggered) {
        this.bankActiveCombo();
        this.flushPendingSave();
        this.clearSavedShiftSnapshot();
        this.audio.updateContinuous(false, 0, false, 0, 0);
        this.phase = 'timeUp';
        this.emitHud();
        return;
      }
    } else if (clearedPct >= 98.5 && !this.perfectBonusAwarded) {
      this.perfectBonusAwarded = true;
      const bonus = Math.round(220 * tipJarMult);
      this.creditLiveCoins(bonus, 'bonus');
      this.flushPendingSave();
      this.saveActiveShiftSnapshot();
      this.audio.playShiftComplete();
      this.pushCallout(`100% Valley Spotless! +${bonus} SC`, 'gold');
    }

    // Periodic localStorage auto-save for the in-progress shift every 2.5s
    this.shiftAutoSaveAccum += dt;
    if (this.shiftAutoSaveAccum >= 2.5) {
      this.shiftAutoSaveAccum = 0;
      this.saveActiveShiftSnapshot();
    }

    if (this.lastCallout && this.elapsed > this.calloutClearAt) {
      this.lastCallout = null;
    }
  }

  /**
   * Banks the extra Drift Combo Bonus payout on top of already-credited instant Snow Coins!
   */
  private bankActiveCombo(): void {
    if (this.comboPoints <= 0) return;
    const mult = this.comboMultiplier;
    const totalChainValue = Math.round(this.comboPoints * mult);
    const bonusPayout = Math.round(this.comboPoints * Math.max(0, mult - 1.0));

    if (totalChainValue > this.bestShiftCombo) {
      this.bestShiftCombo = totalChainValue;
    }

    if (bonusPayout > 0) {
      this.creditLiveCoins(bonusPayout, 'bonus');
      if (bonusPayout >= 35 && mult >= 1.35) {
        this.audio.playComboBank(mult);
        this.pushCallout(`+${bonusPayout} SC · ${mult.toFixed(1)}× Drift Bonus!`, 'gold');
      }
    }

    this.comboPoints = 0;
    this.comboMultiplier = 1.0;
    this.comboTimer = 0;
    this.lastMilestoneStep = 0;
  }

  /**
   * Spatially-indexed exact 1:1 visual-to-physics dual-circle chassis collision solver:
   * - Visible wooden perimeter fence (FENCE_BOUND = 186m)
   * - Exact oriented building OBBs (64 chalets, 6 market stalls, Theater, Clocktower, Garage)
   * - Exact circles (Town Square planter, Park Gazebo, Archway piers, Street lamps)
   * - Scenic Skating Pond gentle stone bank rim
   */
  private resolveExactCollisions(nextX: number, nextZ: number, fx: number, fz: number): void {
    let x = nextX;
    let z = nextZ;
    let maxImpact = 0;

    const spineOffset = 1.05;
    const r = 0.94;
    const fenceLimit = FENCE_BOUND - 0.14 - r;

    for (let pass = 0; pass < 2; pass++) {
      for (const sign of [1, -1]) {
        const cx = x + fx * spineOffset * sign;
        const cz = z + fz * spineOffset * sign;
        let pushX = 0;
        let pushZ = 0;

        // 1. Visible wooden split-rail perimeter fence
        if (cx < -fenceLimit) {
          pushX += -fenceLimit - cx;
          if (this.velX < 0) {
            maxImpact = Math.max(maxImpact, -this.velX);
            this.velX = 0;
          }
        } else if (cx > fenceLimit) {
          pushX += fenceLimit - cx;
          if (this.velX > 0) {
            maxImpact = Math.max(maxImpact, this.velX);
            this.velX = 0;
          }
        }
        if (cz < -fenceLimit) {
          pushZ += -fenceLimit - cz;
          if (this.velZ < 0) {
            maxImpact = Math.max(maxImpact, -this.velZ);
            this.velZ = 0;
          }
        } else if (cz > fenceLimit) {
          pushZ += fenceLimit - cz;
          if (this.velZ > 0) {
            maxImpact = Math.max(maxImpact, this.velZ);
            this.velZ = 0;
          }
        }

        const bx = Math.floor(cx / COLLIDER_BUCKET_SIZE);
        const bz = Math.floor(cz / COLLIDER_BUCKET_SIZE);
        const stamp = ++this.visitSeq;

        // 2. Exact Oriented Bounding Boxes (spatially bucketed O(1))
        for (let dzB = -1; dzB <= 1; dzB++) {
          for (let dxB = -1; dxB <= 1; dxB++) {
            const list = this.obbBuckets.get(`${bx + dxB},${bz + dzB}`);
            if (!list) continue;
            for (let k = 0; k < list.length; k++) {
              const idx = list[k];
              if (this.obbVisitStamp[idx] === stamp) continue;
              this.obbVisitStamp[idx] = stamp;
              const b = this.obbColliders[idx];

              const dx = cx + pushX - b.x;
              const dz = cz + pushZ - b.z;
              const lx = dx * b.cos - dz * b.sin;
              const lz = dx * b.sin + dz * b.cos;

              const clampedX = THREE.MathUtils.clamp(lx, -b.halfW, b.halfW);
              const clampedZ = THREE.MathUtils.clamp(lz, -b.halfD, b.halfD);

              const diffX = lx - clampedX;
              const diffZ = lz - clampedZ;
              const distSq = diffX * diffX + diffZ * diffZ;

              if (distSq < r * r) {
                let localNx = 0;
                let localNz = 0;
                let pen = 0;

                if (distSq > 0.00001) {
                  const dist = Math.sqrt(distSq);
                  localNx = diffX / dist;
                  localNz = diffZ / dist;
                  pen = r - dist;
                } else {
                  const overlapX = b.halfW - Math.abs(lx);
                  const overlapZ = b.halfD - Math.abs(lz);
                  if (overlapX < overlapZ) {
                    localNx = lx >= 0 ? 1 : -1;
                    pen = overlapX + r;
                  } else {
                    localNz = lz >= 0 ? 1 : -1;
                    pen = overlapZ + r;
                  }
                }

                const wnx = localNx * b.cos + localNz * b.sin;
                const wnz = -localNx * b.sin + localNz * b.cos;

                pushX += wnx * pen;
                pushZ += wnz * pen;

                const vn = this.velX * wnx + this.velZ * wnz;
                if (vn < 0) {
                  maxImpact = Math.max(maxImpact, -vn);
                  this.velX -= wnx * vn * 1.08;
                  this.velZ -= wnz * vn * 1.08;
                  this.velX *= 0.96;
                  this.velZ *= 0.96;
                }
              }
            }
          }
        }

        // 3. Exact Circles (spatially bucketed O(1))
        for (let dzB = -1; dzB <= 1; dzB++) {
          for (let dxB = -1; dxB <= 1; dxB++) {
            const list = this.circleBuckets.get(`${bx + dxB},${bz + dzB}`);
            if (!list) continue;
            for (let k = 0; k < list.length; k++) {
              const idx = list[k];
              if (this.circleVisitStamp[idx] === stamp) continue;
              this.circleVisitStamp[idx] = stamp;
              const c = this.circleColliders[idx];

              const dx = cx + pushX - c.x;
              const dz = cz + pushZ - c.z;
              const minD = r + c.radius;
              const distSq = dx * dx + dz * dz;
              if (distSq < minD * minD) {
                const dist = Math.sqrt(distSq) || 0.001;
                const nx = dx / dist;
                const nz = dz / dist;
                const pen = minD - dist;
                pushX += nx * pen;
                pushZ += nz * pen;

                const vn = this.velX * nx + this.velZ * nz;
                if (vn < 0) {
                  if (c.radius > 0.6) maxImpact = Math.max(maxImpact, -vn);
                  this.velX -= nx * vn * 1.1;
                  this.velZ -= nz * vn * 1.1;
                }
              }
            }
          }
        }

        // 4. Scenic Frozen Skating Pond gentle stone bank rim
        const pdx = cx + pushX - SKATING_POND.x;
        const pdz = cz + pushZ - SKATING_POND.z;
        const rx = SKATING_POND.radiusX + r;
        const rz = SKATING_POND.radiusZ + r;
        const ellip = (pdx * pdx) / (rx * rx) + (pdz * pdz) / (rz * rz);
        if (ellip < 1.0 && ellip > 0.0001) {
          const scale = 1 / Math.sqrt(ellip);
          const targetX = SKATING_POND.x + pdx * scale;
          const targetZ = SKATING_POND.z + pdz * scale;
          pushX += targetX - (cx + pushX);
          pushZ += targetZ - (cz + pushZ);
          const len = Math.hypot(pdx, pdz) || 1;
          const nx = pdx / len;
          const nz = pdz / len;
          const vn = this.velX * nx + this.velZ * nz;
          if (vn < 0) {
            this.velX -= nx * vn * 1.05;
            this.velZ -= nz * vn * 1.05;
          }
        }

        x += pushX;
        z += pushZ;
      }
    }

    if (maxImpact > 8.5) {
      this.audio.playBump(Math.min(1, maxImpact / 14));
      this.cameraShake = Math.max(this.cameraShake, 0.42);
      this.hitstopTimer = 0.036;
      this.bounceVel = 2.0;
      if (this.comboPoints >= 45 && maxImpact > 11.5 && this.upgrades.armor < 3) {
        this.pushCallout('Hard Bonk! Drift Bonus Reset', 'warn');
        this.comboPoints = 0;
        this.comboMultiplier = 1.0;
        this.comboTimer = 0;
        this.lastMilestoneStep = 0;
      }
    }

    this.truckX = x;
    this.truckZ = z;
  }

  private updateCamera(dt: number): void {
    const dampK = 6.2;
    if (this.phase === 'title') {
      this.titleOrbitAngle += dt * 0.11;
      const rad = 68;
      this.camera.position.set(
        Math.cos(this.titleOrbitAngle) * rad,
        46,
        Math.sin(this.titleOrbitAngle) * rad,
      );
      this.camera.lookAt(0, 2.0, -4);
      this.currentZoom = THREE.MathUtils.damp(this.currentZoom, 0.78, 3, dt);
      this.camera.zoom = this.currentZoom;
      this.camera.updateProjectionMatrix();
      this.sunLight.target.position.set(0, 0, 0);
      this.sunLight.position.set(44, 60, 30);
      return;
    }

    const lookAheadScale = this.phase === 'shop' ? 0 : 0.28;
    const targetX = this.truckX + this.velX * lookAheadScale;
    const targetZ = this.truckZ + this.velZ * lookAheadScale;

    this.camLookX = THREE.MathUtils.damp(this.camLookX, targetX, dampK, dt);
    this.camLookZ = THREE.MathUtils.damp(this.camLookZ, targetZ, dampK, dt);

    // Keep crisp sun shadow frustum centered around the truck across the entire 380m valley!
    this.sunLight.target.position.set(this.camLookX, 0, this.camLookZ);
    this.sunLight.position.set(this.camLookX + 44, 60, this.camLookZ + 30);

    const desiredZoom =
      this.phase === 'shop'
        ? 1.85
        : this.isBoosting || this.miniTurboTimer > 0
        ? 0.92
        : this.isDrifting
        ? 0.96
        : 1.03;
    this.currentZoom = THREE.MathUtils.damp(this.currentZoom, desiredZoom, 4.8, dt);
    this.camera.zoom = this.currentZoom;
    this.camera.updateProjectionMatrix();

    let shakeX = 0;
    let shakeZ = 0;
    if (this.cameraShake > 0.005) {
      shakeX = (Math.random() - 0.5) * this.cameraShake * 1.4;
      shakeZ = (Math.random() - 0.5) * this.cameraShake * 1.4;
      this.cameraShake *= Math.exp(-11 * dt);
    } else {
      this.cameraShake = 0;
    }

    const offsetX = this.phase === 'shop' ? 18 : 32;
    const offsetY = this.phase === 'shop' ? 17 : 33;
    const offsetZ = this.phase === 'shop' ? 18 : 32;

    _camTarget.set(this.camLookX + shakeX, 0.8, this.camLookZ + shakeZ);
    _camDesired.set(_camTarget.x + offsetX, offsetY, _camTarget.z + offsetZ);
    this.camera.position.lerp(_camDesired, 1 - Math.exp(-8.5 * dt));
    this.camera.lookAt(_camTarget);
  }

  private emitHud(): void {
    const speedKmh = Math.round(Math.hypot(this.velX, this.velZ) * 3.1);
    const nearGarage =
      Math.hypot(this.truckX - GARAGE_PAD.x, this.truckZ - GARAGE_PAD.z) <= GARAGE_PAD.radius + 1.4;
    const district = getDistrictAt(this.truckX, this.truckZ);
    const driftBonusPreview = Math.round(
      this.comboPoints * Math.max(0, this.comboMultiplier - 1.0),
    );

    this.callbacks.onHudUpdate({
      phase: this.phase,
      shiftNumber: this.shiftConfig.shiftNumber,
      shiftTitle: this.shiftConfig.title,
      clearedPercent: this.snowField.getClearedPercent(),
      targetPercent: this.shiftConfig.targetPercent,
      timeRemaining: this.timeRemaining,
      coins: this.walletCoins,
      shiftCoinsEarned: this.shiftCoinsEarned,
      recentCoinGain: this.recentCoinGain,
      treesFelledShift: this.treesFelledShift,
      speedKmh,
      boostCharge: this.boostCharge,
      isBoosting: this.isBoosting || this.miniTurboTimer > 0,
      isDrifting: this.isDrifting,
      driftAngleDeg: this.driftAngleDeg,
      driftChargeRatio: this.driftCharge,
      comboPoints: Math.round(this.comboPoints),
      comboMultiplier: this.comboMultiplier,
      driftBonusPreview,
      comboTimerRatio: this.comboMaxTimer > 0 ? Math.max(0, this.comboTimer / this.comboMaxTimer) : 0,
      bestShiftCombo: this.bestShiftCombo,
      nearGarage,
      districtId: district.id,
      districtName: district.name,
      truckX: this.truckX,
      truckZ: this.truckZ,
      truckYaw: this.truckYaw,
      riotActive: this.riotActive,
      angryMobCount: this.angryMobCount,
      overthrowProgress: this.overthrowProgress,
      riotCalmTimer: this.riotCalmTimer,
      hornCooldownRatio:
        this.hornMaxCooldown > 0 ? Math.max(0, this.hornCooldown / this.hornMaxCooldown) : 0,
      angryMobPositions: this.angryMobPositions,
      activeMinigame: this.phase === 'playing' ? this.minigames.getHudState() : null,
      lastCallout: this.lastCallout,
      perfectBonusAwarded: this.perfectBonusAwarded,
    });
  }

  public dispose(): void {
    this.flushPendingSave();
    this.saveActiveShiftSnapshot();
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pagehide', this.handleUnloadPersist);
    window.removeEventListener('beforeunload', this.handleUnloadPersist);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.audio.dispose();
    this.snowField.dispose();
    this.forest.dispose();
    this.minigames.dispose();
    this.textures.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
