import { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    Autocomplete,
    Box,
    Chip,
    Grid,
    IconButton,
    Paper,
    Snackbar,
    TextField,
    Tooltip,
    Typography
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import DeleteIcon from "@mui/icons-material/Delete";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppDatePicker from "../../components/common/AppDatePicker";
import AppTextField from "../../components/common/AppTextField";
import AppButton from "../../components/common/AppButton";

export default function Attendance() {
    const { hasPermission } = useAuth();
    const canCreate = hasPermission("ATTENDANCE", "CREATE");
    const canEdit = hasPermission("ATTENDANCE", "EDIT");
    const canDelete = hasPermission("ATTENDANCE", "DELETE");

    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [search, setSearch] = useState("");
    const searchRef = useRef("");
    searchRef.current = search;
    const [rows, setRows] = useState([]);
    const [members, setMembers] = useState([]);
    const [selectedMember, setSelectedMember] = useState(null);
    const [remarks, setRemarks] = useState("");
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    const loadAttendance = useCallback(async (d = date, s = searchRef.current) => {
        setLoading(true);
        try {
            const res = await apiCall(HttpMethod.GET, "/attendance", null, { date: d, search: s });
            setRows(res?.attendance || []);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load attendance", "error");
        } finally {
            setLoading(false);
        }
    }, [date]);

    useEffect(() => {
        loadAttendance(date, searchRef.current);
    }, [date, loadAttendance]);

    useEffect(() => {
        apiCall(HttpMethod.GET, "/members")
            .then((res) => setMembers(res?.members || []))
            .catch(() => {});
    }, []);

    const handleCheckIn = async () => {
        if (!selectedMember) {
            showToast("Please select a member", "error");
            return;
        }
        try {
            const res = await apiCall(HttpMethod.POST, "/attendance/check-in", {
                memberId: selectedMember.id,
                remarks
            });
            showToast(res?.message || "Checked in", res?.expiredWarning ? "warning" : "success");
            setSelectedMember(null);
            setRemarks("");
            setDate(new Date().toISOString().slice(0, 10));
            loadAttendance(new Date().toISOString().slice(0, 10), search);
        } catch (err) {
            showToast(err?.response?.data?.message || "Check-in failed", "error");
        }
    };

    const handleCheckOut = async (id) => {
        try {
            await apiCall(HttpMethod.POST, `/attendance/check-out/${id}`);
            showToast("Check-out marked");
            loadAttendance();
        } catch (err) {
            showToast(err?.response?.data?.message || "Check-out failed", "error");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this attendance entry?")) return;
        try {
            await apiCall(HttpMethod.DELETE, `/attendance/${id}`);
            showToast("Attendance entry deleted");
            loadAttendance();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to delete", "error");
        }
    };

    const columns = [
        { field: "member_code", headerName: "ID", width: 105 },
        { field: "member_name", headerName: "Member Name", flex: 1, minWidth: 160 },
        { field: "member_phone", headerName: "Phone", width: 130 },
        { field: "plan_name", headerName: "Plan", width: 135 },
        {
            field: "check_in_time",
            headerName: "Check-In",
            width: 110,
            valueFormatter: (v) => (v ? new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-")
        },
        {
            field: "check_out_time",
            headerName: "Check-Out",
            width: 110,
            valueFormatter: (v) => (v ? new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-")
        },
        {
            field: "status",
            headerName: "Status",
            width: 125,
            renderCell: (params) => (
                <Chip
                    label={params.value}
                    size="small"
                    color={params.value === "CHECKED_IN" ? "success" : "default"}
                />
            )
        },
        { field: "remarks", headerName: "Remarks", flex: 1, minWidth: 150 },
        {
            field: "actions",
            headerName: "Actions",
            width: 115,
            sortable: false,
            renderCell: (params) => (
                <Box>
                    {canEdit && params.row.status === "CHECKED_IN" && (
                        <Tooltip title="Mark Check-Out">
                            <IconButton size="small" color="primary" onClick={() => handleCheckOut(params.row.id)}>
                                <LogoutIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                    {canDelete && (
                        <Tooltip title="Delete Entry">
                            <IconButton size="small" color="error" onClick={() => handleDelete(params.row.id)}>
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>
            )
        }
    ];

    return (
        <Box sx={{ maxWidth: 1280, mx: "auto" }}>
            <Typography variant="h4" fontWeight={700} gutterBottom>
                Attendance
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Mark daily member check-in / check-out and track attendance logs.
            </Typography>

            {canCreate && (
                <Paper elevation={1} sx={{ p: 2.5, borderRadius: 3, mb: 2.5 }}>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                        Quick Member Check-In
                    </Typography>
                    <Grid container spacing={2} alignItems="center">
                        <Grid size={{ xs: 12, md: 5 }}>
                            <Autocomplete
                                size="small"
                                options={members}
                                value={selectedMember}
                                onChange={(_, val) => setSelectedMember(val)}
                                getOptionLabel={(m) => `${m.name} (${m.phone || ""} • ${m.member_code || ""})`}
                                renderInput={(params) => <TextField {...params} label="Select Member (Name / Phone / ID)" />}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                            <AppTextField
                                label="Remarks (optional)"
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 3 }}>
                            <AppButton
                                text="Mark Check-In"
                                startIcon={<LoginIcon />}
                                fullWidth
                                onClick={handleCheckIn}
                            />
                        </Grid>
                    </Grid>
                </Paper>
            )}

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3, mb: 2 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                        <AppDatePicker label="Attendance Date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 5, md: 4 }}>
                        <AppTextField label="Search Member" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 3, md: 2 }}>
                        <AppButton text="Filter" fullWidth onClick={() => loadAttendance(date, search)} />
                    </Grid>
                </Grid>
            </Paper>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3 }}>
                <DataGrid
                    rows={rows}
                    columns={columns}
                    loading={loading}
                    autoHeight
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                    disableRowSelectionOnClick
                />
            </Paper>

            <Snackbar open={toast.open} autoHideDuration={3500} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
