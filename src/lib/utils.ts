import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Register custom typography size tokens from tailwind.config.ts so tailwind-merge
// never confuses them with text color utilities (e.g. text-label-sm wiping out text-on-obsidian / text-white).
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-lg",
            "display-lg-mobile",
            "headline-lg",
            "headline-md",
            "title-md",
            "body-md",
            "body-sm",
            "label-lg",
            "label-sm",
            "mono-md",
            "mono-sm",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
