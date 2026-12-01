import { useState } from "react";
import { AppBar, Toolbar, Box, IconButton, InputBase, Button, Chip, Tooltip } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import ThemePickerButton from "./ThemePickerButton";
import logo from "../../assets/images/login_logo.png";
import "../../assets/styles/header.css";

export default function Header({ onMenuClick }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, hasPermission, logout } = useAuth();
    const [searchText, setSearchText] = useState("");

    const canAddMember = hasPermission("ADD_MEMBER", "CREATE") || hasPermission("ADD_MEMBER", "VIEW");
    const canViewMembers = hasPermission("MEMBERS", "VIEW");

    const handleAddMemberClick = () => {
        if (location.pathname !== "/members/add") {
            navigate("/members/add");
        }
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (!canViewMembers) return;
        const q = searchText.trim();
        navigate(q ? `/members?search=${encodeURIComponent(q)}` : "/members");
    };

    return (
        <AppBar position="fixed" className="header">
            <Toolbar className="header-toolbar">
                <IconButton onClick={onMenuClick} className="header-menu-btn">
                    <MenuIcon />
                </IconButton>

                {canViewMembers ? (
                    <Box
                        component="form"
                        onSubmit={handleSearchSubmit}
                        className="header-search"
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                    >
                        <SearchIcon sx={{ color: "text.secondary", fontSize: 20 }} />
                        <InputBase
                            placeholder="Search member by name, phone or ID..."
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            fullWidth
                        />
                    </Box>
                ) : (
                    <Box sx={{ flex: 1, fontWeight: 700, fontSize: 18 }}>
                        {user?.siteName || "PowerGym"}
                    </Box>
                )}

                <Chip
                    label={`${user?.userName || ""} (${user?.role || ""})`}
                    size="small"
                    color={user?.root ? "warning" : "primary"}
                    variant="outlined"
                    sx={{ display: { xs: "none", sm: "inline-flex" }, fontWeight: 600 }}
                />

                {canAddMember && (
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        className="add-member-btn"
                        onClick={handleAddMemberClick}
                    >
                        Add Member
                    </Button>
                )}

                <ThemePickerButton />

                <Tooltip title="Logout">
                    <IconButton
                        className="notification-btn"
                        onClick={() => {
                            logout();
                            navigate("/login", { replace: true });
                        }}
                    >
                        <LogoutIcon />
                    </IconButton>
                </Tooltip>

                <img
                    src={logo}
                    alt="PowerGym"
                    className="header-logo"
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate("/")}
                />
            </Toolbar>
        </AppBar>
    );
}
