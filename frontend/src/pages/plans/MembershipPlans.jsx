import { useCallback, useEffect, useState } from "react";
import {
    Alert,
    Box,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    IconButton,
    Paper,
    Snackbar,
    Typography
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppTextField from "../../components/common/AppTextField";
import AppDropdown from "../../components/common/AppDropdown";
import AppButton from "../../components/common/AppButton";

export default function MembershipPlans() {
    const { hasPermission } = useAuth();
    const canCreate = hasPermission("PLANS", "CREATE");
    const canEdit = hasPermission("PLANS", "EDIT");
    const canDelete = hasPermission("PLANS", "DELETE");

    const [plans, setPlans] = useState([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    const [form, setForm] = useState({
        planCode: "",
        planName: "",
        durationDays: "",
        price: "",
        description: "",
        status: "ACTIVE"
    });

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    const loadPlans = useCallback(async () => {
        try {
            const res = await apiCall(HttpMethod.GET, "/plans");
            setPlans(res?.plans || []);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load plans", "error");
        }
    }, []);

    useEffect(() => {
        loadPlans();
    }, [loadPlans]);

    const openAdd = () => {
        setEditing(null);
        setForm({ planCode: "", planName: "", durationDays: "", price: "", description: "", status: "ACTIVE" });
        setDialogOpen(true);
    };

    const openEdit = (p) => {
        setEditing(p);
        setForm({
            planCode: p.plan_code || "",
            planName: p.plan_name || "",
            durationDays: String(p.duration_days || ""),
            price: String(p.price || ""),
            description: p.description || "",
            status: p.status || "ACTIVE"
        });
        setDialogOpen(true);
    };

    const handleSave = async () => {
        if (!form.planName.trim() || !form.durationDays || !form.price) {
            showToast("Plan Name, Duration and Price are required", "error");
            return;
        }
        try {
            const payload = {
                ...form,
                durationDays: Number(form.durationDays),
                price: Number(form.price)
            };
            if (editing) {
                await apiCall(HttpMethod.PUT, `/plans/${editing.id}`, payload);
                showToast("Plan updated successfully");
            } else {
                await apiCall(HttpMethod.POST, "/plans", payload);
                showToast("Plan created successfully");
            }
            setDialogOpen(false);
            loadPlans();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to save plan", "error");
        }
    };

    const handleDelete = async (p) => {
        if (!window.confirm(`Delete plan "${p.plan_name}"?`)) return;
        try {
            await apiCall(HttpMethod.DELETE, `/plans/${p.id}`);
            showToast("Plan deleted");
            loadPlans();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to delete plan", "error");
        }
    };

    return (
        <Box sx={{ maxWidth: 1200, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, flexWrap: "wrap", gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>Membership Plans</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Configure gym packages, durations and pricing.
                    </Typography>
                </Box>
                {canCreate && (
                    <AppButton text="Add Plan" startIcon={<AddIcon />} onClick={openAdd} />
                )}
            </Box>

            <Grid container spacing={2.5}>
                {plans.map((p) => (
                    <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                        <Paper elevation={1} sx={{ p: 2.5, borderRadius: 3, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                            <Box>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                                    <Chip label={p.plan_code} size="small" variant="outlined" />
                                    <Chip
                                        label={p.status}
                                        size="small"
                                        color={p.status === "ACTIVE" ? "success" : "default"}
                                    />
                                </Box>
                                <Typography variant="h6" fontWeight={700}>{p.plan_name}</Typography>
                                <Typography variant="h4" fontWeight={800} color="primary" sx={{ my: 1 }}>
                                    ₹{Number(p.price || 0).toLocaleString("en-IN")}
                                </Typography>
                                <Typography variant="body2" fontWeight={600} color="text.secondary" gutterBottom>
                                    Duration: {p.duration_days} Days
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {p.description || "Standard membership access"}
                                </Typography>
                            </Box>
                            {(canEdit || canDelete) && (
                                <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mt: 2, pt: 1.5, borderTop: "1px solid #e2e8f0" }}>
                                    {canEdit && (
                                        <IconButton size="small" color="primary" onClick={() => openEdit(p)}>
                                            <EditIcon />
                                        </IconButton>
                                    )}
                                    {canDelete && (
                                        <IconButton size="small" color="error" onClick={() => handleDelete(p)}>
                                            <DeleteIcon />
                                        </IconButton>
                                    )}
                                </Box>
                            )}
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editing ? "Edit Plan" : "Add Membership Plan"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Plan Name"
                                required
                                value={form.planName}
                                onChange={(e) => setForm({ ...form, planName: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Plan Code"
                                value={form.planCode}
                                onChange={(e) => setForm({ ...form, planCode: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Duration (Days)"
                                type="number"
                                required
                                value={form.durationDays}
                                onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Price (₹)"
                                type="number"
                                required
                                value={form.price}
                                onChange={(e) => setForm({ ...form, price: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <AppDropdown
                                label="Status"
                                value={form.status}
                                options={[
                                    { value: "ACTIVE", label: "Active" },
                                    { value: "INACTIVE", label: "Inactive" }
                                ]}
                                onChange={(e) => setForm({ ...form, status: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <AppTextField
                                label="Description"
                                multiline
                                rows={3}
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Cancel" variant="outlined" onClick={() => setDialogOpen(false)} />
                    <AppButton text="Save Plan" onClick={handleSave} />
                </DialogActions>
            </Dialog>

            <Snackbar
                open={toast.open}
                autoHideDuration={3000}
                onClose={() => setToast({ ...toast, open: false })}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            >
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
