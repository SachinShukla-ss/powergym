import { createContext, useContext } from "react";

export const DEFAULT_THEME_COLOR = "#2563eb";

export const PRESET_THEMES = [
    { name: "Royal Blue", color: "#2563eb" },
    { name: "Crimson Power", color: "#dc2626" },
    { name: "Emerald Fit", color: "#16a34a" },
    { name: "Energy Orange", color: "#ea580c" },
    { name: "Electric Violet", color: "#7c3aed" },
    { name: "Teal Pulse", color: "#0d9488" },
    { name: "Rose Strike", color: "#e11d48" },
    { name: "Dark Slate", color: "#334155" }
];

export const ThemeSettingsContext = createContext(null);

export function useThemeSettings() {
    return useContext(ThemeSettingsContext);
}
