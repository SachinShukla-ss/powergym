import { useEffect, useMemo, useState } from "react";
import { CssBaseline } from "@mui/material";
import { ThemeProvider as MuiThemeProvider, createTheme } from "@mui/material/styles";
import {
    DEFAULT_THEME_COLOR,
    PRESET_THEMES,
    ThemeSettingsContext
} from "./useThemeSettings";

const STORAGE_KEY = "powergym_theme_color";

function hexToRgb(hex) {
    const clean = String(hex || DEFAULT_THEME_COLOR).replace("#", "");
    const full = clean.length === 3
        ? clean.split("").map((c) => c + c).join("")
        : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 37, g: 99, b: 235 };
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

function adjustRgb({ r, g, b }, factor) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function rgbToHex({ r, g, b }) {
    const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function darkenHex(hex, amount = 0.82) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex({ r: r * amount, g: g * amount, b: b * amount });
}

function lightenHex(hex, ratio = 0.35) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex({
        r: r + (255 - r) * ratio,
        g: g + (255 - g) * ratio,
        b: b + (255 - b) * ratio
    });
}

function mixWithDark(hex, colorWeight = 0.32) {
    const { r, g, b } = hexToRgb(hex);
    const base = { r: 10, g: 14, b: 23 };
    return rgbToHex({
        r: base.r * (1 - colorWeight) + r * colorWeight,
        g: base.g * (1 - colorWeight) + g * colorWeight,
        b: base.b * (1 - colorWeight) + b * colorWeight
    });
}

function getContrastText(hex) {
    const { r, g, b } = hexToRgb(hex);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.65 ? "#0f172a" : "#ffffff";
}

export function AppThemeProvider({ children }) {
    const [themeColor, setThemeColorState] = useState(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        return /^#[0-9a-fA-F]{6}$/.test(saved || "") ? saved : DEFAULT_THEME_COLOR;
    });

    const setThemeColor = (color) => {
        if (!/^#[0-9a-fA-F]{6}$/.test(color || "")) return;
        localStorage.setItem(STORAGE_KEY, color);
        setThemeColorState(color);
    };

    const resetThemeColor = () => {
        setThemeColor(DEFAULT_THEME_COLOR);
    };

    useEffect(() => {
        const rgb = hexToRgb(themeColor);
        const hover = darkenHex(themeColor, 0.84);
        const sidebarTop = mixWithDark(themeColor, 0.42);
        const sidebarBottom = mixWithDark(themeColor, 0.22);
        const root = document.documentElement;
        root.style.setProperty("--primary-color", themeColor);
        root.style.setProperty("--primary-hover", hover);
        root.style.setProperty("--primary-soft", `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.09)`);
        root.style.setProperty("--primary-ring", `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.22)`);
        root.style.setProperty("--primary-contrast", getContrastText(themeColor));
        root.style.setProperty(
            "--sidebar-bg",
            `linear-gradient(180deg, ${sidebarTop} 0%, ${sidebarBottom} 100%)`
        );
        root.style.setProperty(
            "--sidebar-active-bg",
            `linear-gradient(135deg, ${themeColor} 0%, ${hover} 100%)`
        );
        root.style.setProperty(
            "--sidebar-active-shadow",
            `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.45)`
        );
        root.style.setProperty("--primary-dark-rgb", adjustRgb(rgb, 0.8));
    }, [themeColor]);

    const muiTheme = useMemo(() => {
        const dark = darkenHex(themeColor, 0.82);
        const light = lightenHex(themeColor, 0.35);
        const contrastText = getContrastText(themeColor);
        const { r, g, b } = hexToRgb(themeColor);

        return createTheme({
            palette: {
                mode: "light",
                primary: {
                    main: themeColor,
                    dark,
                    light,
                    contrastText
                },
                secondary: {
                    main: "#0f172a",
                    light: "#334155",
                    contrastText: "#ffffff"
                },
                success: { main: "#16a34a" },
                warning: { main: "#d97706" },
                error: { main: "#dc2626" },
                background: {
                    default: "#f1f5f9",
                    paper: "#ffffff"
                },
                text: {
                    primary: "#0f172a",
                    secondary: "#475569"
                },
                divider: "#e2e8f0"
            },
            typography: {
                fontFamily: '"Poppins", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
                h4: { fontWeight: 700, color: "#0f172a" },
                h6: { fontWeight: 700, color: "#0f172a" }
            },
            shape: {
                borderRadius: 10
            },
            components: {
                MuiPaper: {
                    styleOverrides: {
                        root: {
                            backgroundImage: "none",
                            border: "1px solid #e2e8f0",
                            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 14px rgba(15, 23, 42, 0.04)"
                        }
                    }
                },
                MuiButton: {
                    styleOverrides: {
                        root: {
                            textTransform: "none",
                            fontWeight: 600,
                            borderRadius: 10
                        },
                        containedPrimary: {
                            boxShadow: `0 2px 8px rgba(${r}, ${g}, ${b}, 0.28)`
                        }
                    }
                },
                MuiTableHead: {
                    styleOverrides: {
                        root: {
                            backgroundColor: "#f8fafc",
                            "& .MuiTableCell-head": {
                                fontWeight: 700,
                                color: "#334155",
                                borderBottom: "1px solid #e2e8f0"
                            }
                        }
                    }
                }
            }
        });
    }, [themeColor]);

    return (
        <ThemeSettingsContext.Provider
            value={{
                themeColor,
                setThemeColor,
                resetThemeColor,
                presets: PRESET_THEMES
            }}
        >
            <MuiThemeProvider theme={muiTheme}>
                <CssBaseline />
                {children}
            </MuiThemeProvider>
        </ThemeSettingsContext.Provider>
    );
}
