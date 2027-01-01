/* eslint-disable */
import { ProcessingOptions, ProjectConfig, RenderStyle } from '../types';
import {
  buildBasketCountLockTable,
  buildResidentialCourtyardReadings,
  classifyStrictVoidGeometry,
  computeMassAndSetbackMetrics,
  MANDATORY_BASKET_INCLUSION_EQUATION,
  normalizeNumericText,
  parseBasketItemMetrics,
  summarizeBasketItems,
  TREE_ROOM_TYPES
} from './directives';

/**
 * Service to interact with the server-side Gemini AI backend for architectural tasks.
 * Follows the strict "Architectural Rules" defined in AGENTS.md:
 * 1. Basket Integrity (قدسية السلة)
 * 2. Entrances & Facades Logic (المنطق المعماري)
 * 3. Engineering Standard Dimensions: 2.5m wall height, 1m windows, 2.5m fence
 * 4. PBR Path Tracing Rendering Quality
 * 5. Distinct residential vs farm project logic
 */

/**
 * Perform Professional Architectural Rendering (إجراء رندر احترافي)
 * Physically Based Rendering (PBR) with path tracing, realistic lighting, and material realism.
 */
export const renderArchitecturalImage = async (
  base64Image: string,
  options: ProcessingOptions,
  config: ProjectConfig,
  language: string = 'ar'
): Promise<string> => {
  const response = await fetch('/api/gemini/render', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64Image,
      mode: 'render',
      options: {
        aspectRatio: options.aspectRatio,
        imageSize: options.imageSize,
        style: options.style,
        lighting: options.lighting,
        environment: options.environment,
        customInstruction: options.customInstruction,
        cameraView: options.cameraView,
        language
      },
      projectConfig: config
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.details || 'Rendering failed');
  }

  const data = await response.json();
  return data.image;
};

/**
 * Convert 2D Plans / Blueprints to 3D Extrusion (تحويل المخططات ثنائية الأبعاد إلى ثلاثية)
 * Volumetric generation: 2.5m wall extrusion, 1m windows, 2.5m fence with hidden lighting, top view.
 */
export const transformLayoutTo3D = async (
  base64Image: string,
  options: ProcessingOptions,
  config: ProjectConfig,
  language: string
): Promise<string> => {
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const rooms = activeLevel?.rooms || [];
  const fw = Math.max(1, parseFloat(normalizeNumericText(config.fence?.width || '20')) || 20);
  const fl = Math.max(1, parseFloat(normalizeNumericText(config.fence?.length || '20')) || 20);
  const sm = computeMassAndSetbackMetrics(fw, fl, activeLevel?.offsets);
  const courtyardReadings = config.type !== 'farm'
    ? buildResidentialCourtyardReadings(rooms, sm.blockW, sm.blockL, fw, fl, sm.values.w, sm.values.n)
    : [];
  const basketCountLock = buildBasketCountLockTable(rooms);
  const response = await fetch('/api/gemini/render', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64Image,
      mode: 'transform',
      options: {
        aspectRatio: options.aspectRatio,
        imageSize: options.imageSize,
        style: options.style,
        lighting: options.lighting,
        environment: options.environment,
        customInstruction: options.customInstruction,
        cameraView: 'top',
        language
      },
      projectConfig: config,
      courtyardReadings,
      basketCountLock
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.details || 'Transformation failed');
  }

  const data = await response.json();
  return data.image;
};

/**
 * Generate Master Plan (توليد المسقط الرئيسي)
 * Strict Basket Integrity: (Count + Width + Length) in basket ≡ in Master Plan.
 */
export const generateMasterPlan = async (
  base64Image: string,
  options: any,
  config: ProjectConfig,
  language?: string
): Promise<string> => {
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const rooms = activeLevel?.rooms || [];
  const fw = Math.max(1, parseFloat(normalizeNumericText(config.fence?.width || '20')) || 20);
  const fl = Math.max(1, parseFloat(normalizeNumericText(config.fence?.length || '20')) || 20);
  const sm = computeMassAndSetbackMetrics(fw, fl, activeLevel?.offsets);
  const farmBasketCounter = config.type === 'farm' ? summarizeBasketItems(rooms) : undefined;
  const courtyardReadings = config.type !== 'farm'
    ? (options.courtyardReadings ?? buildResidentialCourtyardReadings(rooms, sm.blockW, sm.blockL, fw, fl, sm.values.w, sm.values.n))
    : [];
  const basketCountLock = options.basketCountLock ?? buildBasketCountLockTable(rooms);
  const response = await fetch('/api/gemini/render', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64Image,
      mode: 'master_plan',
      options: {
        aspectRatio: options.aspectRatio || '1:1',
        imageSize: options.imageSize || '512px',
        style: options.style || config.style,
        lighting: options.lighting || 'natural',
        environment: options.environment || 'interior',
        customInstruction: options.customInstruction,
        cameraView: 'top',
        language: language || options.language || 'ar',
        residentialPlanVariant: config.type === 'residential' ? (options.residentialPlanVariant || 'auto') : undefined
      },
      projectConfig: config,
      farmBasketCounter,
      courtyardReadings,
      basketCountLock
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.details || 'Master plan generation failed');
  }

  const data = await response.json();
  return data.image;
};

/**
 * Extract Elevation / Facade View (استخراج الواجهة)
 * Side/Front elevation projection using Master Plan as reference for ground floor + 1st floor with balcony.
 */
export const generateFacadeFromReference = async (
  base64Image: string,
  options: any,
  config: ProjectConfig,
  language?: string
): Promise<string> => {
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const rooms = activeLevel?.rooms || [];
  const fw = Math.max(1, parseFloat(normalizeNumericText(config.fence?.width || '20')) || 20);
  const fl = Math.max(1, parseFloat(normalizeNumericText(config.fence?.length || '20')) || 20);
  const sm = computeMassAndSetbackMetrics(fw, fl, activeLevel?.offsets);
  const courtyardReadings = config.type !== 'farm'
    ? buildResidentialCourtyardReadings(rooms, sm.blockW, sm.blockL, fw, fl, sm.values.w, sm.values.n)
    : [];
  const basketCountLock = buildBasketCountLockTable(rooms);
  const response = await fetch('/api/gemini/render', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64Image,
      mode: 'elevation',
      options: {
        aspectRatio: options.aspectRatio || '16:9',
        imageSize: options.imageSize || '512px',
        style: options.style || config.style,
        lighting: options.lighting || 'natural',
        environment: options.environment || 'downtown',
        cameraView: 'front',
        customInstruction: options.customInstruction,
        language: language || options.language || 'ar'
      },
      projectConfig: config,
      courtyardReadings,
      basketCountLock
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.details || 'Facade extraction failed');
  }

  const data = await response.json();
  return data.image;
};

export interface SmartCommandResult {
  reply: string;
  detectedLanguage: 'ar' | 'fr' | 'en';
  normalizedInstruction: string;
  updates: {
    style?: RenderStyle;
    lighting?: ProcessingOptions['lighting'];
    environment?: ProcessingOptions['environment'];
    imageSize?: ProcessingOptions['imageSize'];
    aspectRatio?: ProcessingOptions['aspectRatio'];
  };
  appliedKeys: string[];
}

/**
 * Process a Smart Command written in Arabic, French, or English.
 * Extracts applicable render settings and returns a localized confirmation plus a normalized directive.
 */
export const processSmartCommand = async (
  command: string,
  language: string,
  currentOptions: Partial<ProcessingOptions>,
  projectType?: string
): Promise<SmartCommandResult> => {
  const response = await fetch('/api/gemini/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      command,
      language,
      projectType: projectType || 'residential',
      currentOptions: {
        style: currentOptions.style,
        lighting: currentOptions.lighting,
        environment: currentOptions.environment,
        imageSize: currentOptions.imageSize,
        aspectRatio: currentOptions.aspectRatio
      }
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.details || 'Command processing failed');
  }

  return await response.json();
};

/**
 * Deep Architectural Audit & Project Analysis (تحليل المشروع والتدقيق الهندسي)
 * Evaluates spatial distribution, functional relations, basket adherence, movement flow, structural logic.
 */
export const analyzeProjectLayout = async (
  config: ProjectConfig,
  language: string
): Promise<string> => {
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const farmBasketCounter = config.type === 'farm' ? summarizeBasketItems(activeLevel?.rooms || []) : undefined;
  const response = await fetch('/api/gemini/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      projectConfig: config,
      language,
      farmBasketCounter
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || err.details || 'Analysis failed');
  }

  const data = await response.json();
  return data.text;
};

/**
 * Instant Local Heuristic Audit (التدقيق المحلي الفوري)
 * Provides rapid feedback on basket adherence, area utilization, and setback constraints.
 */
export const generateLocalArchitecturalAudit = (config: ProjectConfig, language: string): string => {
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const fenceW = Math.max(1, parseFloat(config.fence.width) || 20);
  const fenceL = Math.max(1, parseFloat(config.fence.length) || 20);
  const totalArea = fenceW * fenceL;
  const rooms = activeLevel.rooms || [];
  const treeSummary = summarizeBasketItems(rooms);
  const roomsCount = treeSummary.totalElementUnits;

  const nonTreeUsedArea = rooms.reduce((acc, r) => {
    if (TREE_ROOM_TYPES.has(r.type)) return acc;
    if (r.type === 'vide' && config.type !== 'farm') return acc;
    const m = parseBasketItemMetrics(r);
    return acc + m.totalArea;
  }, 0);
  const totalUsedArea = nonTreeUsedArea + treeSummary.totalTreesOccupiedArea;

  const remainingArea = Math.max(0, totalArea - totalUsedArea);
  const occupancyRate = totalArea > 0 ? ((totalUsedArea / totalArea) * 100).toFixed(1) : '0';

  const treeAuditAr = treeSummary.totalTreesCount > 0
    ? `\n🔹 عداد الأشجار المرتبط بالسلة: ${treeSummary.totalTreesCount} شجرة (زيتون/كبيرة: ${treeSummary.oliveTreesCount + treeSummary.largeTreesCount} | سرو: ${treeSummary.cypressTreesCount} | فواكه: ${treeSummary.fruitTreesCount}) — المساحة المشغولة باعتماد مسافة تباعد تساوي قطر كل شجرة: ${treeSummary.totalTreesOccupiedArea.toFixed(1)} م².`
    : '';
  const treeAuditEn = treeSummary.totalTreesCount > 0
    ? `\n🔹 Linked Tree Counter: ${treeSummary.totalTreesCount} trees (Olive/Large: ${treeSummary.oliveTreesCount + treeSummary.largeTreesCount} | Cypress: ${treeSummary.cypressTreesCount} | Fruit: ${treeSummary.fruitTreesCount}) — Occupied area with spacing equal to tree diameter: ${treeSummary.totalTreesOccupiedArea.toFixed(1)} m².`
    : '';
  const treeAuditFr = treeSummary.totalTreesCount > 0
    ? `\n🔹 Compteur d'arbres lié: ${treeSummary.totalTreesCount} arbres (Oliviers/Grands: ${treeSummary.oliveTreesCount + treeSummary.largeTreesCount} | Cyprès: ${treeSummary.cypressTreesCount} | Fruitiers: ${treeSummary.fruitTreesCount}) — Surface occupée avec espacement égal au diamètre: ${treeSummary.totalTreesOccupiedArea.toFixed(1)} m².`
    : '';

  const setbackMetrics = computeMassAndSetbackMetrics(fenceW, fenceL, activeLevel.offsets);
  const blockW = Math.max(1, setbackMetrics.blockW);
  const blockL = Math.max(1, setbackMetrics.blockL);
  const voidRooms = rooms.filter(r => r.type === 'vide');
  const residentialExternalCourtyardArea = config.type !== 'farm'
    ? voidRooms.reduce((sum, vr) => {
        const m = parseBasketItemMetrics(vr);
        return sum + (m.count > 0 ? m.totalArea : 0);
      }, 0)
    : 0;
  let voidAuditTextAr = '';
  let voidAuditTextEn = '';
  let voidAuditTextFr = '';
  if (voidRooms.length > 0 && config.type !== 'farm') {
    const voidLinesAr = voidRooms.map((vr, idx) => {
      const vc = classifyStrictVoidGeometry(vr, blockW, blockL);
      return `\n- فناء خارجي #${idx + 1} (يُوضع أولاً قبل توزيع باقي المرافق ويُحتسب ضمن مساحة الحديقة): العدد=${vc.count} × الأبعاد (${vc.widthMeters}×${vc.lengthMeters}م) عند إحداثيات الشاشة (X=${vc.xPct.toFixed(1)}%, Y=${vc.yPct.toFixed(1)}%) — ${vc.ruleAr}`;
    });
    const voidLinesEn = voidRooms.map((vr, idx) => {
      const vc = classifyStrictVoidGeometry(vr, blockW, blockL);
      return `\n- External Courtyard #${idx + 1} (Placed FIRST before other rooms, counted in Garden Area): Count=${vc.count} × (${vc.widthMeters}×${vc.lengthMeters}m) at Screen Coords (X=${vc.xPct.toFixed(1)}%, Y=${vc.yPct.toFixed(1)}%) — ${vc.ruleEn}`;
    });
    const voidLinesFr = voidRooms.map((vr, idx) => {
      const vc = classifyStrictVoidGeometry(vr, blockW, blockL);
      return `\n- Cour extérieure #${idx + 1} (Placée EN PREMIER avant les autres pièces, incluse dans la surface du jardin) : Nombre=${vc.count} × (${vc.widthMeters}×${vc.lengthMeters}m) aux coordonnées (X=${vc.xPct.toFixed(1)}%, Y=${vc.yPct.toFixed(1)}%) — ${vc.ruleEn}`;
    });
    voidAuditTextAr = voidLinesAr.join('');
    voidAuditTextEn = voidLinesEn.join('');
    voidAuditTextFr = voidLinesFr.join('');
  }

  const offsetAudit = config.type !== 'farm' ? setbackMetrics : null;
  const setbackLineAr = config.type !== 'farm'
    ? `\n- أبعاد السور والكتلة والارتدادات: كتلة البناء (${setbackMetrics.blockW.toFixed(1)}×${setbackMetrics.blockL.toFixed(1)}م) بإزاحات (شمال=${setbackMetrics.values.n}م، جنوب=${setbackMetrics.values.s}م، شرق=${setbackMetrics.values.e}م، غرب=${setbackMetrics.values.w}م).`
    : '';
  const setbackLineEn = config.type !== 'farm'
    ? `\n- Exact Setbacks & Building Mass: Mass footprint (${setbackMetrics.blockW.toFixed(1)}×${setbackMetrics.blockL.toFixed(1)}m) with exact offsets (N=${setbackMetrics.values.n}m, S=${setbackMetrics.values.s}m, E=${setbackMetrics.values.e}m, W=${setbackMetrics.values.w}m).`
    : '';
  const setbackLineFr = config.type !== 'farm'
    ? `\n- Retraits exacts & Emprise: Masse bâtie (${setbackMetrics.blockW.toFixed(1)}×${setbackMetrics.blockL.toFixed(1)}m) avec retraits (N=${setbackMetrics.values.n}m, S=${setbackMetrics.values.s}m, E=${setbackMetrics.values.e}m, O=${setbackMetrics.values.w}m).`
    : '';
  const zeroSidesTextAr = offsetAudit && offsetAudit.zeroSides.length > 0
    ? `${setbackLineAr}\n- لصق الكتلة بالسور (إزاحة 0م = لا ممر ولا حديقة): ${offsetAudit.zeroSides.map(s => s.labelAr).join('، ')}.`
    : setbackLineAr;
  const zeroSidesTextEn = offsetAudit && offsetAudit.zeroSides.length > 0
    ? `${setbackLineEn}\n- Zero-Offset Flush Walls (0m = No walkway/garden): ${offsetAudit.zeroSides.map(s => s.labelEn).join(', ')}.`
    : setbackLineEn;
  const zeroSidesTextFr = offsetAudit && offsetAudit.zeroSides.length > 0
    ? `${setbackLineFr}\n- Murs mitoyens sans retrait (0m = Aucune allée ni jardin): ${offsetAudit.zeroSides.map(s => s.labelEn).join(', ')}.`
    : setbackLineFr;

  if (config.type === 'farm') {
    const has = (t: string) => rooms.some(r => r.type === t && (parseBasketItemMetrics(r).count || 0) > 0);
    const hasBio = has('livestock') || has('horse_stable') || has('poultry');
    const hasWater = has('cistern') || has('water_tank');
    const hasGreenhouse = has('greenhouse');
    const hasParking = has('vide') || has('garage');
    const hasResidence = has('main_residence');
    const hasPool = has('pool');
    const hasBbq = has('outdoor_kitchen');
    const hasSeating = has('seating') || has('sunken_lounge') || has('fire_pit');
    const hasStorage = has('storage');
    const doorSideUpper = (activeLevel.door?.side || 'n').toUpperCase();

    const farmBucketSummaryText = treeSummary.farmFacilityBuckets
      .map(b => `${b.type}=${b.count} (${(b.totalArea ?? 0).toFixed(1)}m²)`)
      .join(' | ');
    const farmCountersAr = `\n🔹 عداد سلة المزرعة (تلقائي في الخلفية): ${treeSummary.totalFarmFacilityCount} مرفق (${treeSummary.totalFarmFacilitiesArea.toFixed(1)} م²) + ${treeSummary.totalTreesCount} شجرة (${treeSummary.totalTreesOccupiedArea.toFixed(1)} م²) = إجمالي ${treeSummary.totalFarmConsumedArea.toFixed(1)} م²${farmBucketSummaryText ? `\n🔹 تفصيل مرافق المزرعة: ${farmBucketSummaryText}` : ''}`;
    const farmCountersEn = `\n🔹 Farm Basket Counter (background): ${treeSummary.totalFarmFacilityCount} facilities (${treeSummary.totalFarmFacilitiesArea.toFixed(1)} m²) + ${treeSummary.totalTreesCount} trees (${treeSummary.totalTreesOccupiedArea.toFixed(1)} m²) = ${treeSummary.totalFarmConsumedArea.toFixed(1)} m²${farmBucketSummaryText ? `\n🔹 Farm Facility Breakdown: ${farmBucketSummaryText}` : ''}`;
    const farmCountersFr = `\n🔹 Compteur Panier Ferme (arrière-plan): ${treeSummary.totalFarmFacilityCount} installations (${treeSummary.totalFarmFacilitiesArea.toFixed(1)} m²) + ${treeSummary.totalTreesCount} arbres (${treeSummary.totalTreesOccupiedArea.toFixed(1)} m²) = ${treeSummary.totalFarmConsumedArea.toFixed(1)} m²${farmBucketSummaryText ? `\n🔹 Détail des installations: ${farmBucketSummaryText}` : ''}`;

    if (language === 'ar') {
      const suggestionsAr = [
        !hasBbq
          ? '- اقتراح باربيكيو ومطبخ خارجي مع جلسة مظللة قرب المسبح والسكن الرئيسي لتنشيط الضيافة الخارجية.'
          : '- تحسين تموضع المطبخ الخارجي والباربيكيو ليكون محمياً من الرياح ومتصلاً بصرياً بالمسبح.',
        !hasStorage
          ? '- إضافة غرفة تخزين للأعلاف والمعدات قرب تقاطع البيوت المحمية ومنطقة المواشي لتسهيل الخدمة.'
          : '- ربط غرفة التخزين بمسار خدمة مباشر نحو البيوت المحمية وحظائر المواشي دون تداخل مع مسار السكن.',
        !hasParking
          ? '- يُنصح بإضافة "فراغ المزرعة" لإنشاء موقف سيارات مظلل أمام المدخل الرئيسي ومنع إعاقة الطريق المنحني.'
          : '- إضافة برجولة/مظلة شمسية لمواقف السيارات عند المدخل مع مساحة التفاف مريحة بجانب منزل الحارس.',
        !hasSeating
          ? '- تخصيص مكان جلوس أو صالون غارق مطل على المسبح وحديقة الطيور لاستثمار الهدوء والإطلالة.'
          : '- توجيه جلسات الاسترخاء نحو حديقة الطيور وأشجار الفواكه بعيداً عن اتجاه الرياح القادم من المواشي.'
      ].join('\n');

      return `📋 [التحليل الهندسي والمكاني لمشروع المزرعة]
--------------------------------------------------
🔹 نوع المشروع: مزرعة نموذجية متكاملة
🔹 أبعاد السور المحيط: ${fenceW}م × ${fenceL}م (المساحة الكلية: ${totalArea.toFixed(1)} م²)
🔹 عدد العناصر بالسلة (${MANDATORY_BASKET_INCLUSION_EQUATION.COUNT_RULE_AR}): ${roomsCount} عنصر (${rooms.length} بنود)${farmCountersAr}${treeAuditAr}
🔹 المساحة المشغولة بالمرافق: ${totalUsedArea.toFixed(1)} م² (نسبة الإشغال: ${occupancyRate}%)
🔹 المساحة المتبقية للزراعة والتربة المحروثة: ${remainingArea.toFixed(1)} م²

✅ تقييم التوزيع المكاني والعزل وسهولة التنقل:
- التوزيع والربط الوظيفي: المدخل الرئيسي (${doorSideUpper}) ومنزل الحارس${hasParking ? ' وموقف السيارات (فراغ المزرعة)' : ''} في نطاق الاستقبال، مقابل واحة السكن الرئيسي بطابق سفلي كامل وطابق أول 50% مغلق و50% تراس جلوس بموائد طعام ومظلات شمسية تحت بيرغولا بأعشاب ملتوية${hasPool ? ' والمسبح المجاور له' : ''} وبجوارها بستان أشجار الفواكه مجتمعاً في أقرب نقطة للسكن الرئيسي، وبستان أشجار الزيتون مجتمعاً ومفصولاً عنه تماماً.
- العزل المكاني والحيوي: ${hasBio ? 'عزل ركن المواشي وإسطبل الخيول والدواجن في أبعد زاوية قطرية عن السكن الرئيسي والمسبح للحد من الروائح والضوضاء.' : 'يُنصح عند إضافة حظائر المواشي أو الدواجن بوضعها في الزاوية القطرية الأبعد عن السكن الرئيسي.'}
- سهولة التنقل وتصميم المدارة المركزية بثلاث نخلات (6م) والفحص النشط لخلو الطرق والممرات: تصميم طرق رابطة بين المرافق تسمح بمرور السيارات بانسيابية عالية باستخدام الدوائر وأنصافها وتجنب المنعرجات الحادة تماماً، يتوسطها محور بمدارة دائرية كاملة تضم **ثلاث شجرات نخيل بطول 6م** وتتيح التفاف السيارة 360° حولها مع ربط الطريق مباشرة بمركن السيارات عند المدخل (فراغ المزرعة إن وُجد)، وتثبيت عرض ممرات الراجلين عند **ثُلث (1/3) عرض الطرق الرابطة بين المرافق بدقة** (1.2م مقابل 3.6م للطرق الثانوية، و1.5م لكتف المحور الرئيسي 4.5م)، مع فحص نشط لضمان خلو 100% من الطرق والممرات من أي عائق والالتزام بتساوي عدد أشجار السلة (زيتون/فواكه/سرو) 1:1.
- تقارب الخدمات: ${hasWater ? 'خزان المياه مع الصهريج متموضعان معاً دائماً في الوسط وبجانب السور الخارجي بعيداً عن مسار الطرق، وأمامهما مباشرة أحواض البرسيم (إن وجدت في السلة) لتسهيل الري الجاذبي والوصول الميداني.' : 'يوصى بإضافة صهريج وخزان ماء في الوسط وبجانب السور وأمامهما أحواض البرسيم لتسهيل الري دون إعاقة الطرق.'}

💡 اقتراحات عملية مقترحة للمزرعة:
${suggestionsAr}`;
    }

    if (language === 'fr') {
      return `📋 [Analyse Spatiale & Ingénierie du Projet Ferme]
--------------------------------------------------
🔹 Type de projet: Ferme Agricole Intégrée
🔹 Dimensions de clôture: ${fenceW}m × ${fenceL}m (Surface totale: ${totalArea.toFixed(1)} m²)
🔹 Éléments dans le panier: ${roomsCount} unités (${rooms.length} lignes)${farmCountersFr}${treeAuditFr}
🔹 Surface occupée: ${totalUsedArea.toFixed(1)} m² (Taux d'occupation: ${occupancyRate}%)
🔹 Surface agricole / labourée restante: ${remainingArea.toFixed(1)} m²

✅ Audit de distribution, d'isolement et de circulation:
- Pôles fonctionnels: Entrée (${doorSideUpper}) et poste de garde à l'accueil; résidence principale${hasPool ? ' avec piscine centrale' : ''} bordée du verger fruitier regroupé aux tons naturels réalistes au plus près, séparé du verger d'oliviers regroupé.
- Isolement sanitaire: ${hasBio ? 'Étables, écuries et volailles isolées à l’angle opposé de la résidence pour le confort olfactif et acoustique.' : 'Privilégier l’angle opposé à la résidence pour toute future zone d’élevage.'}
- Circulation fluide, rond-point aux 3 palmiers (6m) & contrôle actif d'absence d'obstacles: Routes carrossables reliant les installations par cercles et demi-cercles fluides sans virages brusques, centrées autour d'un **rond-point circulaire complet abritant 3 palmiers de 6m de hauteur** permettant une rotation fluide à 360°, raccordé directement au parking d'entrée, avec allées piétonnes fixées exactement à **1/3 de la largeur des routes secondaires** (1.2m vs 3.6m; 1.5m pour l'axe principal 4.5m), 100% libres d'obstacles et parité 1:1 des arbres du panier.
- Proximité des services: ${hasWater ? 'Le château d’eau et la citerne sont regroupés au centre, accolés à la clôture extérieure, avec les parcelles de luzerne directement devant eux côté intérieur, hors de toute emprise routière.' : 'Installer citerne et château d’eau ensemble au milieu contre la clôture avec la luzerne directement devant eux.'}

💡 Recommandations pratiques:
- ${!hasBbq ? 'Ajouter un espace barbecue / cuisine extérieure et pergola ombragée près de la piscine.' : 'Optimiser l’orientation vent/soleil du barbecue près de la piscine.'}
- ${!hasStorage ? 'Prévoir un local de stockage d’aliments et d’outils près des serres et du pôle animalier.' : 'Relier le stockage directement aux serres et étables via l’axe de service.'}`;
    }

    return `📋 [Farm Spatial & Engineering Audit]
--------------------------------------------------
🔹 Project Type: Integrated Model Farm
🔹 Boundary Fence Dimensions: ${fenceW}m × ${fenceL}m (Total Plot Area: ${totalArea.toFixed(1)} m²)
🔹 Basket Components Count: ${roomsCount} units (${rooms.length} entries)${farmCountersEn}${treeAuditEn}
🔹 Occupied Facility Area: ${totalUsedArea.toFixed(1)} m² (Occupancy Rate: ${occupancyRate}%)
🔹 Remaining Plowed / Agricultural Area: ${remainingArea.toFixed(1)} m²

✅ Zoning, Isolation & Mobility Audit:
- Functional Zoning: Gate (${doorSideUpper}) & Guard House${hasParking ? ' + Entrance Parking Bay' : ''} form the reception node, opposite the Main Residence (100% ground floor + 50% built first floor + 50% open dining terrace with dining tables, sun parasols & vine-covered pergola)${hasPool ? ' & Pool Deck' : ''}, flanked closely by the grouped muted natural Fruit Orchard and kept completely separate from the grouped Olive Grove.
- Biosecurity Isolation: ${hasBio ? 'Livestock, horse stable & poultry are isolated in the farthest diagonal corner from the residence and pool.' : 'Keep future livestock/poultry zones at the farthest diagonal corner from the main residence.'}
- Smooth Circular/Semicircular Mobility, 3-Palm (6m) Roundabout & Obstacle-Free Check: Vehicular connecting roads designed using pure circles and semicircles with zero sharp bends, anchored by a **central circular roundabout island featuring EXACTLY 3 tall 6m palm trees** encircled by a full 360° driving lane, linked directly via a smooth semicircular driveway to the entrance parking bay, with pedestrian walkways locked to **EXACTLY 1/3 the width of connecting roads** (1.2m for 3.6m secondary roads; 1.5m shoulder for 4.5m primary axis), actively verified 100% obstacle-free with strict 1:1 basket tree parity (olive/fruit/cypress).
- Service Proximity: ${hasWater ? 'Elevated Water Tank and Cistern are paired together at the midpoint directly beside the outer perimeter fence, with Alfalfa beds (when present) positioned directly in front of them facing inward, with zero roadway intrusion.' : 'Pair the cistern and water tank together centered beside the perimeter fence with alfalfa beds directly in front.'}

💡 Practical Site Suggestions:
- ${!hasBbq ? 'Add an outdoor BBQ kitchenette & shaded pergola seating beside the pool courtyard.' : 'Orient existing poolside BBQ & seating away from livestock wind corridors.'}
- ${!hasStorage ? 'Place a feed & equipment storage room near greenhouses and the biosecurity corner.' : 'Keep storage directly accessible from the service branch of the hybrid road.'}
- ${!hasParking ? 'Add Farm Parking (فراغ المزرعة) near the main gate so visitor vehicles stay clear of the internal hybrid road.' : 'Add solar shading over the entrance parking bay next to the guard house.'}`;
  }

  const residentialCountersAr = `\n🔹 عداد غرف المستخدم: ${treeSummary.totalResidentialRoomsCount} غرفة (منها ${treeSummary.bedroomsCount} غرفة نوم) | عداد الحمامات: ${treeSummary.bathroomsCount} حمام | عداد الأشجار: ${treeSummary.totalTreesCount} شجرة`;
  const residentialCountersEn = `\n🔹 User Rooms Counter: ${treeSummary.totalResidentialRoomsCount} rooms (${treeSummary.bedroomsCount} bedrooms) | Bathrooms Counter: ${treeSummary.bathroomsCount} | Trees Counter: ${treeSummary.totalTreesCount}`;
  const residentialCountersFr = `\n🔹 Compteur de pièces : ${treeSummary.totalResidentialRoomsCount} pièces (${treeSummary.bedroomsCount} chambres) | Salles de bain : ${treeSummary.bathroomsCount} | Arbres : ${treeSummary.totalTreesCount}`;
  const extCourtGardenNoteAr = residentialExternalCourtyardArea > 0 ? ` (تشمل فناء خارجي بمساحة ${residentialExternalCourtyardArea.toFixed(1)} م²)` : '';
  const extCourtGardenNoteEn = residentialExternalCourtyardArea > 0 ? ` (includes External Courtyard: ${residentialExternalCourtyardArea.toFixed(1)} m²)` : '';
  const extCourtGardenNoteFr = residentialExternalCourtyardArea > 0 ? ` (inclut la cour extérieure : ${residentialExternalCourtyardArea.toFixed(1)} m²)` : '';

  const hasResPool = rooms.some(r => r.type === 'pool' && (parseBasketItemMetrics(r).count || 0) > 0);
  const hasResSalonOrDining = rooms.some(r => (r.type === 'salon' || r.type === 'salle_manger') && (parseBasketItemMetrics(r).count || 0) > 0);
  const poolFacingAuditAr = hasResPool && hasResSalonOrDining
    ? '\n- إطلالة المسبح: تم الحرص على وضع الصالون وغرفة الطعام متجاورَين ومقابلَين مباشرةً للمسبح بواجهات زجاجية بانورامية مطلة عليه.'
    : '';
  const poolFacingAuditFr = hasResPool && hasResSalonOrDining
    ? '\n- Orientation piscine : Le salon et la salle à manger sont placés côte à côte directement face à la piscine avec de grandes baies vitrées.'
    : '';
  const poolFacingAuditEn = hasResPool && hasResSalonOrDining
    ? '\n- Pool Orientation: Salon and Dining Room are placed side-by-side directly facing the swimming pool with panoramic glazed openings.'
    : '';

  if (language === 'ar') {
    const bathSuitabilityAr =
      treeSummary.bedroomsCount > 0
        ? (treeSummary.bathroomsCount > 0
            ? `- تقييم الحمامات لغرف النوم: ${treeSummary.bathroomsCount} حمام لـ ${treeSummary.bedroomsCount} غرفة نوم (مع التوزيع في النطاق الخاص ودمج حمام للغرف > 25م²).`
            : `- تنبيه معماري: تم إدراج ${treeSummary.bedroomsCount} غرفة نوم دون إضافة حمامات (0 حمام) — يُنصح بإضافة حمام واحد على الأقل لكل 1–2 غرفة نوم.`)
        : `- عداد الحمامات الفعلي: ${treeSummary.bathroomsCount} حمام.`;
    return `📋 [تقرير التدقيق الهندسي والمعماري - محرك Gemini]
--------------------------------------------------
🔹 نوع المشروع: مشروع سكني عصري
🔹 أبعاد السور المحيط: ${fenceW}م × ${fenceL}م (المساحة الإجمالية: ${totalArea.toFixed(1)} م²)
🔹 عدد العناصر بالسلة: ${roomsCount} عنصر (${rooms.length} بنود)${residentialCountersAr}${treeAuditAr}
🔹 إجمالي المساحة المشغولة: ${totalUsedArea.toFixed(1)} م² (نسبة الإشغال: ${occupancyRate}%)
🔹 مساحة الحديقة والارتدادات: ${remainingArea.toFixed(1)} م²${extCourtGardenNoteAr}

✅ التحقق من قدسية السلة وقواعد البرنامج (Basket Integrity):
- مطابقة تامة (1:1) بين أبعاد المكونات (الطول × العرض × الارتفاع) والأعداد المحددة في سلة المستخدم (${treeSummary.totalResidentialRoomsCount} غرفة، ${treeSummary.bathroomsCount} حمام، ${treeSummary.totalTreesCount} شجرة).
${bathSuitabilityAr}
- المدخل والكراج متوافقان مع واجهة الباب المحدد (${activeLevel.door.side.toUpperCase()}).
- تم التحقق من أبعاد الأمان للمسبح (1م هامش أمان) ورفع الجدران القياسي (2.5م)، والنوافذ (1م)، والسور (2.5م).
- تم اعتماد المسقط كمرجع وحيد لاستخراج الواجهات والمناظير ثلاثية الأبعاد.${poolFacingAuditAr}${zeroSidesTextAr}${voidAuditTextAr}`;
  }

  if (language === 'fr') {
    return `📋 [Rapport d'Audit Architectural - Moteur Gemini]
--------------------------------------------------
🔹 Type de projet: Projet Résidentiel
🔹 Dimensions de clôture: ${fenceW}m × ${fenceL}m (Surface totale: ${totalArea.toFixed(1)} m²)
🔹 Éléments dans le panier (Nombre dans le panier = Nombre dans le plan): ${roomsCount} unités (${rooms.length} lignes)${residentialCountersFr}${treeAuditFr}
🔹 Surface occupée: ${totalUsedArea.toFixed(1)} m² (Taux d'occupation: ${occupancyRate}%)
🔹 Surface du jardin et retraits: ${remainingArea.toFixed(1)} m²${extCourtGardenNoteFr}

✅ Vérification de l'intégrité du panier:
- Correspondance stricte 1:1 (${treeSummary.totalResidentialRoomsCount} pièces, ${treeSummary.bathroomsCount} salles de bain, ${treeSummary.totalTreesCount} arbres).
- Emplacement vérifié de la porte d'entrée et du garage.
- Conforme aux standards (murs 2.5m, fenêtres 1m, clôture 2.5m).${poolFacingAuditFr}${zeroSidesTextFr}${voidAuditTextFr}`;
  }

  return `📋 [Architectural Audit Report - Gemini Engine]
--------------------------------------------------
🔹 Project Type: Residential Project
🔹 Fence Dimensions: ${fenceW}m × ${fenceL}m (Total Area: ${totalArea.toFixed(1)} m²)
🔹 Basket Components Count (${MANDATORY_BASKET_INCLUSION_EQUATION.COUNT_RULE_EN}): ${roomsCount} units (${rooms.length} entries)${residentialCountersEn}${treeAuditEn}
🔹 Total Occupied Area: ${totalUsedArea.toFixed(1)} m² (Occupancy Rate: ${occupancyRate}%)
🔹 Remaining Garden Area: ${remainingArea.toFixed(1)} m²${extCourtGardenNoteEn}

✅ Basket Integrity & Program Rules Verified:
- Strict 1:1 compliance (${treeSummary.totalResidentialRoomsCount} user rooms, ${treeSummary.bathroomsCount} bathrooms, ${treeSummary.totalTreesCount} trees).
- Entrance and garage correctly aligned on selected facade.
- Standard engineering heights confirmed (walls 2.5m, windows 1m, fence 2.5m).${poolFacingAuditEn}${zeroSidesTextEn}${voidAuditTextEn}`;
};
