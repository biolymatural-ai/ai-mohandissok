import { RenderStyle } from './types';

export const ARCHITECTURAL_STYLES = [
  {
    id: RenderStyle.NEOCLASSIC,
    icon: '🏛️',
    name: 'neo_classic',
    desc: 'neo_classicDesc',
    color: 'from-blue-500/20 to-cyan-500/20',
    borderColor: 'border-cyan-500/40',
    activeBg: 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-cyan-900/30',
    accent: 'bg-cyan-500',
    badge: 'كلاسيكي حديث',
    badgeEn: 'Neo-Classic',
    badgeFr: 'Néo-Classique'
  },
  {
    id: RenderStyle.CAMPAGNE,
    icon: '🏡',
    name: 'campagne',
    desc: 'campagneDesc',
    color: 'from-purple-500/20 to-indigo-500/20',
    borderColor: 'border-indigo-500/40',
    activeBg: 'bg-indigo-500/20 border-indigo-400 text-indigo-200 shadow-indigo-900/30',
    accent: 'bg-indigo-500',
    badge: 'طراز ريفي',
    badgeEn: 'Rustic Country',
    badgeFr: 'Style Campagne'
  },
  {
    id: RenderStyle.SAHRAOUI,
    icon: '🏜️',
    name: 'sahraoui',
    desc: 'sahraouiDesc',
    color: 'from-orange-500/20 to-amber-500/20',
    borderColor: 'border-amber-500/40',
    activeBg: 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-amber-900/30',
    accent: 'bg-amber-500',
    badge: 'طابع صحراوي',
    badgeEn: 'Desert Vernacular',
    badgeFr: 'Style Saharien'
  },
  {
    id: RenderStyle.MODERNE,
    icon: '💎',
    name: 'moderne',
    desc: 'moderneDesc',
    color: 'from-emerald-500/20 to-teal-500/20',
    borderColor: 'border-teal-500/40',
    activeBg: 'bg-teal-500/20 border-teal-400 text-teal-200 shadow-teal-900/30',
    accent: 'bg-teal-500',
    badge: 'عصري حديث',
    badgeEn: 'Modern Minimalist',
    badgeFr: 'Moderne Épuré'
  }
];

export const STYLES_CONFIG = ARCHITECTURAL_STYLES;

export const LIGHTING_CONFIG = [
  {
    id: 'natural',
    icon: '☀️',
    name: 'natural',
    desc: 'natural_desc',
    badge: 'نهاري صافٍ',
    badgeEn: 'Daylight',
    badgeFr: 'Jour Clair',
    color: 'from-amber-500/20 to-yellow-500/20',
    borderColor: 'border-yellow-500/40',
    activeBg: 'bg-yellow-500/20 border-yellow-400 text-yellow-200 shadow-yellow-900/30',
    accent: 'bg-yellow-500',
    pbrPrompt: 'realistic direct natural midday sunlight, accurate sun angle, crisp soft-edged ground shadows, physically accurate bounced sky illumination, balanced color temperature (5500K)'
  },
  {
    id: 'studio',
    icon: '💡',
    name: 'studio',
    desc: 'studio_desc',
    badge: 'توزيع متوازن',
    badgeEn: 'Balanced',
    badgeFr: 'Équilibré',
    color: 'from-blue-500/20 to-cyan-500/20',
    borderColor: 'border-cyan-500/40',
    activeBg: 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-cyan-900/30',
    accent: 'bg-cyan-500',
    pbrPrompt: 'pristine balanced architectural studio lighting, diffused soft ambient bounce light, fill light eliminating harsh black shadows, clean high-key illumination highlighting architectural forms'
  },
  {
    id: 'dramatic',
    icon: '⚡',
    name: 'dramatic',
    desc: 'dramatic_desc',
    badge: 'تباين سينمائي',
    badgeEn: 'High Contrast',
    badgeFr: 'Haut Contraste',
    color: 'from-purple-500/20 to-pink-500/20',
    borderColor: 'border-purple-500/40',
    activeBg: 'bg-purple-500/20 border-purple-400 text-purple-200 shadow-purple-900/30',
    accent: 'bg-purple-500',
    pbrPrompt: 'striking dramatic chiaroscuro architectural lighting, strong directional side sunlight, deep atmospheric shadows, pronounced volumetric light rays, intense textural highlights on facade surfaces'
  },
  {
    id: 'warm',
    icon: '🔥',
    name: 'warm',
    desc: 'warm_desc',
    badge: 'ساعة ذهبية',
    badgeEn: 'Golden Hour',
    badgeFr: 'Heure Dorée',
    color: 'from-orange-500/20 to-amber-500/20',
    borderColor: 'border-amber-500/40',
    activeBg: 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-amber-900/30',
    accent: 'bg-amber-500',
    pbrPrompt: 'warm golden hour sunset lighting, low-angle warm horizontal sunbeams (3200K), rich amber and apricot illumination, long romantic cast shadows, warm reflections across glass and water'
  }
];

export const ASPECT_RATIOS = [
  { id: 'AUTO', icon: '📐' },
  { id: '1:1', icon: '⬜' },
  { id: '4:3', icon: '📺' },
  { id: '16:9', icon: '🎞️' },
  { id: '3:4', icon: '📱' },
  { id: '9:16', icon: '🤳' }
];

export const IMAGE_SIZES = [
  {
    id: '512px',
    name: 'Draft',
    titleAr: 'مسودة فائقة السرعة',
    titleEn: 'Quick Draft',
    titleFr: 'Brouillon rapide',
    badge: '512px',
    descAr: 'معاينة فورية خفيفة وسريعة',
    descEn: 'Ultra-fast lightweight preview',
    descFr: 'Aperçu léger ultra-rapide',
    iconName: 'Zap',
    gradient: 'from-cyan-400 via-sky-500 to-blue-600',
    color: 'text-cyan-400',
    borderActive: 'border-cyan-400',
    bgActive: 'bg-cyan-500/15',
    ring: 'ring-cyan-500/40',
    glow: 'shadow-cyan-500/25'
  },
  {
    id: '1K',
    name: 'Standard',
    titleAr: 'دقة متوازنة HD',
    titleEn: 'Standard HD',
    titleFr: 'Standard HD',
    badge: '1080p',
    descAr: 'توازن مثالي بين الدقة والسرعة',
    descEn: 'Crisp & balanced 1080p rendering',
    descFr: 'Rendu 1080p net et équilibré',
    iconName: 'Layers',
    gradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    color: 'text-emerald-400',
    borderActive: 'border-emerald-400',
    bgActive: 'bg-emerald-500/15',
    ring: 'ring-emerald-500/40',
    glow: 'shadow-emerald-500/25'
  },
  {
    id: '2K',
    name: 'HD',
    titleAr: 'دقة احترافية 2K',
    titleEn: 'Ultra QHD 2K',
    titleFr: 'Haute définition 2K',
    badge: '2K QHD',
    descAr: 'وضوح فائق لخامات الإكساء والظلال',
    descEn: 'Sharp textures & rich lighting',
    descFr: 'Textures nettes et éclairage riche',
    iconName: 'Sparkles',
    gradient: 'from-violet-400 via-purple-500 to-indigo-600',
    color: 'text-purple-400',
    borderActive: 'border-purple-400',
    bgActive: 'bg-purple-500/15',
    ring: 'ring-purple-500/40',
    glow: 'shadow-purple-500/25'
  },
  {
    id: '4K',
    name: 'Ultra',
    titleAr: 'دقة سينمائية 4K',
    titleEn: 'Cinematic 4K',
    titleFr: 'Cinématique 4K',
    badge: '4K UHD',
    descAr: 'أقصى تفاصيل الواقعية وتتبع الضوء PBR',
    descEn: 'Photorealistic PBR light raytracing',
    descFr: 'Raytracing PBR photoréaliste',
    iconName: 'Crown',
    gradient: 'from-amber-400 via-orange-500 to-rose-600',
    color: 'text-amber-400',
    borderActive: 'border-amber-400',
    bgActive: 'bg-amber-500/15',
    ring: 'ring-amber-500/40',
    glow: 'shadow-amber-500/25'
  }
];

export const ENVIRONMENT_CONFIG = [
  {
    id: 'downtown',
    icon: '🏙️',
    name: 'downtown',
    desc: 'downtown_desc',
    badge: 'أفق حضري نقي',
    badgeEn: 'Urban Skyline',
    badgeFr: 'Skyline Urbain',
    color: 'from-blue-500/20 to-sky-500/20',
    borderColor: 'border-sky-500/40',
    activeBg: 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-sky-900/30',
    accent: 'bg-sky-500',
    pbrPrompt: 'ultra-realistic pristine downtown city center environment, modern glass high-rise skyline in the far distance, clean architectural streetscape, crisp atmospheric clarity, subtle ambient urban bounce light, photorealistic architectural context'
  },
  {
    id: 'forest',
    icon: '🌲',
    name: 'forest',
    desc: 'forest_desc',
    badge: 'طبيعة خضراء نقية',
    badgeEn: 'Lush Forest',
    badgeFr: 'Nature Forêt',
    color: 'from-emerald-500/20 to-green-500/20',
    borderColor: 'border-emerald-500/40',
    activeBg: 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-emerald-900/30',
    accent: 'bg-emerald-500',
    pbrPrompt: 'ultra-realistic lush evergreen forest background, tall majestic pine and oak trees, soft sun rays filtering through vibrant green canopy, natural damp woodland earth, hyper-realistic atmospheric depth'
  },
  {
    id: 'mountains',
    icon: '🏔️',
    name: 'mountains',
    desc: 'mountains_desc',
    badge: 'قمم جبلية بانورامية',
    badgeEn: 'Alpine Peaks',
    badgeFr: 'Pics Alpins',
    color: 'from-indigo-500/20 to-purple-500/20',
    borderColor: 'border-indigo-500/40',
    activeBg: 'bg-indigo-500/20 border-indigo-400 text-indigo-200 shadow-indigo-900/30',
    accent: 'bg-indigo-500',
    pbrPrompt: 'ultra-realistic pristine alpine mountain background, majestic crisp rock peaks under clear blue sky, distant snow-capped silhouettes, clean atmospheric depth, crystalline natural daylighting'
  },
  {
    id: 'interior',
    icon: '🏠',
    name: 'interior',
    desc: 'interior_desc',
    badge: 'إضاءة داخلية',
    badgeEn: 'Interior Light',
    badgeFr: 'Lumière Intérieure',
    color: 'from-amber-500/20 to-orange-500/20',
    borderColor: 'border-amber-500/40',
    activeBg: 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-amber-900/30',
    accent: 'bg-amber-500',
    pbrPrompt: 'ultra-realistic interior architectural lighting, soft bounced indoor luminescence, high-end interior designer finish'
  }
];

export const QUICK_COMMANDS = [
  { id: 'render_pro', icon: '✨', label: 'رندر احترافي' },
  { id: 'transform_3d', icon: '🧊', label: 'تحويل 3D' },
  { id: 'extract_elevation', icon: '🏠', label: 'استخراج الواجهة' },
  { id: 'analyze_plan', icon: '🔍', label: 'تحليل المخطط' }
];
