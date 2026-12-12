import * as THREE from 'three';
import {
  GARAGE_PAD,
  INNER_LOOP_OFFSET,
  MID_LOOP_OFFSET,
  OUTER_LOOP_OFFSET,
  PLAZA_RADIUS,
} from './townLayout';

export interface ProceduralTextureSet {
  roadTexture: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  snowSparkle: THREE.CanvasTexture;
  timberWall: THREE.CanvasTexture;
  roofShingle: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  garageSign: THREE.CanvasTexture;
  theaterMarquee: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  warmGlow: THREE.CanvasTexture;
  headlightBeam: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp procedural PBR textures for the 380m three-ring alpine valley:
 * 2048x2048 road & cobblestone plaza albedo, bump, wet-sheen roughness, theater marquee,
 * Swiss heritage clockface, timber walls, roof shingles, hazard stripes, and glow pools.
 */
export function createProceduralTextures(
  maxAnisotropy: number,
  roadMaskFn: (wx: number, wz: number) => 'asphalt' | 'plaza' | 'garage' | 'none',
  worldSize: number,
): ProceduralTextureSet {
  const ROAD_RES = 2048;
  const AUX_RES = 512;
  const [roadCanvas, rCtx] = makeCanvas(ROAD_RES, ROAD_RES);
  const [bumpCanvas, bCtx] = makeCanvas(AUX_RES, AUX_RES);
  const [roughCanvas, rgCtx] = makeCanvas(AUX_RES, AUX_RES);

  // Off-road alpine meadow green turf underlayer beneath the snow
  rCtx.fillStyle = '#3c6d3d';
  rCtx.fillRect(0, 0, ROAD_RES, ROAD_RES);
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, AUX_RES, AUX_RES);
  rgCtx.fillStyle = '#e4e4e4';
  rgCtx.fillRect(0, 0, AUX_RES, AUX_RES);

  const step = 4;
  const auxDiv = ROAD_RES / AUX_RES;
  for (let py = 0; py < ROAD_RES; py += step) {
    const wz = ((py + step * 0.5) / ROAD_RES - 0.5) * worldSize;
    for (let px = 0; px < ROAD_RES; px += step) {
      const wx = ((px + step * 0.5) / ROAD_RES - 0.5) * worldSize;
      const surface = roadMaskFn(wx, wz);

      const grain = ((Math.sin(px * 12.9898 + py * 78.233) * 43758.5453) % 1 + 1) % 1;
      const puddle = Math.sin(px * 0.032) * Math.cos(py * 0.032) * 0.5 + 0.5;

      if (surface === 'none') {
        const meadowPatch =
          Math.sin(wx * 0.11 + wz * 0.07) * 0.5 + Math.cos(wx * 0.06 - wz * 0.13) * 0.5;
        const gBase = 96 + meadowPatch * 12 + grain * 18;
        const rVal = Math.floor(46 + meadowPatch * 6 + grain * 11);
        const gVal = Math.floor(gBase);
        const bVal = Math.floor(48 + meadowPatch * 5 + grain * 9);
        rCtx.fillStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
        rCtx.fillRect(px, py, step, step);
        const bv = Math.floor(118 + grain * 34);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
        continue;
      }

      if (surface === 'asphalt') {
        const v = Math.floor(42 + grain * 15);
        rCtx.fillStyle = `rgb(${v}, ${v + 6}, ${v + 15})`;
        rCtx.fillRect(px, py, step, step);
        const bv = Math.floor(92 + grain * 42);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
        const rv = Math.floor(72 + puddle * 90 + grain * 24);
        rgCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rgCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
      } else if (surface === 'plaza') {
        const dist = Math.hypot(wx, wz);
        let checker: boolean;
        if (dist <= PLAZA_RADIUS + 1) {
          const ang = Math.atan2(wz, wx);
          const ring = Math.floor(dist * 1.15);
          const seg = Math.floor((ang + Math.PI) * (ring * 1.3 + 4));
          checker = (ring + seg) % 2 === 0;
        } else {
          // Warm alpine sandstone pavers for Winter Market, Theater Forecourt, and Park Promenade
          checker = (Math.floor(wx * 0.85) + Math.floor(wz * 0.85)) % 2 === 0;
        }
        const base = checker ? 128 : 110;
        const v = Math.floor(base + grain * 16);
        rCtx.fillStyle = `rgb(${v + 13}, ${v + 5}, ${v - 6})`;
        rCtx.fillRect(px, py, step, step);
        bCtx.fillStyle = checker ? '#c6c6c6' : '#858585';
        bCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
        const rv = Math.floor(95 + (checker ? 35 : 0) + grain * 20);
        rgCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rgCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
      } else if (surface === 'garage') {
        const v = Math.floor(98 + grain * 14);
        rCtx.fillStyle = `rgb(${v + 8}, ${v + 4}, ${v - 2})`;
        rCtx.fillRect(px, py, step, step);
        bCtx.fillStyle = '#999999';
        bCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
        rgCtx.fillStyle = '#7a7a7a';
        rgCtx.fillRect(px / auxDiv, py / auxDiv, step / auxDiv, step / auxDiv);
      }
    }
  }

  const worldToPx = (w: number) => ((w / worldSize) + 0.5) * ROAD_RES;
  const pxScale = ROAD_RES / worldSize;
  const mid = worldToPx(0);
  const innerMin = worldToPx(-INNER_LOOP_OFFSET);
  const innerMax = worldToPx(INNER_LOOP_OFFSET);
  const midMin = worldToPx(-MID_LOOP_OFFSET);
  const midMax = worldToPx(MID_LOOP_OFFSET);
  const outerMin = worldToPx(-OUTER_LOOP_OFFSET);
  const outerMax = worldToPx(OUTER_LOOP_OFFSET);

  // Cream-gold dashed road centerlines across all 3 concentric rings & 4 cardinal boulevards
  rCtx.strokeStyle = 'rgba(242, 198, 92, 0.78)';
  rCtx.lineWidth = Math.max(2, 0.36 * pxScale);
  rCtx.setLineDash([12, 14]);
  rCtx.strokeRect(innerMin, innerMin, innerMax - innerMin, innerMax - innerMin);
  rCtx.strokeRect(midMin, midMin, midMax - midMin, midMax - midMin);
  rCtx.strokeRect(outerMin, outerMin, outerMax - outerMin, outerMax - outerMin);

  const plazaNeg = worldToPx(-(PLAZA_RADIUS + 0.6));
  const plazaPos = worldToPx(PLAZA_RADIUS + 0.6);
  rCtx.beginPath();
  // West boulevard
  rCtx.moveTo(outerMin + 6, mid);
  rCtx.lineTo(plazaNeg, mid);
  // East boulevard (stops at Garage pad, resumes past Garage building)
  rCtx.moveTo(plazaPos, mid);
  rCtx.lineTo(worldToPx(50.2), mid);
  rCtx.moveTo(worldToPx(73.0), mid);
  rCtx.lineTo(outerMax - 6, mid);
  // North & South boulevards
  rCtx.moveTo(mid, outerMin + 6);
  rCtx.lineTo(mid, plazaNeg);
  rCtx.moveTo(mid, plazaPos);
  rCtx.lineTo(mid, outerMax - 6);
  rCtx.stroke();
  rCtx.setLineDash([]);

  // Crisp painted crosswalk bars at Town Square, Inner Ring, Market, and Theater entrances
  rCtx.fillStyle = 'rgba(246, 238, 222, 0.76)';
  const stripeW = 0.72 * pxScale;
  const stripeLen = 2.2 * pxScale;
  const drawCrosswalkH = (cx: number, cz: number) => {
    for (let offsetM = -3.1; offsetM <= 3.15; offsetM += 1.55) {
      rCtx.fillRect(
        worldToPx(cx + offsetM) - stripeW / 2,
        worldToPx(cz) - stripeLen / 2,
        stripeW,
        stripeLen,
      );
    }
  };
  const drawCrosswalkV = (cx: number, cz: number) => {
    for (let offsetM = -3.1; offsetM <= 3.15; offsetM += 1.55) {
      rCtx.fillRect(
        worldToPx(cx) - stripeLen / 2,
        worldToPx(cz + offsetM) - stripeW / 2,
        stripeLen,
        stripeW,
      );
    }
  };

  // Town Square 4 crosswalks
  drawCrosswalkH(0, -17.5);
  drawCrosswalkH(0, 17.5);
  drawCrosswalkV(-17.5, 0);
  drawCrosswalkV(17.5, 0);

  // Inner Ring busy downtown crosswalks
  drawCrosswalkH(-28, -56);
  drawCrosswalkH(28, -56);
  drawCrosswalkH(-28, 56);
  drawCrosswalkH(28, 56);
  drawCrosswalkV(-56, -28);
  drawCrosswalkV(-56, 28);
  drawCrosswalkV(56, -28);
  drawCrosswalkV(56, 28);

  // Mid-Ring cardinal crosswalks
  drawCrosswalkH(-56, -112);
  drawCrosswalkH(56, -112);
  drawCrosswalkH(-56, 112);
  drawCrosswalkH(56, 112);

  // Ornate concentric stone ring in Town Square
  rCtx.strokeStyle = 'rgba(245, 224, 184, 0.58)';
  rCtx.lineWidth = Math.max(2.5, 0.52 * pxScale);
  rCtx.beginPath();
  rCtx.arc(mid, mid, 12.6 * pxScale, 0, Math.PI * 2);
  rCtx.stroke();

  // Warm crimson carpet runner painted on the Theater Forecourt leading toward the steps!
  rCtx.fillStyle = 'rgba(176, 42, 34, 0.85)';
  const carpetX = worldToPx(-32.2);
  const carpetY = worldToPx(32.5);
  rCtx.fillRect(carpetX, carpetY, 14.5 * pxScale, 5.0 * pxScale);
  rCtx.strokeStyle = 'rgba(245, 196, 81, 0.9)';
  rCtx.lineWidth = Math.max(2, 0.25 * pxScale);
  rCtx.strokeRect(carpetX, carpetY, 14.5 * pxScale, 5.0 * pxScale);

  // Garage bay warm brass safety border centered at GARAGE_PAD
  const gx = worldToPx(GARAGE_PAD.x);
  const gz = worldToPx(GARAGE_PAD.z);
  const gw = 10.6 * pxScale;
  const gh = 12.2 * pxScale;
  rCtx.strokeStyle = 'rgba(245, 184, 46, 0.88)';
  rCtx.lineWidth = Math.max(2.5, 0.4 * pxScale);
  rCtx.strokeRect(gx - gw * 0.5, gz - gh * 0.5, gw, gh);

  const roadTexture = finalizeTexture(roadCanvas, maxAnisotropy, true);
  const roadBump = finalizeTexture(bumpCanvas, maxAnisotropy, false);
  const roadRoughness = finalizeTexture(roughCanvas, maxAnisotropy, false);

  // 2. Snow Micro-Crystal Texture
  const [snowCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#f6faff';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const bright = Math.random() > 0.3;
    sCtx.fillStyle = bright ? 'rgba(255,255,255,0.95)' : 'rgba(174, 206, 238, 0.36)';
    sCtx.fillRect(x, y, bright ? 2 : 3, bright ? 2 : 3);
  }
  const snowSparkle = finalizeTexture(snowCanvas, maxAnisotropy, true, 48, 48);

  // 3. Rich Hand-Crafted Alpine Timber Wall Texture
  const [timberCanvas, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#a26b42';
  tCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    tCtx.fillStyle = row % 2 === 0 ? '#ae764b' : '#945f39';
    tCtx.fillRect(0, y, 256, 14);
    tCtx.fillStyle = '#5c361d';
    tCtx.fillRect(0, y + 14, 256, 2);
  }
  tCtx.fillStyle = '#4f2f1a';
  tCtx.fillRect(0, 0, 14, 256);
  tCtx.fillRect(242, 0, 14, 256);
  tCtx.fillRect(0, 118, 256, 12);
  const timberWall = finalizeTexture(timberCanvas, maxAnisotropy, true);

  // 4. Slate / Cedar Roof Shingle Texture
  const [roofCanvas, rfCtx] = makeCanvas(256, 256);
  rfCtx.fillStyle = '#475569';
  rfCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    for (let col = 0; col < 8; col++) {
      const x = col * 32 + (row % 2) * 16;
      const tone = 62 + ((row * 7 + col * 13) % 24);
      rfCtx.fillStyle = `rgb(${tone}, ${tone + 8}, ${tone + 18})`;
      rfCtx.fillRect(x, y, 30, 14);
    }
  }
  const roofShingle = finalizeTexture(roofCanvas, maxAnisotropy, true, 2, 2);

  // 5. Plow Blade Hazard Stripes
  const [hazCanvas, hCtx] = makeCanvas(256, 64);
  hCtx.fillStyle = '#f0b12b';
  hCtx.fillRect(0, 0, 256, 64);
  hCtx.fillStyle = '#182422';
  for (let x = -64; x < 320; x += 40) {
    hCtx.beginPath();
    hCtx.moveTo(x, 64);
    hCtx.lineTo(x + 20, 64);
    hCtx.lineTo(x + 48, 0);
    hCtx.lineTo(x + 28, 0);
    hCtx.closePath();
    hCtx.fill();
  }
  const hazardStripe = finalizeTexture(hazCanvas, maxAnisotropy, true);

  // 6. Vintage Enamel Garage Sign ("PLOW GARAGE")
  const [signCanvas, sgCtx] = makeCanvas(512, 128);
  sgCtx.fillStyle = '#f7f1e3';
  sgCtx.fillRect(0, 0, 512, 128);
  sgCtx.strokeStyle = '#162a24';
  sgCtx.lineWidth = 10;
  sgCtx.strokeRect(8, 8, 496, 112);
  sgCtx.strokeStyle = '#c43b2b';
  sgCtx.lineWidth = 3;
  sgCtx.strokeRect(18, 18, 476, 92);
  sgCtx.fillStyle = '#162a24';
  sgCtx.font = 'bold 46px Georgia, serif';
  sgCtx.textAlign = 'center';
  sgCtx.textBaseline = 'middle';
  sgCtx.fillText('PLOW GARAGE', 256, 66);
  const garageSign = finalizeTexture(signCanvas, maxAnisotropy, true);

  // 7. Grand Alpine Theater Glowing Marquee Sign
  const [mqCanvas, mqCtx] = makeCanvas(512, 128);
  mqCtx.fillStyle = '#22141a';
  mqCtx.fillRect(0, 0, 512, 128);
  mqCtx.strokeStyle = '#f5c451';
  mqCtx.lineWidth = 8;
  mqCtx.strokeRect(8, 8, 496, 112);
  mqCtx.fillStyle = '#fff5dc';
  mqCtx.fillRect(22, 22, 468, 84);
  mqCtx.fillStyle = '#9e231a';
  mqCtx.font = 'bold 40px Georgia, serif';
  mqCtx.textAlign = 'center';
  mqCtx.textBaseline = 'middle';
  mqCtx.fillText('ALPINE THEATER', 256, 56);
  mqCtx.fillStyle = '#162a24';
  mqCtx.font = 'bold 18px sans-serif';
  mqCtx.fillText('WINTER GALA · TONIGHT 8 PM', 256, 88);
  const theaterMarquee = finalizeTexture(mqCanvas, maxAnisotropy, true);

  // 8. Swiss Heritage Clocktower Dial
  const [clkCanvas, ckCtx] = makeCanvas(256, 256);
  ckCtx.fillStyle = '#162a24';
  ckCtx.fillRect(0, 0, 256, 256);
  ckCtx.beginPath();
  ckCtx.arc(128, 128, 112, 0, Math.PI * 2);
  ckCtx.fillStyle = '#fff7e4';
  ckCtx.fill();
  ckCtx.lineWidth = 10;
  ckCtx.strokeStyle = '#d49a3a';
  ckCtx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ckCtx.save();
    ckCtx.translate(128, 128);
    ckCtx.rotate(a);
    ckCtx.fillStyle = '#162a24';
    ckCtx.fillRect(-4, -98, 8, i % 3 === 0 ? 22 : 12);
    ckCtx.restore();
  }
  // Hands set at cozy 10:10
  ckCtx.strokeStyle = '#162a24';
  ckCtx.lineWidth = 10;
  ckCtx.lineCap = 'round';
  ckCtx.beginPath();
  ckCtx.moveTo(128, 128);
  ckCtx.lineTo(82, 92);
  ckCtx.stroke();
  ckCtx.lineWidth = 7;
  ckCtx.beginPath();
  ckCtx.moveTo(128, 128);
  ckCtx.lineTo(182, 84);
  ckCtx.stroke();
  ckCtx.beginPath();
  ckCtx.arc(128, 128, 9, 0, Math.PI * 2);
  ckCtx.fillStyle = '#c43b2b';
  ckCtx.fill();
  const clockFace = finalizeTexture(clkCanvas, maxAnisotropy, true);

  // 9. Soft Radial Contact Shadow
  const [shadowCanvas, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(14, 24, 38, 0.72)');
  grad.addColorStop(0.55, 'rgba(14, 24, 38, 0.34)');
  grad.addColorStop(1, 'rgba(14, 24, 38, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shadowCanvas, maxAnisotropy, true);

  // 10. Warm Radial Lantern Glow Pool
  const [glowCanvas, glCtx] = makeCanvas(128, 128);
  const gGrad = glCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  gGrad.addColorStop(0, 'rgba(255, 212, 126, 0.72)');
  gGrad.addColorStop(0.45, 'rgba(255, 174, 72, 0.25)');
  gGrad.addColorStop(1, 'rgba(255, 165, 50, 0)');
  glCtx.fillStyle = gGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const warmGlow = finalizeTexture(glowCanvas, maxAnisotropy, true);

  // 11. Soft Volumetric Headlight Beam Cone Texture
  const [beamCanvas, bmCtx] = makeCanvas(128, 256);
  const bmGrad = bmCtx.createLinearGradient(64, 256, 64, 0);
  bmGrad.addColorStop(0, 'rgba(255, 238, 178, 0.48)');
  bmGrad.addColorStop(0.5, 'rgba(255, 224, 148, 0.18)');
  bmGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
  bmCtx.fillStyle = bmGrad;
  bmCtx.beginPath();
  bmCtx.moveTo(46, 256);
  bmCtx.lineTo(82, 256);
  bmCtx.lineTo(126, 0);
  bmCtx.lineTo(2, 0);
  bmCtx.closePath();
  bmCtx.fill();
  const headlightBeam = finalizeTexture(beamCanvas, maxAnisotropy, true);

  return {
    roadTexture,
    roadBump,
    roadRoughness,
    snowSparkle,
    timberWall,
    roofShingle,
    hazardStripe,
    garageSign,
    theaterMarquee,
    clockFace,
    contactShadow,
    warmGlow,
    headlightBeam,
    dispose: () => {
      roadTexture.dispose();
      roadBump.dispose();
      roadRoughness.dispose();
      snowSparkle.dispose();
      timberWall.dispose();
      roofShingle.dispose();
      hazardStripe.dispose();
      garageSign.dispose();
      theaterMarquee.dispose();
      clockFace.dispose();
      contactShadow.dispose();
      warmGlow.dispose();
      headlightBeam.dispose();
    },
  };
}
