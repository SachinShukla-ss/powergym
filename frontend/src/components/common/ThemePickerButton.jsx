import { useState } from "react";
import { Box, Button, Divider, IconButton, Popover, Tooltip, Typography } from "@mui/material";
import PaletteIcon from "@mui/icons-material/Palette";
import CheckIcon from "@mui/icons-material/Check";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { useThemeSettings } from "../../context/useThemeSettings";

export default function ThemePickerButton() {
    const { themeColor, setThemeColor, resetThemeColor, presets } = useThemeSettings();
    const [anchorEl, setAnchorEl] = useState(null);

    const open = Boolean(anchorEl);

    return (
        <>
            <Tooltip title="Change Theme Color">
                <IconButton
                    onClick={(e) => setAnchorEl(e.currentTarget)}
                    sx={{
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "8px",
                        bgcolor: "#f8fafc",
                        color: "var(--primary-color)",
                        "&:hover": {
                            bgcolor: "var(--primary-soft)"
                        }
                    }}
                >
                    <PaletteIcon fontSize="small" />
                </IconButton>
            </Tooltip>

            <Popover
                open={open}
                anchorEl={anchorEl}
                onClose={() => setAnchorEl(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                    sx: { p: 2, width: 260, borderRadius: 3, mt: 1 }
                }}
            >
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    Theme Color
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                    Choose a preset or pick any custom color
                </Typography>

                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1.25, mb: 2 }}>
                    {presets.map((p) => {
                        const selected = themeColor.toLowerCase() === p.color.toLowerCase();
                        return (
                            <Tooltip key={p.color} title={p.name}>
                                <Box
                                    onClick={() => setThemeColor(p.color)}
                                    sx={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: "50%",
                                        bgcolor: p.color,
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        border: selected ? "3px solid #0f172a" : "2px solid #ffffff",
                                        boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
                                        transition: "transform 0.15s ease",
                                        "&:hover": { transform: "scale(1.08)" }
                                    }}
                                >
                                    {selected && <CheckIcon sx={{ color: "#fff", fontSize: 18 }} />}
                                </Box>
                            </Tooltip>
                        );
                    })}
                </Box>

                <Divider sx={{ my: 1.5 }} />

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5, mb: 1.5 }}>
                    <Typography variant="body2" fontWeight={600}>
                        Custom Color
                    </Typography>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography variant="caption" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
                            {themeColor.toUpperCase()}
                        </Typography>
                        <input
                            type="color"
                            value={themeColor}
                            onChange={(e) => setThemeColor(e.target.value)}
                            aria-label="Pick custom theme color"
                            style={{
                                width: 34,
                                height: 34,
                                padding: 0,
                                border: "1px solid #cbd5e1",
                                borderRadius: 8,
                                cursor: "pointer",
                                backgroundColor: "transparent"
                            }}
                        />
                    </Box>
                </Box>

                <Button
                    size="small"
                    fullWidth
                    variant="outlined"
                    startIcon={<RestartAltIcon />}
                    onClick={resetThemeColor}
                >
                    Reset Default
                </Button>
            </Popover>
        </>
    );
}
