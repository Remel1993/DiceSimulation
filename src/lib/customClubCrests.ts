import { getTeamCode } from './teamCodes';

export type CrestShape = 'classic' | 'round' | 'modern';
export type CrestPattern = 'halves' | 'stripes' | 'sash' | 'hoops' | 'cross';
export type CrestSymbol = 'none' | 'star' | 'crown' | 'bolt' | 'ball';

export interface CustomCrestStyle {
  shape: CrestShape;
  pattern: CrestPattern;
  symbol: CrestSymbol;
}

export interface CustomCrestAsset {
  logoUrl?: string | null;
  crestStyle?: CustomCrestStyle | null;
}

export interface CustomClubConfig {
  name: string;
  code: string;
  compId: string;
  att: number;
  opp: number;
  def: number;
  color1: string;
  color2: string;
  logoUrl?: string | null;
  crestStyle?: CustomCrestStyle;
}

export const CUSTOM_CLUB_BUDGET = 7;
export const CUSTOM_CLUB_STAT_MIN = 1;
export const CUSTOM_CLUB_STAT_MAX = 3;

export const DEFAULT_CREST_STYLE: CustomCrestStyle = {
  shape: 'classic',
  pattern: 'halves',
  symbol: 'star'
};

export const CREST_SHAPE_OPTIONS: Array<{ id: CrestShape; label: string }> = [
  { id: 'classic', label: 'Clásico' },
  { id: 'round', label: 'Circular' },
  { id: 'modern', label: 'Moderno' }
];

export const CREST_PATTERN_OPTIONS: Array<{ id: CrestPattern; label: string }> = [
  { id: 'halves', label: 'Mitades' },
  { id: 'stripes', label: 'Franjas' },
  { id: 'sash', label: 'Banda' },
  { id: 'hoops', label: 'Aros' },
  { id: 'cross', label: 'Cruz' }
];

export const CREST_SYMBOL_OPTIONS: Array<{ id: CrestSymbol; label: string }> = [
  { id: 'none', label: 'Inicial' },
  { id: 'star', label: 'Estrella' },
  { id: 'crown', label: 'Corona' },
  { id: 'bolt', label: 'Rayo' },
  { id: 'ball', label: 'Balón' }
];

export const CREST_COLOR_PRESETS: Array<{ label: string; color1: string; color2: string }> = [
  { label: 'Esmeralda', color1: '#059669', color2: '#ffffff' },
  { label: 'Real', color1: '#1d4ed8', color2: '#facc15' },
  { label: 'Fuego', color1: '#dc2626', color2: '#111827' },
  { label: 'Dorado', color1: '#0f172a', color2: '#f59e0b' },
  { label: 'Celeste', color1: '#0284c7', color2: '#ffffff' },
  { label: 'Violeta', color1: '#7c3aed', color2: '#fde047' }
];

const VALID_SHAPES = new Set<CrestShape>(['classic', 'round', 'modern']);
const VALID_PATTERNS = new Set<CrestPattern>(['halves', 'stripes', 'sash', 'hoops', 'cross']);
const VALID_SYMBOLS = new Set<CrestSymbol>(['none', 'star', 'crown', 'bolt', 'ball']);

export function normalizeCrestStyle(raw: unknown): CustomCrestStyle | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const shape = typeof obj.shape === 'string' && VALID_SHAPES.has(obj.shape as CrestShape)
    ? (obj.shape as CrestShape)
    : DEFAULT_CREST_STYLE.shape;
  const pattern = typeof obj.pattern === 'string' && VALID_PATTERNS.has(obj.pattern as CrestPattern)
    ? (obj.pattern as CrestPattern)
    : DEFAULT_CREST_STYLE.pattern;
  const symbol = typeof obj.symbol === 'string' && VALID_SYMBOLS.has(obj.symbol as CrestSymbol)
    ? (obj.symbol as CrestSymbol)
    : DEFAULT_CREST_STYLE.symbol;
  return { shape, pattern, symbol };
}

export function normalizeLogoDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 220000) return null;
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return null;
}

const activeCustomCrests = new Map<string, CustomCrestAsset>();

export function normalizeCustomClubKey(name?: string | null): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function setActiveCustomCrest(name: string, asset: CustomCrestAsset | null) {
  const key = normalizeCustomClubKey(name);
  if (!key) return;
  if (!asset || (!asset.logoUrl && !asset.crestStyle)) {
    activeCustomCrests.delete(key);
    return;
  }
  activeCustomCrests.set(key, {
    logoUrl: asset.logoUrl || null,
    crestStyle: asset.crestStyle || null
  });
}

export function getActiveCustomCrest(name?: string | null): CustomCrestAsset | null {
  const key = normalizeCustomClubKey(name);
  if (!key) return null;
  return activeCustomCrests.get(key) || null;
}

export function clearActiveCustomCrests() {
  activeCustomCrests.clear();
}

export function syncActiveCustomCrestsFromComps(
  comps: Record<string, any> | null | undefined,
  pastCareers: any[] = [],
  clubBank: { clubs?: Array<{ name?: string; logoUrl?: string | null; crestStyle?: CustomCrestStyle | null }> } | null = null
) {
  activeCustomCrests.clear();
  const registerTeam = (t: any) => {
    if (!t || !t.name) return;
    if (t.logoUrl || t.crestStyle) {
      setActiveCustomCrest(t.name, {
        logoUrl: t.logoUrl || null,
        crestStyle: t.crestStyle || null
      });
    }
  };

  if (clubBank && Array.isArray(clubBank.clubs)) {
    clubBank.clubs.forEach((club) => registerTeam(club));
  }

  if (comps && typeof comps === 'object') {
    Object.values(comps).forEach((comp: any) => {
      if (!comp || typeof comp !== 'object') return;
      if (Array.isArray(comp.teams)) comp.teams.forEach(registerTeam);
      if (Array.isArray(comp.teams2)) comp.teams2.forEach(registerTeam);
      if (Array.isArray(comp.teams3)) comp.teams3.forEach(registerTeam);
    });
  }

  if (Array.isArray(pastCareers)) {
    pastCareers.forEach((entry: any) => {
      if (entry?.teamName && (entry.logoUrl || entry.crestStyle)) {
        setActiveCustomCrest(entry.teamName, {
          logoUrl: entry.logoUrl || null,
          crestStyle: entry.crestStyle || null
        });
      }
    });
  }
}

export function sanitizeCustomClubStats(stats: {
  att: number;
  opp: number;
  def: number;
}): { att: number; opp: number; def: number } {
  const clamp = (v: number) =>
    Math.min(CUSTOM_CLUB_STAT_MAX, Math.max(CUSTOM_CLUB_STAT_MIN, Math.round(Number(v) || CUSTOM_CLUB_STAT_MIN)));

  let att = clamp(stats.att);
  let opp = clamp(stats.opp);
  let def = clamp(stats.def);

  let total = att + opp + def;
  while (total > CUSTOM_CLUB_BUDGET) {
    if (def > CUSTOM_CLUB_STAT_MIN && def >= att && def >= opp) def -= 1;
    else if (opp > CUSTOM_CLUB_STAT_MIN && opp >= att) opp -= 1;
    else if (att > CUSTOM_CLUB_STAT_MIN) att -= 1;
    else break;
    total = att + opp + def;
  }

  return { att, opp, def };
}

export function pickReplacementTargetForCustomClub(teams2: any[] = []): any | null {
  const valid = (Array.isArray(teams2) ? teams2 : []).filter(
    (t) => t && !t.isFlag && !t.region && !t.wcOrigin
  );
  if (valid.length === 0) return null;

  // Prefer replacing the weakest club at the bottom of the table/list
  return [...valid].sort((a, b) => {
    const strA = (Number(a.att) || 1) + (Number(a.opp) || 1) + (Number(a.def) || 1);
    const strB = (Number(b.att) || 1) + (Number(b.opp) || 1) + (Number(b.def) || 1);
    if (strA !== strB) return strA - strB;
    const ptsA = Number(a.pts) || 0;
    const ptsB = Number(b.pts) || 0;
    if (ptsA !== ptsB) return ptsA - ptsB;
    return (Number(b.id) || 0) - (Number(a.id) || 0);
  })[0];
}

export function buildCustomClubTeam(baseSlotTeam: any, config: CustomClubConfig) {
  const cleanName = String(config.name || '').trim().slice(0, 22) || 'Club Atlético';
  const cleanCode = String(config.code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3);
  const resolvedCode = cleanCode.length === 3 ? cleanCode : getTeamCode(cleanName);
  const { att, opp, def } = sanitizeCustomClubStats({
    att: config.att,
    opp: config.opp,
    def: config.def
  });

  return {
    ...(baseSlotTeam || {}),
    id: baseSlotTeam?.id ?? 1,
    name: cleanName,
    code: resolvedCode,
    att,
    opp,
    def,
    color1: config.color1 || '#059669',
    color2: config.color2 || '#ffffff',
    isFlag: false,
    isCustom: true,
    logoUrl: config.logoUrl || null,
    crestStyle: config.crestStyle || { ...DEFAULT_CREST_STYLE },
    p: baseSlotTeam?.p || 0,
    w: baseSlotTeam?.w || 0,
    d: baseSlotTeam?.d || 0,
    l: baseSlotTeam?.l || 0,
    gf: baseSlotTeam?.gf || 0,
    ga: baseSlotTeam?.ga || 0,
    pts: baseSlotTeam?.pts || 0
  };
}

export async function compressClubLogoFile(
  file: File,
  maxDim = 96,
  options: { preferPng?: boolean } = {}
): Promise<string> {
  if (!file) throw new Error('Archivo no válido');
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona una imagen PNG, JPG, WebP o SVG.');
  }
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('La imagen supera 6 MB. Elige un archivo más ligero.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Formato de imagen no compatible.'));
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = maxDim;
  canvas.height = maxDim;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo procesar la imagen en este dispositivo.');

  ctx.clearRect(0, 0, maxDim, maxDim);
  const srcW = Math.max(1, img.naturalWidth || img.width || maxDim);
  const srcH = Math.max(1, img.naturalHeight || img.height || maxDim);
  const scale = Math.min(maxDim / srcW, maxDim / srcH);
  const drawW = Math.round(srcW * scale);
  const drawH = Math.round(srcH * scale);
  const offsetX = Math.round((maxDim - drawW) / 2);
  const offsetY = Math.round((maxDim - drawH) / 2);

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  const shouldPreferPng = Boolean(options.preferPng || file.type === 'image/png');
  let out = '';

  if (shouldPreferPng) {
    out = canvas.toDataURL('image/png');
    if (out.length > 48000 && maxDim > 64) {
      return compressClubLogoFile(file, 64, options);
    }
    if (out.length > 48000) {
      try {
        const webpFallback = canvas.toDataURL('image/webp', 0.85);
        if (webpFallback && webpFallback.startsWith('data:image/webp')) {
          out = webpFallback;
        }
      } catch {
        // Keep PNG if WebP unsupported
      }
    }
    return out;
  }

  try {
    out = canvas.toDataURL('image/webp', 0.85);
  } catch {
    out = '';
  }
  if (!out || !out.startsWith('data:image/webp')) {
    out = canvas.toDataURL('image/png');
  }

  // Fallback tighter size if still large for localStorage slots
  if (out.length > 42000 && maxDim > 64) {
    return compressClubLogoFile(file, 64, options);
  }
  return out;
}
