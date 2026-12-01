import { useRef, useState } from "react";
import { Alert, Box, Paper, Typography } from "@mui/material";
import { Navigate, useNavigate } from "react-router-dom";
import AppTextField from "../../components/common/AppTextField";
import AppButton from "../../components/common/AppButton";
import ThemePickerButton from "../../components/common/ThemePickerButton";
import { useAuth } from "../../context/useAuth";
import logo from "../../assets/images/login_logo.png";
import "../../assets/styles/login.css";

export default function Login() {
    const navigate = useNavigate();
    const passwordRef = useRef(null);
    const { login, isAuthenticated, getFirstAllowedRoute } = useAuth();

    const [userName, setUserName] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) {
        return <Navigate to={getFirstAllowedRoute()} replace />;
    }

    const handleLogin = async (e) => {
        if (e) e.preventDefault();
        if (submitting) return;
        setError("");
        if (!userName.trim()) {
            setError("User Name is required");
            return;
        }
        if (!password.trim()) {
            setError("Password is required");
            return;
        }
        setSubmitting(true);
        try {
            const loggedInUser = await login(userName.trim(), password);
            const menus = loggedInUser?.allowedMenus || [];
            if (menus.length > 0) {
                navigate(menus[0].routePath || "/dashboard", { replace: true });
            } else {
                navigate("/no-access", { replace: true });
            }
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || "Invalid username or password");
        } finally {
            setSubmitting(false);
        }
    };

    const handleUserNameKeyDown = (e) => {
        if (e.key === "Enter" && !password.trim()) {
            e.preventDefault();
            passwordRef.current?.focus();
        }
    };

    return (
        <Box className="login-container">
            <Paper elevation={12} className="login-card" sx={{ position: "relative" }}>
                <Box sx={{ position: "absolute", top: 16, right: 16 }}>
                    <ThemePickerButton />
                </Box>
                <img src={logo} alt="PowerGym" className="login-logo" />
                <Typography className="login-welcome">Welcome Back</Typography>
                <Typography className="login-subtitle">
                    Sign in to PowerGym Management
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleLogin} className="login-form">
                    <AppTextField
                        label="User Name"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        onKeyDown={handleUserNameKeyDown}
                        required
                        maxLength={50}
                    />
                    <AppTextField
                        label="Password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        inputRef={passwordRef}
                        required
                        maxLength={50}
                    />
                    <AppButton
                        type="submit"
                        text={submitting ? "Signing in..." : "Login"}
                        disabled={submitting}
                        fullWidth
                    />
                </Box>
            </Paper>
        </Box>
    );
}
