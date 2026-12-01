import { createTheme } from "@mui/material/styles";

const muiTheme = createTheme({
    palette: {
        mode: "light",
        primary: {
            main: "#2563eb",
            dark: "#1d4ed8",
            light: "#60a5fa",
            contrastText: "#ffffff"
        },
        secondary: {
            main: "#0f172a",
            light: "#334155",
            contrastText: "#ffffff"
        },
        success: {
            main: "#16a34a"
        },
        warning: {
            main: "#d97706"
        },
        error: {
            main: "#dc2626"
        },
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
        h4: {
            fontWeight: 700,
            color: "#0f172a"
        },
        h6: {
            fontWeight: 700,
            color: "#0f172a"
        }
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

export default muiTheme;
