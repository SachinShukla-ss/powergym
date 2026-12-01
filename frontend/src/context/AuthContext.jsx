import { useEffect, useState, useCallback } from "react";
import { apiCall } from "../services/apiCall";
import { HttpMethod } from "../utils/pgEnum";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem("token") || "");
    const [user, setUser] = useState(() => {
        try {
            const raw = localStorage.getItem("user");
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

    const logout = useCallback(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setToken("");
        setUser(null);
    }, []);

    const refreshProfile = useCallback(async () => {
        const storedToken = localStorage.getItem("token");
        if (!storedToken) {
            setLoading(false);
            return null;
        }
        try {
            const res = await apiCall(HttpMethod.GET, "/auth/me");
            if (res?.success && res?.user) {
                localStorage.setItem("user", JSON.stringify(res.user));
                setUser(res.user);
                return res.user;
            }
            logout();
            return null;
        } catch {
            logout();
            return null;
        } finally {
            setLoading(false);
        }
    }, [logout]);

    useEffect(() => {
        if (token) {
            refreshProfile();
        } else {
            setLoading(false);
        }
    }, [token, refreshProfile]);

    const login = async (userName, password) => {
        const res = await apiCall(HttpMethod.POST, "/auth/login", { userName, password });
        if (res?.success && res?.token && res?.user) {
            localStorage.setItem("token", res.token);
            localStorage.setItem("user", JSON.stringify(res.user));
            setToken(res.token);
            setUser(res.user);
            return res.user;
        }
        throw new Error(res?.message || "Login failed");
    };

    const hasPermission = useCallback(
        (menuCode, action = "VIEW") => {
            if (!user) return false;
            if (user.root || String(user.role).toUpperCase() === "ROOT") return true;
            const perm = (user.allowedMenus || []).find((m) => m.menuCode === menuCode);
            if (!perm) return false;
            switch (action.toUpperCase()) {
                case "VIEW":
                    return Boolean(perm.canView);
                case "CREATE":
                    return Boolean(perm.canCreate);
                case "EDIT":
                    return Boolean(perm.canEdit);
                case "DELETE":
                    return Boolean(perm.canDelete);
                default:
                    return false;
            }
        },
        [user]
    );

    const getFirstAllowedRoute = useCallback(() => {
        if (!user) return "/login";
        const menus = user.allowedMenus || [];
        if (menus.length > 0) {
            return menus[0].routePath || "/dashboard";
        }
        return "/no-access";
    }, [user]);

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                loading,
                isAuthenticated: Boolean(token && user),
                login,
                logout,
                refreshProfile,
                hasPermission,
                getFirstAllowedRoute
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
