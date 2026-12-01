import { NavLink } from "react-router-dom";
import {
  UserCircle2,
  LayoutGrid,
  Link2,
  Palette,
  LayoutTemplate,
} from "lucide-react";

const tabs = [
  { to: "/dashboard/profil", label: "Profil & Identité", icon: UserCircle2 },
  { to: "/dashboard/page", label: "Blocs & Contenu", icon: LayoutGrid },
  { to: "/dashboard/liens", label: "Liens", icon: Link2 },
  { to: "/dashboard/apparence", label: "Personnaliser", icon: Palette },
  { to: "/dashboard/modeles", label: "Modèles", icon: LayoutTemplate },
];

export function StudioTabs() {
  return (
    <div
      role="navigation"
      aria-label="Sections du Studio"
      className="flex items-center gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant overflow-x-auto no-scrollbar"
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors duration-state-change -mb-px ${
              isActive
                ? "border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary"
                : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            }`
          }
        >
          <tab.icon className="w-4 h-4" />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </div>
  );
}
