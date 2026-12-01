import { useCallback, useEffect, useRef, useState } from "react";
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tooltip,
    Typography
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppTextField from "../../components/common/AppTextField";
import AppDropdown from "../../components/common/AppDropdown";
import AppDatePicker from "../../components/common/AppDatePicker";
import AppButton from "../../components/common/AppButton";

const FILTERS = [
    { key: "ALL", label: "All" },
    { key: "ACTIVE", label: "Active" },
    { key: "EXPIRING_SOON", label: "Expiring Soon" },
    { key: "EXPIRED", label: "Expired" },
    { key: "WITH_DUES", label: "Pending Dues" },
    { key: "INACTIVE", label: "Inactive" }
];

export default function MemberList() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { hasPermission } = useAuth();

    const canCreate = hasPermission("ADD_MEMBER", "CREATE") || hasPermission("MEMBERS", "CREATE");
    const canEdit = hasPermission("MEMBERS", "EDIT") || hasPermission("ADD_MEMBER", "EDIT");
    const canDelete = hasPermission("MEMBERS", "DELETE");

    const [members, setMembers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get("search") || "");
    const searchRef = useRef(search);
    searchRef.current = search;
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    // View detail modal
    const [detailOpen, setDetailOpen] = useState(false);
    const [detailData, setDetailData] = useState(null);

    // Renew modal
    const [renewOpen, setRenewOpen] = useState(false);
    const [renewTarget, setRenewTarget] = useState(null);
    const [renewForm, setRenewForm] = useState({
        planId: "",
        startDate: new Date().toISOString().slice(0, 10),
        discountAmount: "0",
        paidAmount: "",
        paymentMode: "CASH",
        remarks: ""
    });

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    const loadMembers = useCallback(async (s = searchRef.current, f = statusFilter) => {
        setLoading(true);
        try {
            const res = await apiCall(HttpMethod.GET, "/members", null, { search: s, status: f });
            setMembers(res?.members || []);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load members", "error");
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        const q = searchParams.get("search");
        if (q !== null) {
            setSearch(q);
            searchRef.current = q;
            loadMembers(q, statusFilter);
        } else {
            loadMembers(searchRef.current, statusFilter);
        }
    }, [searchParams, statusFilter, loadMembers]);

    useEffect(() => {
        apiCall(HttpMethod.GET, "/plans?activeOnly=true")
            .then((res) => setPlans(res?.plans || []))
            .catch(() => {});
    }, []);

    const openDetail = async (id) => {
        try {
            const res = await apiCall(HttpMethod.GET, `/members/${id}`);
            setDetailData(res);
            setDetailOpen(true);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load member details", "error");
        }
    };

    const openRenew = (m) => {
        setRenewTarget(m);
        const defaultPlan = plans.find((p) => String(p.id) === String(m.plan_id)) || plans[0];
        setRenewForm({
            planId: defaultPlan ? String(defaultPlan.id) : "",
            startDate: new Date().toISOString().slice(0, 10),
            discountAmount: "0",
            paidAmount: defaultPlan ? String(defaultPlan.price) : "",
            paymentMode: "CASH",
            remarks: ""
        });
        setRenewOpen(true);
    };

    const handleRenewSave = async () => {
        if (!renewForm.planId) {
            showToast("Select a plan to renew", "error");
            return;
        }
        try {
            const res = await apiCall(HttpMethod.POST, `/members/${renewTarget.id}/renew`, renewForm);
            showToast(`Membership renewed! Receipt: ${res?.receiptNo}`);
            setRenewOpen(false);
            loadMembers();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to renew membership", "error");
        }
    };

    const handleDelete = async (m) => {
        if (!window.confirm(`Delete member "${m.name}"?`)) return;
        try {
            await apiCall(HttpMethod.DELETE, `/members/${m.id}`);
            showToast("Member deleted");
            loadMembers();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to delete member", "error");
        }
    };

    const stateColor = (state) => {
        if (state === "ACTIVE") return "success";
        if (state === "EXPIRING_SOON") return "warning";
        if (state === "EXPIRED") return "error";
        return "default";
    };

    const columns = [
        { field: "member_code", headerName: "ID", width: 105 },
        { field: "name", headerName: "Member Name", flex: 1, minWidth: 150 },
        { field: "phone", headerName: "Mobile", width: 125 },
        { field: "plan_name", headerName: "Plan", width: 135 },
        {
            field: "plan_expiry_date",
            headerName: "Expiry Date",
            width: 115,
            valueFormatter: (v) => (v ? String(v).slice(0, 10) : "-")
        },
        { field: "trainer_name", headerName: "Trainer", width: 130 },
        {
            field: "due_amount",
            headerName: "Due",
            width: 95,
            renderCell: (params) => {
                const due = Number(params.value || 0);
                return (
                    <Typography variant="body2" fontWeight={600} color={due > 0 ? "error.main" : "success.main"}>
                        ₹{due.toLocaleString("en-IN")}
                    </Typography>
                );
            }
        },
        {
            field: "membership_state",
            headerName: "Status",
            width: 130,
            renderCell: (params) => (
                <Chip label={params.value || params.row.status} size="small" color={stateColor(params.value)} />
            )
        },
        {
            field: "actions",
            headerName: "Actions",
            width: 165,
            sortable: false,
            renderCell: (params) => (
                <Box>
                    <Tooltip title="View Profile">
                        <IconButton size="small" onClick={() => openDetail(params.row.id)}>
                            <VisibilityIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    {canEdit && (
                        <Tooltip title="Renew Membership">
                            <IconButton size="small" color="success" onClick={() => openRenew(params.row)}>
                                <AutorenewIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                    {canEdit && (
                        <Tooltip title="Edit Member">
                            <IconButton size="small" color="primary" onClick={() => navigate(`/members/edit/${params.row.id}`)}>
                                <EditIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                    {canDelete && (
                        <Tooltip title="Delete Member">
                            <IconButton size="small" color="error" onClick={() => handleDelete(params.row)}>
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>
            )
        }
    ];

    return (
        <Box sx={{ maxWidth: 1320, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2.5, flexWrap: "wrap", gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>Members</Typography>
                    <Typography variant="body2" color="text.secondary">
                        View, search, renew and manage all gym members.
                    </Typography>
                </Box>
                {canCreate && (
                    <AppButton text="Add Member" startIcon={<AddIcon />} onClick={() => navigate("/members/add")} />
                )}
            </Box>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3, mb: 2 }}>
                <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                        {FILTERS.map((f) => (
                            <Chip
                                key={f.key}
                                label={f.label}
                                color={statusFilter === f.key ? "primary" : "default"}
                                variant={statusFilter === f.key ? "filled" : "outlined"}
                                onClick={() => setStatusFilter(f.key)}
                                clickable
                            />
                        ))}
                    </Box>
                    <Box sx={{ display: "flex", gap: 1, minWidth: { xs: "100%", sm: 320 } }}>
                        <AppTextField
                            label="Search Name / Phone / ID"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && loadMembers(search, statusFilter)}
                        />
                        <AppButton text="Search" onClick={() => loadMembers(search, statusFilter)} />
                    </Box>
                </Box>
            </Paper>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3 }}>
                <DataGrid
                    rows={members}
                    columns={columns}
                    loading={loading}
                    autoHeight
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                    disableRowSelectionOnClick
                />
            </Paper>

            {/* Member Profile Modal */}
            <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>
                    Member Profile — {detailData?.member?.name} ({detailData?.member?.member_code})
                </DialogTitle>
                <DialogContent dividers>
                    {detailData?.member && (
                        <Box>
                            <Grid container spacing={2} sx={{ mb: 2 }}>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <Typography variant="caption" color="text.secondary">Phone</Typography>
                                    <Typography fontWeight={600}>{detailData.member.phone}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <Typography variant="caption" color="text.secondary">Plan</Typography>
                                    <Typography fontWeight={600}>{detailData.member.plan_name}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <Typography variant="caption" color="text.secondary">Expiry Date</Typography>
                                    <Typography fontWeight={600}>{String(detailData.member.plan_expiry_date || "-")}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <Typography variant="caption" color="text.secondary">Total Paid</Typography>
                                    <Typography fontWeight={600} color="success.main">₹{Number(detailData.member.paid_amount || 0).toLocaleString("en-IN")}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <Typography variant="caption" color="text.secondary">Pending Due</Typography>
                                    <Typography fontWeight={600} color="error.main">₹{Number(detailData.member.due_amount || 0).toLocaleString("en-IN")}</Typography>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <Typography variant="caption" color="text.secondary">Trainer</Typography>
                                    <Typography fontWeight={600}>{detailData.member.trainer_name || "Unassigned"}</Typography>
                                </Grid>
                            </Grid>

                            <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, mb: 1 }}>Payment History</Typography>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Receipt</TableCell>
                                        <TableCell>Date</TableCell>
                                        <TableCell>Type</TableCell>
                                        <TableCell>Mode</TableCell>
                                        <TableCell align="right">Paid</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(detailData.payments || []).map((p) => (
                                        <TableRow key={p.id}>
                                            <TableCell>{p.receipt_no}</TableCell>
                                            <TableCell>{String(p.payment_date).slice(0, 10)}</TableCell>
                                            <TableCell>{p.payment_type}</TableCell>
                                            <TableCell>{p.payment_mode}</TableCell>
                                            <TableCell align="right">₹{Number(p.paid_amount || 0).toLocaleString("en-IN")}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Close" variant="outlined" onClick={() => setDetailOpen(false)} />
                </DialogActions>
            </Dialog>

            {/* Renew Modal */}
            <Dialog open={renewOpen} onClose={() => setRenewOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Renew Membership — {renewTarget?.name}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12 }}>
                            <AppDropdown
                                label="Select Plan"
                                required
                                value={renewForm.planId}
                                options={plans.map((p) => ({
                                    value: String(p.id),
                                    label: `${p.plan_name} (₹${p.price} / ${p.duration_days}d)`
                                }))}
                                onChange={(e) => {
                                    const found = plans.find((p) => String(p.id) === String(e.target.value));
                                    setRenewForm({
                                        ...renewForm,
                                        planId: e.target.value,
                                        paidAmount: found ? String(found.price) : renewForm.paidAmount
                                    });
                                }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDatePicker
                                label="Start Date"
                                value={renewForm.startDate}
                                onChange={(e) => setRenewForm({ ...renewForm, startDate: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDropdown
                                label="Payment Mode"
                                value={renewForm.paymentMode}
                                options={[
                                    { value: "CASH", label: "Cash" },
                                    { value: "UPI", label: "UPI" },
                                    { value: "CARD", label: "Card" },
                                    { value: "BANK_TRANSFER", label: "Bank Transfer" }
                                ]}
                                onChange={(e) => setRenewForm({ ...renewForm, paymentMode: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Discount (₹)"
                                type="number"
                                value={renewForm.discountAmount}
                                onChange={(e) => setRenewForm({ ...renewForm, discountAmount: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Paid Amount (₹)"
                                type="number"
                                value={renewForm.paidAmount}
                                onChange={(e) => setRenewForm({ ...renewForm, paidAmount: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <AppTextField
                                label="Remarks"
                                value={renewForm.remarks}
                                onChange={(e) => setRenewForm({ ...renewForm, remarks: e.target.value })}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Cancel" variant="outlined" onClick={() => setRenewOpen(false)} />
                    <AppButton text="Renew & Collect" onClick={handleRenewSave} />
                </DialogActions>
            </Dialog>

            <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
