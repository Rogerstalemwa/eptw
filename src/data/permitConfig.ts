export const BUILD = '2026-11-14 digital-signoff-handover v49 - isolation on demand, no percentage, no top bars';

export const R = ['Receiver', 'Issuer', 'Area Owner'] as const;

export const TYPES = [
  'Welding',
  'Brazing',
  'Grinding',
  'Cutting',
  'Roofing',
  'Gas welding / gas cutting',
  'Heat/static in ATEX area',
  'Smoke integrity testing',
  'Fire system disablement',
  'Non-Ex equipment in ATEX area',
  'Potential explosive atmosphere',
];
export const GASI = 5;

export const OPS = [
  'General work permit',
  'Work at height permit',
  'Excavation permit',
  'Live electrical permit',
  'Confined space permit',
  'Lifting equipment permit',
  'Line breaking permit',
  'Hot work permit',
];

export const PPE = [
  'Welders gloves',
  'Gauntlet',
  'Safety shoes',
  'Hearing protection',
  'Glasses / goggles',
  'Face visor',
  'Welding visor',
  'Personal atmosphere monitor',
  'Dust mask',
  'Filtered face mask',
  'Ventilation / extract',
  'Overalls',
  'Apron',
  'Welding screen',
  'Fire blanket',
];

export const PREC = [
  'Affected persons notified of the works',
  'No other work in the immediate area',
  'Exclusion zone cordoned off and signs posted',
  'Flammables within 15m removed or fire barrier in place*',
  'Risks from combustible surfaces minimised*',
  'ATEX / classified area equipment purged',
  'Hazardous equipment and lines purged and drained',
  'Area inspected before proceeding, incl. behind walls*',
  'Fire escape exit, routes and emergency equipment kept clear*',
  'Floor and drains washed down',
  'Mobile phones, lighters and ignition sources removed',
  'Heat transfer hazards controlled',
  'All doors closed or fire screens used',
  'Floor, walls, ducts, drains and vents covered',
  'Alternative means of communication*',
  'Correct fire extinguishers / blankets present',
  'Work equipment in good repair and tested*',
  'Equipment rated for the zone (ATEX)',
  'Nearest fire escape exit and route identified*',
  'Nearest phone and break glass unit identified*',
  'Nearest eye wash / shower identified*',
  'Likely path of sparks identified',
  'Method statement / JSA available*',
  'Safety data sheets available',
];

export const GAS = [
  'Cylinders upright and chained securely',
  'Cylinders labelled for contents and pressure',
  'Cylinder valves in good condition; key used to operate',
  'Oxygen fittings free of oil, grease and PTFE tape',
  'Acetylene valve 50% open or less, key left in valve',
  'Acetylene cylinders stood upright 1 hr before use',
  'Cylinders stored away from heat; no copper fittings',
  'Flashback arrestors fitted to all regulators and torches',
  'Regulators suitable for gas and under 5 years old',
  'Regulator gauges and front cover in good condition',
  'Correct torch nozzle selected; nozzle clear',
  'Torch and cutter head in good condition',
  'Hoses marked, right length, uncoiled from gas bottle',
  'Hose clips used, no jubilee clips; hoses in good condition',
];

export const ICC: Record<string, [string, string]> = {
  h: ['#f2b01e', '#2b2100'],
  p: ['#1f64b3', '#ffffff'],
  c: ['#14805a', '#ffffff'],
  r: ['#c8372d', '#ffffff'],
};

export const ICON: Record<string, [string, string]> = {
  fire: ['h', '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2.5-4.5 0 2 .8 3 1.8 3.2C11 8.5 11.5 5.5 12 3z"/>'],
  steam: ['h', '<path d="M6 8c2-2 3 2 5 0s3 2 5 0M6 13c2-2 3 2 5 0s3 2 5 0M6 18c2-2 3 2 5 0s3 2 5 0"/>'],
  gear: ['h', '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>'],
  cut: ['h', '<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="6.5" cy="17.5" r="2.5"/><path d="M8.5 8l11 9M8.5 16l11-9"/>'],
  roof: ['c', '<path d="M3 12l9-8 9 8M6 10.5V20h12v-9.5"/>'],
  dust: ['h', '<path d="M7 17a3 3 0 0 1 0-6 4 4 0 0 1 8-1 3.5 3.5 0 0 1 1 7z"/>'],
  warn: ['h', '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>'],
  siren: ['r', '<path d="M7 19v-6a5 5 0 0 1 10 0v6M5 19h14M12 3v2M4.5 7.5l1.5 1M19.5 7.5l-1.5 1"/>'],
  bolt: ['h', '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'],
  plug: ['h', '<path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0zM12 16v5"/>'],
  blast: ['h', '<path d="M12 3l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/>'],
  glove: ['p', '<path d="M7 13h10v5a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3zM8.5 13V7M11 13V5M13.5 13V6M16 13V9M7 15l-2.5-3"/>'],
  boot: ['p', '<path d="M8 3h5v8l6 3v5H5v-4l3-2z"/>'],
  ears: ['p', '<path d="M5 14v-2a7 7 0 0 1 14 0v2M4 14h3v6H4zM17 14h3v6h-3z"/>'],
  goggles: ['p', '<circle cx="8" cy="12" r="3.5"/><circle cx="16" cy="12" r="3.5"/><path d="M11.5 12h1M4.5 12H3M19.5 12H21"/>'],
  shield: ['p', '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'],
  weldmask: ['p', '<path d="M5 8a7 7 0 0 1 14 0v7a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5zM8 11h8v3H8z"/>'],
  monitor: ['p', '<rect x="7" y="3" width="10" height="18" rx="1.5"/><path d="M9.5 6.5h5v4h-5zM10 14h4M10 17h4"/>'],
  mask: ['p', '<path d="M5 9h14v4c0 4-3 7-7 7s-7-3-7-7zM5 11H3M19 11h2M9 14h6"/>'],
  fan: ['p', '<circle cx="12" cy="12" r="1.5"/><path d="M12 10.5c-1-3-1-5 1-7 2 2 1 4-1 7z"/><path d="M12 10.5c-1-3-1-5 1-7 2 2 1 4-1 7z" transform="rotate(120 12 12)"/><path d="M12 10.5c-1-3-1-5 1-7 2 2 1 4-1 7z" transform="rotate(240 12 12)"/>'],
  coverall: ['p', '<path d="M9 3l3 3 3-3 4 3-2 5v10h-4v-6h-2v6H7V11L5 6z"/>'],
  vest: ['p', '<path d="M8 3l4 4 4-4 3 4-2 3v11H7V10L5 7zM12 7v14"/>'],
  screen: ['p', '<rect x="4" y="4" width="16" height="14" rx="1"/><path d="M4 9h16M4 14h16M7 18v3M17 18v3"/>'],
  extinguisher: ['r', '<rect x="8" y="9" width="8" height="12" rx="2"/><path d="M10 9V6h4v3M14 6h4l1 2M19 8v5"/>'],
  announce: ['c', '<path d="M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6"/>'],
  noentry: ['r', '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'],
  barrier: ['c', '<path d="M3 8h18v5H3zM6 13v8M18 13v8M9 8l3 5M13 8l3 5"/>'],
  drum: ['h', '<path d="M6 6c0-2 12-2 12 0v12c0 2-12 2-12 0zM6 10c0 2 12 2 12 0M6 14c0 2 12 2 12 0"/>'],
  flask: ['h', '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>'],
  inspect: ['c', '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>'],
  door: ['c', '<path d="M6 3h9v18H6zM15 12h5M18 10l2 2-2 2M10.5 12h.5"/>'],
  shower: ['c', '<path d="M6 8a6 6 0 0 1 12 0zM9 12v2M12 12v4M15 12v2M9 18v2M12 20v1M15 18v2"/>'],
  nophone: ['r', '<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4.5 4.5l15 15"/>'],
  therm: ['h', '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v7"/>'],
  lock: ['c', '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'],
  wall: ['c', '<path d="M3 5h18v14H3zM3 10h18M3 15h18M8 5v5M14 10v5M8 15v4"/>'],
  radio: ['c', '<rect x="6" y="8" width="12" height="13" rx="2"/><path d="M10 8l5-5"/><circle cx="12" cy="15" r="2.5"/>'],
  wrench: ['c', '<path d="M14 7a4 4 0 0 0-5 5l-5 5 3 3 5-5a4 4 0 0 0 5-5l-3 2-2-2z"/>'],
  tag: ['c', '<path d="M3 4h8l10 10-7 7L4 11z"/><circle cx="8" cy="8" r="1"/>'],
  runner: ['c', '<circle cx="14" cy="5" r="2"/><path d="M12 9l-3 4 3 2-1 5M12 9l4 2 3-1M13 15l4 5"/>'],
  phone: ['c', '<path d="M5 4h4l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>'],
  eye: ['c', '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'],
  sparks: ['c', '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>'],
  clipboard: ['c', '<rect x="6" y="4" width="12" height="17" rx="1"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 17h4"/>'],
  doc: ['c', '<path d="M7 3h7l4 4v14H7zM14 3v4h4M9 12h6M9 16h6"/>'],
  chain: ['c', '<path d="M9 15l6-6M7 11l-2 2a3.5 3.5 0 0 0 5 5l2-2M17 13l2-2a3.5 3.5 0 0 0-5-5l-2 2"/>'],
  bottle: ['c', '<path d="M9 3h6v3H9zM8 6h8l1 4v11H7V10zM9 14h6"/>'],
  key: ['c', '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>'],
  timer: ['c', '<circle cx="12" cy="13" r="8"/><path d="M12 13V8M9 3h6"/>'],
  stop: ['r', '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8 12h8"/>'],
  gauge: ['h', '<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4M6 13h1M17 13h1M12 7v1"/>'],
  torch: ['c', '<path d="M10 4h4v4h-4zM9 8h6l-1 12h-4zM12 2v2"/>'],
  fragile: ['h', '<path d="M3 12l9-8 9 8M6 10.5V20h12v-9.5M12 11l-2 3 3 2-2 3"/>'],
  weight: ['h', '<path d="M8 8h8l3 12H5zM10 8a2 2 0 0 1 4 0"/>'],
  slope: ['h', '<path d="M3 20h18M3 20L19 9M9 20a6 6 0 0 0-1.5-4"/>'],
  down: ['h', '<path d="M12 4v13M7 12l5 5 5-5M5 21h14"/>'],
  radiation: ['h', '<circle cx="12" cy="12" r="1.5"/><path d="M12 12L7.3 5.5A8 8 0 0 1 16.7 5.5z"/><path d="M12 12L7.3 5.5A8 8 0 0 1 16.7 5.5z" transform="rotate(120 12 12)"/><path d="M12 12L7.3 5.5A8 8 0 0 1 16.7 5.5z" transform="rotate(240 12 12)"/>'],
  gas: ['h', '<circle cx="8" cy="14" r="3"/><circle cx="16" cy="14" r="3"/><circle cx="12" cy="8" r="3"/>'],
  drop: ['h', '<path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z"/>'],
  noise: ['h', '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>'],
  laser: ['h', '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="12" r="6"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>'],
  car: ['h', '<path d="M4 15v-3l2-5h12l2 5v3M3 15h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'],
  pit: ['h', '<path d="M2 8h5l2 11h6l2-11h5"/>'],
  bin: ['c', '<path d="M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/>'],
  drain: ['c', '<rect x="4" y="6" width="16" height="12" rx="1"/><path d="M4 10h16M4 14h16M9 6v12M15 6v12"/>'],
  bio: ['h', '<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>'],
  rain: ['h', '<path d="M7 14a3 3 0 0 1 0-6 4 4 0 0 1 8-1 3 3 0 0 1 1 7zM8 17l-1 3M12 17l-1 3M16 17l-1 3"/>'],
  ladder: ['c', '<path d="M8 3v18M16 3v18M8 7h8M8 11h8M8 15h8M8 19h8"/>'],
  climb: ['h', '<path d="M6 3v18M18 3v18M6 7h12M6 12h12M6 17h12M6 7l12 5M6 12l12 5"/>'],
  crane: ['h', '<path d="M4 21h6M7 21V4h10M17 4v6M17 10v3a2 2 0 1 1-2 2"/>'],
  lift: ['h', '<path d="M4 20h16M6 20l6-8 6 8M10 12h8V8h-8z"/>'],
  cap: ['c', '<path d="M2 9l10-5 10 5-10 5zM6 11v5c0 2 12 2 12 0v-5"/>'],
  check: ['c', '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'],
  clip: ['c', '<path d="M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l7-7"/>'],
  hardhat: ['p', '<path d="M4 15a8 8 0 0 1 16 0v1H4zM3 16h18v2H3zM12 7v8"/>'],
  knee: ['p', '<path d="M8 4h8l1 8c0 4-2 7-5 8-3-1-5-4-5-8z"/>'],
  harness: ['p', '<path d="M8 3l4 5 4-5M8 3v10l4 3 4-3V3M12 8v8M9 19l3 2 3-2"/>'],
  breath: ['p', '<path d="M9 5v8c0 4-2 6-5 6v-7c0-3 2-7 5-7zM15 5v8c0 4 2 6 5 6v-7c0-3-2-7-5-7zM12 3v8"/>'],
  shirt: ['p', '<path d="M8 4l4 3 4-3 5 4-3 3v10H6V11L3 8z"/>'],
  people: ['c', '<circle cx="8" cy="8" r="2.5"/><circle cx="16" cy="8" r="2.5"/><path d="M3 20v-2a4 4 0 0 1 8 0v2M13 20v-2a4 4 0 0 1 8 0v2"/>'],
  clean: ['c', '<path d="M15 3l-5 8M8 11l6 6c-2 3-6 4-10 3 3-3 3-5 4-9z"/>'],
  bell: ['c', '<path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>'],
  snow: ['c', '<path d="M12 3v18M4 7.5l16 9M4 16.5l16-9"/>'],
  battery: ['c', '<rect x="3" y="8" width="16" height="9" rx="1"/><path d="M21 11v3M7 11v3M11 11v3"/>'],
  laptop: ['c', '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M3 19h18"/>'],
  chartdown: ['c', '<path d="M4 6l6 6 4-3 6 8M4 20h16"/>'],
  building: ['c', '<path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3"/>'],
  mountain: ['h', '<path d="M3 20l6-10 4 6 3-4 5 8z"/>'],
  rock: ['h', '<path d="M5 18l2-8 5-4 6 4 1 8z"/>'],
  waves: ['h', '<path d="M3 10c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0"/>'],
  timber: ['c', '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M3 12h18M7 8v8M17 8v8"/>'],
  sign: ['c', '<rect x="5" y="3" width="14" height="9" rx="1"/><path d="M12 12v9M9 7h6"/>'],
  toolbox: ['c', '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M9 9V6h6v3M3 14h18"/>'],
  bulb: ['c', '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3 11c1 1 1 2 1 4h4c0-2 0-3 1-4a6 6 0 0 0-3-11z"/>'],
  dig: ['c', '<path d="M5 7c4-4 10-4 14 0M12 5v16"/>'],
  walk: ['c', '<circle cx="12" cy="4" r="2"/><path d="M12 7v7l-3 7M12 14l3 7M8 10l4-2 4 2"/>'],
  ruler: ['c', '<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>'],
  lanyard: ['p', '<path d="M4 6c6 0 6 6 12 6M16 12v4a2 2 0 1 0 4 0"/>'],
  anchor: ['p', '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0 0 14 0M8 11h8"/>'],
  wheel: ['c', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7"/>'],
  basket: ['c', '<path d="M4 10h16l-2 10H6zM8 10l4-6 4 6"/>'],
  medical: ['c', '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M12 9v6M9 12h6"/>'],
  net: ['c', '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8"/>'],
  box: ['c', '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>'],
  chute: ['c', '<path d="M5 4v16M5 5c8 0 12 5 14 14"/>'],
  drill: ['c', '<path d="M3 9h12v5H3zM15 11h6M7 14v6h4v-6"/>'],
  cycle: ['c', '<path d="M20 12a8 8 0 0 0-14-5M6 3v4h4M4 12a8 8 0 0 0 14 5M18 21v-4h-4"/>'],
};

export const IT = ['fire', 'steam', 'gear', 'cut', 'roof', 'dust', 'warn', 'dust', 'siren', 'plug', 'blast'];
export const IP = ['glove', 'glove', 'boot', 'ears', 'goggles', 'shield', 'weldmask', 'monitor', 'mask', 'mask', 'fan', 'coverall', 'vest', 'screen', 'extinguisher'];
export const IR = ['announce', 'noentry', 'barrier', 'drum', 'fire', 'warn', 'flask', 'inspect', 'door', 'shower', 'nophone', 'therm', 'lock', 'wall', 'radio', 'extinguisher', 'wrench', 'tag', 'runner', 'phone', 'eye', 'sparks', 'clipboard', 'doc'];
export const IG = ['chain', 'tag', 'wrench', 'bottle', 'key', 'timer', 'therm', 'stop', 'gauge', 'timer', 'fire', 'torch', 'waves', 'chain'];

export const HZ = ['Smoke / dust', 'Slips / trips / falls', 'Fragile roof', 'Manual handling', 'Slope > 50°', 'Flammable', 'Fumes & odours', 'Access / egress', 'Moving machinery', 'Falling objects', 'Ionising radiation', 'Gas', 'Steam', 'Liquid', 'Noise', 'Lasers', 'Vehicles', 'Buried services', 'Overhead services', 'High / low temperature', 'High / low pressure', 'Moving parts', 'Unprotected edge', 'Chemicals / SDS', 'Waste / effluent', 'Drainage', 'Electricity', 'Biological', 'Weather'];
export const IH = ['dust', 'warn', 'fragile', 'weight', 'slope', 'fire', 'mask', 'door', 'gear', 'down', 'radiation', 'gas', 'steam', 'drop', 'noise', 'laser', 'car', 'pit', 'plug', 'therm', 'gauge', 'gear', 'barrier', 'flask', 'bin', 'drain', 'bolt', 'bio', 'rain'];

export const JR = ['Hot works or fire system impairment', 'Works in ATEX / classified areas', 'Electrical / mechanical', 'Working at height', 'Lifting equipment / cranes / forklifts', 'MEWP / aerial platform', 'Ladder', 'Scaffolding / tower', 'Temporary services required', 'Appropriate disposal of waste', 'Method statement / JSA available*', 'Competency of person(s) confirmed', 'Lifting equipment / MEWP certified', 'Lifting equipment / MEWP checklist attached'];
export const IJ = ['fire', 'blast', 'bolt', 'climb', 'crane', 'lift', 'ladder', 'barrier', 'plug', 'cycle', 'clipboard', 'cap', 'check', 'clip'];

export const GP = ['Hard / bump hat*', 'High visibility vest*', 'Safety shoes*', 'Safety gloves*', 'Glasses / goggles*', 'Face visor', 'Overalls', 'Hearing protection', 'Knee pads', 'Fall arrest / fall restraint equipment', 'Lone worker radio', 'Forced ventilation', 'Dust mask', 'Filtered face mask', 'Breathing apparatus', 'No loose fitting clothing / jewellery / long hair'];
export const IGP = ['hardhat', 'vest', 'boot', 'glove', 'goggles', 'shield', 'coverall', 'ears', 'knee', 'harness', 'radio', 'fan', 'mask', 'mask', 'breath', 'shirt'];

export const GR = ['Affected persons notified of the works*', 'Buddy system required', 'Adequate barriers and notices erected', 'Access to work area controlled', 'Work area free from hazardous chemicals', 'Safe means of access / egress in place*', 'Nearest fire extinguisher, escape exit and route identified*', 'Nearest eye wash / emergency shower identified', 'Equipment / area cleaned*', 'Radio / other communication', 'Work equipment in good repair and tested*', 'Emergency contact numbers, phones, call points available', 'Nearest phone and break glass unit identified', 'Fire alarm / fire station*'];
export const IGR = ['announce', 'people', 'barrier', 'lock', 'flask', 'door', 'extinguisher', 'eye', 'clean', 'radio', 'wrench', 'phone', 'bell', 'siren'];

export const ISE = ['Electricity', 'Asphyxiate gas / nitrogen', 'Vacuum', 'Effluent', 'Heat', 'Moving parts', 'Lasers', 'Chemicals', 'Flammable gas', 'Pressurised system', 'Steam', 'Falling objects', 'Cold', 'Water / liquid', 'Ionising radiation'];
export const IE = ['bolt', 'gas', 'fan', 'drain', 'steam', 'gear', 'laser', 'flask', 'fire', 'gauge', 'dust', 'down', 'snow', 'drop', 'radiation'];

export const ISM = ['Circuit isolation', 'Fuse withdrawal', 'Physical wire disconnection', 'Disconnect alternative power supply', 'Programme / software isolation', 'Valve / airline isolation', 'Lockout / tagout (LOTO)', 'Moving parts secured', 'Spades / blanks required', 'Residual energy removed'];
export const IM = ['plug', 'wrench', 'cut', 'battery', 'laptop', 'drain', 'lock', 'lock', 'noentry', 'bolt'];

export const ISP = ['Clean', 'Depressurise', 'Drain / vent', 'Cool / warm', 'Purge', 'Free from hazardous substances'];
export const IPR = ['clean', 'chartdown', 'drain', 'therm', 'dust', 'flask'];

export const RAMS_FIELDS: [string, string][] = [
  ['method', 'Work method / sequence of steps'],
  ['tools', 'Tools, plant and equipment'],
  ['ppe', 'PPE required'],
  ['isolation', 'Isolation / lock-off requirements'],
  ['materials', 'Hazardous materials / substances'],
  ['lifting', 'Lifting operations / equipment'],
  ['confined', 'Confined-space requirements'],
  ['pressure', 'Pressure systems / stored energy'],
  ['competence', 'Training, competence and supervision'],
  ['waste', 'Waste handling and housekeeping'],
  ['emergency', 'Emergency arrangements and rescue'],
  ['permits', 'Related permits / supporting documents'],
];

export const RAMS_PERMITS = [
  'General Work Permit',
  'Hot Work Permit',
  'Excavation and Demolition Permit',
  'Work at Height Permit',
  'Confined Space Permit',
  'Electrical Permit',
  'High Voltage Permit',
  'Roof Work Permit',
];

export const RAMS_NOTE2 = [
  'The Authorized Person shall remain on the site for the entire duration given on the permit.',
  'The permit shall be cancelled if the Authorized Person has to be offsite.',
  'This job and the permit shall be cancelled in the event the working conditions change, e.g. change of weather, change of job layout and design.',
  'The Risk Assessment and Method Statement shall be reviewed and approved if the permit has to be re-issued.',
  'The Authorized Person and Competent Person shall hold safety reviews and document them.',
  'The Authorized Person shall be responsible for permit closure.',
  'The Authorized Person shall be involved in the Risk Assessment.',
];

export const RAMS_HAZ: [string, string, string][] = [
  ['Biological', 'Living micro-organisms that cause disease and ill health', 'Bacteria e.g. Legionella, salmonella; viruses e.g. hepatitis B virus; insect stings and allergic reactions; fungi and moulds'],
  ['Ergonomic', 'Poor posture, frequent lifting, awkward movements', 'Occur when the type of work and body positions/working conditions put strain on the body: improperly adjusted workstations and chairs, repeating the same movements over and over, using too much force'],
  ['Psychological', 'Exposure to highly traumatic events', 'Things that have the potential to cause injury to the mind rather than the body'],
  ['Physical', 'Slips, trips, falls; radiation; noise; temperature; vehicles', 'Fragile roof / unprotected edge / work at height; ionizing and non-ionizing radiation (EMFs, microwaves, radio waves); moving machine parts and vehicles; constant loud noise; temperature extremes; high sunlight / UV exposure'],
  ['Chemical', 'Lead, mercury, sulphuric acid, silica, cement dust', 'Liquids (cleaning products, paints, acids, solvents, especially if unlabelled); vapours and fumes from welding or exposure to solvents; pesticides; flammable materials (gasoline, solvents); gases (acetylene, propane, carbon monoxide, helium)'],
  ['Electricity', 'Contact with live conductors, faulty equipment', ''],
];

export const RAMS_EMG =
  'In the event of an emergency (fire, injury, contact with moving machinery, or fall):\n1) Stop work immediately and raise the alarm / notify the Duty Control Room.\n2) The supervisor to initiate first response without placing themselves at further risk.\n3) Isolate any energy source that may still be live before approaching.\n4) Render first aid and call the site first aider / ambulance as required.\n5) Evacuate to the designated muster point and account for all personnel.\n6) Do not re-enter the area until declared safe by the Authorized Person.';

export interface RtCol {
  k: string;
  l: string;
  ty?: 'ta' | 'yn' | 'n5' | 'num' | 'time' | 'date';
}

export const RT: Record<string, { min: number; cols: [string, string, string?][]; calc?: number }> = {
  people: { min: 8, cols: [['n', 'Name'], ['pp', 'Safety passport no.'], ['role', 'Role / area of competency (e.g. Mason, Electrician, Welder)']] },
  subs: { min: 3, cols: [['n', 'Name'], ['pp', 'Safety passport no.'], ['role', 'Role / area of competency (e.g. Mason, Electrician, Welder)']] },
  supv: { min: 4, cols: [['t', 'Time', 'time'], ['by', 'Signed by'], ['c', 'Comments']] },
  tasks: { min: 6, cols: [['t', 'Task (in order of work)', 'ta'], ['h', 'Identified hazards', 'ta']] },
  tools: { min: 5, cols: [['t', 'Tool'], ['d', 'Date of inspection', 'date'], ['by', 'Inspected by']] },
  iso: { min: 2, cols: [['s', 'Service (e.g. electricity, water, NH3, IMS, CO2, steam)'], ['y', 'Isolated (Y/N)', 'yn'], ['by', 'Approved by']] },
  risks: {
    min: 3,
    cols: [
      ['h', 'Hazard', 'ta'],
      ['a', 'Associated risks', 'ta'],
      ['p', 'Population exposed', 'ta'],
      ['l', 'L (likelihood 1-5)', 'n5'],
      ['s', 'S (severity 1-5)', 'n5'],
      ['c', 'Control measures', 'ta'],
      ['w', 'Person responsible'],
      ['res', 'Residual risk (1-25)', 'num'],
    ],
    calc: 1,
  },
};

export const ICO: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  users: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM3 21c0-4 4-6 9-6s9 2 9 6',
  map: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  file: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  log: 'M4 5h16M4 12h16M4 19h10',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  alert: 'M12 3 2 20h20zM12 10v5M12 18h.01',
  check: 'M5 13l4 4L19 7',
  x: 'M6 6l12 12M18 6 6 18',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8zM10 21h4',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
};

export const NAVICO: Record<string, string> = {
  Overview: 'home',
  Accounts: 'users',
  Sites: 'map',
  'Permit types': 'grid',
  Permits: 'file',
  'Audit log': 'log',
  Settings: 'cog',
  Dashboard: 'chart',
  'Live board': 'bolt',
  'To approve': 'check',
  Contacts: 'phone',
};

export const TYPE_META: [string, string, string][] = [
  ['GW', 'General work', 'Projects'],
  ['EX', 'Excavation', 'Projects'],
  ['HW', 'Hot works', 'Projects'],
  ['WH', 'Work at height', 'Projects'],
  ['HO', 'Hot work', 'Operations'],
  ['WO', 'Work at height', 'Operations'],
  ['CS', 'Confined space entry', 'Operations'],
];

export const NEW_MENU: [string, [string, string][]][] = [
  ['Projects', [['GW', 'General work'], ['EX', 'Excavation'], ['HW', 'Hot works'], ['WH', 'Work at height']]],
  ['Operations', [['HO', 'Hot work'], ['WO', 'Work at height'], ['CS', 'Confined space entry']]],
];

export const KN: Record<string, string> = {
  GW: 'General Work Permit · Projects',
  HW: 'Hot Works Permit · Projects',
  EX: 'Excavation Permit · Projects',
  WH: 'Work at Height Permit · Projects',
  WO: 'Work at Height Permit · Operations',
  CS: 'Confined Space Entry Permit · Operations',
  HO: 'Hot Work Permit · Operations',
};

export const BKL: Record<string, string> = {
  active: 'Active now',
  daily: 'Daily update needed',
  pending: 'Pending confirmation',
  scheduled: 'Scheduled',
  overdue: 'Overdue return',
  closed: 'Closed',
  cancelled: 'Cancelled',
  lapsed: 'Lapsed, not confirmed',
};

export const LSRC = [
  'Electrical',
  'Steam',
  'Compressed air',
  'Water',
  'Ammonia',
  'CO2',
  'Fuel / gas',
  'Hydraulic',
  'Mechanical (moving parts)',
  'Other',
];

export const PSTG: Record<string, string> = {
  before: 'Before work',
  after: 'After work',
  other: 'Other',
};

const I = (t: string) => t.split(' ');

export interface CfgSection {
  k: string;
  t: string;
  ty: 'area' | 'text' | 'chk' | 'yn' | 'radio' | 'note' | 'grid' | 'iso';
  req?: number;
  min?: number;
  all?: number;
  det?: number;
  act?: number;
  fold?: number;
  if?: string;
  need?: string;
  a?: string[];
  ic?: string[];
  o?: string[];
  p?: string;
  items?: string[];
  rows?: string[];
  cols?: [string, string, (v: number) => boolean][];
}

export interface CfgDef {
  n: string;
  v: string;
  p: string;
  x: number;
  s: CfgSection[];
}

export const CFG: Record<string, CfgDef> = {
  EX: {
    n: 'Excavation Permit',
    v: 'Projects',
    p: 'EX',
    x: 2,
    s: [
      { k: 'jd', t: 'Job description', ty: 'area', req: 1 },
      { k: 'msj', t: 'Method statement / JSA', ty: 'chk', a: ['Method statement / JSA attached*'] },
      { k: 'soil', t: 'Classification of soil', ty: 'radio', o: ['Class A', 'Class B', 'Class C'], req: 1 },
      {
        k: 'hz',
        t: 'Types of hazards',
        ty: 'chk',
        min: 1,
        a: ['Moving machinery', 'Nearby structures', 'Falling material', 'Electricity', 'Ingress of water', 'Buried services', 'Falling vehicles', 'Nearby people', 'Overhead services', 'Trench collapse', 'Working at edge', 'Exhaust fumes', 'Soil stability', 'Access / egress', 'Water table', 'Chemicals', 'Waste / effluent', 'Gas', 'Biological'],
        ic: I('gear building down bolt drop pit car people plug mountain barrier dust rock door waves flask bin gas bio'),
      },
      { k: 'oh', t: 'Details of other hazards and buried services', ty: 'area' },
      {
        k: 'ppe',
        t: 'PPE and clothing',
        ty: 'chk',
        a: ['Hard / bump hat*', 'High visibility clothing*', 'Safety shoes*', 'Hoist required', 'Shoring equipment', 'Atmospheric monitor', 'Toe boards', 'Barriers', 'Covers'],
        ic: I('hardhat vest boot crane timber monitor sign barrier pit'),
      },
      { k: 'dn', t: 'Drawing number(s) and revision', ty: 'text' },
      {
        k: 'pc',
        t: 'Precautions required',
        ty: 'chk',
        all: 1,
        det: 1,
        a: ['Relevant drawings have been checked', 'Tracing equipment required (i.e. CAT)', 'Shoring required as excavation > 1.25 m / 5 ft deep or for soil stability', 'Underground services marked out above ground*', 'Machinery exhausted away from excavation', 'All excavation and access equipment inspected and fit for use*', 'Stop blocks and drivers informed to keep materials / vehicles back', 'Warning signage of activity prominently displayed*', 'Barriers, edge boards and covers to prevent access and falls in', 'Pump against accumulative water', 'Spotter assisting machinery driver', 'Netting to hold back falling rock', 'Suitable weather conditions*', 'Access ladders every 7.5 m / 25 ft', 'Overhead services highlighted by posts and bunting', 'Electrical services isolated and proven dead', 'Hand dig required around pipes / cables*', 'Ground stability checked and surrounding structures made safe', 'Emergency repair kits available for piped services', 'Access to authorised persons only*', 'Precautions taken against disease*', 'Phone supplier notified', 'Electricity supplier notified', 'Gas supplier notified', 'Edge boards to prevent items falling', 'Spoil heap kept back from the edge'],
        ic: I('slope inspect timber pit dust wrench stop sign barrier drain eye rock rain ladder plug bolt stop mountain toolbox lock bio phone bulb fire barrier dig'),
      },
      { k: 'rd', t: 'Atmosphere readings: O₂ %, LEL %, H₂S ppm, CO ppm', ty: 'text' },
      { k: 'xp', t: 'Extra precautions / temporary services required (specify)', ty: 'area' },
      { k: 'wd', t: 'Safe removal and disposal of waste (specify)', ty: 'area' },
    ],
  },
  WH: {
    n: 'Work at Height Permit',
    v: 'Projects',
    p: 'WH',
    x: 1,
    s: [
      { k: 'jd', t: 'Job description', ty: 'area', req: 1 },
      { k: 'msj', t: 'Method statement / JSA', ty: 'chk', a: ['Method statement / JSA attached*'] },
      {
        k: 'hz',
        t: 'Hazards',
        ty: 'chk',
        min: 1,
        a: ['Overhead electrical supplies LV/HV', 'Unstable structure', 'Uneven surfaces', 'Vehicle movements / roadways', 'Restricted access', 'Weather conditions', 'High / low temperature', 'Pedestrian access', 'Hot works required', 'Explosive atmosphere', 'Explosive dust', 'Hazardous chemicals'],
        ic: I('plug fragile waves car noentry rain therm walk fire blast dust flask'),
      },
      { k: 'hd', t: 'Hazard details (if yes, specify)', ty: 'text' },
      {
        k: 'ppe',
        t: 'Equipment and PPE',
        ty: 'chk',
        a: ['Full body harness', 'Lanyard of the right length', 'Life line in place', 'Structural anchor point', 'Safe access equipment', 'Podium ladder', 'Mobile scaffold', 'Cherry picker', 'Scissor lift', 'Fixed scaffold', 'Man basket', 'Emergency rescue plan'],
        ic: I('harness ruler lanyard anchor ladder ladder wheel crane cut crane basket medical'),
      },
      {
        k: 'pc',
        t: 'Precautions',
        ty: 'chk',
        all: 1,
        det: 1,
        a: ['Safe means of access / egress in place*', 'Ladder / scaffold / access equipment inspected and free from damage', 'Ladder use restricted to 30 minutes in fixed position and only for access*', 'Protection / nets / edge for falling debris', 'Kick-plate and guardrails required', 'Exclusion zone marked, cordoned off and signed*', 'Climatic conditions suitable', 'Competent scaffold constructors*', 'Working at height equipment', 'Scaffold inspection after every 7 days, an incident or adverse weather*', 'Crawling boards required', 'Scaffolding workstations fully boarded with toe boards', 'Fragile roofs / openings / skylights marked', 'Fall protection required', 'Suitable anchorage / harness points available and used', 'Fall arrest system lengths calculated and confirmed*', 'Safety harnesses inspected and in good condition*', 'Means to avoid carrying material to height (tool belt / hoist)', 'Area inspected for aerial obstructions or overhead power lines*', 'Risk assessment attached', 'Method statement / JSA attached', 'Energy isolations required', 'Isolation / lock-off permit completed'],
        ic: I('door ladder timer net barrier noentry rain hardhat toolbox inspect timber crane fragile harness anchor ruler vest basket plug doc clipboard bolt lock'),
      },
      {
        k: 'wp',
        t: 'Work site protection',
        ty: 'chk',
        all: 1,
        det: 1,
        a: ['Work site protected against unauthorised access', 'All scaffolding has the appropriate scaff-tags fitted', 'Access ladders removed from the work area, or locked when not in use', 'All persons trained and competent in working at height', 'All fall prevention equipment inspected before use', 'Risk assessments and method statement / JSA attached and included in the pre-work briefing'],
        ic: I('noentry tag lock cap wrench clipboard'),
      },
      { k: 'ac', t: 'Additional controls (specify)', ty: 'area' },
      { k: 'sv', t: 'Work site supervisor (name)', ty: 'text', req: 1 },
      { k: 'br', t: 'Agreement', ty: 'chk', a: ['All employees working in this area have been briefed on the permit conditions, hazards and controls*'], ic: ['announce'] },
    ],
  },
  WO: {
    n: 'Work at Height Permit',
    v: 'Operations',
    p: 'WO',
    x: 1,
    s: [
      { k: 'jd', t: 'Brief description of the work (location, indoor / outdoor, height in metres, equipment)', ty: 'area', req: 1 },
      {
        k: 'pre',
        t: 'Preliminary consideration',
        ty: 'yn',
        act: 1,
        a: [
          'Can risk be eliminated? (can the work be done without working at height)',
          'Can risk be minimised by erection of a temporary barrier?',
          'Can collective / engineering controls be applied (secure platform, scaffolding, EWP in place of ladder)?',
          'Are personnel trained and competent? (minimum passport training and medical examination)',
          'What is the estimated duration of the work? (state in action)',
          'Method statement and risk assessment specific to the job attached, reviewed and confirmed',
        ],
      },
      {
        k: 'hz',
        t: 'Hazard list',
        ty: 'chk',
        min: 1,
        a: ['Fall from height 2 metres or above', 'Fall into excavation', 'Fall from steps', 'Personnel below ground (trenches, pipelines, interceptor cleaning)', 'Fall from work platform / ladder', 'Falling into water', 'Falling into hazardous substance', 'Falling objects', 'Fragile roof / surfaces', 'Unprotected edge', 'Contact with obstructions overhead', 'Restricted space', 'Obstructions at ground level', 'Vehicles / traffic', 'Manual handling of loads', 'Overhead electric cables (minimum space 6 m)', 'Unsecured ladders', 'Uneven floor surfaces', 'Unstable ground surface', 'Other activities in the area', 'High winds / rain / mist / frost / fog'],
        ic: I('down pit ladder dig crane waves flask box fragile barrier medical door rock car weight plug ladder waves mountain people rain'),
      },
      {
        k: 'pc',
        t: 'Precautions to make the area safe',
        ty: 'chk',
        all: 1,
        det: 1,
        a: ['Safe means of access and egress in place', 'Scaffold / ladder inspected and free from damage', 'Ladder use restricted to 30 minutes in fixed position', 'Adequate toe boards', 'Adequate guardrails', 'Chute / pulley system for waste transfer', 'Fragile roofs marked / barriered off', 'Suitable anchoring / harness points available and used (at least 15 kN)', 'Fall distance limit to ground on the fall arrest system calculated and confirmed', 'Safety harness inspected and in good condition', 'Workers trained in the use of harness', 'Weather conditions clear and monitored', 'Scaffold erected correctly', 'Scaffold has controlled access', 'Scaffold fully decked, planks secured', 'Protection against falling debris', 'Work perimeter marked, cordoned off and signage posted', 'Material and tools secured against falls', 'Tagging of complete or incomplete scaffold', 'Means available to avoid carrying tools / material to height', 'Work platform for sloping / fragile roof available', 'Crawling boards / roof ladders available for fragile roofs', 'Scaffold inspection records displayed', 'Emergency rescue available for a person who may fall in a harness', 'Ladder extends at least 1 m above landing', 'Safety netting installed for work on fragile roof'],
        ic: I('door inspect timer timber barrier chute fragile anchor ruler vest cap rain crane lock timber net barrier toolbox tag basket timber ladder clipboard medical slope net'),
      },
      {
        k: 'pp',
        t: 'PPE for working at height',
        ty: 'chk',
        all: 1,
        a: ['Hard hat with chin strap', 'Safety shoes', 'Full body harness', 'Stable and acceptable tie-off point for the harness', 'Tool belt', 'Overalls and approved gloves'],
        ic: I('hardhat boot harness anchor toolbox glove'),
      },
      { k: 'scf', t: 'Scaffolding', ty: 'chk', a: ['Scaffold / platform used (complete the inspection and site acceptance below)'], ic: ['crane'] },
      { k: 'sci', t: 'Scaffold inspection', ty: 'yn', if: 'scf', a: ['Base plates in place', 'Braces and ties robust', 'Access ladder in place', 'Working platform robust and well secured', 'Toe board in place'] },
      { k: 'sin', t: 'Scaffold inspector (name)', ty: 'text', if: 'scf', req: 1 },
      { k: 'sit', t: 'Inspector tel. no.', ty: 'text', if: 'scf', req: 1 },
      { k: 'sia', t: 'Inspector address', ty: 'text', if: 'scf' },
      { k: 'san', t: 'Site acceptance: name of person accepting the scaffold', ty: 'text', if: 'scf', req: 1 },
      { k: 'sac', t: 'On behalf of (company)', ty: 'text', if: 'scf', req: 1 },
      { k: 'sad', t: 'Designation', ty: 'text', if: 'scf', req: 1 },
    ],
  },
  HO: {
    n: 'Hot Work Permit',
    v: 'Operations',
    p: 'HO',
    x: 7,
    s: [
      {
        k: 'nec',
        t: 'Hot work must be kept to a minimum',
        ty: 'yn',
        a: ['Is the hot work absolutely necessary?', 'Can you remove the work to a safe area?', 'Can you use cold cutting?', 'Can you re-schedule the hot work to a more advantageous time?'],
      },
      {
        k: 'nt',
        t: 'Nature of work',
        ty: 'chk',
        min: 1,
        a: ['Welding', 'Brazing', 'Grinding', 'Cutting', 'Drilling', 'Heat / static in zoned areas', 'Smoke integrity testing', 'Fire system disablement', 'Non-Ex equipment in ATEX area'],
        ic: I('fire steam gear cut drill therm dust siren plug'),
      },
      { k: 'ot', t: 'Other naked flame or spark producing work (specify)', ty: 'text' },
      { k: 'ds', t: 'Description of hot work', ty: 'area', req: 1 },
      { k: 'ic', t: 'Permit issuer contact number', ty: 'text', req: 1 },
      {
        k: 'ppe',
        t: 'Equipment and PPE required',
        ty: 'chk',
        a: ['Apron', 'Overalls', 'Safety shoes', 'Hearing protection', 'Ventilation / extract', 'Welding screen', 'Welding visor', 'Face visor', 'Filtered face masks', 'Glasses / goggles', 'Dust mask', 'Fire blanket', 'Gauntlet', 'Welders gloves', 'Personal atmosphere monitor (CO)', 'Water extinguisher', 'Foam extinguisher', 'CO₂ extinguisher', 'Powder extinguisher'],
        ic: I('vest coverall boot ears fan screen weldmask shield mask goggles mask fire glove glove monitor extinguisher extinguisher extinguisher extinguisher'),
      },
      {
        k: 'pc',
        t: 'Precautions required',
        ty: 'chk',
        all: 1,
        det: 1,
        a: ['Affected persons notified of the works*', 'No other work in the immediate area*', 'Exclusion zone cordoned off and signs posted*', 'Flammables / combustibles within 15 m removed or fire barrier in place*', 'Risks from combustible surfaces minimised*', 'Zoned areas / equipment purged of flammable liquids and dusts', 'Hazardous equipment and lines identified, purged and drained', 'Area inspected before proceeding, incl. behind walls and partitions*', 'Fire escape exit, routes and emergency equipment kept clear*', 'Floors and drains washed down', 'Mobile phones, lighters and other ignition sources removed', 'Heat transfer hazards in other plant areas controlled', 'All doors closed or fire screens used', 'Floor, walls, ducts, roofs, drains and vents covered', 'Alternative means of communication or raising an alarm*', 'Correct fire extinguishers and fire blankets present', 'Work equipment in good repair and tested*', 'Equipment appropriately rated for the zoned area', 'Nearest fire escape exit and route identified*', 'Nearest phone and break glass unit identified*', 'Nearest eye wash / emergency shower identified*', 'Likely path of sparks identified'],
        ic: I('announce noentry barrier drum fire warn flask inspect door shower nophone therm lock wall radio extinguisher wrench tag runner phone eye sparks'),
      },
      { k: 'ms', t: 'Documents', ty: 'chk', a: ['Method statement required and available', 'Material safety data sheets required and available'], ic: ['clipboard', 'doc'] },
      { k: 'xp', t: 'Extra precautions / temporary services (specify)', ty: 'area' },
      { k: 'gm', t: 'Gas monitoring: LEL (start below 20%), O₂ (19 to 23%), and how often', ty: 'text' },
      { k: 'fw', t: 'Hot work watch (name)', ty: 'text', req: 1 },
      { k: 'fi', t: 'Fire system impairment', ty: 'chk', a: ['Fire detection / protection disablement', 'Fire suppression disablement', 'Sprinkler system disablement', 'Insurance company notified of sprinkler disablement'], ic: I('siren drop shower phone') },
      { k: 'fd', t: 'Fire systems disabled by, device numbers / locations', ty: 'text' },
    ],
  },
  CS: {
    n: 'Confined Space Entry Permit',
    v: 'Operations',
    p: 'CS',
    x: 4,
    s: [
      { k: 'nec', t: 'Entry', ty: 'yn', a: ['Is entry absolutely necessary?', 'Alternative means available?'] },
      { k: 'csid', t: 'Confined space I.D.', ty: 'text', req: 1 },
      { k: 'jd', t: 'Description of works', ty: 'area', req: 1 },
      { k: 'sb', t: 'Name of standby person', ty: 'text', req: 1 },
      { k: 'fa', t: 'Name of first aider', ty: 'text', req: 1 },
      { k: 'ob', t: 'Task observer (name)', ty: 'text', req: 1 },
      { k: 'trn', t: 'Training and atmosphere', ty: 'chk', a: ['Entrants and observer completed confined space training within the last 2 years*', 'Confined space (checked at 3 levels) is free from hazardous fumes*'], ic: ['cap', 'gas'] },
      { k: 'cal', t: 'Atmosphere monitor next calibration due', ty: 'text', req: 1 },
      {
        k: 'gas',
        t: 'Gas readings (checked at 3 levels)',
        ty: 'grid',
        req: 1,
        rows: ['Top', 'Mid', 'Bottom'],
        cols: [
          ['O₂ %', '19.5 to 23', (v: number) => v >= 19.5 && v <= 23],
          ['LEL %', 'below 20', (v: number) => v >= 0 && v < 20],
          ['H₂S ppm', 'below 10', (v: number) => v >= 0 && v < 10],
          ['CO₂ %', 'below 1', (v: number) => v >= 0 && v < 1],
        ],
      },
      { k: 'gt', t: 'Gas tester (name or initials)', ty: 'text', req: 1 },
      { k: 'gn', t: 'Note', ty: 'note', p: 'Ensure sludge is agitated before readings are taken.' },
      { k: 'xp', t: 'Extra precautions / temporary services required (specify)', ty: 'area' },
      {
        k: 'hz',
        t: 'Types of hazards',
        ty: 'chk',
        min: 1,
        a: ['Electricity', 'Exhaust fumes', 'Chemicals', 'Gas', 'Moving machinery', 'Ingress of liquids', 'Biological', 'Flammables', 'Effluent', 'Access / egress', 'Power tools', 'Hot / cold surfaces', 'Smoke / dust', 'Steam', 'High / low pressure', 'Ingress of solids', 'High (>26°C) temperature', 'Personal health', 'Noise', 'Work at height', 'Poor lighting', 'Poor ventilation'],
        ic: I('bolt dust flask gas gear drop bio fire drain door drill therm dust steam gauge rock therm medical noise climb bulb fan'),
      },
      { k: 'ho', t: 'Details of other hazards and nearby work activities', ty: 'area' },
      { k: 'pcn', t: 'Previous contents', ty: 'text' },
      { k: 'msds', t: 'MSDS', ty: 'yn', a: ['MSDS reviewed?'] },
      {
        k: 'he',
        t: 'Hazardous energy for isolation and lock out',
        ty: 'chk',
        a: ['Electricity', 'Flammable gas', 'Asphyxiate gas / nitrogen / CO₂', 'Steam', 'Vacuum', 'Pressurised system', 'Effluent', 'Heat', 'Cold', 'Moving parts', 'Water / liquid', 'CIP'],
        ic: I('bolt fire gas steam fan gauge drain therm snow gear drop cycle'),
      },
      { k: 'hc', t: 'Chemicals (specify hazards)', ty: 'text' },
      { k: 'hoe', t: 'Other hazardous energy (specify)', ty: 'text' },
      {
        k: 'iso',
        t: 'Isolations',
        ty: 'iso',
        need: 'he',
        a: ['Electrical', 'Steam', 'Water', 'IMS', 'CO₂', 'Compressed air', 'Beer', 'Alcohol / spirits', 'Others'],
        ic: I('bolt steam drop flask gas gauge bottle bottle wrench'),
      },
      {
        k: 'pc',
        t: 'Precautions required',
        ty: 'chk',
        all: 1,
        det: 1,
        a: ['Affected persons notified of the works*', 'Safe means of access and egress*', 'Confined space clean (all residues removed, space vented, drained etc)*', 'Work equipment and PPE in good repair and tested / certified appropriately*', 'Natural ventilation adequate', 'Forced ventilation required', 'Harness and line in use', 'Certified winch / lifting device in use', 'Gas monitor worn by entrant*', 'Observer required*', 'First aider immediately available*', 'Nearest eye wash / emergency shower identified*', 'Nearest phone and break glass unit (BGU) identified*', 'Emergency number 8031 communicated*', 'Escape set full and worn by entrant*', 'Adjacent areas inspected and clean*', "Items removed from entrant's pockets*", 'Appropriate and Ex rated lighting'],
        ic: I('announce door clean wrench fan fan harness crane monitor eye medical shower bell phone runner inspect noentry bulb'),
      },
      {
        k: 'ppe',
        t: 'PPE required',
        ty: 'chk',
        a: ['Atmosphere monitor', 'Breathing apparatus', 'Safety harness', 'Lifeline', 'Light', 'Hand protection', 'Hearing protection', 'Respiratory protection', 'Eye protection', '2-way radio', 'Hoisting equipment', 'Escape set', 'Other'],
        ic: I('monitor breath harness lanyard bulb glove ears mask goggles radio crane runner toolbox'),
      },
      { k: 'po', t: 'Other PPE (specify)', ty: 'text' },
      {
        k: 'er',
        t: 'Emergency rules',
        ty: 'note',
        p: 'Entrant must wear a personal monitor at all times. On hearing the alarm, evacuate immediately. In the event of the fire alarm, the observer must ensure the person in the vessel comes out immediately. The entrant must have the rescue set on their person or within reach at all times inside the confined space. If the watch person must leave the opening, cover must be organised or the entrant removed from the confined space until their return. In an emergency the watch person must raise the alarm before attempting a non-entry rescue. Never enter the confined space.',
      },
      { k: 'ea', t: 'Additional emergency arrangements (specify)', ty: 'area' },
      {
        k: 'gd',
        t: 'CSE guidance',
        ty: 'note',
        fold: 1,
        items: [
          'A vessel specific Safe System of Work shall be documented for all routinely entered confined spaces, i.e. where access is part of the normal production process or maintenance that is frequent (under 6 months) and expected.',
          'All sources of hazardous energy shall be isolated, locked off and tagged off (including electricity, mechanical, chemical, compressed air, liquids and solids).',
          'Double isolation or physical disconnect / blank is preferred for isolations but mandatory for systems expected to be under pressure, i.e. steam, or potential difference due to gravity (one tank above another).',
          'Atmosphere check results shall be conducted continuously during the task.',
          'Portable or fixed industrial gas detectors with visible and audible alarms shall be used.',
          'The gas detector shall have been calibrated for the gases being used within the last 6 months.',
          'A bump test shall be conducted before the gas detector is used.',
          'All entrants, assistants and authorised CSE permit issuers shall receive confined space training delivered by competent trainers.',
          'Confined space training shall be refreshed at 2 yearly intervals.',
          'Equipment shall be available to retrieve an individual from the space without entry of other individuals, unless a fully trained CSE rescue team is immediately present for the duration of the task.',
          'Lifting equipment such as ropes, harnesses, lifelines and shackles should have a certificate of test and safe working load when purchased.',
        ],
      },
    ],
  },
};

export const PAIRS: [string, string, 'danger' | 'warn', string][] = [
  ['hot', 'cs', 'danger', 'Hot work and confined space entry in the same area at the same time can ignite a flammable atmosphere.'],
  ['hot', 'exc', 'warn', 'Hot work beside an excavation: check for buried gas or flammable services.'],
  ['cs', 'exc', 'warn', 'An excavation beside a confined space can affect access, ventilation or ground stability.'],
  ['hot', 'wah', 'warn', 'Hot work together with work at height: sparks can fall on people below.'],
];

export function qrSvg(t: string): string {
  try {
    const q = (window as any).qrcode(0, 'M');
    q.addData(t);
    q.make();
    return q.createSvgTag(4, 0);
  } catch {
    return '<small>QR unavailable</small>';
  }
}

export function qrBigSvg(base: string, c = 6, m = 24): string {
  try {
    const q = (window as any).qrcode(0, 'M');
    q.addData(base);
    q.make();
    return q
      .createSvgTag(c, m)
      .replace(/width="[^"]*"/, 'style="width:100%;height:auto;display:block"')
      .replace(/height="[^"]*"/, '');
  } catch {
    return '<small>QR unavailable</small>';
  }
}
