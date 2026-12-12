import { DistrictId } from './types';

export interface OrientedBoxCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  cos: number;
  sin: number;
  label: string;
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  label: string;
}

export interface ChaletPlacement {
  x: number;
  z: number;
  rotationY: number;
  variant: 'lodge' | 'cottage' | 'bakery';
  name: string;
  width: number;
  depth: number;
  wallColor: number;
  roofColor: number;
}

export interface MarketStallPlacement {
  x: number;
  z: number;
  rotationY: number;
  name: string;
  awningColorA: number;
  awningColorB: number;
}

export interface PropPlacement {
  x: number;
  z: number;
  rotationY?: number;
  scale?: number;
}

export interface StringLightSpan {
  a: [number, number, number];
  b: [number, number, number];
}

export interface PineTreeSeed {
  x: number;
  z: number;
  scale: number;
  tint: number;
  destructible: boolean;
}

// 5× Larger Area Alpine Valley (-190 .. +190 = 380m × 380m playable valley!)
export const PLAYABLE_WORLD_SIZE = 380;
export const PLAYABLE_HALF = PLAYABLE_WORLD_SIZE / 2;
export const FENCE_BOUND = 186.0; // Visible rustic split-rail timber perimeter fence exact coordinate

// Three concentric town-to-wilderness rings
export const INNER_LOOP_OFFSET = 56;
export const MID_LOOP_OFFSET = 112;
export const OUTER_LOOP_OFFSET = 162;

export const ROAD_HALF_WIDTH = 5.2;
export const PLAZA_RADIUS = 16.5;
export const CENTER_ISLAND_RADIUS = 3.1;

// Timberline Plow Municipal Garage on East Inner Boulevard
export const GARAGE_PAD = {
  x: 56,
  z: 0,
  radius: 6.8,
};

export const GARAGE_BUILDING = {
  x: 67.4,
  z: 0,
  width: 8.6,
  depth: 11.4,
};

// Landmark 1: Central Alpine Park, Bandstand Gazebo & Expanded Frozen Skating Pond (NW Inner Core)
export const SKATING_POND = {
  x: -35.5,
  z: -29.5,
  radiusX: 10.2,
  radiusZ: 7.6,
};

export const PARK_GAZEBO = {
  x: -22.5,
  z: -43.5,
  radius: 3.7,
};

// Landmark 2: Alpine Winter Market Precinct (NE Inner Core)
export const WINTER_MARKET_CENTER = {
  x: 34.0,
  z: -34.0,
};

export const MARKET_STALLS: MarketStallPlacement[] = [
  // North Stall Row facing south into the bustling market lane
  { x: 25.0, z: -43.5, rotationY: 0, name: 'Mulled Cider Stall', awningColorA: 0xc43b2b, awningColorB: 0xf7f1e3 },
  { x: 34.0, z: -43.5, rotationY: 0, name: 'Alpine Pretzel Stall', awningColorA: 0x24664e, awningColorB: 0xf7f1e3 },
  { x: 43.0, z: -43.5, rotationY: 0, name: 'Woodcarver Booth', awningColorA: 0x265e94, awningColorB: 0xf7f1e3 },
  // South Stall Row facing north into the bustling market lane
  { x: 25.0, z: -24.5, rotationY: Math.PI, name: 'Cheese & Fondue Stall', awningColorA: 0xd48322, awningColorB: 0xf7f1e3 },
  { x: 34.0, z: -24.5, rotationY: Math.PI, name: 'Roasted Chestnut Stand', awningColorA: 0xc43b2b, awningColorB: 0xf5c451 },
  { x: 43.0, z: -24.5, rotationY: Math.PI, name: 'Wool Scarf Boutique', awningColorA: 0x68305a, awningColorB: 0xf7f1e3 },
];

// Landmark 3: Grand Timberline Alpine Theater / Opera House (SW Inner Core)
export const GRAND_THEATER = {
  x: -38.0,
  z: 35.0,
  width: 15.6, // along local X (becomes world Z with rotationY = PI/2)
  depth: 11.4, // along local Z (becomes world X with rotationY = PI/2; front marquee faces +X!)
  rotationY: Math.PI / 2,
};

// Landmark 4: Alpine Heritage Clocktower (SE Inner Core anchor)
export const CLOCKTOWER = {
  x: 22.0,
  z: 22.0,
  halfW: 2.9,
  halfD: 2.9,
};

// Iconic Welcome Archways framing the 4 entrances to Town Square
export const WELCOME_ARCHES: PropPlacement[] = [
  { x: 0, z: -20.5, rotationY: 0 },
  { x: 0, z: 20.5, rotationY: Math.PI },
  { x: -20.5, z: 0, rotationY: Math.PI / 2 },
  { x: 20.5, z: 0, rotationY: -Math.PI / 2 },
];

/**
 * Authoritative 3-ring alpine valley surface classification:
 * - Central Cobblestone Town Square (radius 16.5)
 * - Bustling Winter Market Cobblestone Promenade (NE core) + Theater Forecourt (SW core) + Park Paths (NW core)
 * - Inner Downtown Ring (±56), Mid Residential Ring (±112), Outer Timberland Loop (±162)
 * - Four Grand Cardinal Boulevards + Garage Courtyard + 8 Chalet Driveways
 */
export function classifySurface(wx: number, wz: number): 'asphalt' | 'plaza' | 'garage' | 'none' {
  const ax = Math.abs(wx);
  const az = Math.abs(wz);

  // Garage courtyard pad on east inner avenue
  if (wx >= 50.0 && wx <= 62.6 && az <= 7.0) {
    return 'garage';
  }

  // Central Town Square cobblestone plaza
  const distCenter = Math.hypot(wx, wz);
  if (distCenter <= PLAZA_RADIUS && distCenter >= CENTER_ISLAND_RADIUS + 0.25) {
    return 'plaza';
  }

  // Winter Market Cobblestone Square & Drive-Through Connectors (NE Core)
  if (wx >= 19.5 && wx <= 48.5 && wz >= -47.5 && wz <= -20.5) {
    return 'plaza';
  }
  // Market north & east access lanes connecting directly onto ±56 ring
  if (wx >= 29.8 && wx <= 38.2 && wz <= -47.0 && wz >= -56.0) {
    return 'plaza';
  }
  if (wz >= -38.2 && wz <= -29.8 && wx >= 48.0 && wx <= 56.0) {
    return 'plaza';
  }

  // Grand Alpine Theater Cobblestone Forecourt (SW Core, linking Theater carpet to South Boulevard)
  if (wx >= -32.2 && wx <= -5.0 && wz >= 25.5 && wz <= 44.5) {
    return 'plaza';
  }

  // Central Alpine Park Scenic Cobblestone Promenade (looping north/east of Pond & Gazebo)
  if (wx >= -19.0 && wx <= -13.0 && wz >= -51.5 && wz <= -18.5) {
    return 'plaza';
  }
  if (wz >= -51.5 && wz <= -46.5 && wx >= -51.0 && wx <= -13.0) {
    return 'plaza';
  }

  // Inner Downtown Ring (±56)
  const onInnerH =
    ax <= INNER_LOOP_OFFSET + ROAD_HALF_WIDTH &&
    Math.abs(az - INNER_LOOP_OFFSET) <= ROAD_HALF_WIDTH;
  const onInnerV =
    az <= INNER_LOOP_OFFSET + ROAD_HALF_WIDTH &&
    Math.abs(ax - INNER_LOOP_OFFSET) <= ROAD_HALF_WIDTH;
  if (onInnerH || onInnerV) return 'asphalt';

  // Mid Residential Ring (±112)
  const onMidH =
    ax <= MID_LOOP_OFFSET + ROAD_HALF_WIDTH &&
    Math.abs(az - MID_LOOP_OFFSET) <= ROAD_HALF_WIDTH;
  const onMidV =
    az <= MID_LOOP_OFFSET + ROAD_HALF_WIDTH &&
    Math.abs(ax - MID_LOOP_OFFSET) <= ROAD_HALF_WIDTH;
  if (onMidH || onMidV) return 'asphalt';

  // Outer Timberland Loop (±162)
  const onOuterH =
    ax <= OUTER_LOOP_OFFSET + ROAD_HALF_WIDTH &&
    Math.abs(az - OUTER_LOOP_OFFSET) <= ROAD_HALF_WIDTH;
  const onOuterV =
    az <= OUTER_LOOP_OFFSET + ROAD_HALF_WIDTH &&
    Math.abs(ax - OUTER_LOOP_OFFSET) <= ROAD_HALF_WIDTH;
  if (onOuterH || onOuterV) return 'asphalt';

  // Four Grand Cardinal Boulevards spanning from Town Square all the way to Outer Loop (±162)
  const onCrossX = ax <= OUTER_LOOP_OFFSET + 1.5 && az <= ROAD_HALF_WIDTH * 0.94;
  const onCrossZ = az <= OUTER_LOOP_OFFSET + 1.5 && ax <= ROAD_HALF_WIDTH * 0.94;
  if ((onCrossX || onCrossZ) && distCenter >= CENTER_ISLAND_RADIUS + 0.25) {
    // Keep clean gap right behind the Garage Building body (x: 62.5..72.5, |z| < 6.8)
    if (!(wx > 62.2 && wx < 72.8 && az < 6.8)) {
      return 'asphalt';
    }
  }

  // East Boulevard continuation past Garage building out to Mid & Outer rings
  if (wx >= 72.0 && wx <= OUTER_LOOP_OFFSET + 1.5 && az <= ROAD_HALF_WIDTH * 0.94) {
    return 'asphalt';
  }

  // Eight scenic chalet driveway pockets across Inner, Mid, and Outer districts
  const driveways: Array<[number, number, number, number]> = [
    [-86, -78, -117.0, -124.5], // Mid North-West
    [78, 86, -117.0, -124.5],   // Mid North-East
    [-86, -78, 117.0, 124.5],   // Mid South-West
    [78, 86, 117.0, 124.5],     // Mid South-East
    [-124.5, -117.0, -86, -78], // Mid West-North
    [117.0, 124.5, 78, 86],     // Mid East-South
    [-46, -38, -167.0, -174.5], // Outer North Frontier Cabin
    [38, 46, 167.0, 174.5],     // Outer South Frontier Cabin
  ];
  for (const [x0, x1, z0, z1] of driveways) {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minZ = Math.min(z0, z1);
    const maxZ = Math.max(z0, z1);
    if (wx >= minX && wx <= maxX && wz >= minZ && wz <= maxZ) {
      return 'asphalt';
    }
  }

  return 'none';
}

export function isPlowableRoad(wx: number, wz: number): boolean {
  if (classifySurface(wx, wz) === 'none') return false;
  for (const s of MARKET_STALLS) {
    if (Math.abs(wx - s.x) <= 2.55 && Math.abs(wz - s.z) <= 1.55) {
      return false;
    }
  }
  return true;
}

export function getDistrictAt(wx: number, wz: number): { id: DistrictId; name: string } {
  if (Math.hypot(wx - GARAGE_PAD.x, wz - GARAGE_PAD.z) <= 13) {
    return { id: 'garage', name: 'Timberline Garage' };
  }
  if (Math.hypot(wx, wz) <= 22) {
    return { id: 'townSquare', name: 'Town Square' };
  }
  if (wx >= 15 && wx <= 54 && wz >= -54 && wz <= -15) {
    return { id: 'winterMarket', name: 'Alpine Winter Market' };
  }
  if (wx >= -54 && wx <= -12 && wz >= -54 && wz <= -14) {
    return { id: 'alpinePark', name: 'Central Alpine Park' };
  }
  if (wx >= -54 && wx <= -8 && wz >= 16 && wz <= 54) {
    return { id: 'grandTheater', name: 'Grand Alpine Theater' };
  }
  const r = Math.hypot(wx, wz);
  if (r <= 82) {
    return { id: 'downtown', name: 'Downtown Village' };
  }
  if (r <= 136) {
    return { id: 'midVillage', name: 'Hillside Chalets' };
  }
  return { id: 'timberlands', name: 'Outer Timberlands' };
}

/**
 * Radial Inverse Density Chalets (64 total handcrafted Swiss chalets):
 * - DENSE URBAN CORE (r < 85m): 38 tightly clustered chalets around Downtown, Market flanks, Theater avenue, & Inner Ring!
 * - MEDIUM MID-RING (85m <= r < 138m): 20 cozy hillside lodges & bakeries along ±112 ring.
 * - SPARSE OUTER SIDES (r >= 138m): Only 6 remote timberline cabins tucked in the deep pine wilderness!
 */
export const CHALET_PLACEMENTS: ChaletPlacement[] = [
  // =========================================================================
  // 1. DENSE DOWNTOWN CORE (r < 85m) — 38 Houses!
  // =========================================================================

  // SE Inner Village Quarter (dense Swiss village cluster framing the Clocktower!)
  { x: 14.5, z: 36.0, rotationY: -Math.PI / 2, variant: 'bakery', name: 'Hearth Bakery', width: 7.4, depth: 5.8, wallColor: 0xe2cba8, roofColor: 0x733a33 },
  { x: 14.5, z: 45.5, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Clocksmith Shop', width: 6.8, depth: 5.6, wallColor: 0xc99666, roofColor: 0x354b5c },
  { x: 34.5, z: 16.5, rotationY: Math.PI, variant: 'lodge', name: 'Pinecrest Inn', width: 8.2, depth: 6.0, wallColor: 0xb0754a, roofColor: 0x425263 },
  { x: 45.0, z: 16.5, rotationY: Math.PI, variant: 'cottage', name: 'Alpen Post', width: 7.0, depth: 5.6, wallColor: 0xdcc5a1, roofColor: 0x623933 },
  { x: 35.5, z: 29.0, rotationY: 0, variant: 'bakery', name: 'Strudel House', width: 7.4, depth: 5.8, wallColor: 0xe0c8a4, roofColor: 0x6e3a32 },
  { x: 45.5, z: 31.5, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Lantern Weaver', width: 6.8, depth: 5.6, wallColor: 0xbd8559, roofColor: 0x344757 },
  { x: 27.0, z: 45.0, rotationY: Math.PI, variant: 'lodge', name: 'Bellsong Lodge', width: 8.0, depth: 6.0, wallColor: 0x9f663f, roofColor: 0x324554 },
  { x: 43.0, z: 45.0, rotationY: Math.PI, variant: 'cottage', name: 'Tanner Cottage', width: 7.2, depth: 5.6, wallColor: 0xd3bea0, roofColor: 0x5c3730 },

  // Inner Core Framing Chalets (hugging the Plaza & Boulevard corners cleanly)
  { x: 15.8, z: -14.2, rotationY: -Math.PI / 2, variant: 'bakery', name: 'Market Patisserie', width: 6.2, depth: 5.2, wallColor: 0xe4cda9, roofColor: 0x733a33 },
  { x: -13.5, z: 14.5, rotationY: Math.PI, variant: 'cottage', name: 'Playbill Cafe', width: 6.8, depth: 5.4, wallColor: 0xd9c2a0, roofColor: 0x3b4d5e },
  { x: -24.5, z: 14.5, rotationY: Math.PI, variant: 'bakery', name: 'Curtain Call Cocoa', width: 7.2, depth: 5.6, wallColor: 0xe0caa8, roofColor: 0x613831 },
  { x: -45.5, z: 15.5, rotationY: Math.PI, variant: 'cottage', name: 'Violin Maker', width: 6.8, depth: 5.6, wallColor: 0xb67b4f, roofColor: 0x354859 },
  { x: -46.8, z: 47.2, rotationY: 0, variant: 'cottage', name: 'Stagecoach Inn', width: 6.4, depth: 5.2, wallColor: 0xa56b42, roofColor: 0x4b5c6b },

  // Dense Inner Ring Outer-Side Perimeter Row (hugging x/z = ±68..±74 right around Downtown!)
  // North Downtown Row (z = -68.5)
  { x: -48.0, z: -68.5, rotationY: 0, variant: 'lodge', name: 'Parkview Lodge', width: 8.2, depth: 6.0, wallColor: 0xa46b42, roofColor: 0x324554 },
  { x: -34.0, z: -68.5, rotationY: 0, variant: 'cottage', name: 'Birch Chalet', width: 7.0, depth: 5.6, wallColor: 0xd4be9e, roofColor: 0x623933 },
  { x: -20.0, z: -68.5, rotationY: 0, variant: 'bakery', name: 'Glacier Sweets', width: 7.2, depth: 5.6, wallColor: 0xe0c8a4, roofColor: 0x3f5061 },
  { x: 16.0, z: -68.5, rotationY: 0, variant: 'bakery', name: 'Bazaar Bakery', width: 7.4, depth: 5.8, wallColor: 0xdec8a7, roofColor: 0x733a33 },
  { x: 30.0, z: -68.5, rotationY: 0, variant: 'lodge', name: 'Merchant Hall', width: 8.4, depth: 6.2, wallColor: 0xb67b4f, roofColor: 0x354859 },
  { x: 46.0, z: -68.5, rotationY: 0, variant: 'cottage', name: 'Spice House', width: 7.0, depth: 5.6, wallColor: 0xc48f62, roofColor: 0x5c3730 },

  // South Downtown Row (z = +68.5)
  { x: -48.0, z: 68.5, rotationY: Math.PI, variant: 'lodge', name: 'Opera Grand Inn', width: 8.4, depth: 6.2, wallColor: 0xa56b42, roofColor: 0x613831 },
  { x: -33.0, z: 68.5, rotationY: Math.PI, variant: 'cottage', name: 'Velvet Tailor', width: 7.0, depth: 5.6, wallColor: 0xd4bd9a, roofColor: 0x3d4e5f },
  { x: -18.5, z: 68.5, rotationY: Math.PI, variant: 'bakery', name: 'Maple Cafe', width: 7.4, depth: 5.6, wallColor: 0xd9c2a0, roofColor: 0x384b5b },
  { x: 16.5, z: 68.5, rotationY: Math.PI, variant: 'cottage', name: 'Clocktower Tea', width: 7.0, depth: 5.6, wallColor: 0xac7249, roofColor: 0x344757 },
  { x: 32.0, z: 68.5, rotationY: Math.PI, variant: 'lodge', name: 'Fireside Tavern', width: 8.2, depth: 6.0, wallColor: 0x996039, roofColor: 0x4b5c6b },
  { x: 48.0, z: 68.5, rotationY: Math.PI, variant: 'cottage', name: 'Cedar Workshop', width: 7.2, depth: 5.6, wallColor: 0xc28a5c, roofColor: 0x613932 },

  // West Downtown Row (x = -68.5)
  { x: -68.5, z: -46.0, rotationY: Math.PI / 2, variant: 'cottage', name: 'Skater Outfitter', width: 7.0, depth: 5.6, wallColor: 0xcbb494, roofColor: 0x3a4d5c },
  { x: -68.5, z: -31.0, rotationY: Math.PI / 2, variant: 'lodge', name: 'Pondside Chalet', width: 8.0, depth: 6.0, wallColor: 0xa26940, roofColor: 0x5d3830 },
  { x: -68.5, z: -16.0, rotationY: Math.PI / 2, variant: 'bakery', name: 'Warm Scone Co', width: 7.0, depth: 5.6, wallColor: 0xdec9aa, roofColor: 0x3d4e5f },
  { x: -68.5, z: 16.5, rotationY: Math.PI / 2, variant: 'cottage', name: 'Lyric Bookshop', width: 7.0, depth: 5.6, wallColor: 0xd4be9e, roofColor: 0x613831 },
  { x: -68.5, z: 32.0, rotationY: Math.PI / 2, variant: 'lodge', name: 'Backstage Lodge', width: 8.2, depth: 6.0, wallColor: 0x9e653d, roofColor: 0x354859 },
  { x: -68.5, z: 47.0, rotationY: Math.PI / 2, variant: 'cottage', name: 'Sleighwright', width: 6.8, depth: 5.4, wallColor: 0xb1764b, roofColor: 0x445666 },

  // East Downtown Row (x = +68.5, cleanly skipping the Garage building around z: -11..+11)
  { x: 68.5, z: -46.0, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Market Inn', width: 7.0, depth: 5.6, wallColor: 0xd0b99c, roofColor: 0x613932 },
  { x: 68.5, z: -31.0, rotationY: -Math.PI / 2, variant: 'lodge', name: 'Guildmaster Hall', width: 8.0, depth: 6.0, wallColor: 0xa96f46, roofColor: 0x384a5a },
  { x: 68.5, z: -16.5, rotationY: -Math.PI / 2, variant: 'bakery', name: 'Garage Diner', width: 6.8, depth: 5.4, wallColor: 0xe0caa8, roofColor: 0x733a33 },
  { x: 68.5, z: 16.5, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Plow Mechanic', width: 7.0, depth: 5.4, wallColor: 0xbc8155, roofColor: 0x394b5b },
  { x: 68.5, z: 32.0, rotationY: -Math.PI / 2, variant: 'lodge', name: 'Sawmill Manor', width: 8.2, depth: 6.0, wallColor: 0x9f663f, roofColor: 0x455666 },
  { x: 68.5, z: 47.0, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Bellringer Den', width: 6.8, depth: 5.4, wallColor: 0xc9b08e, roofColor: 0x5c3730 },

  // Inner-Mid Corner Estates (r ~ 82m)
  { x: -69.0, z: -69.0, rotationY: Math.PI * 0.25, variant: 'lodge', name: 'Northwind Villa', width: 8.2, depth: 6.0, wallColor: 0xb67b4f, roofColor: 0x354859 },
  { x: 69.0, z: 69.0, rotationY: -Math.PI * 0.75, variant: 'lodge', name: 'Southgate Villa', width: 8.2, depth: 6.0, wallColor: 0xa46b42, roofColor: 0x613831 },

  // =========================================================================
  // 2. MEDIUM MID-RING RESIDENTIAL DISTRICT (85m <= r < 138m) — 20 Houses
  // =========================================================================
  // North Mid-Ring (±112)
  { x: -92.0, z: -98.0, rotationY: 0, variant: 'lodge', name: 'Glacier Crest', width: 8.2, depth: 6.0, wallColor: 0x9f663f, roofColor: 0x324554 },
  { x: -45.0, z: -98.0, rotationY: 0, variant: 'cottage', name: 'Spruce Hollow', width: 7.0, depth: 5.6, wallColor: 0xd3bea0, roofColor: 0x623933 },
  { x: 45.0, z: -98.0, rotationY: 0, variant: 'bakery', name: 'Frost Bakery', width: 7.2, depth: 5.6, wallColor: 0xe0caa8, roofColor: 0x3b4d5e },
  { x: 92.0, z: -98.0, rotationY: 0, variant: 'lodge', name: 'Summit Chalet', width: 8.2, depth: 6.0, wallColor: 0xb67b4f, roofColor: 0x354859 },
  { x: -18.0, z: -126.0, rotationY: 0, variant: 'cottage', name: 'Eagle Nest', width: 7.2, depth: 5.6, wallColor: 0xcbb494, roofColor: 0x3a4d5c },
  { x: 22.0, z: -126.0, rotationY: 0, variant: 'cottage', name: 'Alpine Ridge', width: 7.0, depth: 5.4, wallColor: 0xb77d52, roofColor: 0x455666 },

  // South Mid-Ring (±112)
  { x: -92.0, z: 98.0, rotationY: Math.PI, variant: 'cottage', name: 'Snowdrop Manor', width: 7.2, depth: 5.6, wallColor: 0xd4be9e, roofColor: 0x613831 },
  { x: -45.0, z: 98.0, rotationY: Math.PI, variant: 'lodge', name: 'Valley Lodge', width: 8.2, depth: 6.0, wallColor: 0x9e653d, roofColor: 0x354859 },
  { x: 45.0, z: 98.0, rotationY: Math.PI, variant: 'bakery', name: 'Honey House', width: 7.2, depth: 5.6, wallColor: 0xdcc5a1, roofColor: 0x3f5061 },
  { x: 92.0, z: 98.0, rotationY: Math.PI, variant: 'cottage', name: 'Pine Hollow', width: 7.0, depth: 5.6, wallColor: 0xb88156, roofColor: 0x4b5c6b },
  { x: -20.0, z: 126.0, rotationY: Math.PI, variant: 'cottage', name: 'Hearthstone', width: 7.0, depth: 5.4, wallColor: 0xa96f46, roofColor: 0x384a5a },
  { x: 24.0, z: 126.0, rotationY: Math.PI, variant: 'lodge', name: 'Southpeak Inn', width: 8.0, depth: 5.8, wallColor: 0xc48f62, roofColor: 0x5c3730 },

  // West Mid-Ring
  { x: -98.0, z: -42.0, rotationY: Math.PI / 2, variant: 'cottage', name: 'West Watch', width: 7.0, depth: 5.4, wallColor: 0xc9b08e, roofColor: 0x384b5b },
  { x: -98.0, z: 42.0, rotationY: Math.PI / 2, variant: 'bakery', name: 'Cider Mill', width: 7.2, depth: 5.6, wallColor: 0xdec9aa, roofColor: 0x3d4e5f },
  { x: -126.0, z: -22.0, rotationY: Math.PI / 2, variant: 'lodge', name: 'Ski Chalet', width: 8.0, depth: 5.8, wallColor: 0xa26940, roofColor: 0x5d3830 },
  { x: -126.0, z: 24.0, rotationY: Math.PI / 2, variant: 'cottage', name: 'Bear Cabin', width: 6.8, depth: 5.4, wallColor: 0xb1764b, roofColor: 0x445666 },

  // East Mid-Ring
  { x: 98.0, z: -42.0, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Fox Den', width: 7.0, depth: 5.4, wallColor: 0xbc8155, roofColor: 0x394b5b },
  { x: 98.0, z: 42.0, rotationY: -Math.PI / 2, variant: 'lodge', name: 'Timber Lodge', width: 8.0, depth: 5.8, wallColor: 0xd0b99c, roofColor: 0x613932 },
  { x: 126.0, z: -24.0, rotationY: -Math.PI / 2, variant: 'cottage', name: 'East Outlook', width: 6.8, depth: 5.4, wallColor: 0xc28a5c, roofColor: 0x354859 },
  { x: 126.0, z: 22.0, rotationY: -Math.PI / 2, variant: 'cottage', name: 'Woodsman Hut', width: 6.8, depth: 5.4, wallColor: 0xa56b42, roofColor: 0x425263 },

  // =========================================================================
  // 3. SPARSE OUTER FRONTIER CABINS (r >= 138m) — Only 6 Remote Cabins!
  //    (Deep destructible pine forests dominate the sides & outer edges!)
  // =========================================================================
  { x: -42.0, z: -178.0, rotationY: 0, variant: 'cottage', name: 'North Pass Cabin', width: 6.6, depth: 5.2, wallColor: 0x9e653d, roofColor: 0x354859 },
  { x: 42.0, z: 178.0, rotationY: Math.PI, variant: 'cottage', name: 'South Trail Hut', width: 6.6, depth: 5.2, wallColor: 0xb0754a, roofColor: 0x5c3730 },
  { x: -176.0, z: -20.0, rotationY: Math.PI / 2, variant: 'cottage', name: 'West Ranger Post', width: 6.8, depth: 5.2, wallColor: 0xa96f46, roofColor: 0x3a4d5c },
  { x: 176.0, z: 20.0, rotationY: -Math.PI / 2, variant: 'cottage', name: 'East Lumber Post', width: 6.8, depth: 5.2, wallColor: 0xbc8155, roofColor: 0x455666 },
  { x: -145.0, z: 145.0, rotationY: -Math.PI * 0.25, variant: 'cottage', name: 'Glade Hermitage', width: 6.4, depth: 5.0, wallColor: 0xa46b42, roofColor: 0x384a5a },
  { x: 145.0, z: -145.0, rotationY: Math.PI * 0.75, variant: 'cottage', name: 'Frostbite Outpost', width: 6.4, depth: 5.0, wallColor: 0xb77d52, roofColor: 0x613831 },
];

// Street lamps strictly on snowy sidewalks (well clear of all road widths & plazas)
export const LAMP_POSTS: PropPlacement[] = [
  // Town Square ring (radius ~14.2)
  { x: -11.5, z: -11.5, rotationY: Math.PI * 0.25 },
  { x: 11.5, z: -11.5, rotationY: -Math.PI * 0.25 },
  { x: -11.5, z: 11.5, rotationY: Math.PI * 0.75 },
  { x: 11.5, z: 11.5, rotationY: -Math.PI * 0.75 },

  // Alpine Winter Market corners (NE Core)
  { x: 20.5, z: -47.5, rotationY: Math.PI * 0.25 },
  { x: 47.5, z: -47.5, rotationY: -Math.PI * 0.25 },
  { x: 20.5, z: -20.5, rotationY: Math.PI * 0.75 },
  { x: 47.5, z: -20.5, rotationY: -Math.PI * 0.75 },

  // Central Alpine Park promenade lamps (NW Core)
  { x: -12.5, z: -22.0, rotationY: -Math.PI / 2 },
  { x: -12.5, z: -38.0, rotationY: -Math.PI / 2 },
  { x: -34.0, z: -48.5, rotationY: 0 },
  { x: -48.5, z: -30.0, rotationY: Math.PI / 2 },

  // Grand Alpine Theater Forecourt lamps (SW Core)
  { x: -29.5, z: 25.0, rotationY: Math.PI * 0.25 },
  { x: -29.5, z: 45.0, rotationY: Math.PI * 0.75 },
  { x: -14.0, z: 25.0, rotationY: -Math.PI * 0.25 },
  { x: -14.0, z: 45.0, rotationY: -Math.PI * 0.75 },

  // Inner Ring (±56) inner & outer intersections
  { x: -48.5, z: -48.5, rotationY: Math.PI * 0.25 },
  { x: 48.5, z: 48.5, rotationY: -Math.PI * 0.75 },
  { x: -63.0, z: -63.0, rotationY: -Math.PI * 0.75 },
  { x: 63.0, z: -63.0, rotationY: Math.PI * 0.75 },
  { x: -63.0, z: 63.0, rotationY: -Math.PI * 0.25 },
  { x: 63.0, z: 63.0, rotationY: Math.PI * 0.25 },

  // Inner Ring Cardinal intersections
  { x: -48.5, z: -7.5, rotationY: 0 },
  { x: -48.5, z: 7.5, rotationY: Math.PI },
  { x: 48.5, z: -7.5, rotationY: 0 },
  { x: 48.5, z: 7.5, rotationY: Math.PI },
  { x: -7.5, z: -48.5, rotationY: Math.PI / 2 },
  { x: 7.5, z: -48.5, rotationY: -Math.PI / 2 },
  { x: -7.5, z: 48.5, rotationY: Math.PI / 2 },
  { x: 7.5, z: 48.5, rotationY: -Math.PI / 2 },

  // Mid Ring (±112) scenic lamps
  { x: -104.5, z: -104.5, rotationY: Math.PI * 0.25 },
  { x: 104.5, z: -104.5, rotationY: -Math.PI * 0.25 },
  { x: -104.5, z: 104.5, rotationY: Math.PI * 0.75 },
  { x: 104.5, z: 104.5, rotationY: -Math.PI * 0.75 },
  { x: -104.5, z: -7.5, rotationY: 0 },
  { x: -104.5, z: 7.5, rotationY: Math.PI },
  { x: 104.5, z: -7.5, rotationY: 0 },
  { x: 104.5, z: 7.5, rotationY: Math.PI },
  { x: -7.5, z: -104.5, rotationY: Math.PI / 2 },
  { x: 7.5, z: -104.5, rotationY: -Math.PI / 2 },
  { x: -7.5, z: 104.5, rotationY: Math.PI / 2 },
  { x: 7.5, z: 104.5, rotationY: -Math.PI / 2 },

  // Outer Loop (±162) trailhead lanterns
  { x: -154.5, z: -7.5, rotationY: 0 },
  { x: 154.5, z: 7.5, rotationY: Math.PI },
  { x: -7.5, z: -154.5, rotationY: Math.PI / 2 },
  { x: 7.5, z: 154.5, rotationY: -Math.PI / 2 },
];

export const STRING_LIGHT_SPANS: StringLightSpan[] = [
  // Town Square festive halo
  { a: [-11.5, 4.1, -11.5], b: [11.5, 4.1, -11.5] },
  { a: [11.5, 4.1, -11.5], b: [11.5, 4.1, 11.5] },
  { a: [11.5, 4.1, 11.5], b: [-11.5, 4.1, 11.5] },
  { a: [-11.5, 4.1, 11.5], b: [-11.5, 4.1, -11.5] },
  // Alpine Winter Market crisscrossing warm festoon canopies!
  { a: [20.5, 4.1, -47.5], b: [47.5, 4.1, -47.5] },
  { a: [20.5, 4.1, -20.5], b: [47.5, 4.1, -20.5] },
  { a: [20.5, 4.1, -47.5], b: [47.5, 4.1, -20.5] },
  { a: [47.5, 4.1, -47.5], b: [20.5, 4.1, -20.5] },
  // Grand Theater red-carpet forecourt garlands
  { a: [-29.5, 4.1, 25.0], b: [-14.0, 4.1, 25.0] },
  { a: [-29.5, 4.1, 45.0], b: [-14.0, 4.1, 45.0] },
  { a: [-29.5, 4.1, 25.0], b: [-29.5, 4.1, 45.0] },
  // Inner Ring avenue arches
  { a: [-48.5, 4.1, -7.5], b: [-48.5, 4.1, 7.5] },
  { a: [48.5, 4.1, -7.5], b: [48.5, 4.1, 7.5] },
  { a: [-7.5, 4.1, -48.5], b: [7.5, 4.1, -48.5] },
  { a: [-7.5, 4.1, 48.5], b: [7.5, 4.1, 48.5] },
  // Mid Ring avenue garlands
  { a: [-104.5, 4.1, -7.5], b: [-104.5, 4.1, 7.5] },
  { a: [104.5, 4.1, -7.5], b: [104.5, 4.1, 7.5] },
  { a: [-7.5, 4.1, -104.5], b: [7.5, 4.1, -104.5] },
  { a: [-7.5, 4.1, 104.5], b: [7.5, 4.1, 104.5] },
];

export const SNOWMAN_PLACEMENTS: PropPlacement[] = [
  { x: -23.0, z: -22.5, rotationY: 0.4, scale: 1.08 },
  { x: -46.5, z: -21.5, rotationY: 1.1, scale: 1.0 },
  { x: -34.0, z: -42.5, rotationY: -0.5, scale: 1.12 },
  { x: 18.0, z: -18.5, rotationY: -0.7, scale: 0.98 },
  { x: -16.5, z: 21.5, rotationY: 2.1, scale: 1.04 },
  { x: 17.0, z: 26.5, rotationY: -2.4, scale: 1.06 },
  { x: 62.5, z: -10.5, rotationY: -1.4, scale: 0.96 },
  { x: -84.0, z: -96.0, rotationY: 0.8, scale: 1.1 },
  { x: 84.0, z: 96.0, rotationY: -2.0, scale: 1.02 },
];

/**
 * Exact 1:1 visual-to-physics colliders across the 380m alpine valley.
 * Every building, market stall, theater facade, clocktower, gazebo, arch pier, and street lamp
 * matches its exact visible footprint with ZERO invisible walls.
 */
export function buildTownColliders(): {
  obbs: OrientedBoxCollider[];
  circles: CircleCollider[];
} {
  const obbs: OrientedBoxCollider[] = [];
  const circles: CircleCollider[] = [];

  // Town Square Tree Stone Planter
  circles.push({
    x: 0,
    z: 0,
    radius: CENTER_ISLAND_RADIUS,
    label: 'Town Square Tree',
  });

  // Central Alpine Park Bandstand Gazebo
  circles.push({
    x: PARK_GAZEBO.x,
    z: PARK_GAZEBO.z,
    radius: PARK_GAZEBO.radius,
    label: 'Park Gazebo',
  });

  // All 64 Alpine Chalets
  for (const c of CHALET_PLACEMENTS) {
    obbs.push({
      x: c.x,
      z: c.z,
      halfW: c.width * 0.5 + 0.08,
      halfD: c.depth * 0.5 + 0.08,
      cos: Math.cos(-c.rotationY),
      sin: Math.sin(-c.rotationY),
      label: c.name,
    });
  }

  // Winter Market Timber Stalls (exact 4.6m × 2.6m stall booths)
  for (const s of MARKET_STALLS) {
    obbs.push({
      x: s.x,
      z: s.z,
      halfW: 2.35,
      halfD: 1.35,
      cos: Math.cos(-s.rotationY),
      sin: Math.sin(-s.rotationY),
      label: s.name,
    });
  }

  // Grand Timberline Alpine Theater main building
  obbs.push({
    x: GRAND_THEATER.x,
    z: GRAND_THEATER.z,
    halfW: GRAND_THEATER.width * 0.5 + 0.1,
    halfD: GRAND_THEATER.depth * 0.5 + 0.1,
    cos: Math.cos(-GRAND_THEATER.rotationY),
    sin: Math.sin(-GRAND_THEATER.rotationY),
    label: 'Grand Alpine Theater',
  });

  // Alpine Heritage Clocktower
  obbs.push({
    x: CLOCKTOWER.x,
    z: CLOCKTOWER.z,
    halfW: CLOCKTOWER.halfW,
    halfD: CLOCKTOWER.halfD,
    cos: 1,
    sin: 0,
    label: 'Alpine Clocktower',
  });

  // Timberline Plow Garage Building
  obbs.push({
    x: GARAGE_BUILDING.x,
    z: GARAGE_BUILDING.z,
    halfW: GARAGE_BUILDING.width * 0.5,
    halfD: GARAGE_BUILDING.depth * 0.5,
    cos: 1,
    sin: 0,
    label: 'Plow Garage',
  });

  // Welcome Archway Side Timber Piers (drive cleanly right through the wide 11.4m center!)
  for (const arch of WELCOME_ARCHES) {
    const cosA = Math.cos(arch.rotationY ?? 0);
    const sinA = Math.sin(arch.rotationY ?? 0);
    for (const side of [-5.85, 5.85]) {
      circles.push({
        x: arch.x + side * cosA,
        z: arch.z - side * sinA,
        radius: 0.45,
        label: 'Village Arch Pier',
      });
    }
  }

  // Tight Street Lamp Poles
  for (const l of LAMP_POSTS) {
    circles.push({ x: l.x, z: l.z, radius: 0.22, label: 'Street Lamp' });
  }

  return { obbs, circles };
}

/**
 * Generates destructible alpine pines following the strict RADIAL INVERSE DENSITY LAW:
 * - Sparse ornamental pines in the dense town center (r < 75m)
 * - Medium mixed groves in the mid residential ring (75m <= r < 130m)
 * - Lush, dense harvestable pine forests along the outer sides & edges (130m <= r <= 184m)
 * Plus 420 scenic horizon pines beyond the wooden perimeter fence!
 */
export function generatePineForest(obbs: OrientedBoxCollider[]): PineTreeSeed[] {
  const trees: PineTreeSeed[] = [];
  let seed = 202605;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Spatial bucket check for O(1) tree spacing during generation
  const bucketSize = 10;
  const buckets = new Map<string, PineTreeSeed[]>();
  const bucketKey = (bx: number, bz: number) => `${bx},${bz}`;
  const addTree = (t: PineTreeSeed) => {
    trees.push(t);
    const bx = Math.floor(t.x / bucketSize);
    const bz = Math.floor(t.z / bucketSize);
    const key = bucketKey(bx, bz);
    const list = buckets.get(key);
    if (list) list.push(t);
    else buckets.set(key, [t]);
  };
  const hasNearbyTree = (x: number, z: number, minDist: number): boolean => {
    const bx = Math.floor(x / bucketSize);
    const bz = Math.floor(z / bucketSize);
    const minDistSq = minDist * minDist;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const list = buckets.get(bucketKey(bx + dx, bz + dz));
        if (!list) continue;
        for (const t of list) {
          const ddx = t.x - x;
          const ddz = t.z - z;
          if (ddx * ddx + ddz * ddz < minDistSq) return true;
        }
      }
    }
    return false;
  };

  const overlapsObstacle = (x: number, z: number, pad: number) => {
    // Pond exclusion
    const pdx = (x - SKATING_POND.x) / (SKATING_POND.radiusX + pad + 1.2);
    const pdz = (z - SKATING_POND.z) / (SKATING_POND.radiusZ + pad + 1.2);
    if (pdx * pdx + pdz * pdz < 1.0) return true;

    // Gazebo exclusion
    if (Math.hypot(x - PARK_GAZEBO.x, z - PARK_GAZEBO.z) < PARK_GAZEBO.radius + pad + 1.4) {
      return true;
    }

    // Keep Winter Market & Theater Forecourt breathing cleanly
    if (x >= 17 && x <= 51 && z >= -51 && z <= -17) return true;
    if (x >= -48 && x <= -8 && z >= 21 && z <= 48) return true;

    for (const b of obbs) {
      const dx = x - b.x;
      const dz = z - b.z;
      const lx = dx * b.cos - dz * b.sin;
      const lz = dx * b.sin + dz * b.cos;
      if (Math.abs(lx) <= b.halfW + pad && Math.abs(lz) <= b.halfD + pad) {
        return true;
      }
    }
    for (const l of LAMP_POSTS) {
      if (Math.hypot(x - l.x, z - l.z) < pad + 1.6) return true;
    }
    return false;
  };

  const isClearOfRoads = (x: number, z: number): boolean => {
    if (isPlowableRoad(x, z)) return false;
    if (
      isPlowableRoad(x + 2.1, z) ||
      isPlowableRoad(x - 2.1, z) ||
      isPlowableRoad(x, z + 2.1) ||
      isPlowableRoad(x, z - 2.1)
    ) {
      return false;
    }
    return true;
  };

  // Tier A: Sparse curated ornamental pines in the Downtown Core (r < 75m -> ~14 pines)
  let attempts = 0;
  let coreCount = 0;
  while (coreCount < 14 && attempts < 1200) {
    attempts++;
    const x = (rand() - 0.5) * 144;
    const z = (rand() - 0.5) * 144;
    const r = Math.hypot(x, z);
    if (r < PLAZA_RADIUS + 5.0 || r >= 75) continue;
    if (!isClearOfRoads(x, z)) continue;
    if (overlapsObstacle(x, z, 2.3)) continue;
    if (hasNearbyTree(x, z, 11.5)) continue;
    addTree({ x, z, scale: 0.78 + rand() * 0.32, tint: rand(), destructible: true });
    coreCount++;
  }

  // Tier B: Medium Residential Wooded Groves (75m <= r < 130m -> ~125 pines)
  attempts = 0;
  let midCount = 0;
  while (midCount < 125 && attempts < 3600) {
    attempts++;
    const x = (rand() - 0.5) * 256;
    const z = (rand() - 0.5) * 256;
    const r = Math.hypot(x, z);
    if (r < 75 || r >= 130) continue;
    if (!isClearOfRoads(x, z)) continue;
    if (overlapsObstacle(x, z, 2.0)) continue;
    if (hasNearbyTree(x, z, 6.6)) continue;
    addTree({ x, z, scale: 0.85 + rand() * 0.48, tint: rand(), destructible: true });
    midCount++;
  }

  // Tier C: Lush Dense Outer Timberland Forests along the sides & edges (r >= 126m or |x|/|z| >= 122m -> ~475 pines!)
  attempts = 0;
  let outerCount = 0;
  while (outerCount < 475 && attempts < 14000) {
    attempts++;
    const x = (rand() - 0.5) * (FENCE_BOUND * 2 - 5);
    const z = (rand() - 0.5) * (FENCE_BOUND * 2 - 5);
    const maxAxis = Math.max(Math.abs(x), Math.abs(z));
    const r = Math.hypot(x, z);
    if (r < 126 && maxAxis < 122) continue;
    if (!isClearOfRoads(x, z)) continue;
    if (overlapsObstacle(x, z, 1.85)) continue;
    const minSpacing = maxAxis > 168 ? 3.2 : 3.7;
    if (hasNearbyTree(x, z, minSpacing)) continue;
    addTree({ x, z, scale: 0.88 + rand() * 0.7, tint: rand(), destructible: true });
    outerCount++;
  }

  // Tier D: Scenic Horizon Wilderness Pines outside the 380m wooden perimeter fence
  for (let i = 0; i < 420; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 192 + rand() * 115;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (Math.abs(x) < FENCE_BOUND + 2.5 && Math.abs(z) < FENCE_BOUND + 2.5) continue;
    trees.push({
      x,
      z,
      scale: 1.15 + rand() * 1.1,
      tint: rand(),
      destructible: false,
    });
  }

  return trees;
}
