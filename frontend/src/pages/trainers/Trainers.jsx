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
import { DataGrid } from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppTextField from "../../components/common/AppTextField";
import AppDropdown from "../../components/common/AppDropdown";
import AppDatePicker from "../../components/common/AppDatePicker";
import AppButton from "../../components/common/AppButton";

export default function Trainers() {
    const { hasPermission } = useAuth();
    const canCreate = hasPermission("TRAINERS", "CREATE");
    const canEdit = hasPermission("TRAINERS", "EDIT");
    const canDelete = hasPermission("TRAINERS", "DELETE");

    const [trainers, setTrainers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    const [form, setForm] = useState({
        name: "",
        phone: "",
        email: "",
        gender: "M",
        specialization: "",
        experienceYears: "",
        salary: "",
        shift: "",
        joiningDate: "",
        status: "ACTIVE"
    });

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    const loadTrainers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiCall(HttpMethod.GET, "/trainers");
            setTrainers(res?.trainers || []);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load trainers", "error");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadTrainers();
    }, [loadTrainers]);

    const openAdd = () => {
        setEditing(null);
        setForm({
            name: "",
            phone: "",
            email: "",
            gender: "M",
            specialization: "",
            experienceYears: "",
            salary: "",
            shift: "Morning (6 AM - 2 PM)",
            joiningDate: new Date().toISOString().slice(0, 10),
            status: "ACTIVE"
        });
        setDialogOpen(true);
    };

    const openEdit = (t) => {
        setEditing(t);
        setForm({
            name: t.name || "",
            phone: t.phone || "",
            email: t.email || "",
            gender: t.gender || "M",
            specialization: t.specialization || "",
            experienceYears: String(t.experience_years ?? ""),
            salary: String(t.salary ?? ""),
            shift: t.shift || "",
            joiningDate: t.joining_date ? String(t.joining_date).slice(0, 10) : "",
            status: t.status || "ACTIVE"
        });
        setDialogOpen(true);
    };

    const handleSave = async () => {
        if (!form.name.trim() || !form.phone.trim()) {
            showToast("Trainer Name and Phone are required", "error");
            return;
        }
        try {
            if (editing) {
                await apiCall(HttpMethod.PUT, `/trainers/${editing.id}`, form);
                showToast("Trainer updated");
            } else {
                await apiCall(HttpMethod.POST, "/trainers", form);
                showToast("Trainer added");
            }
            setDialogOpen(false);
            loadTrainers();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to save trainer", "error");
        }
    };

    const handleDelete = async (t) => {
        if (!window.confirm(`Delete trainer "${t.name}"?`)) return;
        try {
            await apiCall(HttpMethod.DELETE, `/trainers/${t.id}`);
            showToast("Trainer deleted");
            loadTrainers();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to delete trainer", "error");
        }
    };

    const columns = [
        { field: "name", headerName: "Trainer Name", flex: 1, minWidth: 160 },
        { field: "phone", headerName: "Phone", width: 130 },
        { field: "specialization", headerName: "Specialization", flex: 1, minWidth: 160 },
        { field: "shift", headerName: "Shift", width: 170 },
        { field: "experience_years", headerName: "Exp (Yrs)", width: 95 },
        { field: "active_members_count", headerName: "Members", width: 95 },
        {
            field: "salary",
            headerName: "Salary",
            width: 110,
            valueFormatter: (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`
        },
        {
            field: "status",
            headerName: "Status",
            width: 110,
            renderCell: (params) => (
                <Chip label={params.value} size="small" color={params.value === "ACTIVE" ? "success" : "default"} />
            )
        },
        {
            field: "actions",
            headerName: "Actions",
            width: 110,
            sortable: false,
            renderCell: (params) => (
                <Box>
                    {canEdit && (
                        <IconButton size="small" color="primary" onClick={() => openEdit(params.row)}>
                            <EditIcon fontSize="small" />
                        </IconButton>
                    )}
                    {canDelete && (
                        <IconButton size="small" color="error" onClick={() => handleDelete(params.row)}>
                            <DeleteIcon fontSize="small" />
                        </IconButton>
                    )}
                </Box>
            )
        }
    ];

    return (
        <Box sx={{ maxWidth: 1280, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, flexWrap: "wrap", gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>Trainers</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Manage gym trainers, shifts, specialization and assigned members.
                    </Typography>
                </Box>
                {canCreate && (
                    <AppButton text="Add Trainer" startIcon={<AddIcon />} onClick={openAdd} />
                )}
            </Box>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3 }}>
                <DataGrid
                    rows={trainers}
                    columns={columns}
                    loading={loading}
                    autoHeight
                    pageSizeOptions={[10, 25]}
                    initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                    disableRowSelectionOnClick
                />
            </Paper>

            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editing ? "Edit Trainer" : "Add Trainer"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField label="Trainer Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDropdown
                                label="Gender"
                                value={form.gender}
                                options={[
                                    { value: "M", label: "Male" },
                                    { value: "F", label: "Female" },
                                    { value: "O", label: "Other" }
                                ]}
                                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField label="Specialization" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField label="Shift" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <AppTextField label="Experience (Yrs)" type="number" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <AppTextField label="Salary (₹)" type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <AppDatePicker label="Joining Date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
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
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Cancel" variant="outlined" onClick={() => setDialogOpen(false)} />
                    <AppButton text="Save Trainer" onClick={handleSave} />
                </DialogActions>
            </Dialog>

            <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
