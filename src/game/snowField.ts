import * as THREE from 'three';
import {
  CENTER_ISLAND_RADIUS,
  CLOCKTOWER,
  GARAGE_PAD,
  isPlowableRoad,
  MARKET_STALLS,
  PLAYABLE_HALF,
  PLAYABLE_WORLD_SIZE,
  SKATING_POND,
} from './townLayout';
import { ProceduralTextureSet } from './textures';
import { CompactDriftTuple, decodeFlagsRle, encodeFlagsRle } from './storage';

export const SNOW_GRID_SEGMENTS = 320;
const GRID_SEGMENTS = SNOW_GRID_SEGMENTS;
const GRID_VERTS = GRID_SEGMENTS + 1;
const CELL_SIZE = PLAYABLE_WORLD_SIZE / GRID_SEGMENTS;
const CLEAR_THRESHOLD = 0.22;
const MAX_SWEEP_SAMPLES = 12;

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq < 0.00001) return Math.hypot(px - bx, pz - bz);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / abLenSq));
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return Math.hypot(px - cx, pz - cz);
}

export interface SnowDriftNode {
  x: number;
  z: number;
  radius: number;
  active: boolean;
  golden: boolean;
  scale: number;
}

interface ParticleState {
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
  kind: 'snow' | 'spark' | 'salt' | 'smoke' | 'steam' | 'wood' | 'pine';
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Manages the real-time deformable 380m × 380m 3D snow blanket (with PBR crystal-glitter shader),
 * continuous rear-wheel tire tracks, smashable 3D snowdrifts & golden stars, and pooled particles.
 */
export class SnowFieldSystem {
  public readonly snowMesh: THREE.Mesh;
  public readonly driftMesh: THREE.InstancedMesh;
  public readonly goldenMesh: THREE.InstancedMesh;
  public readonly tireTrackMesh: THREE.InstancedMesh;
  public readonly particleMesh: THREE.InstancedMesh;
  public readonly snowfallPoints: THREE.Points;

  private readonly geometry: THREE.PlaneGeometry;
  private readonly snowDepth: Float32Array;
  private readonly initialRoadMask: Uint8Array;
  private readonly pondMask: Uint8Array;
  private readonly clearedFlags: Uint8Array;
  private totalRoadCells = 0;
  private clearedRoadCells = 0;

  private drifts: SnowDriftNode[] = [];
  private readonly maxDrifts = 150;
  private readonly maxGolden = 34;

  // Persistent tire track marks left behind rear wheels during drifts & drives
  private readonly maxTracks = 420;
  private trackCursor = 0;
  private lastTrackX = 999;
  private lastTrackZ = 999;

  private readonly particles: ParticleState[] = [];
  private readonly maxParticles = 540;
  private particleCursor = 0;

  private readonly snowfallCount = 920;
  private readonly snowfallPos: Float32Array;
  private readonly snowfallSpeed: Float32Array;

  private dirtyGeo = false;

  // Preallocated sweep-sample buffers (zero GC per frame)
  private readonly sweepBx = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepBz = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepTx = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepTz = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepRx = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepRz = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepFx = new Float32Array(MAX_SWEEP_SAMPLES);
  private readonly sweepFz = new Float32Array(MAX_SWEEP_SAMPLES);

  constructor(textures: ProceduralTextureSet) {
    // 1. Subdivided 3D Snow Blanket Plane spanning 380m × 380m
    this.geometry = new THREE.PlaneGeometry(
      PLAYABLE_WORLD_SIZE,
      PLAYABLE_WORLD_SIZE,
      GRID_SEGMENTS,
      GRID_SEGMENTS,
    );
    this.geometry.rotateX(-Math.PI / 2);

    const vertCount = GRID_VERTS * GRID_VERTS;
    this.snowDepth = new Float32Array(vertCount);
    this.initialRoadMask = new Uint8Array(vertCount);
    this.pondMask = new Uint8Array(vertCount);
    this.clearedFlags = new Uint8Array(vertCount);

    const colors = new Float32Array(vertCount * 3);
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < vertCount; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const pdx = (wx - SKATING_POND.x) / (SKATING_POND.radiusX + 0.6);
      const pdz = (wz - SKATING_POND.z) / (SKATING_POND.radiusZ + 0.6);
      if (pdx * pdx + pdz * pdz <= 1.0) {
        this.pondMask[i] = 1;
      }
      if (isPlowableRoad(wx, wz)) {
        this.initialRoadMask[i] = 1;
        this.totalRoadCells++;
      }
    }

    // PBR snow material with subtle glittering sun-crystal micro-sparkle injection
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.snowSparkle,
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.04,
    });
    snowMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vSnowWorldPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vSnowWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vSnowWorldPos;
           float snowHash(vec2 p) {
             return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
           }`,
        )
        .replace(
          '#include <dithering_fragment>',
          `vec2 cell = floor(vSnowWorldPos.xz * 7.5);
           float rnd = snowHash(cell);
           vec3 viewDirSparkle = normalize(cameraPosition - vSnowWorldPos);
           float shimmer = pow(max(0.0, sin(rnd * 62.8 + dot(viewDirSparkle.xz, cell) * 0.45)), 24.0);
           float sparkle = step(0.92, rnd) * shimmer * step(0.04, vSnowWorldPos.y);
           gl_FragColor.rgb += vec3(1.0, 0.97, 0.9) * sparkle * 0.55;
           #include <dithering_fragment>`,
        );
    };

    this.snowMesh = new THREE.Mesh(this.geometry, snowMat);
    this.snowMesh.receiveShadow = true;
    this.snowMesh.castShadow = false;

    // 2. Smashable Deep Snowdrifts
    const driftGeo = new THREE.DodecahedronGeometry(0.95, 1);
    driftGeo.scale(1.25, 0.52, 1.1);
    const driftMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.8,
      metalness: 0.02,
      flatShading: true,
    });
    this.driftMesh = new THREE.InstancedMesh(driftGeo, driftMat, this.maxDrifts);
    this.driftMesh.castShadow = true;
    this.driftMesh.receiveShadow = true;
    this.driftMesh.frustumCulled = false;

    // 3. Golden Bonus Stars
    const goldGeo = new THREE.OctahedronGeometry(0.76, 0);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
      roughness: 0.22,
      metalness: 0.72,
    });
    this.goldenMesh = new THREE.InstancedMesh(goldGeo, goldMat, this.maxGolden);
    this.goldenMesh.castShadow = true;
    this.goldenMesh.frustumCulled = false;

    // 4. Tire Track Decals (InstancedMesh stamped behind rear wheels)
    const trackGeo = new THREE.PlaneGeometry(0.46, 0.95);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshBasicMaterial({
      color: 0x1f2d3d,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.tireTrackMesh = new THREE.InstancedMesh(trackGeo, trackMat, this.maxTracks);
    this.tireTrackMesh.frustumCulled = false;
    this.clearTracks();

    // 5. Pooled Snow Clods, Sparks, Salt, Smoke, Wood & Pine Needles
    const partGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const partMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.05,
    });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, this.maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(this.maxParticles * 3),
      3,
    );

    for (let i = 0; i < this.maxParticles; i++) {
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
        size: 1,
        kind: 'snow',
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    // 6. Atmospheric Falling Snowflakes (re-centered around focus truck/camera)
    this.snowfallPos = new Float32Array(this.snowfallCount * 3);
    this.snowfallSpeed = new Float32Array(this.snowfallCount);
    for (let i = 0; i < this.snowfallCount; i++) {
      this.snowfallPos[i * 3] = (Math.random() - 0.5) * 140;
      this.snowfallPos[i * 3 + 1] = Math.random() * 28;
      this.snowfallPos[i * 3 + 2] = (Math.random() - 0.5) * 140;
      this.snowfallSpeed[i] = 2.4 + Math.random() * 2.6;
    }
    const sfGeo = new THREE.BufferGeometry();
    sfGeo.setAttribute('position', new THREE.BufferAttribute(this.snowfallPos, 3));
    const sfMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.34,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.snowfallPoints = new THREE.Points(sfGeo, sfMat);
    this.snowfallPoints.frustumCulled = false;

    this.resetForShift(1.0, 84);
  }

  private clearTracks(): void {
    _dummy.position.set(0, -40, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < this.maxTracks; i++) {
      this.tireTrackMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.tireTrackMesh.instanceMatrix.needsUpdate = true;
    this.trackCursor = 0;
    this.lastTrackX = 999;
    this.lastTrackZ = 999;
  }

  public stampTireTracks(
    truckX: number,
    truckZ: number,
    truckYaw: number,
    rightX: number,
    rightZ: number,
    forwardX: number,
    forwardZ: number,
    isDrifting: boolean,
  ): void {
    const dist = Math.hypot(truckX - this.lastTrackX, truckZ - this.lastTrackZ);
    if (dist < (isDrifting ? 0.55 : 0.95)) return;
    this.lastTrackX = truckX;
    this.lastTrackZ = truckZ;

    const rearX = truckX - forwardX * 1.24;
    const rearZ = truckZ - forwardZ * 1.24;
    for (const side of [-1.02, 1.02]) {
      const idx = this.trackCursor;
      this.trackCursor = (this.trackCursor + 1) % this.maxTracks;
      _dummy.position.set(rearX + rightX * side, 0.032, rearZ + rightZ * side);
      _dummy.rotation.set(0, truckYaw, 0);
      _dummy.scale.set(isDrifting ? 1.28 : 0.92, 1, isDrifting ? 1.15 : 1.0);
      _dummy.updateMatrix();
      this.tireTrackMesh.setMatrixAt(idx, _dummy.matrix);
    }
    this.tireTrackMesh.instanceMatrix.needsUpdate = true;
  }

  public resetForShift(depthMultiplier: number, driftCount: number): void {
    this.clearedRoadCells = 0;
    this.clearTracks();
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const col = this.geometry.attributes.color as THREE.BufferAttribute;

    for (let i = 0; i < this.snowDepth.length; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const isRoad = this.initialRoadMask[i] === 1;
      const noise =
        Math.sin(wx * 0.2) * Math.cos(wz * 0.18) * 0.14 +
        Math.sin(wx * 0.54 + wz * 0.44) * 0.06;

      // Keep the expanded frozen skating pond clear of snow so skaters glide on glossy ice!
      const inPond = this.pondMask[i] === 1;

      // Leave starting apron inside the Garage courtyard clear
      const inGarageStart = Math.hypot(wx - GARAGE_PAD.x, wz - GARAGE_PAD.z) < 5.6;

      if (inPond) {
        this.snowDepth[i] = 0;
        this.clearedFlags[i] = 0;
      } else if (isRoad && inGarageStart) {
        this.snowDepth[i] = 0;
        this.clearedFlags[i] = 1;
        this.clearedRoadCells++;
      } else if (isRoad) {
        this.snowDepth[i] = Math.max(0.55, (0.85 + noise) * depthMultiplier);
        this.clearedFlags[i] = 0;
      } else {
        this.snowDepth[i] = 1.15 + noise * 1.4;
        this.clearedFlags[i] = 0;
      }

      this.writeVertexVisual(i, pos, col, inPond);
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.dirtyGeo = false;

    this.drifts = [];
    const targetDrifts = Math.min(this.maxDrifts, driftCount);
    const targetGolden = Math.min(this.maxGolden, Math.max(14, Math.floor(driftCount * 0.25)));

    let attempts = 0;
    while (this.drifts.length < targetDrifts + targetGolden && attempts < 7500) {
      attempts++;
      const x = (Math.random() - 0.5) * 336;
      const z = (Math.random() - 0.5) * 336;
      if (!isPlowableRoad(x, z)) continue;
      if (Math.hypot(x, z) < CENTER_ISLAND_RADIUS + 2.2) continue;
      if (Math.hypot(x - GARAGE_PAD.x, z - GARAGE_PAD.z) < 10.5) continue;
      if (
        Math.abs(x - CLOCKTOWER.x) < CLOCKTOWER.halfW + 2.1 &&
        Math.abs(z - CLOCKTOWER.z) < CLOCKTOWER.halfD + 2.1
      ) {
        continue;
      }
      if (MARKET_STALLS.some((s) => Math.abs(x - s.x) < 4.2 && Math.abs(z - s.z) < 3.2)) {
        continue;
      }
      if (this.drifts.some((d) => Math.hypot(d.x - x, d.z - z) < 7.0)) continue;

      const isGolden = this.drifts.length >= targetDrifts;
      this.drifts.push({
        x,
        z,
        radius: isGolden ? 1.7 : 1.9,
        active: true,
        golden: isGolden,
        scale: isGolden ? 1.08 : 0.9 + Math.random() * 0.45,
      });
    }

    this.syncDriftInstances(0);
  }

  private writeVertexVisual(
    idx: number,
    pos: THREE.BufferAttribute,
    col: THREE.BufferAttribute,
    forceBelow = false,
  ): void {
    const d = this.snowDepth[idx];
    const isRoad = this.initialRoadMask[idx] === 1;

    if (forceBelow || this.pondMask[idx] === 1 || d <= CLEAR_THRESHOLD) {
      pos.setY(idx, -0.25);
      col.setXYZ(idx, 0.72, 0.84, 0.96);
    } else {
      const h = isRoad
        ? 0.07 + Math.min(0.85, d * 0.34)
        : 0.24 + Math.min(0.95, d * 0.38);
      pos.setY(idx, h);

      const t = THREE.MathUtils.clamp((d - 0.2) / 1.1, 0, 1);
      const r = THREE.MathUtils.lerp(0.8, 1.0, t);
      const g = THREE.MathUtils.lerp(0.89, 0.99, t);
      const b = THREE.MathUtils.lerp(0.99, 0.97, t);
      col.setXYZ(idx, r, g, b);
    }
  }

  public plowSweep(
    bladeX: number,
    bladeZ: number,
    prevBladeX: number,
    prevBladeZ: number,
    truckX: number,
    truckZ: number,
    rightX: number,
    rightZ: number,
    halfWidth: number,
    forwardX: number,
    forwardZ: number,
    speed: number,
    isDrifting: boolean,
    prevTruckX = truckX,
    prevTruckZ = truckZ,
    prevRightX = rightX,
    prevRightZ = rightZ,
    prevForwardX = forwardX,
    prevForwardZ = forwardZ,
  ): { newlyCleared: number; newlyClearedOffroad: number; snowVolume: number } {
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const col = this.geometry.attributes.color as THREE.BufferAttribute;

    const bladePadLat = halfWidth + 1.05;
    const bermInnerLat = bladePadLat + 0.65;
    const bermOuterLat = bladePadLat + 1.9;
    const bodyHalfW = Math.max(1.55, Math.min(bladePadLat, 1.95));
    const searchPad = Math.max(bermOuterLat, 2.8) + 1.6;

    const minWorldX = Math.min(bladeX, prevBladeX, truckX, prevTruckX) - searchPad;
    const maxWorldX = Math.max(bladeX, prevBladeX, truckX, prevTruckX) + searchPad;
    const minWorldZ = Math.min(bladeZ, prevBladeZ, truckZ, prevTruckZ) - searchPad;
    const maxWorldZ = Math.max(bladeZ, prevBladeZ, truckZ, prevTruckZ) + searchPad;

    const minGX = Math.max(0, Math.floor((minWorldX + PLAYABLE_HALF) / CELL_SIZE));
    const maxGX = Math.min(GRID_SEGMENTS, Math.ceil((maxWorldX + PLAYABLE_HALF) / CELL_SIZE));
    const minGZ = Math.max(0, Math.floor((minWorldZ + PLAYABLE_HALF) / CELL_SIZE));
    const maxGZ = Math.min(GRID_SEGMENTS, Math.ceil((maxWorldZ + PLAYABLE_HALF) / CELL_SIZE));

    const bladeMove = Math.hypot(bladeX - prevBladeX, bladeZ - prevBladeZ);
    const truckMove = Math.hypot(truckX - prevTruckX, truckZ - prevTruckZ);
    const prevYaw = Math.atan2(prevForwardX, prevForwardZ);
    const currYaw = Math.atan2(forwardX, forwardZ);
    const yawDelta = Math.atan2(Math.sin(currYaw - prevYaw), Math.cos(currYaw - prevYaw));
    const wingArc = Math.abs(yawDelta) * halfWidth;
    const totalSweepDist = Math.max(bladeMove, truckMove, wingArc);

    const subSteps =
      totalSweepDist > 0.35
        ? Math.min(MAX_SWEEP_SAMPLES - 1, Math.ceil(totalSweepDist / 0.45))
        : 1;
    const sampleCount = subSteps + 1;

    for (let s = 0; s < sampleCount; s++) {
      const t = s / subSteps;
      const yawT = prevYaw + yawDelta * t;
      this.sweepBx[s] = prevBladeX + (bladeX - prevBladeX) * t;
      this.sweepBz[s] = prevBladeZ + (bladeZ - prevBladeZ) * t;
      this.sweepTx[s] = prevTruckX + (truckX - prevTruckX) * t;
      this.sweepTz[s] = prevTruckZ + (truckZ - prevTruckZ) * t;
      if (s === 0) {
        this.sweepRx[s] = prevRightX;
        this.sweepRz[s] = prevRightZ;
        this.sweepFx[s] = prevForwardX;
        this.sweepFz[s] = prevForwardZ;
      } else if (s === subSteps) {
        this.sweepRx[s] = rightX;
        this.sweepRz[s] = rightZ;
        this.sweepFx[s] = forwardX;
        this.sweepFz[s] = forwardZ;
      } else {
        this.sweepFx[s] = Math.sin(yawT);
        this.sweepFz[s] = Math.cos(yawT);
        this.sweepRx[s] = Math.cos(yawT);
        this.sweepRz[s] = -Math.sin(yawT);
      }
    }

    let newlyCleared = 0;
    let newlyClearedOffroad = 0;
    let snowVolume = 0;

    for (let gz = minGZ; gz <= maxGZ; gz++) {
      const rowOffset = gz * GRID_VERTS;
      for (let gx = minGX; gx <= maxGX; gx++) {
        const idx = rowOffset + gx;
        if (this.pondMask[idx] === 1) continue;

        const wx = pos.getX(idx);
        const wz = pos.getZ(idx);

        // 1. Check continuous swept blade & chassis samples (position + interpolated heading from t=0..1)
        let inPlowCut = false;
        let inSideBerm = false;

        for (let s = 0; s < sampleCount; s++) {
          const srx = this.sweepRx[s];
          const srz = this.sweepRz[s];
          const sfx = this.sweepFx[s];
          const sfz = this.sweepFz[s];

          const dx = wx - this.sweepBx[s];
          const dz = wz - this.sweepBz[s];
          const absLat = Math.abs(dx * srx + dz * srz);
          const along = dx * sfx + dz * sfz;

          if (absLat <= bladePadLat && Math.abs(along) <= 1.85) {
            inPlowCut = true;
            break;
          }

          const tdx = wx - this.sweepTx[s];
          const tdz = wz - this.sweepTz[s];
          const bodyLat = Math.abs(tdx * srx + tdz * srz);
          const bodyAlong = tdx * sfx + tdz * sfz;
          if (bodyLat <= bodyHalfW && bodyAlong >= -2.15 && bodyAlong <= 2.75) {
            inPlowCut = true;
            break;
          }

          if (
            s === subSteps &&
            absLat >= bermInnerLat &&
            absLat <= bermOuterLat &&
            Math.abs(along) <= 1.25 &&
            speed > 2.2
          ) {
            inSideBerm = true;
          }
        }

        if (inPlowCut) {
          const prev = this.snowDepth[idx];
          if (prev > 0.05 || this.clearedFlags[idx] === 0) {
            const isRoad = this.initialRoadMask[idx] === 1;
            this.snowDepth[idx] = 0;
            if (prev > 0.05) snowVolume += prev;

            if (isRoad) {
              if (this.clearedFlags[idx] === 0) {
                this.clearedFlags[idx] = 1;
                this.clearedRoadCells++;
                newlyCleared++;
              }
            } else if (this.clearedFlags[idx] === 0) {
              this.clearedFlags[idx] = 2;
              newlyClearedOffroad++;
            }

            this.writeVertexVisual(idx, pos, col);
            this.dirtyGeo = true;
          }
        } else if (inSideBerm && this.clearedFlags[idx] === 0) {
          const cur = this.snowDepth[idx];
          if (cur > CLEAR_THRESHOLD && cur < 1.45) {
            this.snowDepth[idx] = Math.min(1.45, cur + 0.035);
            this.writeVertexVisual(idx, pos, col);
            this.dirtyGeo = true;
          }
        }
      }
    }

    if ((snowVolume > 0.18 && speed > 0.25) || newlyCleared > 0 || newlyClearedOffroad > 0) {
      const burstCount = Math.min(10, Math.max(2, Math.ceil(snowVolume * 0.85)));
      for (let i = 0; i < burstCount; i++) {
        const side = Math.random() > 0.5 ? 1 : -1;
        const lat = (Math.random() * 0.85 + 0.15) * halfWidth * side;
        const px = bladeX + rightX * lat + forwardX * 0.35;
        const pz = bladeZ + rightZ * lat + forwardZ * 0.35;
        const throwSide = side * (3.0 + Math.random() * 3.8 + speed * 0.22);
        this.spawnParticle(
          px,
          0.42 + Math.random() * 0.3,
          pz,
          rightX * throwSide + forwardX * (speed * 0.22) + (Math.random() - 0.5) * 1.4,
          3.2 + Math.random() * 3.2,
          rightZ * throwSide + forwardZ * (speed * 0.22) + (Math.random() - 0.5) * 1.4,
          0.45 + Math.random() * 0.3,
          0.75 + Math.random() * 0.75,
          isDrifting && Math.random() < 0.3 ? 'spark' : 'snow',
        );
      }
    }

    return { newlyCleared, newlyClearedOffroad, snowVolume };
  }

  public saltMelt(rearX: number, rearZ: number, radius: number): { newlyCleared: number } {
    if (radius <= 0.1) return { newlyCleared: 0 };
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const col = this.geometry.attributes.color as THREE.BufferAttribute;

    const minGX = Math.max(0, Math.floor((rearX - radius + PLAYABLE_HALF) / CELL_SIZE));
    const maxGX = Math.min(GRID_SEGMENTS, Math.ceil((rearX + radius + PLAYABLE_HALF) / CELL_SIZE));
    const minGZ = Math.max(0, Math.floor((rearZ - radius + PLAYABLE_HALF) / CELL_SIZE));
    const maxGZ = Math.min(GRID_SEGMENTS, Math.ceil((rearZ + radius + PLAYABLE_HALF) / CELL_SIZE));

    let newlyCleared = 0;
    const r2 = radius * radius;

    for (let gz = minGZ; gz <= maxGZ; gz++) {
      const rowOffset = gz * GRID_VERTS;
      for (let gx = minGX; gx <= maxGX; gx++) {
        const idx = rowOffset + gx;
        if (this.initialRoadMask[idx] === 0 || this.clearedFlags[idx] === 1) continue;
        const dx = pos.getX(idx) - rearX;
        const dz = pos.getZ(idx) - rearZ;
        if (dx * dx + dz * dz <= r2) {
          this.snowDepth[idx] = 0;
          this.clearedFlags[idx] = 1;
          this.clearedRoadCells++;
          newlyCleared++;
          this.writeVertexVisual(idx, pos, col);
          this.dirtyGeo = true;
        }
      }
    }

    if (Math.random() < 0.65) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.0;
      this.spawnParticle(
        rearX,
        0.55,
        rearZ,
        Math.cos(a) * spd,
        1.8 + Math.random() * 1.4,
        Math.sin(a) * spd,
        0.38,
        0.48,
        'salt',
      );
    }

    return { newlyCleared };
  }

  public checkDrifts(
    bladeX: number,
    bladeZ: number,
    prevBladeX: number,
    prevBladeZ: number,
    truckX: number,
    truckZ: number,
    bladeHalfWidth: number,
    prevTruckX = truckX,
    prevTruckZ = truckZ,
  ): { normalHits: number; goldenHits: number } {
    let normalHits = 0;
    let goldenHits = 0;
    const bladeHitPad = Math.max(bladeHalfWidth + 0.95, bladeHalfWidth * 0.92 + 1.35);
    const truckHitPad = 2.4;

    for (const d of this.drifts) {
      if (!d.active) continue;
      const bladeSegDist = pointToSegmentDist(d.x, d.z, prevBladeX, prevBladeZ, bladeX, bladeZ);
      const truckSegDist = pointToSegmentDist(d.x, d.z, prevTruckX, prevTruckZ, truckX, truckZ);
      if (bladeSegDist <= d.radius + bladeHitPad || truckSegDist <= d.radius + truckHitPad) {
        d.active = false;
        if (d.golden) goldenHits++;
        else normalHits++;

        const count = d.golden ? 16 : 12;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 2.8 + Math.random() * 4.5;
          this.spawnParticle(
            d.x,
            0.55,
            d.z,
            Math.cos(a) * spd,
            4.2 + Math.random() * 3.8,
            Math.sin(a) * spd,
            0.55 + Math.random() * 0.35,
            d.golden ? 0.95 : 1.05,
            d.golden ? 'spark' : 'snow',
          );
        }
      }
    }

    return { normalHits, goldenHits };
  }

  public exportShiftState(): {
    gridSegments: number;
    clearedFlagsRle: string;
    drifts: CompactDriftTuple[];
  } {
    return {
      gridSegments: GRID_SEGMENTS,
      clearedFlagsRle: encodeFlagsRle(this.clearedFlags),
      drifts: this.drifts.map((d) => [
        Math.round(d.x * 100) / 100,
        Math.round(d.z * 100) / 100,
        d.radius,
        d.active ? 1 : 0,
        d.golden ? 1 : 0,
        Math.round(d.scale * 100) / 100,
      ]),
    };
  }

  public restoreShiftState(
    depthMultiplier: number,
    gridSegments: number,
    clearedFlagsRle: string,
    drifts: CompactDriftTuple[],
  ): boolean {
    if (gridSegments !== GRID_SEGMENTS) return false;
    const decoded = decodeFlagsRle(clearedFlagsRle, this.clearedFlags.length);
    if (!decoded) return false;

    this.clearedRoadCells = 0;
    this.clearTracks();
    const pos = this.geometry.attributes.position as THREE.BufferAttribute;
    const col = this.geometry.attributes.color as THREE.BufferAttribute;

    for (let i = 0; i < this.snowDepth.length; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const isRoad = this.initialRoadMask[i] === 1;
      const inPond = this.pondMask[i] === 1;
      const flag = decoded[i];
      const noise =
        Math.sin(wx * 0.2) * Math.cos(wz * 0.18) * 0.14 +
        Math.sin(wx * 0.54 + wz * 0.44) * 0.06;

      if (inPond) {
        this.snowDepth[i] = 0;
        this.clearedFlags[i] = 0;
      } else if (isRoad && flag === 1) {
        this.snowDepth[i] = 0;
        this.clearedFlags[i] = 1;
        this.clearedRoadCells++;
      } else if (!isRoad && flag === 2) {
        this.snowDepth[i] = 0;
        this.clearedFlags[i] = 2;
      } else if (isRoad) {
        this.snowDepth[i] = Math.max(0.55, (0.85 + noise) * depthMultiplier);
        this.clearedFlags[i] = 0;
      } else {
        this.snowDepth[i] = 1.15 + noise * 1.4;
        this.clearedFlags[i] = 0;
      }

      this.writeVertexVisual(i, pos, col, inPond);
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.dirtyGeo = false;

    this.drifts = drifts.map(([x, z, radius, active, golden, scale]) => ({
      x,
      z,
      radius,
      active: active === 1,
      golden: golden === 1,
      scale,
    }));
    this.syncDriftInstances(0);
    return true;
  }

  public spawnCelebrationBurst(x: number, z: number): void {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 2.5 + Math.random() * 4.2;
      this.spawnParticle(
        x,
        0.9,
        z,
        Math.cos(a) * spd,
        5.0 + Math.random() * 3.5,
        Math.sin(a) * spd,
        0.75 + Math.random() * 0.35,
        0.95,
        i % 2 === 0 ? 'spark' : 'snow',
      );
    }
  }

  public spawnTreeFellBurst(x: number, z: number, scale = 1): void {
    const count = 20;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = (2.4 + Math.random() * 4.8) * scale;
      const kind: ParticleState['kind'] =
        i % 3 === 0 ? 'wood' : i % 3 === 1 ? 'pine' : 'snow';
      this.spawnParticle(
        x + (Math.random() - 0.5) * 0.8,
        0.7 + Math.random() * 2.1 * scale,
        z + (Math.random() - 0.5) * 0.8,
        Math.cos(a) * spd,
        3.6 + Math.random() * 4.4,
        Math.sin(a) * spd,
        0.65 + Math.random() * 0.45,
        kind === 'wood' ? 0.82 : 1.05,
        kind,
      );
    }
  }

  public spawnChimneySmoke(chimneyTop: THREE.Vector3): void {
    this.spawnParticle(
      chimneyTop.x + (Math.random() - 0.5) * 0.25,
      chimneyTop.y,
      chimneyTop.z + (Math.random() - 0.5) * 0.25,
      0.55 + Math.random() * 0.35,
      1.25 + Math.random() * 0.5,
      -0.25 + (Math.random() - 0.5) * 0.3,
      2.2 + Math.random() * 0.8,
      1.45,
      'smoke',
    );
  }

  public spawnCocoaSteam(x: number, z: number): void {
    this.spawnParticle(
      x + (Math.random() - 0.5) * 0.5,
      1.9,
      z + (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.6,
      1.8 + Math.random() * 0.6,
      (Math.random() - 0.5) * 0.6,
      0.85,
      0.8,
      'steam',
    );
  }

  public spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    size: number,
    kind: ParticleState['kind'],
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0;
    p.maxLife = maxLife;
    p.size = size;
    p.kind = kind;
  }

  public getClearedPercent(): number {
    if (this.totalRoadCells === 0) return 0;
    return Math.min(100, (this.clearedRoadCells / this.totalRoadCells) * 100);
  }

  public getDepthAt(wx: number, wz: number): number {
    const gx = Math.round((wx + PLAYABLE_HALF) / CELL_SIZE);
    const gz = Math.round((wz + PLAYABLE_HALF) / CELL_SIZE);
    if (gx < 0 || gx > GRID_SEGMENTS || gz < 0 || gz > GRID_SEGMENTS) return 1.0;
    return this.snowDepth[gz * GRID_VERTS + gx];
  }

  private syncDriftInstances(elapsed: number): void {
    let normalIdx = 0;
    let goldIdx = 0;

    for (const d of this.drifts) {
      if (d.golden) {
        if (goldIdx >= this.maxGolden) continue;
        if (d.active) {
          _dummy.position.set(d.x, 1.02 + Math.sin(elapsed * 3.2 + goldIdx) * 0.24, d.z);
          _dummy.rotation.set(0.35, elapsed * 2.2 + goldIdx, 0.25);
          _dummy.scale.setScalar(d.scale);
        } else {
          _dummy.position.set(0, -40, 0);
          _dummy.scale.setScalar(0.001);
        }
        _dummy.updateMatrix();
        this.goldenMesh.setMatrixAt(goldIdx++, _dummy.matrix);
      } else {
        if (normalIdx >= this.maxDrifts) continue;
        if (d.active) {
          _dummy.position.set(d.x, 0.26, d.z);
          _dummy.rotation.set(0, normalIdx * 1.1, 0);
          _dummy.scale.setScalar(d.scale);
        } else {
          _dummy.position.set(0, -40, 0);
          _dummy.scale.setScalar(0.001);
        }
        _dummy.updateMatrix();
        this.driftMesh.setMatrixAt(normalIdx++, _dummy.matrix);
      }
    }

    _dummy.position.set(0, -40, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    while (normalIdx < this.maxDrifts) {
      this.driftMesh.setMatrixAt(normalIdx++, _dummy.matrix);
    }
    while (goldIdx < this.maxGolden) {
      this.goldenMesh.setMatrixAt(goldIdx++, _dummy.matrix);
    }

    this.driftMesh.instanceMatrix.needsUpdate = true;
    this.goldenMesh.instanceMatrix.needsUpdate = true;
  }

  public update(dt: number, elapsed: number, focusX: number, focusZ: number, snowfallScale = 1): void {
    if (this.dirtyGeo) {
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.color.needsUpdate = true;
      this.dirtyGeo = false;
    }

    this.syncDriftInstances(elapsed);

    let anyParticleActive = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const ratio = p.life / p.maxLife;
      if (p.kind === 'smoke' || p.kind === 'steam') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const s = p.size * (0.55 + ratio * 1.1) * (1 - ratio * 0.72);
        _dummy.scale.setScalar(Math.max(0.05, s));
        _color.setHex(p.kind === 'steam' ? 0xfff0d4 : 0xdce6f2);
      } else {
        p.vy -= 14.5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.08) {
          p.y = 0.08;
          p.vy *= -0.25;
          p.vx *= 0.7;
          p.vz *= 0.7;
        }
        const s = p.size * (1 - ratio * 0.75);
        _dummy.scale.setScalar(Math.max(0.05, s));
        if (p.kind === 'spark') _color.setHex(0xffcf4d);
        else if (p.kind === 'salt') _color.setHex(0x8be0ff);
        else if (p.kind === 'wood') _color.setHex(0x8c5832);
        else if (p.kind === 'pine') _color.setHex(0x215b42);
        else _color.setHex(0xf8fbff);
      }

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 4, p.life * 3, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _color);
    }

    if (anyParticleActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    const sfAttr = this.snowfallPoints.geometry.attributes.position as THREE.BufferAttribute;
    const windX = 1.65 * snowfallScale;
    const windZ = 0.7 * snowfallScale;
    for (let i = 0; i < this.snowfallCount; i++) {
      let x = this.snowfallPos[i * 3] + (windX + Math.sin(elapsed + i) * 0.5) * dt;
      let y = this.snowfallPos[i * 3 + 1] - this.snowfallSpeed[i] * snowfallScale * dt;
      let z = this.snowfallPos[i * 3 + 2] + windZ * dt;

      if (y < 0.2) {
        y = 24 + Math.random() * 6;
        x = focusX + (Math.random() - 0.5) * 114;
        z = focusZ + (Math.random() - 0.5) * 114;
      }

      this.snowfallPos[i * 3] = x;
      this.snowfallPos[i * 3 + 1] = y;
      this.snowfallPos[i * 3 + 2] = z;
    }
    sfAttr.needsUpdate = true;
  }

  public dispose(): void {
    this.geometry.dispose();
    (this.snowMesh.material as THREE.Material).dispose();
    this.driftMesh.geometry.dispose();
    (this.driftMesh.material as THREE.Material).dispose();
    this.goldenMesh.geometry.dispose();
    (this.goldenMesh.material as THREE.Material).dispose();
    this.tireTrackMesh.geometry.dispose();
    (this.tireTrackMesh.material as THREE.Material).dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.snowfallPoints.geometry.dispose();
    (this.snowfallPoints.material as THREE.Material).dispose();
  }
}
