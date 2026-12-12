import * as THREE from 'three';
import { ActiveMinigameHud, MinigameKind } from './types';

export interface MinigameEventResult {
  completed?: {
    kind: MinigameKind;
    title: string;
    coins: number;
    bonusTime: number;
    fullBoost: boolean;
    x: number;
    z: number;
  };
  gatePassed?: {
    gateIndex: number;
    driftedThrough: boolean;
    bonusCoins: number;
  };
  cocoaPickedUp?: boolean;
  expired?: boolean;
  carryingCocoa?: boolean;
}

interface DrivewaySpot {
  name: string;
  x: number;
  z: number;
  mounds: Array<{ x: number; z: number; cleared: boolean }>;
}

interface SlalomRun {
  name: string;
  gates: Array<{ x: number; z: number; yaw: number }>;
}

interface CocoaRoute {
  fromName: string;
  fromX: number;
  fromZ: number;
  toName: string;
  toX: number;
  toZ: number;
}

// 8 Scenic Chalet Driveways across Mid-Ring (±112) & Outer Frontier (±162)
const DRIVEWAY_SPOTS: DrivewaySpot[] = [
  {
    name: 'Glacier Crest Driveway',
    x: -82.0,
    z: -120.5,
    mounds: [
      { x: -83.4, z: -119.4, cleared: false },
      { x: -80.8, z: -120.4, cleared: false },
      { x: -82.0, z: -122.2, cleared: false },
    ],
  },
  {
    name: 'Summit Chalet Lane',
    x: 82.0,
    z: -120.5,
    mounds: [
      { x: 80.6, z: -119.4, cleared: false },
      { x: 83.4, z: -120.4, cleared: false },
      { x: 82.0, z: -122.2, cleared: false },
    ],
  },
  {
    name: 'Snowdrop Manor Porch',
    x: -82.0,
    z: 120.5,
    mounds: [
      { x: -83.4, z: 119.4, cleared: false },
      { x: -80.8, z: 120.5, cleared: false },
      { x: -82.0, z: 122.2, cleared: false },
    ],
  },
  {
    name: 'Pine Hollow Lane',
    x: 82.0,
    z: 120.5,
    mounds: [
      { x: 80.6, z: 119.4, cleared: false },
      { x: 83.4, z: 120.5, cleared: false },
      { x: 82.0, z: 122.2, cleared: false },
    ],
  },
  {
    name: 'West Watch Driveway',
    x: -120.5,
    z: -82.0,
    mounds: [
      { x: -119.4, z: -83.4, cleared: false },
      { x: -120.5, z: -80.8, cleared: false },
      { x: -122.2, z: -82.0, cleared: false },
    ],
  },
  {
    name: 'Timber Lodge Apron',
    x: 120.5,
    z: 82.0,
    mounds: [
      { x: 119.4, z: 80.6, cleared: false },
      { x: 120.5, z: 83.4, cleared: false },
      { x: 122.2, z: 82.0, cleared: false },
    ],
  },
  {
    name: 'North Pass Cabin',
    x: -42.0,
    z: -170.5,
    mounds: [
      { x: -43.4, z: -169.4, cleared: false },
      { x: -40.8, z: -170.4, cleared: false },
      { x: -42.0, z: -172.2, cleared: false },
    ],
  },
  {
    name: 'South Trail Hut',
    x: 42.0,
    z: 170.5,
    mounds: [
      { x: 40.6, z: 169.4, cleared: false },
      { x: 43.4, z: 170.5, cleared: false },
      { x: 42.0, z: 172.2, cleared: false },
    ],
  },
];

// 5 Scenic Slalom Drift Runs weaving through Downtown, Market, Theater, and Mid-Ring
const SLALOM_RUNS: SlalomRun[] = [
  {
    name: 'Town Square Grand Loop',
    gates: [
      { x: 0, z: -12.0, yaw: Math.PI / 2 },
      { x: -12.0, z: 0, yaw: 0 },
      { x: 0, z: 12.0, yaw: Math.PI / 2 },
      { x: 12.0, z: 0, yaw: 0 },
    ],
  },
  {
    name: 'Winter Market Promenade',
    gates: [
      { x: 34, z: -56, yaw: 0 },
      { x: 34, z: -34, yaw: Math.PI / 2 },
      { x: 56, z: -34, yaw: 0 },
      { x: 56, z: -14, yaw: 0 },
    ],
  },
  {
    name: 'Theater Boulevard Sweep',
    gates: [
      { x: 0, z: 35, yaw: 0 },
      { x: -20, z: 35, yaw: Math.PI / 2 },
      { x: 0, z: 56, yaw: Math.PI / 2 },
      { x: -34, z: 56, yaw: Math.PI / 2 },
    ],
  },
  {
    name: 'Inner Ring Alpine Sprint',
    gates: [
      { x: 26, z: -56, yaw: Math.PI / 2 },
      { x: 0, z: -56, yaw: Math.PI / 2 },
      { x: -28, z: -56, yaw: Math.PI / 2 },
      { x: -56, z: -30, yaw: 0 },
    ],
  },
  {
    name: 'Hillside Ring Speedway',
    gates: [
      { x: -48, z: 112, yaw: Math.PI / 2 },
      { x: 0, z: 112, yaw: Math.PI / 2 },
      { x: 48, z: 112, yaw: Math.PI / 2 },
      { x: 112, z: 68, yaw: 0 },
    ],
  },
];

// 4 Hot Cocoa Express Routes connecting iconic central landmarks & hillside lodges
const COCOA_ROUTES: CocoaRoute[] = [
  {
    fromName: 'Winter Market Cider Stall',
    fromX: 34,
    fromZ: -34,
    toName: 'Grand Alpine Theater',
    toX: -20,
    toZ: 35,
  },
  {
    fromName: 'Hearth Bakery',
    fromX: 0,
    fromZ: 36,
    toName: 'Central Park Gazebo',
    toX: -16,
    toZ: -44,
  },
  {
    fromName: 'Frost Bakery',
    fromX: 45,
    fromZ: -112,
    toName: 'Valley Lodge',
    toX: -45,
    toZ: 112,
  },
  {
    fromName: 'Cider Mill',
    fromX: -112,
    fromZ: 42,
    toName: 'Timber Lodge',
    toX: 112,
    toZ: 42,
  },
];

/**
 * Graceful diegetic in-world minigames woven organically across the 380m valley:
 * 1. Driveway Rescue (clear a snowed-in porch snowbank for a cheering villager)
 * 2. Alpine Drift Gates (drift smoothly through glowing ski-slalom gates in sequence)
 * 3. Hot Cocoa Express (rush steaming cider/cocoa between Market, Theater, Park & Lodges)
 */
export class VillageMinigameSystem {
  public readonly root = new THREE.Group();
  public readonly compassArrow: THREE.Group;

  private activeKind: MinigameKind | null = null;
  private cooldownTimer = 6.0;
  private rotationCounter = 0;

  private timeRemaining = 0;
  private maxTime = 42;
  private rewardCoins = 160;
  private title = '';
  private detail = '';

  // Driveway state
  private drivewayMounds: Array<{ x: number; z: number; cleared: boolean; mesh: THREE.Mesh }> = [];
  private drivewayBeacon: THREE.Mesh;

  // Slalom gate state
  private slalomGates: Array<{ x: number; z: number; yaw: number; passed: boolean; group: THREE.Group }> = [];
  private slalomNextIdx = 0;

  // Cocoa express state
  private cocoaRoute: CocoaRoute | null = null;
  private cocoaPickedUp = false;
  private cocoaPickupBeacon: THREE.Group;
  private cocoaDropBeacon: THREE.Group;

  constructor() {
    this.compassArrow = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xf5c042,
      emissive: 0xe69a1e,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.6,
    });
    const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.1, 4), arrowMat);
    arrowCone.rotation.x = Math.PI / 2;
    arrowCone.position.set(0, 0.2, 3.4);
    this.compassArrow.add(arrowCone);
    this.compassArrow.visible = false;
    this.root.add(this.compassArrow);

    const ringGeo = new THREE.RingGeometry(2.4, 3.05, 28);
    ringGeo.rotateX(-Math.PI / 2);
    this.drivewayBeacon = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf5b82e,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.drivewayBeacon.visible = false;
    this.root.add(this.drivewayBeacon);

    this.cocoaPickupBeacon = this.createBeaconPillar(0xf59e0b, true);
    this.cocoaDropBeacon = this.createBeaconPillar(0x38bdf8, false);
    this.cocoaPickupBeacon.visible = false;
    this.cocoaDropBeacon.visible = false;
    this.root.add(this.cocoaPickupBeacon, this.cocoaDropBeacon);
  }

  private createBeaconPillar(hex: number, withMug: boolean): THREE.Group {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.95, 2.55, 28),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;
    g.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.65, 4.6, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 2.3;
    g.add(beam);

    if (withMug) {
      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.46, 0.76, 12),
        new THREE.MeshStandardMaterial({ color: 0xc43b2b, roughness: 0.35 }),
      );
      mug.position.y = 1.75;
      const foam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.44, 0.13, 12),
        new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.7 }),
      );
      foam.position.y = 2.14;
      g.add(mug, foam);
    }
    return g;
  }

  private createSlalomGateMesh(isNext: boolean): THREE.Group {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({
      color: isNext ? 0xf5b82e : 0x38bdf8,
      emissive: isNext ? 0xd9821e : 0x0ea5e9,
      emissiveIntensity: isNext ? 1.2 : 0.65,
      roughness: 0.3,
    });
    const flagMat = new THREE.MeshStandardMaterial({
      color: isNext ? 0xc43b2b : 0xf7f1e3,
      emissive: isNext ? 0x7c1d13 : 0x1b3c59,
      emissiveIntensity: 0.5,
      roughness: 0.5,
    });

    const poleGeo = new THREE.CylinderGeometry(0.12, 0.15, 3.4, 8);
    for (const s of [-2.65, 2.65]) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(s, 1.7, 0);
      pole.castShadow = true;
      g.add(pole);

      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.54, 0.08), flagMat);
      banner.position.set(s + (s < 0 ? 0.4 : -0.4), 2.9, 0);
      g.add(banner);
    }

    const arch = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.2, 0.2), poleMat);
    arch.position.set(0, 3.35, 0);
    g.add(arch);

    return g;
  }

  public reset(): void {
    this.clearCurrentVisuals();
    this.activeKind = null;
    this.cooldownTimer = 5.0;
    this.compassArrow.visible = false;
  }

  private disposeGroup(group: THREE.Object3D): void {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }

  private clearCurrentVisuals(): void {
    const disposedMats = new Set<THREE.Material>();
    for (const m of this.drivewayMounds) {
      this.root.remove(m.mesh);
      m.mesh.geometry.dispose();
      const mat = m.mesh.material as THREE.Material;
      if (!disposedMats.has(mat)) {
        mat.dispose();
        disposedMats.add(mat);
      }
    }
    this.drivewayMounds = [];
    this.drivewayBeacon.visible = false;

    for (const g of this.slalomGates) {
      this.root.remove(g.group);
      this.disposeGroup(g.group);
    }
    this.slalomGates = [];

    this.cocoaPickupBeacon.visible = false;
    this.cocoaDropBeacon.visible = false;
    this.cocoaRoute = null;
    this.cocoaPickedUp = false;
  }

  public dispose(): void {
    this.clearCurrentVisuals();
    this.disposeGroup(this.compassArrow);
    this.disposeGroup(this.drivewayBeacon);
    this.disposeGroup(this.cocoaPickupBeacon);
    this.disposeGroup(this.cocoaDropBeacon);
  }

  private spawnNextMinigame(truckX: number, truckZ: number): void {
    this.clearCurrentVisuals();
    const order: MinigameKind[] = ['slalom', 'cocoa', 'driveway'];
    const kind = order[this.rotationCounter % order.length];
    this.rotationCounter++;
    this.activeKind = kind;

    if (kind === 'driveway') {
      // Pick a reasonably reachable driveway (not right next to truck, not across the entire 380m map)
      const sorted = [...DRIVEWAY_SPOTS].sort(
        (a, b) => Math.hypot(a.x - truckX, a.z - truckZ) - Math.hypot(b.x - truckX, b.z - truckZ),
      );
      const spot = sorted.find((s) => Math.hypot(s.x - truckX, s.z - truckZ) > 36) ?? sorted[0];
      this.title = 'Driveway Rescue';
      this.detail = `Clear snowed-in ${spot.name}`;
      this.maxTime = 48;
      this.timeRemaining = 48;
      this.rewardCoins = 125;

      this.drivewayBeacon.position.set(spot.x, 0.1, spot.z);
      this.drivewayBeacon.visible = true;

      const moundMat = new THREE.MeshStandardMaterial({
        color: 0xeef7ff,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.18,
        roughness: 0.78,
        flatShading: true,
      });

      for (const m of spot.mounds) {
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), moundMat);
        mesh.scale.set(1.25, 0.8, 1.15);
        mesh.position.set(m.x, 0.44, m.z);
        mesh.castShadow = true;
        this.root.add(mesh);
        this.drivewayMounds.push({ x: m.x, z: m.z, cleared: false, mesh });
      }
    } else if (kind === 'slalom') {
      const run = SLALOM_RUNS[this.rotationCounter % SLALOM_RUNS.length];
      this.title = 'Alpine Drift Gates';
      this.detail = `Drift through ${run.gates.length} gates · ${run.name}`;
      this.maxTime = 46;
      this.timeRemaining = 46;
      this.rewardCoins = 165;
      this.slalomNextIdx = 0;

      run.gates.forEach((gt, idx) => {
        const group = this.createSlalomGateMesh(idx === 0);
        group.position.set(gt.x, 0, gt.z);
        group.rotation.y = gt.yaw;
        this.root.add(group);
        this.slalomGates.push({ x: gt.x, z: gt.z, yaw: gt.yaw, passed: false, group });
      });
    } else {
      const route = COCOA_ROUTES[this.rotationCounter % COCOA_ROUTES.length];
      this.cocoaRoute = route;
      this.cocoaPickedUp = false;
      this.title = 'Hot Cider Express';
      this.detail = `Pick up steaming mugs at ${route.fromName}`;
      this.maxTime = 52;
      this.timeRemaining = 52;
      this.rewardCoins = 150;

      this.cocoaPickupBeacon.position.set(route.fromX, 0, route.fromZ);
      this.cocoaPickupBeacon.visible = true;
      this.cocoaDropBeacon.position.set(route.toX, 0, route.toZ);
      this.cocoaDropBeacon.visible = false;
    }
  }

  public getTargetPoint(): { x: number; z: number } | null {
    if (this.activeKind === 'driveway') {
      const rem = this.drivewayMounds.find((m) => !m.cleared);
      return rem ? { x: rem.x, z: rem.z } : null;
    }
    if (this.activeKind === 'slalom') {
      const gt = this.slalomGates[this.slalomNextIdx];
      return gt ? { x: gt.x, z: gt.z } : null;
    }
    if (this.activeKind === 'cocoa' && this.cocoaRoute) {
      return this.cocoaPickedUp
        ? { x: this.cocoaRoute.toX, z: this.cocoaRoute.toZ }
        : { x: this.cocoaRoute.fromX, z: this.cocoaRoute.fromZ };
    }
    return null;
  }

  public getHudState(): ActiveMinigameHud | null {
    if (!this.activeKind) return null;
    const tgt = this.getTargetPoint();
    if (!tgt) return null;

    let progress = 0;
    if (this.activeKind === 'driveway') {
      const cleared = this.drivewayMounds.filter((m) => m.cleared).length;
      progress = cleared / Math.max(1, this.drivewayMounds.length);
    } else if (this.activeKind === 'slalom') {
      progress = this.slalomNextIdx / Math.max(1, this.slalomGates.length);
    } else if (this.activeKind === 'cocoa') {
      progress = this.cocoaPickedUp ? 0.5 : 0.05;
    }

    return {
      kind: this.activeKind,
      title: this.title,
      detail: this.detail,
      progress,
      timeRemaining: this.timeRemaining,
      maxTime: this.maxTime,
      rewardCoins: this.rewardCoins,
      targetX: tgt.x,
      targetZ: tgt.z,
    };
  }

  public update(
    dt: number,
    elapsed: number,
    truckX: number,
    truckZ: number,
    bladeX: number,
    bladeZ: number,
    bladeHalfWidth: number,
    isDrifting: boolean,
  ): MinigameEventResult {
    const res: MinigameEventResult = {};

    if (!this.activeKind) {
      this.compassArrow.visible = false;
      this.cooldownTimer -= dt;
      if (this.cooldownTimer <= 0) {
        this.spawnNextMinigame(truckX, truckZ);
      }
      return res;
    }

    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.clearCurrentVisuals();
      this.activeKind = null;
      this.cooldownTimer = 7.0;
      this.compassArrow.visible = false;
      res.expired = true;
      return res;
    }

    const tgt = this.getTargetPoint();
    if (tgt) {
      const dx = tgt.x - truckX;
      const dz = tgt.z - truckZ;
      const dist = Math.hypot(dx, dz);
      this.compassArrow.visible = dist > 5.2;
      this.compassArrow.position.set(truckX, 1.55 + Math.sin(elapsed * 5) * 0.14, truckZ);
      this.compassArrow.rotation.y = Math.atan2(dx, dz);
    }

    if (this.activeKind === 'driveway') {
      this.drivewayBeacon.rotation.z = elapsed * 1.4;
      let remaining = 0;
      let clearedThisFrame = 0;
      for (const m of this.drivewayMounds) {
        if (m.cleared) continue;
        const bladeDist = Math.hypot(m.x - bladeX, m.z - bladeZ);
        const truckDist = Math.hypot(m.x - truckX, m.z - truckZ);
        if (bladeDist <= bladeHalfWidth + 1.95 || truckDist <= 2.65) {
          m.cleared = true;
          m.mesh.visible = false;
          clearedThisFrame++;
        } else {
          remaining++;
          m.mesh.position.y = 0.44 + Math.sin(elapsed * 3.5 + m.x) * 0.05;
        }
      }
      if (clearedThisFrame > 0) {
        res.gatePassed = {
          gateIndex: clearedThisFrame,
          driftedThrough: isDrifting,
          bonusCoins: clearedThisFrame * 14,
        };
      }
      if (remaining === 0) {
        const cx = this.drivewayBeacon.position.x;
        const cz = this.drivewayBeacon.position.z;
        res.completed = {
          kind: 'driveway',
          title: 'Driveway Rescued!',
          coins: this.rewardCoins,
          bonusTime: 10,
          fullBoost: false,
          x: cx,
          z: cz,
        };
        this.clearCurrentVisuals();
        this.activeKind = null;
        this.cooldownTimer = 8.5;
      }
    } else if (this.activeKind === 'slalom') {
      const nextGate = this.slalomGates[this.slalomNextIdx];
      if (nextGate) {
        nextGate.group.scale.setScalar(1.0 + Math.sin(elapsed * 6) * 0.04);
        const dist = Math.hypot(nextGate.x - truckX, nextGate.z - truckZ);
        if (dist <= 3.7) {
          nextGate.passed = true;
          nextGate.group.visible = false;
          const idxPassed = this.slalomNextIdx;
          this.slalomNextIdx++;
          res.gatePassed = {
            gateIndex: idxPassed,
            driftedThrough: isDrifting,
            bonusCoins: isDrifting ? 28 : 12,
          };

          if (this.slalomNextIdx >= this.slalomGates.length) {
            res.completed = {
              kind: 'slalom',
              title: 'Slalom Drift Master!',
              coins: this.rewardCoins,
              bonusTime: 8,
              fullBoost: true,
              x: nextGate.x,
              z: nextGate.z,
            };
            this.clearCurrentVisuals();
            this.activeKind = null;
            this.cooldownTimer = 8.5;
          } else {
            const upcoming = this.slalomGates[this.slalomNextIdx];
            this.root.remove(upcoming.group);
            this.disposeGroup(upcoming.group);
            const hl = this.createSlalomGateMesh(true);
            hl.position.set(upcoming.x, 0, upcoming.z);
            hl.rotation.y = upcoming.yaw;
            this.root.add(hl);
            upcoming.group = hl;
          }
        }
      }
    } else if (this.activeKind === 'cocoa' && this.cocoaRoute) {
      if (!this.cocoaPickedUp) {
        this.cocoaPickupBeacon.rotation.y = elapsed * 1.8;
        if (Math.hypot(this.cocoaRoute.fromX - truckX, this.cocoaRoute.fromZ - truckZ) <= 4.0) {
          this.cocoaPickedUp = true;
          this.cocoaPickupBeacon.visible = false;
          this.cocoaDropBeacon.visible = true;
          this.detail = `Deliver piping hot to ${this.cocoaRoute.toName}!`;
          res.cocoaPickedUp = true;
        }
      } else {
        res.carryingCocoa = true;
        this.cocoaDropBeacon.rotation.y = elapsed * 2.2;
        if (Math.hypot(this.cocoaRoute.toX - truckX, this.cocoaRoute.toZ - truckZ) <= 4.2) {
          res.completed = {
            kind: 'cocoa',
            title: 'Hot Cider Delivered!',
            coins: this.rewardCoins,
            bonusTime: 12,
            fullBoost: false,
            x: this.cocoaRoute.toX,
            z: this.cocoaRoute.toZ,
          };
          this.clearCurrentVisuals();
          this.activeKind = null;
          this.cooldownTimer = 8.5;
        }
      }
    }

    return res;
  }
}
