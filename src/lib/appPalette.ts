export interface AppPaletteDef {
  id: string;
  name: string;
  description: string;
  primaryHex: string;
  hoverHex: string;
  softHex: string;
  darkPrimaryHex: string;
  darkContainerHex: string;
}

export const APP_PALETTE_STORAGE_KEY = "avylink_app_palette";
export const DEFAULT_APP_PALETTE_ID = "cobalt";

export const APP_PALETTES: AppPaletteDef[] = [
  {
    id: "cobalt",
    name: "Cobalt Exécutif",
    description: "Bleu signature net",
    primaryHex: "#0055D4",
    hoverHex: "#0E74FF",
    softHex: "#E0F2FE",
    darkPrimaryHex: "#60A5FA",
    darkContainerHex: "#1D4ED8",
  },
  {
    id: "emerald",
    name: "Émeraude Souverain",
    description: "Vert finance & croissance",
    primaryHex: "#047857",
    hoverHex: "#059669",
    softHex: "#D1FAE5",
    darkPrimaryHex: "#34D399",
    darkContainerHex: "#065F46",
  },
  {
    id: "indigo",
    name: "Indigo Royal",
    description: "Studio tech & précision",
    primaryHex: "#4338CA",
    hoverHex: "#4F46E5",
    softHex: "#E0E7FF",
    darkPrimaryHex: "#818CF8",
    darkContainerHex: "#3730A3",
  },
  {
    id: "violet",
    name: "Pourpre Studio",
    description: "Créatif & raffiné",
    primaryHex: "#6D28D9",
    hoverHex: "#7C3AED",
    softHex: "#EDE9FE",
    darkPrimaryHex: "#A78BFA",
    darkContainerHex: "#5B21B6",
  },
  {
    id: "crimson",
    name: "Carmin Éditorial",
    description: "Accent audacieux",
    primaryHex: "#BE123C",
    hoverHex: "#E11D48",
    softHex: "#FFE4E6",
    darkPrimaryHex: "#FB7185",
    darkContainerHex: "#9F1239",
  },
  {
    id: "amber",
    name: "Ambre Cuivré",
    description: "Chaleur & prestige",
    primaryHex: "#B45309",
    hoverHex: "#D97706",
    softHex: "#FEF3C7",
    darkPrimaryHex: "#FBBF24",
    darkContainerHex: "#92400E",
  },
  {
    id: "teal",
    name: "Cyan Océan",
    description: "Moderne & apaisant",
    primaryHex: "#0F766E",
    hoverHex: "#0D9488",
    softHex: "#CCFBF1",
    darkPrimaryHex: "#2DD4BF",
    darkContainerHex: "#115E59",
  },
  {
    id: "slate",
    name: "Obsidienne Graphite",
    description: "Monochrome direction",
    primaryHex: "#0F172A",
    hoverHex: "#334155",
    softHex: "#E2E8F0",
    darkPrimaryHex: "#CBD5E1",
    darkContainerHex: "#475569",
  },
];

function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return "#" + clean.toUpperCase();
  }
  return "#0055D4";
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(
    a.r * (1 - t) + b.r * t,
    a.g * (1 - t) + b.g * t,
    a.b * (1 - t) + b.b * t,
  );
}

function isDarkHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.58;
}

function hexToRgbChannels(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  return `${r} ${g} ${b}`;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hexToHslChannels(hex: string): string {
  const { h, s, l } = hexToHsl(hex);
  return `${h} ${s}% ${l}%`;
}

export function buildCustomAppPalette(customHex: string): AppPaletteDef {
  const norm = normalizeHex(customHex);
  return {
    id: `custom:${norm}`,
    name: "Couleur sur mesure",
    description: norm,
    primaryHex: norm,
    hoverHex: isDarkHex(norm) ? mixHex(norm, "#FFFFFF", 0.18) : mixHex(norm, "#000000", 0.16),
    softHex: mixHex(norm, "#FFFFFF", 0.86),
    darkPrimaryHex: mixHex(norm, "#FFFFFF", 0.42),
    darkContainerHex: mixHex(norm, "#000000", 0.18),
  };
}

export function resolveAppPalette(paletteValue?: string | null): AppPaletteDef {
  if (!paletteValue) return APP_PALETTES[0];
  if (paletteValue.startsWith("custom:")) {
    return buildCustomAppPalette(paletteValue.slice(7));
  }
  return APP_PALETTES.find((p) => p.id === paletteValue) || APP_PALETTES[0];
}

export function getStoredAppPalette(): string {
  if (typeof window === "undefined") return DEFAULT_APP_PALETTE_ID;
  try {
    return localStorage.getItem(APP_PALETTE_STORAGE_KEY) || DEFAULT_APP_PALETTE_ID;
  } catch {
    return DEFAULT_APP_PALETTE_ID;
  }
}

export function setStoredAppPalette(paletteValue: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(APP_PALETTE_STORAGE_KEY, paletteValue);
  } catch {
    // ignore storage errors
  }
}

export function applyAppPalette(paletteValue?: string | null): AppPaletteDef {
  const palette = resolveAppPalette(paletteValue);
  if (typeof document === "undefined") return palette;

  const root = document.documentElement;
  const lightOnPrimaryHex = isDarkHex(palette.primaryHex) ? "#FFFFFF" : "#0F172A";
  const darkOnPrimaryHex = isDarkHex(palette.darkPrimaryHex) ? "#FFFFFF" : "#0F172A";
  const darkSoftHex = mixHex(palette.primaryHex, "#0F172A", 0.78);
  const darkOnPrimaryContainerHex = mixHex(palette.darkPrimaryHex, "#FFFFFF", 0.8);
  const { r, g, b } = hexToRgb(palette.primaryHex);

  const vars: Record<string, string> = {
    "--app-primary-hsl": hexToHslChannels(palette.primaryHex),
    "--app-primary-fg-hsl": hexToHslChannels(lightOnPrimaryHex),
    "--app-primary-light-hsl": hexToHslChannels(palette.hoverHex),
    "--app-primary-dark-hsl": hexToHslChannels(mixHex(palette.primaryHex, "#000000", 0.2)),
    "--app-primary-soft-hsl": hexToHslChannels(palette.softHex),

    "--app-dark-primary-hsl": hexToHslChannels(palette.darkPrimaryHex),
    "--app-dark-primary-fg-hsl": hexToHslChannels(darkOnPrimaryHex),
    "--app-dark-primary-light-hsl": hexToHslChannels(palette.hoverHex),
    "--app-dark-primary-dark-hsl": hexToHslChannels(palette.darkContainerHex),
    "--app-dark-primary-soft-hsl": hexToHslChannels(darkSoftHex),

    "--app-light-primary-rgb": hexToRgbChannels(palette.primaryHex),
    "--app-light-on-primary-rgb": hexToRgbChannels(lightOnPrimaryHex),
    "--app-light-primary-container-rgb": hexToRgbChannels(palette.hoverHex),
    "--app-primary-soft-rgb": hexToRgbChannels(palette.softHex),

    "--app-dark-primary-rgb": hexToRgbChannels(palette.darkPrimaryHex),
    "--app-dark-on-primary-rgb": hexToRgbChannels(darkOnPrimaryHex),
    "--app-dark-primary-container-rgb": hexToRgbChannels(palette.darkContainerHex),
    "--app-dark-on-primary-container-rgb": hexToRgbChannels(darkOnPrimaryContainerHex),

    "--gradient-primary": `linear-gradient(135deg, ${palette.primaryHex} 0%, ${palette.hoverHex} 100%)`,
    "--gradient-cta": `linear-gradient(135deg, ${palette.primaryHex} 0%, ${palette.hoverHex} 100%)`,
    "--gradient-hero": `linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 55%, ${palette.softHex} 100%)`,
    "--shadow-blue": `0 4px 20px rgba(${r}, ${g}, ${b}, 0.22)`,
    "--shadow-blue-lg": `0 8px 40px rgba(${r}, ${g}, ${b}, 0.18)`,
    "--shadow-btn": `0 4px 14px 0 rgba(${r}, ${g}, ${b}, 0.25)`,
  };

  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }

  return palette;
}
