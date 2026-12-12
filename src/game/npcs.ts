import * as THREE from 'three';
import { FENCE_BOUND, SKATING_POND } from './townLayout';

export interface NpcUpdateResult {
  hitCount: number;
  hitPositions: Array<{ x: number; z: number }>;
  surroundingCount: number;
  angryMobCount: number;
  angryMobPositions: Array<[number, number]>;
}

interface VillagerAgent {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  angryProp: THREE.Group;
  alertMarker: THREE.Group;
  waypoints: Array<[number, number]>;
  wpIdx: number;
  pauseTimer: number;
  isReunionSpot: boolean;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  chaseSpeed: number;
  phase: number;
  cheerTimer: number;
  angry: boolean;
  hitCooldown: number;
  tumbleTimer: number;
  stunTimer: number;
  knockVx: number;
  knockVz: number;
  slotAngle: number;
}

interface SkaterAgent {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  t: number;
  speed: number;
  radiusScale: number;
  figEight: boolean;
}

interface DogAgent {
  group: THREE.Group;
  tail: THREE.Mesh;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  hopTimer: number;
}

const COAT_COLORS = [
  0xc43b2b,
  0x265e94,
  0x2a6c4e,
  0xd48322,
  0x7b3f61,
  0x3b6e8c,
  0x8f4c32,
  0x4f4678,
];
const SCARF_COLORS = [0xf5c451, 0xf7f1e3, 0xd9483b, 0x6ec5e9, 0x9be0a8];

// Shared geometries & materials for ultra-fast rendering of 70+ lively NPCs
const SHARED_BOOT_GEO = new THREE.BoxGeometry(0.18, 0.24, 0.26);
const SHARED_COAT_GEO = new THREE.CylinderGeometry(0.24, 0.34, 0.78, 8);
const SHARED_SCARF_GEO = new THREE.TorusGeometry(0.22, 0.07, 6, 10);
const SHARED_HEAD_GEO = new THREE.SphereGeometry(0.22, 9, 7);
const SHARED_BEANIE_GEO = new THREE.SphereGeometry(0.23, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
const SHARED_POM_GEO = new THREE.SphereGeometry(0.08, 6, 6);
const SHARED_ARM_GEO = new THREE.CapsuleGeometry(0.075, 0.34, 4, 6);
SHARED_ARM_GEO.translate(0, -0.18, 0);
const SHARED_HANDLE_GEO = new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6);
const SHARED_CROSS_GEO = new THREE.BoxGeometry(0.42, 0.06, 0.06);
const SHARED_PRONG_GEO = new THREE.BoxGeometry(0.045, 0.34, 0.045);
const SHARED_SCOOP_GEO = new THREE.BoxGeometry(0.42, 0.4, 0.07);
const SHARED_ALERT_BAR_GEO = new THREE.BoxGeometry(0.14, 0.44, 0.14);
const SHARED_ALERT_DOT_GEO = new THREE.BoxGeometry(0.14, 0.14, 0.14);

const SHARED_SKIN_MAT = new THREE.MeshStandardMaterial({ color: 0xf2c9a6, roughness: 0.72 });
const SHARED_BOOT_MAT = new THREE.MeshStandardMaterial({ color: 0x2b221e, roughness: 0.88 });
const SHARED_POM_MAT = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.9 });
const SHARED_WOOD_MAT = new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.85 });
const SHARED_IRON_MAT = new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.4, metalness: 0.72 });
const SHARED_SHOVEL_MAT = new THREE.MeshStandardMaterial({ color: 0xc43b2b, roughness: 0.42, metalness: 0.45 });
const SHARED_ALERT_MAT = new THREE.MeshBasicMaterial({ color: 0xef233c });
const SHARED_COAT_MATS = COAT_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
const SHARED_SCARF_MATS = SCARF_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));

function buildVillagerMesh(coatIdx: number, scarfIdx: number, hasPitchfork: boolean): {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  angryProp: THREE.Group;
  alertMarker: THREE.Group;
} {
  const group = new THREE.Group();
  const coatMat = SHARED_COAT_MATS[coatIdx % SHARED_COAT_MATS.length];
  const scarfMat = SHARED_SCARF_MATS[scarfIdx % SHARED_SCARF_MATS.length];

  for (const s of [-0.14, 0.14]) {
    const boot = new THREE.Mesh(SHARED_BOOT_GEO, SHARED_BOOT_MAT);
    boot.position.set(s, 0.12, 0.02);
    group.add(boot);
  }

  const coat = new THREE.Mesh(SHARED_COAT_GEO, coatMat);
  coat.position.y = 0.62;
  coat.castShadow = true;
  group.add(coat);

  const scarf = new THREE.Mesh(SHARED_SCARF_GEO, scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.02;
  group.add(scarf);

  const head = new THREE.Mesh(SHARED_HEAD_GEO, SHARED_SKIN_MAT);
  head.position.y = 1.24;
  group.add(head);

  const beanie = new THREE.Mesh(SHARED_BEANIE_GEO, scarfMat);
  beanie.position.y = 1.27;
  group.add(beanie);

  const pom = new THREE.Mesh(SHARED_POM_GEO, SHARED_POM_MAT);
  pom.position.y = 1.54;
  group.add(pom);

  const leftArm = new THREE.Mesh(SHARED_ARM_GEO, coatMat);
  leftArm.position.set(-0.31, 0.94, 0);
  const rightArm = new THREE.Mesh(SHARED_ARM_GEO, coatMat);
  rightArm.position.set(0.31, 0.94, 0);
  group.add(leftArm, rightArm);

  const angryProp = new THREE.Group();
  angryProp.position.set(0, -0.34, 0.08);
  const handle = new THREE.Mesh(SHARED_HANDLE_GEO, SHARED_WOOD_MAT);
  handle.position.y = 0.45;
  angryProp.add(handle);

  if (hasPitchfork) {
    const cross = new THREE.Mesh(SHARED_CROSS_GEO, SHARED_IRON_MAT);
    cross.position.y = 1.12;
    angryProp.add(cross);
    for (const px of [-0.18, 0, 0.18]) {
      const prong = new THREE.Mesh(SHARED_PRONG_GEO, SHARED_IRON_MAT);
      prong.position.set(px, 1.3, 0);
      angryProp.add(prong);
    }
  } else {
    const scoop = new THREE.Mesh(SHARED_SCOOP_GEO, SHARED_SHOVEL_MAT);
    scoop.position.y = 1.24;
    angryProp.add(scoop);
  }
  angryProp.visible = false;
  rightArm.add(angryProp);

  const alertMarker = new THREE.Group();
  alertMarker.position.set(0, 2.02, 0);
  const bar = new THREE.Mesh(SHARED_ALERT_BAR_GEO, SHARED_ALERT_MAT);
  bar.position.y = 0.16;
  const dot = new THREE.Mesh(SHARED_ALERT_DOT_GEO, SHARED_ALERT_MAT);
  dot.position.y = -0.18;
  alertMarker.add(bar, dot);
  alertMarker.visible = false;
  group.add(alertMarker);

  return { group, leftArm, rightArm, angryProp, alertMarker };
}

function buildDogMesh(furHex: number): { group: THREE.Group; tail: THREE.Mesh } {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.85 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.85 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xc43b2b, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.68), furMat);
  body.position.set(0, 0.42, 0);
  body.castShadow = true;
  group.add(body);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.26), bellyMat);
  chest.position.set(0, 0.38, 0.22);
  group.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 10), collarMat);
  collar.position.set(0, 0.52, 0.32);
  group.add(collar);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.3), furMat);
  head.position.set(0, 0.64, 0.4);
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), bellyMat);
  snout.position.set(0, 0.58, 0.58);
  group.add(snout);

  for (const s of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), furMat);
    ear.position.set(s, 0.82, 0.38);
    group.add(ear);
  }

  for (const [lx, lz] of [[-0.12, 0.22], [0.12, 0.22], [-0.12, -0.22], [0.12, -0.22]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.1), bellyMat);
    leg.position.set(lx, 0.14, lz);
    group.add(leg);
  }

  const tailGeo = new THREE.BoxGeometry(0.09, 0.28, 0.09);
  tailGeo.translate(0, 0.12, 0);
  const tail = new THREE.Mesh(tailGeo, furMat);
  tail.position.set(0, 0.52, -0.34);
  tail.rotation.x = -0.5;
  group.add(tail);

  return { group, tail };
}

interface RouteSeed {
  waypoints: Array<[number, number]>;
  reunion?: boolean;
}

/**
 * Populates the 380m alpine valley with 66 animated villagers + 6 ice skaters + 7 huskies (79 total NPCs!),
 * heavily concentrated in the bustling Town Center and iconic Reunion Landmarks:
 * - Alpine Winter Market (14 browsing shoppers & cider drinkers)
 * - Grand Alpine Theater (12 pre-show gala audience members)
 * - Central Alpine Park & Skating Pond (10 park strollers/spectators + 6 skaters)
 * - Town Square & Downtown Crosswalks (12 pedestrians)
 * - Mid-Ring Village (12 walkers) & Outer Timberlands (6 hikers)
 */
export class VillageNpcSystem {
  public readonly root = new THREE.Group();
  private readonly villagers: VillagerAgent[] = [];
  private readonly skaters: SkaterAgent[] = [];
  private readonly dogs: DogAgent[] = [];

  constructor() {
    const routes: RouteSeed[] = [
      // =====================================================================
      // 1. ALPINE WINTER MARKET REUNION CROWD (NE Core — 14 bustling shoppers!)
      // =====================================================================
      { waypoints: [[24.5, -40.5], [26.8, -40.2], [34.0, -40.4]], reunion: true },
      { waypoints: [[33.2, -40.3], [35.5, -40.5], [42.5, -40.4]], reunion: true },
      { waypoints: [[42.0, -40.6], [44.2, -40.2], [43.5, -36.5]], reunion: true },
      { waypoints: [[25.2, -27.5], [27.5, -27.8], [33.8, -27.6]], reunion: true },
      { waypoints: [[34.4, -27.5], [42.2, -27.8], [39.0, -28.0]], reunion: true },
      { waypoints: [[43.2, -27.6], [45.0, -32.0], [43.0, -39.5]], reunion: true },
      { waypoints: [[23.0, -33.0], [23.8, -35.5], [22.4, -34.2]], reunion: true }, // Warming by West Brazier
      { waypoints: [[45.2, -33.2], [45.5, -35.2], [44.8, -34.0]], reunion: true }, // Warming by East Brazier
      { waypoints: [[22.0, -36.5], [46.0, -36.5], [46.0, -31.5], [22.0, -31.5]] },
      { waypoints: [[46.0, -31.5], [22.0, -31.5], [22.0, -36.5], [46.0, -36.5]] },
      { waypoints: [[28.0, -40.0], [28.0, -28.0]], reunion: true },
      { waypoints: [[39.0, -28.0], [39.0, -40.0]], reunion: true },
      { waypoints: [[29.5, -47.0], [29.5, -39.0], [38.5, -39.0], [38.5, -47.0]], reunion: true },
      { waypoints: [[47.5, -36.0], [50.0, -34.0], [47.5, -32.0]], reunion: true },

      // =====================================================================
      // 2. GRAND ALPINE THEATER REUNION CROWD (SW Core — 12 pre-show audience!)
      // =====================================================================
      { waypoints: [[-29.2, 33.2], [-27.6, 35.0], [-29.0, 36.8]], reunion: true },
      { waypoints: [[-27.0, 32.0], [-25.4, 33.5], [-27.2, 34.4]], reunion: true },
      { waypoints: [[-26.8, 37.8], [-25.0, 36.4], [-27.4, 36.0]], reunion: true },
      { waypoints: [[-23.2, 31.8], [-21.5, 34.0], [-23.4, 36.4]], reunion: true },
      { waypoints: [[-22.5, 38.6], [-20.8, 37.0], [-24.0, 38.2]], reunion: true },
      { waypoints: [[-18.8, 32.8], [-17.4, 35.2], [-19.2, 37.2]], reunion: true },
      { waypoints: [[-29.0, 27.5], [-16.0, 27.5], [-16.0, 42.5], [-29.0, 42.5]] },
      { waypoints: [[-16.0, 42.5], [-29.0, 42.5], [-29.0, 27.5], [-16.0, 27.5]] },
      { waypoints: [[-12.0, 31.0], [-12.0, 39.5], [-18.5, 39.5]], reunion: true },
      { waypoints: [[-25.5, 29.0], [-21.0, 29.0], [-21.0, 31.5]], reunion: true },
      { waypoints: [[-25.5, 41.2], [-20.5, 41.2], [-23.0, 39.2]], reunion: true },
      { waypoints: [[-15.0, 34.5], [-8.5, 34.5]], reunion: true },

      // =====================================================================
      // 3. CENTRAL ALPINE PARK, GAZEBO & POND SPECTATORS (NW Core — 10 NPCs!)
      // =====================================================================
      { waypoints: [[-23.5, -38.5], [-20.5, -38.8], [-25.0, -39.0]], reunion: true }, // Gazebo steps
      { waypoints: [[-18.0, -43.5], [-18.0, -47.8], [-21.5, -48.2], [-18.0, -47.8]], reunion: true }, // Gazebo East
      { waypoints: [[-27.5, -45.5], [-27.0, -42.5], [-28.5, -44.0]], reunion: true }, // Gazebo West
      { waypoints: [[-24.2, -28.0], [-24.2, -33.0], [-27.5, -38.0]], reunion: true }, // Pond East Rail
      { waypoints: [[-35.0, -20.5], [-28.0, -21.2], [-42.0, -21.0]], reunion: true }, // Pond South View
      { waypoints: [[-35.5, -39.0], [-30.0, -38.6], [-41.0, -38.6]], reunion: true }, // Pond North View
      { waypoints: [[-47.2, -29.5], [-47.2, -24.5], [-47.2, -34.5]], reunion: true }, // Pond West Shore
      { waypoints: [[-16.0, -20.0], [-16.0, -49.0], [-48.5, -49.0], [-16.0, -49.0]] },
      { waypoints: [[-48.5, -49.0], [-16.0, -49.0], [-16.0, -20.0], [-16.0, -49.0]] },
      { waypoints: [[-20.0, -25.0], [-16.5, -31.0], [-20.0, -36.5]], reunion: true },

      // =====================================================================
      // 4. TOWN SQUARE, CLOCKTOWER & DOWNTOWN CROSSWALKS (12 NPCs!)
      // =====================================================================
      { waypoints: [[-9.5, -17.5], [9.5, -17.5]] }, // North Square Crosswalk
      { waypoints: [[9.5, 17.5], [-9.5, 17.5]] },   // South Square Crosswalk
      { waypoints: [[-17.5, -9.5], [-17.5, 9.5]] }, // West Square Crosswalk
      { waypoints: [[17.5, 9.5], [17.5, -9.5]] },   // East Square Crosswalk
      { waypoints: [[-9.8, -9.8], [9.8, -9.8], [9.8, 9.8], [-9.8, 9.8]] },
      { waypoints: [[9.8, 9.8], [-9.8, 9.8], [-9.8, -9.8], [9.8, -9.8]] },
      { waypoints: [[18.0, 26.5], [26.5, 26.5], [26.5, 18.0], [26.5, 26.5]], reunion: true }, // Clocktower corner
      { waypoints: [[28.0, 36.0], [20.5, 36.0], [20.5, 42.0]], reunion: true }, // SE Bakery lane
      // Inner Ring (±56) crosswalk pedestrians
      { waypoints: [[-28, -49.5], [-28, -62.5]] },
      { waypoints: [[28, -62.5], [28, -49.5]] },
      { waypoints: [[-28, 49.5], [-28, 62.5]] },
      { waypoints: [[28, 62.5], [28, 49.5]] },

      // =====================================================================
      // 5. MID-RING RESIDENTIAL VILLAGE (±112 — 12 walkers)
      // =====================================================================
      { waypoints: [[-56, -105.5], [-56, -118.5]] },
      { waypoints: [[56, -118.5], [56, -105.5]] },
      { waypoints: [[-56, 105.5], [-56, 118.5]] },
      { waypoints: [[56, 118.5], [56, 105.5]] },
      { waypoints: [[-105.5, -56], [-118.5, -56]] },
      { waypoints: [[118.5, 56], [105.5, 56]] },
      { waypoints: [[-80, -104], [-30, -104]] },
      { waypoints: [[30, -104], [80, -104]] },
      { waypoints: [[-80, 104], [-30, 104]] },
      { waypoints: [[30, 104], [80, 104]] },
      { waypoints: [[-104, -40], [-104, 40]] },
      { waypoints: [[104, 40], [104, -40]] },

      // =====================================================================
      // 6. OUTER TIMBERLANDS FRONTIER (±162 — 6 sparse mountain hikers)
      // =====================================================================
      { waypoints: [[-48, -155], [-20, -155]] },
      { waypoints: [[20, 155], [48, 155]] },
      { waypoints: [[-155, -36], [-155, -10]] },
      { waypoints: [[155, 10], [155, 36]] },
      { waypoints: [[-136, 136], [-122, 136]] },
      { waypoints: [[136, -136], [122, -136]] },
    ];

    routes.forEach((seed, idx) => {
      const hasPitchfork = idx % 2 === 0;
      const { group, leftArm, rightArm, angryProp, alertMarker } = buildVillagerMesh(
        idx,
        idx + 1,
        hasPitchfork,
      );
      const [sx, sz] = seed.waypoints[0];
      group.position.set(sx, 0.16, sz);
      this.root.add(group);

      this.villagers.push({
        group,
        leftArm,
        rightArm,
        angryProp,
        alertMarker,
        waypoints: seed.waypoints,
        wpIdx: 1 % seed.waypoints.length,
        pauseTimer: seed.reunion ? (idx % 4) * 0.65 : 0,
        isReunionSpot: Boolean(seed.reunion),
        x: sx,
        z: sz,
        yaw: 0,
        speed: seed.reunion ? 1.25 + (idx % 3) * 0.22 : 1.7 + (idx % 3) * 0.35,
        chaseSpeed: 7.6 + (idx % 4) * 0.45,
        phase: idx * 1.37,
        cheerTimer: 0,
        angry: false,
        hitCooldown: 0,
        tumbleTimer: 0,
        stunTimer: 0,
        knockVx: 0,
        knockVz: 0,
        slotAngle: (idx / routes.length) * Math.PI * 2,
      });
    });

    // 2. Six Graceful Ice Skaters gliding on the expanded Central Alpine Park Pond!
    for (let i = 0; i < 6; i++) {
      const { group, leftArm, rightArm } = buildVillagerMesh(i + 2, i, false);
      group.scale.setScalar(0.95);
      this.root.add(group);
      this.skaters.push({
        group,
        leftArm,
        rightArm,
        t: i * 1.1,
        speed: 0.58 + (i % 3) * 0.14,
        radiusScale: 0.42 + (i % 4) * 0.14,
        figEight: i % 3 === 0,
      });
    }

    // 3. Seven Playful Village Huskies across Park, Square, Market, Theater & Mid-Ring
    const dogHomes: Array<[number, number, number]> = [
      [-14.5, -13.5, 0x8b6c52],
      [12.0, -8.5, 0x5c6670],
      [-24.5, -24.5, 0xb88652],
      [-34.0, -41.5, 0x6b5848],
      [21.0, -38.5, 0x9c724d],
      [-18.0, 29.5, 0x525d69],
      [-86.0, -100.0, 0x8b6c52],
    ];
    dogHomes.forEach(([hx, hz, fur], i) => {
      const { group, tail } = buildDogMesh(fur);
      group.position.set(hx, 0.14, hz);
      this.root.add(group);
      this.dogs.push({
        group,
        tail,
        homeX: hx,
        homeZ: hz,
        x: hx,
        z: hz,
        yaw: i * 1.7,
        phase: i * 2.0,
        hopTimer: 0,
      });
    });
  }

  public calmAllVillagers(): void {
    for (const v of this.villagers) {
      v.angry = false;
      v.tumbleTimer = 0;
      v.stunTimer = 0;
      v.hitCooldown = 0;
      v.knockVx = 0;
      v.knockVz = 0;
      v.angryProp.visible = false;
      v.alertMarker.visible = false;
      v.group.rotation.x = 0;
      v.group.rotation.z = 0;
    }
  }

  public resetPositions(): void {
    this.calmAllVillagers();
    for (const v of this.villagers) {
      const [sx, sz] = v.waypoints[0];
      v.x = sx;
      v.z = sz;
      v.wpIdx = 1 % v.waypoints.length;
      v.cheerTimer = 0;
      v.group.position.set(sx, 0.16, sz);
    }
  }

  public triggerCheerNear(x: number, z: number, radius: number): boolean {
    for (const v of this.villagers) {
      if (!v.angry && Math.hypot(v.x - x, v.z - z) <= radius) {
        v.cheerTimer = 2.4;
      }
    }
    let dogResponded = false;
    for (const d of this.dogs) {
      if (Math.hypot(d.x - x, d.z - z) <= radius + 5) {
        d.hopTimer = 1.8;
        dogResponded = true;
      }
    }
    return dogResponded;
  }

  /**
   * Blasts an acoustic shockwave from the snowplow's brass airhorns:
   * - During an uprising: pushes back & stuns surrounding angry villagers!
   * - During peaceful driving: politely parts nearby downtown crowds out of the plow's path!
   */
  public blastHornRepel(truckX: number, truckZ: number, radius: number, pushPower: number, riotActive: boolean): number {
    let affected = 0;
    for (const v of this.villagers) {
      const dx = v.x - truckX;
      const dz = v.z - truckZ;
      const dist = Math.hypot(dx, dz);
      if (dist > radius || dist <= 0.01) continue;

      if (v.angry) {
        const nx = dx / dist;
        const nz = dz / dist;
        const falloff = 1 - (dist / radius) * 0.45;
        v.knockVx = nx * pushPower * falloff;
        v.knockVz = nz * pushPower * falloff;
        v.stunTimer = Math.max(v.stunTimer, 1.85 + pushPower * 0.07);
        affected++;
      } else if (!riotActive && dist < radius * 0.85) {
        // Politely sidestep away from the horn in busy Market / Theater / Square crowds!
        const nx = dx / dist;
        const nz = dz / dist;
        const nextX = THREE.MathUtils.clamp(v.x + nx * 2.4, -FENCE_BOUND + 2, FENCE_BOUND - 2);
        const nextZ = THREE.MathUtils.clamp(v.z + nz * 2.4, -FENCE_BOUND + 2, FENCE_BOUND - 2);
        const pdx = (nextX - SKATING_POND.x) / (SKATING_POND.radiusX + 0.6);
        const pdz = (nextZ - SKATING_POND.z) / (SKATING_POND.radiusZ + 0.6);
        if (pdx * pdx + pdz * pdz > 1.0) {
          v.x = nextX;
          v.z = nextZ;
        }
        v.cheerTimer = 1.6;
        affected++;
      }
    }
    return affected;
  }

  private rallyMobAround(hitX: number, hitZ: number): void {
    let currentlyAngry = 0;
    for (const v of this.villagers) if (v.angry) currentlyAngry++;

    const maxActiveMob = 26;
    let newlyRallied = 0;
    const sorted = [...this.villagers].sort(
      (a, b) => Math.hypot(a.x - hitX, a.z - hitZ) - Math.hypot(b.x - hitX, b.z - hitZ),
    );
    for (const v of sorted) {
      if (v.angry) continue;
      if (currentlyAngry + newlyRallied >= maxActiveMob) break;
      const dist = Math.hypot(v.x - hitX, v.z - hitZ);
      if (dist < 76 || newlyRallied < 10) {
        v.angry = true;
        v.cheerTimer = 0;
        v.angryProp.visible = true;
        v.alertMarker.visible = true;
        newlyRallied++;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    truckX: number,
    truckZ: number,
    truckVx: number,
    truckVz: number,
    truckSpeed: number,
    allowHits: boolean,
  ): NpcUpdateResult {
    let hitCount = 0;
    const hitPositions: Array<{ x: number; z: number }> = [];
    let surroundingCount = 0;
    let angryMobCount = 0;
    const angryMobPositions: Array<[number, number]> = [];

    // 1. Update 66 villagers (with smooth distance LOD beyond 105m for locked 60fps!)
    for (const v of this.villagers) {
      if (v.hitCooldown > 0) v.hitCooldown = Math.max(0, v.hitCooldown - dt);

      const dxTruck = v.x - truckX;
      const dzTruck = v.z - truckZ;
      const distSq = dxTruck * dxTruck + dzTruck * dzTruck;

      // Check accidental run-over collision with moving truck
      if (allowHits && v.hitCooldown <= 0 && distSq < 1.85 * 1.85 && truckSpeed > 2.2) {
        const distTruck = Math.sqrt(distSq);
        hitCount++;
        hitPositions.push({ x: v.x, z: v.z });
        v.hitCooldown = 2.6;
        v.tumbleTimer = 0.85;
        v.stunTimer = 0;
        v.angry = true;
        v.cheerTimer = 0;
        v.angryProp.visible = true;
        v.alertMarker.visible = true;

        const nx = distTruck > 0.05 ? dxTruck / distTruck : Math.cos(v.slotAngle);
        const nz = distTruck > 0.05 ? dzTruck / distTruck : Math.sin(v.slotAngle);
        v.knockVx = nx * (8.5 + truckSpeed * 0.45) + truckVx * 0.25;
        v.knockVz = nz * (8.5 + truckSpeed * 0.45) + truckVz * 0.25;

        this.rallyMobAround(v.x, v.z);
      }

      if (v.tumbleTimer > 0) {
        v.tumbleTimer = Math.max(0, v.tumbleTimer - dt);
        v.x = THREE.MathUtils.clamp(v.x + v.knockVx * dt, -FENCE_BOUND + 1.5, FENCE_BOUND - 1.5);
        v.z = THREE.MathUtils.clamp(v.z + v.knockVz * dt, -FENCE_BOUND + 1.5, FENCE_BOUND - 1.5);
        v.knockVx *= Math.exp(-3.8 * dt);
        v.knockVz *= Math.exp(-3.8 * dt);
        const arc = Math.sin((v.tumbleTimer / 0.85) * Math.PI) * 1.45;
        v.group.position.set(v.x, 0.16 + arc, v.z);
        v.group.rotation.x = v.tumbleTimer * 9.5;
        v.group.rotation.z = Math.sin(v.tumbleTimer * 12) * 0.6;
        if (v.angry) {
          angryMobCount++;
          angryMobPositions.push([v.x, v.z]);
        }
        continue;
      }

      v.group.rotation.x = 0;
      v.group.rotation.z = 0;

      if (v.stunTimer > 0) {
        v.stunTimer = Math.max(0, v.stunTimer - dt);
        v.x = THREE.MathUtils.clamp(v.x + v.knockVx * dt, -FENCE_BOUND + 1.5, FENCE_BOUND - 1.5);
        v.z = THREE.MathUtils.clamp(v.z + v.knockVz * dt, -FENCE_BOUND + 1.5, FENCE_BOUND - 1.5);
        v.knockVx *= Math.exp(-4.6 * dt);
        v.knockVz *= Math.exp(-4.6 * dt);
        v.group.position.set(v.x, 0.16, v.z);
        v.group.rotation.y += dt * 7.5;
        v.group.rotation.z = Math.sin(elapsed * 22 + v.phase) * 0.28;
        if (v.angry) {
          angryMobCount++;
          angryMobPositions.push([v.x, v.z]);
        }
        continue;
      }

      if (v.angry) {
        angryMobCount++;
        angryMobPositions.push([v.x, v.z]);

        const surroundR = 2.5;
        const targetX = truckX + Math.cos(v.slotAngle + elapsed * 0.35) * surroundR;
        const targetZ = truckZ + Math.sin(v.slotAngle + elapsed * 0.35) * surroundR;
        let dx = targetX - v.x;
        let dz = targetZ - v.z;
        const distTarget = Math.hypot(dx, dz);

        if (distTarget > 0.35) {
          dx /= distTarget;
          dz /= distTarget;
          const catchup = distSq > 16 * 16 ? 1.38 : 1.0;
          v.x = THREE.MathUtils.clamp(
            v.x + dx * v.chaseSpeed * catchup * dt,
            -FENCE_BOUND + 1.5,
            FENCE_BOUND - 1.5,
          );
          v.z = THREE.MathUtils.clamp(
            v.z + dz * v.chaseSpeed * catchup * dt,
            -FENCE_BOUND + 1.5,
            FENCE_BOUND - 1.5,
          );
        }

        const curDx = v.x - truckX;
        const curDz = v.z - truckZ;
        const curDist = Math.hypot(curDx, curDz);
        if (curDist < 2.05 && curDist > 0.01) {
          v.x = truckX + (curDx / curDist) * 2.05;
          v.z = truckZ + (curDz / curDist) * 2.05;
        }

        if (curDist <= 3.9) {
          surroundingCount++;
        }

        v.yaw = Math.atan2(truckX - v.x, truckZ - v.z);
        const furyHop = Math.abs(Math.sin(elapsed * 15 + v.phase)) * 0.28;
        v.group.position.set(v.x, 0.16 + furyHop, v.z);
        v.group.rotation.y = v.yaw;
        v.leftArm.rotation.z = -1.9 + Math.sin(elapsed * 18 + v.phase) * 0.45;
        v.rightArm.rotation.z = 2.65 + Math.sin(elapsed * 18 + v.phase) * 0.38;
        v.leftArm.rotation.x = -0.35;
        v.rightArm.rotation.x = -0.45;
        v.alertMarker.position.y = 2.04 + Math.sin(elapsed * 12 + v.phase) * 0.14;
        v.alertMarker.rotation.y = elapsed * 3.5;
        continue;
      }

      // Distance LOD for far-off peaceful villagers (>105m away)
      const isNear = distSq < 105 * 105;

      if (isNear && distSq < 64 && distSq > 10.24 && truckSpeed > 3.5 && v.cheerTimer <= 0.1) {
        v.cheerTimer = 1.3;
      }

      if (v.cheerTimer > 0) {
        v.cheerTimer = Math.max(0, v.cheerTimer - dt);
        if (isNear) {
          v.yaw = Math.atan2(truckX - v.x, truckZ - v.z);
          const hop = Math.abs(Math.sin(elapsed * 11 + v.phase)) * 0.34;
          v.group.position.set(v.x, 0.16 + hop, v.z);
          v.group.rotation.y = v.yaw;
          v.leftArm.rotation.z = -2.4 + Math.sin(elapsed * 16 + v.phase) * 0.35;
          v.rightArm.rotation.z = 2.4 - Math.sin(elapsed * 16 + v.phase) * 0.35;
          v.leftArm.rotation.x = 0;
          v.rightArm.rotation.x = 0;
        }
        continue;
      }

      // Reunion spot conversational pauses (market stalls, theater carpet, park benches)
      if (v.pauseTimer > 0) {
        v.pauseTimer = Math.max(0, v.pauseTimer - dt);
        if (isNear) {
          const talkGesture = Math.sin(elapsed * 5.2 + v.phase) * 0.25;
          v.group.position.set(v.x, 0.16, v.z);
          v.leftArm.rotation.z = -0.25;
          v.rightArm.rotation.z = 0.25 + talkGesture;
          v.leftArm.rotation.x = -0.15;
          v.rightArm.rotation.x = -0.2 + talkGesture;
        }
        continue;
      }

      const [tx, tz] = v.waypoints[v.wpIdx];
      let dx = tx - v.x;
      let dz = tz - v.z;
      const distWp = Math.hypot(dx, dz);
      if (distWp < 0.65) {
        v.wpIdx = (v.wpIdx + 1) % v.waypoints.length;
        if (v.isReunionSpot) {
          v.pauseTimer = 1.4 + ((v.wpIdx + Math.floor(v.phase)) % 3) * 0.9;
        }
      } else {
        dx /= distWp;
        dz /= distWp;
        v.x += dx * v.speed * dt;
        v.z += dz * v.speed * dt;
        v.yaw = Math.atan2(dx, dz);
      }

      if (isNear) {
        const stride = Math.sin(elapsed * 7.5 + v.phase);
        v.group.position.set(v.x, 0.16 + Math.abs(stride) * 0.08, v.z);
        v.group.rotation.y = v.yaw;
        v.leftArm.rotation.z = -0.18;
        v.rightArm.rotation.z = 0.18;
        v.leftArm.rotation.x = stride * 0.55;
        v.rightArm.rotation.x = -stride * 0.55;
      } else {
        v.group.position.set(v.x, 0.16, v.z);
        v.group.rotation.y = v.yaw;
      }
    }

    // 2. Update 6 graceful pond ice skaters
    for (const s of this.skaters) {
      s.t += dt * s.speed;
      const prevX = s.group.position.x;
      const prevZ = s.group.position.z;

      let nx: number;
      let nz: number;
      if (s.figEight) {
        nx = SKATING_POND.x + Math.sin(s.t) * SKATING_POND.radiusX * 0.65;
        nz = SKATING_POND.z + Math.sin(s.t * 2) * SKATING_POND.radiusZ * 0.42;
      } else {
        nx = SKATING_POND.x + Math.cos(s.t) * SKATING_POND.radiusX * s.radiusScale;
        nz = SKATING_POND.z + Math.sin(s.t) * SKATING_POND.radiusZ * s.radiusScale;
      }

      const vx = nx - prevX;
      const vz = nz - prevZ;
      s.group.position.set(nx, 0.1, nz);
      if (Math.hypot(vx, vz) > 0.0005) {
        s.group.rotation.y = Math.atan2(vx, vz);
      }
      s.group.rotation.z = Math.sin(s.t * 1.5) * 0.14;
      s.leftArm.rotation.z = -0.75 + Math.sin(s.t * 2) * 0.2;
      s.rightArm.rotation.z = 0.75 - Math.sin(s.t * 2) * 0.2;
    }

    // 3. Update 7 playful mountain huskies
    for (const d of this.dogs) {
      const orbitA = elapsed * 0.9 + d.phase;
      const targetX = d.homeX + Math.cos(orbitA) * 1.8;
      const targetZ = d.homeZ + Math.sin(orbitA * 1.3) * 1.6;
      const dx = targetX - d.x;
      const dz = targetZ - d.z;
      d.x += dx * Math.min(1, dt * 2.5);
      d.z += dz * Math.min(1, dt * 2.5);
      if (Math.hypot(dx, dz) > 0.02) {
        d.yaw = Math.atan2(dx, dz);
      }

      let hop = Math.abs(Math.sin(elapsed * 8 + d.phase)) * 0.08;
      if (d.hopTimer > 0) {
        d.hopTimer = Math.max(0, d.hopTimer - dt);
        hop = Math.abs(Math.sin(elapsed * 15 + d.phase)) * 0.45;
        d.yaw = Math.atan2(truckX - d.x, truckZ - d.z);
      }

      d.group.position.set(d.x, 0.12 + hop, d.z);
      d.group.rotation.y = d.yaw;
      d.tail.rotation.z = Math.sin(elapsed * (d.hopTimer > 0 ? 24 : 11) + d.phase) * 0.55;
    }

    return {
      hitCount,
      hitPositions,
      surroundingCount,
      angryMobCount,
      angryMobPositions,
    };
  }
}
