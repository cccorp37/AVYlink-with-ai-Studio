export type LayoutStyle =
  | "classic"
  | "bento"
  | "minimal_card"
  | "hero_cover"
  | "editorial_split"
  | "showcase_grid";

export type ContentWidth = "compact" | "standard" | "wide";
export type BlockSpacing = "compact" | "normal" | "airy";
export type HeaderAlignment = "left" | "center" | "right";
export type CoverHeight = "hidden" | "compact" | "standard" | "tall";
export type CoverOverlay = "none" | "subtle" | "dark" | "gradient";
export type AvatarShape = "circle" | "squircle" | "rounded" | "square";
export type AvatarSize = "sm" | "md" | "lg";
export type AvatarBorder = "none" | "thin" | "thick" | "accent";
export type StatusTone = "available" | "busy" | "booking" | "neutral";
export type BackgroundMode = "theme" | "solid" | "gradient" | "pattern" | "image";
export type CardSurfaceStyle = "solid" | "elevated" | "glass" | "outline" | "soft" | "minimal";
export type CardBorderWidth = "none" | "thin" | "medium";
export type CardShadow = "none" | "subtle" | "elevated";
export type CardHover = "border" | "lift" | "scale" | "glow" | "none";
export type SocialIconStyle = "tinted" | "solid" | "monochrome" | "outline";
export type HeadingScale = "compact" | "standard" | "editorial";
export type EntranceAnimation = "none" | "fade" | "stagger";

export interface AppearanceConfig {
  // Structure & Disposition
  layout_style: LayoutStyle;
  content_width: ContentWidth;
  block_spacing: BlockSpacing;
  header_alignment: HeaderAlignment;
  entrance_animation: EntranceAnimation;

  // En-tête, Couverture & Avatar
  cover_height: CoverHeight;
  cover_overlay: CoverOverlay;
  avatar_shape: AvatarShape;
  avatar_size: AvatarSize;
  avatar_border: AvatarBorder;
  status_enabled: boolean;
  status_text: string;
  status_tone: StatusTone;

  // Couleurs & Arrière-plan
  bg_mode: BackgroundMode;
  bg_gradient_id: string;
  bg_css?: string;
  bg_pattern_id: string;
  bg_image_overlay: number;
  bg_image_blur: number;
  cover_bg?: string;
  avatar_bg?: string;
  accent_color: string;
  card_color: string;
  card_bg?: string;
  text_color: string;
  subtitle_color?: string;
  button_bg?: string;
  button_text_color?: string;
  button_border?: string;
  applied_template_id?: string;

  // Cartes, Liens & Boutons
  card_surface_style: CardSurfaceStyle;
  card_border_width: CardBorderWidth;
  card_shadow: CardShadow;
  card_hover: CardHover;
  social_icon_style: SocialIconStyle;
  show_link_subtitles: boolean;

  // Typographie & Actions
  heading_scale: HeadingScale;
  show_qr_button: boolean;
  show_vcard_button: boolean;
  show_support_button: boolean;
  show_mobile_tabs: boolean;
  custom_footer_text: string;
}

export const DEFAULT_APPEARANCE_CONFIG: AppearanceConfig = {
  layout_style: "classic",
  content_width: "standard",
  block_spacing: "normal",
  header_alignment: "center",
  entrance_animation: "fade",

  cover_height: "standard",
  cover_overlay: "gradient",
  avatar_shape: "circle",
  avatar_size: "md",
  avatar_border: "thick",
  status_enabled: false,
  status_text: "Disponible pour nouveaux projets",
  status_tone: "available",

  bg_mode: "theme",
  bg_gradient_id: "porcelain_mist",
  bg_pattern_id: "none",
  bg_image_overlay: 25,
  bg_image_blur: 1,
  accent_color: "",
  card_color: "",
  text_color: "",

  card_surface_style: "solid",
  card_border_width: "thin",
  card_shadow: "subtle",
  card_hover: "border",
  social_icon_style: "tinted",
  show_link_subtitles: true,

  heading_scale: "standard",
  show_qr_button: true,
  show_vcard_button: true,
  show_support_button: true,
  show_mobile_tabs: true,
  custom_footer_text: "",
};

export function parseAppearanceConfig(
  profile: Record<string, any> | null | undefined,
): AppearanceConfig {
  const raw =
    profile?.appearance_config && typeof profile.appearance_config === "object"
      ? (profile.appearance_config as Partial<AppearanceConfig>)
      : {};

  const avatarPos = (profile?.avatar_position as HeaderAlignment) || raw.header_alignment || "center";
  const layout = (profile?.layout_style as LayoutStyle) || raw.layout_style || "classic";
  const hasBgImg = Boolean(profile?.background_image_url);
  const inferredBgMode: BackgroundMode =
    raw.bg_mode ||
    (hasBgImg ? "image" : profile?.background_color ? "solid" : "theme");

  return {
    ...DEFAULT_APPEARANCE_CONFIG,
    ...raw,
    layout_style: layout,
    header_alignment: raw.header_alignment || avatarPos,
    bg_mode: inferredBgMode,
  };
}

export const GRADIENT_PRESETS = [
  {
    id: "porcelain_mist",
    name: "Porcelaine",
    css: "linear-gradient(155deg, #F8FAFC 0%, #FFFFFF 50%, #E0F2FE 100%)",
    isDark: false,
  },
  {
    id: "obsidian_cobalt",
    name: "Obsidienne Cobalt",
    css: "linear-gradient(145deg, #090D16 0%, #0F172A 55%, #0C244A 100%)",
    isDark: true,
  },
  {
    id: "nordic_slate",
    name: "Ardoise Nordique",
    css: "linear-gradient(160deg, #F1F5F9 0%, #E2E8F0 55%, #CBD5E1 100%)",
    isDark: false,
  },
  {
    id: "warm_sand",
    name: "Sable Éditorial",
    css: "linear-gradient(150deg, #FAF8F5 0%, #F5EFE6 60%, #EADBC8 100%)",
    isDark: false,
  },
  {
    id: "emerald_dusk",
    name: "Émeraude Nuit",
    css: "linear-gradient(145deg, #051F1A 0%, #0A342B 55%, #115E4D 100%)",
    isDark: true,
  },
  {
    id: "crimson_noir",
    name: "Bordeaux Studio",
    css: "linear-gradient(145deg, #180B10 0%, #2D111C 60%, #4C1D2E 100%)",
    isDark: true,
  },
  {
    id: "ocean_horizon",
    name: "Horizon Azur",
    css: "linear-gradient(150deg, #EFF6FF 0%, #DBEAFE 55%, #BFDBFE 100%)",
    isDark: false,
  },
  {
    id: "violet_studio",
    name: "Indigo Profond",
    css: "linear-gradient(145deg, #111024 0%, #1E1B4B 55%, #312E81 100%)",
    isDark: true,
  },
];

export const PATTERN_PRESETS = [
  { id: "none", name: "Aucun motif" },
  { id: "grid", name: "Grille fine" },
  { id: "dots", name: "Points discrets" },
  { id: "diagonal", name: "Lignes diagonales" },
  { id: "cross", name: "Trame technique" },
];

export function getPatternStyle(
  patternId: string,
  isDark: boolean,
): Record<string, string> {
  const line = isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.055)";
  if (patternId === "grid") {
    return {
      backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
      backgroundSize: "24px 24px",
    };
  }
  if (patternId === "dots") {
    return {
      backgroundImage: `radial-gradient(${line} 1.25px, transparent 1.25px)`,
      backgroundSize: "18px 18px",
    };
  }
  if (patternId === "diagonal") {
    return {
      backgroundImage: `repeating-linear-gradient(45deg, ${line} 0, ${line} 1px, transparent 0, transparent 14px)`,
    };
  }
  if (patternId === "cross") {
    return {
      backgroundImage: `radial-gradient(${line} 1px, transparent 1px), radial-gradient(${line} 1px, transparent 1px)`,
      backgroundSize: "24px 24px",
      backgroundPosition: "0 0, 12px 12px",
    };
  }
  return {};
}

export const PORTFOLIO_FONT_MAP: Record<string, { label: string; desc: string; family: string }> = {
  instrument_sans: {
    label: "Instrument Sans",
    desc: "Moderne & net",
    family: '"Instrument Sans", "Plus Jakarta Sans", sans-serif',
  },
  jakarta: {
    label: "Plus Jakarta",
    desc: "Fluide HD",
    family: '"Plus Jakarta Sans", sans-serif',
  },
  outfit: {
    label: "Outfit",
    desc: "Géométrique",
    family: '"Outfit", sans-serif',
  },
  inter: {
    label: "Inter",
    desc: "Classique SaaS",
    family: '"Inter", sans-serif',
  },
  dm: {
    label: "DM Sans",
    desc: "Équilibré",
    family: '"DM Sans", sans-serif',
  },
  space: {
    label: "Space Grotesk",
    desc: "Studio Tech",
    family: '"Space Grotesk", sans-serif',
  },
  poppins: {
    label: "Poppins",
    desc: "Doux & lisible",
    family: '"Poppins", sans-serif',
  },
  instrument: {
    label: "Instrument Serif",
    desc: "Éditorial",
    family: '"Instrument Serif", Georgia, serif',
  },
  playfair: {
    label: "Playfair Display",
    desc: "Magazine",
    family: '"Playfair Display", Georgia, serif',
  },
  lora: {
    label: "Lora",
    desc: "Littéraire",
    family: '"Lora", Georgia, serif',
  },
  cormorant: {
    label: "Cormorant",
    desc: "Haute couture",
    family: '"Cormorant Garamond", Georgia, serif',
  },
  fraunces: {
    label: "Fraunces",
    desc: "Éditorial doux",
    family: '"Fraunces", Georgia, serif',
  },
  spline: {
    label: "Spline Mono",
    desc: "Technique",
    family: '"Spline Sans Mono", monospace',
  },
  mono: {
    label: "JetBrains Mono",
    desc: "Développeur",
    family: '"JetBrains Mono", monospace',
  },
};

export function isHexDark(hex?: string | null): boolean {
  if (!hex || !hex.startsWith("#")) return false;
  const clean = hex.slice(1);
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.48;
}

export function isCssDark(css?: string | null): boolean {
  if (!css) return false;
  const trimmed = css.trim();
  if (trimmed.startsWith("#")) return isHexDark(trimmed);

  // Extract hex stops from linear-gradient(...) or CSS color expressions
  const hexMatches = trimmed.match(/#[0-9a-fA-F]{3,8}/g);
  if (hexMatches && hexMatches.length > 0) {
    let darkCount = 0;
    for (const h of hexMatches) {
      if (isHexDark(h)) darkCount += 1;
    }
    return darkCount / hexMatches.length >= 0.5;
  }

  // Extract rgb/rgba values
  const rgbMatches = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi);
  if (rgbMatches && rgbMatches.length > 0) {
    const m = rgbMatches[0].match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (m) {
      const r = Number(m[1]);
      const g = Number(m[2]);
      const b = Number(m[3]);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return lum < 0.48;
    }
  }

  return false;
}

export async function downloadMediaFile(
  url: string,
  filename: string,
): Promise<boolean> {
  if (!url) return false;
  try {
    let blobUrl: string | null = null;
    let revokeAfter = false;

    if (url.startsWith("data:")) {
      const [meta, data] = url.split(",");
      const mimeMatch = meta.match(/data:([^;]+)/);
      const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
      const byteString = atob(data);
      const bytes = new Uint8Array(byteString.length);
      for (let i = 0; i < byteString.length; i += 1) {
        bytes[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mime });
      blobUrl = URL.createObjectURL(blob);
      revokeAfter = true;
    } else if (url.startsWith("blob:")) {
      blobUrl = url;
    } else {
      const response = await fetch(url, { mode: "cors" });
      if (!response.ok) throw new Error("Téléchargement impossible");
      const blob = await response.blob();
      blobUrl = URL.createObjectURL(blob);
      revokeAfter = true;
    }

    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    if (revokeAfter) {
      setTimeout(() => URL.revokeObjectURL(blobUrl!), 1500);
    }
    return true;
  } catch {
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return true;
    } catch {
      return false;
    }
  }
}
