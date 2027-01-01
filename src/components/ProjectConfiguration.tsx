/* eslint-disable */
import React, { useState, useRef, useEffect } from 'react';
import {
  Maximize2, Trash2, ChevronDown, ChevronUp,
  Palette, ShoppingBasket, Compass, Zap, Home, RefreshCw, RotateCcw, RotateCw,
  Building2, DownloadCloud, Smartphone, AlertCircle, X, TreePine, ShieldCheck,
  Cpu, Sparkles, Layers, Film, Tv, Square, Sun, Flame, FileText, Crown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RoomType, Room, Level, ProjectConfig, AspectRatio, ImageSize, EnvironmentHDRI, ProcessingOptions, ResidentialPlanStyleVariant } from '../types';
import { translations } from '../translations';
import SupportHelpPanel from './SupportHelpPanel';
import {
  generateLocalArchitecturalAudit,
  generateMasterPlan,
  generateFacadeFromReference
} from '../services/geminiService';
import { renderSchematic } from '../services/sceneCompiler';
import {
  ARCHITECTURAL_CONSTITUTION,
  CONSTITUTIONAL_VOID_POSITIONS,
  CONSTITUTIONAL_VOID_LIST,
  buildBasketCountLockTable,
  buildResidentialCourtyardReadings,
  classifyStrictVoidGeometry,
  preserveVoidPositionOnResize,
  snapVoidToPosition,
  ConstitutionalVoidId,
  ConstitutionalVoidDefinition,
  normalizeNumericText,
  getDefaultItemHeight,
  parseBasketItemMetrics,
  summarizeBasketItems,
  computeMassAndSetbackMetrics,
  TREE_ROOM_TYPES
} from '../services/directives';

export const getRoomHexColor = (type: string): string => {
  switch (type) {
    case 'salon': return '#475569';
    case 'couloir': return '#334155';
    case 'chambre': return '#f97316';
    case 'cuisine': return '#84cc16';
    case 'vide': return '#0284c7';
    case 'sdb': return '#6366f1';
    case 'escalier': return '#ea580c';
    case 'garage': return '#78716c';
    case 'porte': return '#a8a29e';
    case 'porte_entree': return '#d6d3d1';
    case 'bureau': return '#3b82f6';
    case 'bibliotheque': return '#a855f7';
    case 'salle_jeux': return '#ec4899';
    case 'salle_sport': return '#f87171';
    case 'salle_manger': return '#ca8a04';
    case 'pool': return '#06b6d4';
    case 'trees': return '#15803d';
    case 'fruit_trees':
    case 'fruit_productive': return '#22c55e';
    case 'cypress_trees': return '#166534';
    case 'shade_trees': return '#14532d';
    case 'flower_bed_square':
    case 'flower_bed_circular': return '#ec4899';
    case 'fire_pit': return '#f97316';
    case 'seating': return '#ca8a04';
    case 'sunken_lounge': return '#0f766e';
    case 'outdoor_kitchen': return '#b45309';
    case 'greenhouse': return '#047857';
    case 'cistern': return '#0284c7';
    case 'water_tank': return '#e2e8f0';
    case 'livestock': return '#7c2d12';
    case 'horse_stable': return '#92400e';
    case 'poultry': return '#b45309';
    case 'storage': return '#57534e';
    case 'alfalfa': return '#4d7c0f';
    case 'football_pitch': return '#16a34a';
    case 'tennis_court': return '#0284c7';
    case 'basketball_court': return '#ea580c';
    case 'maintenance_room': return '#eab308';
    case 'main_entrance': return '#b45309';
    case 'bird_garden': return '#0891b2';
    case 'main_residence': return '#1e293b';
    case 'guard_house': return '#475569';
    default: return '#3b82f6';
  }
};

export const EDITABLE_HEIGHT_TYPES = new Set<string>([
  ...Array.from(TREE_ROOM_TYPES),
  'water_tank',
  'maintenance_room',
]);

export const HAS_HEIGHT_DEFAULT_6: RoomType[] = [
  'water_tank',
  'trees',
  'tree_large',
  'fruit_trees',
  'fruit_productive',
  'cypress_trees',
  'shade_trees',
  'tree_small',
];

export const getRoomExtraDetails = (type: string, dimensions: string): string => {
  const m = parseBasketItemMetrics({ type: type as RoomType, dimensions, count: 1 });
  const w = m.width;
  const h = m.length;
  const depth = m.height !== undefined ? String(m.height) : (HAS_HEIGHT_DEFAULT_6.includes(type as any) ? String(getDefaultItemHeight(type) ?? 6) : '');
  const area = w * h;
  switch (type) {
    case 'salle_sport':
      return area <= 25
        ? "آلة للجري، طاولة حمل الأثقال، ودراجة رياضية"
        : "آلتان للجري، طاولة حمل الأثقال، ودراجتان رياضيتان (مضاعفة أجهزة الجري والدراجة الرياضية)";
    case 'salle_jeux':
      return area <= 25
        ? "طاولة بلياردو، جهاز فليبير، وفوتوي أمامه طاولة"
        : "طاولتا بلياردو، جهازا فليبير، وفوتويان أمامهما طاولتان (مضاعفة العناصر مكتملة)";
    case 'salon': return area <= 20 ? "كنب، طاولة مربعة وإكسسوارات" : "كنبة، طاولة مربعة وجلسة مستديرة، وتلفاز وخزانة";
    case 'chambre': return area <= 16 ? "سرير مزدوج لشخصين بمحاذاة النوافذ وعزل صوتي" : "سرير مزدوج، خزانة ملابس، وكنبة مع طاولة مستديرة";
    case 'cuisine': return area <= 20 ? "وفق مثلث الحركة الفعال (طبخ، غسيل، تخزين)" : "طاولة مطبخ وسطية ميني بار ومثلث حركة";
    case 'sdb': return area <= 5 ? "لافابو، مرحاض ودوش متكامل" : "لافابو ومرحاض ودوش، مضاف إليه جاكوزي وطاولة ماكياج";
    case 'couloir': return "ممر محجوز تلقائيًا (2×3م) خلف باب المدخل";
    case 'escalier': return "زاوية صعود مريحة وهندسة حديثة لربط الطوابق";
    case 'porte_entree': return "مدخل Villa مرتبط بممر تلقائي (2م × 3م)";
    case 'main_entrance': return "مدخل المزرعة الرئيسي";
    case 'trees': return `أشجار زيتون عريقة (تباعد = قطر ${Math.max(w, h)}م | ارتفاع: ${depth || 4}م)`;
    case 'tree_large': return `أشجار كبيرة مورقة (تباعد = قطر ${Math.max(w, h)}م | ارتفاع: ${depth || 4}م)`;
    case 'fruit_trees':
    case 'fruit_productive': return `أشجار فواكه مثمرة (تباعد = قطر ${Math.max(w, h)}م | ارتفاع: ${depth || 3}م)`;
    case 'cypress_trees':
    case 'tree_small': return `أشجار سرو رشيقة (${w}م × ${h}م | تباعد = قطر ${Math.max(w, h)}م | ارتفاع ${depth || 4}م)`;
    case 'shade_trees': return `شجرة ظلال بجذع عريض وأوراق كثيفة خضراء (${w}م × ${h}م | ارتفاع: ${depth || 8}م — تُوزّع بالتساوي بجانب مسكن الحارس والخزان ومسبح المسكن الرئيسي)`;
    case 'greenhouse': return `محمية بلاستيكية مغطاة (ارتفاع: ${depth || 6}م)`;
    case 'cistern': return `صهريج مياه للري والتخزين (ارتفاع: ${depth || 1}م)`;
    case 'water_tank': return `خزان ماء علوي رئيسي (ارتفاع: ${depth || 6}م)`;
    case 'livestock': return `بيوت مواشي بسقف جملوني معدني مموج رمادي داكن بقمة فضية ومثلث واجهة خشبي عمودي، و4 حظائر بفواصل خضراء، وحواجز تغذية فولاذية ومعالف أمامية، وأبقار هولشتاين على قش ذهبي، ورصيف خرساني وساحة حصى رمادي (ارتفاع: ${depth || 3}م)`;
    case 'horse_stable': return `إسطبل خيول بسقف معدني مموج فضي-أبيض مائل وسقيفة خشبية بأعمدة أسطوانية، وواجهة خشبية سفلية ومعدنية علوية، وأبواب خضراء بتقاطع X أبيض وقضبان علوية تطل منها الخيول مع رصيف خرساني وساحة حصى رمادي (ارتفاع: ${depth || 3.5}م)`;
    case 'poultry': return `بيوت دواجن بسقف معدني مموج رمادي مزرق مائل على أعمدة خشبية ومعالف خشبية جانبية، وساحة ترابية بسياج شبكي وبوابة خشبية، وحظيرة زاوية بألواح خشبية وحوض ماء خرساني مع دجاج وماعز وأغنام (ارتفاع: ${depth || 3}م)`;
    case 'storage': return `غرف تخزين للمعدات والمحاصيل (ارتفاع: ${depth || 6}م)`;
    case 'football_pitch': return `ملعب كرة قدم بعشب أخضر مخطط ومرميين وشباك وإضاءة جانبية (نموذج مكتبة الاستدعاء)`;
    case 'tennis_court': return `ملعب تنس بأرضية أكريليك زرقاء وإطار تيراكوتا وشبكة وسطية وإضاءة (نموذج مكتبة الاستدعاء)`;
    case 'basketball_court': return `ملعب كرة سلة بأرضية أكريليك ومنطقتي جزاء تيراكوتا ولوحتين وسلتين (نموذج مكتبة الاستدعاء)`;
    case 'maintenance_room': return `ورشة صيانة مفتوحة الطرفين حرفياً كالصورة المرجعية: ألواح بيضاء/رمادية بعروق رخامية وشريط أصفر خردلي أفقي، سقف جملوني منخفض، جدران بلوك داخلية، حفرة صيانة بحواف صفراء وسوداء، وجرار أحمر ومعدات صيانة (ارتفاع: ${depth || 4.5}م)`;
    case 'bird_garden': return `حديقة طيور بقفص شبكي أخضر مزرق وعشب أخضر طبيعي تتوسطها غرفة خشبية بيضاء بسقف مائل داكن وأمامها بركة ماء طبيعية محاطة بالحجارة والأعشاب المائية (ارتفاع: ${depth || 6}م)`;
    case 'flower_bed_square': return "حوض مربع بورد عبق وجميل";
    case 'flower_bed_circular': return "حوض دائري بورد وشجرة وسطية";
    case 'fire_pit': return "مكان تدفئة مريح حول نار وطاولة مربعة";
    case 'seating': return "أماكن جلوس خشبية عصرية بمحيطها كنبة";
    case 'sunken_lounge': return "صالون غارق بدرجات محيطة وكنبة إسمنتية";
    case 'outdoor_kitchen': return "مطبخ خارجي ريفي بباربيكيو ومدخنة طوب";
    case 'pool': return "مسبح ملتصق بالمسكن الرئيسي في المزرعة";
    case 'guard_house': return `منزل الحارس بجوار المدخل (ارتفاع: ${depth || 3}م)`;
    case 'main_residence': return `مسكن رئيسي ملتصق بالمسبح والمواقف (ارتفاع: ${depth || 6}م)`;
    case 'vide': return "فناء خارجي يُوضع أولاً قبل توزيع المرافق، ويُحتسب ضمن مساحة الحديقة (حرف U أو L أو وسط زجاجي) متطابق الإحداثيات";
    default: return "";
  }
};

export interface VoidPositionInfo {
  type: ConstitutionalVoidId;
  kind: 'corner' | 'edge' | 'center';
  labelAr: string;
  descriptionAr: string;
  shape: 'Courtyard' | 'U' | 'L';
  badge: string;
  deletedSides: Array<'n' | 's' | 'e' | 'w'>;
  glazedSides: Array<'n' | 's' | 'e' | 'w'>;
}

export const getVoidPositionInfo = (room: Room, blockWidth?: number, blockLength?: number): VoidPositionInfo => {
  const c = classifyStrictVoidGeometry(room, blockWidth, blockLength);
  return {
    type: c.positionId,
    kind: c.kind,
    labelAr: c.labelAr,
    descriptionAr: c.ruleAr,
    shape: c.shape,
    badge: c.badge,
    deletedSides: c.deletedSides,
    glazedSides: c.glazedSides
  };
};

export const ROOM_TYPES: { id: RoomType; name: string; color: string }[] = [
  { id: 'salon', name: 'salon', color: 'bg-slate-400' },
  { id: 'couloir', name: 'couloir', color: 'bg-slate-600' },
  { id: 'chambre', name: 'chambre', color: 'bg-orange-400' },
  { id: 'cuisine', name: 'cuisine', color: 'bg-lime-400' },
  { id: 'vide', name: 'vide', color: 'bg-emerald-600/40' },
  { id: 'sdb', name: 'sdb', color: 'bg-indigo-500' },
  { id: 'escalier', name: 'escalier', color: 'bg-orange-600' },
  { id: 'garage', name: 'garage', color: 'bg-stone-600' },
  { id: 'porte', name: 'porte', color: 'bg-stone-400' },
  { id: 'porte_entree', name: 'porte_entree', color: 'bg-stone-300' },
  { id: 'bureau', name: 'bureau', color: 'bg-blue-400' },
  { id: 'bibliotheque', name: 'bibliotheque', color: 'bg-purple-400' },
  { id: 'salle_jeux', name: 'salle_jeux', color: 'bg-pink-400' },
  { id: 'salle_sport', name: 'salle_sport', color: 'bg-red-400' },
  { id: 'salle_manger', name: 'salle_manger', color: 'bg-yellow-600' },
  { id: 'buanderie', name: 'buanderie', color: 'bg-blue-300' },
  { id: 'bassin_poisson', name: 'bassin_poisson', color: 'bg-blue-600' },
  { id: 'tree_large', name: 'tree_large', color: 'bg-emerald-700' },
  { id: 'tree_small', name: 'tree_small', color: 'bg-emerald-500' },
  { id: 'modern_path', name: 'modern_path', color: 'bg-stone-300' },
  { id: 'seating', name: 'seating', color: 'bg-amber-600' },
  { id: 'flower_bed', name: 'flower_bed', color: 'bg-rose-400' },
  { id: 'flower_bed_square', name: 'flower_bed_square', color: 'bg-rose-500' },
  { id: 'flower_bed_circular', name: 'flower_bed_circular', color: 'bg-rose-300' },
  { id: 'fire_pit', name: 'fire_pit', color: 'bg-orange-600' },
  { id: 'sunken_lounge', name: 'sunken_lounge', color: 'bg-indigo-900' },
  { id: 'guard_house', name: 'guard_house', color: 'bg-slate-500' },
  { id: 'main_entrance', name: 'main_entrance', color: 'bg-amber-700' },
  { id: 'fence_gate', name: 'fence_gate', color: 'bg-stone-400' },
  { id: 'greenhouse', name: 'greenhouse', color: 'bg-emerald-400/30' },
  { id: 'cistern', name: 'cistern', color: 'bg-blue-400' },
  { id: 'water_tank', name: 'water_tank', color: 'bg-blue-500' },
  { id: 'livestock', name: 'livestock', color: 'bg-orange-800' },
  { id: 'poultry', name: 'poultry', color: 'bg-amber-900' },
  { id: 'horse_stable', name: 'horse_stable', color: 'bg-amber-800' },
  { id: 'football_pitch', name: 'football_pitch', color: 'bg-emerald-600' },
  { id: 'tennis_court', name: 'tennis_court', color: 'bg-sky-600' },
  { id: 'basketball_court', name: 'basketball_court', color: 'bg-orange-600' },
  { id: 'maintenance_room', name: 'maintenance_room', color: 'bg-yellow-500' },
  { id: 'alfalfa', name: 'alfalfa', color: 'bg-lime-600' },
  { id: 'trees', name: 'trees', color: 'bg-emerald-900' },
  { id: 'main_residence', name: 'main_residence', color: 'bg-blue-900' },
  { id: 'storage', name: 'storage', color: 'bg-stone-700' },
  { id: 'walkways', name: 'walkways', color: 'bg-stone-400' },
  { id: 'cypress_trees', name: 'cypress_trees', color: 'bg-emerald-800' },
  { id: 'shade_trees', name: 'shade_trees', color: 'bg-green-900' },
  { id: 'fruit_trees', name: 'fruit_trees', color: 'bg-emerald-800' },
  { id: 'fruit_productive', name: 'fruit_productive', color: 'bg-emerald-600' },
  { id: 'bird_garden', name: 'bird_garden', color: 'bg-emerald-500' },
  { id: 'pool', name: 'pool', color: 'bg-cyan-600' },
  { id: 'outdoor_kitchen', name: 'outdoor_kitchen', color: 'bg-orange-400' }
];

export const PROJECT_STYLES = [
  { id: 'neo_classic', name: 'neo_classic', color: 'from-blue-500/20 to-cyan-500/20', borderColor: 'border-cyan-500/30', icon: '🏛️', accent: 'bg-cyan-500' },
  { id: 'campagne', name: 'campagne', color: 'from-purple-500/20 to-indigo-500/20', borderColor: 'border-indigo-500/30', icon: '🏡', accent: 'bg-indigo-500' },
  { id: 'sahraoui', name: 'sahraoui', color: 'from-orange-500/20 to-amber-500/20', borderColor: 'border-amber-500/30', icon: '🏜️', accent: 'bg-amber-500' },
  { id: 'moderne', name: 'moderne', color: 'from-emerald-500/20 to-teal-500/20', borderColor: 'border-teal-500/30', icon: '💎', accent: 'bg-teal-500' },
];

interface ProjectConfigProps {
  config: ProjectConfig;
  onChange: (newConfig: ProjectConfig) => void;
  options?: ProcessingOptions;
  setOption?: <K extends keyof ProcessingOptions>(key: K, value: ProcessingOptions[K]) => void;
  onGenerate?: () => void;
  onAnalyze?: () => void;
  isAnalyzing?: boolean;
  onPreviewUpdate?: (config: ProjectConfig) => void;
  isPreviewOpen?: boolean;
  language: string;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
  isSummaryOpen?: boolean;
  onSummaryClose?: () => void;
  onSummaryOpen?: () => void;
  onUndo?: () => void;
  canUndo?: boolean;
  onRedo?: () => void;
  canRedo?: boolean;
}

export const RESIDENTIAL_ROOMS: RoomType[] = ['salon', 'porte_entree', 'chambre', 'cuisine', 'sdb', 'couloir', 'vide', 'escalier', 'poteau', 'bureau', 'bibliotheque', 'salle_jeux', 'salle_sport', 'salle_manger', 'buanderie', 'prayer_room'];
export const GARDEN_ROOMS: RoomType[] = ['fence_gate', 'pool', 'garage', 'sunken_lounge', 'seating', 'fire_pit', 'bassin_poisson', 'flower_bed_square', 'flower_bed_circular', 'tree_large', 'tree_small', 'modern_path', 'outdoor_kitchen'];
export const FARM_ROOMS = ['main_residence', 'livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room', 'cistern', 'water_tank', 'fruit_trees', 'trees', 'main_entrance', 'guard_house', 'bird_garden', 'cypress_trees', 'shade_trees', 'greenhouse', 'alfalfa', 'pool', 'football_pitch', 'tennis_court', 'basketball_court', 'vide'];
export const FARM_FACILITIES: RoomType[] = ['main_residence', 'livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room', 'cistern', 'water_tank', 'fruit_trees', 'trees', 'main_entrance', 'guard_house', 'bird_garden', 'cypress_trees', 'shade_trees', 'greenhouse', 'alfalfa', 'pool', 'football_pitch', 'tennis_court', 'basketball_court', 'vide'];

export const autoLayoutGardenInBackground = (
  rooms: Room[],
  fenceW: number,
  fenceL: number,
  offsets: { n: string; s: string; e: string; w: string },
  door: { side: string; position: number }
): Room[] => {
  const offN = Math.max(0, parseFloat(normalizeNumericText(offsets?.n || '0')) || 0);
  const offS = Math.max(0, parseFloat(normalizeNumericText(offsets?.s || '0')) || 0);
  const offW = Math.max(0, parseFloat(normalizeNumericText(offsets?.w || '0')) || 0);
  const offE = Math.max(0, parseFloat(normalizeNumericText(offsets?.e || '0')) || 0);

  const massLeft = fenceW > 0 ? Math.max(0, Math.min(100, (offW / fenceW) * 100)) : 20;
  const massRight = fenceW > 0 ? Math.max(massLeft, Math.min(100, 100 - (offE / fenceW) * 100)) : 80;
  const massTop = fenceL > 0 ? Math.max(0, Math.min(100, (offN / fenceL) * 100)) : 20;
  const massBottom = fenceL > 0 ? Math.max(massTop, Math.min(100, 100 - (offS / fenceL) * 100)) : 80;

  // Strictly only count setbacks > 0m as garden/walkway zones; 0m offset means flush with fence (no garden, no walkway)
  const northArea = offN > 0 ? fenceW * offN : 0;
  const southArea = offS > 0 ? fenceW * offS : 0;
  const westArea = offW > 0 ? offW * fenceL : 0;
  const eastArea = offE > 0 ? offE * fenceL : 0;

  const openZones: Array<{ side: 'n' | 's' | 'e' | 'w'; area: number }> = [
    { side: 's' as const, area: southArea },
    { side: 'n' as const, area: northArea },
    { side: 'e' as const, area: eastArea },
    { side: 'w' as const, area: westArea },
  ].filter(z => z.area > 0);

  openZones.sort((a, b) => b.area - a.area);
  const poolZone: 'n' | 's' | 'e' | 'w' = openZones[0]?.side || 's';

  const pickOpenZone = (preferred: Array<'n' | 's' | 'e' | 'w'>): 'n' | 's' | 'e' | 'w' | null => {
    for (const s of preferred) {
      if (openZones.some(z => z.side === s)) return s;
    }
    return openZones[0]?.side || null;
  };

  const clampInZone = (zone: 'n' | 's' | 'e' | 'w' | null, wPerc: number, hPerc: number, anchorX = 50, anchorY = 50) => {
    if (!zone) {
      return {
        x: Math.max(0, Math.min(100 - wPerc, anchorX - wPerc / 2)),
        y: Math.max(0, Math.min(100 - hPerc, anchorY - hPerc / 2)),
        w: wPerc,
        h: hPerc,
      };
    }
    if (zone === 'n') {
      const safeH = Math.min(hPerc, Math.max(0.5, massTop));
      const minXBound = offW <= 0 ? massLeft + 0.5 : 0.5;
      const maxXBound = (offE <= 0 ? massRight : 100) - 0.5;
      const safeW = Math.min(wPerc, Math.max(0.5, maxXBound - minXBound));
      const yMax = Math.max(0, massTop - safeH);
      return {
        x: Math.max(minXBound, Math.min(maxXBound - safeW, anchorX - safeW / 2)),
        y: Math.max(0, Math.min(yMax, (massTop - safeH) / 2)),
        w: safeW,
        h: safeH,
      };
    }
    if (zone === 's') {
      const safeH = Math.min(hPerc, Math.max(0.5, 100 - massBottom));
      const minXBound = offW <= 0 ? massLeft + 0.5 : 0.5;
      const maxXBound = (offE <= 0 ? massRight : 100) - 0.5;
      const safeW = Math.min(wPerc, Math.max(0.5, maxXBound - minXBound));
      const yMin = Math.min(100 - safeH, massBottom);
      return {
        x: Math.max(minXBound, Math.min(maxXBound - safeW, anchorX - safeW / 2)),
        y: Math.max(yMin, Math.min(100 - safeH, massBottom + Math.max(0, (100 - massBottom - safeH) / 2))),
        w: safeW,
        h: safeH,
      };
    }
    if (zone === 'w') {
      const safeW = Math.min(wPerc, Math.max(0.5, massLeft));
      const minYBound = offN <= 0 ? massTop + 0.5 : 0.5;
      const maxYBound = (offS <= 0 ? massBottom : 100) - 0.5;
      const safeH = Math.min(hPerc, Math.max(0.5, maxYBound - minYBound));
      const xMax = Math.max(0, massLeft - safeW);
      return {
        x: Math.max(0, Math.min(xMax, (massLeft - safeW) / 2)),
        y: Math.max(minYBound, Math.min(maxYBound - safeH, anchorY - safeH / 2)),
        w: safeW,
        h: safeH,
      };
    }
    const safeW = Math.min(wPerc, Math.max(0.5, 100 - massRight));
    const minYBound = offN <= 0 ? massTop + 0.5 : 0.5;
    const maxYBound = (offS <= 0 ? massBottom : 100) - 0.5;
    const safeH = Math.min(hPerc, Math.max(0.5, maxYBound - minYBound));
    const xMin = Math.min(100 - safeW, massRight);
    return {
      x: Math.max(xMin, Math.min(100 - safeW, massRight + Math.max(0, (100 - massRight - safeW) / 2))),
      y: Math.max(minYBound, Math.min(maxYBound - safeH, anchorY - safeH / 2)),
      w: safeW,
      h: safeH,
    };
  };

  let poolX = 50;
  let poolY = 50;
  let poolW = 20;
  let poolH = 15;

  return rooms.map((room) => {
    if (!GARDEN_ROOMS.includes(room.type)) return room;

    const parsedMetrics = parseBasketItemMetrics(room);
    const rw = parsedMetrics.width || 4;
    const rl = parsedMetrics.length || 4;
    let wPerc = fenceW > 0 ? Math.min((rw / fenceW) * 100, 80) : room.w;
    let hPerc = fenceL > 0 ? Math.min((rl / fenceL) * 100, 80) : room.h;

    let newX = room.x;
    let newY = room.y;

    if (room.type === 'fence_gate') {
      const gatePos = door?.position ?? 50;
      const gateLen = Math.max(rw, rl);
      const gateThick = Math.min(rw, rl);
      if (door?.side === 'n' || door?.side === 's') {
        wPerc = fenceW > 0 ? Math.min((gateLen / fenceW) * 100, 80) : wPerc;
        hPerc = fenceL > 0 ? Math.min((gateThick / fenceL) * 100, 80) : hPerc;
        newX = Math.max(0, Math.min(100 - wPerc, gatePos - (wPerc / 2)));
        newY = door.side === 'n' ? 0 : Math.max(0, 100 - hPerc);
      } else {
        wPerc = fenceW > 0 ? Math.min((gateThick / fenceW) * 100, 80) : wPerc;
        hPerc = fenceL > 0 ? Math.min((gateLen / fenceL) * 100, 80) : hPerc;
        newX = door?.side === 'w' ? 0 : Math.max(0, 100 - wPerc);
        newY = Math.max(0, Math.min(100 - hPerc, gatePos - (hPerc / 2)));
      }
    } else if (room.type === 'garage') {
      const gatePos = door?.position ?? 50;
      const side = door?.side || 'n';
      if (side === 'n' || side === 's') {
        // rw = bay span along N/S fence, rl = bay depth perpendicular to fence
        wPerc = fenceW > 0 ? Math.min((rw / fenceW) * 100, 80) : room.w;
        hPerc = fenceL > 0 ? Math.min((rl / fenceL) * 100, 80) : room.h;
        if (side === 'n' && offN > 0) hPerc = Math.min(hPerc, Math.max(2, massTop));
        if (side === 's' && offS > 0) hPerc = Math.min(hPerc, Math.max(2, 100 - massBottom));
        newX = Math.max(0, Math.min(100 - wPerc, gatePos - (wPerc / 2)));
        newY = side === 'n' ? 0 : Math.max(0, 100 - hPerc);
      } else {
        // E/W facade: swap so bay span rw runs vertically along E/W fence and depth rl runs horizontally toward gate
        wPerc = fenceW > 0 ? Math.min((rl / fenceW) * 100, 80) : room.w;
        hPerc = fenceL > 0 ? Math.min((rw / fenceL) * 100, 80) : room.h;
        if (side === 'w' && offW > 0) wPerc = Math.min(wPerc, Math.max(2, massLeft));
        if (side === 'e' && offE > 0) wPerc = Math.min(wPerc, Math.max(2, 100 - massRight));
        newX = side === 'w' ? 0 : Math.max(0, 100 - wPerc);
        newY = Math.max(0, Math.min(100 - hPerc, gatePos - (hPerc / 2)));
      }
    } else if (room.type === 'pool') {
      const pos = clampInZone(openZones.length > 0 ? poolZone : null, wPerc, hPerc, 50, 50);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
      poolX = newX;
      poolY = newY;
      poolW = wPerc;
      poolH = hPerc;
    } else if (room.type === 'sunken_lounge') {
      if (openZones.length > 0) {
        const anchorX = poolZone === 's' || poolZone === 'n'
          ? (poolX + poolW + 1 + wPerc <= 99 ? poolX + poolW + 1 + wPerc / 2 : Math.max(1 + wPerc / 2, poolX - 1 - wPerc / 2))
          : poolX + wPerc / 2;
        const anchorY = poolZone === 'w' || poolZone === 'e'
          ? (poolY + poolH + 1 + hPerc <= 99 ? poolY + poolH + 1 + hPerc / 2 : Math.max(1 + hPerc / 2, poolY - 1 - hPerc / 2))
          : poolY + hPerc / 2;
        const pos = clampInZone(poolZone, wPerc, hPerc, anchorX, anchorY);
        newX = pos.x;
        newY = pos.y;
        wPerc = pos.w;
        hPerc = pos.h;
      }
    } else if (room.type === 'seating') {
      const z = pickOpenZone([door?.side !== 'e' ? 'e' : 'w', 'e', 'w', 's', 'n']);
      const pos = clampInZone(z, wPerc, hPerc, 75, 50);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
    } else if (room.type === 'fire_pit') {
      const z = pickOpenZone([door?.side !== 'w' ? 'w' : 'e', 'w', 'e', 's', 'n']);
      const pos = clampInZone(z, wPerc, hPerc, 25, 70);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
    } else if (room.type === 'outdoor_kitchen') {
      const z = pickOpenZone([poolZone === 's' ? 'e' : 'w', 'n', 's', 'e', 'w']);
      const pos = clampInZone(z, wPerc, hPerc, 75, 25);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
    } else if (room.type === 'flower_bed_square') {
      const z = pickOpenZone(['n', 'w', 's', 'e']);
      const pos = clampInZone(z, wPerc, hPerc, 20, 20);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
    } else if (room.type === 'flower_bed_circular') {
      const z = pickOpenZone(['n', 'e', 's', 'w']);
      const pos = clampInZone(z, wPerc, hPerc, 80, 20);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
    } else if (room.type === 'bassin_poisson') {
      const z = pickOpenZone(['s', 'e', 'w', 'n']);
      const pos = clampInZone(z, wPerc, hPerc, 30, 50);
      newX = pos.x;
      newY = pos.y;
      wPerc = pos.w;
      hPerc = pos.h;
    } else if (TREE_ROOM_TYPES.has(room.type)) {
      // Strictly keep trees inside open garden setback zones (>0m), NEVER on 0m flush sides or inside building mass
      if (openZones.length > 0) {
        const inNorth = offN > 0 && room.y + hPerc <= massTop;
        const inSouth = offS > 0 && room.y >= massBottom;
        const inWest = offW > 0 && room.x + wPerc <= massLeft;
        const inEast = offE > 0 && room.x >= massRight;
        if (inNorth || inSouth || inWest || inEast) {
          newX = Math.max(0, Math.min(100 - wPerc, room.x));
          newY = Math.max(0, Math.min(100 - hPerc, room.y));
        } else {
          const z = pickOpenZone([poolZone, 'n', 's', 'e', 'w']);
          const pos = clampInZone(z, wPerc, hPerc, room.x + wPerc / 2, room.y + hPerc / 2);
          newX = pos.x;
          newY = pos.y;
          wPerc = pos.w;
          hPerc = pos.h;
        }
      }
    }

    return {
      ...room,
      w: wPerc,
      h: hPerc,
      x: Math.max(0, Math.min(100 - wPerc, newX)),
      y: Math.max(0, Math.min(100 - hPerc, newY))
    };
  });
};

export const autoLayoutFarmInBackground = (
  rooms: Room[],
  fenceW: number,
  fenceL: number,
  door: { side: string; position: number }
): Room[] => {
  const side = (door?.side || 'n') as 'n' | 's' | 'e' | 'w';
  const gatePos = Math.max(12, Math.min(88, door?.position ?? 50));
  const safeFW = fenceW > 0 ? fenceW : 60;
  const safeFL = fenceL > 0 ? fenceL : 60;

  const toPerc = (room: Room) => {
    const parsedMetrics = parseBasketItemMetrics(room);
    const rw = parsedMetrics.width || 4;
    const rl = parsedMetrics.length || 4;
    return {
      w: Math.min(Math.max(2.5, (rw / safeFW) * 100), 65),
      h: Math.min(Math.max(2.5, (rl / safeFL) * 100), 65),
      count: Math.max(1, parsedMetrics.count || 1),
    };
  };

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  // Diagonal isolation: livestock sits at entrance-half far corner; residence sits diagonally opposite
  const isoRight = gatePos <= 55;
  const isoBottom = gatePos <= 55;
  const roadLanePercW = clamp((4.8 / safeFW) * 100, 4.2, 8.5);
  const roadLanePercH = clamp((4.8 / safeFL) * 100, 4.2, 8.5);

  const placed: Record<string, { x: number; y: number; w: number; h: number }> = {};

  // 1. Main Entrance on selected side & position (centerline stays 100% open for drivable road)
  const entRoom = rooms.find(r => r.type === 'main_entrance');
  if (entRoom) {
    const { w, h } = toPerc(entRoom);
    let x = 0, y = 0;
    if (side === 'n') { x = clamp(gatePos - w / 2, 2, 98 - w); y = 0; }
    else if (side === 's') { x = clamp(gatePos - w / 2, 2, 98 - w); y = 100 - h; }
    else if (side === 'w') { x = 0; y = clamp(gatePos - h / 2, 2, 98 - h); }
    else { x = 100 - w; y = clamp(gatePos - h / 2, 2, 98 - h); }
    placed[entRoom.id] = { x, y, w, h };
  }
  const entBox = entRoom ? placed[entRoom.id] : (
    side === 'n' ? { x: gatePos - 4, y: 0, w: 8, h: 4 } :
    side === 's' ? { x: gatePos - 4, y: 96, w: 8, h: 4 } :
    side === 'w' ? { x: 0, y: gatePos - 4, w: 4, h: 8 } :
    { x: 96, y: gatePos - 4, w: 4, h: 8 }
  );

  // 2. Farm Void Parking (vide or garage) directly flanking the Main Entrance gate plaza (deducted from farm area, NEVER blocking the through-lane)
  const pkRooms = rooms.filter(r => r.type === 'vide' || r.type === 'garage');
  let pkOccupiedBox: { x: number; y: number; w: number; h: number } | null = null;
  pkRooms.forEach((pkRoom) => {
    const parsedMetrics = parseBasketItemMetrics(pkRoom);
    const rw = parsedMetrics.width || 8;
    const rl = parsedMetrics.length || 5;
    let w = fenceW > 0 ? Math.min(Math.max(1, (rw / safeFW) * 100), 65) : 14;
    let h = fenceL > 0 ? Math.min(Math.max(1, (rl / safeFL) * 100), 65) : 10;
    let x = 3, y = 3;
    const clearHalfW = Math.max(roadLanePercW * 0.95 + 1.8, entBox.w * 0.65);
    const clearHalfH = Math.max(roadLanePercH * 0.95 + 1.8, entBox.h * 0.65);

    if (side === 'n' || side === 's') {
      const preferLeft = isoRight ? (gatePos - clearHalfW - w - 1 >= 2) : (gatePos + clearHalfW + w + 1 > 98);
      x = preferLeft
        ? gatePos - clearHalfW - w - 1
        : gatePos + clearHalfW + 1;
      y = side === 'n' ? 0.8 : 99.2 - h;
    } else {
      const origW = w;
      w = fenceW > 0 ? Math.min(Math.max(1, (rl / safeFW) * 100), 65) : h;
      h = fenceL > 0 ? Math.min(Math.max(1, (rw / safeFL) * 100), 65) : origW;
      const preferTop = isoBottom ? (gatePos - clearHalfH - h - 1 >= 2) : (gatePos + clearHalfH + h + 1 > 98);
      x = side === 'w' ? 0.8 : 99.2 - w;
      y = preferTop
        ? gatePos - clearHalfH - h - 1
        : gatePos + clearHalfH + 1;
    }
    const box = { x: clamp(x, 1, 99 - w), y: clamp(y, 1, 99 - h), w, h };
    placed[pkRoom.id] = box;
    pkOccupiedBox = box;
  });

  // 3. Guard House strictly beside Main Entrance on the opposite shoulder from Parking Bay (leaving entrance lane open)
  const ghRoom = rooms.find(r => r.type === 'guard_house');
  if (ghRoom) {
    const { w, h } = toPerc(ghRoom);
    const clearHalfW = Math.max(roadLanePercW * 0.95 + 1.8, entBox.w * 0.65);
    const clearHalfH = Math.max(roadLanePercH * 0.95 + 1.8, entBox.h * 0.65);
    let x = 3, y = 3;
    if (side === 'n' || side === 's') {
      const pkIsLeft = pkOccupiedBox ? (pkOccupiedBox.x + pkOccupiedBox.w / 2 < gatePos) : false;
      const tryRight = pkOccupiedBox ? pkIsLeft : isoRight;
      if (tryRight && gatePos + clearHalfW + 1.5 + w <= 98) {
        x = gatePos + clearHalfW + 1.5;
      } else if (!tryRight && gatePos - clearHalfW - 1.5 - w >= 2) {
        x = gatePos - clearHalfW - 1.5 - w;
      } else if (pkOccupiedBox && pkIsLeft) {
        x = Math.max(2, pkOccupiedBox.x - w - 1.5);
      } else if (pkOccupiedBox) {
        x = Math.min(98 - w, pkOccupiedBox.x + pkOccupiedBox.w + 1.5);
      } else {
        x = gatePos + clearHalfW + 1.5 <= 98 - w ? gatePos + clearHalfW + 1.5 : Math.max(2, gatePos - clearHalfW - w - 1.5);
      }
      y = side === 'n' ? 2 : 98 - h;
    } else {
      const pkIsTop = pkOccupiedBox ? (pkOccupiedBox.y + pkOccupiedBox.h / 2 < gatePos) : false;
      const tryBottom = pkOccupiedBox ? pkIsTop : isoBottom;
      if (tryBottom && gatePos + clearHalfH + 1.5 + h <= 98) {
        y = gatePos + clearHalfH + 1.5;
      } else if (!tryBottom && gatePos - clearHalfH - 1.5 - h >= 2) {
        y = gatePos - clearHalfH - 1.5 - h;
      } else if (pkOccupiedBox && pkIsTop) {
        y = Math.max(2, pkOccupiedBox.y - h - 1.5);
      } else if (pkOccupiedBox) {
        y = Math.min(98 - h, pkOccupiedBox.y + pkOccupiedBox.h + 1.5);
      } else {
        y = gatePos + clearHalfH + 1.5 <= 98 - h ? gatePos + clearHalfH + 1.5 : Math.max(2, gatePos - clearHalfH - h - 1.5);
      }
      x = side === 'w' ? 2 : 98 - w;
    }
    placed[ghRoom.id] = { x: clamp(x, 2, 98 - w), y: clamp(y, 2, 98 - h), w, h };
  }

  // 4. Main Residence at farthest corner/side from Guard House
  const resRoom = rooms.find(r => r.type === 'main_residence');
  let resBox = { x: 55, y: 75, w: 30, h: 18 };
  if (resRoom) {
    const { w, h } = toPerc(resRoom);
    let x = 4, y = 4;
    if (side === 'n') { x = isoRight ? 4 : 96 - w; y = 96 - h; }
    else if (side === 's') { x = isoRight ? 4 : 96 - w; y = 4; }
    else if (side === 'w') { x = 96 - w; y = isoBottom ? 4 : 96 - h; }
    else { x = 4; y = isoBottom ? 4 : 96 - h; }
    resBox = { x: clamp(x, 3, 97 - w), y: clamp(y, 3, 97 - h), w, h };
    placed[resRoom.id] = resBox;
  } else {
    if (side === 'n') resBox = { x: isoRight ? 4 : 66, y: 76, w: 30, h: 18 };
    else if (side === 's') resBox = { x: isoRight ? 4 : 66, y: 4, w: 30, h: 18 };
    else if (side === 'w') resBox = { x: 66, y: isoBottom ? 4 : 76, w: 30, h: 18 };
    else resBox = { x: 4, y: isoBottom ? 4 : 76, w: 30, h: 18 };
  }

  // 5. Pool strictly BESIDE Main Residence on the ground terrace courtyard (NEVER overlapping or on top of the residence roof)
  const poolRoom = rooms.find(r => r.type === 'pool');
  if (poolRoom) {
    const { w, h } = toPerc(poolRoom);
    let px = resBox.x;
    let py = resBox.y;
    if (side === 'n' || side === 's') {
      px = clamp(resBox.x + (resBox.w - w) * 0.5, 3, 97 - w);
      py = resBox.y > 50
        ? Math.max(3, resBox.y - h - 1.8)
        : Math.min(97 - h, resBox.y + resBox.h + 1.8);
    } else {
      px = resBox.x > 50
        ? Math.max(3, resBox.x - w - 1.8)
        : Math.min(97 - w, resBox.x + resBox.w + 1.8);
      py = clamp(resBox.y + (resBox.h - h) * 0.5, 3, 97 - h);
    }
    placed[poolRoom.id] = { x: clamp(px, 3, 97 - w), y: clamp(py, 3, 97 - h), w, h };
  }

  // 6. Bird Garden & Fruit Trees closest to Main Residence (kept clear of the interior driveway approach edge)
  const birdRoom = rooms.find(r => r.type === 'bird_garden');
  let birdBox = { x: resBox.x, y: resBox.y, w: 18, h: 14 };
  if (birdRoom) {
    const { w, h } = toPerc(birdRoom);
    let x = resBox.x, y = resBox.y;
    if (side === 'n' || side === 's') {
      x = resBox.x < 50 ? Math.min(96 - w, resBox.x + resBox.w + 2.5) : Math.max(4, resBox.x - w - 2.5);
      y = resBox.y + Math.max(0, resBox.h - h);
    } else {
      x = resBox.x + Math.max(0, resBox.w - w);
      y = resBox.y < 50 ? Math.min(96 - h, resBox.y + resBox.h + 2.5) : Math.max(4, resBox.y - h - 2.5);
    }
    birdBox = { x: clamp(x, 3, 97 - w), y: clamp(y, 3, 97 - h), w, h };
    placed[birdRoom.id] = birdBox;
  }

  rooms.filter(r => r.type === 'fruit_trees' || r.type === 'fruit_productive').forEach((ft, idx) => {
    const { w, h } = toPerc(ft);
    const anchorX = birdRoom
      ? birdBox.x
      : (resBox.x < 50 ? resBox.x + resBox.w + 2.5 : resBox.x - w - 2.5);
    const anchorY = birdRoom
      ? (birdBox.y > 50 ? birdBox.y - h - 2 - idx * (h + 1) : birdBox.y + birdBox.h + 2 + idx * (h + 1))
      : clamp(resBox.y + (resBox.h - h) / 2 + idx * (h + 1), 4, 96 - h);
    placed[ft.id] = {
      x: clamp(anchorX, 3, 97 - w),
      y: clamp(anchorY, 3, 97 - h),
      w, h,
    };
  });

  // Helper: perpendicular distance from point (px, py) to line segment (ax, ay)-(bx, by) in percentage units
  const pointToSegDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };

  const entCenter = {
    x: entBox.x + entBox.w / 2,
    y: entBox.y + entBox.h / 2,
  };
  const entThroat = {
    x: side === 'w' ? 18 : side === 'e' ? 82 : entCenter.x,
    y: side === 'n' ? 18 : side === 's' ? 82 : entCenter.y,
  };
  const resCenter = {
    x: resBox.x + resBox.w / 2,
    y: resBox.y + resBox.h / 2,
  };

  // Minimum clearance of a candidate rectangle from the primary Entrance -> Throat -> Main Residence road axis
  const roadAxisClearance = (bx: number, by: number, bw: number, bh: number): number => {
    const samplePts = [
      { x: bx, y: by },
      { x: bx + bw, y: by },
      { x: bx, y: by + bh },
      { x: bx + bw, y: by + bh },
      { x: bx + bw / 2, y: by + bh / 2 },
      { x: bx + bw / 2, y: by },
      { x: bx + bw / 2, y: by + bh },
      { x: bx, y: by + bh / 2 },
      { x: bx + bw, y: by + bh / 2 },
    ];
    let minD = Infinity;
    for (const sp of samplePts) {
      const d1 = pointToSegDist(sp.x, sp.y, entCenter.x, entCenter.y, entThroat.x, entThroat.y);
      const d2 = pointToSegDist(sp.x, sp.y, entThroat.x, entThroat.y, resCenter.x, resCenter.y);
      minD = Math.min(minD, d1, d2);
    }
    return minD;
  };

  const minRoadCorridorClear = Math.max(roadLanePercW, roadLanePercH) * 1.85;

  // 7. Biosecurity Corner (Livestock, Horse Stable, Poultry, Storage) packed cleanly in compact 2-column cluster in farthest diagonal corner
  const bioSideX = side === 'n' || side === 's' ? (isoRight ? 74 : 4) : (side === 'w' ? 4 : 74);
  const bioSideY = side === 'w' || side === 'e' ? (isoBottom ? 74 : 4) : (side === 'n' ? 4 : 74);
  const bioX = bioSideX;
  const bioY = bioSideY;

  const bioItems = rooms.filter(r => r.type === 'livestock' || r.type === 'horse_stable' || r.type === 'poultry' || r.type === 'storage' || r.type === 'maintenance_room');
  const bioOnRight = bioX > 50;
  const bioOnBottom = bioY > 50;
  let col0Y = bioOnBottom ? 96 : 4;
  let col1Y = bioOnBottom ? 96 : 4;
  let col0MaxW = 0;

  const overlapsPlacedBox = (bx: number, by: number, bw: number, bh: number, pad = 2.0): boolean => {
    const keys = Object.keys(placed);
    for (let i = 0; i < keys.length; i++) {
      const rObj = rooms.find(rm => rm.id === keys[i]);
      if (rObj && (TREE_ROOM_TYPES.has(rObj.type) || rObj.type === 'pool')) continue;
      const p = placed[keys[i]];
      let pw = p.w;
      let ph = p.h;
      if (rObj) {
        const cnt = Math.max(1, parseBasketItemMetrics(rObj).count || 1);
        if (rObj.type === 'greenhouse' && cnt > 1) {
          const gc = cnt > 4 ? 2 : 1;
          const gr = Math.ceil(cnt / gc);
          pw = gc * p.w + (gc - 1) * 1.2;
          ph = gr * p.h + (gr - 1) * 1.2;
        } else if (cnt > 1 && ['livestock', 'horse_stable', 'poultry', 'storage', 'maintenance_room', 'alfalfa'].includes(rObj.type)) {
          const c = Math.ceil(Math.sqrt(Math.min(cnt, 25)));
          const r = Math.ceil(Math.min(cnt, 25) / c);
          pw = Math.min(34, c * p.w + (c - 1) * 0.8);
          ph = Math.min(26, r * p.h + (r - 1) * 0.8);
        }
      }
      if (bx < p.x + pw + pad && bx + bw + pad > p.x && by < p.y + ph + pad && by + bh + pad > p.y) {
        return true;
      }
    }
    return false;
  };

  const isBioSpotBlocked = (bx: number, by: number, bw: number, bh: number): boolean =>
    overlapsPlacedBox(bx, by, bw, bh, 2.2) || roadAxisClearance(bx, by, bw, bh) < minRoadCorridorClear;

  const bioCornerAnchorX = bioOnRight ? 96 : 4;
  const bioCornerAnchorY = bioOnBottom ? 96 : 4;
  const minBioXBound = bioOnRight ? 54 : 4;
  const maxBioXBound = bioOnRight ? 96 : 46;
  const minBioYBound = bioOnBottom ? 60 : 4;
  const maxBioYBound = bioOnBottom ? 96 : 38;

  bioItems.forEach((item) => {
    const { w, h, count } = toPerc(item);
    const isMulti = count > 1;
    const cols = isMulti ? Math.ceil(Math.sqrt(Math.min(count, 25))) : 1;
    const rows = isMulti ? Math.ceil(Math.min(count, 25) / cols) : 1;
    const blockW = Math.min(34, cols * w + (cols - 1) * 0.8);
    const blockH = Math.min(26, rows * h + (rows - 1) * 0.8);

    let chosenX = bioOnRight ? Math.max(4, 96 - blockW) : 4;
    let chosenY = bioOnBottom ? Math.max(4, 96 - blockH) : 4;
    let bestScore = Infinity;

    const xMin = clamp(minBioXBound, 4, Math.max(4, 96 - blockW));
    const xMax = clamp(maxBioXBound - blockW, 4, Math.max(4, 96 - blockW));
    const yMin = clamp(minBioYBound, 4, Math.max(4, 96 - blockH));
    const yMax = clamp(maxBioYBound - blockH, 4, Math.max(4, 96 - blockH));

    // Scan tightly within the Biosecurity Corner quadrant first (preferring closest slot to the diagonal corner)
    for (let cy = yMin; cy <= yMax + 0.1; cy += 2.0) {
      const y = clamp(cy, 4, 96 - blockH);
      for (let cx = xMin; cx <= xMax + 0.1; cx += 2.0) {
        const x = clamp(cx, 4, 96 - blockW);
        if (isBioSpotBlocked(x, y, blockW, blockH)) continue;
        const cornerDist = Math.hypot(
          (bioOnRight ? x + blockW : x) - bioCornerAnchorX,
          (bioOnBottom ? y + blockH : y) - bioCornerAnchorY
        );
        if (cornerDist < bestScore) {
          bestScore = cornerDist;
          chosenX = x;
          chosenY = y;
        }
      }
    }

    // Secondary scan across the broader biosecurity half if quadrant is dense (still keeping clear of roads and other boxes)
    if (bestScore === Infinity) {
      const broadXMin = bioOnRight ? 50 : 4;
      const broadXMax = bioOnRight ? Math.max(50, 96 - blockW) : Math.max(4, 50 - blockW);
      const broadYMin = bioOnBottom ? 52 : 4;
      const broadYMax = bioOnBottom ? Math.max(52, 96 - blockH) : Math.max(4, 48 - blockH);
      for (let cy = broadYMin; cy <= broadYMax + 0.1; cy += 2.5) {
        const y = clamp(cy, 4, 96 - blockH);
        for (let cx = broadXMin; cx <= broadXMax + 0.1; cx += 2.5) {
          const x = clamp(cx, 4, 96 - blockW);
          if (overlapsPlacedBox(x, y, blockW, blockH, 2.0)) continue;
          const rClear = roadAxisClearance(x, y, blockW, blockH);
          const roadPenalty = rClear < minRoadCorridorClear ? (minRoadCorridorClear - rClear) * 8 : 0;
          const cornerDist = Math.hypot(
            (bioOnRight ? x + blockW : x) - bioCornerAnchorX,
            (bioOnBottom ? y + blockH : y) - bioCornerAnchorY
          ) + roadPenalty;
          if (cornerDist < bestScore) {
            bestScore = cornerDist;
            chosenX = x;
            chosenY = y;
          }
        }
      }
    }

    placed[item.id] = { x: chosenX, y: chosenY, w, h };
  });

  // 8. MANDATORY WATER NODE + ALFALFA RULE (STRICTLY BESIDE PERIMETER FENCE & OUTSIDE ALL ROAD AXES):
  // Water Tank + Cistern ALWAYS placed together centered directly beside an open perimeter fence ("في الوسط وبجانب السور"),
  // never inside the primary Entrance -> Residence road corridor, and Alfalfa sits immediately in front facing inward.
  const csRoom = rooms.find(r => r.type === 'cistern');
  const wtRoom = rooms.find(r => r.type === 'water_tank');
  const csDims = csRoom ? toPerc(csRoom) : null;
  const wtDims = wtRoom ? toPerc(wtRoom) : null;

  const fenceGap = 3.0;
  const oppWall: 'n' | 's' | 'e' | 'w' = side === 'n' ? 's' : side === 's' ? 'n' : side === 'w' ? 'e' : 'w';
  const sideWalls: Array<'n' | 's' | 'e' | 'w'> =
    side === 'n' || side === 's'
      ? (bioSideX > 50 ? ['e', 'w'] : ['w', 'e'])
      : (bioSideY > 50 ? ['s', 'n'] : ['n', 's']);

  let waterWall: 'n' | 's' | 'e' | 'w' = oppWall;
  let waterGroupBox = { x: 45, y: 86, w: 9, h: 9 };

  if (csDims || wtDims) {
    const computePairForWall = (wall: 'n' | 's' | 'e' | 'w', shift = 0) => {
      const isHoriz = wall === 'n' || wall === 's';
      const cW = csDims ? csDims.w : 0;
      const cH = csDims ? csDims.h : 0;
      const wW = wtDims ? wtDims.w : 0;
      const wH = wtDims ? wtDims.h : 0;
      const gapBetween = 0; // ALWAYS fused flush side-by-side matching reference photo

      if (isHoriz) {
        const pairW = cW + wW + gapBetween;
        const pairH = Math.max(cH, wH);
        const px = clamp(50 - pairW / 2 + shift, 6, 94 - pairW);
        const py = wall === 's' ? clamp(100 - fenceGap - pairH, 4, 96) : fenceGap;
        const cBox = csDims ? { x: px, y: wall === 's' ? py + (pairH - cH) : py, w: cW, h: cH } : null;
        const wBox = wtDims ? { x: px + cW + gapBetween, y: wall === 's' ? py + (pairH - wH) : py, w: wW, h: wH } : null;
        return { group: { x: px, y: py, w: pairW, h: pairH }, cBox, wBox };
      } else {
        const pairW = Math.max(cW, wW);
        const pairH = cH + wH + gapBetween;
        const px = wall === 'e' ? clamp(100 - fenceGap - pairW, 4, 96) : fenceGap;
        const py = clamp(50 - pairH / 2 + shift, 14, 86 - pairH);
        const cBox = csDims ? { x: wall === 'e' ? px + (pairW - cW) : px, y: py, w: cW, h: cH } : null;
        const wBox = wtDims ? { x: wall === 'e' ? px + (pairW - wW) : px, y: py + cH + gapBetween, w: wW, h: wH } : null;
        return { group: { x: px, y: py, w: pairW, h: pairH }, cBox, wBox };
      }
    };

    const alfalfaFirst = rooms.find(r => r.type === 'alfalfa');
    const alfDims = alfalfaFirst ? toPerc(alfalfaFirst) : null;

    const candidateWalls: Array<'n' | 's' | 'e' | 'w'> = [...sideWalls, oppWall];
    const shifts = [0, -8, 8, -15, 15, -22, 22];
    let bestChoice = computePairForWall(sideWalls[0], 0);
    let bestWall: 'n' | 's' | 'e' | 'w' = sideWalls[0];
    let bestScore = -Infinity;

    for (const cand of candidateWalls) {
      for (const sh of shifts) {
        const attempt = computePairForWall(cand, sh);
        const g = attempt.group;
        if (overlapsPlacedBox(g.x, g.y, g.w, g.h, 3.0)) continue;
        let rClear = roadAxisClearance(g.x, g.y, g.w, g.h);
        // Also check forward Alfalfa projection so pairing Water Tank + Alfalfa NEVER lands inside the road axis
        if (alfDims) {
          const aw = alfDims.w;
          const ah = alfDims.h;
          const wCx = g.x + g.w / 2;
          const wCy = g.y + g.h / 2;
          const ax = cand === 's' || cand === 'n' ? clamp(wCx - aw / 2, 10, 90 - aw) : cand === 'e' ? clamp(g.x - aw - 2.4, 14, g.x - aw - 1.8) : clamp(g.x + g.w + 2.4, g.x + g.w + 1.8, 86 - aw);
          const ay = cand === 's' ? clamp(g.y - ah - 2.4, 14, g.y - ah - 1.8) : cand === 'n' ? clamp(g.y + g.h + 2.4, g.y + g.h + 1.8, 86 - ah) : clamp(wCy - ah / 2, 10, 90 - ah);
          if (overlapsPlacedBox(ax, ay, aw, ah, 2.0)) rClear -= 15;
          rClear = Math.min(rClear, roadAxisClearance(ax, ay, aw, ah));
        }
        const outsideRoadBonus = rClear >= minRoadCorridorClear ? 45 : 0;
        const centerBonus = -Math.abs(sh) * 0.5;
        const wallBonus = cand === sideWalls[0] ? 4 : cand === oppWall ? 2 : 0;
        const score = outsideRoadBonus + Math.min(rClear, 30) * 3.0 + centerBonus + wallBonus;
        if (score > bestScore) {
          bestScore = score;
          bestChoice = attempt;
          bestWall = cand;
        }
      }
    }
    waterWall = bestWall;
    waterGroupBox = bestChoice.group;
    if (csRoom && bestChoice.cBox) placed[csRoom.id] = bestChoice.cBox;
    if (wtRoom && bestChoice.wBox) placed[wtRoom.id] = bestChoice.wBox;
  } else {
    waterGroupBox =
      oppWall === 's' ? { x: 46, y: 90, w: 8, h: 6 } :
      oppWall === 'n' ? { x: 46, y: 4, w: 8, h: 6 } :
      oppWall === 'e' ? { x: 90, y: 46, w: 6, h: 8 } :
      { x: 4, y: 46, w: 6, h: 8 };
  }

  // Place Alfalfa IMMEDIATELY IN FRONT of [Cistern + Water Tank] facing into the farm interior (kept clear of overlaps & road centerline)
  const alfalfaItems = rooms.filter(r => r.type === 'alfalfa');
  alfalfaItems.forEach((alf, idx) => {
    const { w, h } = toPerc(alf);
    const wCx = waterGroupBox.x + waterGroupBox.w / 2;
    const wCy = waterGroupBox.y + waterGroupBox.h / 2;
    let ax = 45;
    let ay = 60;
    const frontGap = 2.4 + idx * (h + 1.5);
    if (waterWall === 's') {
      ax = clamp(wCx - w / 2, 10, 90 - w);
      ay = clamp(waterGroupBox.y - h - frontGap, 14, waterGroupBox.y - h - 1.8);
    } else if (waterWall === 'n') {
      ax = clamp(wCx - w / 2, 10, 90 - w);
      ay = clamp(waterGroupBox.y + waterGroupBox.h + frontGap, waterGroupBox.y + waterGroupBox.h + 1.8, 86 - h);
    } else if (waterWall === 'e') {
      ax = clamp(waterGroupBox.x - w - (2.4 + idx * (w + 1.5)), 14, waterGroupBox.x - w - 1.8);
      ay = clamp(wCy - h / 2, 10, 90 - h);
    } else {
      ax = clamp(waterGroupBox.x + waterGroupBox.w + (2.4 + idx * (w + 1.5)), waterGroupBox.x + waterGroupBox.w + 1.8, 86 - w);
      ay = clamp(wCy - h / 2, 10, 90 - h);
    }
    placed[alf.id] = { x: clamp(ax, 4, 96 - w), y: clamp(ay, 4, 96 - h), w, h };
  });

  // 8B. LOGICAL GREENHOUSE PAD PLACEMENT (STRICTLY SIDE-BY-SIDE IN ONE COHESIVE BLOCK & OUTSIDE ROAD AXES):
  // Score perimeter-hugging candidate zones using the FULL multi-unit stack bounding box (totalGhW × totalGhH),
  // and snap every subsequent separate greenhouse item directly beside the first so ALL greenhouses sit side-by-side.
  const ghList = rooms.filter(r => r.type === 'greenhouse');
  let ghClusterAnchor: { x: number; y: number; w: number; h: number; lastX: number; lastY: number; lastW: number; lastH: number } | null = null;
  ghList.forEach((gh) => {
    const { w, h, count } = toPerc(gh);
    const ghCols = count > 4 ? 2 : 1;
    const ghRows = Math.ceil(count / ghCols);
    const totalGhW = ghCols * w + Math.max(0, ghCols - 1) * 1.4;
    const totalGhH = ghRows * h + Math.max(0, ghRows - 1) * 1.6;
    const isHorizGh = w >= h;
    const ghGap = 1.6;

    // If a greenhouse cluster already exists, ALWAYS snap directly side-by-side next to it!
    if (ghClusterAnchor) {
      const adjacentCandidates = isHorizGh
        ? [
            { x: ghClusterAnchor.lastX, y: ghClusterAnchor.lastY + ghClusterAnchor.lastH + ghGap },
            { x: ghClusterAnchor.lastX, y: ghClusterAnchor.lastY - totalGhH - ghGap },
            { x: ghClusterAnchor.lastX + ghClusterAnchor.lastW + ghGap, y: ghClusterAnchor.y },
            { x: ghClusterAnchor.lastX - totalGhW - ghGap, y: ghClusterAnchor.y },
          ]
        : [
            { x: ghClusterAnchor.lastX + ghClusterAnchor.lastW + ghGap, y: ghClusterAnchor.lastY },
            { x: ghClusterAnchor.lastX - totalGhW - ghGap, y: ghClusterAnchor.lastY },
            { x: ghClusterAnchor.lastX, y: ghClusterAnchor.lastY + ghClusterAnchor.lastH + ghGap },
            { x: ghClusterAnchor.lastX, y: ghClusterAnchor.lastY - totalGhH - ghGap },
          ];
      let snappedX = clamp(adjacentCandidates[0].x, 3, Math.max(3, 97 - totalGhW));
      let snappedY = clamp(adjacentCandidates[0].y, 3, Math.max(3, 97 - totalGhH));
      for (const adj of adjacentCandidates) {
        const cx = clamp(adj.x, 3, Math.max(3, 97 - totalGhW));
        const cy = clamp(adj.y, 3, Math.max(3, 97 - totalGhH));
        if (!overlapsPlacedBox(cx, cy, totalGhW, totalGhH, 0.8) && roadAxisClearance(cx, cy, totalGhW, totalGhH) >= 4) {
          snappedX = cx;
          snappedY = cy;
          break;
        }
      }
      placed[gh.id] = { x: snappedX, y: snappedY, w, h };
      ghClusterAnchor.lastX = snappedX;
      ghClusterAnchor.lastY = snappedY;
      ghClusterAnchor.lastW = totalGhW;
      ghClusterAnchor.lastH = totalGhH;
      return;
    }

    const candidates: Array<{ x: number; y: number }> = [];
    const wallLeftX = 3.5;
    const wallRightX = clamp(96.5 - totalGhW, 3.5, 96.5 - totalGhW);
    const wallTopY = 3.5;
    const wallBotY = clamp(96.5 - totalGhH, 3.5, 96.5 - totalGhH);

    // Scan clean perimeter-flanking slots along west/east walls (far from central road spine)
    for (let y = 8; y <= Math.max(8, 92 - totalGhH); y += 6) {
      candidates.push({ x: wallRightX, y });
      candidates.push({ x: wallLeftX, y });
    }
    // Scan clean perimeter-flanking slots along north/south walls
    for (let x = 8; x <= Math.max(8, 92 - totalGhW); x += 6) {
      candidates.push({ x, y: wallTopY });
      candidates.push({ x, y: wallBotY });
    }
    // Secondary side-band agricultural pads (strictly off the main road axis)
    for (const bx of [clamp(20, 4, Math.max(4, 96 - totalGhW)), clamp(74 - totalGhW / 2, 4, Math.max(4, 96 - totalGhW))]) {
      for (let y = 12; y <= Math.max(12, 88 - totalGhH); y += 8) {
        candidates.push({ x: bx, y });
      }
    }

    let chosenX = wallRightX;
    let chosenY = clamp(32, 4, Math.max(4, 96 - totalGhH));
    let bestGhScore = -Infinity;

    for (const c of candidates) {
      if (overlapsPlacedBox(c.x, c.y, totalGhW, totalGhH, 3.2)) continue;
      const rClear = roadAxisClearance(c.x, c.y, totalGhW, totalGhH);
      const outsideCorridorBonus = rClear >= minRoadCorridorClear ? 50 : 0;
      const dWater = Math.hypot(
        c.x + totalGhW / 2 - (waterGroupBox.x + waterGroupBox.w / 2),
        c.y + totalGhH / 2 - (waterGroupBox.y + waterGroupBox.h / 2)
      );
      const dRes = Math.hypot(c.x + totalGhW / 2 - resCenter.x, c.y + totalGhH / 2 - resCenter.y);
      // Prefer maximum road-axis clearance, reasonably near water node for irrigation efficiency, and cleanly separate from residence terrace
      const score = outsideCorridorBonus + Math.min(rClear, 34) * 3.5 - dWater * 0.25 + Math.min(dRes, 40) * 0.3;
      if (score > bestGhScore) {
        bestGhScore = score;
        chosenX = c.x;
        chosenY = c.y;
      }
    }

    // Relax padding slightly only if plot is extremely packed
    if (bestGhScore === -Infinity) {
      for (const c of candidates) {
        if (overlapsPlacedBox(c.x, c.y, totalGhW, totalGhH, 1.4)) continue;
        const rClear = roadAxisClearance(c.x, c.y, totalGhW, totalGhH);
        if (rClear > bestGhScore) {
          bestGhScore = rClear;
          chosenX = c.x;
          chosenY = c.y;
        }
      }
    }

    const finalX = clamp(chosenX, 3, Math.max(3, 97 - totalGhW));
    const finalY = clamp(chosenY, 3, Math.max(3, 97 - totalGhH));
    placed[gh.id] = {
      x: finalX,
      y: finalY,
      w,
      h,
    };
    ghClusterAnchor = {
      x: finalX,
      y: finalY,
      w: totalGhW,
      h: totalGhH,
      lastX: finalX,
      lastY: finalY,
      lastW: totalGhW,
      lastH: totalGhH,
    };
  });

  // 9. Cypress Trees along fence & curved road edges; Olive Grove grouped cleanly away from Main Residence, Fruit Orchard, Water Node & Alfalfa
  rooms.filter(r => r.type === 'cypress_trees').forEach((cp, idx) => {
    const { w, h } = toPerc(cp);
    placed[cp.id] = { x: clamp(28 + idx * 4, 15, 85 - w), y: clamp(32 + idx * 3, 20, 80 - h), w, h };
  });
  rooms.filter(r => r.type === 'trees').forEach((olive, idx) => {
    const { w, h } = toPerc(olive);
    const oliveRight = resBox.x < 50;
    const x = oliveRight ? clamp(76 - w / 2, 60, 94 - w) : clamp(24 - w / 2, 6, 40 - w);
    const y = bioY <= 50
      ? clamp(62 + idx * (h + 2.5), 54, 92 - h)
      : clamp(22 + idx * (h + 2.5), 14, 46 - h);
    placed[olive.id] = { x: clamp(x, 4, 96 - w), y, w, h };
  });
  rooms.filter(r => r.type === 'shade_trees').forEach((sh, idx) => {
    const { w, h } = toPerc(sh);
    const guardRoom = rooms.find(rm => rm.type === 'guard_house');
    const guardAnchor = guardRoom && placed[guardRoom.id] ? placed[guardRoom.id] : { x: 10, y: 10, w: 10, h: 10 };
    placed[sh.id] = {
      x: clamp(guardAnchor.x + guardAnchor.w + 2 + idx * (w + 1), 4, 96 - w),
      y: clamp(guardAnchor.y, 4, 96 - h),
      w,
      h,
    };
  });
  const placeClearOffRoadItem = (item: Room, fallbackX: number, fallbackY: number) => {
    const { w, h } = toPerc(item);
    let bestX = clamp(fallbackX, 4, Math.max(4, 96 - w));
    let bestY = clamp(fallbackY, 4, Math.max(4, 96 - h));
    let bestScore = -Infinity;
    for (let y = 6; y <= Math.max(6, 94 - h); y += 6) {
      for (let x = 6; x <= Math.max(6, 94 - w); x += 6) {
        if (overlapsPlacedBox(x, y, w, h, 2.5)) continue;
        const rClear = roadAxisClearance(x, y, w, h);
        const outsideRoadBonus = rClear >= minRoadCorridorClear ? 50 : 0;
        const dRes = Math.hypot(x + w / 2 - resCenter.x, y + h / 2 - resCenter.y);
        const score = outsideRoadBonus + Math.min(rClear, 32) * 3.0 - dRes * 0.15;
        if (score > bestScore) {
          bestScore = score;
          bestX = x;
          bestY = y;
        }
      }
    }
    placed[item.id] = { x: bestX, y: bestY, w, h };
  };

  rooms.filter(r => r.type === 'football_pitch' || r.type === 'tennis_court' || r.type === 'basketball_court').forEach((item, idx) => {
    const openRight = resBox.x < 50;
    const baseY = (bioY <= 50 ? 44 : 48) + idx * 14;
    placeClearOffRoadItem(item, openRight ? 68 : 16, Math.min(82, baseY));
  });

  rooms.filter(r => ['seating', 'sunken_lounge', 'fire_pit', 'outdoor_kitchen', 'flower_bed_square', 'flower_bed_circular', 'flower_bed', 'bassin_poisson'].includes(r.type)).forEach((item) => {
    const nearResX = resBox.x < 50 ? resBox.x + resBox.w * 0.45 : Math.max(6, resBox.x - 10);
    const nearResY = resBox.y > 50 ? Math.max(6, resBox.y - 10) : resBox.y + resBox.h + 3;
    placeClearOffRoadItem(item, nearResX, nearResY);
  });

  return rooms.map(room => {
    const p = placed[room.id];
    if (!p) return room;
    return { ...room, x: p.x, y: p.y, w: p.w, h: p.h };
  });
};

const CONSTRAINTS = { WALL_HEIGHT: 2.5, TREE_LARGE: 2.0, TREE_SMALL: 1.5, POOL_SAFETY_MARGIN: 1.0, FARM_HOUSE_AREA: 220 };

const ProjectConfiguration: React.FC<ProjectConfigProps> = ({
  config, onChange, options, setOption, onGenerate, onAnalyze, isAnalyzing, onPreviewUpdate, isPreviewOpen,
  language, onInteractionStart, onInteractionEnd, isSummaryOpen, onSummaryClose, onSummaryOpen,
  onUndo, canUndo, onRedo, canRedo
}) => {
  const t = (key: string) => {
    const lang = language as keyof typeof translations;
    if (translations[lang] && (translations[lang] as any)[key]) return (translations[lang] as any)[key];
    return key;
  };

  const [showBuildingBasket, setShowBuildingBasket] = useState(false);
  const [showGardenBasket, setShowGardenBasket] = useState(false);
  const [localIsModalOpen, setLocalIsModalOpen] = useState(false);
  const [isFloorPlanModalOpen, setIsFloorPlanModalOpen] = useState(false);
  const [showRedBarAlert, setShowRedBarAlert] = useState(false);
  const isModalOpen = isSummaryOpen !== undefined ? isSummaryOpen : localIsModalOpen;
  const analysisFiredRef = useRef(false);
  const prevBarRedRef = useRef(false);
  const prevBarTypeRef = useRef<'residential' | 'farm'>(config.type);

  useEffect(() => {
    if (isModalOpen && !config.analysisResult && !analysisFiredRef.current) {
      analysisFiredRef.current = true;
      if (onAnalyze) onAnalyze();
    }
    if (!isModalOpen) analysisFiredRef.current = false;
  }, [isModalOpen, config.analysisResult, onAnalyze]);

  const ProjectSummaryModal = ({ isOpen, onClose, config, activeLevel, onEdit }: {
    isOpen: boolean; onClose: () => void; config: ProjectConfig; activeLevel: Level; onEdit?: () => void;
  }) => {
    const [copied, setCopied] = useState(false);
    if (!isOpen) return null;
    const analysisText = config.analysisResult
      ? (config.analysisResult.startsWith('t_') ? t(config.analysisResult) : config.analysisResult)
      : generateLocalArchitecturalAudit(config, language);
    const handleCopy = () => {
      if (analysisText) { navigator.clipboard.writeText(analysisText); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    };
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050505]/95 backdrop-blur-xl p-3 md:p-6 text-sm font-sans overflow-hidden" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 15 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
          className="bg-[#12141c] w-full max-w-4xl max-h-[90vh] rounded-none md:rounded-2xl overflow-hidden border border-white/10 flex flex-col shadow-[0_0_80px_rgba(0,0,0,0.85)] relative">
          <div className="flex items-center justify-between p-5 md:p-7 border-b border-white/10 bg-[#0d0e14] relative">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 rounded-none flex items-center justify-center shadow-lg shadow-purple-500/25">
                <Zap className="w-6 h-6 text-white animate-pulse" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg md:text-2xl font-black text-white tracking-tight">{t('smartAnalysis')}</h2>
                  <span className="text-[9px] bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 font-black uppercase tracking-wider">{t('aiEngine')}</span>
                </div>
                <p className="text-[10px] md:text-[11px] text-slate-400 font-medium">
                  {config.type === 'farm'
                    ? (language === 'ar' ? 'تحليل توزيع مرافق المزرعة، العزل المكاني، سهولة التنقل وتقارب الخدمات' : language === 'fr' ? 'Analyse spatiale, isolement sanitaire, circulation et services agricoles' : 'Farm Facility Distribution, Biosecurity Isolation, Circulation & Service Proximity')
                    : (language === 'ar' ? 'التقرير المعماري والتدقيق الهندسي الشامل' : language === 'fr' ? 'Rapport d’audit architectural complet' : 'Comprehensive Architectural Audit & Analysis')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onAnalyze && (
                <button
                  onClick={() => onAnalyze()}
                  disabled={!!isAnalyzing}
                  className={`px-3 py-2 bg-purple-600/20 hover:bg-purple-600/35 text-purple-200 hover:text-white text-xs font-bold transition-all border border-purple-500/30 flex items-center gap-1.5 ${isAnalyzing ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-purple-300 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  <span>{isAnalyzing ? (language === 'ar' ? 'جاري التحليل...' : language === 'fr' ? 'Analyse...' : 'Analyzing...') : (language === 'ar' ? 'تحديث التحليل' : language === 'fr' ? 'Actualiser' : 'Re-analyze')}</span>
                </button>
              )}
              <button onClick={handleCopy} className="px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-bold transition-all border border-white/10 flex items-center gap-1.5 cursor-pointer">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>{copied ? (language === 'ar' ? 'تم النسخ!' : language === 'fr' ? 'Copié !' : 'Copied!') : (language === 'ar' ? 'نسخ التحليل' : language === 'fr' ? 'Copier' : 'Copy')}</span>
              </button>
              <button onClick={onClose} className="p-2.5 hover:bg-white/10 transition-all text-slate-400 hover:text-white bg-white/5 border border-white/5 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-5 md:p-8 bg-[#12141c] space-y-6">
            {isAnalyzing && (
              <div className="w-full bg-purple-950/30 border border-purple-500/30 px-4 py-3 flex items-center gap-3 text-xs text-purple-200 font-bold">
                <RefreshCw className="w-4 h-4 text-purple-400 animate-spin shrink-0" />
                <span>
                  {config.type === 'farm'
                    ? (language === 'ar' ? 'جاري إعداد التحليل الهندسي والمكاني العميق لمرافق المزرعة واقتراحات التطوير...' : language === 'fr' ? 'Génération de l’analyse approfondie des installations de la ferme...' : 'Generating deep farm facility spatial, biosecurity & service analysis...')
                    : (language === 'ar' ? 'جاري إعداد التحليل المعماري العميق...' : language === 'fr' ? 'Génération de l’analyse architecturale...' : 'Generating deep architectural analysis...')}
                </span>
              </div>
            )}
            <div className="w-full bg-[#0d0e14] border border-white/10 p-5 md:p-8 shadow-2xl relative">
              <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-purple-500/60" />
              <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-blue-500/60" />
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10 text-xs text-slate-400 font-bold">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  {language === 'ar' ? 'فحص ومطابقة المعايير الهندسية وقواعد السلة' : language === 'fr' ? 'Validation géométrique et conformité du panier' : 'Geometric & Basket Validation Check'}
                </span>
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">VERIFIED AUDIT</span>
              </div>
              <div className="text-[13px] md:text-[14px] text-slate-200 leading-relaxed font-normal whitespace-pre-wrap text-justify selection:bg-purple-500/30">
                {analysisText}
              </div>
            </div>
          </div>
          <div className="p-4 md:p-6 bg-[#0d0e14] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <Compass className="w-4 h-4 text-blue-400" />
              <span className="text-[11px] text-slate-400 font-medium">
                {language === 'ar' ? 'تم تدقيق التوزيع الفراغي ويمكنك توليد المسقط ثلاثي الأبعاد مباشرة' : language === 'fr' ? 'Distribution spatiale vérifiée. Vous pouvez générer le plan de masse 3D directement.' : 'Spatial distribution verified. You can generate the 3D Master Plan directly.'}
              </span>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button onClick={() => { onClose(); setIsFloorPlanModalOpen(true); }}
                className="flex-1 sm:flex-none px-6 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 border border-white/20">
                <Compass className="w-4 h-4" />
                <span>{language === 'ar' ? 'توليد المسقط المعماري' : t('generateMasterPlan')}</span>
              </button>
              <button onClick={onClose} className="px-5 py-3 bg-white/5 hover:bg-white/10 text-white font-black text-xs uppercase tracking-wider transition-all border border-white/10 active:scale-95">
                {t('backToEdit')}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  };

  const FloorPlanModal = ({ isOpen, onClose, rooms, style, config, onAnalyze, options, setOption }: {
    isOpen: boolean; onClose: () => void; rooms: Room[]; style: string; config: ProjectConfig;
    onAnalyze?: () => void; options?: ProcessingOptions;
    setOption?: <K extends keyof ProcessingOptions>(key: K, value: ProcessingOptions[K]) => void;
  }) => {
    const isGeneratingRef = useRef(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [renderedImage, setRenderedImage] = useState<string | null>(config.referencePlanImage || null);
    const [renderError, setRenderError] = useState<string | null>(null);
    const [renderAspectRatio, setRenderAspectRatio] = useState<AspectRatio>(options?.aspectRatio || 'AUTO');
    const [activeEnvironment, setActiveEnvironment] = useState<EnvironmentHDRI>(options?.environment || 'interior');
    const [activeQuality, setActiveQuality] = useState<ImageSize>(options?.imageSize || '512px');
    const [activeStyle, setActiveStyle] = useState(config.style || options?.style || 'moderne');
    const [activeLighting, setActiveLighting] = useState<'natural' | 'studio' | 'dramatic' | 'warm'>(options?.lighting || 'natural');
    const [activePlanVariant, setActivePlanVariant] = useState<ResidentialPlanStyleVariant>(options?.residentialPlanVariant || 'auto');
    const [mobileTab, setMobileTab] = useState<'preview' | 'settings'>('preview');

    useEffect(() => {
      if (options?.lighting) setActiveLighting(options.lighting);
      if (options?.environment) setActiveEnvironment(options.environment);
      if (options?.imageSize) setActiveQuality(options.imageSize);
      if (options?.aspectRatio) setRenderAspectRatio(options.aspectRatio);
      if (options?.style || config.style) setActiveStyle((config.style || options?.style) as string);
      if (options?.residentialPlanVariant) setActivePlanVariant(options.residentialPlanVariant);
    }, [options?.lighting, options?.environment, options?.imageSize, options?.aspectRatio, options?.style, config.style, options?.residentialPlanVariant]);

    const ENV_OPTIONS: { id: EnvironmentHDRI; name: string; icon: string; badge?: string }[] = [
      { id: 'downtown', name: t('downtown'), icon: '🏙️', badge: language === 'ar' ? 'أفق حضري' : language === 'fr' ? 'Urbain' : 'Urban' },
      { id: 'forest', name: t('forest'), icon: '🌲', badge: language === 'ar' ? 'طبيعة غابوية' : language === 'fr' ? 'Forêt' : 'Forest' },
      { id: 'mountains', name: t('mountains'), icon: '🏔️', badge: language === 'ar' ? 'قمم جبلية' : language === 'fr' ? 'Alpin' : 'Alpine' },
      { id: 'interior', name: t('interior'), icon: '🏠', badge: language === 'ar' ? 'داخلي' : language === 'fr' ? 'Intérieur' : 'Interior' },
    ];
    const QUALITY_OPTIONS_DESKTOP: { id: ImageSize; name: string; icon: any; color: string }[] = [
      { id: '512px', name: `512px ${t('draft')}`, icon: Cpu, color: 'from-slate-600 to-slate-800' },
      { id: '1K', name: `1K ${t('standard')}`, icon: Layers, color: 'from-blue-600 to-indigo-600' },
      { id: '2K', name: `2K ${t('ultra')}`, icon: Sparkles, color: 'from-amber-500 to-orange-600' },
      { id: '4K', name: `4K ${language === 'ar' ? 'فائق سينمائي' : language === 'fr' ? 'Ultra Cinématique' : 'Ultra 4K'}`, icon: Crown, color: 'from-amber-400 via-orange-500 to-rose-600' },
    ];
    const QUALITY_OPTIONS_MOBILE: { id: ImageSize; name: string; icon: any; color: string }[] = [
      { id: '512px', name: `512px ${t('draft')}`, icon: Cpu, color: 'from-slate-600 to-slate-800' },
      { id: '1K', name: `1K ${t('standard')}`, icon: Layers, color: 'from-blue-600 to-indigo-600' },
      { id: '2K', name: `2K ${t('ultra')}`, icon: Sparkles, color: 'from-amber-500 to-orange-600' },
      { id: '4K', name: `4K ${language === 'ar' ? 'فائق سينمائي' : language === 'fr' ? 'Ultra Cinématique' : 'Ultra 4K'}`, icon: Crown, color: 'from-amber-400 via-orange-500 to-rose-600' },
    ];
    const LIGHTING_OPTIONS: { id: 'natural' | 'studio' | 'dramatic' | 'warm'; name: string; icon: any; color: string; badge?: string }[] = [
      { id: 'natural', name: t('natural'), icon: Sun, color: 'text-amber-400', badge: language === 'ar' ? 'نهاري صافٍ' : language === 'fr' ? 'Lumière du jour' : 'Daylight' },
      { id: 'studio', name: t('studio'), icon: Sparkles, color: 'text-blue-400', badge: language === 'ar' ? 'متوازن' : language === 'fr' ? 'Équilibré' : 'Studio' },
      { id: 'dramatic', name: t('dramatic'), icon: Zap, color: 'text-purple-400', badge: language === 'ar' ? 'سينمائي' : language === 'fr' ? 'Dramatique' : 'Dramatic' },
      { id: 'warm', name: t('warm'), icon: Flame, color: 'text-orange-400', badge: language === 'ar' ? 'ساعة ذهبية' : language === 'fr' ? 'Heure dorée' : 'Sunset' },
    ];

    const mapError = (e: any) => {
      let msg = e.message || String(e);
      const u = msg.toUpperCase();
      if (msg === 't_API_KEY_INVALID' || u.includes('API_KEY_INVALID') || u.includes('API KEY NOT FOUND') || u.includes('API KEY IS MISSING') || u.includes('GEMINI API KEY') || u.includes('INVALID_ARGUMENT') || u.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') || u.includes('UNAUTHENTICATED') || u.includes('401') || u.includes('AUTHENTICATION CREDENTIALS')) return t('t_API_KEY_INVALID');
      if (msg === 't_MODEL_OVERBURDENED' || u.includes('UNAVAILABLE') || u.includes('503') || u.includes('HIGH DEMAND')) return t('t_MODEL_OVERBURDENED');
      if (msg === 't_RESOURCE_EXHAUSTED' || u.includes('RESOURCE_EXHAUSTED') || u.includes('429')) return t('t_RESOURCE_EXHAUSTED');
      if (msg.startsWith('t_')) return t(msg);
      return msg || t('renderingFailed');
    };

    const handleRenderAI = React.useCallback(async () => {
      if (isGeneratingRef.current) return;
      isGeneratingRef.current = true;
      setIsGenerating(true);
      setRenderError(null);
      let base64Image = '';
      try {
        base64Image = await renderSchematic(config, true);
        if (!base64Image) throw new Error(language === 'ar' ? 'تعذر تجهيز المخطط الهندسي.' : 'Unable to prepare blueprint.');
        const fw = Math.max(1, parseFloat(normalizeNumericText(config.fence?.width || '20')) || 20);
        const fl = Math.max(1, parseFloat(normalizeNumericText(config.fence?.length || '20')) || 20);
        const ratio = fw / fl;
        const plotMatchedRatio: AspectRatio =
          ratio >= 1.48 ? '16:9' :
          ratio >= 1.15 ? '4:3' :
          ratio >= 0.87 ? '1:1' :
          ratio >= 0.65 ? '3:4' : '9:16';
        let effectiveAspectRatio: AspectRatio = renderAspectRatio;
        if (
          renderAspectRatio === 'AUTO' ||
          (renderAspectRatio as string) === 'auto' ||
          (renderAspectRatio as string) === '21:9' ||
          (renderAspectRatio === '1:1' && Math.max(fw / fl, fl / fw) >= 1.2)
        ) {
          effectiveAspectRatio = plotMatchedRatio;
        }
        const activeLvl = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
        const sm = computeMassAndSetbackMetrics(fw, fl, activeLvl?.offsets);
        const courtyardReadings = config.type !== 'farm'
          ? buildResidentialCourtyardReadings(activeLvl?.rooms || [], sm.blockW, sm.blockL, fw, fl, sm.values.w, sm.values.n)
          : [];
        const basketCountLock = buildBasketCountLockTable(activeLvl?.rooms || []);
        const resultImage = await generateMasterPlan(base64Image, {
          style: activeStyle as any, preserveDetails: 90,
          projectType: config.type as 'residential' | 'farm',
          lighting: activeLighting, aspectRatio: effectiveAspectRatio, imageSize: activeQuality,
          environment: activeEnvironment, customInstruction: options?.customInstruction || undefined, cameraView: 'top',
          residentialPlanVariant: config.type === 'residential' ? activePlanVariant : undefined,
          courtyardReadings,
          basketCountLock,
          language
        }, { ...config, style: activeStyle }, language);
        setRenderedImage(resultImage);
        const next = { ...config, referencePlanImage: resultImage, referencePlanLevel: { ...config.levels.find(l => l.id === config.activeLevelId) } as any };
        onChange(next);
        if (onPreviewUpdate) onPreviewUpdate(next);
      } catch (e: any) {
        if (base64Image && !renderedImage) {
          setRenderedImage(base64Image);
          const next = { ...config, referencePlanImage: base64Image, referencePlanLevel: { ...config.levels.find(l => l.id === config.activeLevelId) } as any };
          onChange(next);
          if (onPreviewUpdate) onPreviewUpdate(next);
        }
        setRenderError(mapError(e));
      } finally {
        isGeneratingRef.current = false;
        setIsGenerating(false);
      }
    }, [activeStyle, activePlanVariant, renderAspectRatio, activeQuality, activeEnvironment, activeLighting, options?.customInstruction, config, onChange, onPreviewUpdate, t, language]);

    /* Settings-first: restore a saved reference only; NEVER auto-generate on open. */
    useEffect(() => {
      if (isOpen && config.referencePlanImage && !renderedImage) setRenderedImage(config.referencePlanImage);
    }, [isOpen]);

    const handleDownload = () => {
      if (!renderedImage) return;
      const link = document.createElement('a');
      link.href = renderedImage;
      link.download = `render_${config.projectName || 'project'}.png`;
      link.click();
    };

    const handleExtractElevation = async () => {
      if (config.type === 'farm' || !renderedImage || isGeneratingRef.current) return;
      isGeneratingRef.current = true;
      setIsGenerating(true);
      setRenderError(null);
      try {
        let refImg = config.referencePlanImage || renderedImage || '';
        if (!refImg) {
          refImg = await renderSchematic(config, true);
          if (!refImg) {
            throw new Error(language === 'ar' ? 'تعذر تجهيز المخطط المرجعي لاستخراج الواجهة.' : language === 'fr' ? 'Impossible de préparer le plan de référence pour la façade.' : 'Unable to prepare reference plan for elevation extraction.');
          }
        }
        let effectiveAspectRatio = renderAspectRatio;
        if (renderAspectRatio === 'AUTO' || renderAspectRatio === 'auto' || (renderAspectRatio as string) === '21:9') {
          effectiveAspectRatio = '16:9';
        }
        const facadeImg = await generateFacadeFromReference(refImg, {
          style: activeStyle as any, preserveDetails: 90,
          projectType: config.type as 'residential' | 'farm',
          lighting: activeLighting || 'natural', aspectRatio: effectiveAspectRatio, imageSize: activeQuality,
          environment: activeEnvironment, cameraView: 'front',
          customInstruction: options?.customInstruction || undefined,
          language
        }, { ...config, style: activeStyle }, language);
        setRenderedImage(facadeImg);
      } catch (e: any) {
        setRenderError(mapError(e));
      } finally {
        isGeneratingRef.current = false;
        setIsGenerating(false);
      }
    };

    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#050505]/95 backdrop-blur-xl p-0 md:p-4 font-sans overflow-hidden" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-[#0d0e12] w-full h-full md:h-[95vh] md:max-w-[2240px] flex flex-col overflow-hidden md:rounded-none border border-white/10 shadow-[0_0_100px_rgba(0,0,0,1)] relative">
          
          {/* شريط الإجراءات العلوي الثابت */}
          <div className="w-full shrink-0 border-b border-white/10 bg-[#0c0d14]/95 backdrop-blur-xl flex items-center justify-between px-2 sm:px-4 md:px-8 py-2 md:py-3 z-30 gap-1 sm:gap-2.5">
            <div className="flex items-center gap-1 sm:gap-2 md:gap-4 shrink-0">
              <button 
                onClick={onClose} 
                className="p-1.5 sm:p-2 md:p-3 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all shrink-0 cursor-pointer" 
                title={t('close')}
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5 md:w-7 md:h-7" />
              </button>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <button 
                  disabled={!canUndo} 
                  onClick={onUndo} 
                  className={`p-1.5 sm:p-2 rounded-lg border transition-all ${!canUndo ? 'opacity-20 cursor-not-allowed border-transparent' : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500 hover:bg-yellow-500 hover:text-white active:scale-95 cursor-pointer'}`} 
                  title={t('undo')}
                >
                  <RotateCcw className="w-3.5 h-3.5 md:w-5 md:h-5" strokeWidth={2.5} />
                </button>
                <button 
                  disabled={!canRedo} 
                  onClick={onRedo} 
                  className={`p-1.5 sm:p-2 rounded-lg border transition-all ${!canRedo ? 'opacity-20 cursor-not-allowed border-transparent' : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500 hover:bg-yellow-500 hover:text-white active:scale-95 cursor-pointer'}`} 
                  title={t('redo')}
                >
                  <RotateCw className="w-3.5 h-3.5 md:w-5 md:h-5" strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* أزرار التبديل في وضع الهاتف بين المسقط والرندر وبين الأنماط والإعدادات */}
            <div className="flex md:hidden items-center bg-black/60 border border-white/10 p-0.5 rounded-lg shrink-0 gap-0.5">
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                className={`px-2.5 py-1 text-[10px] font-bold rounded transition-all cursor-pointer ${
                  mobileTab === 'preview'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {language === 'ar' ? 'المسقط والرندر' : language === 'fr' ? 'Plan & Rendu' : 'Preview & Render'}
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('settings')}
                className={`px-2.5 py-1 text-[10px] font-bold rounded transition-all cursor-pointer flex items-center gap-1 ${
                  mobileTab === 'settings'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{language === 'ar' ? 'الأنماط والإعدادات' : language === 'fr' ? 'Styles & Paramètres' : 'Styles & Settings'}</span>
                <span className="text-[8px] bg-amber-500/20 text-amber-300 px-1 py-0.2 rounded border border-amber-500/30 font-mono font-black">{activeQuality}</span>
              </button>
            </div>

            {/* شريط الإجراءات العلوي على الشاشات المتوسطة والكبيرة: زر التحميل + زر استخراج الواجهة (للمشروع السكني فقط وبعد توليد المسقط) */}
            <div className="hidden md:flex items-center gap-1 sm:gap-2 md:gap-3 shrink-0">
              <button 
                type="button"
                onClick={handleDownload} 
                disabled={!renderedImage}
                className={`px-2 sm:px-3 md:px-5 h-8 sm:h-9 md:h-12 font-black rounded-none md:rounded-lg transition-all shadow-xl flex items-center gap-1 sm:gap-1.5 active:scale-95 shrink-0 text-[10px] sm:text-xs md:text-sm ${
                  !renderedImage
                    ? 'bg-emerald-950/40 text-emerald-700/60 border border-emerald-900/30 cursor-not-allowed'
                    : 'bg-[#00d084] hover:bg-[#00c074] text-[#0d100d] cursor-pointer'
                }`}
              >
                <DownloadCloud className="w-3.5 h-3.5 md:w-4 md:h-4" />
                <span className="uppercase tracking-wider">{t('download')}</span>
              </button>

              {config.type !== 'farm' && Boolean(renderedImage) && !isGenerating && !renderError && (
                <button 
                  type="button"
                  onClick={() => {
                    setMobileTab('preview');
                    handleExtractElevation();
                  }} 
                  disabled={isGenerating}
                  className="px-2 sm:px-3 md:px-5 h-8 sm:h-9 md:h-12 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-none md:rounded-lg transition-all shadow-xl flex items-center gap-1 sm:gap-1.5 active:scale-95 shrink-0 text-[10px] sm:text-xs md:text-sm border border-blue-400/30 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  <span className="uppercase tracking-wider">{language === 'ar' ? 'استخراج الواجهة' : t('extractFacade')}</span>
                </button>
              )}
            </div>
          </div>

          {/* محتوى النافذة: لوحة الإعدادات الجانبية + مساحة العرض والمعاينة */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
            {/* لوحة الإعدادات */}
            <div className={`w-full md:w-80 lg:w-96 bg-[#12141c] border-b md:border-b-0 md:border-l border-white/5 flex-col h-full overflow-y-auto p-4 md:p-6 gap-4 md:gap-6 shrink-0 ${
              mobileTab === 'settings' ? 'flex' : 'hidden md:flex'
            }`}>
              <div className="flex items-center gap-3 pb-3 border-b border-white/5">
                <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-none flex items-center justify-center shadow-lg shadow-amber-500/20">
                  <Sparkles className="w-4 h-4 text-white animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <h2 className="text-sm font-black text-white tracking-tight">{language === 'ar' ? 'إعدادات الإخراج والرندر' : language === 'fr' ? 'Paramètres de Rendu' : 'Output & Render Settings'}</h2>
                  <span className="text-[8px] text-slate-500 font-bold uppercase tracking-[0.2em]">{language === 'ar' ? 'الجودة وخلفيات HDRI' : language === 'fr' ? 'Qualité & Options HDRI' : 'Quality & HDRI Options'}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[8px] font-mono text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                    4K Ultra HD
                  </span>
                  <h3 className="text-[11px] font-black text-slate-300 uppercase tracking-widest flex items-center justify-end gap-2 text-right"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />{language === 'ar' ? 'جودة الصورة والإخراج' : language === 'fr' ? 'Qualité d’Image & Rendu' : 'Output Quality'}</h3>
                </div>
                {/* خيارات الجودة على الحاسوب (512px, 1K, 2K, 4K) */}
                <div className="hidden md:grid grid-cols-2 gap-2">
                  {QUALITY_OPTIONS_DESKTOP.map(q => (
                    <button key={q.id} onClick={() => { setActiveQuality(q.id); if (setOption) setOption('imageSize', q.id); }}
                      className={`flex items-center gap-2.5 p-2.5 rounded-none border transition-all cursor-pointer ${
                        activeQuality === q.id
                          ? (q.id === '4K' ? 'bg-gradient-to-r from-amber-500/20 to-rose-500/20 border-amber-400 shadow-lg text-white ring-1 ring-amber-400/50' : 'bg-white/10 border-amber-500/60 shadow-lg text-white')
                          : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                      }`}>
                      <div className={`w-7 h-7 rounded-none flex items-center justify-center shrink-0 ${activeQuality === q.id ? 'bg-gradient-to-br ' + q.color + ' text-white shadow-md' : 'bg-white/5 text-slate-500'}`}>
                        <q.icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex flex-col items-start leading-tight">
                        <div className="flex items-center gap-1">
                          <span className="font-black text-xs text-white">{q.id}</span>
                          {q.id === '4K' && <span className="text-[7.5px] bg-amber-400 text-black font-black px-1 rounded">4K</span>}
                        </div>
                        <span className="text-[8px] font-bold uppercase text-slate-300">{q.name.replace(q.id, '').trim()}</span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* خيارات الجودة في وضع الهاتف فقط (512px, 1K, 2K, 4K) */}
                <div className="grid md:hidden grid-cols-2 gap-2">
                  {QUALITY_OPTIONS_MOBILE.map(q => (
                    <button key={q.id} onClick={() => { setActiveQuality(q.id); if (setOption) setOption('imageSize', q.id); }}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${activeQuality === q.id ? 'bg-gradient-to-r from-amber-500/20 to-purple-500/20 border-amber-400 shadow-lg text-white ring-1 ring-amber-400/50' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${activeQuality === q.id ? 'bg-gradient-to-br ' + q.color + ' text-white shadow-md' : 'bg-white/5 text-slate-500'}`}>
                        <q.icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex flex-col items-start">
                        <div className="flex items-center gap-1">
                          <span className="font-black text-xs text-white">{q.id}</span>
                          {q.id === '4K' && <span className="text-[7.5px] bg-amber-400 text-black font-black px-1 rounded">4K</span>}
                        </div>
                        <span className="text-[8px] font-bold uppercase text-slate-300">{q.name.replace(q.id, '').trim()}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-white/5">
                <h3 className="text-[11px] font-black text-slate-300 uppercase tracking-widest flex items-center justify-end gap-2 text-right"><div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />{language === 'ar' ? 'خلفيات وبيئة HDRI' : language === 'fr' ? 'Arrière-plans et environnement HDRI' : 'HDRI Environment'}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {ENV_OPTIONS.map(env => (
                    <button key={env.id} onClick={() => { setActiveEnvironment(env.id); setOption?.('environment', env.id); }}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-none border transition-all ${activeEnvironment === env.id ? 'bg-blue-600/20 border-blue-500 text-white ring-1 ring-blue-500/50' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'}`}>
                      <span className="font-bold text-xs">{env.name}</span>
                      <span className="text-lg">{env.icon}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-white/5">
                <h3 className="text-[11px] font-black text-slate-300 uppercase tracking-widest flex items-center justify-end gap-2 text-right"><div className="w-1.5 h-1.5 bg-purple-500 rounded-full" />{t('style')}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {PROJECT_STYLES.map(st => (
                    <button key={st.id} onClick={() => { setActiveStyle(st.id); onChange({ ...config, style: st.id }); if (setOption) setOption('style', st.id as any); }}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-none border transition-all ${activeStyle === st.id ? 'bg-purple-600/20 border-purple-500 text-white ring-1 ring-purple-500/50' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'}`}>
                      <span className="font-bold text-xs">{t(st.id)}</span>
                      <span className="text-base">{st.icon}</span>
                    </button>
                  ))}
                </div>
                {config.type === 'residential' && (
                  <div className="space-y-1.5 pt-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center justify-end gap-1.5 text-right">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
                      {language === 'ar' ? 'تنويع أسلوب المسقط السكني' : language === 'fr' ? 'Variante de rendu (Résidentiel)' : 'Plan Render Variant'}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'auto', label: language === 'ar' ? 'تلقائي متنوع' : language === 'fr' ? 'Auto (Mix)' : 'Auto Mix' },
                        { id: 'current', label: language === 'ar' ? 'الأسلوب الحالي' : language === 'fr' ? 'Style Actuel' : 'Current' },
                        { id: 'reference', label: language === 'ar' ? 'أسلوب المرجع' : language === 'fr' ? 'Style Référence' : 'Reference' }
                      ] as { id: ResidentialPlanStyleVariant; label: string }[]).map(v => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setActivePlanVariant(v.id);
                            if (setOption) setOption('residentialPlanVariant', v.id);
                          }}
                          className={`py-2 px-1.5 rounded-none border text-[10px] font-bold transition-all cursor-pointer text-center ${
                            activePlanVariant === v.id
                              ? 'bg-indigo-600/25 border-indigo-400 text-white ring-1 ring-indigo-400/50'
                              : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-3 pt-4 border-t border-white/5">
                <h3 className="text-[11px] font-black text-slate-300 uppercase tracking-widest flex items-center justify-end gap-2 text-right"><div className="w-1.5 h-1.5 bg-amber-500 rounded-full" />{language === 'ar' ? 'أجواء الإضاءة' : language === 'fr' ? 'Ambiance d’Éclairage' : 'Lighting Atmosphere'}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {LIGHTING_OPTIONS.map(l => (
                    <button key={l.id} onClick={() => { setActiveLighting(l.id); if (setOption) setOption('lighting', l.id); }}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-none border transition-all ${activeLighting === l.id ? 'bg-amber-600/20 border-amber-500 text-white ring-1 ring-amber-500/50' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'}`}>
                      <l.icon className={`w-3.5 h-3.5 ${l.color}`} />
                      <span className="font-bold text-xs">{l.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-white/5">
                <h3 className="text-[11px] font-black text-slate-300 uppercase tracking-widest flex items-center justify-end gap-2 text-right"><div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />{language === 'ar' ? 'أبعاد صورة الرندر' : language === 'fr' ? 'Ratio d’Aspect' : 'Aspect Ratio'}</h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'AUTO', label: t('AUTO'), icon: Compass },
                    { id: '16:9', label: t('16:9'), icon: Film },
                    { id: '4:3', label: t('4:3'), icon: Tv },
                    { id: '9:16', label: t('9:16'), icon: Smartphone },
                    { id: '1:1', label: t('1:1'), icon: Square }
                  ].map(dim => (
                    <button key={dim.id} onClick={() => { setRenderAspectRatio(dim.id as any); onChange({ ...config, aspectRatio: dim.id as any }); if (setOption) setOption('aspectRatio', dim.id as any); }}
                      className={`flex flex-col items-center gap-1 py-2 px-1 transition-all border ${renderAspectRatio === dim.id ? 'bg-cyan-500/10 border-cyan-500 text-white shadow-md' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'}`}>
                      <dim.icon className={`w-3.5 h-3.5 ${renderAspectRatio === dim.id ? 'text-white' : 'text-slate-500'}`} />
                      <span className="text-[9px] font-bold uppercase">{dim.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-white/5">
                <SupportHelpPanel language={language} />
              </div>
            </div>

            {/* مساحة المعاينة والرندر */}
            <div className={`flex-1 flex-col relative overflow-hidden bg-[#070709] h-full ${
              mobileTab === 'preview' ? 'flex' : 'hidden md:flex'
            }`}>
              <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6 md:p-10 overflow-y-auto relative pb-20 md:pb-32">
                <div className="w-full max-w-[1100px] h-full flex flex-col items-center gap-3">
                  <div className="relative shadow-[0_50px_100px_rgba(0,0,0,0.8)] group w-full flex flex-col min-h-[260px] sm:min-h-[340px] md:min-h-[60vh]">
                    <AnimatePresence>
                      {isGenerating && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center gap-6 rounded-none">
                          <div className="w-20 h-20 border-4 border-t-emerald-500 border-white/5 rounded-full animate-spin shadow-[0_0_50px_rgba(16,185,129,0.3)]" />
                          <span className="text-xl font-black text-white uppercase tracking-widest">{t('simulating')}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full h-full bg-[#12141c] rounded-none overflow-hidden border border-white/10 shadow-inner relative flex flex-col min-h-[240px]">
                      {renderError && (
                        <div className="absolute inset-0 z-40 bg-red-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 md:p-8 text-center">
                          <AlertCircle className="w-10 h-10 text-red-400 mb-4" />
                          <p className="font-bold text-lg text-white mb-4">{renderError}</p>
                          <button onClick={handleRenderAI} className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-none font-bold text-sm flex items-center gap-2 cursor-pointer"><RefreshCw className="w-4 h-4" />{t('retry')}</button>
                        </div>
                      )}
                      {renderedImage ? (
                        <div className="w-full h-full relative group">
                          <div className="absolute top-8 right-8 z-20 flex flex-col items-end gap-1 pointer-events-none">
                            <div className="px-3 py-1 bg-emerald-500 text-black font-black text-[8px] uppercase tracking-widest shadow-xl">{language === 'ar' ? 'تم الحفظ كمرجع' : language === 'fr' ? 'RÉFÉRENCE ENREGISTRÉE' : 'REFERENCE SAVED'}</div>
                          </div>
                          <img src={renderedImage} alt="RealScene Sovereign Render" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                        </div>
                      ) : (
                        <>
                          {/* على الحواسيب والشاشات الكبيرة: يبقى النص والزر كما هو */}
                          <div className="hidden md:flex w-full h-full flex-col items-center justify-center text-slate-400 gap-6 p-8 text-center">
                            <Compass className="w-12 h-12 text-blue-400 animate-pulse" />
                            <span className="text-lg font-black text-white">{language === 'ar' ? 'الإعدادات جاهزة — اضغط للتوليد' : language === 'fr' ? 'Paramètres prêts — cliquez pour générer' : 'Settings ready — press to generate'}</span>
                            <span className="text-xs text-slate-400">{language === 'ar' ? 'اضبط الجودة والخلفية والنمط والإضاءة ثم اضغط الزر أدناه' : language === 'fr' ? 'Ajustez la qualité, l’environnement, le style et l’éclairage puis cliquez ci-dessous' : 'Adjust quality, environment, style and lighting, then press below'}</span>
                            <button onClick={handleRenderAI} className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider flex items-center gap-3 shadow-xl active:scale-95 border border-white/20 cursor-pointer">
                              <Sparkles className="w-4 h-4" />
                              <span>{language === 'ar' ? 'توليد المسقط الآن' : language === 'fr' ? 'Générer le plan maintenant' : 'Generate Floor Plan Now'}</span>
                            </button>
                          </div>

                          {/* في وضع الهاتف فقط: تم حذف التسميات وزر توليد المسقط الآن */}
                          <div className="flex md:hidden w-full h-full min-h-[160px] flex-col items-center justify-center text-slate-500 p-6 text-center">
                            <Compass className="w-10 h-10 text-blue-400/40 animate-pulse" />
                          </div>
                        </>
                      )}
                    </motion.div>
                  </div>

                  {/* الإعدادات والأنماط المرتبطة في وضع الهاتف أسفل المعاينة */}
                  <div className="w-full mt-4 flex md:hidden flex-col gap-3 bg-[#0f1118] border border-white/10 p-3 rounded-xl shadow-xl text-right">
                    {/* عنوان شريط الأنماط والإعدادات */}
                    <div className="flex items-center justify-between pb-2 border-b border-white/10">
                      <span className="text-[9px] font-mono text-amber-400 font-bold uppercase bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        {t(activeStyle)} • {activeQuality}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs font-black text-white">{language === 'ar' ? 'الأنماط والإعدادات المرتبطة' : language === 'fr' ? 'Styles & Paramètres Liés' : 'Linked Styles & Settings'}</h3>
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                      </div>
                    </div>

                    {/* الفراغ المعماري الدستوري في وضع الهاتف - المواضع التسعة */}
                    {config.type === 'residential' && (() => {
                      const voidRoom = activeLevel.rooms.find(r => r.type === 'vide');
                      const voidInfo = voidRoom ? getVoidPositionInfo(voidRoom, blockWidth, blockLength) : null;
                      if (!voidRoom) {
                        return null;
                      }

                      return (
                        <div className="p-2.5 bg-gradient-to-br from-slate-950 via-[#0b1622] to-emerald-950/70 border border-emerald-500/40 rounded-xl space-y-2 shadow-lg text-right">
                          <div className="flex items-center justify-between pb-1 border-b border-emerald-500/20">
                            <div className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                              <span className="text-[10.5px] font-black text-amber-300">
                                {language === 'ar' ? 'إحداثيات ومواضع الفناء الخارجي (المواضع التسعة)' : language === 'fr' ? 'Positions de la cour extérieure (9 positions)' : 'External Courtyard Coordinates (9 Positions)'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-[8px] text-emerald-300 font-mono font-bold bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
                                {voidInfo?.badge}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const idx = activeLevel.rooms.findIndex(r => r.id === voidRoom.id);
                                  if (idx !== -1) removeRoom(idx);
                                }}
                                className="px-1.5 py-0.5 bg-red-900/30 hover:bg-red-600 text-red-400 hover:text-white transition-colors cursor-pointer text-[8px] font-bold border border-red-500/30 rounded"
                                title={t('delete')}
                              >
                                {t('delete')}
                              </button>
                            </div>
                          </div>

                          <div className="text-[8px] text-slate-300 bg-black/60 p-1.5 rounded border border-white/10 leading-snug space-y-1">
                            <div>
                              <span className="text-emerald-400 font-bold ml-1">
                                {language === 'ar' ? 'التنفيذ المعماري:' : language === 'fr' ? 'Exécution :' : 'Execution:'}
                              </span>
                              {voidInfo?.descriptionAr}
                            </div>
                            {(() => {
                              const readList = buildResidentialCourtyardReadings([voidRoom], blockWidth, blockLength, fenceW, fenceL, setbackMetrics.values.w, setbackMetrics.values.n);
                              const rd = readList[0];
                              if (!rd) return null;
                              return (
                                <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-emerald-500/20 text-[7.5px] font-mono text-sky-300">
                                  <span className="font-bold text-emerald-300">
                                    {language === 'ar' ? 'قراءة الموضع مُفعّلة ومثبتة ✓' : language === 'fr' ? 'Position lue & verrouillée ✓' : 'Position read & locked ✓'}
                                  </span>
                                  <span>
                                    X:{rd.x1Pct}%→{rd.x2Pct}% | Y:{rd.y1Pct}%→{rd.y2Pct}% | N:{rd.fromNorthM}m W:{rd.fromWestM}m
                                  </span>
                                </div>
                              );
                            })()}
                          </div>

                          <div className="grid grid-cols-3 gap-1 bg-black/70 p-1.5 rounded-lg border border-white/15">
                            {CONSTITUTIONAL_VOID_LIST.map((pos) => {
                              const isSelected = voidInfo?.type === pos.id;
                              return (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() => setVoidPositionPreset(voidRoom.id, pos.id)}
                                  className={`py-2 px-1 rounded-lg border text-[9px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer min-h-[46px] ${
                                    isSelected
                                      ? pos.shape === 'Courtyard'
                                        ? 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-400 shadow-md font-black'
                                        : 'bg-sky-600 text-white border-sky-400 ring-2 ring-sky-400 shadow-md font-black'
                                      : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-white/10'
                                  }`}
                                  title={language === 'ar' ? pos.labelAr : pos.labelEn}
                                >
                                  <span className="text-[15px] leading-none">
                                    {pos.id === 'corner_nw' && '↖️'}
                                    {pos.id === 'edge_north' && '⬆️'}
                                    {pos.id === 'corner_ne' && '↗️'}
                                    {pos.id === 'edge_west' && '⬅️'}
                                    {pos.id === 'center' && '🌿'}
                                    {pos.id === 'edge_east' && '➡️'}
                                    {pos.id === 'corner_sw' && '↙️'}
                                    {pos.id === 'edge_south' && '⬇️'}
                                    {pos.id === 'corner_se' && '↘️'}
                                  </span>
                                  <span className="truncate max-w-full text-center leading-none text-[7.5px] mt-0.5 font-bold">
                                    {language === 'ar'
                                      ? (pos.id === 'center' ? 'فناء خارجي وسط' : (pos.shape === 'L' ? `${pos.labelAr.split(' ')[1] || 'ركن'} L` : `${pos.labelAr.split(' ')[2] || 'ضلع'} U`))
                                      : (pos.id === 'center' ? t('courtyard') : `${pos.labelEn.split(' ')[0]} ${pos.shape}`)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {/* أبعاد دستورية */}
                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                            <span className="text-[8px] text-slate-400 font-bold shrink-0">
                              {language === 'ar' ? 'أبعاد:' : language === 'fr' ? 'Dim. :' : 'Dims:'}
                            </span>
                            <div className="flex items-center gap-1 flex-wrap">
                              {[
                                { label: language === 'ar' ? '4×4م دستوري' : '4×4m', dims: '4x4' },
                                { label: '6×3m', dims: '6x3' },
                                { label: '5×5m', dims: '5x5' },
                                { label: '3×3m', dims: '3x3' }
                              ].map(p => (
                                <button
                                  key={p.dims}
                                  type="button"
                                  onClick={() => setVoidDimensionPreset(voidRoom.id, p.dims)}
                                  className={`px-2 py-0.5 text-[7.5px] font-mono font-bold rounded border transition-all cursor-pointer ${
                                    voidRoom.dimensions === p.dims
                                      ? 'bg-amber-500/25 text-amber-300 border-amber-500/50 ring-1 ring-amber-400 font-black'
                                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:bg-slate-800 hover:text-white'
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* 1. الأنماط المعمارية */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] text-purple-400 font-mono font-bold">4 STYLES</span>
                        <label className="text-[10.5px] font-black text-slate-300 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
                          <span>{language === 'ar' ? 'النمط المعماري' : language === 'fr' ? 'Style Architectural' : t('style')}</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PROJECT_STYLES.map(st => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setActiveStyle(st.id);
                              onChange({ ...config, style: st.id });
                              if (setOption) setOption('style', st.id as any);
                            }}
                            className={`flex items-center justify-between px-2.5 py-2 rounded-lg border transition-all cursor-pointer ${
                              activeStyle === st.id
                                ? 'bg-purple-600/25 border-purple-400 text-white ring-1 ring-purple-400/50 shadow-md'
                                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                            }`}
                          >
                            <span className="font-bold text-xs">{t(st.id)}</span>
                            <span className="text-base">{st.icon}</span>
                          </button>
                        ))}
                      </div>
                      {config.type === 'residential' && (
                        <div className="space-y-1 pt-2 border-t border-white/5">
                          <label className="text-[10px] font-black text-slate-300 flex items-center justify-end gap-1.5">
                            <span>{language === 'ar' ? 'تنويع أسلوب المسقط السكني' : language === 'fr' ? 'Variante de rendu' : 'Plan Render Variant'}</span>
                            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
                          </label>
                          <div className="grid grid-cols-3 gap-1">
                            {([
                              { id: 'auto', label: language === 'ar' ? 'تلقائي متنوع' : language === 'fr' ? 'Auto Mix' : 'Auto Mix' },
                              { id: 'current', label: language === 'ar' ? 'الأسلوب الحالي' : language === 'fr' ? 'Actuel' : 'Current' },
                              { id: 'reference', label: language === 'ar' ? 'أسلوب المرجع' : language === 'fr' ? 'Référence' : 'Reference' }
                            ] as { id: ResidentialPlanStyleVariant; label: string }[]).map(v => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => {
                                  setActivePlanVariant(v.id);
                                  if (setOption) setOption('residentialPlanVariant', v.id);
                                }}
                                className={`py-1.5 px-1 rounded-lg border text-[9.5px] font-bold transition-all cursor-pointer text-center ${
                                  activePlanVariant === v.id
                                    ? 'bg-indigo-600/25 border-indigo-400 text-white ring-1 ring-indigo-400/50'
                                    : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                                }`}
                              >
                                {v.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 2. جودة الصورة والإخراج - مع خيار 4K */}
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] text-amber-400 font-mono font-bold bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                          4K Ultra HD
                        </span>
                        <label className="text-[10.5px] font-black text-slate-300 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                          <span>{language === 'ar' ? 'جودة الصورة والإخراج' : language === 'fr' ? 'Qualité d’Image & Rendu' : 'Quality'}</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {QUALITY_OPTIONS_MOBILE.map(q => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => {
                              setActiveQuality(q.id);
                              if (setOption) setOption('imageSize', q.id);
                            }}
                            className={`flex items-center gap-2 p-2 rounded-lg border transition-all cursor-pointer ${
                              activeQuality === q.id
                                ? 'bg-gradient-to-r from-amber-500/20 to-purple-500/20 border-amber-400 shadow-md text-white ring-1 ring-amber-400/50'
                                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded flex items-center justify-center ${activeQuality === q.id ? 'bg-gradient-to-br ' + q.color + ' text-white shadow-sm' : 'bg-white/5 text-slate-500'}`}>
                              <q.icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="flex flex-col items-start leading-tight">
                              <div className="flex items-center gap-1">
                                <span className="font-black text-xs text-white">{q.id}</span>
                                {q.id === '4K' && <span className="text-[7px] bg-amber-400 text-black font-black px-1 rounded">4K</span>}
                              </div>
                              <span className="text-[7.5px] font-bold uppercase text-slate-300">{q.name.replace(q.id, '').trim()}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 3. أجواء الإضاءة */}
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] text-amber-400 font-mono font-bold">LIGHTING</span>
                        <label className="text-[10.5px] font-black text-slate-300 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                          <span>{language === 'ar' ? 'أجواء الإضاءة' : language === 'fr' ? 'Ambiance d’Éclairage' : 'Lighting'}</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {LIGHTING_OPTIONS.map(l => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => {
                              setActiveLighting(l.id);
                              if (setOption) setOption('lighting', l.id);
                            }}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                              activeLighting === l.id
                                ? 'bg-amber-600/20 border-amber-500 text-white ring-1 ring-amber-500/50'
                                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                            }`}
                          >
                            <l.icon className={`w-3.5 h-3.5 ${l.color}`} />
                            <span className="font-bold text-xs">{l.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 4. خلفيات وبيئة HDRI */}
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] text-blue-400 font-mono font-bold">HDRI</span>
                        <label className="text-[10.5px] font-black text-slate-300 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                          <span>{language === 'ar' ? 'خلفيات وبيئة HDRI' : language === 'fr' ? 'Arrière-plans et environnement HDRI' : 'HDRI Environment'}</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {ENV_OPTIONS.map(env => (
                          <button
                            key={env.id}
                            type="button"
                            onClick={() => {
                              setActiveEnvironment(env.id);
                              setOption?.('environment', env.id);
                            }}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                              activeEnvironment === env.id
                                ? 'bg-blue-600/20 border-blue-500 text-white ring-1 ring-blue-500/50'
                                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                            }`}
                          >
                            <span className="font-bold text-xs">{env.name}</span>
                            <span className="text-base">{env.icon}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 5. أبعاد صورة الرندر */}
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] text-cyan-400 font-mono font-bold">{renderAspectRatio}</span>
                        <label className="text-[10.5px] font-black text-slate-300 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                          <span>{language === 'ar' ? 'أبعاد صورة الرندر' : language === 'fr' ? 'Ratio d’Aspect' : 'Aspect Ratio'}</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {[
                          { id: 'AUTO', label: t('AUTO'), icon: Compass },
                          { id: '16:9', label: t('16:9'), icon: Film },
                          { id: '4:3', label: t('4:3'), icon: Tv },
                          { id: '9:16', label: t('9:16'), icon: Smartphone },
                          { id: '1:1', label: t('1:1'), icon: Square }
                        ].map(dim => (
                          <button
                            key={dim.id}
                            type="button"
                            onClick={() => {
                              setRenderAspectRatio(dim.id as any);
                              onChange({ ...config, aspectRatio: dim.id as any });
                              if (setOption) setOption('aspectRatio', dim.id as any);
                            }}
                            className={`flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-lg border transition-all cursor-pointer ${
                              renderAspectRatio === dim.id
                                ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-sm ring-1 ring-cyan-400/40'
                                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                            }`}
                          >
                            <dim.icon className={`w-3 h-3 ${renderAspectRatio === dim.id ? 'text-white' : 'text-slate-500'}`} />
                            <span className="text-[8.5px] font-bold uppercase">{dim.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* شريط الإجراءات السفلي الثابت في وضع الهاتف: توليد المسقط، التحميل، استخراج الواجهة والازرار التي تليها */}
          <div className="flex md:hidden shrink-0 w-full bg-[#0c0d14]/98 backdrop-blur-2xl border-t border-white/15 p-2 sm:p-2.5 items-center justify-between gap-1.5 sm:gap-2 z-40 shadow-[0_-10px_35px_rgba(0,0,0,0.85)]">
            <button 
              type="button"
              onClick={() => {
                setMobileTab('preview');
                handleRenderAI();
              }} 
              disabled={isGenerating}
              className={`flex-[1.3] h-11 sm:h-12 font-black rounded-lg transition-all shadow-xl flex items-center justify-center gap-1.5 active:scale-95 text-white text-xs sm:text-sm border border-white/20 cursor-pointer ${
                isGenerating 
                  ? 'bg-blue-600/50 cursor-wait' 
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500'
              }`}
            >
              <Sparkles className={`w-4 h-4 shrink-0 ${isGenerating ? 'animate-spin' : ''}`} />
              <span className="truncate">
                {isGenerating 
                  ? (language === 'ar' ? 'جاري الرندر...' : language === 'fr' ? 'Rendu en cours...' : 'Rendering...') 
                  : (language === 'ar' ? 'توليد المسقط' : language === 'fr' ? 'Générer le Plan' : 'Generate Floor Plan')}
              </span>
            </button>

            <button 
              type="button"
              onClick={handleDownload} 
              disabled={!renderedImage}
              className={`flex-1 h-11 sm:h-12 font-black rounded-lg transition-all shadow-xl flex items-center justify-center gap-1.5 active:scale-95 text-xs sm:text-sm border ${
                !renderedImage
                  ? 'bg-slate-800/60 text-slate-500 border-white/5 cursor-not-allowed'
                  : 'bg-[#00d084] hover:bg-[#00c074] text-[#0d100d] border-emerald-400/50 cursor-pointer shadow-emerald-500/20'
              }`}
            >
              <DownloadCloud className="w-4 h-4 shrink-0" />
              <span className="truncate">{t('download')}</span>
            </button>

            {config.type !== 'farm' && Boolean(renderedImage) && !isGenerating && !renderError && (
              <button 
                type="button"
                onClick={() => {
                  setMobileTab('preview');
                  handleExtractElevation();
                }} 
                disabled={isGenerating}
                className="flex-[1.2] h-11 sm:h-12 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-lg transition-all shadow-xl flex items-center justify-center gap-1.5 active:scale-95 text-xs sm:text-sm border border-blue-400/30 cursor-pointer"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{language === 'ar' ? 'استخراج الواجهة' : t('extractFacade')}</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  };

  const setIsModalOpen = (val: boolean) => {
    if (onSummaryClose && onSummaryOpen) { if (val) onSummaryOpen(); else onSummaryClose(); }
    else setLocalIsModalOpen(val);
  };

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [interactionType, setInteractionType] = useState<'move' | 'resize' | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0, roomX: 0, roomY: 0, roomW: 0, roomH: 0 });
  const [sectionOrder] = useState<string[]>(['project_type', 'project_name', 'offsets_fence', 'building_basket', 'garden_basket', 'architectural_style', 'save_project']);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeLevel = config.levels.find(l => l.id === config.activeLevelId) || config.levels[0];
  const fenceW = Math.max(1, parseFloat(normalizeNumericText(config.fence.width)) || 20);
  const fenceL = Math.max(1, parseFloat(normalizeNumericText(config.fence.length)) || 20);
  const totalPlotArea = fenceW * fenceL;

  const farmMetrics = { totalLimit: totalPlotArea, itemsInFarm: activeLevel.rooms.filter(r => FARM_FACILITIES.includes(r.type)) };
  const updateLevel = (updates: Partial<Level>) => onChange({ ...config, analysisResult: null, levels: config.levels.map(l => l.id === activeLevel.id ? { ...l, ...updates } : l) });
  const preserveVoidSizesForMass = (
    roomsList: Room[],
    nextFW: number,
    nextFL: number,
    nextOffsets: typeof activeLevel.offsets
  ) => {
    const nextBW = Math.max(1, nextFW - (parseFloat(normalizeNumericText(nextOffsets?.w || '0')) || 0) - (parseFloat(normalizeNumericText(nextOffsets?.e || '0')) || 0));
    const nextBL = Math.max(1, nextFL - (parseFloat(normalizeNumericText(nextOffsets?.n || '0')) || 0) - (parseFloat(normalizeNumericText(nextOffsets?.s || '0')) || 0));
    return roomsList.map(r => {
      if (r.type !== 'vide' || config.type === 'farm') return r;
      const m = parseBasketItemMetrics(r);
      return preserveVoidPositionOnResize(r, m.width || 4, m.length || 4, nextBW, nextBL);
    });
  };
  const updateFence = (key: 'width' | 'length', value: string) => {
    const nextValue = normalizeNumericText(value);
    if (nextValue && !/^\d*\.?\d*$/.test(nextValue)) return;
    const nextFence = { ...config.fence, [key]: nextValue };
    const nextFW = parseFloat(nextFence.width) || 20;
    const nextFL = parseFloat(nextFence.length) || 20;
    const sizedRooms = preserveVoidSizesForMass(activeLevel.rooms, nextFW, nextFL, activeLevel.offsets);
    const nextRooms = config.type === 'residential'
      ? autoLayoutGardenInBackground(sizedRooms, nextFW, nextFL, activeLevel.offsets, activeLevel.door)
      : autoLayoutFarmInBackground(sizedRooms, nextFW, nextFL, activeLevel.door);
    onChange({
      ...config,
      analysisResult: null,
      fence: nextFence,
      levels: config.levels.map(l => l.id === activeLevel.id ? { ...l, rooms: nextRooms } : l)
    });
  };
  const updateOffset = (key: string, value: string) => {
    const norm = normalizeNumericText(value);
    if (norm && !/^\d*\.?\d*$/.test(norm)) return;
    const newOffsets = { ...activeLevel.offsets, [key]: norm };
    const sizedRooms = preserveVoidSizesForMass(activeLevel.rooms, fenceW, fenceL, newOffsets);
    const newRooms = config.type === 'residential'
      ? autoLayoutGardenInBackground(sizedRooms, fenceW, fenceL, newOffsets, activeLevel.door)
      : autoLayoutFarmInBackground(sizedRooms, fenceW, fenceL, activeLevel.door);
    updateLevel({ offsets: newOffsets as any, rooms: newRooms });
  };
  const updateStyle = (styleId: string) => {
    const n = { ...config, analysisResult: null, style: styleId };
    onChange(n);
    if (setOption) setOption('style', styleId as any);
    if (isPreviewOpen && onPreviewUpdate) onPreviewUpdate(n);
  };
  const updateProjectType = (type: 'residential' | 'farm') => {
    let n;
    if (type === 'farm') n = { ...config, analysisResult: null, type, levels: config.levels.map(l => ({ ...l, offsets: { n: '0', s: '0', e: '0', w: '0' } })) };
    else n = { ...config, analysisResult: null, type: type as any };
    onChange(n);
    if (isPreviewOpen && onPreviewUpdate) onPreviewUpdate(n);
  };
  const updateProjectName = (name: string) => onChange({ ...config, projectName: name });
  const loadProject = (id: string) => {
    const basket = config.savedBaskets?.find(b => b.id === id);
    if (!basket) return;
    const n = { ...config, analysisResult: null, levels: config.levels.map(l => l.id === activeLevel.id ? { ...l, rooms: JSON.parse(JSON.stringify(basket.rooms)), offsets: basket.offsets || l.offsets } : l) };
    if (basket.fence) n.fence = basket.fence;
    onChange(n);
  };
  const deleteProject = (id: string) => onChange({ ...config, savedBaskets: (config.savedBaskets || []).filter(b => b.id !== id) });
  const getAmbientColor = () => config.type === 'farm' ? 'rgba(51, 65, 85, 0.4)' : 'rgba(30, 58, 102, 0.25)';

  const updateRoom = (index: number, field: 'count' | 'dimensions', value: string | number) => {
    const newRooms = [...activeLevel.rooms];
    let sanitized: string | number = value;
    if (field === 'count') {
      const norm = normalizeNumericText(value);
      if (norm === '') {
        sanitized = 0;
      } else {
        if (!/^\d+$/.test(norm)) return;
        sanitized = Math.min(99999, Math.max(0, parseInt(norm, 10) || 0));
      }
    }
    let room = { ...newRooms[index], [field]: sanitized } as Room;
    if (field === 'dimensions' && typeof value === 'string') {
      const dims = normalizeNumericText(value).split('x');
      const parsedW = parseFloat(dims[0] || '');
      const w = Number.isFinite(parsedW) && parsedW >= 0 ? parsedW : 0;
      const parsedH = dims.length > 1 ? parseFloat(dims[1] || '') : parsedW;
      const h = Number.isFinite(parsedH) && parsedH >= 0 ? parsedH : w;
      if (room.type === 'vide' && config.type !== 'farm') {
        room = preserveVoidPositionOnResize(room, w > 0 ? w : 4, h > 0 ? h : 4, blockWidth, blockLength);
      } else if (fenceW > 0 && fenceL > 0) {
        room.w = Math.min(Math.max(0, (w / fenceW) * 100), 100 - room.x);
        room.h = Math.min(Math.max(0, (h / fenceL) * 100), 100 - room.y);
      }
    }
    newRooms[index] = room;
    const finalRooms =
      config.type === 'farm' && field === 'dimensions'
        ? autoLayoutFarmInBackground(newRooms, fenceW, fenceL, activeLevel.door)
        : newRooms;
    updateLevel({ rooms: finalRooms });
  };

  const updateRoomDimPart = (index: number, part: 'w' | 'h' | 'depth', value: string) => {
    const room = activeLevel.rooms[index];
    if (!room) return;
    const allowHeightEdit = EDITABLE_HEIGHT_TYPES.has(room.type);
    if (part === 'depth' && !allowHeightEdit) return;
    const normVal = normalizeNumericText(value);
    if (normVal !== '' && !/^\d*\.?\d*$/.test(normVal)) return;
    const dims = normalizeNumericText(room.dimensions || '4x4').split('x');
    let w = dims[0] ?? '';
    let h = dims.length > 1 ? dims[1] : (dims[0] ?? '');
    const defaultH = getDefaultItemHeight(room.type);
    let d = allowHeightEdit ? (dims.length > 2 ? dims[2] : String(defaultH ?? 4)) : '';
    if (part === 'w') w = normVal;
    else if (part === 'h') h = normVal;
    else d = normVal;
    const newDim = allowHeightEdit ? `${w}x${h}x${d}` : `${w}x${h}`;
    updateRoom(index, 'dimensions', newDim);
  };

  const finalizeRoomOnBlur = (index: number) => {
    const room = activeLevel.rooms[index];
    if (!room) return;
    const dims = normalizeNumericText(room.dimensions || '4x4').split('x');
    const cleanPart = (raw: string | undefined, fallback: number) => {
      const n = parseFloat(raw || '');
      return Number.isFinite(n) && n > 0 ? String(Number(n.toFixed(2))) : String(fallback);
    };
    const wStr = cleanPart(dims[0], 1);
    const hStr = cleanPart(dims[1], parseFloat(wStr) || 1);
    const defaultH = getDefaultItemHeight(room.type);
    const allowHeightEdit = EDITABLE_HEIGHT_TYPES.has(room.type);
    const dStr = allowHeightEdit ? cleanPart(dims[2], defaultH ?? 4) : '';
    const finalDim = dStr ? `${wStr}x${hStr}x${dStr}` : `${wStr}x${hStr}`;
    const finalCount = Math.max(1, parseInt(normalizeNumericText(room.count ?? 1), 10) || 1);
    if (finalDim !== room.dimensions || finalCount !== room.count || (room.type === 'vide' && config.type !== 'farm')) {
      const newRooms = [...activeLevel.rooms];
      let updated = { ...room, dimensions: finalDim, count: finalCount } as Room;
      const wNum = parseFloat(wStr);
      const hNum = parseFloat(hStr);
      if (updated.type === 'vide' && config.type !== 'farm') {
        updated = preserveVoidPositionOnResize(updated, wNum, hNum, blockWidth, blockLength);
      } else if (fenceW > 0 && fenceL > 0) {
        updated.w = Math.min((wNum / fenceW) * 100, 100 - updated.x);
        updated.h = Math.min((hNum / fenceL) * 100, 100 - updated.y);
      }
      newRooms[index] = updated;
      const finalRooms =
        config.type === 'farm'
          ? autoLayoutFarmInBackground(newRooms, fenceW, fenceL, activeLevel.door)
          : newRooms;
      updateLevel({ rooms: finalRooms });
    }
  };

  /* FARM POOL ADHESION: merge the pool at the residence L-center the moment
     either one is added to the basket (both directions), farm mode only. */
  const snapFarmPoolToResidence = (roomsList: Room[]) => {
    if (config.type !== 'farm') return;
    const res = roomsList.find(r => r.type === 'main_residence');
    const pool = roomsList.find(r => r.type === 'pool');
    if (!res || !pool) return;
    pool.x = Math.min(Math.max(0, res.x + res.w / 2 - pool.w / 2), 100 - pool.w);
    pool.y = Math.min(Math.max(0, res.y + res.h / 2 - pool.h / 2), 100 - pool.h);
  };

  const addRoom = (type: RoomType) => {
    let pushed = false;
    const createRoomData = (tp: RoomType, dimsOverride?: string): Room => {
      let defaultDimensions = dimsOverride || '4x4';
      if (tp === 'trees') defaultDimensions = '4x4x4';
      else if (tp === 'tree_large') defaultDimensions = '2x2x4';
      else if (tp === 'fruit_trees' || tp === 'fruit_productive') defaultDimensions = '2x2x3';
      else if (tp === 'cypress_trees') defaultDimensions = '1x1x4';
      else if (tp === 'tree_small') defaultDimensions = '1.5x1.5x3';
      else if (tp === 'shade_trees') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_SHADE_TREE_DEFAULT;
      else if (tp === 'greenhouse') defaultDimensions = '10x5';
      else if (tp === 'cistern') defaultDimensions = '6x6';
      else if (tp === 'water_tank') defaultDimensions = '3x3x6';
      else if (tp === 'livestock') defaultDimensions = '15x10';
      else if (tp === 'horse_stable') defaultDimensions = '10x6';
      else if (tp === 'poultry') defaultDimensions = '10x10';
      else if (tp === 'storage') defaultDimensions = '5x3';
      else if (tp === 'maintenance_room') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_MAINTENANCE_ROOM_DEFAULT;
      else if (tp === 'football_pitch') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_FOOTBALL_PITCH_DEFAULT;
      else if (tp === 'tennis_court') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_TENNIS_COURT_DEFAULT;
      else if (tp === 'basketball_court') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_BASKETBALL_COURT_DEFAULT;
      else if (tp === 'bird_garden') defaultDimensions = '15x10';
      else if (tp === 'flower_bed_square') defaultDimensions = '3x2';
      else if (tp === 'flower_bed_circular') defaultDimensions = '3x3';
      else if (tp === 'fire_pit') defaultDimensions = '3x3';
      else if (tp === 'seating') defaultDimensions = '3x3';
      else if (tp === 'sunken_lounge') defaultDimensions = '3x3';
      else if (tp === 'outdoor_kitchen') defaultDimensions = '3x2';
      else if (tp === 'salle_sport' || tp === 'salle_jeux') defaultDimensions = '5x5';
      else if (tp === 'pool') defaultDimensions = '10x5';
      else if (tp === 'porte_entree') defaultDimensions = '2x0.2';
      else if (tp === 'fence_gate') defaultDimensions = '4x0.8';
      if (config.type === 'farm') {
        if (tp === 'main_residence') defaultDimensions = '22x10';
        else if (tp === 'poultry') defaultDimensions = '10x10';
        else if (tp === 'livestock') defaultDimensions = '15x10';
        else if (tp === 'horse_stable') defaultDimensions = '10x6';
        else if (tp === 'storage') defaultDimensions = '5x3';
        else if (tp === 'maintenance_room') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_MAINTENANCE_ROOM_DEFAULT;
        else if (tp === 'football_pitch') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_FOOTBALL_PITCH_DEFAULT;
        else if (tp === 'tennis_court') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_TENNIS_COURT_DEFAULT;
        else if (tp === 'basketball_court') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_BASKETBALL_COURT_DEFAULT;
        else if (tp === 'cistern') defaultDimensions = '6x6';
        else if (tp === 'water_tank') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_WATER_TANK_DEFAULT;
        else if (tp === 'main_entrance') defaultDimensions = '6x2';
        else if (tp === 'guard_house') defaultDimensions = '10x7';
        else if (tp === 'bird_garden') defaultDimensions = '15x10';
        else if (tp === 'greenhouse') defaultDimensions = '10x5';
        else if (tp === 'trees') defaultDimensions = '4x4x4';
        else if (tp === 'fruit_trees' || tp === 'fruit_productive') defaultDimensions = '2x2x3';
        else if (tp === 'cypress_trees') defaultDimensions = '1x1x4';
        else if (tp === 'shade_trees') defaultDimensions = ARCHITECTURAL_CONSTITUTION.FARM_SHADE_TREE_DEFAULT;
        else if (tp === 'vide') defaultDimensions = '8x5';
        else if (tp === 'alfalfa') defaultDimensions = '10x8x0.3';
      } else {
        if (tp === 'pool') defaultDimensions = '10x5';
        else if (tp === 'vide') defaultDimensions = '4x4';
        else if (tp === 'garage') defaultDimensions = '6x5';
        else if (tp === 'tree_large') defaultDimensions = '2x2x4';
        else if (tp === 'tree_small') defaultDimensions = '1.5x1.5x3';
      }
      const dims = defaultDimensions.split('x');
      const realW = parseFloat(dims[0]);
      const realH = parseFloat(dims[1]);
      let w = fenceW > 0 ? (realW / fenceW) * 100 : 20;
      let h = fenceL > 0 ? (realH / fenceL) * 100 : 20;
      let initX = 10;
      let initY = 10;

      if (tp === 'vide' && config.type !== 'farm') {
        const offW = parseFloat(activeLevel.offsets?.w || '0') || 0;
        const offE = parseFloat(activeLevel.offsets?.e || '0') || 0;
        const offN = parseFloat(activeLevel.offsets?.n || '0') || 0;
        const offS = parseFloat(activeLevel.offsets?.s || '0') || 0;
        const bW = Math.max(1, fenceW - offW - offE);
        const bL = Math.max(1, fenceL - offN - offS);
        w = Math.min(100, Math.max(1, (realW / bW) * 100));
        h = Math.min(100, Math.max(1, (realH / bL) * 100));
        initX = Math.max(0, 50 - w / 2);
        initY = Math.max(0, 50 - h / 2);
      } else if (tp === 'vide') {
        initX = 50;
        initY = 50;
      }

      return {
        id: `room_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        type: tp, count: 1, dimensions: defaultDimensions,
        x: initX, y: initY,
        w: tp === 'vide' && config.type !== 'farm' ? Math.min(w, 100) : Math.min(w, 80),
        h: tp === 'vide' && config.type !== 'farm' ? Math.min(h, 100) : Math.min(h, 80)
      };
    };

    const newRooms = [...activeLevel.rooms];
    const mainRoom = createRoomData(type);
    const { side, position } = activeLevel.door;

    if (type === 'main_residence') {
      if (!newRooms.some(r => r.type === 'main_residence')) {
        if (side === 'n') { mainRoom.x = 50 - mainRoom.w / 2; mainRoom.y = 95 - mainRoom.h; }
        else if (side === 's') { mainRoom.x = 50 - mainRoom.w / 2; mainRoom.y = 5; }
        else if (side === 'w') { mainRoom.x = 95 - mainRoom.w; mainRoom.y = 50 - mainRoom.h / 2; }
        else if (side === 'e') { mainRoom.x = 5; mainRoom.y = 50 - mainRoom.h / 2; }
        newRooms.push(mainRoom);
        snapFarmPoolToResidence(newRooms);
        pushed = true;
      }
    } else if (type === 'main_entrance' || type === 'fence_gate') {
      if (!newRooms.some(r => r.type === type)) {
        if (type === 'fence_gate' && config.type === 'residential') {
          const gatePos = activeLevel.door?.position ?? 50;
          const gateSide = activeLevel.door?.side || 'n';
          mainRoom.w = Math.min((4 / fenceW) * 100, 25);
          mainRoom.h = Math.min((0.8 / fenceL) * 100, 5);
          if (gateSide === 'n') { mainRoom.x = Math.max(0, Math.min(100 - mainRoom.w, gatePos - (mainRoom.w / 2))); mainRoom.y = 0; }
          else if (gateSide === 's') { mainRoom.x = Math.max(0, Math.min(100 - mainRoom.w, gatePos - (mainRoom.w / 2))); mainRoom.y = Math.max(0, 100 - mainRoom.h); }
          else if (gateSide === 'w') { mainRoom.x = 0; mainRoom.y = Math.max(0, Math.min(100 - mainRoom.h, gatePos - (mainRoom.h / 2))); }
          else { mainRoom.x = Math.max(0, 100 - mainRoom.w); mainRoom.y = Math.max(0, Math.min(100 - mainRoom.h, gatePos - (mainRoom.h / 2))); }
        } else {
          if (side === 'n') { mainRoom.x = position; mainRoom.y = 0; }
          else if (side === 's') { mainRoom.x = position; mainRoom.y = 100 - mainRoom.h; }
          else if (side === 'w') { mainRoom.x = 0; mainRoom.y = position; }
          else if (side === 'e') { mainRoom.x = 100 - mainRoom.w; mainRoom.y = position; }
        }
        newRooms.push(mainRoom);
        pushed = true;
      }
    } else if (type === 'garage') {
      if (!newRooms.some(r => r.type === 'garage')) {
        const gatePos = activeLevel.door?.position ?? 50;
        const gateSide = activeLevel.door?.side || 'n';
        if (gateSide === 'n' || gateSide === 's') {
          mainRoom.x = Math.max(0, Math.min(100 - mainRoom.w, gatePos - (mainRoom.w / 2)));
          mainRoom.y = gateSide === 'n' ? 0 : Math.max(0, 100 - mainRoom.h);
        } else {
          const origW = mainRoom.w;
          mainRoom.w = mainRoom.h;
          mainRoom.h = origW;
          mainRoom.x = gateSide === 'w' ? 0 : Math.max(0, 100 - mainRoom.w);
          mainRoom.y = Math.max(0, Math.min(100 - mainRoom.h, gatePos - (mainRoom.h / 2)));
        }
        newRooms.push(mainRoom);
        pushed = true;
      }
    } else if (type === 'cistern' || type === 'water_tank') {
      if (!newRooms.some(r => r.type === type)) {
        const companion = newRooms.find(r => r.type === (type === 'cistern' ? 'water_tank' : 'cistern'));
        if (companion) { mainRoom.x = Math.min(100 - mainRoom.w, companion.x + companion.w); mainRoom.y = companion.y; }
        newRooms.push(mainRoom);
        pushed = true;
      }
    } else if (type === 'livestock' || type === 'horse_stable') {
      const guard = newRooms.find(r => r.type === 'guard_house');
      if (guard) { mainRoom.x = guard.x; mainRoom.y = Math.min(100 - mainRoom.h, guard.y + guard.h + 2); }
      newRooms.push(mainRoom);
      pushed = true;
    } else if (type === 'porte_entree') {
      const neighbor = newRooms.find(r => r.type === 'fence_gate' || r.type === 'main_entrance');
      if (neighbor) {
        if (side === 'n' || side === 's') { mainRoom.x = Math.min(Math.max(0, neighbor.x + neighbor.w + 1), 100 - mainRoom.w); mainRoom.y = neighbor.y; }
        else { mainRoom.x = neighbor.x; mainRoom.y = Math.min(Math.max(0, neighbor.y + neighbor.h + 1), 100 - mainRoom.h); }
      } else {
        mainRoom.x = 45;
        mainRoom.y = side === 'n' ? 2 : (side === 's' ? 95 : 45);
      }
      newRooms.push(mainRoom);
      pushed = true;
      /* AUTO-ADD COULOIR 2x3 BEHIND THE ENTRANCE DOOR, INSIDE THE MASS */
      if (!newRooms.some(r => r.type === 'couloir')) {
        const cWm = (side === 'n' || side === 's') ? 2 : 3;
        const cHm = (side === 'n' || side === 's') ? 3 : 2;
        const cw = fenceW > 0 ? Math.min((cWm / fenceW) * 100, 80) : 10;
        const ch = fenceL > 0 ? Math.min((cHm / fenceL) * 100, 80) : 10;
        let cx = mainRoom.x;
        let cy = mainRoom.y;
        if (side === 'n') cy = Math.min(100 - ch, mainRoom.y + mainRoom.h + 1);
        else if (side === 's') cy = Math.max(0, mainRoom.y - ch - 1);
        else if (side === 'w') cx = Math.min(100 - cw, mainRoom.x + mainRoom.w + 1);
        else if (side === 'e') cx = Math.max(0, mainRoom.x - cw - 1);
        newRooms.push({ id: `room_${Date.now()}_couloir`, type: 'couloir', count: 1, dimensions: `${cWm}x${cHm}`, x: cx, y: cy, w: cw, h: ch });
      }
    } else if (type === 'guard_house') {
      if (!newRooms.some(r => r.type === 'guard_house')) {
        const entrance = newRooms.find(r => r.type === 'main_entrance');
        if (entrance) {
          if (side === 'n' || side === 's') { mainRoom.x = entrance.x + entrance.w + 1; mainRoom.y = entrance.y; }
          else { mainRoom.x = entrance.x; mainRoom.y = entrance.y + entrance.h + 1; }
        }
        newRooms.push(mainRoom);
        pushed = true;
      }
    } else {
      newRooms.push(mainRoom);
      if (type === 'pool') snapFarmPoolToResidence(newRooms);
      pushed = true;
    }
    if (pushed) {
      const finalRooms =
        config.type === 'residential' && GARDEN_ROOMS.includes(type)
          ? autoLayoutGardenInBackground(newRooms, fenceW, fenceL, activeLevel.offsets, activeLevel.door)
          : config.type === 'farm'
          ? autoLayoutFarmInBackground(newRooms, fenceW, fenceL, activeLevel.door)
          : newRooms;
      updateLevel({ rooms: finalRooms });
    }
  };

  const removeRoom = (index: number) => updateLevel({ rooms: activeLevel.rooms.filter((_, i) => i !== index) });
  const updateDoor = (field: 'side' | 'position', value: string | number) => {
    const currentSide = (activeLevel.door?.side || 'n') as 'n' | 's' | 'e' | 'w';
    const currentPos = activeLevel.door?.position ?? 50;

    const newSide = field === 'side' ? (value as 'n' | 's' | 'e' | 'w') : currentSide;
    const rawPos = field === 'position' ? (typeof value === 'number' ? value : parseInt(String(value))) : currentPos;
    const newPos = Math.max(10, Math.min(90, rawPos));

    let updatedRooms = [...activeLevel.rooms];

    const offN = parseFloat(activeLevel.offsets?.n || '0') || 0;
    const offS = parseFloat(activeLevel.offsets?.s || '0') || 0;
    const offE = parseFloat(activeLevel.offsets?.e || '0') || 0;
    const offW = parseFloat(activeLevel.offsets?.w || '0') || 0;

    const maxSetbackN = fenceL > 0 ? (offN / fenceL) * 100 : 20;
    const maxSetbackS = fenceL > 0 ? (offS / fenceL) * 100 : 20;
    const maxSetbackW = fenceW > 0 ? (offW / fenceW) * 100 : 20;
    const maxSetbackE = fenceW > 0 ? (offE / fenceW) * 100 : 20;

    // 1. Garage position synchronization: aligns with the unified side and position facing the gate
    const garageIndex = updatedRooms.findIndex(r => r.type === 'garage');
    if (garageIndex !== -1) {
      const garage = updatedRooms[garageIndex];
      let newGX = garage.x;
      let newGY = garage.y;
      if (newSide === 'n') {
        newGX = Math.max(0, Math.min(100 - garage.w, newPos - (garage.w / 2)));
        newGY = offN <= 0 ? 0 : Math.max(1, Math.min(Math.max(1, maxSetbackN - garage.h), 2));
      } else if (newSide === 's') {
        newGX = Math.max(0, Math.min(100 - garage.w, newPos - (garage.w / 2)));
        newGY = offS <= 0 ? Math.max(0, 100 - garage.h) : Math.min(99 - garage.h, Math.max(100 - maxSetbackS, 100 - garage.h - 2));
      } else if (newSide === 'w') {
        newGY = Math.max(0, Math.min(100 - garage.h, newPos - (garage.h / 2)));
        newGX = offW <= 0 ? 0 : Math.max(1, Math.min(Math.max(1, maxSetbackW - garage.w), 2));
      } else if (newSide === 'e') {
        newGY = Math.max(0, Math.min(100 - garage.h, newPos - (garage.h / 2)));
        newGX = offE <= 0 ? Math.max(0, 100 - garage.w) : Math.min(99 - garage.w, Math.max(100 - maxSetbackE, 100 - garage.w - 2));
      }
      updatedRooms[garageIndex] = { ...garage, x: newGX, y: newGY };
    }

    // 2. Fence Gate position synchronization: aligns on the outer wall on the same unified side
    const gateIndex = updatedRooms.findIndex(r => r.type === 'fence_gate');
    if (gateIndex !== -1) {
      const gate = updatedRooms[gateIndex];
      let newGateX = gate.x;
      let newGateY = gate.y;
      if (newSide === 'n') {
        newGateX = Math.max(0, Math.min(100 - gate.w, newPos - (gate.w / 2)));
        newGateY = 0;
      } else if (newSide === 's') {
        newGateX = Math.max(0, Math.min(100 - gate.w, newPos - (gate.w / 2)));
        newGateY = 100 - gate.h;
      } else if (newSide === 'w') {
        newGateX = 0;
        newGateY = Math.max(0, Math.min(100 - gate.h, newPos - (gate.h / 2)));
      } else if (newSide === 'e') {
        newGateX = 100 - gate.w;
        newGateY = Math.max(0, Math.min(100 - gate.h, newPos - (gate.h / 2)));
      }
      updatedRooms[gateIndex] = { ...gate, x: newGateX, y: newGateY };
    }

    const finalRooms =
      config.type === 'residential'
        ? autoLayoutGardenInBackground(updatedRooms, fenceW, fenceL, activeLevel.offsets, { side: newSide, position: newPos })
        : config.type === 'farm'
        ? autoLayoutFarmInBackground(updatedRooms, fenceW, fenceL, { side: newSide, position: newPos })
        : updatedRooms;

    updateLevel({
      door: { side: newSide, position: newPos },
      fenceGate: { side: newSide, position: newPos },
      rooms: finalRooms
    });
  };

  const fenceGatePos = activeLevel.door?.position ?? (activeLevel.fenceGate?.position ?? 30);
  const hasFenceGate = activeLevel.rooms.some(r => r.type === 'fence_gate');

  const updateFenceGatePosition = (newPos: number) => {
    updateDoor('position', newPos);
  };

  const setbackMetrics = computeMassAndSetbackMetrics(fenceW, fenceL, activeLevel.offsets);
  const top = config.type === 'farm' ? 0 : setbackMetrics.topPct;
  const bottom = config.type === 'farm' ? 0 : setbackMetrics.bottomPct;
  const left = config.type === 'farm' ? 0 : setbackMetrics.leftPct;
  const right = config.type === 'farm' ? 0 : setbackMetrics.rightPct;
  const blockWidth = config.type === 'farm' ? fenceW : setbackMetrics.blockW;
  const blockLength = config.type === 'farm' ? fenceL : setbackMetrics.blockL;
  const blockArea = blockWidth * blockLength;

  const handleMouseDown = (e: React.MouseEvent, roomId: string, type: 'move' | 'resize') => {
    e.stopPropagation();
    const room = activeLevel.rooms.find(r => r.id === roomId);
    if (!room) return;
    onInteractionStart?.();
    setActiveRoomId(roomId);
    setInteractionType(type);
    const isVoid = room.type === 'vide' && config.type !== 'farm';
    const vc = isVoid ? classifyStrictVoidGeometry(room, blockWidth, blockLength) : null;
    setDragStart({
      x: e.clientX,
      y: e.clientY,
      roomX: vc ? vc.xPct : room.x,
      roomY: vc ? vc.yPct : room.y,
      roomW: vc ? vc.wPct : room.w,
      roomH: vc ? vc.hPct : room.h,
    });
  };

  const handleTouchStart = (e: React.TouchEvent, roomId: string, type: 'move' | 'resize') => {
    e.stopPropagation();
    const touch = e.touches[0];
    if (!touch) return;
    const room = activeLevel.rooms.find(r => r.id === roomId);
    if (!room) return;
    onInteractionStart?.();
    setActiveRoomId(roomId);
    setInteractionType(type);
    const isVoid = room.type === 'vide' && config.type !== 'farm';
    const vc = isVoid ? classifyStrictVoidGeometry(room, blockWidth, blockLength) : null;
    setDragStart({
      x: touch.clientX,
      y: touch.clientY,
      roomX: vc ? vc.xPct : room.x,
      roomY: vc ? vc.yPct : room.y,
      roomW: vc ? vc.wPct : room.w,
      roomH: vc ? vc.hPct : room.h,
    });
  };

  const setVoidPositionPreset = (roomId: string, preset: ConstitutionalVoidId) => {
    const newRooms = activeLevel.rooms.map(r =>
      r.id === roomId ? snapVoidToPosition(r, preset, blockWidth, blockLength) : r
    );
    updateLevel({ rooms: newRooms });
  };

  const setVoidDimensionPreset = (roomId: string, presetDims: string) => {
    const newRooms = activeLevel.rooms.map(r => {
      if (r.id !== roomId) return r;
      const parts = normalizeNumericText(presetDims).split('x');
      const rw = Math.max(0.5, parseFloat(parts[0] || '4') || 4);
      const rl = Math.max(0.5, parseFloat(parts[1] || String(rw)) || rw);
      return preserveVoidPositionOnResize({ ...r, dimensions: presetDims }, rw, rl, blockWidth, blockLength);
    });
    updateLevel({ rooms: newRooms });
  };

  const handlePointerMoveCoords = (clientX: number, clientY: number) => {
    if (!activeRoomId || !interactionType || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const deltaX = ((clientX - dragStart.x) / rect.width) * 100;
    const deltaY = ((clientY - dragStart.y) / rect.height) * 100;
    const newRooms = activeLevel.rooms.map(room => {
      if (room.id !== activeRoomId) return room;
      const isVoid = room.type === 'vide' && config.type !== 'farm';
      const voidExact = isVoid ? classifyStrictVoidGeometry(room, blockWidth, blockLength) : null;
      const baseW = voidExact ? voidExact.wPct : room.w;
      const baseH = voidExact ? voidExact.hPct : room.h;
      let newX = room.x, newY = room.y, newW = baseW, newH = baseH;
      // Scale pointer movement for void inside building mass so finger/cursor tracks 1:1
      const massScaleX = (isVoid && blockWidth > 0 && fenceW > 0) ? (blockWidth / fenceW) : 1;
      const massScaleY = (isVoid && blockLength > 0 && fenceL > 0) ? (blockLength / fenceL) : 1;
      const effectiveDeltaX = deltaX / (massScaleX || 1);
      const effectiveDeltaY = deltaY / (massScaleY || 1);

      if (interactionType === 'move') {
        newX = Math.min(Math.max(0, dragStart.roomX + effectiveDeltaX), 100 - baseW);
        newY = Math.min(Math.max(0, dragStart.roomY + effectiveDeltaY), 100 - baseH);
        /* Gentle axis edge/center alignment snap (2.5%) for Void while preserving exact user screen coordinates */
        if (isVoid) {
          const snapTol = 2.5;
          const edgeX = [0, 50 - baseW / 2, 100 - baseW];
          const edgeY = [0, 50 - baseH / 2, 100 - baseH];
          for (const tx of edgeX) {
            if (Math.abs(newX - tx) <= snapTol) { newX = tx; break; }
          }
          for (const ty of edgeY) {
            if (Math.abs(newY - ty) <= snapTol) { newY = ty; break; }
          }
        }
      } else {
        const startW = isVoid ? baseW : dragStart.roomW;
        const startH = isVoid ? baseH : dragStart.roomH;
        const anchorX = isVoid ? Math.min(voidExact ? voidExact.xPct : room.x, 100 - 3) : room.x;
        const anchorY = isVoid ? Math.min(voidExact ? voidExact.yPct : room.y, 100 - 3) : room.y;
        newW = Math.min(Math.max(3, startW + effectiveDeltaX), 100 - anchorX);
        newH = Math.min(Math.max(3, startH + effectiveDeltaY), 100 - anchorY);
        newX = anchorX;
        newY = anchorY;
      }
      const refW = isVoid ? blockWidth : fenceW;
      const refH = isVoid ? blockLength : fenceL;
      const realW = (newW / 100) * refW;
      const realH = (newH / 100) * refH;
      if (room.id === activeRoomId && interactionType === 'move') {
        if (room.type === 'fence_gate') {
          const gateSide = activeLevel.door?.side || 'n';
          if (gateSide === 'n') newY = 0;
          else if (gateSide === 's') newY = 100 - newH;
          else if (gateSide === 'w') newX = 0;
          else if (gateSide === 'e') newX = 100 - newW;
        }
      }
      return {
        ...room,
        x: Math.round(newX * 10) / 10,
        y: Math.round(newY * 10) / 10,
        w: Math.round(newW * 10) / 10,
        h: Math.round(newH * 10) / 10,
        dimensions: interactionType === 'resize' ? `${Math.max(0.5, realW).toFixed(1)}x${Math.max(0.5, realH).toFixed(1)}` : room.dimensions
      };
    });

    const activeMovedRoom = newRooms.find(r => r.id === activeRoomId);
    const levelUpdates: Partial<Level> = { rooms: newRooms };
    if ((activeMovedRoom?.type === 'garage' || activeMovedRoom?.type === 'fence_gate') && interactionType === 'move') {
      const gateSide = activeLevel.door?.side || 'n';
      const isHorizontalEdge = gateSide === 'n' || gateSide === 's';
      const rawCenter = isHorizontalEdge
        ? activeMovedRoom.x + (activeMovedRoom.w / 2)
        : activeMovedRoom.y + (activeMovedRoom.h / 2);
      const syncGatePos = Math.round(Math.max(10, Math.min(90, rawCenter)));
      levelUpdates.door = { side: gateSide, position: syncGatePos };
      levelUpdates.fenceGate = { side: gateSide, position: syncGatePos };
      levelUpdates.rooms = autoLayoutGardenInBackground(newRooms, fenceW, fenceL, activeLevel.offsets, { side: gateSide, position: syncGatePos });
    }
    updateLevel(levelUpdates);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    handlePointerMoveCoords(e.clientX, e.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) handlePointerMoveCoords(touch.clientX, touch.clientY);
  };

  const handleMouseUp = () => { if (activeRoomId) onInteractionEnd?.(); setActiveRoomId(null); setInteractionType(null); };

  const calculateInstantConsumption = (items: any[], referenceValue: number) => {
    const nonTreeConsumed = items.reduce((sum, item) => {
      if (TREE_ROOM_TYPES.has(item.type)) return sum;
      if (item.type === 'vide' && config.type !== 'farm') return sum;
      const m = parseBasketItemMetrics(item);
      if (m.count === 0) return sum;
      if (m.width > 0 && m.length > 0) {
        return sum + m.totalArea;
      }
      return sum + ((item.w / 100) * fenceW * (item.h / 100) * fenceL * m.count);
    }, 0);
    const treesOccupiedConsumed = summarizeBasketItems(items).totalTreesOccupiedArea;
    const totalConsumed = nonTreeConsumed + treesOccupiedConsumed;
    return { used: totalConsumed.toFixed(1), left: Math.max(0, referenceValue - totalConsumed).toFixed(1), unit: "m²", usageRatio: referenceValue > 0 ? (totalConsumed / referenceValue) * 100 : 0 };
  };
  const getProjectDefinitions = (type: 'residential' | 'farm', areaTotal: number, width: number, length: number, offsets: any, roomsList: Room[] = []) => {
    const total = areaTotal;
    if (type === 'residential') {
      const sm = computeMassAndSetbackMetrics(width, length, offsets);
      const mass = Math.min(total, sm.blockArea);
      // Permanent residential-only rule: External Courtyard (فناء خارجي / vide) is excluded from built mass and counted directly inside Garden Area (مساحة الحديقة).
      const externalCourtyardRaw = roomsList.reduce((sum, r) => {
        if (r.type !== 'vide') return sum;
        const m = parseBasketItemMetrics(r);
        if (m.count <= 0) return sum;
        if (m.width > 0 && m.length > 0) return sum + m.totalArea;
        return sum + ((r.w / 100) * Math.max(1, sm.blockW) * (r.h / 100) * Math.max(1, sm.blockL) * m.count);
      }, 0);
      const externalCourtyardArea = Math.min(mass, externalCourtyardRaw);
      return {
        floorBarReference: Math.max(0, mass - externalCourtyardArea),
        gardenBarReference: Math.max(0, total - mass + externalCourtyardArea),
        externalCourtyardArea,
      };
    }
    return { floorBarReference: 0, farmBarReference: total, externalCourtyardArea: 0 };
  };
  const projectDefinitions = getProjectDefinitions(config.type, totalPlotArea, fenceW, fenceL, activeLevel.offsets, activeLevel.rooms);
  const residentialRooms = activeLevel.rooms.filter(r => RESIDENTIAL_ROOMS.includes(r.type));
  const gardenRooms = activeLevel.rooms.filter(r => GARDEN_ROOMS.includes(r.type));
  const farmRooms = activeLevel.rooms.filter(r => FARM_FACILITIES.includes(r.type));
  const getBarColor = (p: number) => {
    if (config.type === 'farm') return p >= 82 ? 'bg-red-500' : p >= 65 ? 'bg-orange-500' : 'bg-emerald-500';
    return p >= 90 ? 'bg-red-500' : p >= 80 ? 'bg-orange-500' : 'bg-emerald-500';
  };
  const residentialStats = calculateInstantConsumption(residentialRooms, projectDefinitions.floorBarReference);
  const gardenStats = calculateInstantConsumption(gardenRooms, projectDefinitions.gardenBarReference || 0);
  const farmBasketCounter = summarizeBasketItems(activeLevel.rooms);
  const farmStats = calculateInstantConsumption(
    farmRooms,
    projectDefinitions.farmBarReference || 0
  );
  // Keep full background farm basket counter evaluated silently without rendering visible counter badges in the control panel
  void farmBasketCounter;

  const activeConsumptionRatio = config.type === 'farm'
    ? Math.min(farmStats.usageRatio, 100)
    : Math.min(residentialStats.usageRatio, 100);
  const isConsumptionBarRed = config.type === 'farm'
    ? activeConsumptionRatio >= 82
    : activeConsumptionRatio >= 90;

  useEffect(() => {
    if (prevBarTypeRef.current !== config.type) {
      prevBarTypeRef.current = config.type;
      prevBarRedRef.current = false;
      setShowRedBarAlert(false);
    }
    if (isConsumptionBarRed && !prevBarRedRef.current) {
      setShowRedBarAlert(true);
    } else if (!isConsumptionBarRed && prevBarRedRef.current) {
      setShowRedBarAlert(false);
    }
    prevBarRedRef.current = isConsumptionBarRed;
  }, [isConsumptionBarRed, config.type]);

  const getDoorStyle = (): React.CSSProperties => {
    const { side, position } = activeLevel.door;
    const base: React.CSSProperties = { position: 'absolute', backgroundColor: '#f59e0b', zIndex: 35, boxShadow: '0 0 10px rgba(245, 158, 11, 0.6)' };
    switch (side) {
      case 'n': return { ...base, top: '-4px', left: `${position}%`, width: '16%', height: '7px', transform: 'translateX(-50%)' };
      case 's': return { ...base, bottom: '-4px', left: `${position}%`, width: '16%', height: '7px', transform: 'translateX(-50%)' };
      case 'e': return { ...base, right: '-4px', top: `${position}%`, width: '7px', height: '16%', transform: 'translateY(-50%)' };
      case 'w': return { ...base, left: '-4px', top: `${position}%`, width: '7px', height: '16%', transform: 'translateY(-50%)' };
      default: return base;
    }
  };

  const getFenceGateStripStyle = (): React.CSSProperties => {
    const { side, position } = activeLevel.door;
    const base: React.CSSProperties = { position: 'absolute', backgroundColor: '#f59e0b', zIndex: 35, boxShadow: '0 0 10px rgba(245, 158, 11, 0.7)' };
    switch (side) {
      case 'n': return { ...base, top: '-4px', left: `${position}%`, width: '16%', height: '7px', transform: 'translateX(-50%)' };
      case 's': return { ...base, bottom: '-4px', left: `${position}%`, width: '16%', height: '7px', transform: 'translateX(-50%)' };
      case 'e': return { ...base, right: '-4px', top: `${position}%`, width: '7px', height: '16%', transform: 'translateY(-50%)' };
      case 'w': return { ...base, left: '-4px', top: `${position}%`, width: '7px', height: '16%', transform: 'translateY(-50%)' };
      default: return base;
    }
  };

  const renderInteractiveRooms = (filterFn: (room: Room) => boolean) => activeLevel.rooms
    .filter(r => !GARDEN_ROOMS.includes(r.type)) // دستور معالجة سلة الحديقة في الخلفية: عدم ظهور عناصر أو أبعاد سلة الحديقة على مربع الإحداثيات
    .filter(filterFn)
    .map((room) => {
    const roomDef = ROOM_TYPES.find(r => r.id === room.type);
    const isVoid = room.type === 'vide' && config.type !== 'farm';
    const strictVoid = isVoid ? classifyStrictVoidGeometry(room, blockWidth, blockLength) : null;
    const voidInfo = isVoid ? getVoidPositionInfo(room, blockWidth, blockLength) : null;
    const dispX = strictVoid ? strictVoid.xPct : room.x;
    const dispY = strictVoid ? strictVoid.yPct : room.y;
    const dispW = strictVoid ? strictVoid.wPct : room.w;
    const dispH = strictVoid ? strictVoid.hPct : room.h;

    let voidBg: string | undefined = undefined;
    let voidShadow: string | undefined = undefined;
    const voidBorders: React.CSSProperties = {};

    if (isVoid && voidInfo) {
      if (voidInfo.kind === 'center') {
        voidBg = 'radial-gradient(circle, rgba(16,185,129,0.38) 0%, rgba(15,23,42,0.92) 100%)';
        voidBorders.border = '2px dashed rgba(56, 189, 248, 0.95)';
        voidShadow = '0 0 14px rgba(16, 185, 129, 0.35), inset 0 0 12px rgba(56, 189, 248, 0.25)';
      } else {
        voidBg = 'rgba(13, 40, 24, 0.95)';
        const glassWall = '2px solid rgba(56, 189, 248, 0.95)';
        const deletedWall = '1px dashed rgba(52, 211, 153, 0.35)';
        voidBorders.borderTop = voidInfo.deletedSides.includes('n') ? deletedWall : glassWall;
        voidBorders.borderBottom = voidInfo.deletedSides.includes('s') ? deletedWall : glassWall;
        voidBorders.borderLeft = voidInfo.deletedSides.includes('w') ? deletedWall : glassWall;
        voidBorders.borderRight = voidInfo.deletedSides.includes('e') ? deletedWall : glassWall;
        voidShadow = '0 0 12px rgba(56, 189, 248, 0.35)';
      }
    }

    return (
      <div key={room.id}
        className={`absolute flex flex-col items-center justify-center cursor-move transition-all group select-none ${hoveredRoomId === room.id ? 'z-50 ring-2 ring-amber-400' : ''}`}
        style={{
          left: `${dispX}%`,
          top: `${dispY}%`,
          width: `${dispW}%`,
          height: `${dispH}%`,
          zIndex: activeRoomId === room.id ? 45 : (isVoid ? 35 : 20),
          backgroundColor: isVoid ? undefined : (roomDef?.color.split(' ')[0] || '#3b82f6'),
          background: isVoid ? voidBg : undefined,
          border: isVoid ? undefined : 'none',
          ...voidBorders,
          boxShadow: isVoid ? voidShadow : undefined
        }}
        onMouseDown={(e) => handleMouseDown(e, room.id, 'move')}
        onTouchStart={(e) => handleTouchStart(e, room.id, 'move')}
        onClick={() => setActiveRoomId(room.id)}
        onMouseEnter={() => setHoveredRoomId(room.id)}
        onMouseLeave={() => setHoveredRoomId(null)}>
        
        {isVoid && voidInfo ? (
          <div className="flex flex-col items-center justify-center w-full h-full p-0.5 text-center pointer-events-none">
            <span className="text-[7px] xl:text-[8.5px] font-black text-amber-300 leading-none mb-0.5 truncate max-w-full">
              {voidInfo.kind === 'center' ? '🌿' : (voidInfo.kind === 'corner' ? '📐' : '🏛️')} {language === 'ar' ? 'فناء خارجي' : language === 'fr' ? 'Cour ext.' : 'Ext. Court.'}
            </span>
            <span className="text-[6px] xl:text-[8px] font-mono text-emerald-300 font-bold leading-none">
              {(room.count ?? 1) > 1 ? `×${room.count} | ` : ''}{room.dimensions} م
            </span>
            <span className="text-[5px] xl:text-[6.5px] font-mono text-sky-300/90 leading-none mt-0.5">
              X:{Math.round(dispX)}% Y:{Math.round(dispY)}%
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full p-0.5 pointer-events-none">
            {room.type === 'vide' && config.type === 'farm' && (
              <span className="text-[6.5px] xl:text-[8px] font-black text-amber-300 leading-none mb-0.5 truncate">
                {language === 'ar' ? '🚗 فراغ المزرعة' : '🚗 Farm Parking'}
              </span>
            )}
            <span className="text-[5.5px] xl:text-[7px] font-mono font-bold text-white/90 leading-tight">
              {room.dimensions} م
            </span>
          </div>
        )}

        <button className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-600 hover:bg-red-500 text-white rounded-none flex items-center justify-center text-[11px] font-black z-50 cursor-pointer shadow-md opacity-90 hover:opacity-100 transition-opacity"
          onClick={(e) => { e.stopPropagation(); removeRoom(activeLevel.rooms.findIndex(r => r.id === room.id)); }}>×</button>
        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-nwse-resize flex items-center justify-center opacity-80 hover:opacity-100 z-50"
          onMouseDown={(e) => handleMouseDown(e, room.id, 'resize')}
          onTouchStart={(e) => handleTouchStart(e, room.id, 'resize')}><Maximize2 className="w-2 h-2 text-white/70" /></div>

        {/* Quick Positioning Preset Buttons directly visible on Void in canvas and mobile */}
        {isVoid && (
          <div className={`absolute left-1/2 -translate-x-1/2 bg-slate-950/95 border border-sky-400/90 px-1 py-0.5 shadow-2xl flex items-center gap-0.5 z-50 pointer-events-auto whitespace-nowrap ${
            room.y <= 14 ? 'top-full mt-1' : '-top-7'
          }`}>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'corner_nw'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'corner_nw' ? 'bg-amber-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-slate-700 text-white'}`} title="فناء خارجي - ركن ش.غ (حرف L)">↖️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'edge_north'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'edge_north' ? 'bg-sky-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-sky-700 text-white'}`} title="فناء خارجي - ضلع شمالي (حرف U)">⬆️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'corner_ne'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'corner_ne' ? 'bg-amber-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-slate-700 text-white'}`} title="فناء خارجي - ركن ش.ش (حرف L)">↗️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'edge_west'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'edge_west' ? 'bg-sky-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-sky-700 text-white'}`} title="فناء خارجي - ضلع غربي (حرف U)">⬅️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'center'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'center' ? 'bg-emerald-500 text-black font-black ring-1 ring-white' : 'bg-emerald-900/80 hover:bg-emerald-600 text-white'}`} title="فناء خارجي - وسط الكتلة (زجاجي)">🌿</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'edge_east'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'edge_east' ? 'bg-sky-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-sky-700 text-white'}`} title="فناء خارجي - ضلع شرقي (حرف U)">➡️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'corner_sw'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'corner_sw' ? 'bg-amber-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-slate-700 text-white'}`} title="فناء خارجي - ركن ج.غ (حرف L)">↙️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'edge_south'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'edge_south' ? 'bg-sky-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-sky-700 text-white'}`} title="فناء خارجي - ضلع جنوبي (حرف U)">⬇️</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setVoidPositionPreset(room.id, 'corner_se'); }} className={`px-1 py-0.5 text-[7px] xl:text-[8px] font-bold rounded-none cursor-pointer ${voidInfo?.type === 'corner_se' ? 'bg-amber-500 text-black font-black ring-1 ring-white' : 'bg-slate-800 hover:bg-slate-700 text-white'}`} title="فناء خارجي - ركن ج.ش (حرف L)">↘️</button>
          </div>
        )}
      </div>
    );
  });

  return (
    <div className="w-full flex flex-col gap-1.5 xl:gap-5 pr-1 text-right" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <div className="w-full">
        <button onClick={() => { if (onSummaryOpen) onSummaryOpen(); else setLocalIsModalOpen(true); }}
          className="w-full py-2 sm:py-1.5 xl:py-3 bg-gradient-to-r from-amber-600 via-yellow-600 to-amber-700 hover:from-amber-500 hover:to-yellow-500 text-white font-black rounded-lg sm:rounded-none shadow-md flex items-center justify-center gap-1.5 xl:gap-2 transition-all active:scale-95 text-xs xl:text-xs min-h-[38px] xl:min-h-0 border border-amber-400/30 cursor-pointer"
          id="btn-view-project-summary">
          <FileText className="w-3.5 h-3.5 xl:w-3.5 xl:h-3.5 text-amber-200" />
          <span className="font-bold tracking-wide">{t('projectSummary')}</span>
        </button>
      </div>

      <FloorPlanModal isOpen={isFloorPlanModalOpen} onClose={() => setIsFloorPlanModalOpen(false)} rooms={activeLevel.rooms} style={config.style} config={config} onAnalyze={onAnalyze} options={options} setOption={setOption} />
      <ProjectSummaryModal isOpen={isModalOpen} onClose={() => { if (onSummaryClose) onSummaryClose(); setLocalIsModalOpen(false); }} config={config} activeLevel={activeLevel} onEdit={() => { if (onSummaryClose) onSummaryClose(); setLocalIsModalOpen(false); }} />

      <div className="flex flex-col gap-1.5 xl:gap-6">
        {sectionOrder.map((sectionId) => (
          <div key={sectionId}>
            {sectionId === 'project_type' && (
              <section className="bg-slate-900 border border-white/10 p-0.5 xl:p-1 flex gap-1">
                <button onClick={() => updateProjectType('residential')} className={`flex-1 py-0.5 xl:py-2 text-[9px] xl:text-[10px] font-bold ${config.type === 'residential' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><Home className="w-3 h-3" />{t('residential')}</button>
                <button onClick={() => updateProjectType('farm')} className={`flex-1 py-0.5 xl:py-2 text-[9px] xl:text-[10px] font-bold ${config.type === 'farm' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}><TreePine className="w-3 h-3" />{t('farm')}</button>
              </section>
            )}
            {sectionId === 'project_name' && (
              <section className="bg-slate-900 border border-white/10 p-1 xl:p-3 flex flex-col gap-0.5 xl:gap-2">
                <label className="text-[7px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 xl:gap-2"><Palette className="w-2.5 h-2.5 xl:w-3 xl:h-3 text-blue-500" />{t('projectName')}</label>
                <input type="text" placeholder={t('projectNamePlaceholder')} value={config.projectName || ''} onChange={(e) => updateProjectName(e.target.value)} className="w-full bg-slate-800 border border-white/10 px-2 py-0.5 xl:py-2 text-xs xl:text-base text-white outline-none h-6 xl:h-10" />
              </section>
            )}
            {sectionId === 'offsets_fence' && (
              <section className="bg-slate-900 border border-white/10 p-1.5 xl:p-8 min-h-0 xl:min-h-[180px]">
                <h3 className="text-[10px] xl:text-[13px] font-bold text-slate-400 uppercase tracking-widest mb-1 xl:mb-4 flex items-center gap-1.5 xl:gap-2"><Compass className="w-3 h-3 xl:w-4 xl:h-4 text-amber-500" />{config.type === 'farm' ? t('offsetsFarm') : t('offsetsResidential')}</h3>
                <div className="flex gap-1.5 xl:gap-4 mb-1 xl:mb-3">
                  <div className="flex-1 flex flex-col gap-0.5 xl:gap-1"><label className="text-[9px] xl:text-[13px] text-slate-500 font-bold">{t('fenceWidth')}</label><input type="text" value={config.fence.width} onChange={e => updateFence('width', e.target.value)} className="w-full bg-slate-800 border border-white/10 px-2 py-0.5 xl:py-2 text-xs xl:text-xl text-white outline-none h-6 xl:h-10" /></div>
                  <div className="flex-1 flex flex-col gap-0.5 xl:gap-1"><label className="text-[9px] xl:text-[13px] text-slate-500 font-bold">{t('fenceLength')}</label><input type="text" value={config.fence.length} onChange={e => updateFence('length', e.target.value)} className="w-full bg-slate-800 border border-white/10 px-2 py-0.5 xl:py-2 text-xs xl:text-xl text-white outline-none h-6 xl:h-10" /></div>
                </div>

                <div className="bg-black/40 border border-emerald-500/20 p-1 xl:p-4 relative">
                  <div className="flex justify-between items-center text-center">
                    <div className="flex flex-col"><span className="text-[7.5px] xl:text-[10px] text-slate-400">{t('totalArea')}</span><span className="text-xs xl:text-lg font-black text-white">m² {config.type === 'farm' ? farmMetrics.totalLimit.toFixed(1) : projectDefinitions.floorBarReference.toFixed(1)}</span></div>
                    <div className="flex flex-col"><span className="text-[7.5px] xl:text-[10px] text-slate-400">{t('consumedArea')}</span><span className="text-xs xl:text-lg font-black text-white">m² {config.type === 'farm' ? farmStats.used : residentialStats.used}</span></div>
                    <div className="flex flex-col"><span className="text-[7.5px] xl:text-[10px] text-emerald-400">{t('remainingArea')}</span><span className="text-xs xl:text-lg font-black text-emerald-400">m² {config.type === 'farm' ? farmStats.left : residentialStats.left}</span></div>
                  </div>
                </div>

                <div
                  className="w-full bg-[#1e293b] p-1 xl:p-4 mt-1 xl:mt-4 flex flex-col items-center justify-center select-none"
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleMouseUp}
                  onTouchCancel={handleMouseUp}
                >
                  <div
                    ref={containerRef}
                    className="relative w-full max-w-[210px] md:max-w-xs xl:max-w-md border-2 xl:border-4 border-slate-500"
                    style={{ aspectRatio: `${fenceW} / ${fenceL}` }}
                  >
                    <div className={`absolute -top-10 xl:-top-12 left-1/2 -translate-x-1/2 text-lg xl:text-2xl font-black cursor-pointer select-none z-50 ${activeLevel.door.side === 'n' ? 'text-amber-500 underline underline-offset-4 xl:underline-offset-8' : 'text-slate-600'}`} onClick={() => updateDoor('side', 'n')}>N</div>
                    <div className={`absolute -bottom-10 xl:-bottom-14 left-1/2 -translate-x-1/2 text-lg xl:text-2xl font-black cursor-pointer select-none z-50 ${activeLevel.door.side === 's' ? 'text-amber-500 underline underline-offset-4 xl:underline-offset-8' : 'text-slate-600'}`} onClick={() => updateDoor('side', 's')}>S</div>
                    <div className={`absolute top-1/2 -left-10 xl:-left-12 -translate-y-1/2 text-lg xl:text-2xl font-black cursor-pointer select-none z-50 ${activeLevel.door.side === 'w' ? 'text-amber-500 underline underline-offset-4 xl:underline-offset-8' : 'text-slate-600'}`} onClick={() => updateDoor('side', 'w')}>W</div>
                    <div className={`absolute top-1/2 -right-10 xl:-right-12 -translate-y-1/2 text-lg xl:text-2xl font-black cursor-pointer select-none z-50 ${activeLevel.door.side === 'e' ? 'text-amber-500 underline underline-offset-4 xl:underline-offset-8' : 'text-slate-600'}`} onClick={() => updateDoor('side', 'e')}>E</div>
                    {config.type === 'residential' && (
                      <>
                        <div className="absolute -top-6 xl:-top-7 left-1/2 -translate-x-1/2 z-50">
                          <input
                            type="text"
                            value={activeLevel.offsets.n}
                            onChange={e => updateOffset('n', e.target.value)}
                            className="w-9 h-4.5 xl:w-13 xl:h-8 bg-slate-900 border xl:border-2 border-blue-400 text-xs xl:text-xl font-bold text-center text-white outline-none shadow-lg focus:border-amber-400 focus:ring-1 xl:focus:ring-2 focus:ring-amber-500/40 cursor-text"
                            title="ارتداد الضلع الشمالي للسور (متر)"
                          />
                        </div>
                        <div className="absolute -bottom-8 xl:-bottom-10 left-1/2 -translate-x-1/2 z-50">
                          <input
                            type="text"
                            value={activeLevel.offsets.s}
                            onChange={e => updateOffset('s', e.target.value)}
                            className="w-9 h-4.5 xl:w-13 xl:h-8 bg-slate-900 border xl:border-2 border-blue-400 text-xs xl:text-xl font-bold text-center text-white outline-none shadow-lg focus:border-amber-400 focus:ring-1 xl:focus:ring-2 focus:ring-amber-500/40 cursor-text"
                            title="ارتداد الضلع الجنوبي للسور (متر)"
                          />
                        </div>
                        <div className="absolute top-1/2 -left-11 xl:-left-14 -translate-y-1/2 z-50">
                          <input
                            type="text"
                            value={activeLevel.offsets.w}
                            onChange={e => updateOffset('w', e.target.value)}
                            className="w-9 h-4.5 xl:w-13 xl:h-8 bg-slate-900 border xl:border-2 border-blue-400 text-xs xl:text-xl font-bold text-center text-white outline-none shadow-lg focus:border-amber-400 focus:ring-1 xl:focus:ring-2 focus:ring-amber-500/40 cursor-text"
                            title="ارتداد الضلع الغربي للسور (متر)"
                          />
                        </div>
                        <div className="absolute top-1/2 -right-11 xl:-right-14 -translate-y-1/2 z-50">
                          <input
                            type="text"
                            value={activeLevel.offsets.e}
                            onChange={e => updateOffset('e', e.target.value)}
                            className="w-9 h-4.5 xl:w-13 xl:h-8 bg-slate-900 border xl:border-2 border-blue-400 text-xs xl:text-xl font-bold text-center text-white outline-none shadow-lg focus:border-amber-400 focus:ring-1 xl:focus:ring-2 focus:ring-amber-500/40 cursor-text"
                            title="ارتداد الضلع الشرقي للسور (متر)"
                          />
                        </div>
                      </>
                    )}
                    <div
                      className={`absolute border-2 border-blue-500 transition-all ${
                        config.type === 'residential' && setbackMetrics.values.n <= 0 ? 'border-t-4 border-t-white' : ''
                      } ${
                        config.type === 'residential' && setbackMetrics.values.s <= 0 ? 'border-b-4 border-b-white' : ''
                      } ${
                        config.type === 'residential' && setbackMetrics.values.w <= 0 ? 'border-l-4 border-l-white' : ''
                      } ${
                        config.type === 'residential' && setbackMetrics.values.e <= 0 ? 'border-r-4 border-r-white' : ''
                      }`}
                      style={{
                        top: `${top}%`,
                        bottom: `${bottom}%`,
                        left: `${left}%`,
                        right: `${right}%`,
                        backgroundColor: getAmbientColor()
                      }}
                    >
                      <div className="absolute inset-0 flex items-center justify-center opacity-40 pointer-events-none">
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] xl:text-[12px] font-black text-blue-400 uppercase tracking-widest leading-none">
                            {config.type === 'farm' ? (language === 'ar' ? 'مساحة المزرعة' : 'Farm Area') : t('buildingMass')}
                          </span>
                          <span className="text-sm xl:text-xl font-black text-white">
                            {(config.type === 'farm' ? totalPlotArea : blockArea).toFixed(1)} m²
                          </span>
                        </div>
                      </div>
                      {/* شريط باب الكراج في ضلع الكتلة (سكني فقط) */}
                      {config.type !== 'farm' && (
                        <div style={getDoorStyle()} title={t('garageDoorOnMassEdge')}>
                          <div className={`absolute whitespace-nowrap px-1 py-0.5 xl:px-1.5 bg-amber-500 text-black text-[6.5px] xl:text-[7.5px] font-black shadow-md shadow-amber-500/30 flex items-center gap-0.5 xl:gap-1 border border-white/50 pointer-events-none select-none ${
                            activeLevel.door.side === 'n' ? '-top-3.5 xl:-top-4 left-1/2 -translate-x-1/2' :
                            activeLevel.door.side === 's' ? '-bottom-3.5 xl:-bottom-4 left-1/2 -translate-x-1/2' :
                            activeLevel.door.side === 'w' ? '-left-11 xl:-left-14 top-1/2 -translate-y-1/2' :
                            '-right-11 xl:-right-14 top-1/2 -translate-y-1/2'
                          }`}>
                            <span>🚗</span>
                            <span>{t('garageDoor')}</span>
                            <span className="font-mono text-[6px] xl:text-[7px] bg-black/40 text-amber-300 px-0.5 rounded">{activeLevel.door.position}%</span>
                          </div>
                        </div>
                      )}
                      {/* إظهار الفناء الخارجي (سكني) وفراغ المزرعة (مزرعة) فقط في مربع الإحداثيات وإخفاء باقي عناصر السلة */}
                      {renderInteractiveRooms(r => r.type === 'vide')}
                    </div>

                    {/* شريط باب السور / المدخل الرئيسي على السور الخارجي */}
                    <div
                      style={getFenceGateStripStyle()}
                      className="border border-amber-600 shadow-md shadow-amber-500/50 cursor-pointer pointer-events-auto z-35"
                      title={`${t('fenceGateStrip')} (${activeLevel.door.position}%)`}
                    />
                  </div>
                </div>

                {/* الخانة الموحدة: موقع الباب الرئيسي */}
                <div className="mt-1.5 xl:mt-4 p-1 xl:p-3 bg-black/40 border border-amber-500/30 rounded-none shadow-md shadow-amber-500/10">
                  <div className="flex items-center justify-between mb-1 xl:mb-2">
                    <div className="flex items-center gap-1 xl:gap-1.5">
                      <span className="w-1.5 h-1.5 xl:w-2.5 xl:h-2.5 bg-amber-500 rounded-none inline-block shadow-sm shadow-amber-500/40"></span>
                      <span className="text-[8.5px] xl:text-[10px] font-bold text-amber-500 uppercase tracking-widest">{t('mainDoorLocation')}</span>
                    </div>
                    <span className="text-[8px] xl:text-[10px] font-mono text-amber-400 font-bold uppercase">{t(activeLevel.door.side as any)} ({activeLevel.door.position}%)</span>
                  </div>

                  {/* أزرار تحديد الاتجاه الموحد للشريطين معاً (N, S, E, W) */}
                  <div className="flex gap-1 mb-1 xl:mb-2.5">
                    {(['n', 's', 'e', 'w'] as const).map(dir => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => updateDoor('side', dir)}
                        className={`flex-1 py-0.5 xl:py-1.5 text-[8.5px] xl:text-[10px] font-black uppercase transition-all ${
                          activeLevel.door.side === dir
                            ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/25 ring-1 ring-amber-400 font-black'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {t(dir as any)} {activeLevel.door.side === dir && '✓'}
                      </button>
                    ))}
                  </div>

                  {/* منزلق الموضع المتزامن للشريطين معاً */}
                  <div className="flex items-center gap-1.5 xl:gap-3">
                    <span className="text-[7.5px] xl:text-[9px] text-slate-400 font-bold">10%</span>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={activeLevel.door.position}
                      onChange={(e) => updateDoor('position', parseInt(e.target.value))}
                      className="w-full h-1 xl:h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                    <span className="text-[7.5px] xl:text-[9px] text-slate-400 font-bold">90%</span>
                  </div>

                  {/* تفاصيل المزامنة الموحدة */}
                  <div className="mt-1 xl:mt-2.5 pt-1 xl:pt-2 border-t border-white/5 flex flex-col gap-0.5 xl:gap-1.5 text-[7px] xl:text-[8px] text-slate-400">
                    {config.type !== 'farm' ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-amber-400 font-bold flex items-center gap-1">
                            <span>🚗</span>
                            <span>{t('massEdgeGarageDoor')}</span>
                          </span>
                          <span className="text-amber-400 font-bold flex items-center gap-1">
                            <span>🚪</span>
                            <span>{t('fenceStripGate')}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[6.5px] xl:text-[7.5px] text-slate-400">
                          <span className="text-emerald-400 font-semibold">
                            ✓ {t('synchronizedAlignment')} ({t(activeLevel.door.side as any)} - {activeLevel.door.position}%)
                          </span>
                          {activeLevel.rooms.some(r => r.type === 'garage') ? (
                            <span className="text-emerald-400 font-bold">{t('garageInBasket')}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addRoom('garage')}
                              className="text-amber-400 hover:text-amber-300 underline font-bold"
                            >
                              + {t('addGarageToBasket')}
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between text-[6.5px] xl:text-[7.5px] text-slate-400">
                        <span className="text-emerald-400 font-semibold">
                          ✓ {language === 'ar' ? 'المدخل الرئيسي للمزرعة' : 'Farm Main Entrance'} ({t(activeLevel.door.side as any)} - {activeLevel.door.position}%)
                        </span>
                        {activeLevel.rooms.some(r => r.type === 'vide') ? (
                          <span className="text-amber-400 font-bold">
                            {language === 'ar' ? '🚗 فراغ المزرعة مضاف أمام المدخل' : '🚗 Farm Void Parking Active'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addRoom('vide')}
                            className="text-amber-400 hover:text-amber-300 underline font-bold"
                          >
                            + {language === 'ar' ? 'أضف فراغ المزرعة (مركن سيارات)' : 'Add Farm Void Parking'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
            {sectionId === 'building_basket' && config.type !== 'farm' && (
              <section className="bg-slate-900 border border-white/10 py-1 px-1.5 xl:py-3 xl:px-5">
                <button onClick={() => setShowBuildingBasket(!showBuildingBasket)} className="w-full text-[10px] xl:text-sm font-bold text-slate-400 uppercase flex items-center justify-between mb-1 xl:mb-4">
                  <div className="flex items-center gap-1 xl:gap-2"><ShoppingBasket className="w-3.5 h-3.5 xl:w-6 xl:h-6 text-blue-500" /><span>{t('defineNeeds')}</span></div>
                  {showBuildingBasket ? <ChevronUp className="w-3.5 h-3.5 xl:w-6 xl:h-6" /> : <ChevronDown className="w-3.5 h-3.5 xl:w-6 xl:h-6" />}
                </button>
                <AnimatePresence>
                  {showBuildingBasket && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="mb-1 xl:mb-2 p-1 xl:p-2 bg-slate-800/80 border border-emerald-500/20 rounded-none">
                        <div className="flex justify-between items-center mb-0.5 xl:mb-2">
                          <div className="flex flex-col"><span className="text-[7.5px] xl:text-[10px] font-black text-emerald-400 uppercase tracking-widest">{t('remainingArea')}</span><span className="text-sm xl:text-2xl font-black text-emerald-400">m² {residentialStats.left}</span></div>
                          <div className="text-right flex flex-col"><span className="text-[7.5px] xl:text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('totalArea')}</span><span className="text-sm xl:text-2xl font-black text-white">m² {projectDefinitions.floorBarReference.toFixed(1)}</span></div>
                        </div>
                        <div className="h-0.5 xl:h-1 bg-slate-800 rounded-full overflow-hidden mb-1 xl:mb-2">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(residentialStats.usageRatio, 100).toFixed(0)}%` }} className={`h-full ${getBarColor(Math.min(residentialStats.usageRatio, 100))}`} />
                        </div>
                        {projectDefinitions.externalCourtyardArea > 0 && (
                          <div className="text-[7px] xl:text-[9px] text-emerald-400 font-bold">
                            {language === 'ar'
                              ? `تم خصم فناء خارجي (${projectDefinitions.externalCourtyardArea.toFixed(1)} م²) من الكتلة وإضافته لمساحة الحديقة`
                              : language === 'fr'
                              ? `Cour extérieure (${projectDefinitions.externalCourtyardArea.toFixed(1)} m²) déduite du bloc et ajoutée au jardin`
                              : `External Courtyard (${projectDefinitions.externalCourtyardArea.toFixed(1)} m²) deducted from mass & added to garden`}
                          </div>
                        )}
                        <div className="mt-1 pt-1 border-t border-white/10 flex items-center justify-between text-[7px] xl:text-[8.5px] font-bold text-sky-300">
                          <span>
                            {language === 'ar'
                              ? 'قفل العدد: العدد في السلة = العدد في المسقط'
                              : language === 'fr'
                              ? 'Verrou: Nombre panier = Nombre plan'
                              : 'Count Lock: Basket = Floor Plan'}
                          </span>
                          <span className="font-mono text-amber-300">
                            {buildBasketCountLockTable(activeLevel.rooms).totalUnits} {language === 'ar' ? 'وحدة' : 'units'}
                          </span>
                        </div>
                      </div>
                      <AnimatePresence>
                        {showRedBarAlert && config.type !== 'farm' && (
                          <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            role="status"
                            aria-live="polite"
                            dir={language === 'ar' ? 'rtl' : 'ltr'}
                            className="soft-area-alert mb-1.5 xl:mb-2 w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#1e1418]/95 border border-red-400/35 shadow-sm text-slate-100"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            <p className={`flex-1 text-[10.5px] xl:text-xs font-bold leading-snug text-slate-100 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                              {language === 'ar'
                                ? 'المساحة الباقية مخصصة للجدران والتنقل'
                                : language === 'fr'
                                  ? 'L’espace restant est réservé aux murs et à la circulation.'
                                  : 'The remaining space is reserved for walls and circulation.'}
                            </p>
                            <span className="shrink-0 text-[9.5px] font-mono font-bold text-red-300 bg-red-500/15 border border-red-400/25 px-1.5 py-0.5 rounded">
                              {activeConsumptionRatio.toFixed(0)}%
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowRedBarAlert(false)}
                              aria-label={t('close')}
                              className="shrink-0 p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {activeLevel.rooms.filter(r => RESIDENTIAL_ROOMS.includes(r.type)).map((room) => {
                        const realIdx = activeLevel.rooms.findIndex(ar => ar.id === room.id);
                        const roomType = ROOM_TYPES.find(rt => rt.id === room.type);
                        const isVoidRoom = room.type === 'vide' && config.type !== 'farm';
                        const voidInfo = isVoidRoom ? getVoidPositionInfo(room, blockWidth, blockLength) : null;
                        const dims = normalizeNumericText(room.dimensions || '4x4').split('x');
                        const wVal = dims[0] ?? '';
                        const hVal = dims.length > 1 ? dims[1] : (dims[0] ?? '');
                        return (
                          <React.Fragment key={room.id}>
                            <div className="basket-item-row flex items-center gap-1 xl:gap-2 bg-slate-900 border border-white/5 p-0.5 xl:p-1 group mb-0.5 xl:mb-1.5">
                              <button onClick={() => removeRoom(realIdx)} className="w-4 h-4 xl:w-5 xl:h-[32px] flex items-center justify-center bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"><Trash2 className="w-2 h-2 xl:w-2.5 xl:h-2.5" /></button>
                              <div className="flex items-center gap-0.5 xl:gap-1 bg-slate-900 border border-white/10 px-0.5 xl:px-2 h-4 xl:h-[32px]">
                                <input type="text" inputMode="decimal" value={wVal} onChange={(e) => updateRoomDimPart(realIdx, 'w', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-6 xl:w-9 bg-transparent text-[9px] xl:text-[11px] font-bold text-white text-center outline-none" title="العرض (متر)" />
                                <span className="text-[9px] xl:text-[11px] text-slate-600">x</span>
                                <input type="text" inputMode="decimal" value={hVal} onChange={(e) => updateRoomDimPart(realIdx, 'h', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-6 xl:w-9 bg-transparent text-[9px] xl:text-[11px] font-bold text-white text-center outline-none" title="الطول (متر)" />
                              </div>
                              <input type="text" inputMode="numeric" value={room.count === 0 ? '' : String(room.count ?? 1)} onChange={(e) => updateRoom(realIdx, 'count', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-9 xl:w-12 h-4 xl:h-[32px] bg-slate-900 border border-white/10 text-[9px] xl:text-[11px] font-bold text-white text-center outline-none" title={t('count')} />
                              <div className="flex-[2] flex items-center justify-between bg-slate-900 border border-white/10 px-1 xl:px-2 h-4 xl:h-[32px] relative overflow-hidden">
                                <div className="flex flex-col max-w-[90%] overflow-hidden select-none" title={isVoidRoom && voidInfo ? voidInfo.descriptionAr : (getRoomExtraDetails(room.type, room.dimensions) || t(room.type))}>
                                  <span className={`text-[8px] xl:text-[10px] font-black leading-tight truncate ${isVoidRoom ? 'text-amber-300' : 'text-white'}`}>
                                    {isVoidRoom && voidInfo ? voidInfo.badge : t(room.type)}
                                  </span>
                                  {isVoidRoom && voidInfo ? (
                                    <span className="text-[6.5px] xl:text-[8px] text-emerald-400 font-bold truncate leading-tight">{voidInfo.labelAr}</span>
                                  ) : (
                                    getRoomExtraDetails(room.type, room.dimensions) && (<span className="text-[6.5px] xl:text-[8px] text-emerald-400 font-bold truncate leading-tight">{getRoomExtraDetails(room.type, room.dimensions)}</span>)
                                  )}
                                </div>
                                <div className={`absolute right-0 top-0 bottom-0 w-0.5 ${roomType?.color || 'bg-slate-500'}`} />
                              </div>
                            </div>

                          </React.Fragment>
                        );
                      })}
                      <div className="grid grid-cols-2 gap-1 xl:gap-3">
                        {ROOM_TYPES.filter(tp => (config.type === 'residential' ? RESIDENTIAL_ROOMS : FARM_ROOMS).includes(tp.id)).map(type => (
                          <button key={type.id} onClick={() => addRoom(type.id)} className="px-1.5 py-1 xl:px-4 xl:py-4 bg-white/5 border border-white/5 text-[10px] xl:text-sm font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all flex items-center gap-1 xl:gap-3">
                            <div className={`w-2 h-2 xl:w-3 xl:h-3 ${type.color} shrink-0`} />
                            <span className="truncate">{type.id === 'vide' ? (config.type === 'farm' ? (language === 'ar' ? 'مركن سيارات' : t('parkingLot')) : t('vide')) : t(type.id)}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            )}
            {sectionId === 'garden_basket' && (
              <section className="bg-slate-900 border border-white/10 py-1 px-1.5 xl:py-1.5 xl:px-5">
                <button onClick={() => setShowGardenBasket(!showGardenBasket)} className="w-full text-[10px] xl:text-sm font-bold text-slate-400 uppercase flex items-center justify-between mb-1 xl:mb-3">
                  <div className="flex items-center gap-1 xl:gap-3"><TreePine className="w-3.5 h-3.5 xl:w-6 xl:h-6 text-emerald-500" /><span>{config.type === 'farm' ? t('customizeFarm') : t('customizeGarden')}</span></div>
                  {showGardenBasket ? <ChevronUp className="w-3.5 h-3.5 xl:w-6 xl:h-6" /> : <ChevronDown className="w-3.5 h-3.5 xl:w-6 xl:h-6" />}
                </button>
                <AnimatePresence>
                  {showGardenBasket && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="mb-1 p-1 xl:mb-4 xl:p-4 bg-emerald-900/20 border border-emerald-500/20 rounded-none">
                        <div className="flex justify-between items-start mb-1 xl:mb-3">
                          <div className="flex flex-col"><span className="text-[7.5px] xl:text-[10px] font-black text-emerald-400 uppercase tracking-widest">{t('remainingArea')}</span><span className="text-sm xl:text-xl font-black text-emerald-400">m² {config.type === 'farm' ? farmStats.left : gardenStats.left}</span></div>
                          <div className="text-right flex flex-col"><span className="text-[7.5px] xl:text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('totalArea')}</span><span className="text-sm xl:text-xl font-black text-white">m² {config.type === 'farm' ? projectDefinitions.farmBarReference.toFixed(1) : projectDefinitions.gardenBarReference.toFixed(1)}</span></div>
                        </div>
                        <div className="h-0.5 xl:h-1 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(config.type === 'farm' ? farmStats.usageRatio : gardenStats.usageRatio, 100).toFixed(0)}%` }} className={`h-full ${getBarColor(Math.min(config.type === 'farm' ? farmStats.usageRatio : gardenStats.usageRatio, 100))}`} />
                        </div>
                        {config.type === 'residential' && projectDefinitions.externalCourtyardArea > 0 && (
                          <div className="mt-1 text-[7px] xl:text-[9px] text-emerald-300 font-bold">
                            {language === 'ar'
                              ? `يشمل مساحة فناء خارجي (+${projectDefinitions.externalCourtyardArea.toFixed(1)} م²)`
                              : language === 'fr'
                              ? `Inclut la cour extérieure (+${projectDefinitions.externalCourtyardArea.toFixed(1)} m²)`
                              : `Includes External Courtyard (+${projectDefinitions.externalCourtyardArea.toFixed(1)} m²)`}
                          </div>
                        )}
                      </div>
                      <AnimatePresence>
                        {showRedBarAlert && config.type === 'farm' && (
                          <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            role="status"
                            aria-live="polite"
                            dir={language === 'ar' ? 'rtl' : 'ltr'}
                            className="soft-area-alert mb-1.5 xl:mb-3 w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#1e1418]/95 border border-red-400/35 shadow-sm text-slate-100"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            <p className={`flex-1 text-[10.5px] xl:text-xs font-bold leading-snug text-slate-100 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                              {language === 'ar'
                                ? 'المساحة مخصصة للطرق والممرات'
                                : language === 'fr'
                                  ? 'L’espace est réservé aux routes et aux allées.'
                                  : 'The space is reserved for roads and walkways.'}
                            </p>
                            <span className="shrink-0 text-[9.5px] font-mono font-bold text-red-300 bg-red-500/15 border border-red-400/25 px-1.5 py-0.5 rounded">
                              {activeConsumptionRatio.toFixed(0)}%
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowRedBarAlert(false)}
                              aria-label={t('close')}
                              className="shrink-0 p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <div className="space-y-0.5 xl:space-y-2 mb-1 xl:mb-4">
                        {activeLevel.rooms.filter(r => (config.type === 'farm' ? FARM_FACILITIES : GARDEN_ROOMS).includes(r.type)).map((room) => {
                          const realIdx = activeLevel.rooms.findIndex(ar => ar.id === room.id);
                          const dims = normalizeNumericText(room.dimensions || '4x4').split('x');
                          const wVal = dims[0] ?? '';
                          const hVal = dims.length > 1 ? dims[1] : (dims[0] ?? '');
                          const allowHeightEdit = EDITABLE_HEIGHT_TYPES.has(room.type);
                          const fallbackH = getDefaultItemHeight(room.type) ?? 4;
                          const depthVal = allowHeightEdit ? (dims.length > 2 ? dims[2] : String(fallbackH)) : '';
                          const roomType = ROOM_TYPES.find(rt => rt.id === room.type);
                          return (
                            <div key={room.id} className="basket-item-row flex items-center gap-1 xl:gap-3 bg-slate-800/50 border border-white/5 p-0.5 xl:p-2 group">
                              <button onClick={() => removeRoom(realIdx)} className="w-4 h-4 xl:w-6 xl:h-6 flex items-center justify-center bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors"><Trash2 className="w-2 h-2 xl:w-3 xl:h-3" /></button>
                              <div className="flex items-center gap-0.5 xl:gap-1 bg-slate-900 border border-white/10 px-0.5 xl:px-2 h-4 xl:h-[32px]">
                                <input type="text" inputMode="decimal" value={wVal} onChange={(e) => updateRoomDimPart(realIdx, 'w', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-6 xl:w-9 bg-transparent text-[9px] xl:text-[11px] font-bold text-white text-center outline-none" title="العرض (متر)" />
                                <span className="text-[9px] xl:text-[11px] text-slate-600">x</span>
                                <input type="text" inputMode="decimal" value={hVal} onChange={(e) => updateRoomDimPart(realIdx, 'h', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-6 xl:w-9 bg-transparent text-[9px] xl:text-[11px] font-bold text-white text-center outline-none" title="الطول (متر)" />
                                {allowHeightEdit && (
                                  <>
                                    <span className="text-[9px] xl:text-[11px] text-emerald-500 font-bold" title="الارتفاع">x</span>
                                    <input type="text" inputMode="decimal" value={depthVal} onChange={(e) => updateRoomDimPart(realIdx, 'depth', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-6 xl:w-9 bg-transparent text-[9px] xl:text-[11px] font-bold text-emerald-400 text-center outline-none" title="الارتفاع (متر)" />
                                    <span className="text-[6.5px] xl:text-[8px] text-emerald-500 font-mono">ع</span>
                                  </>
                                )}
                              </div>
                              <input type="text" inputMode="numeric" value={room.count === 0 ? '' : String(room.count ?? 1)} onChange={(e) => updateRoom(realIdx, 'count', e.target.value)} onBlur={() => finalizeRoomOnBlur(realIdx)} className="w-10 xl:w-14 h-4 xl:h-[32px] bg-slate-900 border border-white/10 text-[9px] xl:text-[11px] font-bold text-white text-center outline-none" title={t('count')} />
                              <div className="flex-[2] flex items-center justify-between bg-slate-900 border border-white/10 px-1 xl:px-2 h-4 xl:h-[32px] relative overflow-hidden">
                                <div className="flex flex-col max-w-[90%] overflow-hidden select-none">
                                  <span className="text-[8px] xl:text-[10px] font-black text-white leading-tight truncate">{room.type === 'vide' && config.type === 'farm' ? (language === 'ar' ? 'فراغ المزرعة (مركن سيارات)' : language === 'fr' ? 'Vide Ferme (Parking)' : 'Farm Void (Parking)') : t(room.type)}</span>
                                  {(room.type === 'vide' && config.type === 'farm') ? (
                                    <span className="text-[6.5px] xl:text-[8px] text-amber-400 font-bold truncate leading-tight">
                                      {language === 'ar' ? 'مركن سيارات أمام المدخل الرئيسي — ينتقص من المساحة الكلية' : 'Parking in front of main entrance — deducted from total area'}
                                    </span>
                                  ) : (
                                    getRoomExtraDetails(room.type, room.dimensions) && (<span className="text-[6.5px] xl:text-[8px] text-emerald-400 font-bold truncate leading-tight animate-pulse">{getRoomExtraDetails(room.type, room.dimensions)}</span>)
                                  )}
                                </div>
                                <div className={`absolute right-0 top-0 bottom-0 w-0.5 ${roomType?.color || 'bg-slate-500'}`} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="grid grid-cols-2 gap-1 xl:gap-1.5">
                        {ROOM_TYPES.filter(type => (config.type === 'farm' ? FARM_FACILITIES : GARDEN_ROOMS).includes(type.id)).map(type => (
                          <button key={type.id} onClick={() => addRoom(type.id)} className="px-1 py-0.5 xl:px-2 xl:py-2 bg-white/5 border border-white/5 text-[10px] xl:text-sm font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all flex items-center gap-1 xl:gap-2">
                            <div className={`w-1.5 h-1.5 ${type.color} shrink-0`} />
                            <span className="truncate">{type.id === 'vide' ? (config.type === 'farm' ? (language === 'ar' ? 'فراغ المزرعة' : language === 'fr' ? 'Vide Ferme' : 'Farm Void') : t('vide')) : t(type.id)}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            )}
            {sectionId === 'architectural_style' && (
              <section className="bg-slate-900/50 border border-white/10 p-1.5 xl:p-5 rounded-none">
                <h3 className="text-[8px] xl:text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1 xl:mb-4 flex items-center gap-1 xl:gap-2"><Palette className="w-2 h-2 xl:w-3 xl:h-3 text-purple-500" />{t('style')}</h3>
                <div className="grid grid-cols-2 gap-1 xl:gap-3">
                  {PROJECT_STYLES.map(style => (
                    <button key={style.id} onClick={() => updateStyle(style.id)}
                      className={`relative group flex flex-col items-center justify-center py-0.5 px-1 xl:py-2 xl:px-3 transition-all duration-300 border min-h-[30px] xl:min-h-[60px] ${config.style === style.id ? `${style.borderColor} bg-white/5` : 'border-white/5 bg-transparent opacity-60 grayscale hover:grayscale-0 hover:opacity-100'}`}>
                      <div className={`absolute top-0 right-0 w-full h-0.5 xl:h-1 opacity-20 ${style.accent}`} />
                      <span className="text-xs xl:text-[19px] mb-0">{style.icon}</span>
                      <span className="text-[8px] xl:text-[12px] font-black uppercase tracking-widest text-white">{t(style.id)}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            {sectionId === 'save_project' && config.savedBaskets && config.savedBaskets.length > 0 && (
              <section className="bg-slate-900/50 border border-white/10 py-1.5 px-1.5 xl:py-6 xl:px-5 min-h-0 xl:min-h-[120px]">
                <div className="space-y-1 max-h-[75px] xl:max-h-[150px] overflow-y-auto">
                  {config.savedBaskets.map((basket: any) => (
                    <div key={basket.id} className="flex items-center gap-1 bg-slate-800/50 border border-white/5 p-1">
                      <span className="flex-1 text-[8.5px] font-bold text-slate-300 truncate">{basket.name}</span>
                      <button onClick={() => loadProject(basket.id)} className="p-0.5 text-emerald-400">L</button>
                      <button onClick={() => deleteProject(basket.id)} className="p-0.5 text-red-400">D</button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectConfiguration;
