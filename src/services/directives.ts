/**
 * Architectural Directives & Constitutional Engine (دستور المحرك الهندسي والمعماري)
 * Reference: AGENTS.md & PROGRAM_INTEGRATION.md
 * Single Source of Truth for Basket Integrity, Void Spatial Logic, and Extrusion Standards.
 */

import { Room } from '../types';

export type ConstitutionalVoidId =
  | 'corner_nw'
  | 'edge_north'
  | 'corner_ne'
  | 'edge_west'
  | 'center'
  | 'edge_east'
  | 'corner_sw'
  | 'edge_south'
  | 'corner_se';

export interface ConstitutionalVoidDefinition {
  id: ConstitutionalVoidId;
  labelAr: string;
  labelEn: string;
  badge: string;
  shape: 'L' | 'U' | 'Courtyard';
  shapeDescriptionAr: string;
  descriptionAr: string;
  gridRow: number; // 0, 1, 2
  gridCol: number; // 0, 1, 2
  getCoords: (w: number, h: number) => { x: number; y: number };
}

/**
 * Permanent Residential-Only Rule for External Courtyard (فناء خارجي — vide)
 * Strictly isolated from Farm projects (`فراغ المزرعة` parking bay remains untouched).
 */
export const RESIDENTIAL_EXTERNAL_COURTYARD_RULE = {
  RESIDENTIAL_ONLY: true,
  LABEL_AR: 'فناء خارجي',
  LABEL_EN: 'External Courtyard',
  LABEL_FR: 'Cour extérieure',
  PLACE_FIRST_BEFORE_ROOMS: true,
  COUNTS_IN_GARDEN_AREA: true,
  EXCLUDED_FROM_BUILT_MASS: true,
} as const;

/**
 * The 9 Constitutional Positions for the Residential External Courtyard (المواضع التسعة الدستورية للفناء الخارجي)
 * Strict enforcement: Placed FIRST at exact screen coords before other rooms; counts inside Garden Area.
 */
export const CONSTITUTIONAL_VOID_POSITIONS: Record<ConstitutionalVoidId, ConstitutionalVoidDefinition> = {
  corner_nw: {
    id: 'corner_nw',
    labelAr: 'الركن الشمالي-الغربي',
    labelEn: 'North-West Corner',
    badge: '📐 حرف L (شمالي-غربي)',
    shape: 'L',
    shapeDescriptionAr: 'اقتطاع ركن الكتلة ليدمج بالحديقة لتصبح الكتلة على شكل حرف L بجدران زجاجية مطلة على الحديقة',
    descriptionAr: 'حذف الركن الشمالي الغربي بالكامل ودمجه بالحديقة الخارجية، مع جدران زجاجية بانورامية وأبواب منزلقة.',
    gridRow: 0,
    gridCol: 0,
    getCoords: (_w, _h) => ({ x: 0, y: 0 })
  },
  edge_north: {
    id: 'edge_north',
    labelAr: 'وسط الضلع الشمالي',
    labelEn: 'North Edge Center',
    badge: '🏛️ حرف U (ضلع شمالي)',
    shape: 'U',
    shapeDescriptionAr: 'اقتطاع الجزء الملامس ليدمج بالحديقة لتصبح الكتلة على شكل حرف U مفتوح شمالاً بجدران زجاجية كاملة',
    descriptionAr: 'حذف واقتطاع الجزء الملامس في الضلع الشمالي لتصبح الكتلة بشكل حرف U مفتوح شمالاً نحو الحديقة.',
    gridRow: 0,
    gridCol: 1,
    getCoords: (w, _h) => ({ x: Math.max(0, 50 - w / 2), y: 0 })
  },
  corner_ne: {
    id: 'corner_ne',
    labelAr: 'الركن الشمالي-الشرقي',
    labelEn: 'North-East Corner',
    badge: '📐 حرف L (شمالي-شرقي)',
    shape: 'L',
    shapeDescriptionAr: 'اقتطاع ركن الكتلة ليدمج بالحديقة لتصبح الكتلة على شكل حرف L بجدران زجاجية مطلة على الحديقة',
    descriptionAr: 'حذف الركن الشمالي الشرقي بالكامل ودمجه بالحديقة الخارجية، مع جدران زجاجية بانورامية مطلة على الحديقة.',
    gridRow: 0,
    gridCol: 2,
    getCoords: (w, _h) => ({ x: Math.max(0, 100 - w), y: 0 })
  },
  edge_west: {
    id: 'edge_west',
    labelAr: 'وسط الضلع الغربي',
    labelEn: 'West Edge Center',
    badge: '🏛️ حرف U (ضلع غربي)',
    shape: 'U',
    shapeDescriptionAr: 'اقتطاع الجزء الملامس ليدمج بالحديقة لتصبح الكتلة على شكل حرف U مفتوح غرباً بجدران زجاجية كاملة',
    descriptionAr: 'حذف واقتطاع الجزء الملامس في الضلع الغربي لتصبح الكتلة بشكل حرف U مفتوح غرباً نحو الحديقة.',
    gridRow: 1,
    gridCol: 0,
    getCoords: (_w, h) => ({ x: 0, y: Math.max(0, 50 - h / 2) })
  },
  center: {
    id: 'center',
    labelAr: 'فناء خارجي وسط الكتلة (زجاجي)',
    labelEn: 'Central External Courtyard',
    badge: '🌿 فناء خارجي (وسط)',
    shape: 'Courtyard',
    shapeDescriptionAr: 'فناء خارجي زجاجي مغلق وسط الكتلة يُوضع أولاً ويُحتسب ضمن مساحة الحديقة (مفتوح للسماء Atrium) بجدران زجاجية كاملة',
    descriptionAr: 'فناء خارجي زجاجي بانورامي وسط الكتلة يُوضع أولاً قبل باقي المرافق ويُحتسب ضمن مساحة الحديقة بأرضية عشبية وزهور وأبواب منزلقة.',
    gridRow: 1,
    gridCol: 1,
    getCoords: (w, h) => ({ x: Math.max(0, 50 - w / 2), y: Math.max(0, 50 - h / 2) })
  },
  edge_east: {
    id: 'edge_east',
    labelAr: 'وسط الضلع الشرقي',
    labelEn: 'East Edge Center',
    badge: '🏛️ حرف U (ضلع شرقي)',
    shape: 'U',
    shapeDescriptionAr: 'اقتطاع الجزء الملامس ليدمج بالحديقة لتصبح الكتلة على شكل حرف U مفتوح شرقاً بجدران زجاجية كاملة',
    descriptionAr: 'حذف واقتطاع الجزء الملامس في الضلع الشرقي لتصبح الكتلة بشكل حرف U مفتوح شرقاً نحو الحديقة.',
    gridRow: 1,
    gridCol: 2,
    getCoords: (w, h) => ({ x: Math.max(0, 100 - w), y: Math.max(0, 50 - h / 2) })
  },
  corner_sw: {
    id: 'corner_sw',
    labelAr: 'الركن الجنوبي-الغربي',
    labelEn: 'South-West Corner',
    badge: '📐 حرف L (جنوبي-غربي)',
    shape: 'L',
    shapeDescriptionAr: 'اقتطاع ركن الكتلة ليدمج بالحديقة لتصبح الكتلة على شكل حرف L بجدران زجاجية مطلة على الحديقة',
    descriptionAr: 'حذف الركن الجنوبي الغربي بالكامل ودمجه بالحديقة الخارجية، مع جدران زجاجية بانورامية مطلة على الحديقة.',
    gridRow: 2,
    gridCol: 0,
    getCoords: (_w, h) => ({ x: 0, y: Math.max(0, 100 - h) })
  },
  edge_south: {
    id: 'edge_south',
    labelAr: 'وسط الضلع الجنوبي',
    labelEn: 'South Edge Center',
    badge: '🏛️ حرف U (ضلع جنوبي)',
    shape: 'U',
    shapeDescriptionAr: 'اقتطاع الجزء الملامس ليدمج بالحديقة لتصبح الكتلة على شكل حرف U مفتوح جنوباً بجدران زجاجية كاملة',
    descriptionAr: 'حذف واقتطاع الجزء الملامس في الضلع الجنوبي لتصبح الكتلة بشكل حرف U مفتوح جنوباً نحو الحديقة.',
    gridRow: 2,
    gridCol: 1,
    getCoords: (w, h) => ({ x: Math.max(0, 50 - w / 2), y: Math.max(0, 100 - h) })
  },
  corner_se: {
    id: 'corner_se',
    labelAr: 'الركن الجنوبي-الشرقي',
    labelEn: 'South-East Corner',
    badge: '📐 حرف L (جنوبي-شرقي)',
    shape: 'L',
    shapeDescriptionAr: 'اقتطاع ركن الكتلة ليدمج بالحديقة لتصبح الكتلة على شكل حرف L بجدران زجاجية مطلة على الحديقة',
    descriptionAr: 'حذف الركن الجنوبي الشرقي بالكامل ودمجه بالحديقة الخارجية، مع جدران زجاجية بانورامية مطلة على الحديقة.',
    gridRow: 2,
    gridCol: 2,
    getCoords: (w, h) => ({ x: Math.max(0, 100 - w), y: Math.max(0, 100 - h) })
  }
};

export const CONSTITUTIONAL_VOID_LIST: ConstitutionalVoidDefinition[] = [
  CONSTITUTIONAL_VOID_POSITIONS.corner_nw,
  CONSTITUTIONAL_VOID_POSITIONS.edge_north,
  CONSTITUTIONAL_VOID_POSITIONS.corner_ne,
  CONSTITUTIONAL_VOID_POSITIONS.edge_west,
  CONSTITUTIONAL_VOID_POSITIONS.center,
  CONSTITUTIONAL_VOID_POSITIONS.edge_east,
  CONSTITUTIONAL_VOID_POSITIONS.corner_sw,
  CONSTITUTIONAL_VOID_POSITIONS.edge_south,
  CONSTITUTIONAL_VOID_POSITIONS.corner_se
];

export interface DetectedVoidInfo {
  positionId: ConstitutionalVoidId;
  definition: ConstitutionalVoidDefinition;
  isExactSnap: boolean;
  distanceToIdeal: number;
  idealCoords: { x: number; y: number };
}

/**
 * Detect which of the 9 constitutional positions the void is currently at or nearest to.
 */
export const detectConstitutionalVoid = (
  room: Room
): DetectedVoidInfo => {
  const rx = Number(room.x ?? 50);
  const ry = Number(room.y ?? 50);
  const rw = Number(room.w ?? 25);
  const rh = Number(room.h ?? 25);

  let closestId: ConstitutionalVoidId = 'center';
  let minDistance = Infinity;
  let idealCoords = { x: 50 - rw / 2, y: 50 - rh / 2 };

  for (const def of CONSTITUTIONAL_VOID_LIST) {
    const coords = def.getCoords(rw, rh);
    const dist = Math.hypot(rx - coords.x, ry - coords.y);
    if (dist < minDistance) {
      minDistance = dist;
      closestId = def.id;
      idealCoords = coords;
    }
  }

  return {
    positionId: closestId,
    definition: CONSTITUTIONAL_VOID_POSITIONS[closestId],
    isExactSnap: minDistance <= 2.5,
    distanceToIdeal: minDistance,
    idealCoords
  };
};

/**
 * Snap a void element to an exact constitutional position.
 */
export const snapVoidToPosition = (
  room: Room,
  targetPos: ConstitutionalVoidId,
  buildingWidth: number,
  buildingLength: number
): Room => {
  const dims = normalizeNumericText(room.dimensions || '4x4').split('x');
  const parsedW = parseFloat(dims[0] || '');
  const parsedH = dims.length > 1 ? parseFloat(dims[1] || '') : parsedW;
  const realW = Number.isFinite(parsedW) && parsedW > 0 ? parsedW : 4;
  const realH = Number.isFinite(parsedH) && parsedH > 0 ? parsedH : realW;

  const w = Math.min(Math.max(1, buildingWidth > 0 ? (realW / buildingWidth) * 100 : 25), 100);
  const h = Math.min(Math.max(1, buildingLength > 0 ? (realH / buildingLength) * 100 : 25), 100);

  const def = CONSTITUTIONAL_VOID_POSITIONS[targetPos];
  const { x, y } = def.getCoords(w, h);

  return {
    ...room,
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    w: Math.round(w * 10) / 10,
    h: Math.round(h * 10) / 10,
    dimensions: room.dimensions || `${realW}x${realH}`
  };
};

export interface StrictVoidClassification {
  kind: 'corner' | 'edge' | 'center';
  shape: 'L' | 'U' | 'Courtyard';
  positionId: ConstitutionalVoidId;
  touchesNorth: boolean;
  touchesSouth: boolean;
  touchesWest: boolean;
  touchesEast: boolean;
  deletedSides: Array<'n' | 's' | 'e' | 'w'>;
  glazedSides: Array<'n' | 's' | 'e' | 'w'>;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  widthMeters: number;
  lengthMeters: number;
  count: number;
  labelAr: string;
  labelEn: string;
  badge: string;
  ruleAr: string;
  ruleEn: string;
}

/**
 * Classify a Void strictly from its exact computer-screen coordinates (x, y) and basket W x L dimensions.
 * - Touches 1 edge -> Edge Center (deletes ONLY the touched edge segment, merges with garden -> U-Shape)
 * - Touches 2 adjacent edges -> Corner (deletes the 2 corner-touching sides, converts the 2 other sides to walls with glass doors & windows -> Corner Courtyard / L-Shape)
 * - Touches 0 edges -> Center (converts all 4 perimeter sides to walls with glass doors & windows -> Central Courtyard/Garden)
 */
export const classifyStrictVoidGeometry = (
  room: Partial<Room>,
  blockWidth?: number,
  blockLength?: number
): StrictVoidClassification => {
  const m = parseBasketItemMetrics(room);
  const widthMeters = Math.max(0.5, m.width || 4);
  const lengthMeters = Math.max(0.5, m.length || 4);
  const count = Math.max(1, m.count || 1);

  const wPct =
    blockWidth && blockWidth > 0
      ? Math.min(100, Math.max(1, (widthMeters / blockWidth) * 100))
      : Math.min(100, Math.max(1, Number(room.w ?? 25)));
  const hPct =
    blockLength && blockLength > 0
      ? Math.min(100, Math.max(1, (lengthMeters / blockLength) * 100))
      : Math.min(100, Math.max(1, Number(room.h ?? 25)));

  const rawX = Number.isFinite(Number(room.x)) ? Number(room.x) : Math.max(0, 50 - wPct / 2);
  const rawY = Number.isFinite(Number(room.y)) ? Number(room.y) : Math.max(0, 50 - hPct / 2);
  const xPct = Math.max(0, Math.min(100 - wPct, rawX));
  const yPct = Math.max(0, Math.min(100 - hPct, rawY));

  const tol = 3.5;
  let touchesNorth = yPct <= tol;
  let touchesSouth = yPct + hPct >= 100 - tol;
  let touchesWest = xPct <= tol;
  let touchesEast = xPct + wPct >= 100 - tol;

  if (touchesNorth && touchesSouth) {
    touchesSouth = Math.abs(yPct) > Math.abs(100 - (yPct + hPct));
    touchesNorth = !touchesSouth;
  }
  if (touchesWest && touchesEast) {
    touchesEast = Math.abs(xPct) > Math.abs(100 - (xPct + wPct));
    touchesWest = !touchesEast;
  }

  const deletedSides: Array<'n' | 's' | 'e' | 'w'> = [];
  if (touchesNorth) deletedSides.push('n');
  if (touchesSouth) deletedSides.push('s');
  if (touchesWest) deletedSides.push('w');
  if (touchesEast) deletedSides.push('e');

  const allSides: Array<'n' | 's' | 'e' | 'w'> = ['n', 's', 'w', 'e'];
  const glazedSides = allSides.filter(s => !deletedSides.includes(s));

  let kind: 'corner' | 'edge' | 'center' = 'center';
  let shape: 'L' | 'U' | 'Courtyard' = 'Courtyard';
  let positionId: ConstitutionalVoidId = 'center';

  if (deletedSides.length >= 2) {
    kind = 'corner';
    shape = 'L';
    if (touchesNorth && touchesWest) positionId = 'corner_nw';
    else if (touchesNorth && touchesEast) positionId = 'corner_ne';
    else if (touchesSouth && touchesWest) positionId = 'corner_sw';
    else positionId = 'corner_se';
  } else if (deletedSides.length === 1) {
    kind = 'edge';
    shape = 'U';
    if (touchesNorth) positionId = 'edge_north';
    else if (touchesSouth) positionId = 'edge_south';
    else if (touchesWest) positionId = 'edge_west';
    else positionId = 'edge_east';
  }

  const fromWestM = (xPct / 100) * (blockWidth && blockWidth > 0 ? blockWidth : 12);
  const fromNorthM = (yPct / 100) * (blockLength && blockLength > 0 ? blockLength : 12);
  const xCenterPct = xPct + wPct / 2;
  const yCenterPct = yPct + hPct / 2;
  const isCenteredX = Math.abs(xCenterPct - 50) <= 5;
  const isCenteredY = Math.abs(yCenterPct - 50) <= 5;
  const isExactCenter = kind === 'center' && isCenteredX && isCenteredY;

  const def = CONSTITUTIONAL_VOID_POSITIONS[positionId];
  const edgeSideLabelAr = touchesNorth ? 'الشمالي' : touchesSouth ? 'الجنوبي' : touchesWest ? 'الغربي' : 'الشرقي';
  const edgeSideLabelEn = touchesNorth ? 'North' : touchesSouth ? 'South' : touchesWest ? 'West' : 'East';
  const edgeOffsetAr =
    touchesNorth || touchesSouth
      ? `عند الإزاحة الأفقية X=${xPct.toFixed(1)}% (${fromWestM.toFixed(1)}م من الحافة الغربية للكتلة)`
      : `عند الإزاحة الرأسية Y=${yPct.toFixed(1)}% (${fromNorthM.toFixed(1)}م من الحافة الشمالية للكتلة)`;
  const edgeOffsetEn =
    touchesNorth || touchesSouth
      ? `at exact X=${xPct.toFixed(1)}% (${fromWestM.toFixed(1)}m from West mass edge)`
      : `at exact Y=${yPct.toFixed(1)}% (${fromNorthM.toFixed(1)}m from North mass edge)`;

  const labelAr =
    kind === 'corner'
      ? def.labelAr
      : kind === 'edge'
      ? ((touchesNorth || touchesSouth ? isCenteredX : isCenteredY)
          ? def.labelAr
          : `الضلع ${edgeSideLabelAr} (X:${Math.round(xPct)}% Y:${Math.round(yPct)}%)`)
      : isExactCenter
      ? def.labelAr
      : `فناء خارجي (X:${Math.round(xPct)}% Y:${Math.round(yPct)}%)`;

  const labelEn =
    kind === 'corner'
      ? def.labelEn
      : kind === 'edge'
      ? ((touchesNorth || touchesSouth ? isCenteredX : isCenteredY)
          ? def.labelEn
          : `${edgeSideLabelEn} Edge (X:${Math.round(xPct)}% Y:${Math.round(yPct)}%)`)
      : isExactCenter
      ? def.labelEn
      : `External Courtyard (X:${Math.round(xPct)}% Y:${Math.round(yPct)}%)`;

  const badge =
    kind === 'corner'
      ? def.badge
      : kind === 'edge'
      ? `🏛️ فناء خارجي U (${edgeSideLabelAr})`
      : isExactCenter
      ? def.badge
      : `🌿 فناء خارجي (X:${Math.round(xPct)}% Y:${Math.round(yPct)}%)`;

  const ruleAr =
    kind === 'corner'
      ? `يُوضع الفناء الخارجي أولاً قبل توزيع المرافق الأخرى ويُحتسب ضمن مساحة الحديقة: حذف ضلعيه الملامسين للركن هندسياً في موقعه الدقيق (${def.labelAr}، X=${xPct.toFixed(1)}% Y=${yPct.toFixed(1)}%) ودمجهما بالحديقة وتحويل الضلعين الآخرين إلى جدران بأبواب ونوافذ زجاجية.`
      : kind === 'edge'
      ? `يُوضع الفناء الخارجي أولاً قبل توزيع المرافق الأخرى ويُحتسب ضمن مساحة الحديقة: حذف الجزء الملامس من الضلع ${edgeSideLabelAr} حصراً ${edgeOffsetAr} ودمجه مع الحديقة ليتحول المبنى إلى شكل حرف (U-Shape) بنفس الموقع الدقيق على الشاشة بجدران ذات أبواب ونوافذ زجاجية.`
      : `يُوضع الفناء الخارجي أولاً قبل توزيع المرافق الأخرى ويُحتسب ضمن مساحة الحديقة: تحويل محيطه بأكمله (4 أضلاع) إلى جدران تحتوي على أبواب ونوافذ زجاجية ليصبح فناءً خارجياً مفتوح السقف في موقعه الدقيق على الشاشة (X=${xPct.toFixed(1)}% Y=${yPct.toFixed(1)}%).`;
  const ruleEn =
    kind === 'corner'
      ? `PLACE FIRST BEFORE OTHER ROOMS & COUNT IN GARDEN AREA — Corner External Courtyard (${def.labelEn} at X=${xPct.toFixed(1)}%, Y=${yPct.toFixed(1)}%): Geometrically DELETE the 2 corner-touching exterior sides (merged seamlessly into the garden) and convert the 2 opposite interior sides into walls with glass doors and windows (L-Shape cutout, NO roof).`
      : kind === 'edge'
      ? `PLACE FIRST BEFORE OTHER ROOMS & COUNT IN GARDEN AREA — Edge External Courtyard (${edgeSideLabelEn} edge ${edgeOffsetEn}): Exclusively DELETE the touched perimeter edge segment at this exact position (NEVER re-center if offset!) and merge it with the garden so the building forms a U-Shape with interior walls featuring glass doors and windows.`
      : `PLACE FIRST BEFORE OTHER ROOMS & COUNT IN GARDEN AREA — Central External Courtyard (at exact screen coords X=${xPct.toFixed(1)}%, Y=${yPct.toFixed(1)}% — ${isExactCenter ? 'centered' : 'preserve exact off-center position, DO NOT re-center!'}): Geometrically convert all 4 perimeter sides into walls containing glass doors and windows framing an open-sky external courtyard/garden.`;

  return {
    kind,
    shape,
    positionId,
    touchesNorth,
    touchesSouth,
    touchesWest,
    touchesEast,
    deletedSides,
    glazedSides,
    xPct,
    yPct,
    wPct,
    hPct,
    widthMeters,
    lengthMeters,
    count,
    labelAr,
    labelEn,
    badge,
    ruleAr,
    ruleEn,
  };
};

/**
 * Recompute a residential Void's % box when its dimensions or the building mass size change,
 * strictly preserving the user's chosen screen anchor (edge flush, corner flush, centered, or custom X/Y).
 */
export const preserveVoidPositionOnResize = (
  room: Room,
  nextWidthMeters: number,
  nextLengthMeters: number,
  nextBlockWidth: number,
  nextBlockLength: number
): Room => {
  const safeBW = Math.max(1, nextBlockWidth || 12);
  const safeBL = Math.max(1, nextBlockLength || 12);
  const nw = Math.min(100, Math.max(1, (Math.max(0.5, nextWidthMeters || 4) / safeBW) * 100));
  const nh = Math.min(100, Math.max(1, (Math.max(0.5, nextLengthMeters || 4) / safeBL) * 100));

  const oldW = Number.isFinite(Number(room.w)) ? Math.min(100, Math.max(1, Number(room.w))) : nw;
  const oldH = Number.isFinite(Number(room.h)) ? Math.min(100, Math.max(1, Number(room.h))) : nh;
  const oldX = Number.isFinite(Number(room.x)) ? Math.max(0, Math.min(100 - oldW, Number(room.x))) : Math.max(0, 50 - oldW / 2);
  const oldY = Number.isFinite(Number(room.y)) ? Math.max(0, Math.min(100 - oldH, Number(room.y))) : Math.max(0, 50 - oldH / 2);

  const tol = 3.5;
  let nx: number;
  if (oldX <= tol) {
    nx = 0;
  } else if (oldX + oldW >= 100 - tol) {
    nx = Math.max(0, 100 - nw);
  } else if (Math.abs((oldX + oldW / 2) - 50) <= 2.5) {
    nx = Math.max(0, 50 - nw / 2);
  } else {
    const oldCenterX = oldX + oldW / 2;
    nx = Math.max(0, Math.min(100 - nw, oldCenterX - nw / 2));
  }

  let ny: number;
  if (oldY <= tol) {
    ny = 0;
  } else if (oldY + oldH >= 100 - tol) {
    ny = Math.max(0, 100 - nh);
  } else if (Math.abs((oldY + oldH / 2) - 50) <= 2.5) {
    ny = Math.max(0, 50 - nh / 2);
  } else {
    const oldCenterY = oldY + oldH / 2;
    ny = Math.max(0, Math.min(100 - nh, oldCenterY - nh / 2));
  }

  return {
    ...room,
    x: Math.round(nx * 10) / 10,
    y: Math.round(ny * 10) / 10,
    w: Math.round(nw * 10) / 10,
    h: Math.round(nh * 10) / 10,
  };
};

/**
 * Standard Constitutional Dimensions (المعايير الهندسية الدستورية)
 */
export const ARCHITECTURAL_CONSTITUTION = {
  WALL_HEIGHT_METERS: 2.5,
  WINDOW_SILL_METERS: 1.0,
  FENCE_HEIGHT_METERS: 2.5,
  SUNKEN_LOUNGE_DEPTH_METERS: 0.6,
  SUNKEN_LOUNGE_STEPS: 3,
  POOL_SAFETY_CLEARANCE_METERS: 1.0,
  FARM_CISTERN_DEFAULT: '6x6x1',
  FARM_WATER_TANK_DEFAULT: '3x3x6',
  FARM_GREENHOUSE_DEFAULT: '10x5x6',
  FARM_LIVESTOCK_DEFAULT: '15x10x3',
  FARM_LIVESTOCK_ROOF_RATIO: 1 / 3,
  FARM_HORSE_STABLE_DEFAULT: '10x6x3.5',
  FARM_HORSE_STABLE_ROOF_RATIO: 0.5,
  FARM_BIRD_GARDEN_DEFAULT: '15x10x6',
  FARM_FOOTBALL_PITCH_DEFAULT: '30x18',
  FARM_TENNIS_COURT_DEFAULT: '24x11',
  FARM_BASKETBALL_COURT_DEFAULT: '20x12',
  FARM_MAINTENANCE_ROOM_DEFAULT: '10x6x4.5',
  FARM_SHADE_TREE_DEFAULT: '6x6x8',
  RESIDENTIAL_VOID_DEFAULT: '4x4',
  GARAGE_CAR_THRESHOLD_METERS: 5.0,
  ZERO_OFFSET_FLUSH_ENFORCED: true
};

/**
 * Farm Reference & Invocation Model Library (مكتبة نماذج الاستدعاء لمشروع المزرعة):
 * Registers canonical 3D architectural invocation templates for sports courts and the literal maintenance workshop.
 */
export const FARM_MODEL_LIBRARY = {
  football_pitch: {
    id: 'football_pitch',
    labelAr: 'ملعب كرة قدم',
    defaultDimensions: '30x18',
    modelPrompt: 'striped emerald-green synthetic turf football pitch with crisp white boundary lines, center line & center circle, penalty boxes, twin white goal frames with nets, fine perimeter mesh fencing & slim LED floodlight masts',
  },
  tennis_court: {
    id: 'tennis_court',
    labelAr: 'ملعب تنس',
    defaultDimensions: '24x11',
    modelPrompt: 'pro hardcourt acrylic tennis court with deep-blue inner play zone, terracotta-red outer run-off apron, crisp white singles & doubles lines & service boxes, taut center net on steel posts, perimeter mesh fence & corner LED poles',
  },
  basketball_court: {
    id: 'basketball_court',
    labelAr: 'ملعب كرة سلة',
    defaultDimensions: '20x12',
    modelPrompt: 'outdoor acrylic basketball court with slate-blue playing surface, terracotta-red painted keys/three-point aprons, crisp white court lines & center circle, twin steel stanchion backboards with hoops & nets, perimeter low mesh & LED poles',
  },
  maintenance_room: {
    id: 'maintenance_room',
    labelAr: 'غرفة صيانة',
    defaultDimensions: '10x6x4.5',
    literalReferenceAsset: '/assets/aistudio/image_9ae6b2db_2852dc19.jpg',
    modelPrompt: 'LITERAL open-ended drive-through farm machinery maintenance workshop matching reference photo: large-format light-grey/white marble-veined tile exterior cladding with a continuous horizontal mustard-yellow/ochre mid-height stripe wrapping outer walls & portal piers; very shallow low-pitched gable roof with weathered grey concrete coping fascia, dark metal roof sheets & exposed steel/concrete I-beam roof trusses inside; wide open full-height front & rear drive-through portals (no doors) sitting on poured grey concrete apron slabs; exposed raw grey concrete cinder-block interior side walls; recessed rectangular floor vehicle inspection/maintenance pit edged with black-and-yellow hazard stripes; bright red modern agricultural tractor with large lug tires & black glass cab parked PROMINENTLY AT THE OPEN FRONT ENTRANCE of the maintenance room (on the front concrete entrance apron/threshold clearly visible, NEVER hidden deep inside!); racked spare tractor tires overhead, rolling tool chest, air compressor, pneumatic diagnostic cart with hose, spare tire leaning outside corner, and hanging ceiling lamp',
  },
  greenhouse: {
    id: 'greenhouse',
    labelAr: 'محمية بلاستيكية',
    defaultDimensions: '10x5',
    literalReferenceAsset: '/assets/aistudio/_______________________468edff8.PNG',
    modelPrompt: 'LITERAL single-span arched hoop-tunnel plastic greenhouse matching reference photo AND exact translucent color — MANDATORY SIDE-BY-SIDE RULE: ALL plastic greenhouses MUST be placed strictly side-by-side parallel next to each other in ONE cohesive block with uniform narrow spacing (NEVER scattered apart!): crystal-clear semi-translucent cool ice-blue / sky-blue-cyan-white tinted UV polyethylene plastic sheeting (never opaque white, grey, or dark green); crisp slender white/silver galvanized curved hoop arches spaced evenly along the tunnel, straight central longitudinal ridge rib, clean white curved end-arch frames, and slim light-grey base edge curb; lush green leafy crop rows clearly visible through the translucent blue-tinted film flanking a paler cool-blue central aisle; glowing warm golden-white spherical interior pendant LED lights shining softly through the translucent plastic cover with gentle warm spill at the entrance end',
  },
  water_system: {
    id: 'water_system',
    labelAr: 'الخزان والصهريج المتلاصقان',
    defaultDimensions: '6x6 + 3x3x6',
    literalReferenceAsset: '/assets/aistudio/image_8dacb086_88a42071.jpg',
    modelPrompt: 'SOLE LITERAL MODEL — ALWAYS FUSED FLUSH SIDE-BY-SIDE (0m gap): (1) OPEN-TOP RAW CONCRETE CISTERN with panelized smooth light-grey concrete walls, thick flat light-grey/off-white coping rim, clear pale turquoise-blue rippling water, small flush dark charcoal steel inspection door with handle, and low curved galvanized steel drain elbow protruding near ground; (2) FLUSH-ATTACHED OPEN-TOP 3-BAND WATER TANK TOWER rising directly beside the cistern in textured dark charcoal-grey bottom band (on slim light-grey plinth), bright white middle band, and dark charcoal-grey top band capped with flat light-grey coping rim — OPEN TOP showing raw weathered grey concrete inner parapet walls and clear blue-teal water inside (NO domed cap, NO stilts/legs!); plus dark charcoal lower steel access door with handle; (3) FULL GALVANIZED ACCESSORIES: twin curved gooseneck galvanized steel transfer pipes arching over the cistern rim into vertical flanged riser pipes clamped up the tower seam to the top water chamber, lower ground-level elbow connection pipe between units, vertical graduated white/silver water-level gauge sight-glass strip along the tower face, and cantilevered galvanized steel grated maintenance platform with guardrail & cylindrical hoop safety-cage ladder ascending the outer tower wall and curving over the top rim',
  },
  poultry: {
    id: 'poultry',
    labelAr: 'بيوت الدواجن',
    defaultDimensions: '10x10x3',
    literalReferenceAsset: '/assets/aistudio/______________c68bbfbf.jpg',
    modelPrompt: 'LITERAL POULTRY & SMALL-STOCK HOUSE matching reference photo: (1) Rear open-front shelter with sloped ribbed blue-grey corrugated metal roof, brown wooden front fascia beam & 5 square brown wooden front posts forming 4 equal open bays (2 corner + 3 interior posts), vertical silver-grey corrugated metal back & side walls, and twin long raised rustic brown wooden feeding troughs running along both interior side walls; (2) Front open compact natural earth dirt yard lightly sprinkled with sparse dry golden straw wisps, enclosed by galvanized woven wire-mesh fencing nailed to weathered round wooden posts with a centered wooden-framed diagonal-braced wire gate (diagonal brace running top-left to bottom-right); (3) Front-left corner sub-pen with rustic vertical wooden-slat front fence and wire-mesh side/rear panels; (4) Front-right rectangular low precast grey concrete water drinking trough filled with clear water; (5) Populated with red-brown, white & speckled chickens/roosters foraging alongside goats (white, brown, black, piebald) & woolly sheep eating at the side troughs and inside the yard',
  },
  livestock: {
    id: 'livestock',
    labelAr: 'بيوت المواشي',
    defaultDimensions: '15x10x3',
    literalReferenceAsset: '/assets/aistudio/_____________659eed5f.jpg',
    modelPrompt: 'LITERAL LIVESTOCK CATTLE BARN matching reference photo: (1) Dark charcoal-grey corrugated ribbed metal pitched gable roof with crisp raised galvanized-silver ridge cap supported along the open front by 5 vertical galvanized-steel columns (2 corner + 3 interior posts forming 4 equal open bays); (2) Three-band gable/rear cladding: smooth precast light-grey concrete lower panels, bright grass-green painted middle band matching 3 bright grass-green interior partition walls dividing 4 equal cattle bays with galvanized tubular steel interior gates, and vertical natural light-pine wood planks in the upper gable triangle with a small centered rectangular vent opening plus side pass-through opening; (3) Open front low poured grey concrete feed curb topped with full-width galvanized steel diagonal V-headlock feed-barrier rails and projecting external rectangular galvanized feed troughs mounted on the two central bays; (4) Golden straw/hay bedding with black-and-white Holstein dairy cows eating through the headlocks & resting inside the 4 bays; (5) Broad smooth poured light-concrete feed-alley slab across the front transitioning into natural compacted earth dirt lightly mixed with sparse scattered golden straw (keeping adjacent vehicle roads 100% clear)',
  },
  horse_stable: {
    id: 'horse_stable',
    labelAr: 'إسطبل الخيول',
    defaultDimensions: '10x6x3.5',
    literalReferenceAsset: '/assets/aistudio/______________a2a4c3af.jpg',
    modelPrompt: 'LITERAL HORSE STABLE matching reference photo with MAXIMUM HORSE VISIBILITY: (1) Veranda & stall doors oriented outward toward camera/forecourt (never turned away); (2) Mono-pitch silver-white corrugated metal roof overhanging timber veranda on round cylindrical timber posts with bright warm 3000K linear ceiling strip lights AND glowing warm interior stall lights (zero dark shadow hiding horses); (3) Two-tone wall (golden-cedar vertical planks lower, silver-white corrugated metal upper, ZERO wall sign text); (4) Row of deep forest-green/white-X Dutch stall half-doors with barred upper windows where varied-coat bay, chestnut with white blaze, black, and dapple-grey horses lean their heads & necks prominently forward in crisp warm light; (5) Cream concrete walkway & natural compacted earth dirt forecourt lightly mixed with sparse scattered golden straw (keeping vehicle roads 100% clear) with 2-3 calm clearly visible horses standing in front so horses read unmistakably from the elevated drone view',
  },
  bird_garden: {
    id: 'bird_garden',
    labelAr: 'حديقة الطيور',
    defaultDimensions: '10x10x6',
    literalReferenceAsset: '/assets/aistudio/______________8ea9e1b9.jpg',
    modelPrompt: 'LITERAL BIRD GARDEN AVIARY matching reference photo with MAXIMUM ANIMAL VISIBILITY: (1) Teal-green gridded steel frame & wide flat steel-beam roof fitted with ultra-transparent 90%-clear hairline wire-mesh netting (never opaque dark green or dense blurry mesh); (2) Bright warm 3000K interior bollard lighting washing across lush manicured green lawn grass so every bird pops clearly; (3) Central white/cream slatted wooden coop house with dark charcoal pitched gable roof; (4) Kidney-shaped river-stone-rimmed natural pond with aquatic reeds & brightly visible swimming white & mallard ducks directly in front of the coop; (5) Sharp high-contrast clearly visible iridescent peacock with long fanned tail, bright white & grey geese, dark turkeys, vivid white/red/black/speckled chickens & roosters, speckled guinea fowl, pigeons, and a bright white rabbit',
  },
  alfalfa: {
    id: 'alfalfa',
    labelAr: 'أحواض برسيم',
    defaultDimensions: '10x8x0.3',
    modelPrompt: 'UNIFIED SOLID ALFALFA BED (كتلة واحدة بطول نبات 30سم): Each alfalfa bed MUST be rendered as ONE single continuous, solid, unbroken, ultra-dense lush emerald-green alfalfa/clover plant mass filling 100% of the bed footprint edge-to-edge with ZERO separated rows, ZERO soil furrows, and ZERO bare brown dirt strips inside the bed; EXACT uniform plant height of 30cm (0.30m) forming a raised plush velvet-like rectangular block of leafy alfalfa with clean vertical 30cm foliage edges casting a subtle soft perimeter shadow onto the surrounding soil (never flat 0cm painted grass, and never tall 1m+ crops or bushes)',
  },
  shade_trees: {
    id: 'shade_trees',
    labelAr: 'شجرة ظلال',
    defaultDimensions: '6x6x8',
    modelPrompt: 'FARM-ONLY BROAD-CANOPY SHADE TREE (شجرة ظلال — جذع عريض وأوراق كثيفة خضراء، ارتفاع 8م وعرض 6م): Majestic tall broadleaf shade tree with a thick, sturdy, wide textured brown wooden trunk rising cleanly to support a broad, ultra-dense, richly layered lush deep-green leafy canopy casting wide cooling shade on the ground (exact 6m canopy width × 8m total height). AUTOMATIC EQUAL DISTRIBUTION: Split the exact basket count EVENLY across the three designated spots ONLY: (1) beside the Guard House (مسكن الحارس), (2) beside the Water Tank (الخزان), and (3) beside the Main Residence Pool (مسبح المسكن الرئيسي) — NEVER block roadways, gates, or water basins!',
  },
} as const;

/**
 * Permanent Farm-Only Circulation Rule (حصرياً لمشروع المزرعة):
 * Literal adoption of the approved farm reference road/walkway/floral/lighting geometry
 * paired literally with the charcoal-grey granite square cobblestone & green grass-joint paving flooring.
 */
export const FARM_CIRCULATION_AXIS_CONSTITUTION = {
  FARM_ONLY: true,
  LITERAL_REFERENCE_ASSET: '/assets/aistudio/____________________________0661b630.jpg',
  LITERAL_PAVING_FLOOR_ASSET: '/assets/aistudio/___________________eaf205c7.jpg',
  PRIMARY_AXIS_WIDTH_METERS: 4.5,
  SECONDARY_AXIS_WIDTH_METERS: 3.6,
  WALKWAY_TO_ROAD_WIDTH_RATIO: 1 / 3,
  PEDESTRIAN_SIDEWALK_SHOULDER_METERS: 1.2,
  PRIMARY_SIDEWALK_SHOULDER_METERS: 1.5,
  PEDESTRIAN_WALKWAY_WIDTH_METERS: 1.2,
  ENABLE_OBSTACLE_FREE_CLEARANCE_CHECK: true,
  SMOOTH_VEHICULAR_TURNING_RADIUS_FACTOR: 2.2,
  ENABLE_CENTRAL_PALM_ROUNDABOUT: true,
  ROUNDABOUT_PALM_COUNT: 3,
  ROUNDABOUT_PALM_HEIGHT_METERS: 6,
  USE_CIRCULAR_SEMICIRCULAR_GEOMETRY: true,
  LINK_ENTRANCE_PARKING_BAY: true,
  ENABLE_PRIMARY_FORECOURT_HUB: true,
  ENABLE_SPLIT_BOTANICAL_CRESCENT: true,
  ENABLE_SECONDARY_MOSAIC_HUBS: true,
  DENSE_FLANKING_FLORAL_BORDERS: true,
  WARM_BOLLARD_PATH_LIGHTING: true,
  ZERO_FACILITIES_OR_WATER_TOWERS_IN_AXIS: true,
  MATERIAL_PALETTE: {
    VEHICULAR_COBBLESTONE: 'weathered charcoal-slate and natural grey granite square cobblestone blocks separated by lush green grass-filled joints (exact literal match to paving floor asset), bordered by crisp cut light-grey stone curbstones',
    PEDESTRIAN_TRAVERTINE: 'narrower sinuous charcoal-grey granite square cobblestone & green grass-joint pedestrian walkways with open dark-timber orchard garden arbors',
    TACTILE_DIVIDER: 'flush contrasting dark-charcoal natural stone divider strip',
    FLORAL_BORDERS: 'continuous dense multi-color rose & flowering shrub borders (magenta, crimson, golden yellow, ivory white, soft violet over dark green foliage) hugging both curb shoulders of all roads, plazas & walkways',
    EDGE_LIGHTING: 'rhythmic warm 2700K-3000K golden bollard path lights & floral uplights illuminating every curve and plaza ring',
  },
} as const;

/**
 * Residential-Only & 2D-to-3D Plan Conversion Visual Style Reference (حصرياً للمسقط السكني وتحويل المخططات — دون المساس بمشروع المزرعة):
 * Diversifies Residential Master Plan between the current program style and this literal visual presentation reference
 * (lighting, materials, trees, water caustics & submerged steps, concrete stepping-stone walkways with grass joints, and luxury car quality),
 * and applies the exact visual presentation reference to 2D-to-3D plan conversion (transform).
 */
export const RESIDENTIAL_SIGNATURE_STYLE_CONSTITUTION = {
  RESIDENTIAL_AND_TRANSFORM_ONLY: true,
  FARM_UNTOUCHED: true,
  REFERENCE_STYLE_ASSET: '/assets/aistudio/_______________________________________2abdfcdb.png',
  VARIANTS: ['auto', 'current', 'reference'] as const,
} as const;

/**
 * Returns sides with zero offset (0m) where the building mass is flush against the fence
 * (meaning NO walkway and NO garden on those sides), and open sides (>0m).
 */
export const analyzeBoundaryOffsets = (offsets?: { n?: string; s?: string; e?: string; w?: string }) => {
  const n = Math.max(0, parseFloat(normalizeNumericText(offsets?.n || '0')) || 0);
  const s = Math.max(0, parseFloat(normalizeNumericText(offsets?.s || '0')) || 0);
  const e = Math.max(0, parseFloat(normalizeNumericText(offsets?.e || '0')) || 0);
  const w = Math.max(0, parseFloat(normalizeNumericText(offsets?.w || '0')) || 0);
  const sides = [
    { key: 'n' as const, val: n, labelAr: 'الشمالية (North)', labelEn: 'North' },
    { key: 's' as const, val: s, labelAr: 'الجنوبية (South)', labelEn: 'South' },
    { key: 'e' as const, val: e, labelAr: 'الشرقية (East)', labelEn: 'East' },
    { key: 'w' as const, val: w, labelAr: 'الغربية (West)', labelEn: 'West' },
  ];
  return {
    values: { n, s, e, w },
    zeroSides: sides.filter(item => item.val <= 0),
    openSides: sides.filter(item => item.val > 0),
  };
};

export const computeMassAndSetbackMetrics = (
  fenceW: number,
  fenceL: number,
  offsets?: { n?: string; s?: string; e?: string; w?: string }
) => {
  const safeW = Math.max(1, fenceW || 20);
  const safeL = Math.max(1, fenceL || 20);
  const parsed = analyzeBoundaryOffsets(offsets);
  const { n, s, e, w } = parsed.values;
  const blockW = Math.max(0, safeW - w - e);
  const blockL = Math.max(0, safeL - n - s);

  const topPct = Math.min(100, Math.max(0, (n / safeL) * 100));
  const bottomPct = Math.min(Math.max(0, 100 - topPct), Math.max(0, (s / safeL) * 100));
  const leftPct = Math.min(100, Math.max(0, (w / safeW) * 100));
  const rightPct = Math.min(Math.max(0, 100 - leftPct), Math.max(0, (e / safeW) * 100));

  return {
    ...parsed,
    fenceW: safeW,
    fenceL: safeL,
    blockW,
    blockL,
    blockArea: blockW * blockL,
    topPct,
    bottomPct,
    leftPct,
    rightPct,
    massWPct: Math.max(0, 100 - leftPct - rightPct),
    massLPct: Math.max(0, 100 - topPct - bottomPct),
  };
};

/**
 * Normalize Arabic-Indic (٠-٩) / Persian (۰-۹) digits and decimal separators.
 */
export const normalizeNumericText = (raw: string | number | undefined | null): string => {
  if (raw === undefined || raw === null) return '';
  return String(raw)
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/،|,/g, '.')
    .replace(/[×*✕]/g, 'x')
    .trim();
};


export const getDefaultItemHeight = (type: string): number | undefined => {
  switch (type) {
    case 'trees':
    case 'tree_large':
    case 'cypress_trees':
    case 'tree_small':
      return 4;
    case 'fruit_trees':
    case 'fruit_productive':
    case 'livestock':
    case 'poultry':
    case 'guard_house':
      return 3;
    case 'horse_stable':
      return 3.5;
    case 'maintenance_room':
      return 4.5;
    case 'cistern':
      return 1;
    case 'water_tank':
    case 'greenhouse':
    case 'bird_garden':
    case 'storage':
    case 'main_residence':
      return 6;
    case 'shade_trees':
      return 8;
    default:
      return undefined;
  }
};

export const TREE_ROOM_TYPES = new Set<string>([
  'trees',
  'tree_large',
  'tree_small',
  'cypress_trees',
  'shade_trees',
  'fruit_trees',
  'fruit_productive',
]);

export const BATHROOM_ROOM_TYPES = new Set<string>(['sdb']);

export const BEDROOM_ROOM_TYPES = new Set<string>(['chambre']);

export const RESIDENTIAL_USER_ROOM_TYPES = new Set<string>([
  'salon',
  'chambre',
  'cuisine',
  'salle_manger',
  'bureau',
  'bibliotheque',
  'salle_jeux',
  'salle_sport',
  'buanderie',
  'prayer_room',
  'couloir',
  'escalier',
]);

export const isLinearTreeType = (type: string): boolean =>
  type === 'cypress_trees' || type === 'tree_small';

/**
 * Compute total area occupied by trees when clear edge-to-edge spacing between trees equals the tree's diameter (D = max(w, l)).
 * - Linear row trees (cypress / small border trees): (N * w + (N - 1) * D) * l
 * - 2D orchard grid trees (olive, fruit, large trees): cols = ceil(sqrt(N)), spacing = D between columns & rows
 */
export const computeTreeOccupiedArea = (
  type: string,
  width: number,
  length: number,
  count: number
): number => {
  if (count <= 0 || width <= 0 || length <= 0) return 0;
  const diameter = Math.max(width, length);
  if (count === 1) return width * length;

  if (isLinearTreeType(type)) {
    const occupiedLen = count * width + (count - 1) * diameter;
    return occupiedLen * length;
  }

  const cols = Math.ceil(Math.sqrt(count));
  const fullRows = Math.floor(count / cols);
  const rem = count % cols;
  const fullGridW = cols * width + Math.max(0, cols - 1) * diameter;
  const fullRowsL = fullRows > 0 ? fullRows * length + Math.max(0, fullRows - 1) * diameter : 0;
  let area = fullGridW * fullRowsL;

  if (rem > 0) {
    const remW = rem * width + Math.max(0, rem - 1) * diameter;
    const remL = fullRows > 0 ? length + diameter : length;
    area += remW * remL;
  }
  return area;
};

export interface ParsedBasketItemMetrics {
  width: number;
  length: number;
  height?: number;
  count: number;
  unitArea: number;
  totalArea: number;
  canopyTotalArea: number;
  spacingMeters: number;
  spacingGapArea: number;
  isTree: boolean;
  dimLabel: string;
}

export const parseBasketItemMetrics = (room: Partial<Room> | undefined | null): ParsedBasketItemMetrics => {
  const typeStr = String(room?.type || '');
  const isTree = TREE_ROOM_TYPES.has(typeStr);
  const normalizedDim = normalizeNumericText(room?.dimensions || '4x4').toLowerCase();
  const parts = normalizedDim.split('x').map(p => p.trim());
  const parsedW = parseFloat(parts[0] || '');
  const width = Number.isFinite(parsedW) && parsedW >= 0 ? parsedW : 4;
  const parsedL = parts.length > 1 ? parseFloat(parts[1] || '') : width;
  const length = Number.isFinite(parsedL) && parsedL >= 0 ? parsedL : width;
  const parsedH = parts.length > 2 ? parseFloat(parts[2] || '') : NaN;
  const fallbackH = getDefaultItemHeight(typeStr);
  const height = Number.isFinite(parsedH) && parsedH > 0 ? parsedH : fallbackH;

  const rawCountStr = normalizeNumericText(room?.count ?? 1);
  const parsedCount = parseInt(rawCountStr, 10);
  const count = Number.isFinite(parsedCount) && parsedCount >= 0 ? parsedCount : 1;

  const unitArea = width * length;
  const canopyTotalArea = unitArea * count;
  const spacingMeters = isTree ? Math.max(width, length) : 0;
  const totalArea = isTree
    ? computeTreeOccupiedArea(typeStr, width, length, count)
    : canopyTotalArea;
  const spacingGapArea = Math.max(0, totalArea - canopyTotalArea);
  const dimLabel = height !== undefined ? `${width}×${length}×${height}م` : `${width}×${length}م`;

  return {
    width,
    length,
    height,
    count,
    unitArea,
    totalArea,
    canopyTotalArea,
    spacingMeters,
    spacingGapArea,
    isTree,
    dimLabel,
  };
};

export interface TreeTypeBucket {
  type: string;
  count: number;
  width: number;
  length: number;
  height: number;
  spacingMeters: number;
  occupiedArea: number;
}

export interface RoomTypeBucket {
  type: string;
  count: number;
  totalArea: number;
}

export interface FarmFacilityBucket {
  type: string;
  count: number;
  width: number;
  length: number;
  height?: number;
  totalArea: number;
}

export interface BasketTreeAndElementSummary {
  totalElementRows: number;
  totalElementUnits: number;
  totalResidentialRoomsCount: number;
  bedroomsCount: number;
  bathroomsCount: number;
  residentialRoomsArea: number;
  bathroomsArea: number;
  voidsCount: number;
  garageCount: number;
  poolCount: number;
  residentialRoomBuckets: RoomTypeBucket[];
  farmFacilityBuckets: FarmFacilityBucket[];
  totalFarmFacilityCount: number;
  totalFarmFacilitiesArea: number;
  totalFarmConsumedArea: number;
  totalTreesCount: number;
  totalTreesOccupiedArea: number;
  oliveTreesCount: number;
  largeTreesCount: number;
  cypressTreesCount: number;
  shadeTreesCount: number;
  fruitTreesCount: number;
  treeBuckets: TreeTypeBucket[];
}

export const summarizeBasketItems = (rooms: Room[]): BasketTreeAndElementSummary => {
  let totalElementUnits = 0;
  let totalResidentialRoomsCount = 0;
  let bedroomsCount = 0;
  let bathroomsCount = 0;
  let residentialRoomsArea = 0;
  let bathroomsArea = 0;
  let voidsCount = 0;
  let garageCount = 0;
  let poolCount = 0;
  let totalFarmFacilityCount = 0;
  let totalFarmFacilitiesArea = 0;
  let oliveTreesCount = 0;
  let largeTreesCount = 0;
  let cypressTreesCount = 0;
  let shadeTreesCount = 0;
  let fruitTreesCount = 0;
  const bucketMap = new Map<string, TreeTypeBucket>();
  const roomBucketMap = new Map<string, RoomTypeBucket>();
  const farmBucketMap = new Map<string, FarmFacilityBucket>();

  for (const r of rooms || []) {
    const m = parseBasketItemMetrics(r);
    const effectiveCount = Math.max(0, m.count);
    totalElementUnits += effectiveCount;

    if (r.type === 'vide') {
      voidsCount += effectiveCount;
    } else if (r.type === 'garage') {
      garageCount += effectiveCount;
    } else if (r.type === 'pool') {
      poolCount += effectiveCount;
    }

    if (BATHROOM_ROOM_TYPES.has(r.type)) {
      bathroomsCount += effectiveCount;
      bathroomsArea += m.totalArea;
      const prevRoom = roomBucketMap.get(r.type);
      if (prevRoom) {
        prevRoom.count += effectiveCount;
        prevRoom.totalArea += m.totalArea;
      } else if (effectiveCount > 0) {
        roomBucketMap.set(r.type, { type: r.type, count: effectiveCount, totalArea: m.totalArea });
      }
    } else if (RESIDENTIAL_USER_ROOM_TYPES.has(r.type)) {
      totalResidentialRoomsCount += effectiveCount;
      residentialRoomsArea += m.totalArea;
      if (BEDROOM_ROOM_TYPES.has(r.type)) {
        bedroomsCount += effectiveCount;
      }
      const prevRoom = roomBucketMap.get(r.type);
      if (prevRoom) {
        prevRoom.count += effectiveCount;
        prevRoom.totalArea += m.totalArea;
      } else if (effectiveCount > 0) {
        roomBucketMap.set(r.type, { type: r.type, count: effectiveCount, totalArea: m.totalArea });
      }
    }

    if (!TREE_ROOM_TYPES.has(r.type)) {
      if (effectiveCount > 0 && !RESIDENTIAL_USER_ROOM_TYPES.has(r.type) && !BATHROOM_ROOM_TYPES.has(r.type)) {
        totalFarmFacilityCount += effectiveCount;
        totalFarmFacilitiesArea += m.totalArea;
        const prevFarm = farmBucketMap.get(r.type);
        const hVal = m.height ?? getDefaultItemHeight(r.type);
        if (prevFarm) {
          prevFarm.count += effectiveCount;
          prevFarm.totalArea += m.totalArea;
          prevFarm.width = m.width;
          prevFarm.length = m.length;
          if (hVal !== undefined) prevFarm.height = hVal;
        } else {
          farmBucketMap.set(r.type, {
            type: r.type,
            count: effectiveCount,
            width: m.width,
            length: m.length,
            height: hVal,
            totalArea: m.totalArea,
          });
        }
      }
      continue;
    }

    if (r.type === 'trees') oliveTreesCount += effectiveCount;
    else if (r.type === 'tree_large') largeTreesCount += effectiveCount;
    else if (r.type === 'cypress_trees' || r.type === 'tree_small') cypressTreesCount += effectiveCount;
    else if (r.type === 'shade_trees') shadeTreesCount += effectiveCount;
    else if (r.type === 'fruit_trees' || r.type === 'fruit_productive') fruitTreesCount += effectiveCount;

    const prev = bucketMap.get(r.type);
    const hVal = m.height ?? getDefaultItemHeight(r.type) ?? 4;
    if (prev) {
      prev.count += effectiveCount;
      prev.width = m.width;
      prev.length = m.length;
      prev.height = hVal;
      prev.spacingMeters = Math.max(m.width, m.length);
      prev.occupiedArea = computeTreeOccupiedArea(r.type, m.width, m.length, prev.count);
    } else {
      bucketMap.set(r.type, {
        type: r.type,
        count: effectiveCount,
        width: m.width,
        length: m.length,
        height: hVal,
        spacingMeters: Math.max(m.width, m.length),
        occupiedArea: m.totalArea,
      });
    }
  }

  const treeBuckets = Array.from(bucketMap.values());
  const residentialRoomBuckets = Array.from(roomBucketMap.values());
  const farmFacilityBuckets = Array.from(farmBucketMap.values());
  const totalTreesOccupiedArea = treeBuckets.reduce((acc, b) => acc + b.occupiedArea, 0);

  return {
    totalElementRows: (rooms || []).length,
    totalElementUnits,
    totalResidentialRoomsCount,
    bedroomsCount,
    bathroomsCount,
    residentialRoomsArea,
    bathroomsArea,
    voidsCount,
    garageCount,
    poolCount,
    residentialRoomBuckets,
    farmFacilityBuckets,
    totalFarmFacilityCount,
    totalFarmFacilitiesArea,
    totalFarmConsumedArea: totalFarmFacilitiesArea + totalTreesOccupiedArea,
    totalTreesCount: oliveTreesCount + largeTreesCount + cypressTreesCount + shadeTreesCount + fruitTreesCount,
    totalTreesOccupiedArea,
    oliveTreesCount,
    largeTreesCount,
    cypressTreesCount,
    shadeTreesCount,
    fruitTreesCount,
    treeBuckets,
  };
};

/**
 * Mandatory Basket Inclusion Equation (معادلة قدسية وإلزامية وجود كل مكون من السلة):
 * ∀ item ∈ UserBasket :
 *   (RenderCount(item) === item.count)
 *   ∧ (RenderDims(item) === item.W × item.L × item.H)
 *   ∧ (RenderSpecs(item) === ApprovedSpecs(item))
 * Omitting or forgetting even ONE unit of any component added by the user to the basket is an automatic program failure.
 */
export const MANDATORY_BASKET_INCLUSION_EQUATION = {
  COUNT_RULE_AR: 'العدد في السلة = العدد في المسقط',
  COUNT_RULE_EN: 'Count in Basket = Count in Floor Plan',
  FORMULA_SYMBOLIC:
    '∀ item ∈ UserBasket : (RenderCount(item) === item.count) ∧ (RenderDims(item) === item.W×item.L×item.H) ∧ (RenderSpecs(item) === ApprovedSpecs(item))',
  FORMULA_AR:
    'العدد في السلة = العدد في المسقط — لكل مكون أضافه المستخدم إلى السلة => يجب قسراً وجوده في المسقط الرأسي بنفس (العدد الدقيق + الطول + العرض + الارتفاع + المواصفات المعتمدة) بنسبة 100%؛ نسيان أو إسقاط أو دمج أو مضاعفة أي عنصر ولو وحدة واحدة يُعد فشلاً تلقائياً للبرنامج.',
  ZERO_OMISSION_STRICT: true,
  ZERO_SUBSTITUTION_STRICT: true,
  AUTOMATIC_FAILURE_ON_MISSING_ITEM: true,
} as const;

export interface CourtyardPositionReading {
  index: number;
  roomId: string;
  count: number;
  positionId: ConstitutionalVoidId;
  kind: 'corner' | 'edge' | 'center';
  shape: 'L' | 'U' | 'Courtyard';
  isExactCenter: boolean;
  wMeters: number;
  lMeters: number;
  x1Pct: number;
  y1Pct: number;
  x2Pct: number;
  y2Pct: number;
  plotX1Pct: number;
  plotY1Pct: number;
  plotX2Pct: number;
  plotY2Pct: number;
  fromNorthM: number;
  fromSouthM: number;
  fromWestM: number;
  fromEastM: number;
  deletedSides: Array<'n' | 's' | 'e' | 'w'>;
  glazedSides: Array<'n' | 's' | 'e' | 'w'>;
  labelAr: string;
  labelEn: string;
  ruleAr: string;
  ruleEn: string;
}

/**
 * Deterministic reader that extracts the exact user-chosen residential internal/external
 * courtyard position(s) relative to both the building mass AND the full fenced plot.
 */
export const buildResidentialCourtyardReadings = (
  rooms: Room[],
  blockWidth: number,
  blockLength: number,
  fenceWidth?: number,
  fenceLength?: number,
  offW = 0,
  offN = 0
): CourtyardPositionReading[] => {
  const safeBW = Math.max(1, blockWidth || 12);
  const safeBL = Math.max(1, blockLength || 12);
  const safeFW = Math.max(1, fenceWidth || safeBW);
  const safeFL = Math.max(1, fenceLength || safeBL);
  const voidRooms = (rooms || []).filter(r => r.type === 'vide' && parseBasketItemMetrics(r).count > 0);

  return voidRooms.map((vr, idx) => {
    const vc = classifyStrictVoidGeometry(vr, safeBW, safeBL);
    const x1Pct = vc.xPct;
    const y1Pct = vc.yPct;
    const x2Pct = Math.min(100, x1Pct + vc.wPct);
    const y2Pct = Math.min(100, y1Pct + vc.hPct);
    const fromWestM = (x1Pct / 100) * safeBW;
    const fromNorthM = (y1Pct / 100) * safeBL;
    const fromEastM = Math.max(0, ((100 - x2Pct) / 100) * safeBW);
    const fromSouthM = Math.max(0, ((100 - y2Pct) / 100) * safeBL);
    const plotX1Pct = Math.max(0, Math.min(100, ((offW + fromWestM) / safeFW) * 100));
    const plotY1Pct = Math.max(0, Math.min(100, ((offN + fromNorthM) / safeFL) * 100));
    const plotX2Pct = Math.max(0, Math.min(100, ((offW + fromWestM + vc.widthMeters) / safeFW) * 100));
    const plotY2Pct = Math.max(0, Math.min(100, ((offN + fromNorthM + vc.lengthMeters) / safeFL) * 100));
    const xCenterPct = x1Pct + vc.wPct / 2;
    const yCenterPct = y1Pct + vc.hPct / 2;
    const isExactCenter =
      vc.kind === 'center' && Math.abs(xCenterPct - 50) <= 5 && Math.abs(yCenterPct - 50) <= 5;

    return {
      index: idx + 1,
      roomId: vr.id,
      count: vc.count,
      positionId: vc.positionId,
      kind: vc.kind,
      shape: vc.shape,
      isExactCenter,
      wMeters: vc.widthMeters,
      lMeters: vc.lengthMeters,
      x1Pct: Math.round(x1Pct * 10) / 10,
      y1Pct: Math.round(y1Pct * 10) / 10,
      x2Pct: Math.round(x2Pct * 10) / 10,
      y2Pct: Math.round(y2Pct * 10) / 10,
      plotX1Pct: Math.round(plotX1Pct * 10) / 10,
      plotY1Pct: Math.round(plotY1Pct * 10) / 10,
      plotX2Pct: Math.round(plotX2Pct * 10) / 10,
      plotY2Pct: Math.round(plotY2Pct * 10) / 10,
      fromNorthM: Math.round(fromNorthM * 10) / 10,
      fromSouthM: Math.round(fromSouthM * 10) / 10,
      fromWestM: Math.round(fromWestM * 10) / 10,
      fromEastM: Math.round(fromEastM * 10) / 10,
      deletedSides: vc.deletedSides,
      glazedSides: vc.glazedSides,
      labelAr: vc.labelAr,
      labelEn: vc.labelEn,
      ruleAr: vc.ruleAr,
      ruleEn: vc.ruleEn,
    };
  });
};

export interface BasketCountLockEntry {
  type: string;
  basketCount: number;
  width: number;
  length: number;
  height?: number;
  dims: string;
}

export interface BasketCountLockTable {
  ruleAr: string;
  ruleEn: string;
  totalRows: number;
  totalUnits: number;
  items: BasketCountLockEntry[];
}

export const buildBasketCountLockTable = (rooms: Room[]): BasketCountLockTable => {
  const byType = new Map<string, BasketCountLockEntry>();
  let totalUnits = 0;

  for (const r of rooms || []) {
    const m = parseBasketItemMetrics(r);
    const cnt = Math.max(0, m.count);
    if (cnt <= 0) continue;
    totalUnits += cnt;
    const hVal = m.height ?? getDefaultItemHeight(r.type);
    const dims = `${m.width}×${m.length}${hVal !== undefined ? `×${hVal}` : ''}م`;
    const prev = byType.get(r.type);
    if (prev) {
      prev.basketCount += cnt;
      prev.width = m.width;
      prev.length = m.length;
      if (hVal !== undefined) prev.height = hVal;
      prev.dims = dims;
    } else {
      byType.set(r.type, {
        type: r.type,
        basketCount: cnt,
        width: m.width,
        length: m.length,
        height: hVal,
        dims,
      });
    }
  }

  return {
    ruleAr: MANDATORY_BASKET_INCLUSION_EQUATION.COUNT_RULE_AR,
    ruleEn: MANDATORY_BASKET_INCLUSION_EQUATION.COUNT_RULE_EN,
    totalRows: (rooms || []).length,
    totalUnits,
    items: Array.from(byType.values()),
  };
};

export interface BasketParityAuditResult {
  passed: boolean;
  expectedRows: number;
  expectedTotalUnits: number;
  renderedTotalUnits: number;
  missingItems: Array<{
    type: string;
    expectedCount: number;
    renderedCount: number;
    expectedDims: string;
    reason: 'missing' | 'undercount' | 'overcount';
  }>;
}

export const auditBasketParity = (
  basketRooms: Room[],
  renderedCountsByType: Record<string, number>
): BasketParityAuditResult => {
  const expectedByType = new Map<string, { count: number; dims: string }>();
  let expectedTotalUnits = 0;

  for (const r of basketRooms || []) {
    const m = parseBasketItemMetrics(r);
    const cnt = Math.max(0, m.count);
    expectedTotalUnits += cnt;
    const hVal = m.height ?? getDefaultItemHeight(r.type);
    const dims = `${m.width}×${m.length}${hVal !== undefined ? `×${hVal}` : ''}م`;
    const prev = expectedByType.get(r.type);
    if (prev) {
      prev.count += cnt;
      prev.dims = dims;
    } else if (cnt > 0) {
      expectedByType.set(r.type, { count: cnt, dims });
    }
  }

  const missingItems: BasketParityAuditResult['missingItems'] = [];
  let renderedTotalUnits = 0;

  for (const [type, expected] of expectedByType.entries()) {
    const rendered = Math.max(0, renderedCountsByType[type] ?? 0);
    renderedTotalUnits += rendered;
    if (rendered === 0) {
      missingItems.push({
        type,
        expectedCount: expected.count,
        renderedCount: 0,
        expectedDims: expected.dims,
        reason: 'missing',
      });
    } else if (rendered < expected.count) {
      missingItems.push({
        type,
        expectedCount: expected.count,
        renderedCount: rendered,
        expectedDims: expected.dims,
        reason: 'undercount',
      });
    } else if (rendered > expected.count) {
      missingItems.push({
        type,
        expectedCount: expected.count,
        renderedCount: rendered,
        expectedDims: expected.dims,
        reason: 'overcount',
      });
    }
  }

  return {
    passed: missingItems.length === 0 && renderedTotalUnits === expectedTotalUnits,
    expectedRows: (basketRooms || []).length,
    expectedTotalUnits,
    renderedTotalUnits,
    missingItems,
  };
};


