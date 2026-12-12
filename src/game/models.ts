import * as THREE from 'three';
import { PAINT_CATALOG, PaintId, UpgradeLevels } from './types';
import { ProceduralTextureSet } from './textures';
import {
  ChaletPlacement,
  CLOCKTOWER,
  FENCE_BOUND,
  GARAGE_BUILDING,
  GRAND_THEATER,
  MARKET_STALLS,
  PARK_GAZEBO,
  PineTreeSeed,
  SKATING_POND,
  STRING_LIGHT_SPANS,
  WELCOME_ARCHES,
  WINTER_MARKET_CENTER,
} from './townLayout';

export interface TruckVisualRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  plowGroup: THREE.Group;
  bladeMain: THREE.Mesh;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  bladeGoldTrim: THREE.Mesh;
  ramBarGroup: THREE.Group;
  scoopSnowPile: THREE.Mesh;
  beaconSpinner: THREE.Group;
  turboExhausts: THREE.Group;
  spreaderHopper: THREE.Group;
  spreaderDisc: THREE.Mesh;
  comboLightbar: THREE.Group;
  armorCageGroup: THREE.Group;
  nitroTankGroup: THREE.Group;
  airhornGroup: THREE.Group;
  tipJarGroup: THREE.Group;
  wheelPivots: THREE.Group[];
  wheelMeshes: THREE.Group[];
  tireChainGroups: THREE.Group[];
  bodyPaintMat: THREE.MeshStandardMaterial;
  accentPaintMat: THREE.MeshStandardMaterial;
  tailLightMat: THREE.MeshStandardMaterial;
  boostFlameLeft: THREE.Mesh;
  boostFlameRight: THREE.Mesh;
  applyUpgrades: (upgrades: UpgradeLevels, paint: PaintId) => void;
}

/**
 * Procedural Alpenglow Sky Dome sized generously for the 380m × 380m valley + outer mountain ring.
 */
export function createAlpenglowSkyDome(): {
  mesh: THREE.Mesh;
  setPalette: (topHex: string, horizonHex: string) => void;
} {
  const uniforms = {
    uTopColor: { value: new THREE.Color('#355D8C') },
    uHorizonColor: { value: new THREE.Color('#F4C9A8') },
    uBottomColor: { value: new THREE.Color('#DCE8F4') },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.2, 1.0);
        vec3 col;
        if (h >= 0.0) {
          float t = pow(clamp(h * 1.45, 0.0, 1.0), 0.65);
          col = mix(uHorizonColor, uTopColor, t);
          vec3 sunDir = normalize(vec3(0.55, 0.32, 0.42));
          float sunGlow = pow(max(dot(dir, sunDir), 0.0), 10.0);
          col += vec3(1.0, 0.84, 0.58) * sunGlow * 0.42;
        } else {
          col = mix(uHorizonColor, uBottomColor, clamp(-h * 5.0, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(470, 24, 16), mat);
  return {
    mesh,
    setPalette: (topHex: string, horizonHex: string) => {
      uniforms.uTopColor.value.set(topHex);
      uniforms.uHorizonColor.value.set(horizonHex);
    },
  };
}

/**
 * Builds the hero procedural 3D snowplow truck with progressive 10-level visual hardware tiers.
 */
export function createSnowplowTruck(textures: ProceduralTextureSet): TruckVisualRig {
  const root = new THREE.Group();

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 5.8),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.035;
  root.add(shadowMesh);

  const beamMat = new THREE.MeshBasicMaterial({
    map: textures.headlightBeam,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const side of [-0.72, 0.72]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.6), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(side, 0.16, 6.4);
    root.add(beam);
  }

  const bodyPaintMat = new THREE.MeshStandardMaterial({
    color: 0xc43b2b,
    roughness: 0.3,
    metalness: 0.24,
  });
  const accentPaintMat = new THREE.MeshStandardMaterial({
    color: 0xe9ad3b,
    roughness: 0.36,
    metalness: 0.32,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1d2631,
    roughness: 0.74,
    metalness: 0.44,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2ebf5,
    roughness: 0.14,
    metalness: 0.94,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x203952,
    emissive: 0x2a1e10,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    metalness: 0.7,
  });
  const woodBedMat = new THREE.MeshStandardMaterial({
    color: 0x825331,
    roughness: 0.82,
    metalness: 0.04,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x171b20,
    roughness: 0.9,
    metalness: 0.05,
  });
  const steelBladeMat = new THREE.MeshStandardMaterial({
    color: 0xefb22c,
    roughness: 0.34,
    metalness: 0.56,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.42,
    metalness: 0.28,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8de,
    emissive: 0xffe49e,
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xd92626,
    emissive: 0xff2a2a,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const amberEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xffb324,
    emissive: 0xff9f1a,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b43c,
    roughness: 0.22,
    metalness: 0.88,
  });
  const armorSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4856,
    roughness: 0.45,
    metalness: 0.78,
  });

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.52;
  root.add(bodyGroup);

  // 1. Chassis Frame + Side Running Boards
  const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.32, 4.05), chassisMat);
  frameMesh.position.set(0, 0.16, -0.04);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  bodyGroup.add(frameMesh);

  for (const side of [-1, 1]) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 1.55), chromeMat);
    step.position.set(side * 1.0, 0.1, 0.05);
    bodyGroup.add(step);
  }

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.28, 0.32), chromeMat);
  frontBumper.position.set(0, 0.22, 2.02);
  frontBumper.castShadow = true;
  bodyGroup.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.24), chassisMat);
  rearBumper.position.set(0, 0.2, -2.12);
  rearBumper.castShadow = true;
  bodyGroup.add(rearBumper);

  // 2. Sculpted Vintage Hood + Grille + Headlights
  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.72, 1.36), bodyPaintMat);
  hoodMesh.position.set(0, 0.68, 1.24);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  bodyGroup.add(hoodMesh);

  const hoodTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 1.22), chromeMat);
  hoodTrim.position.set(0, 1.06, 1.24);
  bodyGroup.add(hoodTrim);

  const grilleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.42, 0.1), chromeMat);
  grilleMesh.position.set(0, 0.64, 1.94);
  bodyGroup.add(grilleMesh);

  const lampBezelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12);
  lampBezelGeo.rotateX(Math.PI / 2);
  const lampLensGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.14, 12);
  lampLensGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const bezel = new THREE.Mesh(lampBezelGeo, chromeMat);
    bezel.position.set(side * 0.72, 0.68, 1.93);
    bodyGroup.add(bezel);
    const lens = new THREE.Mesh(lampLensGeo, headlightMat);
    lens.position.set(side * 0.72, 0.68, 1.95);
    bodyGroup.add(lens);
  }

  // 3. Cozy Cab + Snow-Dusted Roof Cap
  const cabinLower = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.74, 1.5), bodyPaintMat);
  cabinLower.position.set(0, 0.7, 0.05);
  cabinLower.castShadow = true;
  bodyGroup.add(cabinLower);

  const cabinUpper = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.72, 1.36), bodyPaintMat);
  cabinUpper.position.set(0, 1.38, 0.02);
  cabinUpper.castShadow = true;
  bodyGroup.add(cabinUpper);

  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.15, 1.46),
    new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.76, metalness: 0.02 }),
  );
  roofCap.position.set(0, 1.78, 0.02);
  roofCap.castShadow = true;
  bodyGroup.add(roofCap);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.54, 0.08), glassMat);
  windshield.position.set(0, 1.38, 0.68);
  windshield.rotation.x = -0.14;
  bodyGroup.add(windshield);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.34), bodyPaintMat);
  visor.position.set(0, 1.68, 0.76);
  visor.rotation.x = 0.2;
  bodyGroup.add(visor);

  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.08), glassMat);
  rearWindow.position.set(0, 1.38, -0.65);
  bodyGroup.add(rearWindow);

  for (const side of [-1, 1]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.92), glassMat);
    sideWin.position.set(side * 0.91, 1.38, 0.04);
    bodyGroup.add(sideWin);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.1), chromeMat);
    mirror.position.set(side * 1.1, 1.24, 0.45);
    bodyGroup.add(mirror);
  }

  // 4. Timber-Rail Cargo Bed
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.24, 1.56), bodyPaintMat);
  bedFloor.position.set(0, 0.46, -1.36);
  bedFloor.castShadow = true;
  bodyGroup.add(bedFloor);

  for (const side of [-1, 1]) {
    const bedWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 1.54), woodBedMat);
    bedWall.position.set(side * 0.91, 0.82, -1.36);
    bedWall.castShadow = true;
    bodyGroup.add(bedWall);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), tailLightMat);
    tl.position.set(side * 0.72, 0.48, -2.13);
    bodyGroup.add(tl);
  }
  const tailGate = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.46, 0.12), bodyPaintMat);
  tailGate.position.set(0, 0.78, -2.08);
  tailGate.castShadow = true;
  bodyGroup.add(tailGate);

  // 5. Rotating Amber Roof Beacon
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 12), chassisMat);
  beaconBase.position.set(0, 1.88, 0.12);
  bodyGroup.add(beaconBase);

  const beaconSpinner = new THREE.Group();
  beaconSpinner.position.set(0, 2.02, 0.12);
  beaconSpinner.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 12), amberEmissiveMat));
  beaconSpinner.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), amberEmissiveMat));
  bodyGroup.add(beaconSpinner);

  // 6. Upgradeable Exhaust Stacks & Hood Scoop
  const turboExhausts = new THREE.Group();
  const pipeGeo = new THREE.CylinderGeometry(0.08, 0.09, 1.65, 10);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 });
  const flameGeo = new THREE.ConeGeometry(0.12, 0.65, 8);
  const boostFlameLeft = new THREE.Mesh(flameGeo, flameMat);
  const boostFlameRight = new THREE.Mesh(flameGeo, flameMat);

  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.position.set(side * 1.03, 1.38, -0.68);
    pipe.castShadow = true;
    turboExhausts.add(pipe);

    const flame = side === -1 ? boostFlameLeft : boostFlameRight;
    flame.position.set(side * 1.03, 2.4, -0.68);
    flame.visible = false;
    turboExhausts.add(flame);
  }
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.62), chromeMat);
  scoop.position.set(0, 1.12, 1.28);
  turboExhausts.add(scoop);
  turboExhausts.visible = false;
  bodyGroup.add(turboExhausts);

  // 7. Upgradeable Rear Salt Spreader Hopper + Spinning Chute Disc
  const spreaderHopper = new THREE.Group();
  const hopperBox = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.44, 0.78, 4), accentPaintMat);
  hopperBox.rotation.y = Math.PI / 4;
  hopperBox.position.set(0, 1.04, -1.35);
  hopperBox.castShadow = true;
  spreaderHopper.add(hopperBox);

  const saltMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: 0.65 }),
  );
  saltMound.scale.set(1.0, 0.45, 1.0);
  saltMound.position.set(0, 1.42, -1.35);
  spreaderHopper.add(saltMound);

  const spreaderDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), chromeMat);
  spreaderDisc.position.set(0, 0.38, -2.35);
  spreaderDisc.add(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.06), chassisMat));
  spreaderHopper.add(spreaderDisc);
  spreaderHopper.visible = false;
  bodyGroup.add(spreaderHopper);

  // 8. Upgradeable Combo Drift Lightbar
  const comboLightbar = new THREE.Group();
  const barRail = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.1, 0.22), chassisMat);
  barRail.position.set(0, 1.9, 0.48);
  comboLightbar.add(barRail);
  for (const offset of [-0.62, -0.22, 0.22, 0.62]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), amberEmissiveMat);
    pod.position.set(offset, 2.02, 0.48);
    comboLightbar.add(pod);
  }
  comboLightbar.visible = false;
  bodyGroup.add(comboLightbar);

  // 8b. Reinforced Cab Armor Cage
  const armorCageGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    for (const zOff of [-0.26, 0.04, 0.34]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), armorSteelMat);
      bar.position.set(side * 0.99, 1.38, zOff);
      armorCageGroup.add(bar);
    }
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 1.34), armorSteelMat);
    plate.position.set(side * 1.03, 0.7, 0.05);
    armorCageGroup.add(plate);
  }
  for (const xOff of [-0.55, 0, 0.55]) {
    const fBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.06), armorSteelMat);
    fBar.position.set(xOff, 1.38, 0.76);
    fBar.rotation.x = -0.14;
    armorCageGroup.add(fBar);
  }
  armorCageGroup.visible = false;
  bodyGroup.add(armorCageGroup);

  // 8c. Cryo Nitro Tanks
  const nitroTankGroup = new THREE.Group();
  const nitroMat = new THREE.MeshStandardMaterial({
    color: 0x1d8cf8,
    emissive: 0x0b4c94,
    emissiveIntensity: 0.5,
    roughness: 0.24,
    metalness: 0.62,
  });
  const tankGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.12, 12);
  tankGeo.rotateX(Math.PI / 2);
  for (const side of [-0.46, 0.46]) {
    const tank = new THREE.Mesh(tankGeo, nitroMat);
    tank.position.set(side, 0.84, -1.32);
    tank.castShadow = true;
    nitroTankGroup.add(tank);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), chromeMat);
    cap.position.set(side, 0.84, -0.76);
    nitroTankGroup.add(cap);
  }
  nitroTankGroup.visible = false;
  bodyGroup.add(nitroTankGroup);

  // 8d. Alpine Brass Airhorns
  const airhornGroup = new THREE.Group();
  const trumpetGeo = new THREE.ConeGeometry(0.16, 0.72, 12);
  trumpetGeo.rotateX(-Math.PI / 2);
  for (const side of [-0.62, 0.62]) {
    const horn = new THREE.Mesh(trumpetGeo, brassMat);
    horn.position.set(side, 1.98, 0.18);
    horn.castShadow = true;
    airhornGroup.add(horn);
  }
  airhornGroup.visible = false;
  bodyGroup.add(airhornGroup);

  // 8e. Village Bounty Bell & Gold Crest Emblem
  const tipJarGroup = new THREE.Group();
  const goldBell = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 10), brassMat);
  goldBell.position.set(0, 1.94, 0.72);
  tipJarGroup.add(goldBell);
  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 12), brassMat);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.set(0, 1.82, 0.72);
  tipJarGroup.add(goldRing);
  tipJarGroup.visible = false;
  bodyGroup.add(tipJarGroup);

  // 9. Curved Steel Snowplow Blade + Wings + Elite Brass Crest + Lumberjack Ram Bar
  const plowGroup = new THREE.Group();
  plowGroup.position.set(0, 0.05, 2.34);
  bodyGroup.add(plowGroup);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.72), chassisMat);
    arm.position.set(side * 0.56, 0.28, -0.2);
    arm.rotation.y = side * -0.22;
    plowGroup.add(arm);
  }

  const bladeCurve = new THREE.Shape();
  bladeCurve.moveTo(0, 0);
  bladeCurve.quadraticCurveTo(-0.34, 0.48, 0.08, 0.96);
  bladeCurve.lineTo(0.2, 0.92);
  bladeCurve.quadraticCurveTo(-0.18, 0.48, 0.14, 0.02);
  bladeCurve.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeCurve, {
    depth: 3.1,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  bladeGeo.center();
  bladeGeo.rotateY(Math.PI / 2);

  const bladeMain = new THREE.Mesh(bladeGeo, steelBladeMat);
  bladeMain.position.set(0, 0.36, 0.25);
  bladeMain.castShadow = true;
  bladeMain.receiveShadow = true;
  plowGroup.add(bladeMain);

  const hazardStrip = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.18, 0.09), hazardMat);
  hazardStrip.position.set(0, 0.82, 0.26);
  bladeMain.add(hazardStrip);

  // Elite Tier (Lv 6+) Brass Crown Bar atop the snowplow blade
  const bladeGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.14, 0.16), brassMat);
  bladeGoldTrim.position.set(0, 0.96, 0.28);
  bladeGoldTrim.visible = false;
  bladeMain.add(bladeGoldTrim);

  const scoopSnowPile = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.52, 1),
    new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.85, flatShading: true }),
  );
  scoopSnowPile.scale.set(2.5, 0.7, 0.85);
  scoopSnowPile.position.set(0, 0.26, 0.54);
  scoopSnowPile.visible = false;
  plowGroup.add(scoopSnowPile);

  const wingGeo = new THREE.BoxGeometry(0.68, 0.84, 0.14);
  const leftWing = new THREE.Mesh(wingGeo, hazardMat);
  leftWing.position.set(-1.72, 0.36, 0.42);
  leftWing.rotation.y = 0.42;
  leftWing.castShadow = true;
  plowGroup.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, hazardMat);
  rightWing.position.set(1.72, 0.36, 0.42);
  rightWing.rotation.y = -0.42;
  rightWing.castShadow = true;
  plowGroup.add(rightWing);

  const ramBarGroup = new THREE.Group();
  const ramBarBeam = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.2, 0.22), armorSteelMat);
  ramBarBeam.position.set(0, 0.42, 0.62);
  ramBarBeam.castShadow = true;
  ramBarGroup.add(ramBarBeam);
  const toothGeo = new THREE.ConeGeometry(0.14, 0.56, 4);
  toothGeo.rotateX(Math.PI / 2);
  for (const xTooth of [-1.25, -0.62, 0, 0.62, 1.25]) {
    const tooth = new THREE.Mesh(toothGeo, chromeMat);
    tooth.position.set(xTooth, 0.42, 0.94);
    tooth.castShadow = true;
    ramBarGroup.add(tooth);
  }
  ramBarGroup.visible = false;
  plowGroup.add(ramBarGroup);

  // 10. Four Multi-Part Wheels + Gold Snow Chains
  const wheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Group[] = [];
  const tireChainGroups: THREE.Group[] = [];

  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-1.02, 0.48, 1.3, true],
    [1.02, 0.48, 1.3, true],
    [-1.04, 0.48, -1.24, false],
    [1.04, 0.48, -1.24, false],
  ];

  const tireGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.45, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const chainGeo = new THREE.TorusGeometry(0.48, 0.045, 6, 14);
  chainGeo.rotateY(Math.PI / 2);
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0xe9b836,
    roughness: 0.3,
    metalness: 0.82,
  });

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    root.add(pivot);

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);

    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.castShadow = true;
    spinGroup.add(tire);
    spinGroup.add(new THREE.Mesh(rimGeo, chromeMat));
    spinGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.42, 0.09), chassisMat));

    const chainGroup = new THREE.Group();
    for (const offset of [-0.12, 0.12]) {
      const ring = new THREE.Mesh(chainGeo, chainMat);
      ring.position.x = offset;
      chainGroup.add(ring);
    }
    chainGroup.visible = false;
    spinGroup.add(chainGroup);

    if (isFront) wheelPivots.push(pivot);
    wheelMeshes.push(spinGroup);
    tireChainGroups.push(chainGroup);
  }

  const applyUpgrades = (upgrades: UpgradeLevels, paint: PaintId) => {
    const paintOption = PAINT_CATALOG.find((p) => p.id === paint) ?? PAINT_CATALOG[0];
    bodyPaintMat.color.set(paintOption.hex);
    accentPaintMat.color.set(paintOption.accentHex);

    // 10-Level progressive visual scaling across all 10 hardware systems
    const bladeScaleX = 1 + (upgrades.blade - 1) * 0.135; // Lv1: 1.0 -> Lv10: 2.215
    bladeMain.scale.set(bladeScaleX, 1 + (upgrades.blade - 1) * 0.032, 1);
    bladeGoldTrim.visible = upgrades.blade >= 6;
    const showWings = upgrades.blade >= 2;
    leftWing.visible = showWings;
    rightWing.visible = showWings;
    const wingX = 1.56 * bladeScaleX + 0.24;
    leftWing.position.x = -wingX;
    rightWing.position.x = wingX;
    const wingScale = 0.85 + (upgrades.blade - 1) * 0.075;
    leftWing.scale.setScalar(wingScale);
    rightWing.scale.setScalar(wingScale);

    turboExhausts.visible = upgrades.engine >= 2;
    turboExhausts.scale.set(
      1 + Math.max(0, upgrades.engine - 5) * 0.05,
      0.86 + (upgrades.engine - 1) * 0.068,
      1 + Math.max(0, upgrades.engine - 5) * 0.05,
    );

    const tireScale = 1 + (upgrades.tires - 1) * 0.024;
    for (let i = 0; i < wheelMeshes.length; i++) {
      wheelMeshes[i].scale.set(1 + (upgrades.tires - 1) * 0.048, tireScale, tireScale);
      tireChainGroups[i].visible = upgrades.tires >= 2;
    }

    spreaderHopper.visible = upgrades.spreader >= 2;
    spreaderHopper.scale.setScalar(0.92 + Math.max(0, upgrades.spreader - 2) * 0.045);

    comboLightbar.visible = upgrades.comboAmp >= 2;
    comboLightbar.scale.set(1 + Math.max(0, upgrades.comboAmp - 2) * 0.03, 1, 1);

    ramBarGroup.visible = upgrades.ramBar >= 2;
    ramBarGroup.scale.set(
      1 + (upgrades.blade - 1) * 0.11,
      1 + Math.max(0, upgrades.ramBar - 2) * 0.045,
      1 + Math.max(0, upgrades.ramBar - 2) * 0.075,
    );

    armorCageGroup.visible = upgrades.armor >= 2;
    armorCageGroup.scale.setScalar(1 + Math.max(0, upgrades.armor - 5) * 0.015);

    nitroTankGroup.visible = upgrades.nitroTank >= 2;
    nitroTankGroup.scale.setScalar(0.94 + Math.max(0, upgrades.nitroTank - 2) * 0.035);

    airhornGroup.visible = upgrades.airhorn >= 2;
    airhornGroup.scale.setScalar(1 + Math.max(0, upgrades.airhorn - 2) * 0.065);

    tipJarGroup.visible = upgrades.tipJar >= 2;
    tipJarGroup.scale.setScalar(1 + Math.max(0, upgrades.tipJar - 2) * 0.06);
  };

  return {
    root,
    bodyGroup,
    plowGroup,
    bladeMain,
    leftWing,
    rightWing,
    bladeGoldTrim,
    ramBarGroup,
    scoopSnowPile,
    beaconSpinner,
    turboExhausts,
    spreaderHopper,
    spreaderDisc,
    comboLightbar,
    armorCageGroup,
    nitroTankGroup,
    airhornGroup,
    tipJarGroup,
    wheelPivots,
    wheelMeshes,
    tireChainGroups,
    bodyPaintMat,
    accentPaintMat,
    tailLightMat,
    boostFlameLeft,
    boostFlameRight,
    applyUpgrades,
  };
}

/**
 * Handcrafted Swiss Alpine Chalet with stone foundation, half-timber walls, shutters,
 * glowing amber windows, porch lantern, stacked firewood, snow cap, and stone chimney.
 */
export function createAlpineChalet(
  cfg: ChaletPlacement,
  textures: ProceduralTextureSet,
): { group: THREE.Group; chimneyTop: THREE.Vector3 } {
  const group = new THREE.Group();
  group.position.set(cfg.x, 0, cfg.z);
  group.rotation.y = cfg.rotationY;

  const { width: w, depth: d } = cfg;
  const wallH = cfg.variant === 'lodge' ? 3.85 : cfg.variant === 'bakery' ? 3.35 : 3.05;
  const roofH = cfg.variant === 'lodge' ? 2.85 : 2.35;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x737e89, roughness: 0.9, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: cfg.wallColor,
    map: textures.timberWall,
    roughness: 0.78,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x472a18, roughness: 0.84, metalness: 0.05 });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: cfg.variant === 'bakery' ? 0x9e3229 : 0x265442,
    roughness: 0.72,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: cfg.roofColor,
    map: textures.roofShingle,
    roughness: 0.74,
    metalness: 0.08,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.84, metalness: 0.02 });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffd780,
    emissive: 0xffa630,
    emissiveIntensity: 1.65,
    roughness: 0.22,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.72, d + 0.2), stoneMat);
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
  walls.position.y = 0.72 + wallH * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  const roofShape = new THREE.Shape();
  const overhangX = w * 0.5 + 0.75;
  roofShape.moveTo(-overhangX, 0);
  roofShape.lineTo(0, roofH);
  roofShape.lineTo(overhangX, 0);
  roofShape.closePath();

  const roofDepth = d + 1.2;
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: roofDepth, bevelEnabled: false });
  roofGeo.translate(0, 0, -roofDepth / 2);

  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.y = 0.66 + wallH;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  const snowShape = new THREE.Shape();
  const sX = overhangX + 0.14;
  snowShape.moveTo(-sX, -0.06);
  snowShape.lineTo(0, roofH + 0.42);
  snowShape.lineTo(sX, -0.06);
  snowShape.lineTo(sX - 0.18, -0.24);
  snowShape.lineTo(0, roofH + 0.08);
  snowShape.lineTo(-(sX - 0.18), -0.24);
  snowShape.closePath();

  const snowGeo = new THREE.ExtrudeGeometry(snowShape, {
    depth: roofDepth + 0.22,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  snowGeo.translate(0, 0, -(roofDepth + 0.22) / 2);
  const snowCap = new THREE.Mesh(snowGeo, snowMat);
  snowCap.position.y = 0.74 + wallH;
  snowCap.castShadow = true;
  snowCap.receiveShadow = true;
  group.add(snowCap);

  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, wy, wz);
    winGroup.rotation.y = rotY;
    winGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.18, 0.12), trimMat));
    winGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.94, 0.14), warmWinMat));
    winGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.16), trimMat));
    winGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.16), trimMat));
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.12, 0.1), shutterMat);
      sh.position.set(s * 0.72, 0, 0.04);
      winGroup.add(sh);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.28), snowMat);
    sill.position.set(0, -0.62, 0.08);
    winGroup.add(sill);
    group.add(winGroup);
  };

  addWindow(-w * 0.27, 2.25, d * 0.5 + 0.03, 0);
  addWindow(w * 0.27, 2.25, d * 0.5 + 0.03, 0);
  addWindow(-w * 0.5 - 0.03, 2.25, 0, -Math.PI / 2);
  addWindow(w * 0.5 + 0.03, 2.25, 0, Math.PI / 2);
  if (cfg.variant === 'lodge') {
    addWindow(0, wallH + 1.28, d * 0.5 + 0.03, 0);
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.14, 2.05, 0.14), trimMat);
  door.position.set(0, 1.72, d * 0.5 + 0.03);
  group.add(door);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.22, 1.1), snowMat);
  awning.position.set(0, 2.98, d * 0.5 + 0.5);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  group.add(awning);

  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), warmWinMat);
  porchLamp.position.set(0.75, 2.55, d * 0.5 + 0.22);
  group.add(porchLamp);

  const logGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.85, 6);
  logGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(logGeo, trimMat);
    log.position.set(-w * 0.35 + (i % 2) * 0.22, 0.78 + Math.floor(i / 2) * 0.18, d * 0.5 + 0.24);
    group.add(log);
  }

  const chimX = w * 0.28;
  const chimZ = -d * 0.18;
  const chimH = wallH + roofH + 1.25;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.05, chimH, 1.05), stoneMat);
  chimney.position.set(chimX, chimH * 0.5 + 0.4, chimZ);
  chimney.castShadow = true;
  group.add(chimney);

  const chimRim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.22, 1.26), snowMat);
  chimRim.position.set(chimX, chimH + 0.45, chimZ);
  group.add(chimRim);

  const localTop = new THREE.Vector3(chimX, chimH + 0.7, chimZ);
  localTop.applyAxisAngle(new THREE.Vector3(0, 1, 0), cfg.rotationY);
  localTop.add(new THREE.Vector3(cfg.x, 0, cfg.z));

  return { group, chimneyTop: localTop };
}

/**
 * LANDMARK 1: Bustling Alpine Winter Market (NE Core)
 * 6 striped timber stalls with glowing counter lanterns, cider barrels, stacked crates,
 * snow-trimmed pitched canopies, and glowing central warming fire braziers.
 */
export function createAlpineWinterMarket(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4326, roughness: 0.84 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x472b17, roughness: 0.88 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.82 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffa62b,
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff8c2b,
    emissive: 0xff5a1f,
    emissiveIntensity: 2.5,
    roughness: 0.3,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x222c35, roughness: 0.52, metalness: 0.75 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb6814c, roughness: 0.86 });

  for (const s of MARKET_STALLS) {
    const stall = new THREE.Group();
    stall.position.set(s.x, 0, s.z);
    stall.rotation.y = s.rotationY;

    // Wooden counter & lower paneled timber booth (matches exact 4.6m × 2.6m OBB collider!)
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 2.5), timberMat);
    base.position.y = 0.575;
    base.castShadow = true;
    base.receiveShadow = true;
    stall.add(base);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.14, 2.7), darkWoodMat);
    counterTop.position.y = 1.18;
    counterTop.castShadow = true;
    stall.add(counterTop);

    // Back timber wall & 4 corner posts
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.0, 0.16), darkWoodMat);
    backWall.position.set(0, 2.1, -1.16);
    backWall.castShadow = true;
    stall.add(backWall);

    for (const [px, pz] of [[-2.15, -1.1], [2.15, -1.1], [-2.15, 1.1], [2.15, 1.1]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.18), darkWoodMat);
      post.position.set(px, 2.2, pz);
      post.castShadow = true;
      stall.add(post);
    }

    // Striped festive fabric pitched awning roof
    const matA = new THREE.MeshStandardMaterial({ color: s.awningColorA, roughness: 0.72 });
    const matB = new THREE.MeshStandardMaterial({ color: s.awningColorB, roughness: 0.76 });
    const stripeCount = 7;
    const stripeW = 5.1 / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(stripeW + 0.01, 0.14, 3.3),
        i % 2 === 0 ? matA : matB,
      );
      strip.position.set(-2.55 + stripeW * (i + 0.5), 3.32, 0.08);
      strip.rotation.x = 0.16;
      strip.castShadow = true;
      stall.add(strip);
    }

    // Snow ridge resting neatly along back eaves
    const snowRidge = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.18, 0.85), snowMat);
    snowRidge.position.set(0, 3.6, -1.05);
    snowRidge.rotation.x = 0.16;
    stall.add(snowRidge);

    // Hanging glowing counter lanterns & festive merchandise boxes/cider barrels
    for (const lx of [-1.35, 0, 1.35]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lanternMat);
      bulb.position.set(lx, 2.95, 1.18);
      stall.add(bulb);
    }

    // Merchandise on counter (crates + mulled cider keg)
    const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.52), crateMat);
    box1.position.set(-1.3, 1.46, 0.15);
    const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.48), crateMat);
    box2.position.set(1.25, 1.43, 0.1);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.58, 10), darkWoodMat);
    barrel.position.set(0.15, 1.54, 0.0);
    stall.add(box1, box2, barrel);

    group.add(stall);
  }

  // Two cozy iron warming braziers with glowing embers along the market courtyard flanks (clear of center lane!)
  for (const [bx, bz] of [[21.2, -34.0], [46.8, -34.0]]) {
    const brazier = new THREE.Group();
    brazier.position.set(bx, 0, bz);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.85, 8), ironMat);
    stand.position.y = 0.425;
    stand.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.38, 8), ironMat);
    bowl.position.y = 0.96;
    const embers = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), emberMat);
    embers.scale.set(1.1, 0.55, 1.1);
    embers.position.y = 1.18;
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 6.5),
      new THREE.MeshBasicMaterial({
        map: textures.warmGlow,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.07;
    brazier.add(stand, bowl, embers, pool);
    group.add(brazier);
  }

  // Warm atmospheric market square light
  const marketLight = new THREE.PointLight(0xffbe5e, 34, 38, 1.65);
  marketLight.position.set(WINTER_MARKET_CENTER.x, 7.5, WINTER_MARKET_CENTER.z);
  group.add(marketLight);

  return group;
}

/**
 * LANDMARK 2: Central Alpine Park — Expanded Frozen Skating Pond + Bandstand Gazebo + Park Benches (NW Core)
 */
export function createSkatingPond(): THREE.Group {
  const group = new THREE.Group();

  // A. Expanded Glossy Clearcoat Frozen Skating Pond
  const pondGroup = new THREE.Group();
  pondGroup.position.set(SKATING_POND.x, 0, SKATING_POND.z);

  const iceGeo = new THREE.CircleGeometry(1, 36);
  iceGeo.rotateX(-Math.PI / 2);
  iceGeo.scale(SKATING_POND.radiusX, 1, SKATING_POND.radiusZ);
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x9cd8f5,
    roughness: 0.07,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const iceMesh = new THREE.Mesh(iceGeo, iceMat);
  iceMesh.position.y = 0.08;
  iceMesh.receiveShadow = true;
  pondGroup.add(iceMesh);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7785, roughness: 0.88, flatShading: true });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.85, flatShading: true });
  const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);

  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rx = Math.cos(a) * (SKATING_POND.radiusX + 0.25);
    const rz = Math.sin(a) * (SKATING_POND.radiusZ + 0.25);
    const rock = new THREE.Mesh(rockGeo, i % 3 === 0 ? snowMat : rockMat);
    rock.position.set(rx, 0.24, rz);
    rock.scale.set(1.15 + (i % 3) * 0.25, 0.65, 1.05);
    rock.rotation.y = a;
    rock.castShadow = true;
    rock.receiveShadow = true;
    pondGroup.add(rock);
  }

  // Park wooden warming benches ringing the skating pond
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4427, roughness: 0.84 });
  const makeBench = (bx: number, bz: number, rotY: number) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.1, bz);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.68), woodMat);
    seat.position.y = 0.52;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.52, 0.12), woodMat);
    back.position.set(0, 0.84, -0.28);
    for (const lx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.55), woodMat);
      leg.position.set(lx, 0.26, 0);
      bench.add(leg);
    }
    bench.add(seat, back);
    return bench;
  };
  pondGroup.add(makeBench(7.5, 5.8, -Math.PI * 0.25));
  pondGroup.add(makeBench(-7.5, 5.8, Math.PI * 0.25));
  pondGroup.add(makeBench(0, -8.8, 0));
  group.add(pondGroup);

  // B. Ornate Hexagonal Alpine Bandstand Gazebo (matches PARK_GAZEBO radius 3.7m!)
  const gazebo = new THREE.Group();
  gazebo.position.set(PARK_GAZEBO.x, 0, PARK_GAZEBO.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7a8694, roughness: 0.88 });
  const creamWood = new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x245844, roughness: 0.65, metalness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.25, metalness: 0.85 });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb336,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 0.65, 6), stoneMat);
  deck.position.y = 0.325;
  deck.castShadow = true;
  deck.receiveShadow = true;
  gazebo.add(deck);

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.12, 6), woodMat);
  floor.position.y = 0.7;
  gazebo.add(floor);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * 3.15;
    const pz = Math.sin(a) * 3.15;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), creamWood);
    col.position.set(px, 2.25, pz);
    col.castShadow = true;
    gazebo.add(col);

    // Glowing lantern hanging on each pillar
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), warmGlowMat);
    bulb.position.set(Math.cos(a) * 2.85, 3.45, Math.sin(a) * 2.85);
    gazebo.add(bulb);

    // Carved timber railing (skip 1 segment facing pond for steps)
    if (i !== 2) {
      const aNext = ((i + 1) / 6) * Math.PI * 2;
      const mx = (px + Math.cos(aNext) * 3.15) * 0.5;
      const mz = (pz + Math.sin(aNext) * 3.15) * 0.5;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.72, 0.14), creamWood);
      rail.position.set(mx, 1.12, mz);
      rail.rotation.y = -(a + Math.PI / 6) + Math.PI / 2;
      gazebo.add(rail);
    }
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.45, 2.5, 6), roofMat);
  roof.position.y = 5.0;
  roof.castShadow = true;
  gazebo.add(roof);

  const snowRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.35, 6), snowMat);
  snowRoof.position.y = 5.65;
  gazebo.add(snowRoof);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), brassMat);
  finial.position.y = 6.55;
  gazebo.add(finial);

  const gazeboLight = new THREE.PointLight(0xffcb6b, 26, 26, 1.7);
  gazeboLight.position.set(0, 3.3, 0);
  gazebo.add(gazeboLight);

  group.add(gazebo);
  return group;
}

/**
 * LANDMARK 3: Grand Timberline Alpine Theater / Opera House (SW Core)
 * Monumental columned facade, glowing marquee sign ("ALPINE THEATER · WINTER GALA"),
 * crimson velvet steps, gilded balcony, illuminated show posters, and snow mansard roof.
 */
export function createGrandAlpineTheater(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.position.set(GRAND_THEATER.x, 0, GRAND_THEATER.z);
  group.rotation.y = GRAND_THEATER.rotationY;

  const { width: w, depth: d } = GRAND_THEATER;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c8691, roughness: 0.86 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xefe3cb, roughness: 0.72 });
  const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x8f221d, roughness: 0.56 });
  const roofSlateMat = new THREE.MeshStandardMaterial({
    color: 0x2c3b4c,
    map: textures.roofShingle,
    roughness: 0.68,
    metalness: 0.14,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.84 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe9b83d, roughness: 0.26, metalness: 0.82 });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: 0xffa630,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  // Grand stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.9, d + 0.3), stoneMat);
  plinth.position.y = 0.45;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Two-story grand auditorium & gilded opera hall
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(w, 6.8, d), creamWallMat);
  mainHall.position.y = 0.9 + 3.4;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  group.add(mainHall);

  // Burgundy architectural pilasters & horizontal gold cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.48, d + 0.6), brassMat);
  cornice.position.y = 7.75;
  group.add(cornice);

  // Steep mansard alpine opera roof + thick snow crown
  const roofLower = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.66, 3.2, 4), roofSlateMat);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.scale.set(1.1, 1.0, d / w);
  roofLower.position.y = 9.5;
  roofLower.castShadow = true;
  group.add(roofLower);

  const roofSnow = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.39, w * 0.56, 1.35, 4), snowMat);
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.scale.set(1.1, 1.0, d / w);
  roofSnow.position.y = 10.6;
  group.add(roofSnow);

  // Four grand neoclassical front portico columns (+Z is front facing East in world space!)
  for (const cx of [-5.2, -2.0, 2.0, 5.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.4, 12), stoneMat);
    col.position.set(cx, 4.1, d * 0.5 + 0.35);
    col.castShadow = true;
    group.add(col);
  }

  // Glowing lobby arched doors & upper balcony windows
  const lobbyDoors = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.1, 0.25), warmWinMat);
  lobbyDoors.position.set(0, 2.45, d * 0.5 + 0.04);
  group.add(lobbyDoors);

  for (const wx of [-4.2, 0, 4.2]) {
    const upperWin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.2), warmWinMat);
    upperWin.position.set(wx, 5.8, d * 0.5 + 0.04);
    group.add(upperWin);
  }

  // Illuminated show poster frames flanking the grand entrance
  for (const px of [-3.6, 3.6]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.18), brassMat);
    frame.position.set(px, 2.35, d * 0.5 + 0.08);
    const poster = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.82, 0.22), burgundyMat);
    poster.position.set(px, 2.35, d * 0.5 + 0.1);
    group.add(frame, poster);
  }

  // Iconic Glowing Marquee Canopy + Bulb Trim ("ALPINE THEATER")
  const marqueeBox = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.65, 2.2), burgundyMat);
  marqueeBox.position.set(0, 4.55, d * 0.5 + 1.15);
  marqueeBox.castShadow = true;
  group.add(marqueeBox);

  const marqueeSignMat = new THREE.MeshStandardMaterial({
    map: textures.theaterMarquee,
    emissive: 0xffe09c,
    emissiveMap: textures.theaterMarquee,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const marqueeFace = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.45), marqueeSignMat);
  marqueeFace.position.set(0, 4.55, d * 0.5 + 2.27);
  group.add(marqueeFace);

  // Glowing golden marquee perimeter bulbs
  const bulbGeo = new THREE.SphereGeometry(0.11, 7, 7);
  for (let i = -4; i <= 4; i++) {
    const topBulb = new THREE.Mesh(bulbGeo, warmWinMat);
    topBulb.position.set(i * 0.96, 5.34, d * 0.5 + 2.28);
    const botBulb = new THREE.Mesh(bulbGeo, warmWinMat);
    botBulb.position.set(i * 0.96, 3.76, d * 0.5 + 2.28);
    group.add(topBulb, botBulb);
  }

  // Warm theater marquee glow spilling onto the red-carpet forecourt!
  const theaterLight = new THREE.PointLight(0xffc966, 38, 34, 1.6);
  theaterLight.position.set(0, 4.2, d * 0.5 + 4.5);
  group.add(theaterLight);

  return group;
}

/**
 * LANDMARK 4: Soaring Swiss Heritage Alpine Clocktower (SE Core)
 * Acts as an unmistakable tall skyline anchor across the entire 380m valley.
 */
export function createAlpineClocktower(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.position.set(CLOCKTOWER.x, 0, CLOCKTOWER.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x76828e, roughness: 0.88 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf2e8d4, roughness: 0.76 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x52311b, roughness: 0.84 });
  const copperRoofMat = new THREE.MeshStandardMaterial({ color: 0x2a6652, roughness: 0.54, metalness: 0.34 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.84 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.25, metalness: 0.85 });

  // Base plinth (matches CLOCKTOWER halfW = 2.9 -> 5.8m × 5.8m)
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 5.8), stoneMat);
  base.position.y = 1.7;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Tall alpine plaster shaft with half-timber corner framing
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.6, 8.2, 4.6), plasterMat);
  shaft.position.y = 3.4 + 4.1;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  for (const [cx, cz] of [[-2.32, -2.32], [2.32, -2.32], [-2.32, 2.32], [2.32, 2.32]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.2, 0.32), timberMat);
    beam.position.set(cx, 7.5, cz);
    group.add(beam);
  }

  // Four illuminated Swiss clock dials on all 4 cardinal sides
  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.clockFace,
    emissive: 0xffdf99,
    emissiveMap: textures.clockFace,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const dialGeo = new THREE.CircleGeometry(1.45, 24);
  const dialOffsets: Array<[number, number, number]> = [
    [0, 2.34, 0],
    [0, -2.34, Math.PI],
    [2.34, 0, Math.PI / 2],
    [-2.34, 0, -Math.PI / 2],
  ];
  for (const [dx, dz, rotY] of dialOffsets) {
    const dial = new THREE.Mesh(dialGeo, dialMat);
    dial.position.set(dx, 9.4, dz);
    dial.rotation.y = rotY;
    group.add(dial);
  }

  // Belfry eaves & soaring green-copper alpine spire
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.45, 5.5), timberMat);
  eaves.position.y = 11.75;
  group.add(eaves);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 6.8, 4), copperRoofMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 15.3;
  spire.castShadow = true;
  group.add(spire);

  const snowSpire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.2, 4), snowMat);
  snowSpire.rotation.y = Math.PI / 4;
  snowSpire.position.y = 17.1;
  group.add(snowSpire);

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), brassMat);
  star.position.y = 19.1;
  group.add(star);

  return group;
}

/**
 * Builds 4 rustic timber alpine Welcome Archways framing the 4 entrances to Town Square.
 */
export function createWelcomeArchways(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c371d, roughness: 0.86 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0xc43b2b, roughness: 0.62 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c96b, roughness: 0.3, metalness: 0.7 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.84 });

  for (const a of WELCOME_ARCHES) {
    const arch = new THREE.Group();
    arch.position.set(a.x, 0, a.z);
    arch.rotation.y = a.rotationY ?? 0;

    for (const sx of [-5.85, 5.85]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 5.2, 0.62), woodMat);
      pier.position.set(sx, 2.6, 0);
      pier.castShadow = true;
      arch.add(pier);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.52, 0.72), woodMat);
    lintel.position.set(0, 5.3, 0);
    lintel.castShadow = true;
    arch.add(lintel);

    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.24, 0.82), snowMat);
    snowCap.position.set(0, 5.66, 0);
    arch.add(snowCap);

    // Hanging alpine crest banner in center of lintel
    const banner = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.14), bannerMat);
    banner.position.set(0, 4.65, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.12, 0.18), goldMat);
    trim.position.set(0, 4.2, 0);
    arch.add(banner, trim);

    group.add(arch);
  }

  return group;
}

/**
 * Festive overhead catenary string-light garlands strung across Town Square, Winter Market, Theater, and Boulevards.
 */
export function createStringLightGarlands(): THREE.Group {
  const group = new THREE.Group();
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x202a33, roughness: 0.7 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: 0xffb336,
    emissiveIntensity: 2.4,
    roughness: 0.15,
  });

  const bulbPositions: THREE.Vector3[] = [];

  for (const span of STRING_LIGHT_SPANS) {
    const p0 = new THREE.Vector3(...span.a);
    const p2 = new THREE.Vector3(...span.b);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y -= 0.78;

    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 5, false), wireMat);
    group.add(tube);

    const bulbsOnSpan = 9;
    for (let i = 1; i < bulbsOnSpan; i++) {
      const pt = curve.getPoint(i / bulbsOnSpan);
      pt.y -= 0.12;
      bulbPositions.push(pt);
    }
  }

  const bulbGeo = new THREE.SphereGeometry(0.11, 7, 7);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbPositions.length);
  const dummy = new THREE.Object3D();
  bulbPositions.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  bulbs.instanceMatrix.needsUpdate = true;
  bulbs.computeBoundingSphere();
  group.add(bulbs);

  return group;
}

/**
 * Visible rustic alpine split-rail timber fence right along FENCE_BOUND (±186m).
 */
export function createPerimeterFence(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.88 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.84 });

  const postPositions: Array<[number, number]> = [];
  const step = 6.0;
  const B = FENCE_BOUND;

  for (let v = -B; v <= B + 0.1; v += step) {
    postPositions.push([v, -B]);
    postPositions.push([v, B]);
    postPositions.push([-B, v]);
    postPositions.push([B, v]);
  }

  const postGeo = new THREE.BoxGeometry(0.28, 1.35, 0.28);
  postGeo.translate(0, 0.675, 0);
  const capGeo = new THREE.BoxGeometry(0.36, 0.18, 0.36);
  capGeo.translate(0, 1.38, 0);

  const posts = new THREE.InstancedMesh(postGeo, woodMat, postPositions.length);
  const caps = new THREE.InstancedMesh(capGeo, snowMat, postPositions.length);

  const dummy = new THREE.Object3D();
  postPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
    caps.setMatrixAt(i, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  posts.computeBoundingSphere();
  caps.computeBoundingSphere();
  group.add(posts, caps);

  const railLen = B * 2;
  const railHGeo = new THREE.BoxGeometry(railLen, 0.14, 0.14);
  const railVGeo = new THREE.BoxGeometry(0.14, 0.14, railLen);
  for (const y of [0.48, 0.98]) {
    const rN = new THREE.Mesh(railHGeo, woodMat);
    rN.position.set(0, y, -B);
    const rS = new THREE.Mesh(railHGeo, woodMat);
    rS.position.set(0, y, B);
    const rW = new THREE.Mesh(railVGeo, woodMat);
    rW.position.set(-B, y, 0);
    const rE = new THREE.Mesh(railVGeo, woodMat);
    rE.position.set(B, y, 0);
    group.add(rN, rS, rW, rE);
  }

  return group;
}

/**
 * Timberline Plow Garage workshop with vintage enamel sign, warm bay glow, and beacon ring.
 */
export function createGarageBuilding(textures: ProceduralTextureSet): {
  group: THREE.Group;
  beaconRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const { x, z, width, depth } = GARAGE_BUILDING;
  group.position.set(x, 0, z);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x384b5e, roughness: 0.72, metalness: 0.22 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc43b2b, roughness: 0.45, metalness: 0.2 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.84, metalness: 0.02 });
  const bayGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffda86,
    emissive: 0xffa62b,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(width, 4.6, depth), wallMat);
  hall.position.y = 2.3;
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, 0.48, depth + 1.1), trimMat);
  roof.position.set(-0.2, 4.75, 0);
  roof.rotation.z = -0.14;
  roof.castShadow = true;
  group.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(width + 1.35, 0.4, depth + 1.25), snowMat);
  roofSnow.position.set(-0.2, 5.1, 0);
  roofSnow.rotation.z = -0.14;
  roofSnow.receiveShadow = true;
  group.add(roofSnow);

  const bayInterior = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.25, 6.2), bayGlowMat);
  bayInterior.position.set(-width * 0.5 - 0.02, 1.65, 0);
  group.add(bayInterior);

  const signMat = new THREE.MeshStandardMaterial({
    map: textures.garageSign,
    roughness: 0.36,
    metalness: 0.14,
    emissive: 0x2b2416,
    emissiveIntensity: 0.42,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 6.5), signMat);
  signBoard.position.set(-width * 0.5 - 0.25, 4.0, 0);
  group.add(signBoard);

  const bayLight = new THREE.PointLight(0xffbe5c, 26, 22, 1.75);
  bayLight.position.set(-width * 0.5 - 2.4, 3.6, 0);
  group.add(bayLight);

  const ringGeo = new THREE.RingGeometry(2.9, 3.65, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf5b82e,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beaconRing = new THREE.Mesh(ringGeo, ringMat);
  beaconRing.position.set(-11.4, 0.08, 0);
  group.add(beaconRing);

  return { group, beaconRing };
}

/**
 * Centerpiece decorated giant alpine spruce tree in the central Town Square.
 */
export function createTownSquareTree(): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c8794, roughness: 0.88 });
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.85, 8), stoneMat);
  planter.position.y = 0.425;
  planter.castShadow = true;
  planter.receiveShadow = true;
  group.add(planter);

  const snowRing = new THREE.Mesh(
    new THREE.CylinderGeometry(2.98, 2.98, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.85 }),
  );
  snowRing.position.y = 0.9;
  group.add(snowRing);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.58, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
  );
  trunk.position.y = 1.8;
  trunk.castShadow = true;
  group.add(trunk);

  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1b4c39, roughness: 0.84 });
  const snowTierMat = new THREE.MeshStandardMaterial({ color: 0xf2f7fd, roughness: 0.86 });
  const tiers: Array<[number, number, number]> = [
    [3.1, 2.8, 2.9],
    [2.5, 2.5, 4.6],
    [1.85, 2.2, 6.2],
    [1.2, 1.85, 7.55],
  ];

  const bulbGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const bulbColors = [0xffcf56, 0xff5a52, 0x60d5ff, 0xffe49e];
  const bulbMats = bulbColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.0, roughness: 0.2 }),
  );

  tiers.forEach(([rad, h, y], tIdx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 10), pineMat);
    cone.position.y = y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    const snowCone = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.82, h * 0.45, 10), snowTierMat);
    snowCone.position.y = y + h * 0.29;
    group.add(snowCone);

    const count = 9 - tIdx;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + tIdx * 0.6;
      const orb = new THREE.Mesh(bulbGeo, bulbMats[(i + tIdx) % bulbMats.length]);
      orb.position.set(Math.cos(a) * (rad * 0.84), y - h * 0.34, Math.sin(a) * (rad * 0.84));
      group.add(orb);
    }
  });

  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffdf6b,
    emissive: 0xffb82b,
    emissiveIntensity: 2.5,
    roughness: 0.2,
    metalness: 0.6,
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), starMat);
  star.position.y = 8.95;
  group.add(star);

  const treeGlow = new THREE.PointLight(0xffc966, 32, 28, 1.65);
  treeGlow.position.set(0, 6.2, 0);
  group.add(treeGlow);

  return group;
}

export function createStreetLamp(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x222d38, roughness: 0.5, metalness: 0.74 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe8ad,
    emissive: 0xffb84d,
    emissiveIntensity: 2.2,
    roughness: 0.16,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.55, 8), ironMat);
  base.position.y = 0.275;
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 3.85, 8), ironMat);
  pole.position.y = 2.4;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), ironMat);
  arm.position.set(0, 4.22, 0.3);
  group.add(arm);

  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.44, 6), lanternMat);
  globe.position.set(0, 3.94, 0.58);
  group.add(globe);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), ironMat);
  cap.position.set(0, 4.26, 0.58);
  group.add(cap);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.MeshBasicMaterial({
      map: textures.warmGlow,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.06, 0.5);
  group.add(pool);

  return group;
}

export function createSnowman(): THREE.Group {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.82 });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.6 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc43b2b, roughness: 0.85 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), snowMat);
  b1.position.y = 0.52;
  b1.castShadow = true;
  group.add(b1);

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), snowMat);
  b2.position.y = 1.32;
  b2.castShadow = true;
  group.add(b2);

  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), snowMat);
  b3.position.y = 1.92;
  b3.castShadow = true;
  group.add(b3);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 6, 12), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.66;
  group.add(scarf);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 8), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.92, 0.42);
  group.add(nose);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 10), coalMat);
  hatBrim.position.y = 2.22;
  group.add(hatBrim);

  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.38, 10), coalMat);
  hatTop.position.y = 2.42;
  group.add(hatTop);

  return group;
}

interface ManagedPineState {
  seed: PineTreeSeed;
  instanceIdx: number;
  stumpIdx: number;
  state: 'intact' | 'falling' | 'stump';
  fallAngle: number;
  fallSpeed: number;
  fallDirAngle: number;
  settleTimer: number;
}

const _treeDummy = new THREE.Object3D();
const _treeQuat = new THREE.Quaternion();
const _treeAxis = new THREE.Vector3();
const _treeYawQuat = new THREE.Quaternion();
const _treeUp = new THREE.Vector3(0, 1, 0);

/**
 * Manages 525+ destructible radial-density alpine pines AND 420 horizon pines via GPU instancing
 * with O(1) 24m spatial grid buckets for instantaneous impact checks on the 380m map.
 */
export class DestructiblePineForest {
  public readonly group = new THREE.Group();
  private readonly trunks: THREE.InstancedMesh;
  private readonly lowers: THREE.InstancedMesh;
  private readonly uppers: THREE.InstancedMesh;
  private readonly caps: THREE.InstancedMesh;
  private readonly stumps: THREE.InstancedMesh;
  private readonly destructibles: ManagedPineState[] = [];
  private readonly fallingSet = new Set<ManagedPineState>();
  private readonly spatialBuckets = new Map<string, ManagedPineState[]>();
  private readonly bucketSize = 24;
  private dirty = false;

  constructor(trees: PineTreeSeed[]) {
    const count = Math.max(1, trees.length);

    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.4, 7);
    trunkGeo.translate(0, 0.7, 0);
    const lowerGeo = new THREE.ConeGeometry(1.75, 3.0, 8);
    lowerGeo.translate(0, 2.4, 0);
    const upperGeo = new THREE.ConeGeometry(1.25, 2.6, 8);
    upperGeo.translate(0, 4.15, 0);
    const capGeo = new THREE.ConeGeometry(0.86, 1.45, 8);
    capGeo.translate(0, 4.9, 0);

    const stumpGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.42, 8);
    stumpGeo.translate(0, 0.21, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.84 });
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.86 });

    this.trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    this.lowers = new THREE.InstancedMesh(lowerGeo, pineMat, count);
    this.uppers = new THREE.InstancedMesh(upperGeo, pineMat, count);
    this.caps = new THREE.InstancedMesh(capGeo, snowMat, count);

    const destructibleSeeds = trees.filter((t) => t.destructible);
    this.stumps = new THREE.InstancedMesh(
      stumpGeo,
      stumpMat,
      Math.max(1, destructibleSeeds.length),
    );
    this.stumps.castShadow = true;
    this.stumps.receiveShadow = true;
    this.stumps.frustumCulled = false;

    this.trunks.castShadow = true;
    this.lowers.castShadow = true;
    this.lowers.receiveShadow = true;
    this.uppers.castShadow = true;
    this.caps.receiveShadow = true;
    this.trunks.frustumCulled = false;
    this.lowers.frustumCulled = false;
    this.uppers.frustumCulled = false;
    this.caps.frustumCulled = false;

    const color = new THREE.Color();
    let stumpCursor = 0;

    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      _treeDummy.position.set(t.x, 0, t.z);
      _treeDummy.rotation.set(0, t.tint * Math.PI * 2, 0);
      _treeDummy.scale.set(t.scale, t.scale * (0.9 + t.tint * 0.25), t.scale);
      _treeDummy.updateMatrix();

      this.trunks.setMatrixAt(i, _treeDummy.matrix);
      this.lowers.setMatrixAt(i, _treeDummy.matrix);
      this.uppers.setMatrixAt(i, _treeDummy.matrix);
      this.caps.setMatrixAt(i, _treeDummy.matrix);

      color.setHSL(0.41 + (t.tint - 0.5) * 0.05, 0.44, 0.2 + t.tint * 0.08);
      this.lowers.setColorAt(i, color);
      color.offsetHSL(0, 0.03, 0.04);
      this.uppers.setColorAt(i, color);

      if (t.destructible) {
        const sIdx = stumpCursor++;
        const state: ManagedPineState = {
          seed: t,
          instanceIdx: i,
          stumpIdx: sIdx,
          state: 'intact',
          fallAngle: 0,
          fallSpeed: 0,
          fallDirAngle: 0,
          settleTimer: 0,
        };
        this.destructibles.push(state);
        const key = `${Math.floor(t.x / this.bucketSize)},${Math.floor(t.z / this.bucketSize)}`;
        const bucket = this.spatialBuckets.get(key);
        if (bucket) bucket.push(state);
        else this.spatialBuckets.set(key, [state]);

        _treeDummy.position.set(0, -40, 0);
        _treeDummy.scale.setScalar(0.001);
        _treeDummy.updateMatrix();
        this.stumps.setMatrixAt(sIdx, _treeDummy.matrix);
      }
    }

    this.trunks.instanceMatrix.needsUpdate = true;
    this.lowers.instanceMatrix.needsUpdate = true;
    this.uppers.instanceMatrix.needsUpdate = true;
    this.caps.instanceMatrix.needsUpdate = true;
    this.stumps.instanceMatrix.needsUpdate = true;
    if (this.lowers.instanceColor) this.lowers.instanceColor.needsUpdate = true;
    if (this.uppers.instanceColor) this.uppers.instanceColor.needsUpdate = true;

    this.group.add(this.trunks, this.lowers, this.uppers, this.caps, this.stumps);
  }

  public checkTruckImpact(
    impactX: number,
    impactZ: number,
    vx: number,
    vz: number,
    impactRadius: number,
    ramBarLevel: number,
  ): { felled: Array<{ x: number; z: number; scale: number }>; speedRetention: number } {
    const speed = Math.hypot(vx, vz);
    if (speed < 1.35) return { felled: [], speedRetention: 1.0 };

    const felled: Array<{ x: number; z: number; scale: number }> = [];
    let speedRetention = 1.0;

    const minBx = Math.floor((impactX - impactRadius - 2) / this.bucketSize);
    const maxBx = Math.floor((impactX + impactRadius + 2) / this.bucketSize);
    const minBz = Math.floor((impactZ - impactRadius - 2) / this.bucketSize);
    const maxBz = Math.floor((impactZ + impactRadius + 2) / this.bucketSize);

    for (let bz = minBz; bz <= maxBz; bz++) {
      for (let bx = minBx; bx <= maxBx; bx++) {
        const list = this.spatialBuckets.get(`${bx},${bz}`);
        if (!list) continue;
        for (const d of list) {
          if (d.state !== 'intact') continue;
          const dx = d.seed.x - impactX;
          const dz = d.seed.z - impactZ;
          const hitDist = impactRadius + d.seed.scale * 0.55;
          if (dx * dx + dz * dz <= hitDist * hitDist) {
            d.state = 'falling';
            d.fallAngle = 0.08;
            d.fallSpeed = 1.8 + Math.min(3.2, speed * 0.2);
            d.fallDirAngle = Math.atan2(dz + vz * 0.15, dx + vx * 0.15);
            d.settleTimer = 0;
            this.fallingSet.add(d);

            _treeDummy.position.set(d.seed.x, 0, d.seed.z);
            _treeDummy.rotation.set(0, d.seed.tint * Math.PI * 2, 0);
            _treeDummy.scale.set(d.seed.scale, d.seed.scale, d.seed.scale);
            _treeDummy.updateMatrix();
            this.stumps.setMatrixAt(d.stumpIdx, _treeDummy.matrix);
            this.stumps.instanceMatrix.needsUpdate = true;

            felled.push({ x: d.seed.x, z: d.seed.z, scale: d.seed.scale });
            // Smooth 10-level Ram Bar progression (Lv1: 0.62 -> Lv10: 0.985)
            const perTreeRetain = Math.min(0.985, 0.62 + (ramBarLevel - 1) * 0.041);
            speedRetention = Math.min(speedRetention, perTreeRetain);
            this.dirty = true;
          }
        }
      }
    }

    return { felled, speedRetention };
  }

  public update(dt: number): void {
    if (this.fallingSet.size === 0 && !this.dirty) return;
    this.dirty = false;

    for (const d of this.fallingSet) {
      if (d.fallAngle < Math.PI * 0.48) {
        d.fallSpeed += 7.8 * dt;
        d.fallAngle = Math.min(Math.PI * 0.48, d.fallAngle + d.fallSpeed * dt);
      } else {
        d.settleTimer += dt;
      }

      const sink = Math.max(0, (d.settleTimer - 1.15) * 1.4);
      if (sink >= 1.0) {
        d.state = 'stump';
        this.fallingSet.delete(d);
        _treeDummy.position.set(0, -50, 0);
        _treeDummy.scale.setScalar(0.001);
        _treeDummy.updateMatrix();
      } else {
        const s = d.seed.scale * (1 - sink * 0.85);
        const sy = d.seed.scale * (0.9 + d.seed.tint * 0.25) * (1 - sink * 0.85);
        _treeAxis.set(-Math.sin(d.fallDirAngle), 0, Math.cos(d.fallDirAngle)).normalize();
        _treeQuat.setFromAxisAngle(_treeAxis, d.fallAngle);
        _treeYawQuat.setFromAxisAngle(_treeUp, d.seed.tint * Math.PI * 2);
        _treeQuat.multiply(_treeYawQuat);

        _treeDummy.position.set(d.seed.x, 0.35 - sink * 0.6, d.seed.z);
        _treeDummy.quaternion.copy(_treeQuat);
        _treeDummy.scale.set(s, sy, s);
        _treeDummy.updateMatrix();
      }

      const idx = d.instanceIdx;
      this.trunks.setMatrixAt(idx, _treeDummy.matrix);
      this.lowers.setMatrixAt(idx, _treeDummy.matrix);
      this.uppers.setMatrixAt(idx, _treeDummy.matrix);
      this.caps.setMatrixAt(idx, _treeDummy.matrix);
    }

    this.trunks.instanceMatrix.needsUpdate = true;
    this.lowers.instanceMatrix.needsUpdate = true;
    this.uppers.instanceMatrix.needsUpdate = true;
    this.caps.instanceMatrix.needsUpdate = true;
  }

  public resetAllTrees(): void {
    this.fallingSet.clear();
    for (const d of this.destructibles) {
      d.state = 'intact';
      d.fallAngle = 0;
      d.fallSpeed = 0;
      d.settleTimer = 0;

      const t = d.seed;
      _treeDummy.position.set(t.x, 0, t.z);
      _treeDummy.rotation.set(0, t.tint * Math.PI * 2, 0);
      _treeDummy.scale.set(t.scale, t.scale * (0.9 + t.tint * 0.25), t.scale);
      _treeDummy.updateMatrix();

      this.trunks.setMatrixAt(d.instanceIdx, _treeDummy.matrix);
      this.lowers.setMatrixAt(d.instanceIdx, _treeDummy.matrix);
      this.uppers.setMatrixAt(d.instanceIdx, _treeDummy.matrix);
      this.caps.setMatrixAt(d.instanceIdx, _treeDummy.matrix);

      _treeDummy.position.set(0, -40, 0);
      _treeDummy.scale.setScalar(0.001);
      _treeDummy.updateMatrix();
      this.stumps.setMatrixAt(d.stumpIdx, _treeDummy.matrix);
    }

    this.trunks.instanceMatrix.needsUpdate = true;
    this.lowers.instanceMatrix.needsUpdate = true;
    this.uppers.instanceMatrix.needsUpdate = true;
    this.caps.instanceMatrix.needsUpdate = true;
    this.stumps.instanceMatrix.needsUpdate = true;
  }

  public getFelledTreeIndices(): number[] {
    const felled: number[] = [];
    for (let i = 0; i < this.destructibles.length; i++) {
      if (this.destructibles[i].state !== 'intact') {
        felled.push(i);
      }
    }
    return felled;
  }

  public restoreFelledTreeIndices(indices: number[]): void {
    this.resetAllTrees();
    if (indices.length === 0) return;

    for (const idx of indices) {
      if (idx < 0 || idx >= this.destructibles.length) continue;
      const d = this.destructibles[idx];
      d.state = 'stump';
      d.fallAngle = Math.PI * 0.48;
      d.fallSpeed = 0;
      d.settleTimer = 2.0;

      // Hide standing pine trunk/foliage underground
      _treeDummy.position.set(0, -50, 0);
      _treeDummy.rotation.set(0, 0, 0);
      _treeDummy.scale.setScalar(0.001);
      _treeDummy.updateMatrix();
      this.trunks.setMatrixAt(d.instanceIdx, _treeDummy.matrix);
      this.lowers.setMatrixAt(d.instanceIdx, _treeDummy.matrix);
      this.uppers.setMatrixAt(d.instanceIdx, _treeDummy.matrix);
      this.caps.setMatrixAt(d.instanceIdx, _treeDummy.matrix);

      // Show carved stump in place
      _treeDummy.position.set(d.seed.x, 0, d.seed.z);
      _treeDummy.rotation.set(0, d.seed.tint * Math.PI * 2, 0);
      _treeDummy.scale.set(d.seed.scale, d.seed.scale, d.seed.scale);
      _treeDummy.updateMatrix();
      this.stumps.setMatrixAt(d.stumpIdx, _treeDummy.matrix);
    }

    this.trunks.instanceMatrix.needsUpdate = true;
    this.lowers.instanceMatrix.needsUpdate = true;
    this.uppers.instanceMatrix.needsUpdate = true;
    this.caps.instanceMatrix.needsUpdate = true;
    this.stumps.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.trunks.geometry.dispose();
    (this.trunks.material as THREE.Material).dispose();
    this.lowers.geometry.dispose();
    (this.lowers.material as THREE.Material).dispose();
    this.uppers.geometry.dispose();
    (this.uppers.material as THREE.Material).dispose();
    this.caps.geometry.dispose();
    (this.caps.material as THREE.Material).dispose();
    this.stumps.geometry.dispose();
    (this.stumps.material as THREE.Material).dispose();
  }
}

export function createAlpineMountainRing(): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6e85, roughness: 0.9, flatShading: true });
  const peakSnowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.8, flatShading: true });

  const peakCount = 44;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2;
    const dist = 285 + (i % 3) * 28;
    const h = 52 + ((i * 23) % 34);
    const r = 34 + ((i * 13) % 18);

    const mountain = new THREE.Group();
    mountain.position.set(Math.cos(angle) * dist, -1, Math.sin(angle) * dist);
    mountain.rotation.y = angle;

    const base = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), rockMat);
    base.position.y = h * 0.5;
    mountain.add(base);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.54, h * 0.48, 6), peakSnowMat);
    snowCap.position.y = h * 0.77;
    mountain.add(snowCap);

    group.add(mountain);
  }

  return group;
}
