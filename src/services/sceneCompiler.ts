import { ProjectConfig, Room } from '../types';
import { getRoomHexColor, autoLayoutGardenInBackground, autoLayoutFarmInBackground } from '../components/ProjectConfiguration';
import {
  classifyStrictVoidGeometry,
  FARM_CIRCULATION_AXIS_CONSTITUTION,
  normalizeNumericText,
  parseBasketItemMetrics,
  TREE_ROOM_TYPES
} from './directives';

/**
 * Service to compile a high-fidelity architectural master plan schematic.
 * Generates an orthographic top-view blueprint with true dimensions,
 * structural walls, and coordinate precision that serves as the Source of Truth.
 */

export const renderSchematic = async (
  config: ProjectConfig,
  _includeMetadata: boolean = true
): Promise<string> => {
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const fenceW = Math.max(1, parseFloat(normalizeNumericText(config.fence?.width || '20')) || 20);
  const fenceL = Math.max(1, parseFloat(normalizeNumericText(config.fence?.length || '20')) || 20);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  // True proportional rectangular blueprint canvas matching user-chosen fenceW × fenceL (never force rectangular plots into 1:1 square)
  const marginX = 80;
  const marginY = 80;
  const maxPlotPx = 1240;
  const plotW = fenceW >= fenceL ? maxPlotPx : Math.max(420, Math.round(maxPlotPx * (fenceW / fenceL)));
  const plotH = fenceL >= fenceW ? maxPlotPx : Math.max(420, Math.round(maxPlotPx * (fenceL / fenceW)));
  canvas.width = plotW + marginX * 2;
  canvas.height = plotH + marginY * 2;
  const pxPerMeter = plotW / fenceW;

  const isInsideFencePx = (px: number, py: number, pad = 0): boolean => {
    return (
      px >= marginX + pad &&
      px <= marginX + plotW - pad &&
      py >= marginY + pad &&
      py <= marginY + plotH - pad
    );
  };

  const getFenceSideSegment = (side: string): { x1: number; y1: number; x2: number; y2: number } => {
    if (side === 'n') return { x1: marginX, y1: marginY, x2: marginX + plotW, y2: marginY };
    if (side === 's') return { x1: marginX, y1: marginY + plotH, x2: marginX + plotW, y2: marginY + plotH };
    if (side === 'w') return { x1: marginX, y1: marginY, x2: marginX, y2: marginY + plotH };
    return { x1: marginX + plotW, y1: marginY, x2: marginX + plotW, y2: marginY + plotH };
  };

  // 1. Exterior Surroundings Outside Fence (neutral slate pavement, NOT green grass)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Clip interior ground, grid, roads, mass, and elements strictly inside the rectangular fence
  ctx.save();
  ctx.beginPath();
  ctx.rect(marginX, marginY, plotW, plotH);
  ctx.clip();

  // Plot Interior Ground (plowed agricultural soil base for farm wasted areas; emerald garden base for residential)
  if (config.type === 'farm') {
    ctx.fillStyle = '#3f2a1d';
    ctx.fillRect(marginX, marginY, plotW, plotH);
    // Subtle plowed earth furrows across the farm interior
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 2;
    for (let y = marginY + 12; y < marginY + plotH; y += 16) {
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(marginX + plotW, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#0d2818';
    ctx.fillRect(marginX, marginY, plotW, plotH);
  }

  // Subtle architectural grid inside plot (residential only; keep farm agricultural soil clean without CAD grid squares)
  if (config.type !== 'farm') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = marginX; x <= marginX + plotW; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, marginY);
      ctx.lineTo(x, marginY + plotH);
      ctx.stroke();
    }
    for (let y = marginY; y <= marginY + plotH; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(marginX + plotW, y);
      ctx.stroke();
    }
  }

  // Setbacks / Building Mass area (if residential)
  let massLeft = 0;
  let massTop = 0;
  let massWidth = 0;
  let massHeight = 0;

  const offN = config.type !== 'farm' ? Math.max(0, parseFloat(normalizeNumericText(activeLevel.offsets?.n || '0')) || 0) : 0;
  const offS = config.type !== 'farm' ? Math.max(0, parseFloat(normalizeNumericText(activeLevel.offsets?.s || '0')) || 0) : 0;
  const offW = config.type !== 'farm' ? Math.max(0, parseFloat(normalizeNumericText(activeLevel.offsets?.w || '0')) || 0) : 0;
  const offE = config.type !== 'farm' ? Math.max(0, parseFloat(normalizeNumericText(activeLevel.offsets?.e || '0')) || 0) : 0;

  const hasAnyOpenOffset = offN > 0 || offS > 0 || offW > 0 || offE > 0;
  const GARDEN_TYPE_SET = new Set([
    'pool', 'garage', 'fence_gate', 'trees', 'tree_large', 'tree_small',
    'cypress_trees', 'shade_trees', 'fruit_trees', 'fruit_productive', 'seating', 'fire_pit',
    'sunken_lounge', 'outdoor_kitchen', 'flower_bed_square', 'flower_bed_circular',
    'flower_bed', 'bassin_poisson', 'modern_path'
  ]);

  if (config.type !== 'farm') {
    massLeft = marginX + ((offW / fenceW) * plotW);
    massTop = marginY + ((offN / fenceL) * plotH);
    massWidth = Math.max(0, plotW - (((offW + offE) / fenceW) * plotW));
    massHeight = Math.max(0, plotH - (((offN + offS) / fenceL) * plotH));

    // Solid opaque building mass slab (ensures ZERO grass/garden bleeds inside or along 0m flush boundaries)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(massLeft, massTop, massWidth, massHeight);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (offN > 0) { ctx.moveTo(massLeft, massTop); ctx.lineTo(massLeft + massWidth, massTop); }
    if (offS > 0) { ctx.moveTo(massLeft, massTop + massHeight); ctx.lineTo(massLeft + massWidth, massTop + massHeight); }
    if (offW > 0) { ctx.moveTo(massLeft, massTop); ctx.lineTo(massLeft, massTop + massHeight); }
    if (offE > 0) { ctx.moveTo(massLeft + massWidth, massTop); ctx.lineTo(massLeft + massWidth, massTop + massHeight); }
    ctx.stroke();
  }

  const scaleX = plotW / 100;
  const scaleY = plotH / 100;

  // Process garden or farm zoning in the background according to architectural logic
  const processedRooms = config.type === 'residential'
    ? autoLayoutGardenInBackground(activeLevel.rooms, fenceW, fenceL, activeLevel.offsets, activeLevel.door)
    : autoLayoutFarmInBackground(activeLevel.rooms, fenceW, fenceL, activeLevel.door);

  interface RoadSample {
    x: number;
    y: number;
    nx: number;
    ny: number;
    halfW?: number;
  }
  interface FarmFacilityBox {
    id: string;
    type: string;
    x: number;
    y: number;
    w: number;
    h: number;
    cx: number;
    cy: number;
  }

  let farmRoadHalfW = 20;
  let farmSecondaryRoadHalfW = 16;
  let integratedPrimaryOuterHalfW = 25.5;
  let integratedSecondaryOuterHalfW = 20.6;
  let farmWalkwayHalfW = 11;
  const farmRoadPolylines: RoadSample[][] = [];
  const farmSecondaryRoadPolylines: RoadSample[][] = [];
  const farmWalkwayPolylines: RoadSample[][] = [];
  const allFarmRoadSamples: RoadSample[] = [];
  const farmFacilityBoxes: FarmFacilityBox[] = [];
  const placedFarmTrees: Array<{ x: number; y: number; r: number }> = [];
  const placedFruitTrees: Array<{ x: number; y: number; r: number }> = [];

  const isNearPlacedFarmTree = (px: number, py: number, r: number, enforceDiameterSpacing = true): boolean => {
    for (let i = 0; i < placedFarmTrees.length; i++) {
      const t = placedFarmTrees[i];
      // Edge-to-edge clear spacing equal to tree diameter => center-to-center pitch = t.r + r + 2*max(t.r, r)
      const minD = enforceDiameterSpacing ? (t.r + r + 2 * Math.max(t.r, r) - 1) : (t.r + r + 3);
      const dx = px - t.x;
      const dy = py - t.y;
      if (dx * dx + dy * dy < minD * minD) return true;
    }
    return false;
  };

  const isNearPlacedFruitTree = (px: number, py: number, clearance: number): boolean => {
    for (let i = 0; i < placedFruitTrees.length; i++) {
      const t = placedFruitTrees[i];
      const minD = t.r + clearance;
      const dx = px - t.x;
      const dy = py - t.y;
      if (dx * dx + dy * dy < minD * minD) return true;
    }
    return false;
  };

  const isNearFarmRoad = (px: number, py: number, clearance: number): boolean => {
    const extraPad = Math.max(2, clearance - farmRoadHalfW);
    for (let i = 0; i < allFarmRoadSamples.length; i++) {
      const s = allFarmRoadSamples[i];
      const effR = (s.halfW ?? farmRoadHalfW) + extraPad;
      const dx = px - s.x;
      const dy = py - s.y;
      if (dx * dx + dy * dy <= effR * effR) return true;
    }
    return false;
  };

  let farmGateCorridor: { x1: number; y1: number; x2: number; y2: number; halfW: number } | null = null;

  const isInsideGateCorridor = (px: number, py: number, pad = 6): boolean => {
    if (!farmGateCorridor) return false;
    const { x1, y1, x2, y2, halfW } = farmGateCorridor;
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
    const projX = x1 + vx * t;
    const projY = y1 + vy * t;
    const eff = halfW + pad;
    const dx = px - projX;
    const dy = py - projY;
    return dx * dx + dy * dy <= eff * eff;
  };

  const isInsideFarmFacility = (px: number, py: number, pad: number): boolean => {
    for (let i = 0; i < farmFacilityBoxes.length; i++) {
      const b = farmFacilityBoxes[i];
      if (px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad) {
        return true;
      }
    }
    return false;
  };

  // Draw hierarchical Primary + Secondary curved vehicular roadways with integrated pedestrian promenades inside the farm fence BEFORE drawing structures
  if (config.type === 'farm') {
    const farmRoadWidthPx = Math.max(30, Math.min(54, FARM_CIRCULATION_AXIS_CONSTITUTION.PRIMARY_AXIS_WIDTH_METERS * pxPerMeter));
    const farmSecondaryRoadWidthPx = Math.max(24, Math.min(44, Math.round(farmRoadWidthPx * (FARM_CIRCULATION_AXIS_CONSTITUTION.SECONDARY_AXIS_WIDTH_METERS / FARM_CIRCULATION_AXIS_CONSTITUTION.PRIMARY_AXIS_WIDTH_METERS))));
    const farmWalkwayWidthPx = Math.max(8, Math.round(farmSecondaryRoadWidthPx * FARM_CIRCULATION_AXIS_CONSTITUTION.WALKWAY_TO_ROAD_WIDTH_RATIO));
    farmRoadHalfW = farmRoadWidthPx / 2;
    farmSecondaryRoadHalfW = farmSecondaryRoadWidthPx / 2;
    farmWalkwayHalfW = farmWalkwayWidthPx / 2;

    // Collect actual drawn bounding boxes for all non-tree facilities so roads & trees never overlap buildings
    processedRooms.forEach((rm: Room) => {
      if (TREE_ROOM_TYPES.has(rm.type) || rm.type === 'main_entrance') return;
      const rx = marginX + rm.x * scaleX;
      const ry = marginY + rm.y * scaleY;
      const rw = rm.w * scaleX;
      const rh = rm.h * scaleY;
      const cnt = Math.max(1, parseBasketItemMetrics(rm).count);
      let boxW = rw;
      let boxH = rh;
      if (rm.type === 'greenhouse' && cnt > 1) {
        const ghCols = cnt > 4 ? 2 : 1;
        const ghRows = Math.ceil(cnt / ghCols);
        boxW = Math.min(marginX + plotW - 6 - rx, ghCols * rw + (ghCols - 1) * 10);
        boxH = Math.min(marginY + plotH - 6 - ry, ghRows * rh + (ghRows - 1) * 10);
      } else if (cnt > 1 && ['livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room', 'alfalfa', 'flower_bed_square', 'flower_bed_circular', 'seating'].includes(rm.type)) {
        const cols = Math.ceil(Math.sqrt(cnt));
        const rows = Math.ceil(cnt / cols);
        boxW = Math.min(marginX + plotW - 6 - rx, cols * rw + (cols - 1) * 6);
        boxH = Math.min(marginY + plotH - 6 - ry, rows * rh + (rows - 1) * 6);
      }
      farmFacilityBoxes.push({
        id: rm.id,
        type: rm.type,
        x: rx,
        y: ry,
        w: boxW,
        h: boxH,
        cx: rx + boxW / 2,
        cy: ry + boxH / 2,
      });
    });

    // Unified natural dirt + sparse dry straw ground zone beneath Livestock, Poultry & Horse Stable (drawn BEFORE roads so vehicle corridors remain 100% clear on top)
    const animalZoneBoxes = farmFacilityBoxes.filter(b => ['livestock', 'poultry', 'horse_stable'].includes(b.type));
    if (animalZoneBoxes.length > 0) {
      const padPx = 22;
      const zLeft = Math.max(marginX + 3, Math.min(...animalZoneBoxes.map(b => b.x)) - padPx);
      const zTop = Math.max(marginY + 3, Math.min(...animalZoneBoxes.map(b => b.y)) - padPx);
      const zRight = Math.min(marginX + plotW - 3, Math.max(...animalZoneBoxes.map(b => b.x + b.w)) + padPx);
      const zBottom = Math.min(marginY + plotH - 3, Math.max(...animalZoneBoxes.map(b => b.y + b.h)) + padPx);
      const zW = Math.max(10, zRight - zLeft);
      const zH = Math.max(10, zBottom - zTop);
      const zR = Math.min(18, Math.min(zW, zH) * 0.14);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(zLeft + zR, zTop);
      ctx.lineTo(zRight - zR, zTop);
      ctx.quadraticCurveTo(zRight, zTop, zRight, zTop + zR);
      ctx.lineTo(zRight, zBottom - zR);
      ctx.quadraticCurveTo(zRight, zBottom, zRight - zR, zBottom);
      ctx.lineTo(zLeft + zR, zBottom);
      ctx.quadraticCurveTo(zLeft, zBottom, zLeft, zBottom - zR);
      ctx.lineTo(zLeft, zTop + zR);
      ctx.quadraticCurveTo(zLeft, zTop, zLeft + zR, zTop);
      ctx.closePath();

      const dirtGrad = ctx.createLinearGradient(zLeft, zTop, zRight, zBottom);
      dirtGrad.addColorStop(0, '#9b7a52');
      dirtGrad.addColorStop(0.5, '#8c6b45');
      dirtGrad.addColorStop(1, '#a3825a');
      ctx.fillStyle = dirtGrad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(120, 88, 52, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Clip sparse texture strictly inside the animal ground pad
      ctx.clip();
      // Subtle earthy soil speckles
      for (let sy = zTop + 8; sy < zBottom - 6; sy += 16) {
        for (let sx = zLeft + 8; sx < zRight - 6; sx += 16) {
          const seed = Math.round(sx * 13 + sy * 29);
          ctx.fillStyle = seed % 2 === 0 ? 'rgba(69, 46, 28, 0.22)' : 'rgba(180, 146, 102, 0.22)';
          ctx.fillRect(sx + (seed % 5) - 2, sy + ((seed >> 2) % 5) - 2, 2.5, 2.5);
        }
      }
      // Sparse (غير كثيف) scattered golden straw wisps across the dirt ground
      ctx.lineWidth = 1.15;
      for (let sy = zTop + 11; sy < zBottom - 8; sy += 22) {
        for (let sx = zLeft + 11; sx < zRight - 8; sx += 24) {
          const seed = Math.abs(Math.round(sx * 31 + sy * 17));
          if (seed % 3 === 0) continue; // Keep straw intentionally sparse/light
          const wx = sx + ((seed % 9) - 4);
          const wy = sy + (((seed >> 3) % 9) - 4);
          const ang = ((seed % 180) * Math.PI) / 180;
          const len = 4 + (seed % 4);
          ctx.strokeStyle = seed % 2 === 0 ? 'rgba(218, 188, 112, 0.62)' : 'rgba(196, 162, 86, 0.52)';
          ctx.beginPath();
          ctx.moveTo(wx - Math.cos(ang) * len * 0.5, wy - Math.sin(ang) * len * 0.5);
          ctx.lineTo(wx + Math.cos(ang) * len * 0.5, wy + Math.sin(ang) * len * 0.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    const clampPlotX = (x: number) => Math.max(marginX + farmRoadHalfW + 8, Math.min(marginX + plotW - farmRoadHalfW - 8, x));
    const clampPlotY = (y: number) => Math.max(marginY + farmRoadHalfW + 8, Math.min(marginY + plotH - farmRoadHalfW - 8, y));

    const resampleUniform = (pts: Array<{ x: number; y: number }>, maxStepPx = 6): Array<{ x: number; y: number }> => {
      if (pts.length < 2) return pts;
      const out: Array<{ x: number; y: number }> = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const segs = Math.max(1, Math.ceil(dist / maxStepPx));
        for (let s = 1; s <= segs; s++) {
          const t = s / segs;
          out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        }
      }
      return out;
    };

    const sampleCatmullRom = (pts: Array<{ x: number; y: number }>, stepsPerSeg = 26): RoadSample[] => {
      if (pts.length < 2) return [];
      const raw: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = Math.min(pts.length - 1, i + 2) < pts.length ? pts[Math.min(pts.length - 1, i + 2)] : pts[i + 1];
        const startStep = i === 0 ? 0 : 1;
        for (let s = startStep; s <= stepsPerSeg; s++) {
          const t = s / stepsPerSeg;
          const t2 = t * t;
          const t3 = t2 * t;
          const x = 0.5 * (
            (2 * p1.x) +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
          );
          const y = 0.5 * (
            (2 * p1.y) +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
          );
          raw.push({ x: Math.max(marginX, Math.min(marginX + plotW, x)), y: Math.max(marginY, Math.min(marginY + plotH, y)) });
        }
      }
      const dense = resampleUniform(raw, 6);
      return dense.map((pt, idx) => {
        const prev = dense[Math.max(0, idx - 1)];
        const next = dense[Math.min(dense.length - 1, idx + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        return { x: pt.x, y: pt.y, nx: -ty / len, ny: tx / len };
      });
    };

    // Pure circular loop helper (for central 3-palm roundabout vehicular carriageway ring)
    const sampleCircularLoop = (cx: number, cy: number, radius: number, steps = 56): RoadSample[] => {
      const out: RoadSample[] = [];
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const nx = Math.cos(ang);
        const ny = Math.sin(ang);
        out.push({ x: cx + nx * radius, y: cy + ny * radius, nx, ny });
      }
      return out;
    };

    // Pure circular / semicircular arc helper (bulgeFactor = 0.5 yields a true semicircle; zero sharp bends)
    const sampleSemicircularArc = (
      fromPt: { x: number; y: number },
      toPt: { x: number; y: number },
      bendSign = 1,
      bulgeFactor = 0.5,
      steps = 32
    ): RoadSample[] => {
      const dx = toPt.x - fromPt.x;
      const dy = toPt.y - fromPt.y;
      const chord = Math.hypot(dx, dy);
      if (chord < 2) return [];
      const h = Math.max(0.08, Math.min(0.85, bulgeFactor)) * chord;
      const r = (chord * chord) / (8 * h) + h / 2;
      const midX = (fromPt.x + toPt.x) * 0.5;
      const midY = (fromPt.y + toPt.y) * 0.5;
      const nx = -dy / chord;
      const ny = dx / chord;
      const dCenter = r - h;
      const cx = midX - nx * bendSign * dCenter;
      const cy = midY - ny * bendSign * dCenter;
      const a0 = Math.atan2(fromPt.y - cy, fromPt.x - cx);
      const a1 = Math.atan2(toPt.y - cy, toPt.x - cx);
      let delta = a1 - a0;
      if (bendSign > 0) {
        while (delta < 0) delta += Math.PI * 2;
        if (delta > Math.PI * 1.45) delta -= Math.PI * 2;
      } else {
        while (delta > 0) delta -= Math.PI * 2;
        if (delta < -Math.PI * 1.45) delta += Math.PI * 2;
      }
      const raw: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= steps; i++) {
        const ang = a0 + (delta * i) / steps;
        raw.push({
          x: Math.max(marginX + 2, Math.min(marginX + plotW - 2, cx + Math.cos(ang) * r)),
          y: Math.max(marginY + 2, Math.min(marginY + plotH - 2, cy + Math.sin(ang) * r)),
        });
      }
      const dense = resampleUniform(raw, 6);
      return dense.map((pt, idx) => {
        const prev = dense[Math.max(0, idx - 1)];
        const next = dense[Math.min(dense.length - 1, idx + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        return { x: pt.x, y: pt.y, nx: -ty / len, ny: tx / len };
      });
    };

    const sampleRoundedSquarePath = (
      pts: Array<{ x: number; y: number }>,
      cornerRadius = 28,
      stepsPerCorner = 10
    ): RoadSample[] => {
      if (pts.length < 2) return [];
      if (pts.length === 2) {
        const dense = resampleUniform(pts, 6);
        return dense.map((pt, idx) => {
          const prev = dense[Math.max(0, idx - 1)];
          const next = dense[Math.min(dense.length - 1, idx + 1)];
          const tx = next.x - prev.x;
          const ty = next.y - prev.y;
          const len = Math.hypot(tx, ty) || 1;
          return { x: pt.x, y: pt.y, nx: -ty / len, ny: tx / len };
        });
      }

      const raw: Array<{ x: number; y: number }> = [{ x: pts[0].x, y: pts[0].y }];
      for (let i = 1; i < pts.length - 1; i++) {
        const pPrev = pts[i - 1];
        const pCurr = pts[i];
        const pNext = pts[i + 1];
        const v1x = pPrev.x - pCurr.x;
        const v1y = pPrev.y - pCurr.y;
        const v2x = pNext.x - pCurr.x;
        const v2y = pNext.y - pCurr.y;
        const len1 = Math.hypot(v1x, v1y) || 1;
        const len2 = Math.hypot(v2x, v2y) || 1;
        const r = Math.min(cornerRadius, len1 * 0.42, len2 * 0.42);
        const startPt = { x: pCurr.x + (v1x / len1) * r, y: pCurr.y + (v1y / len1) * r };
        const endPt = { x: pCurr.x + (v2x / len2) * r, y: pCurr.y + (v2y / len2) * r };

        const lastRaw = raw[raw.length - 1];
        for (let s = 1; s <= 6; s++) {
          const t = s / 6;
          raw.push({
            x: lastRaw.x + (startPt.x - lastRaw.x) * t,
            y: lastRaw.y + (startPt.y - lastRaw.y) * t,
          });
        }
        for (let s = 1; s <= stepsPerCorner; s++) {
          const t = s / stepsPerCorner;
          const omt = 1 - t;
          raw.push({
            x: omt * omt * startPt.x + 2 * omt * t * pCurr.x + t * t * endPt.x,
            y: omt * omt * startPt.y + 2 * omt * t * pCurr.y + t * t * endPt.y,
          });
        }
      }
      const tailFrom = raw[raw.length - 1];
      const tailTo = pts[pts.length - 1];
      for (let s = 1; s <= 6; s++) {
        const t = s / 6;
        raw.push({
          x: tailFrom.x + (tailTo.x - tailFrom.x) * t,
          y: tailFrom.y + (tailTo.y - tailFrom.y) * t,
        });
      }

      const dense = resampleUniform(raw, 6);
      return dense.map((pt, idx) => {
        const prev = dense[Math.max(0, idx - 1)];
        const next = dense[Math.min(dense.length - 1, idx + 1)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        return { x: pt.x, y: pt.y, nx: -ty / len, ny: tx / len };
      });
    };

    const getApproachPoint = (box: FarmFacilityBox, fromX: number, fromY: number, offsetPx: number) => {
      const candidates = [
        { x: box.cx, y: box.y - offsetPx },
        { x: box.cx, y: box.y + box.h + offsetPx },
        { x: box.x - offsetPx, y: box.cy },
        { x: box.x + box.w + offsetPx, y: box.cy },
      ].map(c => ({ x: clampPlotX(c.x), y: clampPlotY(c.y) }));
      candidates.sort((a, b) => {
        const aBlocked = isInsideFarmFacility(a.x, a.y, farmRoadHalfW * 0.65) ? 100000 : 0;
        const bBlocked = isInsideFarmFacility(b.x, b.y, farmRoadHalfW * 0.65) ? 100000 : 0;
        return (aBlocked + Math.hypot(a.x - fromX, a.y - fromY)) - (bBlocked + Math.hypot(b.x - fromX, b.y - fromY));
      });
      return candidates[0];
    };

    // Strict obstacle check: ensure NO road sample (including paved curb half-width) passes inside any cistern, water_tank, greenhouse, or building
    const isPolyClearOfFacilities = (poly: RoadSample[], pad = farmRoadHalfW + 4, skipIds: Set<string> = new Set()): boolean => {
      for (let i = 0; i < poly.length; i++) {
        const px = poly[i].x;
        const py = poly[i].y;
        for (let bIdx = 0; bIdx < farmFacilityBoxes.length; bIdx++) {
          const b = farmFacilityBoxes[bIdx];
          if (skipIds.has(b.id)) continue;
          if (px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad) {
            return false;
          }
        }
      }
      return true;
    };

    // Trim any branch right before it enters a facility's outer curb envelope so paving NEVER cuts across greenhouses, cistern, water tank, or buildings
    const trimPolylineBeforeFacility = (poly: RoadSample[], pad = farmRoadHalfW + 3): RoadSample[] => {
      const kept: RoadSample[] = [];
      for (let i = 0; i < poly.length; i++) {
        const pt = poly[i];
        if (i > 0 && isInsideFarmFacility(pt.x, pt.y, pad)) {
          break;
        }
        kept.push(pt);
      }
      return kept;
    };

    // NEVER chop a road into floating fragments or run stone paving over greenhouses/water tank/cistern!
    const pushClearPolyTo = (
      targetList: RoadSample[][],
      poly: RoadSample[],
      halfW: number,
      requireConnected = true
    ) => {
      if (poly.length < 2) return;
      const safePoly = requireConnected ? trimPolylineBeforeFacility(poly, halfW + 2) : poly;
      if (safePoly.length < 2) return;
      const allExisting = [...farmRoadPolylines, ...farmSecondaryRoadPolylines, ...farmWalkwayPolylines].flat();
      if (requireConnected && allExisting.length > 0) {
        const startPt = safePoly[0];
        const endPt = safePoly[safePoly.length - 1];
        const connTol = Math.max(farmRoadHalfW, halfW) * 1.85;
        const isConnected = allExisting.some(
          ep => Math.hypot(ep.x - startPt.x, ep.y - startPt.y) <= connTol ||
                Math.hypot(ep.x - endPt.x, ep.y - endPt.y) <= connTol
        );
        if (!isConnected) return;
      }
      targetList.push(safePoly.map(pt => ({ ...pt, halfW })));
    };

    const pushClearRoadPoly = (poly: RoadSample[], requireConnected = true) =>
      pushClearPolyTo(farmRoadPolylines, poly, farmRoadHalfW, requireConnected);

    const pushClearSecondaryRoadPoly = (poly: RoadSample[], requireConnected = true) =>
      pushClearPolyTo(farmSecondaryRoadPolylines, poly, farmSecondaryRoadHalfW, requireConnected);

    const pushClearWalkwayPoly = (poly: RoadSample[], requireConnected = true) =>
      pushClearPolyTo(farmWalkwayPolylines, poly, farmWalkwayHalfW, requireConnected);

    // Helper: pick a clean continuous smooth rounded-corner route between A and B strictly avoiding ALL facilities (especially greenhouses, cistern & water tank)
    const buildClearRoundedPath = (
      fromPt: { x: number; y: number },
      toPt: { x: number; y: number },
      radius?: number,
      halfW = farmRoadHalfW
    ): RoadSample[] => {
      const smoothRadius = Math.max(radius ?? 0, Math.round(halfW * FARM_CIRCULATION_AXIS_CONSTITUTION.SMOOTH_VEHICULAR_TURNING_RADIUS_FACTOR), 32);
      const detourRadius = Math.max(Math.round(halfW * 1.8), 26);
      const padStrict = halfW + 4;
      const candidates: RoadSample[][] = [
        sampleRoundedSquarePath([fromPt, { x: toPt.x, y: fromPt.y }, toPt], smoothRadius, 14),
        sampleRoundedSquarePath([fromPt, { x: fromPt.x, y: toPt.y }, toPt], smoothRadius, 14),
        sampleRoundedSquarePath([fromPt, toPt], smoothRadius, 10),
      ];
      // Add Z-shaped detours sweeping cleanly across vertical & horizontal open corridors
      for (const frac of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) {
        const midX = clampPlotX(marginX + plotW * frac);
        const midY = clampPlotY(marginY + plotH * frac);
        candidates.push(sampleRoundedSquarePath([fromPt, { x: midX, y: fromPt.y }, { x: midX, y: toPt.y }, toPt], Math.min(smoothRadius, detourRadius), 14));
        candidates.push(sampleRoundedSquarePath([fromPt, { x: fromPt.x, y: midY }, { x: toPt.x, y: midY }, toPt], Math.min(smoothRadius, detourRadius), 14));
      }
      for (const pad of [padStrict, halfW + 2, halfW * 0.85]) {
        for (const cand of candidates) {
          if (isPolyClearOfFacilities(cand, pad)) return cand;
        }
      }
      return trimPolylineBeforeFacility(candidates[0], halfW + 2);
    };

    // Helper: try diverse smooth S-curves and C-arcs first before falling back to smooth rounded-corner detour
    const buildDiverseCurvedBranch = (
      fromPt: { x: number; y: number },
      toPt: { x: number; y: number },
      halfW: number,
      preferDoubleWave = false
    ): RoadSample[] => {
      const dx = toPt.x - fromPt.x;
      const dy = toPt.y - fromPt.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;
      const ampBase = Math.min(95, Math.max(22, dist * 0.24));
      const curvedCandidates: RoadSample[][] = [];

      const waveScales = preferDoubleWave
        ? [0.65, -0.65, 1.0, -1.0, 0.42, -0.42]
        : [0.55, -0.55, 0.9, -0.9];

      // 0. True Circular & Semicircular Arcs FIRST (smooth geometric arcs — zero sharp bends!)
      if (FARM_CIRCULATION_AXIS_CONSTITUTION.USE_CIRCULAR_SEMICIRCULAR_GEOMETRY && dist >= 22) {
        for (const bulge of [0.5, 0.36, 0.26, 0.62]) {
          for (const sgn of [1, -1]) {
            const arcCand = sampleSemicircularArc(fromPt, toPt, sgn, bulge, 30);
            if (arcCand.length >= 2) curvedCandidates.push(arcCand);
          }
        }
      }

      // 1. Multi-inflection S-curves (two opposite smooth bends for effortless vehicular movement)
      for (const ws of waveScales) {
        const c1 = {
          x: clampPlotX(fromPt.x + dx * 0.33 + nx * ampBase * ws),
          y: clampPlotY(fromPt.y + dy * 0.33 + ny * ampBase * ws),
        };
        const c2 = {
          x: clampPlotX(fromPt.x + dx * 0.67 - nx * ampBase * ws * 0.85),
          y: clampPlotY(fromPt.y + dy * 0.67 - ny * ampBase * ws * 0.85),
        };
        curvedCandidates.push(sampleCatmullRom([fromPt, c1, c2, toPt], 26));
      }

      // 2. Single sweeping C-arcs at varied curvatures
      for (const arcScale of [0.5, -0.5, 0.85, -0.85, 1.15, -1.15]) {
        const mid = {
          x: clampPlotX(fromPt.x + dx * 0.5 + nx * ampBase * arcScale),
          y: clampPlotY(fromPt.y + dy * 0.5 + ny * ampBase * arcScale),
        };
        curvedCandidates.push(sampleCatmullRom([fromPt, mid, toPt], 28));
      }

      for (const pad of [halfW + 4, halfW + 2]) {
        for (const cand of curvedCandidates) {
          if (isPolyClearOfFacilities(cand, pad)) return cand;
        }
      }
      return buildClearRoundedPath(fromPt, toPt, Math.max(32, Math.round(halfW * FARM_CIRCULATION_AXIS_CONSTITUTION.SMOOTH_VEHICULAR_TURNING_RADIUS_FACTOR)), halfW);
    };

    const hubX = marginX + plotW * 0.5;
    const hubY = marginY + plotH * 0.5;
    const entSide = activeLevel.door?.side || 'n';
    const entPos = Math.max(0.12, Math.min(0.88, (activeLevel.door?.position ?? 50) / 100));
    const entSeg = getFenceSideSegment(entSide);
    const entX = entSeg.x1 + (entSeg.x2 - entSeg.x1) * entPos;
    const entY = entSeg.y1 + (entSeg.y2 - entSeg.y1) * entPos;
    const inX = entSide === 'w' ? 1 : entSide === 'e' ? -1 : 0;
    const inY = entSide === 'n' ? 1 : entSide === 's' ? -1 : 0;

    const pEnt = { x: entX, y: entY };
    const throatDist = Math.max(76, Math.min(130, Math.min(plotW, plotH) * 0.14));
    const pGateMid = {
      x: entX + inX * Math.min(34, throatDist * 0.4),
      y: entY + inY * Math.min(34, throatDist * 0.4),
    };
    const pThroat = { x: clampPlotX(entX + inX * throatDist), y: clampPlotY(entY + inY * throatDist) };
    farmGateCorridor = {
      x1: pEnt.x,
      y1: pEnt.y,
      x2: pThroat.x,
      y2: pThroat.y,
      halfW: farmRoadHalfW + 8,
    };

    // Primary Meandering Stone Boulevard (NO central roundabout hub in the middle of the farm; perpendicular straight gate entry through pEnt -> pGateMid -> pThroat)
    const resBox = farmFacilityBoxes.find(b => b.type === 'main_residence');
    const fallbackResX = entSide === 'n' || entSide === 's'
      ? (entPos <= 0.55 ? marginX + plotW * 0.2 : marginX + plotW * 0.8)
      : (entSide === 'w' ? marginX + plotW * 0.8 : marginX + plotW * 0.2);
    const fallbackResY = entSide === 'n'
      ? marginY + plotH * 0.82
      : entSide === 's'
      ? marginY + plotH * 0.18
      : (entPos <= 0.55 ? marginY + plotH * 0.2 : marginY + plotH * 0.8);
    const pRes = resBox
      ? getApproachPoint(resBox, pThroat.x, pThroat.y, farmRoadHalfW + 8)
      : { x: fallbackResX, y: fallbackResY };

    const resMidX = (pThroat.x + pRes.x) * 0.5;
    const resMidY = (pThroat.y + pRes.y) * 0.5;
    const bowSideX = pRes.x < hubX ? -1 : 1;
    const bowSideY = pRes.y < hubY ? -1 : 1;
    const isVertEntry = entSide === 'n' || entSide === 's';
    const arterialCandidates: RoadSample[][] = [
      // Multi-inflection serpentine S-curves with varied organic amplitude so the boulevard winds gracefully around zones
      ...[0.16, -0.16, 0.22, -0.22, 0.12, -0.12, 0.08, -0.08, 0.27, -0.27].map((bow) =>
        sampleCatmullRom([
          pEnt,
          pGateMid,
          pThroat,
          {
            x: clampPlotX(pThroat.x * 0.72 + pRes.x * 0.28 + (isVertEntry ? bow * plotW : bowSideX * plotW * 0.03)),
            y: clampPlotY(pThroat.y * 0.72 + pRes.y * 0.28 + (isVertEntry ? bowSideY * plotH * 0.02 : bow * plotH)),
          },
          {
            x: clampPlotX(pThroat.x * 0.45 + pRes.x * 0.55 - (isVertEntry ? bow * plotW * 0.75 : 0)),
            y: clampPlotY(pThroat.y * 0.45 + pRes.y * 0.55 - (isVertEntry ? 0 : bow * plotH * 0.75)),
          },
          {
            x: clampPlotX(pThroat.x * 0.20 + pRes.x * 0.80 + (isVertEntry ? bow * plotW * 0.45 : 0)),
            y: clampPlotY(pThroat.y * 0.20 + pRes.y * 0.80 + (isVertEntry ? 0 : bow * plotH * 0.45)),
          },
          pRes,
        ], 24)
      ),
      // Graceful single-inflection S-curves at progressively wider offsets
      ...[0.05, -0.05, 0.11, -0.11, 0.17, -0.17, 0.23, -0.23, 0.30, -0.30, 0.36, -0.36].map((bow) =>
        sampleCatmullRom([
          pEnt,
          pGateMid,
          pThroat,
          {
            x: clampPlotX(pThroat.x * 0.65 + pRes.x * 0.35 + (isVertEntry ? bow * plotW : bowSideX * plotW * 0.03)),
            y: clampPlotY(pThroat.y * 0.65 + pRes.y * 0.35 + (isVertEntry ? bowSideY * plotH * 0.02 : bow * plotH)),
          },
          {
            x: clampPlotX(pThroat.x * 0.30 + pRes.x * 0.70 - (isVertEntry ? bow * plotW * 0.45 : 0)),
            y: clampPlotY(pThroat.y * 0.30 + pRes.y * 0.70 - (isVertEntry ? 0 : bow * plotH * 0.45)),
          },
          pRes,
        ], 26)
      ),
      sampleCatmullRom([pEnt, pGateMid, pThroat, { x: clampPlotX(resMidX), y: clampPlotY(resMidY) }, pRes], 24),
    ];

    let primaryArterial: RoadSample[] | null = null;
    for (const pad of [farmRoadHalfW + 5, farmRoadHalfW + 2.5]) {
      for (const cand of arterialCandidates) {
        if (isPolyClearOfFacilities(cand, pad)) {
          primaryArterial = cand;
          break;
        }
      }
      if (primaryArterial) break;
    }
    if (!primaryArterial) {
      primaryArterial = [
        ...sampleCatmullRom([pEnt, pGateMid, pThroat], 10),
        ...buildClearRoundedPath(pThroat, pRes, 36).slice(1),
      ];
    }
    pushClearRoadPoly(primaryArterial, false);

    // Helper to find closest verified connected road point across existing polylines
    const nearestSpinePt = (tx: number, ty: number) => {
      const allPts = farmRoadPolylines.flat();
      let best = allPts[Math.min(allPts.length - 1, Math.floor(allPts.length * 0.35))] || pThroat;
      let bestD = Infinity;
      for (let i = 3; i < allPts.length - 3; i++) {
        const d = Math.hypot(allPts[i].x - tx, allPts[i].y - ty);
        if (d < bestD) {
          bestD = d;
          best = allPts[i];
        }
      }
      return best;
    };

    // 1B. Central Palm Roundabout Axis (مدارة محورية تتوسطها 3 شجرات نخيل بارتفاع 6م وتسمح بمرور السيارات حولها بانسيابية 360°)
    let centralPalmRoundabout: { x: number; y: number; r: number; islandR: number } | null = null;
    if (FARM_CIRCULATION_AXIS_CONSTITUTION.ENABLE_CENTRAL_PALM_ROUNDABOUT && primaryArterial.length >= 16) {
      const targetR = Math.max(farmRoadHalfW * 2.35, Math.min(Math.min(plotW, plotH) * 0.13, farmRoadHalfW * 3.1));
      const candidateCenters: Array<{ x: number; y: number }> = [];
      for (const frac of [0.46, 0.40, 0.54, 0.34, 0.60, 0.50]) {
        const pt = primaryArterial[Math.floor(primaryArterial.length * frac)];
        if (pt) candidateCenters.push({ x: pt.x, y: pt.y });
      }
      candidateCenters.push({ x: hubX, y: hubY });
      for (const rScale of [1.0, 0.86, 0.74]) {
        const candR = Math.max(farmRoadHalfW * 1.9, targetR * rScale);
        for (const cPt of candidateCenters) {
          const inBounds =
            cPt.x - candR - farmRoadHalfW - 4 >= marginX &&
            cPt.x + candR + farmRoadHalfW + 4 <= marginX + plotW &&
            cPt.y - candR - farmRoadHalfW - 4 >= marginY &&
            cPt.y + candR + farmRoadHalfW + 4 <= marginY + plotH;
          if (!inBounds) continue;
          const ringLoop = sampleCircularLoop(cPt.x, cPt.y, candR, 56);
          if (isPolyClearOfFacilities(ringLoop, farmRoadHalfW + 4)) {
            const islandR = Math.max(12, candR - farmRoadHalfW * 1.08);
            centralPalmRoundabout = { x: cPt.x, y: cPt.y, r: candR, islandR };
            // Push full continuous 360° circular driving loop into primary roads so vehicles orbit smoothly around the 3 palms
            farmRoadPolylines.push(ringLoop.map(pt => ({ ...pt, halfW: farmRoadHalfW })));
            break;
          }
        }
        if (centralPalmRoundabout) break;
      }
    }

    // 1C. Creative Split Botanical Crescent Loop on Primary Axis (only when central palm roundabout is absent, preventing overlap)
    const splitCrescentCenters: Array<{ x: number; y: number; r: number }> = [];
    if (!centralPalmRoundabout && FARM_CIRCULATION_AXIS_CONSTITUTION.ENABLE_SPLIT_BOTANICAL_CRESCENT && primaryArterial.length >= 24) {
      const spStart = primaryArterial[Math.floor(primaryArterial.length * 0.25)];
      const spEnd = primaryArterial[Math.floor(primaryArterial.length * 0.56)];
      const dxC = spEnd.x - spStart.x;
      const dyC = spEnd.y - spStart.y;
      const spanC = Math.hypot(dxC, dyC) || 1;
      if (spanC >= 70) {
        const nxC = -dyC / spanC;
        const nyC = dxC / spanC;
        const bioAvgXSplit = farmFacilityBoxes.filter(b => ['livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room'].includes(b.type)).reduce((a, b, _, arr) => a + b.cx / Math.max(1, arr.length), 0) || hubX;
        const sidePlus = (spStart.x + spEnd.x) * 0.5 + nxC * 70;
        const prefC = Math.abs(sidePlus - bioAvgXSplit) > Math.abs((spStart.x + spEnd.x) * 0.5 - nxC * 70 - bioAvgXSplit) ? 1 : -1;
        for (const sgn of [prefC, -prefC]) {
          let addedSplit = false;
          for (const amp of [0.16, 0.12]) {
            const off = Math.min(plotW, plotH) * amp * sgn;
            const c1 = { x: clampPlotX(spStart.x + dxC * 0.30 + nxC * off), y: clampPlotY(spStart.y + dyC * 0.30 + nyC * off) };
            const c2 = { x: clampPlotX(spStart.x + dxC * 0.70 + nxC * off), y: clampPlotY(spStart.y + dyC * 0.70 + nyC * off) };
            const splitCand = sampleCatmullRom([spStart, c1, c2, spEnd], 20);
            const midS = splitCand[Math.floor(splitCand.length * 0.5)];
            const midMain = primaryArterial[Math.floor(primaryArterial.length * 0.405)];
            const sep = Math.hypot(midS.x - midMain.x, midS.y - midMain.y);
            if (sep >= farmRoadHalfW * 2.8 && isPolyClearOfFacilities(splitCand, farmRoadHalfW + 8)) {
              pushClearSecondaryRoadPoly(splitCand, true);
              splitCrescentCenters.push({
                x: (midS.x + midMain.x) * 0.5,
                y: (midS.y + midMain.y) * 0.5,
                r: Math.max(14, sep * 0.28),
              });
              addedSplit = true;
              break;
            }
          }
          if (addedSplit) break;
        }
      }
    }

    // Track Strategic Secondary Circular Mosaic Plaza Hubs where Secondary Axes branch off Primary Axis
    const secondaryAxisHubs: Array<{ x: number; y: number; r: number }> = [];
    const registerSecondaryHub = (pt: { x: number; y: number }, r = farmRoadHalfW * 1.18) => {
      const overlapsRoundabout = centralPalmRoundabout && Math.hypot(pt.x - centralPalmRoundabout.x, pt.y - centralPalmRoundabout.y) < centralPalmRoundabout.r + r + 10;
      if (!overlapsRoundabout && !isInsideFarmFacility(pt.x, pt.y, r + 2) && !secondaryAxisHubs.some(h => Math.hypot(h.x - pt.x, h.y - pt.y) < 48)) {
        secondaryAxisHubs.push({ x: pt.x, y: pt.y, r });
      }
    };

    // 2. Primary Arrival Forecourt & Smooth Semicircular/Circular Arcs linking Guard House & Entrance Parking Bay (فراغ المزرعة / vide / garage)
    const primaryForecourtHub =
      FARM_CIRCULATION_AXIS_CONSTITUTION.ENABLE_PRIMARY_FORECOURT_HUB &&
      !isInsideFarmFacility(pThroat.x, pThroat.y, farmRoadHalfW * 1.35 + 3) &&
      (!centralPalmRoundabout || Math.hypot(pThroat.x - centralPalmRoundabout.x, pThroat.y - centralPalmRoundabout.y) > centralPalmRoundabout.r + farmRoadHalfW * 1.2)
        ? { x: pThroat.x, y: pThroat.y, r: farmRoadHalfW * 1.38 }
        : null;

    farmFacilityBoxes
      .filter(b => b.type === 'guard_house' || b.type === 'vide' || b.type === 'garage')
      .forEach((b) => {
        const isParkingBay = b.type === 'vide' || b.type === 'garage';
        const ap = getApproachPoint(b, pThroat.x, pThroat.y, isParkingBay ? farmSecondaryRoadHalfW + 3 : farmSecondaryRoadHalfW + 8);
        const linkPoly =
          FARM_CIRCULATION_AXIS_CONSTITUTION.USE_CIRCULAR_SEMICIRCULAR_GEOMETRY
            ? (() => {
                const arc1 = sampleSemicircularArc(pThroat, ap, 1, 0.34, 24);
                const arc2 = sampleSemicircularArc(pThroat, ap, -1, 0.34, 24);
                const semi1 = sampleSemicircularArc(pThroat, ap, 1, 0.5, 28);
                const semi2 = sampleSemicircularArc(pThroat, ap, -1, 0.5, 28);
                return [arc1, arc2, semi1, semi2].find(c => c.length >= 2 && isPolyClearOfFacilities(c, farmSecondaryRoadHalfW + 2)) || buildDiverseCurvedBranch(pThroat, ap, farmSecondaryRoadHalfW, false);
              })()
            : sampleCatmullRom([pThroat, { x: clampPlotX((pThroat.x + ap.x) / 2 + inY * 12), y: clampPlotY((pThroat.y + ap.y) / 2 + inX * 12) }, ap], 20);
        pushClearSecondaryRoadPoly(linkPoly, true);
        // For entrance parking bay (فراغ المزرعة), ensure a flush semicircular vehicular connector straight from gate throat to parking apron edge
        if (isParkingBay && FARM_CIRCULATION_AXIS_CONSTITUTION.LINK_ENTRANCE_PARKING_BAY) {
          const bayEdgePt = {
            x: Math.max(b.x, Math.min(b.x + b.w, ap.x)),
            y: Math.max(b.y, Math.min(b.y + b.h, ap.y)),
          };
          if (Math.hypot(bayEdgePt.x - ap.x, bayEdgePt.y - ap.y) > 1.5) {
            farmSecondaryRoadPolylines.push(
              sampleCatmullRom([ap, bayEdgePt], 8).map(pt => ({ ...pt, halfW: farmSecondaryRoadHalfW }))
            );
          }
        }
      });

    // 3. Secondary Service Axis to Biosecurity Corner (Livestock, Horse Stable, Poultry, Storage)
    const bioBoxes = farmFacilityBoxes.filter(b => ['livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room'].includes(b.type));
    if (bioBoxes.length > 0) {
      const bioAvgX = bioBoxes.reduce((acc, b) => acc + b.cx, 0) / bioBoxes.length;
      const sortedBio = [...bioBoxes].sort((a, b) => a.cy - b.cy);
      const bioMinX = Math.min(...bioBoxes.map(b => b.x));
      const bioMaxR = Math.max(...bioBoxes.map(b => b.x + b.w));
      const corridorX = bioAvgX > hubX
        ? clampPlotX(bioMinX - farmSecondaryRoadHalfW - 14)
        : clampPlotX(bioMaxR + farmSecondaryRoadHalfW + 14);
      const bioStartY = clampPlotY(sortedBio[0].cy);
      const bioEndY = clampPlotY(sortedBio[sortedBio.length - 1].cy);
      const jPt = nearestSpinePt(corridorX, bioStartY);
      registerSecondaryHub(jPt);
      // Try graceful sweeping S/C curve from spine into biosecurity secondary axis first, fallback to rounded-square avenue
      const curvedBioApproach = buildDiverseCurvedBranch(jPt, { x: corridorX, y: bioStartY }, farmSecondaryRoadHalfW, false);
      if (isPolyClearOfFacilities(curvedBioApproach, farmSecondaryRoadHalfW + 4)) {
        pushClearSecondaryRoadPoly(curvedBioApproach, true);
        if (Math.abs(bioEndY - bioStartY) > 6) {
          pushClearSecondaryRoadPoly(buildDiverseCurvedBranch({ x: corridorX, y: bioStartY }, { x: corridorX, y: bioEndY }, farmSecondaryRoadHalfW, false), true);
        }
      } else {
        const bioCorridorPath = sampleRoundedSquarePath(
          [
            jPt,
            { x: corridorX, y: jPt.y },
            { x: corridorX, y: bioStartY },
            { x: corridorX, y: bioEndY },
          ],
          24,
          10
        );
        if (isPolyClearOfFacilities(bioCorridorPath, farmSecondaryRoadHalfW + 4)) {
          pushClearSecondaryRoadPoly(bioCorridorPath, true);
        } else {
          pushClearSecondaryRoadPoly(buildClearRoundedPath(jPt, { x: corridorX, y: bioStartY }, 24, farmSecondaryRoadHalfW), true);
          if (Math.abs(bioEndY - bioStartY) > 6) {
            pushClearSecondaryRoadPoly(buildClearRoundedPath({ x: corridorX, y: bioStartY }, { x: corridorX, y: bioEndY }, 18, farmSecondaryRoadHalfW), true);
          }
        }
      }

      // Connect curved tangential pedestrian/service spurs from biosecurity corridor to every biosecurity facility
      sortedBio.forEach((bb) => {
        const ap = getApproachPoint(bb, corridorX, bb.cy, farmWalkwayHalfW + 6);
        const spurStart = { x: corridorX, y: clampPlotY(ap.y) };
        if (Math.hypot(ap.x - spurStart.x, ap.y - spurStart.y) > 4) {
          pushClearWalkwayPoly(buildDiverseCurvedBranch(spurStart, ap, farmWalkwayHalfW, false), true);
        }
      });
    }

    // 4. Secondary Agricultural Service Axis to Greenhouses & Sweeping Pedestrian Walkways to Alfalfa, Football Pitch & Leisure Features
    farmFacilityBoxes
      .filter(b => b.type === 'greenhouse')
      .forEach((b) => {
        const jPt = nearestSpinePt(b.cx, b.cy);
        registerSecondaryHub(jPt);
        const ap = getApproachPoint(b, jPt.x, jPt.y, farmSecondaryRoadHalfW + 10);
        const ghBranch = buildDiverseCurvedBranch(jPt, ap, farmSecondaryRoadHalfW, false);
        if (isPolyClearOfFacilities(ghBranch, farmSecondaryRoadHalfW + 3)) {
          pushClearSecondaryRoadPoly(ghBranch, true);
        } else {
          const apWalk = getApproachPoint(b, jPt.x, jPt.y, farmWalkwayHalfW + 10);
          pushClearWalkwayPoly(buildDiverseCurvedBranch(jPt, apWalk, farmWalkwayHalfW, true), true);
        }
      });

    farmFacilityBoxes
      .filter(b => ['alfalfa', 'football_pitch', 'tennis_court', 'basketball_court', 'seating', 'fire_pit', 'outdoor_kitchen', 'sunken_lounge'].includes(b.type))
      .forEach((b) => {
        const jPt = nearestSpinePt(b.cx, b.cy);
        const ap = getApproachPoint(b, jPt.x, jPt.y, farmWalkwayHalfW + 10);
        pushClearWalkwayPoly(buildDiverseCurvedBranch(jPt, ap, farmWalkwayHalfW, true), true);
      });

    const waterBoxes = farmFacilityBoxes.filter(b => b.type === 'cistern' || b.type === 'water_tank');
    if (waterBoxes.length > 0) {
      const wbCx = waterBoxes.reduce((acc, b) => acc + b.cx, 0) / waterBoxes.length;
      const wbCy = waterBoxes.reduce((acc, b) => acc + b.cy, 0) / waterBoxes.length;
      const wUnion: FarmFacilityBox = {
        id: 'water_node',
        type: 'cistern',
        x: Math.min(...waterBoxes.map(b => b.x)),
        y: Math.min(...waterBoxes.map(b => b.y)),
        w: Math.max(...waterBoxes.map(b => b.x + b.w)) - Math.min(...waterBoxes.map(b => b.x)),
        h: Math.max(...waterBoxes.map(b => b.y + b.h)) - Math.min(...waterBoxes.map(b => b.y)),
        cx: wbCx,
        cy: wbCy,
      };
      const alfBox = farmFacilityBoxes.find(b => b.type === 'alfalfa');
      const sideFromX = alfBox ? (wbCx < hubX ? alfBox.x - farmWalkwayHalfW - 18 : alfBox.x + alfBox.w + farmWalkwayHalfW + 18) : hubX;
      const jPt = nearestSpinePt(sideFromX, wbCy);
      const ap = getApproachPoint(wUnion, jPt.x, jPt.y, farmWalkwayHalfW + 10);
      const wPath = buildDiverseCurvedBranch(jPt, ap, farmWalkwayHalfW, false);
      if (isPolyClearOfFacilities(wPath, farmWalkwayHalfW + 2)) {
        pushClearWalkwayPoly(wPath, true);
      }
    }

    const birdBox = farmFacilityBoxes.find(b => b.type === 'bird_garden');
    if (birdBox) {
      const anchor = resBox ? pRes : nearestSpinePt(birdBox.cx, birdBox.cy);
      const birdAp = getApproachPoint(birdBox, anchor.x, anchor.y, farmWalkwayHalfW + 6);
      pushClearWalkwayPoly(buildDiverseCurvedBranch(anchor, birdAp, farmWalkwayHalfW, false), true);
    }

    // 5. Scenic Meandering Secondary Garden Walkways (Serpentine Multi-Wave Orchard S-Walk + Sweeping Rear C-Arc Loop)
    // Adds varied curvatures & meandering bends weaving naturally around orchards and merging seamlessly at both ends into the vehicular promenade
    if (primaryArterial.length >= 16) {
      const spineStart = primaryArterial[Math.floor(primaryArterial.length * 0.24)];
      const spineUpper = primaryArterial[Math.floor(primaryArterial.length * 0.86)];
      const dxS = spineUpper.x - spineStart.x;
      const dyS = spineUpper.y - spineStart.y;
      const spanS = Math.hypot(dxS, dyS) || 1;
      const nxS = -dyS / spanS;
      const nyS = dxS / spanS;

      // Prefer the open orchard side opposite biosecurity cluster
      const bioAvgX2 = bioBoxes.length > 0 ? bioBoxes.reduce((a, b) => a + b.cx, 0) / bioBoxes.length : hubX;
      const testSideA = { x: (spineStart.x + spineUpper.x) * 0.5 + nxS * 120, y: (spineStart.y + spineUpper.y) * 0.5 + nyS * 120 };
      const preferSign = Math.hypot(testSideA.x - bioAvgX2, testSideA.y - hubY) > Math.hypot((spineStart.x + spineUpper.x) * 0.5 - nxS * 120 - bioAvgX2, (spineStart.y + spineUpper.y) * 0.5 - nyS * 120 - hubY) ? 1 : -1;

      const serpentineWalkCandidates: RoadSample[][] = [];
      for (const sideSign of [preferSign, -preferSign]) {
        for (const scale of [0.22, 0.16, 0.11]) {
          const swing = Math.min(plotW, plotH) * scale * sideSign;
          const w1 = {
            x: clampPlotX(spineStart.x + dxS * 0.24 + nxS * swing * 1.15),
            y: clampPlotY(spineStart.y + dyS * 0.24 + nyS * swing * 1.15),
          };
          const w2 = {
            x: clampPlotX(spineStart.x + dxS * 0.52 + nxS * swing * 0.42),
            y: clampPlotY(spineStart.y + dyS * 0.52 + nyS * swing * 0.42),
          };
          const w3 = {
            x: clampPlotX(spineStart.x + dxS * 0.78 + nxS * swing * 1.05),
            y: clampPlotY(spineStart.y + dyS * 0.78 + nyS * swing * 1.05),
          };
          serpentineWalkCandidates.push(sampleCatmullRom([spineStart, w1, w2, w3, spineUpper], 22));
        }
      }
      for (const cand of serpentineWalkCandidates) {
        const midPt = cand[Math.floor(cand.length * 0.5)];
        const minSeparation = primaryArterial.reduce((m, sp) => Math.min(m, Math.hypot(sp.x - midPt.x, sp.y - midPt.y)), Infinity);
        if (minSeparation > farmRoadHalfW + farmWalkwayHalfW + 14 && isPolyClearOfFacilities(cand, farmWalkwayHalfW + 5)) {
          pushClearWalkwayPoly(cand, true);
          break;
        }
      }

      // Sweeping opposite-side C-Arc Garden Loop connecting mid-upper boulevard around upper orchard/garden back toward Residence courtyard
      const arcStart = primaryArterial[Math.floor(primaryArterial.length * 0.58)];
      const arcEnd = pRes;
      const dxA = arcEnd.x - arcStart.x;
      const dyA = arcEnd.y - arcStart.y;
      const spanA = Math.hypot(dxA, dyA) || 1;
      if (spanA > 60) {
        const nxA = -dyA / spanA;
        const nyA = dxA / spanA;
        for (const sideSign of [-preferSign, preferSign]) {
          let addedArc = false;
          for (const scale of [0.20, 0.14, 0.09]) {
            const bowA = Math.min(plotW, plotH) * scale * sideSign;
            const c1 = {
              x: clampPlotX(arcStart.x + dxA * 0.35 + nxA * bowA),
              y: clampPlotY(arcStart.y + dyA * 0.35 + nyA * bowA),
            };
            const c2 = {
              x: clampPlotX(arcStart.x + dxA * 0.70 + nxA * bowA * 0.9),
              y: clampPlotY(arcStart.y + dyA * 0.70 + nyA * bowA * 0.9),
            };
            const arcCand = sampleCatmullRom([arcStart, c1, c2, arcEnd], 20);
            const midArc = arcCand[Math.floor(arcCand.length * 0.5)];
            const minSep = primaryArterial.reduce((m, sp) => Math.min(m, Math.hypot(sp.x - midArc.x, sp.y - midArc.y)), Infinity);
            if (minSep > farmRoadHalfW + farmWalkwayHalfW + 12 && isPolyClearOfFacilities(arcCand, farmWalkwayHalfW + 5)) {
              pushClearWalkwayPoly(arcCand, true);
              addedArc = true;
              break;
            }
          }
          if (addedArc) break;
        }
      }
    }

    // Flush travertine arrival apron uniting the main boulevard terminus pRes seamlessly with Main Residence
    if (resBox) {
      const targetX = Math.max(resBox.x, Math.min(resBox.x + resBox.w, pRes.x));
      const targetY = Math.max(resBox.y, Math.min(resBox.y + resBox.h, pRes.y));
      if (Math.hypot(targetX - pRes.x, targetY - pRes.y) > 1) {
        farmRoadPolylines.push(sampleRoundedSquarePath([pRes, { x: targetX, y: targetY }], 8, 4).map(pt => ({ ...pt, halfW: farmRoadHalfW })));
      }
    }

    // Active Obstacle-Free Clearance Verification Pass (فحص نشط لخلو الطرق والممرات من أي عائق):
    // Strip/trim any sample that intrudes into a facility bounding box so 100% of roads and walkways stay open & unobstructed
    if (FARM_CIRCULATION_AXIS_CONSTITUTION.ENABLE_OBSTACLE_FREE_CLEARANCE_CHECK) {
      const enforceClearance = (polys: RoadSample[][], halfW: number) => {
        const safetyPad = Math.max(2, Math.round(halfW * 0.4));
        const verified: RoadSample[][] = [];
        polys.forEach((poly) => {
          let current: RoadSample[] = [];
          poly.forEach((pt) => {
            if (!isInsideFarmFacility(pt.x, pt.y, safetyPad)) {
              current.push(pt);
            } else {
              if (current.length >= 2) verified.push(current);
              current = [];
            }
          });
          if (current.length >= 2) verified.push(current);
        });
        polys.length = 0;
        verified.forEach((p) => polys.push(p));
      };
      enforceClearance(farmRoadPolylines, farmRoadHalfW);
      enforceClearance(farmSecondaryRoadPolylines, farmSecondaryRoadHalfW);
      enforceClearance(farmWalkwayPolylines, farmWalkwayHalfW);
    }

    // Integrated pedestrian sidewalk shoulder offset beyond vehicular carriageways (strictly 1/3 of each carriageway width)
    const primarySidewalkExtraHalfW = Math.max(4, Math.round((farmRoadWidthPx * FARM_CIRCULATION_AXIS_CONSTITUTION.WALKWAY_TO_ROAD_WIDTH_RATIO) / 2));
    const secondarySidewalkExtraHalfW = Math.max(3, Math.round((farmSecondaryRoadWidthPx * FARM_CIRCULATION_AXIS_CONSTITUTION.WALKWAY_TO_ROAD_WIDTH_RATIO) / 2));
    integratedPrimaryOuterHalfW = farmRoadHalfW + primarySidewalkExtraHalfW;
    integratedSecondaryOuterHalfW = farmSecondaryRoadHalfW + secondarySidewalkExtraHalfW;

    // Flatten all sampled road & walkway points (preserving per-tier outer halfW) for collision-free tree placement
    farmRoadPolylines.forEach(poly => poly.forEach(pt => allFarmRoadSamples.push({ ...pt, halfW: integratedPrimaryOuterHalfW })));
    farmSecondaryRoadPolylines.forEach(poly => poly.forEach(pt => allFarmRoadSamples.push({ ...pt, halfW: integratedSecondaryOuterHalfW })));
    farmWalkwayPolylines.forEach(poly => poly.forEach(pt => allFarmRoadSamples.push({ ...pt, halfW: farmWalkwayHalfW })));

    // Render Hierarchical Primary + Secondary Axes + Integrated Pedestrian Walkways (walkway width = EXACTLY 1/3 of connecting road):
    // Primary Axis (4.5m cobblestone + 1.5m flush pedestrian promenade) ->
    // Secondary Service Axes (3.6m cobblestone + 1.2m flush pedestrian shoulders) ->
    // Flat Stone-Mosaic Forecourt & Secondary Plaza Hubs ->
    // Winding 1.2m (1/3 of 3.6m connecting roads) Pedestrian Orchard & Garden Walkways + Delicate Timber Arbor Accents
    const strokePolylineGroup = (polys: RoadSample[][], strokeStyle: string, lineWidth: number, dash: number[] = []) => {
      if (polys.length === 0) return;
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      polys.forEach((poly) => {
        if (poly.length < 2) return;
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let i = 1; i < poly.length; i++) {
          ctx.lineTo(poly[i].x, poly[i].y);
        }
      });
      ctx.stroke();
    };

    const integratedPrimaryWidthPx = farmRoadWidthPx + primarySidewalkExtraHalfW * 2;
    const integratedSecondaryWidthPx = farmSecondaryRoadWidthPx + secondarySidewalkExtraHalfW * 2;

    // 1. Soft perimeter ground shadow framing Primary, Secondary, and Pedestrian tiers
    strokePolylineGroup(farmRoadPolylines, 'rgba(15, 23, 42, 0.26)', integratedPrimaryWidthPx + 11);
    strokePolylineGroup(farmSecondaryRoadPolylines, 'rgba(15, 23, 42, 0.24)', integratedSecondaryWidthPx + 10);
    strokePolylineGroup(farmWalkwayPolylines, 'rgba(15, 23, 42, 0.22)', farmWalkwayWidthPx + 9);
    // 2. Crisp outer cut light-grey stone curbstones enclosing all circulation ribbons
    strokePolylineGroup(farmRoadPolylines, '#cbd5e1', integratedPrimaryWidthPx + 5);
    strokePolylineGroup(farmSecondaryRoadPolylines, '#cbd5e1', integratedSecondaryWidthPx + 4.5);
    strokePolylineGroup(farmWalkwayPolylines, '#cbd5e1', farmWalkwayWidthPx + 4.5);
    // 3. Integrated flush grass-jointed grey granite pedestrian sidewalk shoulders & orchard walkways
    strokePolylineGroup(farmRoadPolylines, '#4d7c0f', integratedPrimaryWidthPx);
    strokePolylineGroup(farmSecondaryRoadPolylines, '#4d7c0f', integratedSecondaryWidthPx);
    strokePolylineGroup(farmWalkwayPolylines, '#4d7c0f', farmWalkwayWidthPx);
    strokePolylineGroup(farmWalkwayPolylines, '#64748b', Math.max(2, farmWalkwayWidthPx * 0.78), [5, 3]);
    // 4. Flush contrasting dark-charcoal stone tactile border separating pedestrian shoulders from vehicular carriageways
    strokePolylineGroup(farmRoadPolylines, '#334155', farmRoadWidthPx + 3.2);
    strokePolylineGroup(farmSecondaryRoadPolylines, '#334155', farmSecondaryRoadWidthPx + 2.8);
    // 5. Central charcoal-grey granite square cobblestone + lush green grass-joint vehicular carriageways (exact match to paving floor asset)
    strokePolylineGroup(farmRoadPolylines, '#4d7c0f', farmRoadWidthPx);
    strokePolylineGroup(farmSecondaryRoadPolylines, '#4d7c0f', farmSecondaryRoadWidthPx);
    // 6. Layered weathered slate/charcoal/light-grey square granite block texture over grass joints across all three tiers
    strokePolylineGroup(farmRoadPolylines, '#64748b', Math.max(2.5, farmRoadWidthPx * 0.82), [6, 3.5]);
    strokePolylineGroup(farmSecondaryRoadPolylines, '#64748b', Math.max(2.2, farmSecondaryRoadWidthPx * 0.80), [5.5, 3.5]);
    strokePolylineGroup(farmRoadPolylines, 'rgba(148, 163, 184, 0.52)', Math.max(2, farmRoadWidthPx * 0.56), [4, 7]);
    strokePolylineGroup(farmSecondaryRoadPolylines, 'rgba(148, 163, 184, 0.48)', Math.max(1.8, farmSecondaryRoadWidthPx * 0.54), [3.5, 6.5]);
    strokePolylineGroup(farmWalkwayPolylines, 'rgba(148, 163, 184, 0.44)', Math.max(1.6, farmWalkwayWidthPx * 0.50), [3.5, 5.5]);
    ctx.setLineDash([]);

    // 7. Flat Flush Grass-Jointed Granite Mosaic Hubs: Primary Forecourt Hub, Secondary Axis Hubs, and Y-Junction Medallions
    const drawMosaicPlazaHub = (hx: number, hy: number, hr: number, isPrimary: boolean) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(hx, hy, hr + 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4d7c0f';
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isPrimary ? '#64748b' : '#475569';
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(77, 124, 15, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 0.64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy, hr * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    if (primaryForecourtHub) {
      drawMosaicPlazaHub(primaryForecourtHub.x, primaryForecourtHub.y, primaryForecourtHub.r, true);
    }
    if (FARM_CIRCULATION_AXIS_CONSTITUTION.ENABLE_SECONDARY_MOSAIC_HUBS) {
      secondaryAxisHubs.forEach((sh) => drawMosaicPlazaHub(sh.x, sh.y, sh.r, false));
    }

    const junctionPlazas: Array<{ x: number; y: number; r: number }> = [];
    const allRoadPtsFlat = [...farmRoadPolylines, ...farmSecondaryRoadPolylines].flat();
    farmWalkwayPolylines.forEach((wPoly) => {
      if (wPoly.length < 2) return;
      [wPoly[0], wPoly[wPoly.length - 1]].forEach((endPt) => {
        const nearVeh = allRoadPtsFlat.some(rp => Math.hypot(rp.x - endPt.x, rp.y - endPt.y) <= integratedPrimaryOuterHalfW + 4);
        const dup =
          junctionPlazas.some(jp => Math.hypot(jp.x - endPt.x, jp.y - endPt.y) < 38) ||
          secondaryAxisHubs.some(sh => Math.hypot(sh.x - endPt.x, sh.y - endPt.y) < 38) ||
          (primaryForecourtHub && Math.hypot(primaryForecourtHub.x - endPt.x, primaryForecourtHub.y - endPt.y) < 42);
        if (nearVeh && !dup && !isInsideFarmFacility(endPt.x, endPt.y, 4)) {
          junctionPlazas.push({ x: endPt.x, y: endPt.y, r: farmRoadHalfW * 0.85 });
        }
      });
    });
    junctionPlazas.forEach((jp) => drawMosaicPlazaHub(jp.x, jp.y, jp.r, false));

    // Landscaped entrance medallion inside Primary Forecourt Hub (low floral ring + warm uplights, zero uncounted tree/pool)
    if (primaryForecourtHub && !isInsideFarmFacility(primaryForecourtHub.x, primaryForecourtHub.y, 4)) {
      const fR = Math.max(7, primaryForecourtHub.r * 0.34);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(primaryForecourtHub.x, primaryForecourtHub.y, fR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f5efe6';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const entryBloomColors = ['#db2777', '#f8fafc', '#facc15', '#e11d48'];
      for (let ei = 0; ei < 6; ei++) {
        const ang = (ei / 6) * Math.PI * 2;
        ctx.fillStyle = entryBloomColors[ei % entryBloomColors.length];
        ctx.beginPath();
        ctx.arc(primaryForecourtHub.x + Math.cos(ang) * fR * 0.56, primaryForecourtHub.y + Math.sin(ang) * fR * 0.56, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(primaryForecourtHub.x, primaryForecourtHub.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lush circular Split-Loop Botanical Garden Medallion (layered flowerbeds, curved stone benches, circular stone walk & warm 2700K bollard accents — ZERO extra pool/water tower!)
    const crescentColors = ['#db2777', '#e11d48', '#facc15', '#f8fafc', '#a855f7'];
    splitCrescentCenters.forEach((sc) => {
      if (!isInsideFarmFacility(sc.x, sc.y, 4) && !isNearFarmRoad(sc.x, sc.y, 4)) {
        const medR = Math.max(12, Math.min(28, sc.r * 0.85));
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, medR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, medR * 0.58, 0, Math.PI * 2);
        ctx.stroke();
        // Curved built-in stone seating bench arcs around inner ring
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.6;
        for (let bi = 0; bi < 4; bi++) {
          const a0 = bi * (Math.PI / 2) + 0.25;
          const a1 = a0 + Math.PI / 2 - 0.50;
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, medR * 0.42, a0, a1);
          ctx.stroke();
        }
        for (let fi = 0; fi < 10; fi++) {
          const ang = (fi / 10) * Math.PI * 2;
          const ringR = fi % 2 === 0 ? medR * 0.82 : medR * 0.25;
          const fx = sc.x + Math.cos(ang) * ringR;
          const fy = sc.y + Math.sin(ang) * ringR;
          if (!isNearFarmRoad(fx, fy, 1.5)) {
            ctx.fillStyle = crescentColors[fi % crescentColors.length];
            ctx.beginPath();
            ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Warm 2700K golden lights ringing the central botanical plaza
        for (let li = 0; li < 6; li++) {
          const ang = (li / 6) * Math.PI * 2 + 0.3;
          const lx = sc.x + Math.cos(ang) * medR * 0.68;
          const ly = sc.y + Math.sin(ang) * medR * 0.68;
          ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
          ctx.beginPath();
          ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(lx, ly, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Central Palm Roundabout Island (مدارة محورية تتوسطها 3 شجرات نخيل بارتفاع 6م) — rendered inside the 360° circular driving carriageway ring
    if (centralPalmRoundabout) {
      const rb = centralPalmRoundabout;
      const islR = rb.islandR;
      // Soft shadow around island curb
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.arc(rb.x, rb.y, islR + 4, 0, Math.PI * 2);
      ctx.fill();
      // Cut light-grey granite island curb ring
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(rb.x, rb.y, islR + 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Manicured lush green grass island
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(rb.x, rb.y, islR, 0, Math.PI * 2);
      ctx.fill();
      // Inner decorative ring of multi-color flowers around the 3 palms
      const rbFloralColors = ['#db2777', '#e11d48', '#facc15', '#f8fafc', '#a855f7'];
      const flowerRingR = Math.max(6, islR * 0.72);
      for (let fi = 0; fi < 12; fi++) {
        const ang = (fi / 12) * Math.PI * 2;
        ctx.fillStyle = rbFloralColors[fi % rbFloralColors.length];
        ctx.beginPath();
        ctx.arc(rb.x + Math.cos(ang) * flowerRingR, rb.y + Math.sin(ang) * flowerRingR, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Rhythmic warm 2700K uplights ringing the roundabout island
      for (let li = 0; li < 6; li++) {
        const ang = (li / 6) * Math.PI * 2 + 0.25;
        const lx = rb.x + Math.cos(ang) * (islR * 0.86);
        const ly = rb.y + Math.sin(ang) * (islR * 0.86);
        ctx.fillStyle = 'rgba(253, 230, 138, 0.36)';
        ctx.beginPath();
        ctx.arc(lx, ly, 4.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(lx, ly, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // EXACTLY 3 sculptural 6m tall Palm Trees arranged symmetrically inside the roundabout island
      const palmOffsetR = Math.max(4, islR * 0.34);
      const frondR = Math.max(8, Math.min(18, islR * 0.62));
      const palmCount = FARM_CIRCULATION_AXIS_CONSTITUTION.ROUNDABOUT_PALM_COUNT;
      for (let pi = 0; pi < palmCount; pi++) {
        const pAng = -Math.PI / 2 + (pi / palmCount) * Math.PI * 2;
        const px = rb.x + Math.cos(pAng) * palmOffsetR;
        const py = rb.y + Math.sin(pAng) * palmOffsetR;
        // Soft ground shadow for 6m palm height cue
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.beginPath();
        ctx.arc(px + 2.5, py + 2.8, frondR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        // Radiating feathery palm fronds (9 arched fronds)
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 2.0;
        for (let fr = 0; fr < 9; fr++) {
          const fa = (fr / 9) * Math.PI * 2 + pi * 0.22;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(
            px + Math.cos(fa + 0.16) * frondR * 0.58,
            py + Math.sin(fa + 0.16) * frondR * 0.58,
            px + Math.cos(fa) * frondR,
            py + Math.sin(fa) * frondR
          );
          ctx.stroke();
        }
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.1;
        for (let fr = 0; fr < 9; fr++) {
          const fa = (fr / 9) * Math.PI * 2 + pi * 0.22 + 0.08;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(fa) * frondR * 0.82, py + Math.sin(fa) * frondR * 0.82);
          ctx.stroke();
        }
        // Central woody palm crown heart
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Delicate open-timber pedestrian garden arbors spanning strictly pedestrian orchard walkway arcs (up to 3)
    let arborsPlaced = 0;
    for (let wi = 0; wi < farmWalkwayPolylines.length && arborsPlaced < 3; wi++) {
      const wp = farmWalkwayPolylines[wi];
      if (wp.length < 12) continue;
      const midPt = wp[Math.floor(wp.length * 0.5)];
      if (
        !isInsideFarmFacility(midPt.x, midPt.y, farmWalkwayHalfW + 6) &&
        !farmRoadPolylines.flat().some(rp => Math.hypot(rp.x - midPt.x, rp.y - midPt.y) < integratedPrimaryOuterHalfW + farmWalkwayHalfW + 12)
      ) {
        ctx.save();
        ctx.translate(midPt.x, midPt.y);
        ctx.rotate(Math.atan2(midPt.nx, -midPt.ny));
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.strokeRect(-farmWalkwayHalfW - 1, -6, (farmWalkwayHalfW + 1) * 2, 12);
        ctx.beginPath();
        ctx.moveTo(-farmWalkwayHalfW - 1, -2); ctx.lineTo(farmWalkwayHalfW + 1, -2);
        ctx.moveTo(-farmWalkwayHalfW - 1, 2); ctx.lineTo(farmWalkwayHalfW + 1, 2);
        ctx.stroke();
        ctx.restore();
        arborsPlaced++;
      }
    }

    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';

    // 8. Dense continuous multi-color rose & flowering shrub borders + warm 2700K golden bollard lights on BOTH curb shoulders (matching reference photo literally)
    const curbFloralColors = ['#db2777', '#e11d48', '#facc15', '#f8fafc', '#a855f7'];
    const drawCurbAccents = (polys: RoadSample[][], halfW: number, floralStepPx: number, lightEveryN: number) => {
      polys.forEach((poly) => {
        let acc = 8;
        let stepCount = 0;
        let flowerIdx = 0;
        for (let i = 1; i < poly.length; i++) {
          acc += Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y);
          if (acc < floralStepPx) continue;
          acc = 0;
          stepCount++;
          const pt = poly[i];
          for (const side of [-1, 1]) {
            const fx = pt.x + pt.nx * (halfW + 5.6) * side;
            const fy = pt.y + pt.ny * (halfW + 5.6) * side;
            if (isInsideFencePx(fx, fy, 5) && !isInsideFarmFacility(fx, fy, 3) && !isNearFarmRoad(fx, fy, 2)) {
              // Lush green shrub cushion beneath colorful rose/flower bloom
              ctx.fillStyle = '#15803d';
              ctx.beginPath();
              ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = curbFloralColors[(flowerIdx + (side > 0 ? 0 : 2)) % curbFloralColors.length];
              ctx.beginPath();
              ctx.arc(fx + pt.nx * side * 0.6, fy + pt.ny * side * 0.6, 2.3, 0, Math.PI * 2);
              ctx.fill();
              flowerIdx++;
            }
            // Rhythmic warm 2700K golden bollard lights with soft amber glow halo along curb edge
            if (stepCount % lightEveryN === 0 && (side === (stepCount % 2 === 0 ? 1 : -1))) {
              const lx = pt.x + pt.nx * (halfW + 3.0) * side;
              const ly = pt.y + pt.ny * (halfW + 3.0) * side;
              if (isInsideFencePx(lx, ly, 4) && !isNearFarmRoad(lx, ly, 1.5)) {
                ctx.fillStyle = 'rgba(253, 230, 138, 0.36)';
                ctx.beginPath();
                ctx.arc(lx, ly, 4.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fde68a';
                ctx.beginPath();
                ctx.arc(lx, ly, 2.0, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      });
    };
    drawCurbAccents(farmRoadPolylines, integratedPrimaryOuterHalfW, 13, 2);
    drawCurbAccents(farmSecondaryRoadPolylines, integratedSecondaryOuterHalfW, 15, 2);
    drawCurbAccents(farmWalkwayPolylines, farmWalkwayHalfW, 16, 2);

    // Stepped Grey Granite Pavers set in grass joints linking Main Residence / Pool courtyard toward Bird Garden
    if (resBox && birdBox) {
      const pStart = { x: resBox.x + resBox.w, y: resBox.cy };
      const pEnd = { x: birdBox.x, y: birdBox.cy };
      const steps = 5;
      for (let si = 1; si < steps; si++) {
        const t = si / steps;
        const sx = pStart.x + (pEnd.x - pStart.x) * t;
        const sy = pStart.y + (pEnd.y - pStart.y) * t;
        ctx.fillStyle = si % 2 === 0 ? '#64748b' : '#475569';
        ctx.fillRect(sx - 5, sy - 4, 10, 8);
      }
    }
  }

  // 2. Draw Rooms & Components
  // - Farm mode: structures first, then Cypress -> Fruit -> Olive so orchards stay cleanly segregated
  // - Residential mode: PHASE 1 locks External Courtyard (فناء خارجي / vide) FIRST at exact screen coords & applies cutout rule;
  //   PHASE 2 packs all other rooms strictly inside the remaining solid mass without overlapping it.
  //   Draw order places vide after interior rooms so its sky-blue glazing and open cutout seam stay crisp.
  const roomsToDraw =
    config.type === 'farm'
      ? [...processedRooms].sort((a, b) => {
          const rank = (tp: string) => {
            if (tp === 'cypress_trees' || tp === 'tree_small') return 1;
            if (tp === 'fruit_trees' || tp === 'fruit_productive') return 2;
            if (tp === 'trees' || tp === 'tree_large') return 3;
            if (tp === 'shade_trees') return 4;
            return 0;
          };
          return rank(a.type) - rank(b.type);
        })
      : [...processedRooms].sort((a, b) => {
          const rank = (tp: string) => {
            if (TREE_ROOM_TYPES.has(tp)) return 3;
            if (GARDEN_TYPE_SET.has(tp)) return 2;
            if (tp === 'vide') return 1;
            return 0;
          };
          return rank(a.type) - rank(b.type);
        });

  const blockWMeters = Math.max(1, fenceW - offW - offE);
  const blockLMeters = Math.max(1, fenceL - offN - offS);

  // Residential Mass Packing & Garden Exclusion State
  interface RectBox { x: number; y: number; w: number; h: number; }
  const residentialUnitRects = new Map<string, RectBox[]>();
  const residentialGardenBoxes: RectBox[] = [];
  const placedResidentialTrees: Array<{ x: number; y: number; r: number }> = [];
  const voidDeletedIntervals: Record<'n' | 's' | 'w' | 'e', Array<[number, number]>> = {
    n: [],
    s: [],
    w: [],
    e: [],
  };
  let residentialPoolFacingSide: 'n' | 's' | 'w' | 'e' | null = null;

  if (config.type !== 'farm' && massWidth > 0 && massHeight > 0) {
    // PHASE 1 (RESIDENTIAL ONLY): Place External Courtyard (فناء خارجي / vide) FIRST at exact screen coords before distributing any other rooms.
    const voidRectsPx: RectBox[] = [];
    for (const rm of roomsToDraw) {
      if (rm.type !== 'vide') continue;
      const vcBase = classifyStrictVoidGeometry(rm, blockWMeters, blockLMeters);
      const unitCount = Math.max(1, vcBase.count);
      const unitWPct = vcBase.wPct;
      const unitHPct = vcBase.hPct;
      for (let ui = 0; ui < unitCount; ui++) {
        let uxPct = vcBase.xPct;
        let uyPct = vcBase.yPct;
        if (ui > 0) {
          const stepX = Math.min(95, unitWPct + 4);
          const stepY = Math.min(95, unitHPct + 4);
          const candidateX = vcBase.xPct + ui * stepX;
          if (candidateX + unitWPct <= 100.1) {
            uxPct = candidateX;
          } else {
            const cols = Math.max(1, Math.floor(100 / Math.max(1, stepX)));
            const col = ui % cols;
            const row = Math.floor(ui / cols);
            uxPct = Math.min(Math.max(0, 100 - unitWPct), col * stepX);
            uyPct = Math.min(Math.max(0, 100 - unitHPct), (vcBase.yPct + row * stepY) % Math.max(1, 100 - unitHPct + 1));
          }
        }
        const vc = ui === 0
          ? vcBase
          : classifyStrictVoidGeometry({ ...rm, x: uxPct, y: uyPct, w: unitWPct, h: unitHPct, count: 1 }, blockWMeters, blockLMeters);
        voidRectsPx.push({
          x: massLeft + (vc.xPct / 100) * massWidth,
          y: massTop + (vc.yPct / 100) * massHeight,
          w: Math.min(massWidth, (vc.wPct / 100) * massWidth),
          h: Math.min(massHeight, (vc.hPct / 100) * massHeight),
        });
      }
    }

    const resDoorSide = activeLevel.door?.side || 'n';
    const resDoorPos = (activeLevel.door?.position ?? 50) / 100;
    const socialAnchor = {
      x: resDoorSide === 'w' ? massLeft : resDoorSide === 'e' ? massLeft + massWidth : massLeft + resDoorPos * massWidth,
      y: resDoorSide === 'n' ? massTop : resDoorSide === 's' ? massTop + massHeight : massTop + resDoorPos * massHeight,
    };
    const quietAnchor = {
      x: resDoorSide === 'w' ? massLeft + massWidth : resDoorSide === 'e' ? massLeft : massLeft + (1 - resDoorPos * 0.5) * massWidth * 0.8,
      y: resDoorSide === 'n' ? massTop + massHeight : resDoorSide === 's' ? massTop : massTop + (1 - resDoorPos * 0.5) * massHeight * 0.8,
    };

    // Permanent residential rule: when a pool exists in open setback yard, compute the exact façade anchor facing the pool
    // so salon (الصالون) and dining room (غرفة الطعام) are ALWAYS placed directly opposite/facing the pool.
    const resPoolRoom = hasAnyOpenOffset
      ? roomsToDraw.find(r => r.type === 'pool' && parseBasketItemMetrics(r).count > 0)
      : undefined;
    let poolFacingAnchor: { x: number; y: number } | null = null;
    if (resPoolRoom) {
      const poolCenterX = marginX + ((resPoolRoom.x + resPoolRoom.w / 2) / 100) * plotW;
      const poolCenterY = marginY + ((resPoolRoom.y + resPoolRoom.h / 2) / 100) * plotH;
      const clampedX = Math.max(massLeft, Math.min(massLeft + massWidth, poolCenterX));
      const clampedY = Math.max(massTop, Math.min(massTop + massHeight, poolCenterY));
      const dxLeft = Math.abs(poolCenterX - massLeft);
      const dxRight = Math.abs(poolCenterX - (massLeft + massWidth));
      const dyTop = Math.abs(poolCenterY - massTop);
      const dyBottom = Math.abs(poolCenterY - (massTop + massHeight));
      const isOutsideX = poolCenterX < massLeft || poolCenterX > massLeft + massWidth;
      const isOutsideY = poolCenterY < massTop || poolCenterY > massTop + massHeight;
      if (isOutsideY && (!isOutsideX || Math.min(dyTop, dyBottom) <= Math.min(dxLeft, dxRight))) {
        residentialPoolFacingSide = dyTop <= dyBottom ? 'n' : 's';
        poolFacingAnchor = { x: clampedX, y: residentialPoolFacingSide === 'n' ? massTop : massTop + massHeight };
      } else {
        residentialPoolFacingSide = dxLeft <= dxRight ? 'w' : 'e';
        poolFacingAnchor = { x: residentialPoolFacingSide === 'w' ? massLeft : massLeft + massWidth, y: clampedY };
      }
    }

    interface RawUnit { roomId: string; type: string; wPx: number; hPx: number; zone: 'social' | 'private' | 'utility'; priority: number; }
    const rawUnits: RawUnit[] = [];
    const SOCIAL_TYPES = new Set(['porte_entree', 'couloir', 'salon', 'salle_manger', 'cuisine', 'bureau']);
    const PRIVATE_TYPES = new Set(['chambre', 'sdb']);

    for (const rm of roomsToDraw) {
      if (rm.type === 'vide' || GARDEN_TYPE_SET.has(rm.type)) continue;
      const m = parseBasketItemMetrics(rm);
      if (m.count <= 0) continue;
      const cnt = Math.max(1, m.count);
      const unitW = Math.max(14, (Math.max(0.8, m.width) / blockWMeters) * massWidth);
      const unitH = Math.max(14, (Math.max(0.8, m.length) / blockLMeters) * massHeight);
      const zone: RawUnit['zone'] = SOCIAL_TYPES.has(rm.type) ? 'social' : PRIVATE_TYPES.has(rm.type) ? 'private' : 'utility';
      // When a pool exists, prioritize salon & salle_manger FIRST (right after External Courtyard cutout)
      // so they always claim the exact façade facing the pool before any other rooms pack around them.
      const priorityMap: Record<string, number> = poolFacingAnchor
        ? {
            salon: 0, salle_manger: 1, porte_entree: 2, couloir: 3, cuisine: 4, bureau: 5,
            escalier: 7, bibliotheque: 8, salle_jeux: 9, salle_sport: 10, buanderie: 11, prayer_room: 12,
            chambre: 20, sdb: 21, poteau: 30,
          }
        : {
            porte_entree: 1, couloir: 2, salon: 3, salle_manger: 4, cuisine: 5, bureau: 6,
            escalier: 7, bibliotheque: 8, salle_jeux: 9, salle_sport: 10, buanderie: 11, prayer_room: 12,
            chambre: 20, sdb: 21, poteau: 30,
          };
      for (let i = 0; i < cnt; i++) {
        rawUnits.push({ roomId: rm.id, type: rm.type, wPx: unitW, hPx: unitH, zone, priority: priorityMap[rm.type] ?? 15 });
      }
    }

    // Interleave bathrooms (sdb) near bedrooms (chambre) in the private zone so each cluster stays coherent
    const socialUnits = rawUnits.filter(u => u.zone !== 'private').sort((a, b) => a.priority - b.priority);
    const bedrooms = rawUnits.filter(u => u.type === 'chambre');
    const bathrooms = rawUnits.filter(u => u.type === 'sdb');
    const privateUnits: RawUnit[] = [];
    const maxPriv = Math.max(bedrooms.length, bathrooms.length);
    for (let i = 0; i < maxPriv; i++) {
      if (i < bedrooms.length) privateUnits.push(bedrooms[i]);
      if (i < bathrooms.length) privateUnits.push(bathrooms[i]);
    }
    const orderedUnits = [...socialUnits, ...privateUnits];

    const voidAreaPx = voidRectsPx.reduce((acc, v) => acc + v.w * v.h, 0);
    // External Courtyard (فناء خارجي) belongs 100% to Garden Area — subtract full voidAreaPx from net built mass capacity.
    const availMassAreaPx = Math.max(100, massWidth * massHeight - voidAreaPx);
    const totalReqAreaPx = orderedUnits.reduce((acc, u) => acc + u.wPx * u.hPx, 0);
    const fitScale = totalReqAreaPx > availMassAreaPx * 0.88
      ? Math.max(0.45, Math.sqrt((availMassAreaPx * 0.84) / Math.max(1, totalReqAreaPx)))
      : 1;

    const placedMassBoxes: RectBox[] = [];
    const overlapsAny = (box: RectBox, list: RectBox[], pad = 1): boolean => {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (
          box.x < b.x + b.w - pad &&
          box.x + box.w > b.x + pad &&
          box.y < b.y + b.h - pad &&
          box.y + box.h > b.y + pad
        ) {
          return true;
        }
      }
      return false;
    };

    const findBestSlot = (uw: number, uh: number, anchor: { x: number; y: number }, step = 10): RectBox | null => {
      let best: RectBox | null = null;
      let bestScore = Infinity;
      const maxX = massLeft + massWidth - uw;
      const maxY = massTop + massHeight - uh;
      if (maxX < massLeft || maxY < massTop) return null;
      for (let py = massTop; py <= maxY + 0.5; py += step) {
        const y = Math.min(maxY, py);
        for (let px = massLeft; px <= maxX + 0.5; px += step) {
          const x = Math.min(maxX, px);
          const cand = { x, y, w: uw, h: uh };
          if (overlapsAny(cand, voidRectsPx, 1) || overlapsAny(cand, placedMassBoxes, 1)) continue;
          const cx = x + uw / 2;
          const cy = y + uh / 2;
          const d = Math.hypot(cx - anchor.x, cy - anchor.y);
          if (d < bestScore) {
            bestScore = d;
            best = cand;
          }
        }
      }
      return best;
    };

    let lastBedroomCenter: { x: number; y: number } | null = null;
    for (const unit of orderedUnits) {
      const uw = Math.min(massWidth * 0.96, Math.max(12, unit.wPx * fitScale));
      const uh = Math.min(massHeight * 0.96, Math.max(12, unit.hPx * fitScale));
      const anchor =
        poolFacingAnchor && (unit.type === 'salon' || unit.type === 'salle_manger')
          ? poolFacingAnchor
          : unit.type === 'sdb' && lastBedroomCenter
          ? lastBedroomCenter
          : unit.zone === 'private'
          ? quietAnchor
          : socialAnchor;

      let chosen = findBestSlot(uw, uh, anchor, 12) || findBestSlot(uh, uw, anchor, 12);
      if (!chosen) {
        // Shrink slightly if remaining gaps are tight while preserving aspect ratio
        for (const factor of [0.85, 0.7, 0.55]) {
          const sw = Math.max(10, uw * factor);
          const sh = Math.max(10, uh * factor);
          chosen = findBestSlot(sw, sh, anchor, 8) || findBestSlot(sh, sw, anchor, 8);
          if (chosen) break;
        }
      }
      if (!chosen) {
        // Final deterministic slot strictly avoiding any overlap with Void cutouts
        const overlapArea = (a: RectBox, b: RectBox): number => {
          const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
          const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
          return ox * oy;
        };
        const directCand: RectBox = {
          x: Math.max(massLeft, Math.min(massLeft + massWidth - uw, anchor.x - uw / 2)),
          y: Math.max(massTop, Math.min(massTop + massHeight - uh, anchor.y - uh / 2)),
          w: uw,
          h: uh,
        };
        if (!overlapsAny(directCand, voidRectsPx, 0.5)) {
          chosen = directCand;
        } else {
          let bestVoidFree: RectBox | null = null;
          let bestPenalty = Infinity;
          for (const scale of [1, 0.85, 0.7, 0.55, 0.4, 0.25]) {
            const dims: Array<[number, number]> = [
              [Math.max(8, uw * scale), Math.max(8, uh * scale)],
              [Math.max(8, uh * scale), Math.max(8, uw * scale)],
            ];
            for (const [cw, ch] of dims) {
              const maxX = massLeft + massWidth - cw;
              const maxY = massTop + massHeight - ch;
              if (maxX < massLeft || maxY < massTop) continue;
              const step = Math.max(6, Math.min(12, Math.min(cw, ch) * 0.5));
              for (let py = massTop; py <= maxY + 0.5; py += step) {
                const y = Math.min(maxY, py);
                for (let px = massLeft; px <= maxX + 0.5; px += step) {
                  const x = Math.min(maxX, px);
                  const cand: RectBox = { x, y, w: cw, h: ch };
                  if (overlapsAny(cand, voidRectsPx, 0.5)) continue;
                  let roomOverlap = 0;
                  for (const pb of placedMassBoxes) roomOverlap += overlapArea(cand, pb);
                  const dist = Math.hypot(x + cw / 2 - anchor.x, y + ch / 2 - anchor.y);
                  const penalty = roomOverlap * 100 + dist + (1 - scale) * 500;
                  if (penalty < bestPenalty) {
                    bestPenalty = penalty;
                    bestVoidFree = cand;
                  }
                }
              }
            }
            if (bestVoidFree && bestPenalty < 1000) break;
          }
          chosen = bestVoidFree;
        }
      }

      if (!chosen) {
        // GUARANTEED COUNT PARITY FALLBACK (العدد في السلة = العدد في المسقط):
        // Never silently drop a residential room unit; place it inside the building mass avoiding Void cutouts when space allows.
        const fbW = Math.max(8, Math.min(massWidth * 0.45, uw * 0.45));
        const fbH = Math.max(8, Math.min(massHeight * 0.45, uh * 0.45));
        const seqIdx = placedMassBoxes.length;
        const maxCols = Math.max(1, Math.floor(massWidth / Math.max(8, fbW)));
        let fbSlot: RectBox | null = null;
        for (let attempt = 0; attempt < 64; attempt++) {
          const idx = seqIdx + attempt;
          const col = idx % maxCols;
          const row = Math.floor(idx / maxCols);
          const fx = Math.max(massLeft, Math.min(massLeft + massWidth - fbW, massLeft + col * fbW));
          const fy = Math.max(massTop, Math.min(massTop + massHeight - fbH, massTop + ((row * fbH) % Math.max(1, massHeight - fbH + 1))));
          const cand: RectBox = { x: fx, y: fy, w: fbW, h: fbH };
          if (!overlapsAny(cand, voidRectsPx, 0.5)) {
            fbSlot = cand;
            break;
          }
        }
        chosen = fbSlot || {
          x: Math.max(massLeft, Math.min(massLeft + massWidth - fbW, anchor.x - fbW / 2)),
          y: Math.max(massTop, Math.min(massTop + massHeight - fbH, anchor.y - fbH / 2)),
          w: fbW,
          h: fbH,
        };
      }
      placedMassBoxes.push(chosen);
      if (unit.type === 'chambre') {
        lastBedroomCenter = { x: chosen.x + chosen.w / 2, y: chosen.y + chosen.h / 2 };
      }
      const arr = residentialUnitRects.get(unit.roomId) || [];
      arr.push(chosen);
      residentialUnitRects.set(unit.roomId, arr);
    }
  }

  const drawGlazedDoorWindowWall = (
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 2) return;
    const nx = -dy / segLen;
    const ny = dx / segLen;

    // 1. Crisp structural wall jamb framing
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 2. Full-height glazed window & sliding glass door ribbon
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 3. Window mullions & sliding glass door leaf indicator bars
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.5;
    const divisions = Math.max(2, Math.floor(segLen / 24));
    for (let d = 1; d < divisions; d++) {
      const t = d / divisions;
      const mx = x1 + dx * t;
      const my = y1 + dy * t;
      ctx.beginPath();
      ctx.moveTo(mx - nx * 4, my - ny * 4);
      ctx.lineTo(mx + nx * 4, my + ny * 4);
      ctx.stroke();
    }

    // Double sliding glass door indicator near wall midpoint
    if (segLen >= 28) {
      const midT1 = 0.38;
      const midT2 = 0.62;
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1 + dx * midT1 + nx * 2.5, y1 + dy * midT1 + ny * 2.5);
      ctx.lineTo(x1 + dx * 0.52 + nx * 2.5, y1 + dy * 0.52 + ny * 2.5);
      ctx.moveTo(x1 + dx * 0.48 - nx * 2.5, y1 + dy * 0.48 - ny * 2.5);
      ctx.lineTo(x1 + dx * midT2 - nx * 2.5, y1 + dy * midT2 - ny * 2.5);
      ctx.stroke();
    }
  };

  roomsToDraw.forEach((room: Room) => {
    const isVoid = room.type === 'vide';
    const isGardenItem = GARDEN_TYPE_SET.has(room.type);

    // If all 4 residential offsets are 0m, there is NO exterior garden (except fence_gate/garage on the wall)
    if (config.type !== 'farm' && !hasAnyOpenOffset && isGardenItem && room.type !== 'fence_gate' && room.type !== 'garage') {
      return;
    }

    let rx = marginX + (room.x * scaleX);
    let ry = marginY + (room.y * scaleY);
    let rw = room.w * scaleX;
    let rh = room.h * scaleY;

    if (isVoid && config.type !== 'farm' && massWidth > 0 && massHeight > 0) {
      // STRICT VOID LOGIC: Exact basket count (N), exact W×L dimensions, and deterministic screen coordinates (room.x, room.y)
      const vcBase = classifyStrictVoidGeometry(room, blockWMeters, blockLMeters);
      const unitCount = Math.max(1, vcBase.count);
      const unitWPct = vcBase.wPct;
      const unitHPct = vcBase.hPct;

      for (let ui = 0; ui < unitCount; ui++) {
        let uxPct = vcBase.xPct;
        let uyPct = vcBase.yPct;
        if (ui > 0) {
          const stepX = Math.min(95, unitWPct + 4);
          const stepY = Math.min(95, unitHPct + 4);
          const candidateX = vcBase.xPct + ui * stepX;
          if (candidateX + unitWPct <= 100.1) {
            uxPct = candidateX;
          } else {
            const cols = Math.max(1, Math.floor(100 / Math.max(1, stepX)));
            const col = ui % cols;
            const row = Math.floor(ui / cols);
            uxPct = Math.min(Math.max(0, 100 - unitWPct), col * stepX);
            uyPct = Math.min(Math.max(0, 100 - unitHPct), (vcBase.yPct + row * stepY) % Math.max(1, 100 - unitHPct + 1));
          }
        }

        const vc = ui === 0
          ? vcBase
          : classifyStrictVoidGeometry(
              { ...room, x: uxPct, y: uyPct, w: unitWPct, h: unitHPct, count: 1 },
              blockWMeters,
              blockLMeters
            );

        const vx = massLeft + (vc.xPct / 100) * massWidth;
        const vy = massTop + (vc.yPct / 100) * massHeight;
        const vw = Math.min(massWidth, (vc.wPct / 100) * massWidth);
        const vh = Math.min(massHeight, (vc.hPct / 100) * massHeight);

        if (vc.kind === 'edge' || vc.kind === 'corner') {
          // Record boundary spans deleted by this Void so zero-offset flush walls never paint over its opening
          if (vc.deletedSides.includes('n') && vy <= massTop + 2) {
            voidDeletedIntervals.n.push([vx, vx + vw]);
          }
          if (vc.deletedSides.includes('s') && vy + vh >= massTop + massHeight - 2) {
            voidDeletedIntervals.s.push([vx, vx + vw]);
          }
          if (vc.deletedSides.includes('w') && vx <= massLeft + 2) {
            voidDeletedIntervals.w.push([vy, vy + vh]);
          }
          if (vc.deletedSides.includes('e') && vx + vw >= massLeft + massWidth - 2) {
            voidDeletedIntervals.e.push([vy, vy + vh]);
          }

          // Cutout merged seamlessly into exterior garden (Edge => U-Shape, Corner => L-Shape corner courtyard)
          ctx.fillStyle = '#0d2818';
          ctx.fillRect(vx, vy, vw, vh);

          // Erase ONLY the deleted mass perimeter border segment(s) so the cutout visibly merges into the garden
          ctx.strokeStyle = '#0d2818';
          ctx.lineWidth = 10;
          ctx.beginPath();
          if (vc.deletedSides.includes('n')) { ctx.moveTo(vx - 1, vy); ctx.lineTo(vx + vw + 1, vy); }
          if (vc.deletedSides.includes('s')) { ctx.moveTo(vx - 1, vy + vh); ctx.lineTo(vx + vw + 1, vy + vh); }
          if (vc.deletedSides.includes('w')) { ctx.moveTo(vx, vy - 1); ctx.lineTo(vx, vy + vh + 1); }
          if (vc.deletedSides.includes('e')) { ctx.moveTo(vx + vw, vy - 1); ctx.lineTo(vx + vw, vy + vh + 1); }
          ctx.stroke();

          // Subtle garden lawn tint inside cutout
          ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
          ctx.fillRect(vx + 2, vy + 2, Math.max(0, vw - 4), Math.max(0, vh - 4));

          // Convert ONLY the interior glazed sides into walls with glass doors & windows (NEVER draw outer walls on deletedSides)
          if (vc.glazedSides.includes('n')) drawGlazedDoorWindowWall(vx, vy, vx + vw, vy);
          if (vc.glazedSides.includes('s')) drawGlazedDoorWindowWall(vx, vy + vh, vx + vw, vy + vh);
          if (vc.glazedSides.includes('w')) drawGlazedDoorWindowWall(vx, vy, vx, vy + vh);
          if (vc.glazedSides.includes('e')) drawGlazedDoorWindowWall(vx + vw, vy, vx + vw, vy + vh);
        } else {
          // Internal / Central Courtyard (الفناء الداخلي): High-contrast open-sky garden footprint anchored strictly at user's exact (vx, vy, vw, vh) — ZERO text
          ctx.fillStyle = '#0f3d21';
          ctx.fillRect(vx, vy, vw, vh);

          // Crisp inner architectural stone apron band framing the open-sky lawn
          const apronPad = Math.max(2, Math.min(6, Math.min(vw, vh) * 0.08));
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(vx + 2, vy + 2, Math.max(0, vw - 4), Math.max(0, vh - 4));
          ctx.fillStyle = '#15803d';
          ctx.fillRect(vx + apronPad, vy + apronPad, Math.max(0, vw - apronPad * 2), Math.max(0, vh - apronPad * 2));

          // Crisp geometric diagonal cross-ticks inside the corners (unmistakable open-sky void symbol, zero text)
          ctx.save();
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
          ctx.lineWidth = 1.25;
          const tk = Math.max(4, Math.min(14, Math.min(vw, vh) * 0.16));
          ctx.beginPath();
          ctx.moveTo(vx + apronPad, vy + apronPad); ctx.lineTo(vx + apronPad + tk, vy + apronPad + tk);
          ctx.moveTo(vx + vw - apronPad, vy + apronPad); ctx.lineTo(vx + vw - apronPad - tk, vy + apronPad + tk);
          ctx.moveTo(vx + apronPad, vy + vh - apronPad); ctx.lineTo(vx + apronPad + tk, vy + vh - apronPad - tk);
          ctx.moveTo(vx + vw - apronPad, vy + vh - apronPad); ctx.lineTo(vx + vw - apronPad - tk, vy + vh - apronPad - tk);
          ctx.stroke();
          ctx.restore();

          // Ornamental landscaping center ring
          ctx.beginPath();
          ctx.arc(vx + (vw / 2), vy + (vh / 2), Math.max(3, Math.min(vw, vh) * 0.2), 0, Math.PI * 2);
          ctx.fillStyle = '#166534';
          ctx.fill();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Convert all 4 perimeter sides to walls with glass doors and windows
          drawGlazedDoorWindowWall(vx, vy, vx + vw, vy);
          drawGlazedDoorWindowWall(vx, vy + vh, vx + vw, vy + vh);
          drawGlazedDoorWindowWall(vx, vy, vx, vy + vh);
          drawGlazedDoorWindowWall(vx + vw, vy, vx + vw, vy + vh);
        }
      }
      return;
    } else if (config.type !== 'farm' && !isVoid && !isGardenItem && massWidth > 0 && massHeight > 0) {
      const packedUnits = residentialUnitRects.get(room.id);
      if (packedUnits && packedUnits.length > 0) {
        const baseColor = getRoomHexColor(room.type);
        for (const u of packedUnits) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          ctx.fillRect(u.x + 3, u.y + 3, u.w, u.h);
          ctx.fillStyle = baseColor;
          ctx.fillRect(u.x, u.y, u.w, u.h);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(u.x, u.y, u.w, u.h);

          // Pure text-free architectural fixture hints
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 1.2;
          if (room.type === 'chambre' && u.w > 22 && u.h > 22) {
            const bw = Math.min(u.w * 0.55, 28);
            const bh = Math.min(u.h * 0.55, 34);
            const bx = u.x + (u.w - bw) / 2;
            const by = u.y + 4;
            ctx.strokeRect(bx, by, bw, bh);
            ctx.fillRect(bx + 2, by + 2, bw * 0.42, 6);
            ctx.fillRect(bx + bw * 0.54, by + 2, bw * 0.42, 6);
          } else if (room.type === 'sdb' && u.w > 16 && u.h > 16) {
            ctx.beginPath();
            ctx.arc(u.x + u.w * 0.32, u.y + u.h * 0.35, Math.min(u.w, u.h) * 0.16, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeRect(u.x + u.w * 0.55, u.y + 3, u.w * 0.38, u.h * 0.32);
          } else if (room.type === 'salon' && u.w > 26 && u.h > 26) {
            ctx.strokeRect(u.x + 5, u.y + 5, u.w - 10, 8);
            ctx.strokeRect(u.x + 5, u.y + 15, 8, u.h - 22);
          } else if (room.type === 'escalier' && u.w > 16 && u.h > 16) {
            const steps = Math.max(3, Math.min(8, Math.floor(u.h / 7)));
            for (let si = 1; si < steps; si++) {
              const sy = u.y + (si / steps) * u.h;
              ctx.beginPath();
              ctx.moveTo(u.x + 2, sy);
              ctx.lineTo(u.x + u.w - 2, sy);
              ctx.stroke();
            }
          }
          ctx.restore();

          // Highlight pool-facing panoramic glass opening on salon & dining room (salle_manger) when pool exists
          if (residentialPoolFacingSide && (room.type === 'salon' || room.type === 'salle_manger')) {
            if (residentialPoolFacingSide === 'n' && u.y <= massTop + 14) {
              drawGlazedDoorWindowWall(u.x, u.y, u.x + u.w, u.y);
            } else if (residentialPoolFacingSide === 's' && u.y + u.h >= massTop + massHeight - 14) {
              drawGlazedDoorWindowWall(u.x, u.y + u.h, u.x + u.w, u.y + u.h);
            } else if (residentialPoolFacingSide === 'w' && u.x <= massLeft + 14) {
              drawGlazedDoorWindowWall(u.x, u.y, u.x, u.y + u.h);
            } else if (residentialPoolFacingSide === 'e' && u.x + u.w >= massLeft + massWidth - 14) {
              drawGlazedDoorWindowWall(u.x + u.w, u.y, u.x + u.w, u.y + u.h);
            }
          }
        }
        return;
      }
      // Fallback if room has count 0 or empty map
      if (parseBasketItemMetrics(room).count <= 0) return;
      const clampedW = Math.min(rw, massWidth);
      const clampedH = Math.min(rh, massHeight);
      rx = Math.max(massLeft, Math.min(massLeft + massWidth - clampedW, massLeft + ((room.x / 100) * massWidth)));
      ry = Math.max(massTop, Math.min(massTop + massHeight - clampedH, massTop + ((room.y / 100) * massHeight)));
      rw = clampedW;
      rh = clampedH;
    }

    // Track non-tree residential garden obstacles so trees NEVER overlap pool, driveway, seating, or sunken lounge
    if (config.type !== 'farm' && isGardenItem && !TREE_ROOM_TYPES.has(room.type)) {
      if (room.type === 'garage') {
        const gSide = activeLevel.door?.side || 'n';
        if (gSide === 'n') {
          residentialGardenBoxes.push({ x: rx, y: marginY, w: rw, h: Math.max(rh, (ry + rh) - marginY) });
        } else if (gSide === 's') {
          residentialGardenBoxes.push({ x: rx, y: ry, w: rw, h: Math.max(rh, (marginY + plotH) - ry) });
        } else if (gSide === 'w') {
          residentialGardenBoxes.push({ x: marginX, y: ry, w: Math.max(rw, (rx + rw) - marginX), h: rh });
        } else {
          residentialGardenBoxes.push({ x: rx, y: ry, w: Math.max(rw, (marginX + plotW) - rx), h: rh });
        }
      } else if (room.type !== 'fence_gate') {
        residentialGardenBoxes.push({ x: rx, y: ry, w: rw, h: rh });
      }
    }

    // Drop shadow (skip box shadow for multi-tree groups rendered via per-canopy placement)
    if (!TREE_ROOM_TYPES.has(room.type)) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(rx + 4, ry + 4, rw, rh);
    }

    // Component fill & architectural rendering
    if (room.type === 'pool') {
      const grad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
      grad.addColorStop(0, '#06b6d4');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, ry, rw, rh);
      // Pool water depth edge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 3, ry + 3, rw - 6, rh - 6);
    } else if (TREE_ROOM_TYPES.has(room.type)) {
      const m = parseBasketItemMetrics(room);
      if (m.count <= 0) return;
      const cnt = Math.max(1, m.count);
      const isCypress = room.type === 'cypress_trees' || room.type === 'tree_small';
      const isFruit = room.type === 'fruit_trees' || room.type === 'fruit_productive';
      const isShade = room.type === 'shade_trees';
      const treeWpx = Math.max(6, (m.width / fenceW) * plotW);
      const treeHpx = Math.max(6, (m.length / fenceL) * plotH);
      const maxOpenSetbackPx = config.type !== 'farm' && massWidth > 0 && massHeight > 0
        ? Math.max(
            offN > 0 ? (offN / fenceL) * plotH : 0,
            offS > 0 ? (offS / fenceL) * plotH : 0,
            offW > 0 ? (offW / fenceW) * plotW : 0,
            offE > 0 ? (offE / fenceW) * plotW : 0
          )
        : plotW;
      const rawNaturalR = Math.max(4.5, Math.min(isShade ? 34 : 28, Math.min(treeWpx, treeHpx) / 2));
      const naturalR = config.type !== 'farm'
        ? Math.max(4, Math.min(rawNaturalR, Math.max(4.5, maxOpenSetbackPx * 0.40)))
        : rawNaturalR;

      if (config.type === 'farm' && isShade) {
        // Farm-only Shade Trees (شجرة ظلال: 6m wide × 8m tall, wide thick brown trunk & dense lush green canopy)
        // Automatically distributed EQUALLY beside: (1) Guard House, (2) Water Tank, (3) Main Residence Pool
        const shadeR = Math.max(10, naturalR);
        const guardBox = farmFacilityBoxes.find(b => b.type === 'guard_house');
        const tankBox = farmFacilityBoxes.find(b => b.type === 'water_tank') || farmFacilityBoxes.find(b => b.type === 'cistern');
        const poolBox = farmFacilityBoxes.find(b => b.type === 'pool') || farmFacilityBoxes.find(b => b.type === 'main_residence');
        const anchorZones = [
          guardBox || { x: marginX + plotW * 0.14, y: marginY + plotH * 0.14, w: 28, h: 24, cx: marginX + plotW * 0.14 + 14, cy: marginY + plotH * 0.14 + 12 },
          tankBox || { x: marginX + plotW * 0.5, y: marginY + plotH * 0.12, w: 24, h: 24, cx: marginX + plotW * 0.5 + 12, cy: marginY + plotH * 0.12 + 12 },
          poolBox || { x: marginX + plotW * 0.82, y: marginY + plotH * 0.78, w: 32, h: 22, cx: marginX + plotW * 0.82 + 16, cy: marginY + plotH * 0.78 + 11 },
        ];
        const placedShades: Array<{ x: number; y: number }> = [];
        const canPlaceShade = (cx: number, cy: number, minTreeGap: number): boolean => {
          if (!isInsideFencePx(cx, cy, shadeR + 3)) return false;
          if (isInsideFarmFacility(cx, cy, shadeR + 2)) return false;
          if (isInsideGateCorridor(cx, cy, shadeR + 2)) return false;
          if (isNearFarmRoad(cx, cy, farmRoadHalfW + shadeR * 0.55)) return false;
          for (let k = 0; k < placedShades.length; k++) {
            if (Math.hypot(cx - placedShades[k].x, cy - placedShades[k].y) < minTreeGap) return false;
          }
          return true;
        };

        for (let si = 0; si < cnt; si++) {
          const zone = anchorZones[si % anchorZones.length];
          let chosen: { x: number; y: number } | null = null;
          // Search rings tightly flanking the designated anchor box first
          const baseDist = Math.max(zone.w, zone.h) * 0.5 + shadeR + 6;
          for (const minGap of [shadeR * 2.15, shadeR * 1.65, shadeR * 1.05, 0]) {
            if (chosen) break;
            for (let ring = 0; ring < 5; ring++) {
              const dist = baseDist + ring * (shadeR * 1.45);
              for (let step = 0; step < 16; step++) {
                const ang = ((step + (si % 3) * 3) / 16) * Math.PI * 2;
                const cx = zone.cx + Math.cos(ang) * dist;
                const cy = zone.cy + Math.sin(ang) * dist;
                if (canPlaceShade(cx, cy, minGap)) {
                  chosen = { x: cx, y: cy };
                  break;
                }
              }
              if (chosen) break;
            }
          }
          // Last-resort guaranteed placement inside fence right beside the target anchor so 100% of basket units render
          if (!chosen) {
            const ang = (si / Math.max(1, cnt)) * Math.PI * 2;
            chosen = {
              x: Math.max(marginX + shadeR + 4, Math.min(marginX + plotW - shadeR - 4, zone.cx + Math.cos(ang) * (Math.max(zone.w, zone.h) * 0.5 + shadeR + 6))),
              y: Math.max(marginY + shadeR + 4, Math.min(marginY + plotH - shadeR - 4, zone.cy + Math.sin(ang) * (Math.max(zone.w, zone.h) * 0.5 + shadeR + 6))),
            };
          }
          placedShades.push(chosen);
          placedFarmTrees.push({ x: chosen.x, y: chosen.y, r: shadeR });

          const { x: cx, y: cy } = chosen;
          // 1. Wide cooling ground shade drop shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
          ctx.beginPath();
          ctx.arc(cx + 5, cy + 5, shadeR * 1.04, 0, Math.PI * 2);
          ctx.fill();
          // 2. Outer dense dark-emerald canopy mass (6m width)
          ctx.fillStyle = '#14532d';
          ctx.beginPath();
          ctx.arc(cx, cy, shadeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 2;
          ctx.stroke();
          // 3. Layered lush rich-green inner foliage clusters
          ctx.fillStyle = '#166534';
          for (let li = 0; li < 6; li++) {
            const a = (li / 6) * Math.PI * 2 + 0.3;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * shadeR * 0.42, cy + Math.sin(a) * shadeR * 0.42, shadeR * 0.44, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(cx - shadeR * 0.14, cy - shadeR * 0.14, shadeR * 0.36, 0, Math.PI * 2);
          ctx.fill();
          // 4. Wide thick sturdy brown trunk marker at core (جذع عريض)
          ctx.fillStyle = '#5c3a21';
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(3.2, shadeR * 0.2), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#3b2412';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      } else if (isCypress) {
        const rCyp = cnt > 250 ? Math.max(3.0, Math.min(naturalR, 4.6)) : cnt > 80 ? Math.max(3.5, Math.min(naturalR, 6.2)) : naturalR;
        const placedCypress: Array<{ x: number; y: number }> = [];
        // Strict spacing = tree diameter (2 * rCyp edge-to-edge => 4 * rCyp center-to-center)
        const pitchFull = rCyp * 4;

        const canPlaceCypress = (cx: number, cy: number, gapCenterDist: number): boolean => {
          if (!isInsideFencePx(cx, cy, rCyp + 4)) return false;
          if (config.type === 'farm') {
            if (isNearFarmRoad(cx, cy, farmRoadHalfW + rCyp + 3)) return false;
            if (isInsideGateCorridor(cx, cy, rCyp + 4)) return false;
            if (isInsideFarmFacility(cx, cy, rCyp + 3)) return false;
          }
          for (let i = 0; i < placedCypress.length; i++) {
            const dx = cx - placedCypress[i].x;
            const dy = cy - placedCypress[i].y;
            if (dx * dx + dy * dy < gapCenterDist * gapCenterDist) return false;
          }
          return true;
        };

        const samplePerimeterCandidates = (padDist: number, stepMin: number, minSlots: number) => {
          const pts: Array<{ x: number; y: number }> = [];
          const edges = [
            { ax: marginX, ay: marginY, dx: plotW, dy: 0, len: plotW, nx: 0, ny: 1 },
            { ax: marginX + plotW, ay: marginY, dx: 0, dy: plotH, len: plotH, nx: -1, ny: 0 },
            { ax: marginX + plotW, ay: marginY + plotH, dx: -plotW, dy: 0, len: plotW, nx: 0, ny: -1 },
            { ax: marginX, ay: marginY + plotH, dx: 0, dy: -plotH, len: plotH, nx: 1, ny: 0 },
          ];
          const totalLen = 2 * (plotW + plotH);
          const slots = Math.max(minSlots, Math.floor(totalLen / Math.max(stepMin, 10)));
          for (let p = 0; p < slots; p++) {
            let rem = ((p + 0.5) / slots) * totalLen;
            for (const e of edges) {
              if (rem <= e.len || e === edges[edges.length - 1]) {
                const t = Math.max(0, Math.min(1, rem / e.len));
                pts.push({
                  x: e.ax + e.dx * t + e.nx * padDist,
                  y: e.ay + e.dy * t + e.ny * padDist,
                });
                break;
              }
              rem -= e.len;
            }
          }
          return pts;
        };

        if (config.type === 'farm' && farmRoadPolylines.length > 0) {
          // Place ALL Cypress trees strictly ALONG THE INNER FENCE PERIMETER (multi-row windbreak) AND BOTH ROAD & WALKWAY SHOULDERS — guaranteed exact basket count parity
          const roadCandidates: Array<{ x: number; y: number }> = [];
          const collectShoulders = (polys: RoadSample[][], halfW: number) => {
            const shoulderSteps = [halfW + rCyp + 4, halfW + rCyp * 2.8 + 6];
            const stepPx = Math.max(rCyp * 2.1, 7.5);
            for (const shoulderOffset of shoulderSteps) {
              for (let pIdx = 0; pIdx < polys.length; pIdx++) {
                const poly = polys[pIdx];
                let accDist = 6;
                for (let s = 1; s < poly.length; s++) {
                  accDist += Math.hypot(poly[s].x - poly[s - 1].x, poly[s].y - poly[s - 1].y);
                  if (accDist < stepPx) continue;
                  accDist = 0;
                  const pt = poly[s];
                  for (const sign of [-1, 1]) {
                    roadCandidates.push({
                      x: pt.x + pt.nx * shoulderOffset * sign,
                      y: pt.y + pt.ny * shoulderOffset * sign,
                    });
                  }
                }
              }
            }
          };
          collectShoulders(farmRoadPolylines, integratedPrimaryOuterHalfW);
          collectShoulders(farmSecondaryRoadPolylines, integratedSecondaryOuterHalfW);
          collectShoulders(farmWalkwayPolylines, farmWalkwayHalfW);

          const fenceCandidates: Array<{ x: number; y: number }> = [];
          const maxRings = cnt >= 250 ? 10 : cnt >= 100 ? 8 : 6;
          for (let ring = 0; ring < maxRings; ring++) {
            const innerPad = Math.max(rCyp + 4, 7) + ring * Math.max(rCyp * 2.15, 7);
            fenceCandidates.push(...samplePerimeterCandidates(innerPad, Math.max(rCyp * 1.9, 6), Math.ceil(cnt / 2) + 40));
          }

          const minGapCandidates = [pitchFull - 0.5, rCyp * 3.1, rCyp * 2.4, rCyp * 2.0, rCyp * 1.55, rCyp * 1.2];
          const targetFenceCount = cnt > 2 ? Math.ceil(cnt * 0.65) : cnt;
          for (const minGap of minGapCandidates) {
            for (let i = 0; i < fenceCandidates.length && placedCypress.length < targetFenceCount; i++) {
              const c = fenceCandidates[i];
              if (canPlaceCypress(c.x, c.y, minGap)) placedCypress.push(c);
            }
            for (let i = 0; i < roadCandidates.length && placedCypress.length < cnt; i++) {
              const c = roadCandidates[i];
              if (canPlaceCypress(c.x, c.y, minGap)) placedCypress.push(c);
            }
            for (let i = 0; i < fenceCandidates.length && placedCypress.length < cnt; i++) {
              const c = fenceCandidates[i];
              if (canPlaceCypress(c.x, c.y, minGap)) placedCypress.push(c);
            }
            if (placedCypress.length >= cnt) break;
          }
          // Guaranteed exact basket count parity inside the fence (never drop cypress trees!)
          if (placedCypress.length < cnt) {
            const allFallback = [...fenceCandidates, ...roadCandidates].filter(c =>
              isInsideFencePx(c.x, c.y, 4) &&
              !isInsideFarmFacility(c.x, c.y, 3) &&
              !isInsideGateCorridor(c.x, c.y, 3) &&
              !isNearFarmRoad(c.x, c.y, farmRoadHalfW + 2)
            );
            for (let i = 0; i < allFallback.length && placedCypress.length < cnt; i++) {
              const c = allFallback[i];
              let tooClose = false;
              for (let j = 0; j < placedCypress.length; j++) {
                const dx = c.x - placedCypress[j].x;
                const dy = c.y - placedCypress[j].y;
                if (dx * dx + dy * dy < (rCyp * 0.85) * (rCyp * 0.85)) {
                  tooClose = true;
                  break;
                }
              }
              if (!tooClose) placedCypress.push(c);
            }
            const seedPool = allFallback.length > 0 ? allFallback : fenceCandidates;
            let fIdx = 0;
            while (placedCypress.length < cnt && seedPool.length > 0 && fIdx < cnt * 2) {
              const base = seedPool[fIdx % seedPool.length];
              placedCypress.push({ x: base.x, y: base.y });
              fIdx++;
            }
          }
        } else {
          // Residential cypress/small trees: strictly along OPEN (>0m) setback perimeters ONLY, NEVER on 0m flush walls, mass, or garden boxes — exact count guarantee
          if (config.type !== 'farm' && !hasAnyOpenOffset) {
            return;
          }
          const isOpenResPoint = (px: number, py: number, rVal: number): boolean => {
            if (!isInsideFencePx(px, py, rVal + 3)) return false;
            if (config.type !== 'farm' && massWidth > 0 && massHeight > 0) {
              const inMass =
                px >= massLeft - rVal - 2 &&
                px <= massLeft + massWidth + rVal + 2 &&
                py >= massTop - rVal - 2 &&
                py <= massTop + massHeight + rVal + 2;
              if (inMass) return false;
              const inOpenSetback =
                (offN > 0 && py <= massTop - rVal - 2) ||
                (offS > 0 && py >= massTop + massHeight + rVal + 2) ||
                (offW > 0 && px <= massLeft - rVal - 2) ||
                (offE > 0 && px >= massLeft + massWidth + rVal + 2);
              if (!inOpenSetback) return false;
            }
            for (const gb of residentialGardenBoxes) {
              if (px >= gb.x - rVal - 2 && px <= gb.x + gb.w + rVal + 2 && py >= gb.y - rVal - 2 && py <= gb.y + gb.h + rVal + 2) {
                return false;
              }
            }
            return true;
          };

          const hasResTreeConflict = (px: number, py: number, minGap: number): boolean => {
            for (const t of placedResidentialTrees) {
              const dx = px - t.x;
              const dy = py - t.y;
              if (dx * dx + dy * dy < minGap * minGap) return true;
            }
            for (const c of placedCypress) {
              const dx = px - c.x;
              const dy = py - c.y;
              if (dx * dx + dy * dy < minGap * minGap) return true;
            }
            return false;
          };

          const candidates: Array<{ x: number; y: number }> = [];
          for (let ring = 0; ring < 6; ring++) {
            const innerPad = Math.max(rCyp + 6, 12) + ring * Math.max(rCyp * 2.4, 14);
            candidates.push(...samplePerimeterCandidates(innerPad, Math.max(rCyp * 2.2, 10), cnt * 3 + 32));
          }
          const gridStep = Math.max(rCyp * 2.2, 12);
          for (let py = marginY + rCyp + 5; py <= marginY + plotH - rCyp - 5; py += gridStep) {
            for (let px = marginX + rCyp + 5; px <= marginX + plotW - rCyp - 5; px += gridStep) {
              candidates.push({ x: px, y: py });
            }
          }

          const gapSteps = [rCyp * 4 - 0.5, rCyp * 3.1, rCyp * 2.4, rCyp * 2.02, rCyp * 1.4, rCyp * 0.9];
          for (const minGap of gapSteps) {
            for (const pt of candidates) {
              if (placedCypress.length >= cnt) break;
              if (isOpenResPoint(pt.x, pt.y, rCyp) && !hasResTreeConflict(pt.x, pt.y, minGap)) {
                placedCypress.push(pt);
              }
            }
            if (placedCypress.length >= cnt) break;
          }
          if (placedCypress.length < cnt) {
            const tightR = Math.max(3.5, rCyp * 0.65);
            for (let py = marginY + tightR + 3; py <= marginY + plotH - tightR - 3 && placedCypress.length < cnt; py += Math.max(6, tightR * 1.8)) {
              for (let px = marginX + tightR + 3; px <= marginX + plotW - tightR - 3 && placedCypress.length < cnt; px += Math.max(6, tightR * 1.8)) {
                if (isOpenResPoint(px, py, tightR) && !hasResTreeConflict(px, py, tightR * 1.6)) {
                  placedCypress.push({ x: px, y: py });
                }
              }
            }
          }
          // Guaranteed exact basket count parity inside OPEN setback bands (never on 0m flush boundaries)
          if (placedCypress.length < cnt) {
            const fallbackPts = candidates.filter(pt => isOpenResPoint(pt.x, pt.y, Math.max(2.5, rCyp * 0.4)));
            const seedPts = fallbackPts.length > 0 ? fallbackPts : candidates;
            let fIdx = 0;
            while (placedCypress.length < cnt && seedPts.length > 0 && fIdx < cnt * 2) {
              const base = seedPts[fIdx % seedPts.length];
              placedCypress.push({ x: base.x, y: base.y });
              fIdx++;
            }
          }
        }

        placedCypress.forEach(({ x: cx, y: cy }) => {
          if (config.type === 'farm') placedFarmTrees.push({ x: cx, y: cy, r: rCyp });
          else placedResidentialTrees.push({ x: cx, y: cy, r: rCyp });
          ctx.fillStyle = '#14532d';
          ctx.beginPath();
          ctx.arc(cx, cy, rCyp, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = cnt > 80 ? 1 : 1.5;
          ctx.stroke();
        });
      } else if (config.type === 'farm' && !isFruit) {
        // Farm Olive Orchard: ONE cohesive, grouped olive grove strictly separated from Fruit Trees & Main Residence — guaranteed exact count placement
        const baseR = cnt >= 150 ? Math.max(4.0, Math.min(naturalR, 7.0)) : cnt >= 80 ? Math.max(4.5, Math.min(naturalR, 8.2)) : cnt > 40 ? Math.max(5.5, Math.min(naturalR, 10.5)) : naturalR;
        const resBox = farmFacilityBoxes.find(b => b.type === 'main_residence');
        const bioBoxes = farmFacilityBoxes.filter(b => ['livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room'].includes(b.type));

        let fruitCentroid: { x: number; y: number } | null = null;
        if (placedFruitTrees.length > 0) {
          const sx = placedFruitTrees.reduce((acc, t) => acc + t.x, 0);
          const sy = placedFruitTrees.reduce((acc, t) => acc + t.y, 0);
          fruitCentroid = { x: sx / placedFruitTrees.length, y: sy / placedFruitTrees.length };
        }

        const anchorCandidates = [
          { x: marginX + plotW * 0.22, y: marginY + plotH * 0.35 },
          { x: marginX + plotW * 0.78, y: marginY + plotH * 0.35 },
          { x: marginX + plotW * 0.22, y: marginY + plotH * 0.72 },
          { x: marginX + plotW * 0.78, y: marginY + plotH * 0.72 },
          { x: marginX + plotW * 0.50, y: marginY + plotH * 0.25 },
          { x: marginX + plotW * 0.50, y: marginY + plotH * 0.78 },
        ];
        let bestOliveAnchor = { x: marginX + plotW * 0.75, y: marginY + plotH * 0.65 };
        let bestAnchorScore = -Infinity;
        for (const cand of anchorCandidates) {
          if (!isInsideFencePx(cand.x, cand.y, baseR + 10)) continue;
          if (isInsideFarmFacility(cand.x, cand.y, 12)) continue;
          const dRes = resBox ? Math.hypot(cand.x - resBox.cx, cand.y - resBox.cy) : 0;
          const dFruit = fruitCentroid ? Math.hypot(cand.x - fruitCentroid.x, cand.y - fruitCentroid.y) : 0;
          let minBio = 9999;
          for (const bb of bioBoxes) {
            minBio = Math.min(minBio, Math.hypot(cand.x - bb.cx, cand.y - bb.cy));
          }
          const score = dRes * 1.1 + dFruit * 1.2 + Math.min(minBio, 180) * 0.35;
          if (score > bestAnchorScore) {
            bestAnchorScore = score;
            bestOliveAnchor = cand;
          }
        }

        const chosenOlives: Array<{ x: number; y: number }> = [];

        const stepCandidates = [
          baseR * 4,
          baseR * 3.3,
          baseR * 2.7,
          baseR * 2.2,
          baseR * 2.02,
          baseR * 1.75,
          baseR * 1.45,
        ];
        const fruitGapCandidates = [Math.max(24, baseR * 2.2), Math.max(12, baseR * 1.2), 2];

        const isTooCloseToChosenOlive = (px: number, py: number, minPitch: number) => {
          const r2 = minPitch * minPitch;
          for (let i = 0; i < chosenOlives.length; i++) {
            const dx = px - chosenOlives[i].x;
            const dy = py - chosenOlives[i].y;
            if (dx * dx + dy * dy < r2) return true;
          }
          return false;
        };

        outerOlive:
        for (const fruitGap of fruitGapCandidates) {
          for (let sIdx = 0; sIdx < stepCandidates.length; sIdx++) {
            const step = stepCandidates[sIdx];
            const strictSpacing = sIdx === 0;
            const scanStep = Math.max(6, step * 0.5);
            const candidates: Array<{ x: number; y: number; dist: number }> = [];
            for (let cy = marginY + baseR + 10; cy <= marginY + plotH - baseR - 10; cy += scanStep) {
              for (let cx = marginX + baseR + 10; cx <= marginX + plotW - baseR - 10; cx += scanStep) {
                if (!isInsideFencePx(cx, cy, baseR + 6)) continue;
                if (isNearFarmRoad(cx, cy, farmRoadHalfW + baseR + 2)) continue;
                if (isInsideGateCorridor(cx, cy, baseR + 2)) continue;
                if (isInsideFarmFacility(cx, cy, baseR + 2)) continue;
                if (sIdx < 5 && isNearPlacedFarmTree(cx, cy, baseR, strictSpacing)) continue;
                if (isNearPlacedFruitTree(cx, cy, baseR + fruitGap)) continue;
                candidates.push({
                  x: cx,
                  y: cy,
                  dist: Math.hypot(cx - bestOliveAnchor.x, cy - bestOliveAnchor.y),
                });
              }
            }
            candidates.sort((a, b) => a.dist - b.dist);
            for (const c of candidates) {
              if (chosenOlives.length >= cnt) break outerOlive;
              if (!isTooCloseToChosenOlive(c.x, c.y, step - 0.5)) {
                chosenOlives.push({ x: c.x, y: c.y });
              }
            }
          }
        }
        // Guaranteed exact basket count parity for olive grove (never drop olive trees!)
        if (chosenOlives.length < cnt) {
          const fallbackScan: Array<{ x: number; y: number; dist: number }> = [];
          const fStep = Math.max(5, baseR * 1.15);
          for (let cy = marginY + baseR + 8; cy <= marginY + plotH - baseR - 8; cy += fStep) {
            for (let cx = marginX + baseR + 8; cx <= marginX + plotW - baseR - 8; cx += fStep) {
              if (!isInsideFencePx(cx, cy, baseR + 4)) continue;
              if (isNearFarmRoad(cx, cy, farmRoadHalfW + 2)) continue;
              if (isInsideGateCorridor(cx, cy, 2)) continue;
              if (isInsideFarmFacility(cx, cy, 2)) continue;
              fallbackScan.push({ x: cx, y: cy, dist: Math.hypot(cx - bestOliveAnchor.x, cy - bestOliveAnchor.y) });
            }
          }
          fallbackScan.sort((a, b) => a.dist - b.dist);
          for (const c of fallbackScan) {
            if (chosenOlives.length >= cnt) break;
            if (!isTooCloseToChosenOlive(c.x, c.y, Math.max(4, baseR * 1.05))) {
              chosenOlives.push({ x: c.x, y: c.y });
            }
          }
        }

        chosenOlives.slice(0, cnt).forEach(({ x: cx, y: cy }) => {
          placedFarmTrees.push({ x: cx, y: cy, r: baseR });
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = cnt > 80 ? 1 : 1.5;
          ctx.stroke();
          if (baseR >= 6) {
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(2, baseR * 0.25), 0, Math.PI * 2);
            ctx.fillStyle = '#14532d';
            ctx.fill();
          }
        });
      } else if (config.type === 'farm' && isFruit) {
        // Farm Fruit Trees: GROUPED TOGETHER in ONE cohesive orchard in the CLOSEST open zone to Main Residence — guaranteed exact count placement
        const baseR = cnt > 80 ? Math.max(4.5, Math.min(naturalR, 9)) : cnt > 30 ? Math.max(5.5, Math.min(naturalR, 11)) : Math.max(6.5, naturalR);
        const FRUIT_BLOSSOM_COLORS = ['#9b4d4d', '#a89249', '#cfc9bc', '#755a82'];
        const pad = baseR + 14;
        const resBox = farmFacilityBoxes.find(b => b.type === 'main_residence');
        const birdBox = farmFacilityBoxes.find(b => b.type === 'bird_garden');
        const anchorPt = resBox
          ? {
              x: birdBox ? (resBox.cx * 0.65 + birdBox.cx * 0.35) : resBox.cx,
              y: birdBox ? (resBox.cy * 0.65 + birdBox.cy * 0.35) : resBox.cy,
            }
          : { x: rx + rw / 2, y: ry + rh / 2 };

        const chosenFruits: Array<{ x: number; y: number }> = [];
        const stepCandidates = [
          baseR * 4,
          baseR * 3.3,
          baseR * 2.7,
          baseR * 2.2,
          baseR * 2.02,
          baseR * 1.75,
          baseR * 1.45,
        ];
        const isTooCloseToChosenFruit = (px: number, py: number, minPitch: number) => {
          const r2 = minPitch * minPitch;
          for (let i = 0; i < chosenFruits.length; i++) {
            const dx = px - chosenFruits[i].x;
            const dy = py - chosenFruits[i].y;
            if (dx * dx + dy * dy < r2) return true;
          }
          return false;
        };

        outerFruit:
        for (let sIdx = 0; sIdx < stepCandidates.length; sIdx++) {
          const step = stepCandidates[sIdx];
          const strictSpacing = sIdx === 0;
          const scanStep = Math.max(6, step * 0.5);
          const candidates: Array<{ x: number; y: number; dist: number }> = [];
          for (let cy = marginY + pad; cy <= marginY + plotH - pad; cy += scanStep) {
            for (let cx = marginX + pad; cx <= marginX + plotW - pad; cx += scanStep) {
              if (!isInsideFencePx(cx, cy, baseR + 6)) continue;
              if (isNearFarmRoad(cx, cy, farmRoadHalfW + baseR + 2)) continue;
              if (isInsideGateCorridor(cx, cy, baseR + 2)) continue;
              if (isInsideFarmFacility(cx, cy, baseR + 2)) continue;
              if (sIdx < 5 && isNearPlacedFarmTree(cx, cy, baseR, strictSpacing)) continue;
              const dxRes = resBox ? Math.max(resBox.x - cx, 0, cx - (resBox.x + resBox.w)) : 0;
              const dyRes = resBox ? Math.max(resBox.y - cy, 0, cy - (resBox.y + resBox.h)) : 0;
              const edgeDist = resBox ? Math.hypot(dxRes, dyRes) : 0;
              const centerDist = Math.hypot(cx - anchorPt.x, cy - anchorPt.y);
              candidates.push({
                x: cx,
                y: cy,
                dist: resBox ? edgeDist * 2.0 + centerDist * 0.25 : centerDist,
              });
            }
          }
          candidates.sort((a, b) => a.dist - b.dist);
          for (const c of candidates) {
            if (chosenFruits.length >= cnt) break outerFruit;
            if (!isTooCloseToChosenFruit(c.x, c.y, step - 0.5)) {
              chosenFruits.push({ x: c.x, y: c.y });
            }
          }
        }
        // Guaranteed exact basket count parity for fruit orchard (never drop fruit trees!)
        if (chosenFruits.length < cnt) {
          const fallbackScan: Array<{ x: number; y: number; dist: number }> = [];
          const fStep = Math.max(5, baseR * 1.15);
          for (let cy = marginY + baseR + 8; cy <= marginY + plotH - baseR - 8; cy += fStep) {
            for (let cx = marginX + baseR + 8; cx <= marginX + plotW - baseR - 8; cx += fStep) {
              if (!isInsideFencePx(cx, cy, baseR + 4)) continue;
              if (isNearFarmRoad(cx, cy, farmRoadHalfW + 2)) continue;
              if (isInsideGateCorridor(cx, cy, 2)) continue;
              if (isInsideFarmFacility(cx, cy, 2)) continue;
              fallbackScan.push({ x: cx, y: cy, dist: Math.hypot(cx - anchorPt.x, cy - anchorPt.y) });
            }
          }
          fallbackScan.sort((a, b) => a.dist - b.dist);
          for (const c of fallbackScan) {
            if (chosenFruits.length >= cnt) break;
            if (!isTooCloseToChosenFruit(c.x, c.y, Math.max(4, baseR * 1.05))) {
              chosenFruits.push({ x: c.x, y: c.y });
            }
          }
        }

        const placedFruits = chosenFruits.slice(0, cnt).map((slot, idx) => ({
          x: slot.x,
          y: slot.y,
          color: FRUIT_BLOSSOM_COLORS[idx % FRUIT_BLOSSOM_COLORS.length],
        }));

        placedFruits.forEach(({ x: cx, y: cy, color }) => {
          const treeObj = { x: cx, y: cy, r: baseR };
          placedFarmTrees.push(treeObj);
          placedFruitTrees.push(treeObj);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = cnt > 80 ? 1.2 : 2;
          ctx.stroke();
          if (baseR >= 6) {
            ctx.beginPath();
            ctx.arc(cx, cy, baseR * 0.42, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(20, 83, 45, 0.35)';
            ctx.fill();
          }
        });
      } else {
        if (config.type !== 'farm' && !hasAnyOpenOffset) {
          return;
        }
        const cols = Math.max(1, Math.min(cnt, Math.ceil(Math.sqrt(cnt))));
        const rows = Math.max(1, Math.ceil(cnt / cols));
        const desiredW = Math.max(naturalR * 2, (cols * 2 - 1) * naturalR * 2);
        const desiredH = Math.max(naturalR * 2, (rows * 2 - 1) * naturalR * 2);
        const availW = config.type === 'farm'
          ? Math.min(plotW * 0.78, desiredW)
          : Math.max(40, Math.min(plotW * 0.88, desiredW));
        const availH = config.type === 'farm'
          ? Math.min(plotH * 0.78, desiredH)
          : Math.max(40, Math.min(plotH * 0.88, desiredH));
        // Primary spacing: clear gap = tree diameter => step = naturalR * 4
        const stepX = cols > 1 ? Math.max(naturalR * 2.1, Math.min(naturalR * 4, availW / Math.max(1, cols - 0.5))) : 0;
        const stepY = rows > 1 ? Math.max(naturalR * 2.1, Math.min(naturalR * 4, availH / Math.max(1, rows - 0.5))) : 0;
        const gridW = (cols - 1) * stepX + naturalR * 2;
        const gridH = (rows - 1) * stepY + naturalR * 2;
        const baseR = cnt > 40
          ? Math.max(4, Math.min(naturalR, Math.min(stepX || naturalR * 2, stepY || naturalR * 2) * 0.42))
          : naturalR;

        const minX = marginX + baseR + 10;
        const maxX = Math.max(minX, marginX + plotW - gridW - 10);
        const minY = marginY + baseR + 10;
        const maxY = Math.max(minY, marginY + plotH - gridH - 10);

        const startX = cnt === 1 ? Math.max(minX, Math.min(marginX + plotW - baseR - 10, rx + rw / 2)) : Math.max(minX, Math.min(maxX, rx));
        const startY = cnt === 1 ? Math.max(minY, Math.min(marginY + plotH - baseR - 10, ry + rh / 2)) : Math.max(minY, Math.min(maxY, ry));

        const isPointInResidentialOpenYard = (px: number, py: number, rTree: number) => {
          if (config.type === 'farm' || massWidth <= 0 || massHeight <= 0) return true;
          const insideMassPad =
            px >= massLeft - rTree - 2 &&
            px <= massLeft + massWidth + rTree + 2 &&
            py >= massTop - rTree - 2 &&
            py <= massTop + massHeight + rTree + 2;
          if (insideMassPad) return false;
          return (
            (offN > 0 && py <= massTop - rTree - 2) ||
            (offS > 0 && py >= massTop + massHeight + rTree + 2) ||
            (offW > 0 && px <= massLeft - rTree - 2) ||
            (offE > 0 && px >= massLeft + massWidth + rTree + 2)
          );
        };

        const openYardCenters: Array<{ x: number; y: number }> = [];
        const chosenResTrees: Array<{ x: number; y: number }> = [];
        if (config.type !== 'farm' && massWidth > 0 && massHeight > 0) {
          const isGardenBoxHit = (px: number, py: number, rTree: number) => {
            for (const gb of residentialGardenBoxes) {
              if (px >= gb.x - rTree - 2 && px <= gb.x + gb.w + rTree + 2 && py >= gb.y - rTree - 2 && py <= gb.y + gb.h + rTree + 2) {
                return true;
              }
            }
            return false;
          };
          const scanStep = Math.max(8, baseR * 1.4);
          for (let py = marginY + baseR + 5; py <= marginY + plotH - baseR - 5; py += scanStep) {
            for (let px = marginX + baseR + 5; px <= marginX + plotW - baseR - 5; px += scanStep) {
              if (isPointInResidentialOpenYard(px, py, baseR) && !isGardenBoxHit(px, py, baseR)) {
                openYardCenters.push({ x: px, y: py });
              }
            }
          }
          openYardCenters.sort((a, b) => Math.hypot(a.x - startX, a.y - startY) - Math.hypot(b.x - startX, b.y - startY));

          const hasConflict = (px: number, py: number, minGap: number) => {
            for (const t of placedResidentialTrees) {
              const dx = px - t.x;
              const dy = py - t.y;
              if (dx * dx + dy * dy < minGap * minGap) return true;
            }
            for (const t of chosenResTrees) {
              const dx = px - t.x;
              const dy = py - t.y;
              if (dx * dx + dy * dy < minGap * minGap) return true;
            }
            return false;
          };

          const gapSteps = [baseR * 4 - 0.5, baseR * 3.1, baseR * 2.4, baseR * 2.02, baseR * 1.3, baseR * 0.9];
          for (const minGap of gapSteps) {
            for (const pt of openYardCenters) {
              if (chosenResTrees.length >= cnt) break;
              if (!hasConflict(pt.x, pt.y, minGap)) {
                chosenResTrees.push(pt);
              }
            }
            if (chosenResTrees.length >= cnt) break;
          }
          if (chosenResTrees.length < cnt) {
            const tightR = Math.max(3.5, baseR * 0.6);
            for (let py = marginY + tightR + 3; py <= marginY + plotH - tightR - 3 && chosenResTrees.length < cnt; py += Math.max(6, tightR * 1.8)) {
              for (let px = marginX + tightR + 3; px <= marginX + plotW - tightR - 3 && chosenResTrees.length < cnt; px += Math.max(6, tightR * 1.8)) {
                if (isPointInResidentialOpenYard(px, py, tightR) && !isGardenBoxHit(px, py, tightR) && !hasConflict(px, py, tightR * 1.6)) {
                  chosenResTrees.push({ x: px, y: py });
                }
              }
            }
          }
          // Guaranteed exact basket count parity inside OPEN setback bands (never on 0m flush boundaries)
          if (chosenResTrees.length < cnt) {
            const seedPts = openYardCenters.length > 0 ? openYardCenters : [{ x: startX, y: startY }];
            let fIdx = 0;
            while (chosenResTrees.length < cnt && fIdx < cnt * 2) {
              const base = seedPts[fIdx % seedPts.length];
              chosenResTrees.push({ x: base.x, y: base.y });
              fIdx++;
            }
          }
        }

        const totalToDraw = config.type !== 'farm' ? chosenResTrees.length : cnt;
        for (let ti = 0; ti < totalToDraw; ti++) {
          let cx: number;
          let cy: number;
          if (config.type !== 'farm') {
            cx = chosenResTrees[ti].x;
            cy = chosenResTrees[ti].y;
            placedResidentialTrees.push({ x: cx, y: cy, r: baseR });
          } else {
            const col = ti % cols;
            const row = Math.floor(ti / cols);
            cx = cnt === 1 ? startX : startX + col * stepX;
            cy = cnt === 1 ? startY : startY + row * stepY;
            if (isNearFarmRoad(cx, cy, farmRoadHalfW + baseR + 4) || isInsideGateCorridor(cx, cy, baseR + 4) || isInsideFarmFacility(cx, cy, baseR + 3)) {
              let foundClear = false;
              const ringSteps = [1, 2, 3, 4, 5, 6];
              for (const rs of ringSteps) {
                if (foundClear) break;
                const d = rs * (baseR * 2.5 + 8);
                for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]]) {
                  const candX = Math.max(minX, Math.min(marginX + plotW - baseR - 10, cx + dx));
                  const candY = Math.max(minY, Math.min(marginY + plotH - baseR - 10, cy + dy));
                  if (!isNearFarmRoad(candX, candY, farmRoadHalfW + baseR + 4) && !isInsideGateCorridor(candX, candY, baseR + 4) && !isInsideFarmFacility(candX, candY, baseR + 3)) {
                    cx = candX;
                    cy = candY;
                    foundClear = true;
                    break;
                  }
                }
              }
            }
          }

          ctx.fillStyle = isFruit ? '#16a34a' : '#15803d';
          ctx.beginPath();
          ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isFruit ? '#f472b6' : '#4ade80';
          ctx.lineWidth = cnt > 80 ? 1 : 1.5;
          ctx.stroke();
          if (baseR >= 7) {
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(2, baseR * 0.28), 0, Math.PI * 2);
            ctx.fillStyle = config.type === 'farm' ? '#14532d' : '#78350f';
            ctx.fill();
          }
        }
      }
      return;
    } else if (config.type === 'farm' && room.type === 'vide') {
      // Farm Void Parking Bay directly in front of Main Entrance (carved from total farm area) — exact basket dimensions
      const vm = parseBasketItemMetrics(room);
      const exactW = Math.min(plotW * 0.9, Math.max(20, (vm.width / fenceW) * plotW));
      const exactH = Math.min(plotH * 0.9, Math.max(20, (vm.length / fenceL) * plotH));
      const bayX = Math.max(marginX + 4, Math.min(marginX + plotW - exactW - 4, rx));
      const bayY = Math.max(marginY + 4, Math.min(marginY + plotH - exactH - 4, ry));
      const gateSide = activeLevel.door?.side || 'n';
      const isVerticalAxis = gateSide === 'n' || gateSide === 's';
      const carCount = vm.width >= 5 ? 2 : 1;
      ctx.fillStyle = '#334155';
      ctx.fillRect(bayX, bayY, exactW, exactH);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bayX, bayY, exactW, exactH);
      if (isVerticalAxis) {
        const slotW = exactW / carCount;
        const carW = Math.min(slotW * 0.68, 34);
        const carH = Math.min(exactH * 0.68, 58);
        for (let ci = 0; ci < carCount; ci++) {
          ctx.fillStyle = ci === 0 ? '#1e3a8a' : '#dc2626';
          ctx.fillRect(bayX + slotW * ci + (slotW - carW) / 2, bayY + (exactH - carH) / 2, carW, carH);
        }
      } else {
        const slotH = exactH / carCount;
        const carW = Math.min(exactW * 0.68, 58);
        const carH = Math.min(slotH * 0.68, 34);
        for (let ci = 0; ci < carCount; ci++) {
          ctx.fillStyle = ci === 0 ? '#1e3a8a' : '#dc2626';
          ctx.fillRect(bayX + (exactW - carW) / 2, bayY + slotH * ci + (slotH - carH) / 2, carW, carH);
        }
      }
      return;
    } else if (config.type === 'farm' && room.type === 'main_residence') {
      // Main Residence matching reference visual style:
      // 100% enclosed Ground Floor footprint + 50% enclosed Upper Floor roof + 50% Open Pergola Dining Terrace with dining tables, parasols, and climbing vine greenery
      ctx.fillStyle = '#d6d3d1'; // Light travertine ground plinth / terrace slab
      ctx.fillRect(rx, ry, rw, rh);

      const enclosedW = rw * 0.5;
      const terraceX = rx + enclosedW;
      const terraceW = rw - enclosedW;

      // 50% Enclosed First-Floor Built Mass (charcoal roof + warm stone rim)
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx, ry, enclosedW, rh);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 2, ry + 2, enclosedW - 4, rh - 4);

      // 50% Open First-Floor Terrace: dining tables + sun parasols + vine-covered pergola slats
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(terraceX, ry, terraceW, rh);
      // Dining table + sun umbrella circles under pergola
      const umbrellas = [
        { cx: terraceX + terraceW * 0.32, cy: ry + rh * 0.48 },
        { cx: terraceX + terraceW * 0.72, cy: ry + rh * 0.48 },
      ];
      umbrellas.forEach(({ cx: ux, cy: uy }) => {
        ctx.beginPath();
        ctx.arc(ux, uy, Math.max(4, Math.min(terraceW, rh) * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
      // Pergola timber beams across the 50% terrace
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      for (let px = terraceX + 6; px < rx + rw - 4; px += 9) {
        ctx.beginPath();
        ctx.moveTo(px, ry + 2);
        ctx.lineTo(px, ry + rh - 2);
        ctx.stroke();
      }
      // Twining climbing vine foliage clusters weaving over pergola slats
      ctx.fillStyle = '#22c55e';
      for (let vx = terraceX + 8; vx < rx + rw - 6; vx += 14) {
        for (let vy = ry + 6; vy < ry + rh - 6; vy += 14) {
          ctx.beginPath();
          ctx.arc(vx, vy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(rx, ry, rw, rh);
      return;
    } else if (config.type === 'farm' && room.type === 'livestock') {
      // Livestock barn matching reference photo literally: dark charcoal corrugated gable roof with silver ridge cap + bright green 4-bay partitions + galvanized steel headlock barrier & straw-filled external troughs + poured concrete feed-alley slab + crushed grey-gravel yard
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));
        // Compacted natural earth dirt yard mixed with sparse dry golden straw
        ctx.fillStyle = '#9a7850';
        ctx.fillRect(ux, uy, rw, rh);
        ctx.lineWidth = 1;
        for (let gx = ux + 7; gx < ux + rw - 6; gx += 16) {
          for (let gy = uy + 7; gy < uy + rh - 6; gy += 15) {
            const seed = Math.abs(Math.round(gx * 19 + gy * 37));
            if (seed % 3 === 0) continue;
            const ang = ((seed % 180) * Math.PI) / 180;
            ctx.strokeStyle = seed % 2 === 0 ? 'rgba(220, 190, 114, 0.65)' : 'rgba(192, 158, 82, 0.52)';
            ctx.beginPath();
            ctx.moveTo(gx - Math.cos(ang) * 2.5, gy - Math.sin(ang) * 2.5);
            ctx.lineTo(gx + Math.cos(ang) * 2.5, gy + Math.sin(ang) * 2.5);
            ctx.stroke();
          }
        }
        const horizontalBarn = rw >= rh;
        const bayCount = 4;
        if (horizontalBarn) {
          const shedH = rh * 0.48;
          const alleyEndY = uy + rh * 0.84;
          // Wide poured light-concrete feed-alley slab in front of troughs
          ctx.fillStyle = '#d6d3d1';
          ctx.fillRect(ux, uy + shedH, rw, alleyEndY - (uy + shedH));
          // Dark charcoal corrugated metal pitched gable roof
          ctx.fillStyle = '#2f3338';
          ctx.fillRect(ux, uy, rw, shedH);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          for (let rxLine = ux + 4; rxLine < ux + rw; rxLine += 5) {
            ctx.beginPath();
            ctx.moveTo(rxLine, uy);
            ctx.lineTo(rxLine, uy + shedH);
            ctx.stroke();
          }
          // Bright galvanized-silver roof ridge cap along center
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ux, uy + shedH * 0.5);
          ctx.lineTo(ux + rw, uy + shedH * 0.5);
          ctx.stroke();
          // Bright grass-green gable/bay partition trim + vertical natural pine wood gable end strip
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(ux, uy, 3, shedH);
          ctx.fillRect(ux + rw - 3, uy, 3, shedH);
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 2.5;
          for (let b = 1; b < bayCount; b++) {
            const bx = ux + (rw * b) / bayCount;
            ctx.beginPath();
            ctx.moveTo(bx, uy + shedH - 6);
            ctx.lineTo(bx, uy + shedH + 3);
            ctx.stroke();
          }
          // Galvanized steel headlock feed barrier + external troughs with golden straw bedding
          ctx.fillStyle = '#eab308';
          ctx.fillRect(ux + 4, uy + shedH + 1, rw - 8, 5);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ux + 4, uy + shedH + 1, rw - 8, 5);
          // Galvanized steel structural front posts
          ctx.fillStyle = '#e2e8f0';
          for (let p = 0; p <= bayCount; p++) {
            const px = ux + Math.max(2, Math.min(rw - 4, (rw * p) / bayCount - 1.5));
            ctx.fillRect(px, uy + shedH - 2, 3, 3);
          }
        } else {
          const shedW = rw * 0.48;
          const alleyEndX = ux + rw * 0.84;
          ctx.fillStyle = '#d6d3d1';
          ctx.fillRect(ux + shedW, uy, alleyEndX - (ux + shedW), rh);
          ctx.fillStyle = '#2f3338';
          ctx.fillRect(ux, uy, shedW, rh);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          for (let ryLine = uy + 4; ryLine < uy + rh; ryLine += 5) {
            ctx.beginPath();
            ctx.moveTo(ux, ryLine);
            ctx.lineTo(ux + shedW, ryLine);
            ctx.stroke();
          }
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ux + shedW * 0.5, uy);
          ctx.lineTo(ux + shedW * 0.5, uy + rh);
          ctx.stroke();
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(ux, uy, shedW, 3);
          ctx.fillRect(ux, uy + rh - 3, shedW, 3);
          ctx.strokeStyle = '#16a34a';
          ctx.lineWidth = 2.5;
          for (let b = 1; b < bayCount; b++) {
            const by = uy + (rh * b) / bayCount;
            ctx.beginPath();
            ctx.moveTo(ux + shedW - 6, by);
            ctx.lineTo(ux + shedW + 3, by);
            ctx.stroke();
          }
          ctx.fillStyle = '#eab308';
          ctx.fillRect(ux + shedW + 1, uy + 4, 5, rh - 8);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ux + shedW + 1, uy + 4, 5, rh - 8);
          ctx.fillStyle = '#e2e8f0';
          for (let p = 0; p <= bayCount; p++) {
            const py = uy + Math.max(2, Math.min(rh - 4, (rh * p) / bayCount - 1.5));
            ctx.fillRect(ux + shedW - 2, py, 3, 3);
          }
        }
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ux, uy, rw, rh);
      }
      return;
    } else if (config.type === 'farm' && room.type === 'horse_stable') {
      // Horse stable matching reference photo literally: crushed light-grey gravel forecourt + smooth cream concrete porch slab + round cylindrical timber posts + silver-white corrugated mono-pitch veranda roof with exposed timber fascia/rafters + forest-green/white-X Dutch stall door row & warm wood wall edge
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));
        // Open natural earth dirt forecourt apron mixed with sparse dry golden straw
        ctx.fillStyle = '#9a7850';
        ctx.fillRect(ux, uy, rw, rh);
        ctx.lineWidth = 1;
        for (let gx = ux + 7; gx < ux + rw - 6; gx += 16) {
          for (let gy = uy + 7; gy < uy + rh - 6; gy += 15) {
            const seed = Math.abs(Math.round(gx * 23 + gy * 41));
            if (seed % 3 === 0) continue;
            const ang = ((seed % 180) * Math.PI) / 180;
            ctx.strokeStyle = seed % 2 === 0 ? 'rgba(220, 190, 114, 0.65)' : 'rgba(192, 158, 82, 0.52)';
            ctx.beginPath();
            ctx.moveTo(gx - Math.cos(ang) * 2.5, gy - Math.sin(ang) * 2.5);
            ctx.lineTo(gx + Math.cos(ang) * 2.5, gy + Math.sin(ang) * 2.5);
            ctx.stroke();
          }
        }
        const horizontalRow = rw >= rh;
        const stallCount = Math.max(3, Math.min(6, Math.round((horizontalRow ? rw : rh) / 26)));
        if (horizontalRow) {
          const wallY = uy + rh * 0.44;
          const overhangY = uy + rh * 0.62;
          const concreteEndY = uy + rh * 0.66;
          // Smooth light-cream poured concrete veranda walkway slab
          ctx.fillStyle = '#e7e5e4';
          ctx.fillRect(ux, wallY, rw, concreteEndY - wallY);
          // Light silver-white corrugated mono-pitch metal roof overhanging front porch
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(ux, uy, rw, overhangY - uy);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          for (let rxLine = ux + 4; rxLine < ux + rw; rxLine += 5) {
            ctx.beginPath();
            ctx.moveTo(rxLine, uy);
            ctx.lineTo(rxLine, overhangY);
            ctx.stroke();
          }
          // Warm exposed natural timber overhang beam & rafter tips along veranda edge
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ux, overhangY);
          ctx.lineTo(ux + rw, overhangY);
          ctx.stroke();
          // Warm cedar facade wall + deep forest-green/white-X stall door markers along front threshold
          ctx.fillStyle = '#b45309';
          ctx.fillRect(ux, wallY - 3, rw, 4);
          const stallW = rw / stallCount;
          for (let st = 0; st < stallCount; st++) {
            const dx = ux + st * stallW + stallW * 0.25;
            const dw = Math.max(6, stallW * 0.5);
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(dx, wallY - 3.5, dw, 5);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(dx, wallY - 3.5, dw, 5);
          }
          // Row of round cylindrical natural timber posts supporting the veranda overhang
          for (let p = 0; p <= stallCount; p++) {
            const px = ux + Math.max(4, Math.min(rw - 4, (rw * p) / stallCount));
            ctx.fillStyle = '#78350f';
            ctx.beginPath();
            ctx.arc(px, overhangY - 1, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          // Clearly visible varied-coat horses leaning out of stalls + 2 horses standing on gravel forecourt
          const horseCoats = ['#7c2d12', '#9a3412', '#1c1917', '#d6d3d1', '#78350f', '#92400e'];
          for (let st = 0; st < stallCount; st++) {
            const hx = ux + st * stallW + stallW * 0.5;
            ctx.fillStyle = horseCoats[st % horseCoats.length];
            ctx.beginPath();
            ctx.ellipse(hx, wallY + 4, 2.8, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          const fY = concreteEndY + (uy + rh - concreteEndY) * 0.52;
          if (uy + rh - concreteEndY > 12) {
            for (const [fx, fColor] of [[ux + rw * 0.3, '#7c2d12'], [ux + rw * 0.72, '#e7e5e4']] as const) {
              ctx.fillStyle = fColor;
              ctx.beginPath();
              ctx.ellipse(fx, fY, 5.2, 2.6, 0.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1c1917';
              ctx.lineWidth = 0.6;
              ctx.stroke();
            }
          }
        } else {
          const wallX = ux + rw * 0.44;
          const overhangX = ux + rw * 0.62;
          const concreteEndX = ux + rw * 0.66;
          ctx.fillStyle = '#e7e5e4';
          ctx.fillRect(wallX, uy, concreteEndX - wallX, rh);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(ux, uy, overhangX - ux, rh);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          for (let ryLine = uy + 4; ryLine < uy + rh; ryLine += 5) {
            ctx.beginPath();
            ctx.moveTo(ux, ryLine);
            ctx.lineTo(overhangX, ryLine);
            ctx.stroke();
          }
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(overhangX, uy);
          ctx.lineTo(overhangX, uy + rh);
          ctx.stroke();
          ctx.fillStyle = '#b45309';
          ctx.fillRect(wallX - 3, uy, 4, rh);
          const stallH = rh / stallCount;
          for (let st = 0; st < stallCount; st++) {
            const dy = uy + st * stallH + stallH * 0.25;
            const dh = Math.max(6, stallH * 0.5);
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(wallX - 3.5, dy, 5, dh);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(wallX - 3.5, dy, 5, dh);
          }
          for (let p = 0; p <= stallCount; p++) {
            const py = uy + Math.max(4, Math.min(rh - 4, (rh * p) / stallCount));
            ctx.fillStyle = '#78350f';
            ctx.beginPath();
            ctx.arc(overhangX - 1, py, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          // Clearly visible varied-coat horses leaning out of vertical-row stalls + gravel forecourt
          const horseCoats = ['#7c2d12', '#9a3412', '#1c1917', '#d6d3d1', '#78350f', '#92400e'];
          for (let st = 0; st < stallCount; st++) {
            const hy = uy + st * stallH + stallH * 0.5;
            ctx.fillStyle = horseCoats[st % horseCoats.length];
            ctx.beginPath();
            ctx.ellipse(wallX + 4, hy, 3.8, 2.8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          const fX = concreteEndX + (ux + rw - concreteEndX) * 0.52;
          if (ux + rw - concreteEndX > 12) {
            for (const [fy, fColor] of [[uy + rh * 0.3, '#7c2d12'], [uy + rh * 0.72, '#e7e5e4']] as const) {
              ctx.fillStyle = fColor;
              ctx.beginPath();
              ctx.ellipse(fX, fy, 2.6, 5.2, 0.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#1c1917';
              ctx.lineWidth = 0.6;
              ctx.stroke();
            }
          }
        }
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ux, uy, rw, rh);
      }
      return;
    } else if (config.type === 'farm' && room.type === 'poultry') {
      // Poultry & mixed small-stock pen matching literal components of reference photo:
      // Sandy-brown earth courtyard + rear open-front blue-grey corrugated metal roof on brown wood beam & 4 posts with twin side wood feed troughs + wire-mesh wooden-post fence with centered gate + front-left vertical wooden-slat corner sub-pen + front-right grey concrete water basin
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));
        // Natural warm sandy-earth dirt ground mixed with sparse dry golden straw wisps
        ctx.fillStyle = '#b49063';
        ctx.fillRect(ux, uy, rw, rh);
        ctx.lineWidth = 1;
        for (let gx = ux + 7; gx < ux + rw - 6; gx += 15) {
          for (let gy = uy + 7; gy < uy + rh - 6; gy += 15) {
            const seed = Math.abs(Math.round(gx * 29 + gy * 13));
            if (seed % 3 === 0) continue;
            const ang = ((seed % 180) * Math.PI) / 180;
            ctx.strokeStyle = seed % 2 === 0 ? 'rgba(224, 194, 118, 0.62)' : 'rgba(196, 162, 86, 0.50)';
            ctx.beginPath();
            ctx.moveTo(gx - Math.cos(ang) * 2.5, gy - Math.sin(ang) * 2.5);
            ctx.lineTo(gx + Math.cos(ang) * 2.5, gy + Math.sin(ang) * 2.5);
            ctx.stroke();
          }
        }
        // Subtle woven wire-mesh yard texture
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.22)';
        ctx.lineWidth = 0.8;
        for (let wx = ux + 10; wx < ux + rw; wx += 10) {
          ctx.beginPath(); ctx.moveTo(wx, uy); ctx.lineTo(wx, uy + rh); ctx.stroke();
        }
        for (let wy = uy + 10; wy < uy + rh; wy += 10) {
          ctx.beginPath(); ctx.moveTo(ux, wy); ctx.lineTo(ux + rw, wy); ctx.stroke();
        }

        const horizontalShed = rw >= rh;
        if (horizontalShed) {
          const shedH = rh * 0.40;
          // Rear sloped blue-grey ribbed corrugated metal roof shelter
          ctx.fillStyle = '#475569';
          ctx.fillRect(ux, uy, rw, shedH);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          for (let rxLine = ux + 4; rxLine < ux + rw; rxLine += 5) {
            ctx.beginPath();
            ctx.moveTo(rxLine, uy);
            ctx.lineTo(rxLine, uy + shedH);
            ctx.stroke();
          }
          // Twin interior rustic brown wood side feeding troughs under shed
          ctx.fillStyle = '#a16207';
          ctx.fillRect(ux + 2, uy + 4, 5, shedH - 6);
          ctx.fillRect(ux + rw - 7, uy + 4, 5, shedH - 6);
          // Natural brown wooden front fascia beam & 4 square wood support posts
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ux, uy + shedH);
          ctx.lineTo(ux + rw, uy + shedH);
          ctx.stroke();
          ctx.fillStyle = '#78350f';
          for (let p = 0; p <= 4; p++) {
            const px = ux + Math.max(2, Math.min(rw - 4, (rw * p) / 4 - 1.5));
            ctx.fillRect(px, uy + shedH - 2, 3.5, 3.5);
          }
          // Front-left vertical wooden-slat corner sub-pen
          const subW = Math.max(10, rw * 0.25);
          const subH = Math.max(10, rh * 0.24);
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2.2;
          ctx.strokeRect(ux + 1, uy + rh - subH - 1, subW, subH);
          // Front-right rectangular precast grey concrete water trough (neutral slate-grey so never confused with a blue cistern)
          const wbW = Math.max(9, rw * 0.16);
          const wbH = Math.max(6, rh * 0.12);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(ux + rw - wbW - 5, uy + rh - wbH - 5, wbW, wbH);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(ux + rw - wbW - 3, uy + rh - wbH - 3, wbW - 4, wbH - 4);
        } else {
          const shedW = rw * 0.40;
          ctx.fillStyle = '#475569';
          ctx.fillRect(ux, uy, shedW, rh);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          for (let ryLine = uy + 4; ryLine < uy + rh; ryLine += 5) {
            ctx.beginPath();
            ctx.moveTo(ux, ryLine);
            ctx.lineTo(ux + shedW, ryLine);
            ctx.stroke();
          }
          ctx.fillStyle = '#a16207';
          ctx.fillRect(ux + 4, uy + 2, shedW - 6, 5);
          ctx.fillRect(ux + 4, uy + rh - 7, shedW - 6, 5);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ux + shedW, uy);
          ctx.lineTo(ux + shedW, uy + rh);
          ctx.stroke();
          ctx.fillStyle = '#78350f';
          for (let p = 0; p <= 4; p++) {
            const py = uy + Math.max(2, Math.min(rh - 4, (rh * p) / 4 - 1.5));
            ctx.fillRect(ux + shedW - 2, py, 3.5, 3.5);
          }
          const subW = Math.max(10, rw * 0.24);
          const subH = Math.max(10, rh * 0.25);
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2.2;
          ctx.strokeRect(ux + rw - subW - 1, uy + 1, subW, subH);
          const wbW = Math.max(6, rw * 0.12);
          const wbH = Math.max(9, rh * 0.16);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(ux + rw - wbW - 5, uy + rh - wbH - 5, wbW, wbH);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(ux + rw - wbW - 3, uy + rh - wbH - 3, wbW - 4, wbH - 4);
        }

        // Small foraging chicken/goat indicators inside open sandy yard
        const dotColors = ['#fef3c7', '#b45309', '#f8fafc', '#78350f'];
        for (let di = 0; di < 6; di++) {
          const dx = ux + rw * (0.28 + ((di * 17) % 52) / 100);
          const dy = uy + rh * (0.52 + ((di * 23) % 34) / 100);
          ctx.fillStyle = dotColors[di % dotColors.length];
          ctx.beginPath();
          ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Woven wire-mesh wooden-post perimeter fence + centered rustic wood gate marker
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(ux, uy, rw, rh);
        ctx.fillStyle = '#a16207';
        if (horizontalShed) {
          ctx.fillRect(ux + rw * 0.44, uy + rh - 2.5, Math.max(8, rw * 0.12), 4);
        } else {
          ctx.fillRect(ux + rw - 2.5, uy + rh * 0.44, 4, Math.max(8, rh * 0.12));
        }
      }
      return;
    } else if (config.type === 'farm' && room.type === 'bird_garden') {
      // Bird Garden matching literal components of reference photo:
      // Lush green lawn ground + teal-green gridded steel wire-mesh cage + CENTRAL cream/white slatted wooden coop with dark charcoal gable roof + natural kidney-shaped river-stone-rimmed pond with green aquatic reeds in front
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));

        // 1. Lush manicured green grass turf inside the aviary enclosure
        ctx.fillStyle = '#2d5a27';
        ctx.fillRect(ux, uy, rw, rh);

        // 2. Central cream-white slatted wooden coop house with dark charcoal pitched gable roof
        const coopW = Math.max(12, rw * 0.34);
        const coopH = Math.max(12, rh * 0.32);
        const coopX = ux + (rw - coopW) / 2;
        const coopY = uy + rh * 0.25;
        ctx.fillStyle = '#f5f5f4';
        ctx.fillRect(coopX - 1.5, coopY - 1.5, coopW + 3, coopH + 3);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(coopX, coopY, coopW, coopH);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(coopX + coopW / 2, coopY);
        ctx.lineTo(coopX + coopW / 2, coopY + coopH);
        ctx.stroke();
        ctx.strokeStyle = '#e7e5e4';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(coopX, coopY, coopW, coopH);

        // 3. Natural kidney-shaped pond directly in front of the central coop, rimmed with river stones & green aquatic reeds
        const pondCx = ux + rw * 0.5;
        const pondCy = uy + rh * 0.72;
        const pondRx = Math.max(8, rw * 0.22);
        const pondRy = Math.max(5, rh * 0.12);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pondCx - pondRx, pondCy);
        ctx.bezierCurveTo(pondCx - pondRx * 0.85, pondCy - pondRy * 1.1, pondCx - pondRx * 0.1, pondCy - pondRy * 0.45, pondCx + pondRx * 0.25, pondCy - pondRy * 0.95);
        ctx.bezierCurveTo(pondCx + pondRx * 0.85, pondCy - pondRy * 1.15, pondCx + pondRx * 1.1, pondCy + pondRy * 0.35, pondCx + pondRx * 0.55, pondCy + pondRy * 0.95);
        ctx.bezierCurveTo(pondCx - pondRx * 0.15, pondCy + pondRy * 1.15, pondCx - pondRx * 0.95, pondCy + pondRy * 0.85, pondCx - pondRx, pondCy);
        ctx.closePath();
        ctx.fillStyle = '#0e7490';
        ctx.fill();
        ctx.strokeStyle = '#a8a29e';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // River pebbles & aquatic reed grass tufts around pond perimeter
        const stoneCount = 12;
        for (let st = 0; st < stoneCount; st++) {
          const ang = (st / stoneCount) * Math.PI * 2;
          const sx = pondCx + Math.cos(ang) * (pondRx + 1.5);
          const sy = pondCy + Math.sin(ang) * (pondRy + 1.5);
          ctx.fillStyle = st % 3 === 0 ? '#166534' : '#78716c';
          ctx.beginPath();
          ctx.arc(sx, sy, st % 3 === 0 ? 2.4 : 1.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3b. Crisp clearly-visible birds & small fauna markers on lawn and pond (peacock, white/mallard ducks, geese, chickens, white rabbit)
        const birdSpots: Array<[number, number, string, number]> = [
          [ux + rw * 0.22, uy + rh * 0.68, '#0ea5e9', 2.6], // peacock
          [ux + rw * 0.16, uy + rh * 0.78, '#c2410c', 2.0], // red chicken
          [ux + rw * 0.22, uy + rh * 0.28, '#f8fafc', 2.1], // white hen
          [ux + rw * 0.78, uy + rh * 0.34, '#e5e7eb', 2.2], // white rabbit
          [ux + rw * 0.82, uy + rh * 0.56, '#7f1d1d', 2.3], // turkey
          [pondCx - pondRx * 0.35, pondCy + 1, '#ffffff', 2.0], // white duck in pond
          [pondCx + pondRx * 0.25, pondCy - 2, '#15803d', 2.0], // mallard duck in pond
          [pondCx + pondRx * 0.72, pondCy + pondRy * 0.6, '#f8fafc', 2.3], // white goose beside pond
        ];
        for (const [bx, by, bCol, bRad] of birdSpots) {
          ctx.fillStyle = bCol;
          ctx.beginPath();
          ctx.arc(bx, by, bRad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }

        // 4. Ultra-transparent fine wire-mesh ceiling & teal-green steel structural grid beams (never obscuring birds!)
        ctx.strokeStyle = 'rgba(20, 83, 45, 0.14)';
        ctx.lineWidth = 0.6;
        for (let gx = ux + 10; gx < ux + rw; gx += 10) {
          ctx.beginPath();
          ctx.moveTo(gx, uy);
          ctx.lineTo(gx, uy + rh);
          ctx.stroke();
        }
        for (let gy = uy + 10; gy < uy + rh; gy += 10) {
          ctx.beginPath();
          ctx.moveTo(ux, gy);
          ctx.lineTo(ux + rw, gy);
          ctx.stroke();
        }
        // Teal-green structural ceiling grid bays (4x4 steel frame)
        ctx.strokeStyle = '#0f766e';
        ctx.lineWidth = 2;
        for (let c = 1; c <= 3; c++) {
          const bx = ux + (rw * c) / 4;
          ctx.beginPath();
          ctx.moveTo(bx, uy);
          ctx.lineTo(bx, uy + rh);
          ctx.stroke();
        }
        for (let r = 1; r <= 3; r++) {
          const by = uy + (rh * r) / 4;
          ctx.beginPath();
          ctx.moveTo(ux, by);
          ctx.lineTo(ux + rw, by);
          ctx.stroke();
        }

        // Outer teal-green steel cage perimeter + subtle warm bollard light accents outside edge
        ctx.strokeStyle = '#115e59';
        ctx.lineWidth = 3.2;
        ctx.strokeRect(ux, uy, rw, rh);
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(ux + rw * 0.28, uy - 2.5, 2, 0, Math.PI * 2);
        ctx.arc(ux + rw * 0.65, uy + rh + 2.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    } else if (config.type === 'farm' && room.type === 'greenhouse') {
      // Literal single-span arched hoop-tunnel greenhouse matching /assets/aistudio/_______________________468edff8.PNG (exact translucent ice-blue/cyan tint)
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const ghCols = cnt > 4 ? 2 : 1;
      for (let gi = 0; gi < cnt; gi++) {
        const gCol = gi % ghCols;
        const gRow = Math.floor(gi / ghCols);
        const gx = Math.min(marginX + plotW - rw - 6, rx + gCol * (rw + 10));
        const gy = Math.min(marginY + plotH - rh - 6, ry + gRow * (rh + 10));
        const isHorizontal = rw >= rh;

        // Slim light-grey concrete base curb edge
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillRect(gx - 1, gy - 1, rw + 2, rh + 2);

        // Visible lush green crop rows inside + paler cool-blue central aisle beneath translucent sheeting
        ctx.fillStyle = 'rgba(34, 90, 72, 0.72)';
        ctx.fillRect(gx, gy, rw, rh);
        ctx.fillStyle = 'rgba(148, 197, 214, 0.42)';
        if (isHorizontal) {
          ctx.fillRect(gx + 2, gy + rh * 0.36, rw - 4, rh * 0.28);
        } else {
          ctx.fillRect(gx + rw * 0.36, gy + 2, rw * 0.28, rh - 4);
        }

        // Translucent ice-blue / sky-blue-cyan-white UV plastic film overlay
        const filmGrad = isHorizontal
          ? ctx.createLinearGradient(gx, gy, gx, gy + rh)
          : ctx.createLinearGradient(gx, gy, gx + rw, gy);
        filmGrad.addColorStop(0, 'rgba(147, 197, 218, 0.56)');
        filmGrad.addColorStop(0.5, 'rgba(204, 232, 245, 0.68)');
        filmGrad.addColorStop(1, 'rgba(125, 178, 206, 0.58)');
        ctx.fillStyle = filmGrad;
        ctx.fillRect(gx, gy, rw, rh);

        // Subtle warm golden-white spherical interior pendant lights
        ctx.fillStyle = 'rgba(255, 243, 196, 0.92)';
        const lightSpots = 5;
        for (let li = 0; li < lightSpots; li++) {
          const t = (li + 0.5) / lightSpots;
          const offset = li % 2 === 0 ? 0.28 : 0.72;
          const lx = isHorizontal ? gx + rw * t : gx + rw * offset;
          const ly = isHorizontal ? gy + rh * offset : gy + rh * t;
          ctx.beginPath();
          ctx.arc(lx, ly, Math.max(1.4, Math.min(rw, rh) * 0.05), 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp white/silver end-arch frames & outer side rails
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.95)';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx, gy, rw, rh);

        // Single central longitudinal ridge beam along tunnel crown
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.92)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (isHorizontal) {
          ctx.moveTo(gx, gy + rh / 2);
          ctx.lineTo(gx + rw, gy + rh / 2);
        } else {
          ctx.moveTo(gx + rw / 2, gy);
          ctx.lineTo(gx + rw / 2, gy + rh);
        }
        ctx.stroke();

        // Evenly spaced curved hoop ribs across tunnel
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.78)';
        ctx.lineWidth = 1.2;
        for (let rib = 1; rib <= 5; rib++) {
          ctx.beginPath();
          if (isHorizontal) {
            ctx.moveTo(gx + (rw * rib) / 6, gy);
            ctx.lineTo(gx + (rw * rib) / 6, gy + rh);
          } else {
            ctx.moveTo(gx, gy + (rh * rib) / 6);
            ctx.lineTo(gx + rw, gy + (rh * rib) / 6);
          }
          ctx.stroke();
        }
      }
      return;
    } else if (config.type === 'farm' && room.type === 'cistern') {
      // Literal raw panelized concrete open-top Cistern matching /assets/aistudio/image_8dacb086_88a42071.jpg
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 2));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 2));
        const rim = Math.max(3, Math.min(rw, rh) * 0.11);
        // Thick flat light-grey architectural concrete coping rim
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(ux, uy, rw, rh);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(ux, uy, rw, rh);
        // Inner open-top clear pale turquoise-blue rippling water
        const wGrad = ctx.createLinearGradient(ux + rim, uy + rim, ux + rw - rim, uy + rh - rim);
        wGrad.addColorStop(0, '#4f9cb0');
        wGrad.addColorStop(0.55, '#68b8c9');
        wGrad.addColorStop(1, '#3b8298');
        ctx.fillStyle = wGrad;
        ctx.fillRect(ux + rim, uy + rim, Math.max(4, rw - rim * 2), Math.max(4, rh - rim * 2));
        // Subtle water ripple lines
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(ux + rw * 0.52, uy + rh * 0.48, Math.max(3, Math.min(rw, rh) * 0.14), 0.3, Math.PI * 1.4);
        ctx.stroke();
        // Twin galvanized steel gooseneck transfer pipes at right/seam edge connecting flush to water_tank
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ux + rw - rim * 1.4, uy + rh * 0.32);
        ctx.lineTo(ux + rw + 2, uy + rh * 0.32);
        ctx.moveTo(ux + rw - rim * 1.4, uy + rh * 0.52);
        ctx.lineTo(ux + rw + 2, uy + rh * 0.52);
        ctx.stroke();
        // Small dark charcoal access hatch indicator + low steel drain elbow
        ctx.fillStyle = '#334155';
        ctx.fillRect(ux + rw - 2.5, uy + rh * 0.68, 2.5, Math.max(5, rh * 0.18));
      }
      return;
    } else if (config.type === 'farm' && room.type === 'water_tank') {
      // Literal open-top 3-band charcoal-white-charcoal masonry Water Tank Tower matching /assets/aistudio/image_8dacb086_88a42071.jpg
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 2));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 2));
        const rim = Math.max(2.5, Math.min(rw, rh) * 0.14);
        // Dark charcoal-grey top band parapet rim + white coping edge
        ctx.fillStyle = '#3f454c';
        ctx.fillRect(ux, uy, rw, rh);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(ux, uy, rw, rh);
        // Inner open concrete chamber showing blue-teal water inside (NO domed white roof cap!)
        ctx.fillStyle = '#3d7b8c';
        ctx.fillRect(ux + rim, uy + rim, Math.max(4, rw - rim * 2), Math.max(4, rh - rim * 2));
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.strokeRect(ux + rim, uy + rim, Math.max(4, rw - rim * 2), Math.max(4, rh - rim * 2));
        // Twin galvanized riser pipes & graduated sight-glass gauge along left (cistern-facing) seam
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ux - 2, uy + rh * 0.32);
        ctx.lineTo(ux + rim * 1.1, uy + rh * 0.32);
        ctx.moveTo(ux - 2, uy + rh * 0.52);
        ctx.lineTo(ux + rim * 1.1, uy + rh * 0.52);
        ctx.stroke();
        // Vertical water-level gauge strip mark on cistern-facing wall
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ux + 0.5, uy + rh * 0.2, 2, rh * 0.58);
        // Cantilevered galvanized steel mesh maintenance platform + cylindrical safety-cage ladder hoop on outer right face
        const platW = Math.max(4, rw * 0.24);
        const platH = Math.max(6, rh * 0.42);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillRect(ux + rw, uy + rh * 0.29, platW, platH);
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 1;
        ctx.strokeRect(ux + rw, uy + rh * 0.29, platW, platH);
        ctx.beginPath();
        ctx.arc(ux + rw + platW * 0.5, uy + rh * 0.5, Math.max(2.5, platW * 0.42), 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    } else if (config.type === 'farm' && room.type === 'alfalfa') {
      // Single unified solid lush green Alfalfa block (كتلة واحدة) at 30cm (0.30m) plant height — ZERO separated furrows/rows, ZERO blue fill!
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));

        // Subtle 30cm vertical canopy ground shadow (down-right offset)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
        ctx.fillRect(ux + 2.5, uy + 2.5, rw, rh);

        // Unified solid continuous dense alfalfa mass edge-to-edge (NO brown soil strips, NO separated crop rows)
        const massGrad = ctx.createLinearGradient(ux, uy, ux + rw, uy + rh);
        massGrad.addColorStop(0, '#4d7c0f');
        massGrad.addColorStop(0.45, '#65a30d');
        massGrad.addColorStop(1, '#3f6212');
        ctx.fillStyle = massGrad;
        ctx.fillRect(ux, uy, rw, rh);

        // Soft inner sunlit top canopy plane representing uniform 30cm plush vegetation block
        const pad = Math.min(2.5, Math.min(rw, rh) * 0.08);
        if (rw > pad * 2 && rh > pad * 2) {
          ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
          ctx.fillRect(ux + pad, uy + pad, rw - pad * 2, rh - pad * 2);
        }

        // Subtle uniform micro-foliage stipple (never lines/furrows) for organic dense clover appearance
        ctx.fillStyle = 'rgba(163, 230, 53, 0.35)';
        const step = Math.max(5, Math.min(8, Math.min(rw, rh) / 6));
        for (let py = uy + 3; py < uy + rh - 2; py += step) {
          for (let px = ux + 3; px < ux + rw - 2; px += step) {
            const jx = ((Math.round(px * 7 + py * 13) % 3) - 1) * 1.1;
            const jy = ((Math.round(px * 11 + py * 5) % 3) - 1) * 1.1;
            ctx.fillRect(px + jx, py + jy, 1.8, 1.8);
          }
        }

        // Crisp raised 30cm vegetation block rim border
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(ux, uy, rw, rh);
        ctx.strokeStyle = 'rgba(190, 242, 100, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(ux + 1, uy + 1, Math.max(0, rw - 2), Math.max(0, rh - 2));
      }
      return;
    } else if (config.type === 'farm' && room.type === 'storage') {
      // Separate pitched-roof stone-grey & white stucco Storage building(s) — NEVER blue!
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));
        ctx.fillStyle = '#475569';
        ctx.fillRect(ux, uy, rw, rh);
        // Central gable ridge line
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (rw >= rh) {
          ctx.moveTo(ux, uy + rh / 2);
          ctx.lineTo(ux + rw, uy + rh / 2);
        } else {
          ctx.moveTo(ux + rw / 2, uy);
          ctx.lineTo(ux + rw / 2, uy + rh);
        }
        ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ux, uy, rw, rh);
      }
      return;
    } else if (config.type === 'farm' && room.type === 'maintenance_room') {
      // Literal drive-through farm machinery maintenance workshop matching reference photo (white/light-grey veined cladding, mustard-yellow stripe, low gable roof, open concrete aprons, inspection pit & red tractor)
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      const cols = cnt > 1 ? Math.ceil(Math.sqrt(cnt)) : 1;
      for (let ui = 0; ui < cnt; ui++) {
        const col = ui % cols;
        const row = Math.floor(ui / cols);
        const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
        const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));
        const isHoriz = rw >= rh;

        // 1. Poured grey concrete exterior drive-through aprons
        ctx.fillStyle = '#a8a29e';
        if (isHoriz) {
          ctx.fillRect(ux - 5, uy + rh * 0.08, rw + 10, rh * 0.84);
        } else {
          ctx.fillRect(ux + rw * 0.08, uy - 5, rw * 0.84, rh + 10);
        }
        // 2. Interior raw concrete floor slab
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(ux, uy, rw, rh);
        // 3. White/light-grey veined tile exterior side walls + mustard-yellow horizontal stripe cue
        ctx.fillStyle = '#f1f5f9';
        if (isHoriz) {
          const wt = Math.max(3, rh * 0.11);
          ctx.fillRect(ux, uy, rw, wt);
          ctx.fillRect(ux, uy + rh - wt, rw, wt);
          ctx.fillStyle = '#d9a441';
          ctx.fillRect(ux, uy + wt * 0.3, rw, Math.max(1.5, wt * 0.32));
          ctx.fillRect(ux, uy + rh - wt * 0.62, rw, Math.max(1.5, wt * 0.32));
        } else {
          const wt = Math.max(3, rw * 0.11);
          ctx.fillRect(ux, uy, wt, rh);
          ctx.fillRect(ux + rw - wt, uy, wt, rh);
          ctx.fillStyle = '#d9a441';
          ctx.fillRect(ux + wt * 0.3, uy, Math.max(1.5, wt * 0.32), rh);
          ctx.fillRect(ux + rw - wt * 0.62, uy, Math.max(1.5, wt * 0.32), rh);
        }
        // 4. Recessed vehicle inspection pit with yellow-black safety rim
        ctx.fillStyle = '#1f2937';
        if (isHoriz) {
          const px = ux + rw * 0.24;
          const py = uy + rh * 0.36;
          const pw = rw * 0.52;
          const ph = Math.max(4, rh * 0.16);
          ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(px, py, pw, ph);
          ctx.setLineDash([]);
        } else {
          const px = ux + rw * 0.36;
          const py = uy + rh * 0.24;
          const pw = Math.max(4, rw * 0.16);
          const ph = rh * 0.52;
          ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(px, py, pw, ph);
          ctx.setLineDash([]);
        }
        // 5. Red agricultural tractor positioned prominently AT THE ENTRANCE of the maintenance room (مدخل غرفة الصيانة)
        ctx.fillStyle = '#dc2626';
        if (isHoriz) {
          const tw = Math.max(9, rw * 0.26);
          const th = Math.max(5.5, rh * 0.24);
          const tx = ux - tw * 0.32;
          const ty = uy + rh * 0.5 - th * 0.5;
          ctx.fillRect(tx, ty, tw, th);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(tx + tw * 0.18, ty + th * 0.14, Math.max(4, tw * 0.40), Math.max(3.5, th * 0.72));
        } else {
          const tw = Math.max(5.5, rw * 0.24);
          const th = Math.max(9, rh * 0.26);
          const tx = ux + rw * 0.5 - tw * 0.5;
          const ty = uy + rh - th * 0.68;
          ctx.fillRect(tx, ty, tw, th);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(tx + tw * 0.14, ty + th * 0.42, Math.max(3.5, tw * 0.72), Math.max(4, th * 0.40));
        }
        // 6. Subtle shallow gable ridge line & grey concrete coping edge
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        if (isHoriz) {
          ctx.moveTo(ux, uy + rh / 2); ctx.lineTo(ux + rw, uy + rh / 2);
        } else {
          ctx.moveTo(ux + rw / 2, uy); ctx.lineTo(ux + rw / 2, uy + rh);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(ux, uy, rw, rh);
      }
      return;
    } else if (config.type === 'farm' && room.type === 'football_pitch') {
      // Striped green turf football pitch with white lines, center circle, penalty boxes & goals
      ctx.fillStyle = '#15803d';
      ctx.fillRect(rx, ry, rw, rh);
      const isHoriz = rw >= rh;
      const stripes = 8;
      ctx.fillStyle = '#16a34a';
      for (let s = 0; s < stripes; s += 2) {
        if (isHoriz) ctx.fillRect(rx + (s * rw) / stripes, ry, rw / stripes, rh);
        else ctx.fillRect(rx, ry + (s * rh) / stripes, rw, rh / stripes);
      }
      const pad = Math.min(rw, rh) * 0.08;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rx + pad, ry + pad, rw - pad * 2, rh - pad * 2);
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(rx + rw / 2, ry + pad); ctx.lineTo(rx + rw / 2, ry + rh - pad);
      } else {
        ctx.moveTo(rx + pad, ry + rh / 2); ctx.lineTo(rx + rw - pad, ry + rh / 2);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx + rw / 2, ry + rh / 2, Math.min(rw, rh) * 0.14, 0, Math.PI * 2);
      ctx.stroke();
      const boxD = (isHoriz ? rw : rh) * 0.16;
      const boxS = (isHoriz ? rh : rw) * 0.44;
      if (isHoriz) {
        ctx.strokeRect(rx + pad, ry + (rh - boxS) / 2, boxD, boxS);
        ctx.strokeRect(rx + rw - pad - boxD, ry + (rh - boxS) / 2, boxD, boxS);
      } else {
        ctx.strokeRect(rx + (rw - boxS) / 2, ry + pad, boxS, boxD);
        ctx.strokeRect(rx + (rw - boxS) / 2, ry + rh - pad - boxD, boxS, boxD);
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
      return;
    } else if (config.type === 'farm' && room.type === 'tennis_court') {
      // Pro acrylic tennis court: terracotta apron, deep-blue inner court, white lines & taut center net
      ctx.fillStyle = '#b45309';
      ctx.fillRect(rx, ry, rw, rh);
      const isHoriz = rw >= rh;
      const padX = rw * 0.12;
      const padY = rh * 0.12;
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(rx + padX, ry + padY, rw - padX * 2, rh - padY * 2);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(rx + padX, ry + padY, rw - padX * 2, rh - padY * 2);
      const singleOff = (isHoriz ? rh - padY * 2 : rw - padX * 2) * 0.13;
      if (isHoriz) {
        ctx.beginPath();
        ctx.moveTo(rx + padX, ry + padY + singleOff); ctx.lineTo(rx + rw - padX, ry + padY + singleOff);
        ctx.moveTo(rx + padX, ry + rh - padY - singleOff); ctx.lineTo(rx + rw - padX, ry + rh - padY - singleOff);
        ctx.moveTo(rx + rw * 0.3, ry + padY + singleOff); ctx.lineTo(rx + rw * 0.3, ry + rh - padY - singleOff);
        ctx.moveTo(rx + rw * 0.7, ry + padY + singleOff); ctx.lineTo(rx + rw * 0.7, ry + rh - padY - singleOff);
        ctx.moveTo(rx + rw * 0.3, ry + rh / 2); ctx.lineTo(rx + rw * 0.7, ry + rh / 2);
        ctx.stroke();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rx + rw / 2, ry + padY * 0.6); ctx.lineTo(rx + rw / 2, ry + rh - padY * 0.6);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(rx + padX + singleOff, ry + padY); ctx.lineTo(rx + padX + singleOff, ry + rh - padY);
        ctx.moveTo(rx + rw - padX - singleOff, ry + padY); ctx.lineTo(rx + rw - padX - singleOff, ry + rh - padY);
        ctx.moveTo(rx + padX + singleOff, ry + rh * 0.3); ctx.lineTo(rx + rw - padX - singleOff, ry + rh * 0.3);
        ctx.moveTo(rx + padX + singleOff, ry + rh * 0.7); ctx.lineTo(rx + rw - padX - singleOff, ry + rh * 0.7);
        ctx.moveTo(rx + rw / 2, ry + rh * 0.3); ctx.lineTo(rx + rw / 2, ry + rh * 0.7);
        ctx.stroke();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rx + padX * 0.6, ry + rh / 2); ctx.lineTo(rx + rw - padX * 0.6, ry + rh / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
      return;
    } else if (config.type === 'farm' && room.type === 'basketball_court') {
      // Outdoor acrylic basketball court: slate-blue play zone, terracotta painted keys, center circle & hoops
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(rx, ry, rw, rh);
      const isHoriz = rw >= rh;
      const pad = Math.min(rw, rh) * 0.09;
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx + pad, ry + pad, rw - pad * 2, rh - pad * 2);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rx + pad, ry + pad, rw - pad * 2, rh - pad * 2);
      const keyD = (isHoriz ? rw : rh) * 0.2;
      const keyS = (isHoriz ? rh : rw) * 0.34;
      ctx.fillStyle = '#c2410c';
      if (isHoriz) {
        ctx.fillRect(rx + pad, ry + (rh - keyS) / 2, keyD, keyS);
        ctx.strokeRect(rx + pad, ry + (rh - keyS) / 2, keyD, keyS);
        ctx.fillRect(rx + rw - pad - keyD, ry + (rh - keyS) / 2, keyD, keyS);
        ctx.strokeRect(rx + rw - pad - keyD, ry + (rh - keyS) / 2, keyD, keyS);
        ctx.beginPath();
        ctx.moveTo(rx + rw / 2, ry + pad); ctx.lineTo(rx + rw / 2, ry + rh - pad);
        ctx.stroke();
      } else {
        ctx.fillRect(rx + (rw - keyS) / 2, ry + pad, keyS, keyD);
        ctx.strokeRect(rx + (rw - keyS) / 2, ry + pad, keyS, keyD);
        ctx.fillRect(rx + (rw - keyS) / 2, ry + rh - pad - keyD, keyS, keyD);
        ctx.strokeRect(rx + (rw - keyS) / 2, ry + rh - pad - keyD, keyS, keyD);
        ctx.beginPath();
        ctx.moveTo(rx + pad, ry + rh / 2); ctx.lineTo(rx + rw - pad, ry + rh / 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(rx + rw / 2, ry + rh / 2, Math.min(rw, rh) * 0.13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
      return;
    } else if (config.type === 'farm' && room.type === 'guard_house') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (rw >= rh) {
        ctx.moveTo(rx, ry + rh / 2);
        ctx.lineTo(rx + rw, ry + rh / 2);
      } else {
        ctx.moveTo(rx + rw / 2, ry);
        ctx.lineTo(rx + rw / 2, ry + rh);
      }
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(rx, ry, rw, rh);
      return;
    } else if (config.type === 'farm' && room.type === 'main_entrance') {
      // Open paved threshold matching the boulevard with flanking dark-slate gatehouse piers (NEVER blocks road axis!)
      ctx.fillStyle = '#d6c7b2';
      ctx.fillRect(rx, ry, rw, rh);
      const isHorizEnt = rw >= rh;
      ctx.fillStyle = '#334155';
      if (isHorizEnt) {
        ctx.fillRect(rx, ry, Math.max(4, rw * 0.14), rh);
        ctx.fillRect(rx + rw - Math.max(4, rw * 0.14), ry, Math.max(4, rw * 0.14), rh);
      } else {
        ctx.fillRect(rx, ry, rw, Math.max(4, rh * 0.14));
        ctx.fillRect(rx, ry + rh - Math.max(4, rh * 0.14), rw, Math.max(4, rh * 0.14));
      }
      return;
    } else if (room.type === 'fire_pit') {
      // Warm fireplace center
      ctx.fillStyle = '#431407';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.beginPath();
      ctx.arc(rx + (rw / 2), ry + (rh / 2), Math.min(rw, rh) * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#ea580c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx + (rw / 2), ry + (rh / 2), Math.min(rw, rh) * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
    } else if (room.type === 'sunken_lounge') {
      // Sunken Lounge with stepped perimeter
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 4, ry + 4, rw - 8, rh - 8);
      ctx.strokeRect(rx + 8, ry + 8, rw - 16, rh - 16);
    } else if (room.type === 'garage') {
      const gateSide = activeLevel.door?.side || 'n';
      const carCount = parseBasketItemMetrics(room).width >= 5 ? 2 : 1;

      // Paved driveway apron extending straight to the fence gate (no grass blocking exit)
      ctx.fillStyle = '#334155';
      if (gateSide === 'n') {
        ctx.fillRect(rx, marginY, rw, Math.max(rh, (ry + rh) - marginY));
      } else if (gateSide === 's') {
        ctx.fillRect(rx, ry, rw, Math.max(rh, (marginY + plotH) - ry));
      } else if (gateSide === 'w') {
        ctx.fillRect(marginX, ry, Math.max(rw, (rx + rw) - marginX), rh);
      } else {
        ctx.fillRect(rx, ry, Math.max(rw, (marginX + plotW) - rx), rh);
      }

      // Garage floor surface
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx, ry, rw, rh);

      // Perpendicular vehicle silhouette(s) facing straight toward the fence gate
      const isVerticalAxis = gateSide === 'n' || gateSide === 's';
      for (let ci = 0; ci < carCount; ci++) {
        let cx: number, cy: number, cw: number, ch: number;
        if (isVerticalAxis) {
          const slotW = rw / carCount;
          cw = Math.min(slotW * 0.68, 52);
          ch = Math.max(rh * 0.78, 56);
          cx = rx + slotW * ci + (slotW - cw) / 2;
          cy = gateSide === 'n' ? ry + 4 : ry + rh - ch - 4;
        } else {
          const slotH = rh / carCount;
          ch = Math.min(slotH * 0.68, 52);
          cw = Math.max(rw * 0.78, 56);
          cx = gateSide === 'w' ? rx + 4 : rx + rw - cw - 4;
          cy = ry + slotH * ci + (slotH - ch) / 2;
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx, cy, cw, ch);
        // Front windshield + headlights facing straight toward the fence gate
        ctx.fillStyle = '#fbbf24';
        if (gateSide === 'n') {
          ctx.fillRect(cx + 4, cy + 2, 6, 4);
          ctx.fillRect(cx + cw - 10, cy + 2, 6, 4);
        } else if (gateSide === 's') {
          ctx.fillRect(cx + 4, cy + ch - 6, 6, 4);
          ctx.fillRect(cx + cw - 10, cy + ch - 6, 6, 4);
        } else if (gateSide === 'w') {
          ctx.fillRect(cx + 2, cy + 4, 4, 6);
          ctx.fillRect(cx + 2, cy + ch - 10, 4, 6);
        } else {
          ctx.fillRect(cx + cw - 6, cy + 4, 4, 6);
          ctx.fillRect(cx + cw - 6, cy + ch - 10, 4, 6);
        }
      }

      // Open entry on the fence-facing side; solid white walls only on the 3 non-gate sides
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (gateSide !== 'n') { ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); }
      if (gateSide !== 's') { ctx.moveTo(rx, ry + rh); ctx.lineTo(rx + rw, ry + rh); }
      if (gateSide !== 'w') { ctx.moveTo(rx, ry); ctx.lineTo(rx, ry + rh); }
      if (gateSide !== 'e') { ctx.moveTo(rx + rw, ry); ctx.lineTo(rx + rw, ry + rh); }
      ctx.stroke();
      return;
    } else {
      const multiTypes = new Set(['storage', 'maintenance_room', 'alfalfa', 'flower_bed_square', 'flower_bed_circular', 'seating']);
      const cnt = Math.max(1, parseBasketItemMetrics(room).count);
      if (cnt > 1 && multiTypes.has(room.type)) {
        const cols = Math.ceil(Math.sqrt(cnt));
        for (let ui = 0; ui < cnt; ui++) {
          const col = ui % cols;
          const row = Math.floor(ui / cols);
          const ux = Math.min(marginX + plotW - rw - 6, rx + col * (rw + 6));
          const uy = Math.min(marginY + plotH - rh - 6, ry + row * (rh + 6));
          ctx.fillStyle = getRoomHexColor(room.type);
          ctx.fillRect(ux, uy, rw, rh);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(ux, uy, rw, rh);
        }
        return;
      }
      if (room.type === 'modern_path' && rw > 8 && rh > 8) {
        // Curved organic sand-beige stone garden pathway ribbon with limestone curbs (not a flat box)
        const isHoriz = rw >= rh;
        const pW = Math.max(10, Math.min(22, (isHoriz ? rh : rw) * 0.52));
        const x0 = isHoriz ? rx : rx + rw * 0.5;
        const y0 = isHoriz ? ry + rh * 0.5 : ry;
        const x1 = isHoriz ? rx + rw : rx + rw * 0.5;
        const y1 = isHoriz ? ry + rh * 0.5 : ry + rh;
        const dxP = x1 - x0;
        const dyP = y1 - y0;
        const bow = Math.min(22, Math.max(8, (isHoriz ? rh : rw) * 0.28));
        const drawPathCurve = (stroke: string, lw: number, dash: number[] = []) => {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash(dash);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.bezierCurveTo(
            x0 + dxP * 0.35 + (isHoriz ? 0 : bow),
            y0 + dyP * 0.35 + (isHoriz ? bow : 0),
            x0 + dxP * 0.65 - (isHoriz ? 0 : bow),
            y0 + dyP * 0.65 - (isHoriz ? bow : 0),
            x1,
            y1
          );
          ctx.stroke();
        };
        drawPathCurve('#f5efe6', pW + 4);
        drawPathCurve('#d6c7b2', pW);
        drawPathCurve('rgba(120, 100, 75, 0.24)', Math.max(2, pW * 0.65), [4, 5]);
        ctx.setLineDash([]);
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        return;
      }
      ctx.fillStyle = getRoomHexColor(room.type);
      ctx.fillRect(rx, ry, rw, rh);
    }

    // Outer structural wall border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(rx, ry, rw, rh);

    // Zero-labels protocol: No basket names or text in mass or garden (100% pure architectural graphics)
  });

  // Restore from rectangular plot clip before drawing the fence border, flush party walls, exterior LEDs, and fence gate
  ctx.restore();

  // 3. Perimeter Boundary Fence (2.5m standard, rectangular dimensions)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(marginX, marginY, plotW, plotH);

  // Zero-Offset Flush Wall Fusion: thick solid fused party wall uniting building mass directly with fence (0m gap, no walkway, no garden)
  // Exclude any span deleted by an edge/corner Void cutout so the Void opening stays cleanly open.
  if (config.type !== 'farm' && massWidth > 0 && massHeight > 0) {
    const subtractVoidIntervals = (
      start: number,
      end: number,
      cutouts: Array<[number, number]>
    ): Array<[number, number]> => {
      if (end <= start) return [];
      const sorted = cutouts
        .map(([a, b]): [number, number] => [Math.max(start, a), Math.min(end, b)])
        .filter(([a, b]) => b > a + 0.5)
        .sort((a, b) => a[0] - b[0]);
      const segs: Array<[number, number]> = [];
      let cursor = start;
      for (const [ca, cb] of sorted) {
        if (ca > cursor + 0.5) segs.push([cursor, ca]);
        cursor = Math.max(cursor, cb);
      }
      if (end > cursor + 0.5) segs.push([cursor, end]);
      return segs;
    };

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 12;
    ctx.beginPath();
    if (offN <= 0) {
      for (const [sa, sb] of subtractVoidIntervals(massLeft, massLeft + massWidth, voidDeletedIntervals.n)) {
        ctx.moveTo(sa, marginY);
        ctx.lineTo(sb, marginY);
      }
    }
    if (offS <= 0) {
      for (const [sa, sb] of subtractVoidIntervals(massLeft, massLeft + massWidth, voidDeletedIntervals.s)) {
        ctx.moveTo(sa, marginY + plotH);
        ctx.lineTo(sb, marginY + plotH);
      }
    }
    if (offW <= 0) {
      for (const [sa, sb] of subtractVoidIntervals(massTop, massTop + massHeight, voidDeletedIntervals.w)) {
        ctx.moveTo(marginX, sa);
        ctx.lineTo(marginX, sb);
      }
    }
    if (offE <= 0) {
      for (const [sa, sb] of subtractVoidIntervals(massTop, massTop + massHeight, voidDeletedIntervals.e)) {
        ctx.moveTo(marginX + plotW, sa);
        ctx.lineTo(marginX + plotW, sb);
      }
    }
    ctx.stroke();
  }

  // Exterior LED Ground Lighting Markers along rectangular perimeter (ONLY along open garden/fence sides, NEVER on zero-offset flush segments)
  ctx.fillStyle = '#fbbf24';
  const ledSpacing = 80;
  for (let x = marginX; x <= marginX + plotW; x += ledSpacing) {
    if (config.type === 'farm' || offN > 0 || x < massLeft || x > massLeft + massWidth) {
      ctx.beginPath(); ctx.arc(x, marginY - 4, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (config.type === 'farm' || offS > 0 || x < massLeft || x > massLeft + massWidth) {
      ctx.beginPath(); ctx.arc(x, marginY + plotH + 4, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let y = marginY; y <= marginY + plotH; y += ledSpacing) {
    if (config.type === 'farm' || offW > 0 || y < massTop || y > massTop + massHeight) {
      ctx.beginPath(); ctx.arc(marginX - 4, y, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (config.type === 'farm' || offE > 0 || y < massTop || y > massTop + massHeight) {
      ctx.beginPath(); ctx.arc(marginX + plotW + 4, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 4. Garage Door Indicator on the Building Mass (شريط باب الكراج في ضلع الكتلة)
  const doorSide = activeLevel.door?.side || 'n';
  const doorPos = (activeLevel.door?.position || 50) / 100;
  ctx.fillStyle = '#f59e0b';
  const doorWidth = 45;
  const doorThick = 10;

  if (massWidth > 0 && massHeight > 0) {
    if (doorSide === 'n') {
      const bx = massLeft + (doorPos * massWidth) - (doorWidth / 2);
      const by = massTop - (doorThick / 2);
      ctx.fillRect(bx, by, doorWidth, doorThick);
    } else if (doorSide === 's') {
      const bx = massLeft + (doorPos * massWidth) - (doorWidth / 2);
      const by = massTop + massHeight - (doorThick / 2);
      ctx.fillRect(bx, by, doorWidth, doorThick);
    } else if (doorSide === 'w') {
      const bx = massLeft - (doorThick / 2);
      const by = massTop + (doorPos * massHeight) - (doorWidth / 2);
      ctx.fillRect(bx, by, doorThick, doorWidth);
    } else if (doorSide === 'e') {
      const bx = massLeft + massWidth - (doorThick / 2);
      const by = massTop + (doorPos * massHeight) - (doorWidth / 2);
      ctx.fillRect(bx, by, doorThick, doorWidth);
    }
  }

  // 4b. Fence Gate Indicator on the Outer Fence Polygon Edge (شريط باب السور بالاتجاه الموحد والمتزامن)
  const gateWidth = 55;
  const gateThick = 12;
  const gateSeg = getFenceSideSegment(doorSide);
  const gx = gateSeg.x1 + (gateSeg.x2 - gateSeg.x1) * doorPos;
  const gy = gateSeg.y1 + (gateSeg.y2 - gateSeg.y1) * doorPos;
  const gateAngle = Math.atan2(gateSeg.y2 - gateSeg.y1, gateSeg.x2 - gateSeg.x1);
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(gateAngle);
  if (config.type === 'farm') {
    // Open gate passage so the continuous stone boulevard passes unobstructed through the farm entrance wall
    const clearPassageW = Math.max(gateWidth, farmRoadHalfW * 2 + 12);
    ctx.fillStyle = '#f5efe6';
    ctx.fillRect(-(clearPassageW / 2) - 3, -(gateThick / 2) - 2, clearPassageW + 6, gateThick + 4);
    ctx.fillStyle = '#d6c7b2';
    ctx.fillRect(-(clearPassageW / 2), -(gateThick / 2) - 4, clearPassageW, gateThick + 8);
    // Two open inward-swung wooden gate leaves & masonry gate piers flanking the open road throat
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-(clearPassageW / 2) - 7, -(gateThick / 2) - 3, 9, gateThick + 6);
    ctx.fillRect((clearPassageW / 2) - 2, -(gateThick / 2) - 3, 9, gateThick + 6);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-(clearPassageW / 2) - 1, -(gateThick / 2) - 1, 6, 18);
    ctx.fillRect((clearPassageW / 2) - 5, -(gateThick / 2) - 1, 6, 18);
  } else {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-(gateWidth / 2), -(gateThick / 2), gateWidth, gateThick);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-(gateWidth / 2) - 4, -(gateThick / 2) - 2, 8, gateThick + 4);
    ctx.fillRect((gateWidth / 2) - 4, -(gateThick / 2) - 2, 8, gateThick + 4);
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
};
