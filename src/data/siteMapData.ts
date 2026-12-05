import type { Permit } from '../types';

export const MAP_WIDTH = 1040;
export const MAP_HEIGHT = 760;

export type ZoneCategory = 'utilities' | 'brewing' | 'packaging' | 'instrumentation' | 'support';

export interface SiteMapZone {
  id: string;
  label: string;
  shortLabel?: string;
  dept: string;
  category: ZoneCategory;
  x: number;
  y: number;
  w: number;
  h: number;
  keywords: string[];
}

export interface SiteMapRamp {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SiteMapCrossing {
  x: number;
  y: number;
  w: number;
  h: number;
  vertical?: boolean;
}

// Reconstructed from the UBL Main Gate site layout & emergency evacuation map (Port Bell, 1:400)
export const UBL_COMPOUND_OUTLINE =
  'M 110 562 L 116 172 L 222 172 L 254 58 L 548 58 L 548 158 L 892 172 L 898 708 L 728 728 L 166 592 Z';

export const UBL_ROADS = [
  {
    id: 'main_road',
    label: 'MAIN ROAD',
    d: 'M 40 598 L 170 618 L 732 746 L 980 718',
    lx: 245,
    ly: 682,
    rotate: 13,
  },
  {
    id: 'chorley_crescent',
    label: 'CHORLEY  ·  CRESCENT',
    d: 'M 944 164 L 948 724',
    lx: 966,
    ly: 435,
    rotate: -90,
  },
];

export const UBL_GRASS_VERGE = '185,600 338,634 326,658 176,620';

export const UBL_GATES: { id: string; label: string; x: number; y: number }[] = [
  { id: 'main_gate', label: 'MAIN GATE', x: 162, y: 586 },
  { id: 'ne_gate', label: 'GATE', x: 892, y: 248 },
  { id: 'se_gate', label: 'GATE', x: 874, y: 706 },
];

export const UBL_ASSEMBLY_POINT = {
  id: 'assembly_point',
  label: 'Assembly Point',
  x: 274,
  y: 540,
};

export const UBL_RAMPS: SiteMapRamp[] = [
  { x: 222, y: 184, w: 12, h: 32 },
  { x: 486, y: 146, w: 32, h: 9 },
  { x: 356, y: 318, w: 14, h: 12 },
  { x: 750, y: 256, w: 28, h: 11 },
  { x: 842, y: 328, w: 10, h: 42 },
  { x: 694, y: 398, w: 10, h: 36 },
  { x: 430, y: 562, w: 242, h: 10 },
];

export const UBL_PARKING_SPOTS: { x: number; y: number }[] = [
  { x: 204, y: 214 },
  { x: 174, y: 272 },
  { x: 164, y: 428 },
  { x: 164, y: 510 },
  { x: 198, y: 504 },
  { x: 438, y: 418 },
  { x: 492, y: 598 },
  { x: 616, y: 598 },
  { x: 682, y: 636 },
  { x: 866, y: 214 },
];

export const UBL_CROSSINGS: SiteMapCrossing[] = [
  { x: 518, y: 228, w: 12, h: 24, vertical: true },
  { x: 252, y: 446, w: 24, h: 12, vertical: false },
  { x: 352, y: 446, w: 24, h: 12, vertical: false },
  { x: 486, y: 626, w: 24, h: 34, vertical: true },
  { x: 882, y: 244, w: 22, h: 10, vertical: false },
];

// Emergency evacuation routes reconstructed from red escape paths on the UBL map
export const UBL_EVACUATION_ROUTES: string[] = [
  // North loop down toward NW and central corridors
  'M 235 162 L 266 78 L 368 78 L 368 136 L 420 136',
  'M 235 162 L 235 246 L 198 246 L 198 528 L 254 540',
  // Upper-east Production / Driveway corridor
  'M 848 244 L 540 244 L 540 218 L 625 218 L 762 244',
  // Central Spine from Production Line & DAL Plant toward Main Gate Assembly Point
  'M 842 296 L 842 384 L 704 384 L 444 434 L 284 434 L 200 434',
  'M 366 364 L 366 492 L 328 532 L 296 540',
  'M 254 380 L 254 514 L 272 528',
  // South apron from Pallets / Effluent / Water Recovery to Assembly Point & SE Gate
  'M 862 396 L 862 444 L 716 444 L 716 584 L 408 584 L 348 564 L 296 546',
  'M 730 606 L 730 704 L 862 694',
  'M 412 504 L 412 584',
  'M 548 504 L 548 584',
  'M 642 504 L 642 584',
  // West Stores feeder paths
  'M 136 286 L 194 286',
  'M 136 338 L 194 338',
  'M 136 476 L 194 476',
  'M 136 526 L 194 526',
];

export const UBL_ZONES: SiteMapZone[] = [
  {
    id: 'biomass_boiler',
    label: 'Bio-Mass Boiler House',
    shortLabel: 'Bio-Mass Boiler House',
    dept: 'Utilities',
    category: 'utilities',
    x: 122,
    y: 178,
    w: 76,
    h: 58,
    keywords: ['boiler house', 'bio-mass', 'biomass', 'steam boiler'],
  },
  {
    id: 'tank_2_3',
    label: 'Tank 2 & 3',
    shortLabel: 'Tank 2 & 3',
    dept: 'Utilities',
    category: 'utilities',
    x: 224,
    y: 158,
    w: 62,
    h: 72,
    keywords: ['tank 2', 'tank 3', 'offloading area', 'water tank'],
  },
  {
    id: 'pallets_repair',
    label: 'Pallets Repair',
    shortLabel: 'Pallets Repair',
    dept: 'Packaging',
    category: 'packaging',
    x: 422,
    y: 72,
    w: 96,
    h: 56,
    keywords: ['pallets repair', 'pallet repair'],
  },
  {
    id: 'waste_bins',
    label: 'Waste Bins',
    shortLabel: 'Waste Bins',
    dept: 'Utilities',
    category: 'support',
    x: 372,
    y: 152,
    w: 58,
    h: 48,
    keywords: ['waste bin', 'waste'],
  },
  {
    id: 'trucks_turning',
    label: 'Trucks Turning Area',
    shortLabel: 'Trucks Turning Area',
    dept: 'Packaging',
    category: 'support',
    x: 440,
    y: 146,
    w: 102,
    h: 58,
    keywords: ['trucks turning', 'turning area'],
  },
  {
    id: 'bottle_crusher',
    label: 'Bottle Crusher & Cullet Pit',
    shortLabel: 'Bottle Crusher / Cullet Pit',
    dept: 'Packaging',
    category: 'packaging',
    x: 416,
    y: 210,
    w: 108,
    h: 34,
    keywords: ['bottle crusher', 'cullet pit', 'cullet', 'crusher'],
  },
  {
    id: 'north_driveway',
    label: 'Kegboy Block & Weigh Bridge',
    shortLabel: 'Kegboy Block / Weigh Bridge',
    dept: 'Packaging',
    category: 'packaging',
    x: 556,
    y: 174,
    w: 224,
    h: 56,
    keywords: ['kegboy', 'scaling room', 'new toilets', 'north driveway'],
  },
  {
    id: 'forklift_yard',
    label: 'Forklifts Parking Yard',
    shortLabel: 'Forklifts Yard',
    dept: 'Packaging',
    category: 'support',
    x: 790,
    y: 184,
    w: 90,
    h: 56,
    keywords: ['forklift', 'forklifts parking'],
  },
  {
    id: 'stores_west',
    label: 'Stores Wing',
    shortLabel: 'Stores',
    dept: 'Utilities',
    category: 'support',
    x: 122,
    y: 244,
    w: 76,
    h: 174,
    keywords: ['stores', 'store', 'warehouse'],
  },
  {
    id: 'loading_nw',
    label: 'Loading & Offloading (NW)',
    shortLabel: 'Loading & Offloading',
    dept: 'Packaging',
    category: 'support',
    x: 212,
    y: 246,
    w: 128,
    h: 52,
    keywords: ['loading & offloading', 'north loading'],
  },
  {
    id: 'brew_house',
    label: 'Brew House',
    shortLabel: 'Brew House',
    dept: 'Brewing',
    category: 'brewing',
    x: 266,
    y: 304,
    w: 92,
    h: 56,
    keywords: ['brewhouse', 'brew house', 'mash', 'wort'],
  },
  {
    id: 'new_dpvs',
    label: 'New DPVs (Fermentation)',
    shortLabel: 'New DPVs',
    dept: 'Brewing',
    category: 'brewing',
    x: 368,
    y: 258,
    w: 68,
    h: 112,
    keywords: ['fermentation cellar', 'fermentation', 'dpv', 'new dpvs', 'cellar'],
  },
  {
    id: 'dal_filter',
    label: 'DAL Plant & Filter',
    shortLabel: 'DAL Plant & Filter',
    dept: 'Brewing',
    category: 'brewing',
    x: 444,
    y: 256,
    w: 44,
    h: 128,
    keywords: ['filtration', 'filter', 'dal plant', 'bright beer'],
  },
  {
    id: 'production_line',
    label: 'Production Line (Bottle / Pasteuriser / Keg)',
    shortLabel: 'Production Line',
    dept: 'Packaging',
    category: 'packaging',
    x: 496,
    y: 256,
    w: 332,
    h: 122,
    keywords: ['production line', 'bottle filler', 'pasteuriser', 'keg line', 'palletiser', 'packaging', 'keg room'],
  },
  {
    id: 'dry_yeast',
    label: 'Dry Yeast Store',
    shortLabel: 'Dry Yeast',
    dept: 'Brewing',
    category: 'brewing',
    x: 216,
    y: 362,
    w: 40,
    h: 48,
    keywords: ['yeast', 'dry yeast'],
  },
  {
    id: 'engine_room',
    label: 'Engine Room & Compressor House',
    shortLabel: 'Engine Room',
    dept: 'Utilities',
    category: 'utilities',
    x: 264,
    y: 368,
    w: 94,
    h: 64,
    keywords: ['compressor house', 'compressor', 'engine room', 'ammonia', 'refrigeration'],
  },
  {
    id: 'fuel_tank',
    label: 'Fuel Tank',
    shortLabel: 'Fuel Tank',
    dept: 'Utilities',
    category: 'utilities',
    x: 366,
    y: 382,
    w: 40,
    h: 48,
    keywords: ['fuel tank', 'diesel', 'hfo'],
  },
  {
    id: 'switch_room',
    label: 'Switch Room',
    shortLabel: 'Switch Room',
    dept: 'Utilities',
    category: 'utilities',
    x: 204,
    y: 416,
    w: 58,
    h: 40,
    keywords: ['switch room', 'switchgear', 'mcc', 'electrical room'],
  },
  {
    id: 'workshop',
    label: 'Workshop & Lower Stores',
    shortLabel: 'Workshop / Stores',
    dept: 'Utilities',
    category: 'support',
    x: 122,
    y: 426,
    w: 66,
    h: 118,
    keywords: ['workshop', 'maintenance shop'],
  },
  {
    id: 'instruments_lab',
    label: 'Instrumentation, Control Room & Lab',
    shortLabel: 'Instruments / Control / Lab',
    dept: 'Instrumentation',
    category: 'instrumentation',
    x: 452,
    y: 394,
    w: 116,
    h: 52,
    keywords: ['instrumentation workshop', 'control room', 'instrument', 'laboratory', 'ehs', 'reception', 'office'],
  },
  {
    id: 'west_driveway',
    label: 'West Driveway',
    shortLabel: 'Driveway',
    dept: 'Utilities',
    category: 'support',
    x: 208,
    y: 466,
    w: 176,
    h: 48,
    keywords: ['driveway', 'roadway'],
  },
  {
    id: 'main_gate_area',
    label: 'Main Gate & Security',
    shortLabel: 'Main Gate',
    dept: 'Utilities',
    category: 'support',
    x: 168,
    y: 526,
    w: 62,
    h: 58,
    keywords: ['main gate', 'check point', 'security gate'],
  },
  {
    id: 'assembly_point_zone',
    label: 'Emergency Assembly Point',
    shortLabel: 'Assembly Point',
    dept: 'Utilities',
    category: 'support',
    x: 248,
    y: 518,
    w: 52,
    h: 46,
    keywords: ['assembly point', 'muster'],
  },
  {
    id: 'canteen',
    label: 'Canteen',
    shortLabel: 'Canteen',
    dept: 'Utilities',
    category: 'support',
    x: 316,
    y: 530,
    w: 64,
    h: 66,
    keywords: ['canteen', 'kitchen', 'mess'],
  },
  {
    id: 'weigh_bridge',
    label: 'Weigh Bridge (Main Road)',
    shortLabel: 'Weigh Bridge',
    dept: 'Utilities',
    category: 'support',
    x: 326,
    y: 604,
    w: 54,
    h: 28,
    keywords: ['weigh bridge', 'weighbridge'],
  },
  {
    id: 'pallets_central',
    label: 'Pallets (Central Yard)',
    shortLabel: 'Pallets (Central)',
    dept: 'Packaging',
    category: 'packaging',
    x: 404,
    y: 454,
    w: 292,
    h: 108,
    keywords: ['pallets', 'pallet yard', 'central pallets', 'empty bottle'],
  },
  {
    id: 'pallets_east',
    label: 'Pallets (East Yard)',
    shortLabel: 'Pallets (East)',
    dept: 'Packaging',
    category: 'packaging',
    x: 706,
    y: 386,
    w: 174,
    h: 136,
    keywords: ['east pallets', 'chorley', 'full goods'],
  },
  {
    id: 'loading_south',
    label: 'Loading & Offloading (South Parking)',
    shortLabel: 'Loading & Offloading',
    dept: 'Packaging',
    category: 'support',
    x: 392,
    y: 576,
    w: 318,
    h: 58,
    keywords: ['south loading', 'parking', 'truck yard'],
  },
  {
    id: 'water_recovery',
    label: 'Water Recovery Plant',
    shortLabel: 'Water Recovery',
    dept: 'Utilities',
    category: 'utilities',
    x: 740,
    y: 534,
    w: 136,
    h: 52,
    keywords: ['water recovery plant', 'water recovery', 'water treatment'],
  },
  {
    id: 'stp_transformer',
    label: 'Sewage Treatment Plant (STP) & Transformer',
    shortLabel: 'STP / Transformer',
    dept: 'Utilities',
    category: 'utilities',
    x: 598,
    y: 648,
    w: 118,
    h: 52,
    keywords: ['sewage treatment', 'stp', 'transformer', 'substation'],
  },
  {
    id: 'effluent_plant',
    label: 'Effluent Treatment Plant & Lab',
    shortLabel: 'Effluent Treatment Plant',
    dept: 'Utilities',
    category: 'utilities',
    x: 728,
    y: 594,
    w: 148,
    h: 106,
    keywords: ['effluent treatment plant', 'effluent', 'etp', 'anaerobic'],
  },
];

export function zoneCenter(z: SiteMapZone): { x: number; y: number } {
  return { x: Math.round(z.x + z.w / 2), y: Math.round(z.y + z.h / 2) };
}

export function findZoneById(id?: string): SiteMapZone | undefined {
  if (!id) return undefined;
  return UBL_ZONES.find((z) => z.id === id);
}

export function findNearestZone(x: number, y: number): SiteMapZone {
  const containing = UBL_ZONES.find(
    (z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h
  );
  if (containing) return containing;

  let best = UBL_ZONES[0];
  let bestDist = Infinity;
  for (const z of UBL_ZONES) {
    const cx = z.x + z.w / 2;
    const cy = z.y + z.h / 2;
    const d = (x - cx) ** 2 + (y - cy) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best;
}

export function matchZoneForArea(loc?: string, dept?: string): SiteMapZone | undefined {
  const cleanLoc = (loc || '').trim().toLowerCase();
  const cleanDept = (dept || '').trim().toLowerCase();

  if (cleanLoc) {
    // 1. Exact keyword or label match
    for (const z of UBL_ZONES) {
      if (
        z.label.toLowerCase() === cleanLoc ||
        (z.shortLabel && z.shortLabel.toLowerCase() === cleanLoc) ||
        z.keywords.some((k) => k === cleanLoc)
      ) {
        return z;
      }
    }
    // 2. Partial inclusion match
    for (const z of UBL_ZONES) {
      if (
        cleanLoc.includes(z.label.toLowerCase()) ||
        z.label.toLowerCase().includes(cleanLoc) ||
        z.keywords.some((k) => cleanLoc.includes(k) || k.includes(cleanLoc))
      ) {
        return z;
      }
    }
  }

  // 3. Department fallback home zone
  if (cleanDept) {
    if (cleanDept.includes('util')) return findZoneById('engine_room');
    if (cleanDept.includes('brew')) return findZoneById('brew_house');
    if (cleanDept.includes('pack')) return findZoneById('production_line');
    if (cleanDept.includes('inst')) return findZoneById('instruments_lab');
  }
  return undefined;
}

export function resolvePermitPosition(p: Pick<Permit, 'site' | 'dept' | 'loc' | 'mapPin'>): {
  x: number;
  y: number;
  zone: SiteMapZone;
  pinned: boolean;
} | null {
  if (p.mapPin && typeof p.mapPin.x === 'number' && typeof p.mapPin.y === 'number') {
    const zone = findZoneById(p.mapPin.zoneId) || findNearestZone(p.mapPin.x, p.mapPin.y);
    return {
      x: Math.max(20, Math.min(MAP_WIDTH - 20, p.mapPin.x)),
      y: Math.max(20, Math.min(MAP_HEIGHT - 20, p.mapPin.y)),
      zone,
      pinned: true,
    };
  }
  const zone = matchZoneForArea(p.loc, p.dept);
  if (!zone) return null;
  const c = zoneCenter(zone);
  return { x: c.x, y: c.y, zone, pinned: false };
}
