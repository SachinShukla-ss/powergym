import { useEffect, useState } from "react";
import { Alert, Box, Chip, Grid, Paper, Snackbar, Tooltip, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import { useThemeSettings } from "../../context/useThemeSettings";
import AppTextField from "../../components/common/AppTextField";
import AppButton from "../../components/common/AppButton";

export default function Settings() {
    const { hasPermission, refreshProfile } = useAuth();
    const { themeColor, setThemeColor, resetThemeColor, presets } = useThemeSettings();
    const canEdit = hasPermission("SETTINGS", "EDIT");

    const [form, setForm] = useState({
        siteName: "",
        tagline: "",
        phone: "",
        email: "",
        address: "",
        gstNumber: "",
        currencySymbol: "₹",
        receiptFooter: ""
    });

    const [pwForm, setPwForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });
    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    useEffect(() => {
        apiCall(HttpMethod.GET, "/settings")
            .then((res) => {
                const s = res?.settings;
                if (s) {
                    setForm({
                        siteName: s.site_name || "",
                        tagline: s.tagline || "",
                        phone: s.phone || "",
                        email: s.email || "",
                        address: s.address || "",
                        gstNumber: s.gst_number || "",
                        currencySymbol: s.currency_symbol || "₹",
                        receiptFooter: s.receipt_footer || ""
                    });
                }
            })
            .catch(() => {});
    }, []);

    const handleSaveSettings = async () => {
        try {
            await apiCall(HttpMethod.PUT, "/settings", form);
            showToast("Gym settings updated successfully");
            refreshProfile();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to update settings", "error");
        }
    };

    const handleChangePassword = async () => {
        if (!pwForm.currentPassword || pwForm.newPassword.length < 6) {
            showToast("New password must be at least 6 characters", "error");
            return;
        }
        if (pwForm.newPassword !== pwForm.confirmPassword) {
            showToast("New passwords do not match", "error");
            return;
        }
        try {
            await apiCall(HttpMethod.POST, "/auth/change-password", {
                currentPassword: pwForm.currentPassword,
                newPassword: pwForm.newPassword
            });
            showToast("Password changed successfully");
            setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to change password", "error");
        }
    };

    return (
        <Box sx={{ maxWidth: 1000, mx: "auto" }}>
            <Typography variant="h4" fontWeight={700} gutterBottom>
                Gym Settings
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Update gym branding, receipt details and your account password.
            </Typography>

            <Paper elevation={1} sx={{ p: 3, borderRadius: 3, mb: 3 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                    Branch / Gym Profile
                </Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <AppTextField label="Gym / Branch Name" value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <AppTextField label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField label="GST Number" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <AppTextField label="Address" multiline rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <AppTextField label="Receipt Footer Note" multiline rows={2} value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} readOnly={!canEdit} />
                    </Grid>
                </Grid>
                {canEdit && (
                    <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2.5 }}>
                        <AppButton text="Save Settings" onClick={handleSaveSettings} />
                    </Box>
                )}
            </Paper>

            <Paper elevation={1} sx={{ p: 3, borderRadius: 3, mb: 3 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
                    App Color Theme (Live)
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Select any preset or custom color — changes apply across the entire app immediately.
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                    {presets.map((p) => {
                        const selected = themeColor.toLowerCase() === p.color.toLowerCase();
                        return (
                            <Tooltip key={p.color} title={p.name}>
                                <Box
                                    onClick={() => setThemeColor(p.color)}
                                    sx={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: "50%",
                                        bgcolor: p.color,
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        border: selected ? "3px solid #0f172a" : "2px solid #ffffff",
                                        boxShadow: "0 2px 6px rgba(0,0,0,0.18)"
                                    }}
                                >
                                    {selected && <CheckIcon sx={{ color: "#fff", fontSize: 18 }} />}
                                </Box>
                            </Tooltip>
                        );
                    })}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: 1 }}>
                        <input
                            type="color"
                            value={themeColor}
                            onChange={(e) => setThemeColor(e.target.value)}
                            aria-label="Custom theme color"
                            style={{
                                width: 38,
                                height: 38,
                                padding: 0,
                                border: "1px solid #cbd5e1",
                                borderRadius: 8,
                                cursor: "pointer",
                                backgroundColor: "transparent"
                            }}
                        />
                        <Chip label={themeColor.toUpperCase()} size="small" variant="outlined" />
                        <AppButton text="Reset" size="small" variant="outlined" onClick={resetThemeColor} />
                    </Box>
                </Box>
            </Paper>

            <Paper elevation={1} sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                    Change My Password
                </Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField label="Current Password" type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField label="New Password" type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppTextField label="Confirm Password" type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} />
                    </Grid>
                </Grid>
                <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2.5 }}>
                    <AppButton text="Update Password" variant="outlined" onClick={handleChangePassword} />
                </Box>
            </Paper>

            <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
