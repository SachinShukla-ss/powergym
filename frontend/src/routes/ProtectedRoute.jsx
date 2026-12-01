import { Navigate } from "react-router-dom";
import { Box, CircularProgress, Paper, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useAuth } from "../context/useAuth";
import AppButton from "../components/common/AppButton";

export function ProtectedRoute({ children }) {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return (
            <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

export function PermissionGuard({ menuCode, anyOf = [], children }) {
    const { hasPermission, logout } = useAuth();

    const allowed = anyOf.length > 0
        ? anyOf.some((code) => hasPermission(code, "VIEW"))
        : hasPermission(menuCode, "VIEW");

    if (!allowed) {
        return (
            <Box sx={{ p: 4, display: "flex", justifyContent: "center" }}>
                <Paper sx={{ p: 4, maxWidth: 460, textAlign: "center", borderRadius: 3 }}>
                    <LockOutlinedIcon sx={{ fontSize: 48, color: "error.main", mb: 1 }} />
                    <Typography variant="h6" fontWeight={700} gutterBottom>
                        Access Restricted
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        You do not have permission to access this module. Contact your Root Administrator to grant menu access.
                    </Typography>
                    <AppButton text="Logout" variant="outlined" color="error" onClick={logout} />
                </Paper>
            </Box>
        );
    }

    return children;
}
