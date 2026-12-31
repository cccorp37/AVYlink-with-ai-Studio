export interface GroupLinkItem {
  title: string;
  url: string;
  icon_url?: string;
}

export function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getDomainFaviconUrl(rawUrl: string, size = 64): string {
  const normalized = normalizeExternalUrl(rawUrl);
  if (!normalized || /^(mailto:|tel:)/i.test(normalized)) return "";
  try {
    const host = new URL(normalized).hostname.replace(/^www\./i, "");
    if (!host || !host.includes(".")) return "";
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size}`;
  } catch {
    return "";
  }
}

/**
 * Resizes and compresses an uploaded image file to a small square icon data URL
 * so it saves instantaneously inside Firestore block documents and loads fast on mobile.
 */
export function readAndCompressIconFile(
  file: File,
  maxSize = 96,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire l'image."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("Image vide."));
        return;
      }

      // Keep small SVGs as-is (safe data URL)
      if (file.type === "image/svg+xml" && file.size <= 32 * 1024) {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          const size = Math.min(maxSize, Math.max(img.width, img.height, 48));
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(result);
            return;
          }

          // Center-crop square cover draw
          const srcMin = Math.min(img.width, img.height);
          const sx = (img.width - srcMin) / 2;
          const sy = (img.height - srcMin) / 2;
          ctx.clearRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, srcMin, srcMin, 0, 0, size, size);

          // Use PNG to preserve transparency when available, otherwise WebP/JPEG
          const mime =
            file.type === "image/png" || file.type === "image/webp"
              ? "image/webp"
              : "image/jpeg";
          const out = canvas.toDataURL(mime, 0.86);
          resolve(out);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
