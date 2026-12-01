import { Drawer, Box, Chip } from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import GroupIcon from "@mui/icons-material/Group";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PaymentsIcon from "@mui/icons-material/Payments";
import AssignmentIcon from "@mui/icons-material/Assignment";
import BarChartIcon from "@mui/icons-material/BarChart";
import SettingsIcon from "@mui/icons-material/Settings";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import "../../assets/styles/sidebar.css";

const ICON_MAP = {
    Dashboard: <DashboardIcon />,
    Group: <GroupIcon />,
    GroupAdd: <GroupAddIcon />,
    Assignment: <AssignmentIcon />,
    FitnessCenter: <FitnessCenterIcon />,
    AccessTime: <AccessTimeIcon />,
    Payments: <PaymentsIcon />,
    BarChart: <BarChartIcon />,
    Settings: <SettingsIcon />,
    AdminPanelSettings: <AdminPanelSettingsIcon />
};

export default function Sidebar({ open, onClose }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();

    const allowedMenus = user?.allowedMenus || [];
    const displayName = user?.userDescription || user?.userName || "User";
    const avatarLetter = displayName.charAt(0).toUpperCase();

    const handleMenuItemClick = (item) => {
        if (item.routePath && location.pathname !== item.routePath) {
            navigate(item.routePath);
        }
        if (onClose) onClose();
    };

    const handleLogout = () => {
        if (onClose) onClose();
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <Drawer
            anchor="left"
            open={open}
            onClose={onClose}
            PaperProps={{
                sx: {
                    width: 280,
                    background: "var(--sidebar-bg)",
                    color: "#ffffff",
                    overflow: "hidden",
                    border: "none",
                    boxShadow: "4px 0 24px rgba(15, 23, 42, 0.25)"
                }
            }}
        >
            <Box className="sidebar">
                <Box className="sidebar-user">
                    <div className="sidebar-avatar">{avatarLetter}</div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{displayName}</div>
                        <div className="sidebar-user-mobile">
                            {user?.mobile || user?.siteName || ""}
                        </div>
                        <Box sx={{ mt: 0.75, display: "flex", gap: 0.75, alignItems: "center", flexWrap: "wrap" }}>
                            <Chip
                                label={user?.role || "STAFF"}
                                size="small"
                                sx={{
                                    height: 20,
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    bgcolor: user?.root ? "#f59e0b" : "var(--primary-color)",
                                    color: user?.root ? "#fff" : "var(--primary-contrast, #fff)"
                                }}
                            />
                            {user?.siteCode && (
                                <Chip
                                    label={user.siteCode}
                                    size="small"
                                    sx={{
                                        height: 20,
                                        fontSize: "11px",
                                        bgcolor: "rgba(255,255,255,0.14)",
                                        color: "#e2e8f0"
                                    }}
                                />
                            )}
                        </Box>
                    </div>
                </Box>

                <Box className="sidebar-menu">
                    {allowedMenus.length === 0 ? (
                        <Box sx={{ p: 2, color: "rgba(255,255,255,0.65)", fontSize: 13 }}>
                            No menus assigned yet. Contact Root Administrator.
                        </Box>
                    ) : (
                        allowedMenus.map((item) => {
                            const isActive =
                                location.pathname === item.routePath ||
                                (item.routePath === "/members" && location.pathname.startsWith("/members/edit"));
                            return (
                                <Box
                                    key={item.menuCode}
                                    className={isActive ? "sidebar-item active" : "sidebar-item"}
                                    onClick={() => handleMenuItemClick(item)}
                                >
                                    <span className="sidebar-icon">
                                        {ICON_MAP[item.iconName] || <DashboardIcon />}
                                    </span>
                                    <span className="sidebar-text">{item.menuName}</span>
                                </Box>
                            );
                        })
                    )}
                </Box>

                <Box sx={{ px: 2, pb: 1.5 }}>
                    <Box
                        className="sidebar-item"
                        onClick={handleLogout}
                        sx={{
                            mb: 0,
                            backgroundColor: "rgba(220, 38, 38, 0.16)",
                            "&:hover": { backgroundColor: "rgba(220, 38, 38, 0.32)" }
                        }}
                    >
                        <span className="sidebar-icon">
                            <LogoutIcon />
                        </span>
                        <span className="sidebar-text">Logout</span>
                    </Box>
                </Box>

                <Box className="sidebar-footer">
                    {user?.siteName || "PowerGym"} • v1.0
                </Box>
            </Box>
        </Drawer>
    );
}
