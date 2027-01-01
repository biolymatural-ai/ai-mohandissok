export enum RenderStyle {
  NEOCLASSIC = 'neo_classic',
  CAMPAGNE = 'campagne',
  SAHRAOUI = 'sahraoui',
  MODERNE = 'moderne',
  REALISTIC = 'realistic',
  PHOTOREALISTIC = 'photorealistic',
  CONCEPTUAL = 'conceptual',
  SKETCH = 'sketch',
  WATERCOLOR = 'watercolor',
  CYBERPUNK = 'cyberpunk',
  NIGHT_VIEW = 'night_view',
  CLAY_MODEL = 'clay_model'
}

export type AspectRatio = "AUTO" | "auto" | "1:1" | "3:4" | "4:3" | "9:16" | "16:9" | "4:5" | "21:9";
// Google Gemini Image Generation supports resolutions up to 2K/4K (e.g. 512px, 1K, 2K).
export type ImageSize = "512px" | "1K" | "2K" | "4K";
export type EnvironmentHDRI = "downtown" | "forest" | "interior" | "mountains";

export type ProjectType = 'residential' | 'farm';

export type RoomType = 'salon' | 'pool' | 'couloir' | 'chambre' | 'cuisine' | 'vide' | 'sdb' | 'escalier' | 'garage' | 'poteau' | 'porte' | 'porte_entree' | 'salle_manger' | 'buanderie' | 'bassin' | 'bassin_poisson' | 'bureau' | 'bibliotheque' | 'salle_jeux' | 'salle_sport' | 'tree_large' | 'tree_small' | 'modern_path' | 'seating' | 'flower_bed' | 'flower_bed_circular' | 'fire_pit' | 'sunken_lounge' | 'guard_house' | 'main_entrance' | 'greenhouse' | 'cistern' | 'water_tank' | 'livestock' | 'poultry' | 'bird_garden' | 'alfalfa' | 'trees' | 'main_residence' | 'storage' | 'walkways' | 'straight_walkway' | 'curved_walkway' | 'football_pitch' | 'tennis_court' | 'basketball_court' | 'maintenance_room' | 'horse_stable' | 'fruit_trees' | 'fruit_productive' | 'cypress_trees' | 'shade_trees' | 'outdoor_kitchen' | 'prayer_room' | 'fence_gate' | 'flower_bed_square';

export interface Room {
  id: string;
  type: RoomType;
  count: number;
  dimensions: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Level {
  id: string;
  name: string;
  offsets: { n: string; s: string; e: string; w: string };
  rooms: Room[];
  door: { side: string; position: number };
  fenceGate?: { side: string; position: number };
  massShape?: 'rectangle' | 'l-shape' | 'u-shape';
  massParams?: { wingWidth: number; wingLength: number };
  massOrientation?: 'n' | 's' | 'e' | 'w';
}

export interface SavedBasket {
  id: string;
  name: string;
  rooms: Room[];
  offsets?: { n: string; s: string; e: string; w: string };
  fence?: { width: string; length: string };
}

export interface ProjectConfig {
  type: 'residential' | 'farm';
  projectName?: string;
  style: string;
  aspectRatio?: AspectRatio;
  activeLevelId: string;
  fence: { width: string; length: string };
  levels: Level[];
  savedBaskets?: SavedBasket[];
  analysisResult?: string | null;
  referencePlanImage?: string | null;
  referencePlanLevel?: Level | null;
  referencePlanAnalysis?: string | null;
  farmReferenceModels?: {
    poultry: boolean;
    roads: boolean;
  };
}

export interface SiteMetadata {
  site_length: number;
  site_width: number;
  wall_height?: number;
  window_height?: number;
  alignment_values: { north: number; south: number; east: number; west: number };
}

export type CameraView = 'top' | 'front';
export type ResidentialPlanStyleVariant = 'auto' | 'current' | 'reference';

export interface ProcessingOptions {
  style: RenderStyle;
  projectType: ProjectType;
  preserveDetails: number;
  lighting: 'natural' | 'studio' | 'dramatic' | 'warm';
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
  environment: EnvironmentHDRI;
  customInstruction?: string;
  cameraView: CameraView;
  residentialPlanVariant?: ResidentialPlanStyleVariant;
  seed?: number;
  isCADTo3DMode?: boolean;
  isSmartRenderMode?: boolean;
  projectConfig?: ProjectConfig;
  userProfile?: any;
}

export interface AppState {
  originalImage: string | null;
  processedImage: string | null;
  isProcessing: boolean;
  isCADMode: boolean;
  isCADTo3DMode: boolean;
  options: ProcessingOptions;
  error: string | null;
  renderedHistory?: string[];
}
