import { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    Autocomplete,
    Box,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Grid,
    IconButton,
    Paper,
    Snackbar,
    TextField,
    Tooltip,
    Typography
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import PrintIcon from "@mui/icons-material/Print";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppTextField from "../../components/common/AppTextField";
import AppDropdown from "../../components/common/AppDropdown";
import AppDatePicker from "../../components/common/AppDatePicker";
import AppButton from "../../components/common/AppButton";

export default function Payments() {
    const { hasPermission } = useAuth();
    const canCreate = hasPermission("PAYMENTS", "CREATE");
    const canDelete = hasPermission("PAYMENTS", "DELETE");

    const [payments, setPayments] = useState([]);
    const [members, setMembers] = useState([]);
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [mode, setMode] = useState("ALL");
    const filterRef = useRef({ search: "", mode: "ALL" });
    filterRef.current = { search, mode };
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    // Collect Payment Modal
    const [collectOpen, setCollectOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState(null);
    const [form, setForm] = useState({
        paidAmount: "",
        paymentMode: "CASH",
        paymentType: "DUE_CLEARANCE",
        paymentDate: new Date().toISOString().slice(0, 10),
        remarks: ""
    });

    // Receipt Modal
    const [receiptRow, setReceiptRow] = useState(null);

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    const loadPayments = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiCall(HttpMethod.GET, "/payments", null, filterRef.current);
            setPayments(res?.payments || []);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load payments", "error");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPayments();
        apiCall(HttpMethod.GET, "/members").then((res) => setMembers(res?.members || [])).catch(() => {});
        apiCall(HttpMethod.GET, "/settings").then((res) => setSettings(res?.settings || null)).catch(() => {});
    }, [loadPayments]);

    const openCollect = () => {
        setSelectedMember(null);
        setForm({
            paidAmount: "",
            paymentMode: "CASH",
            paymentType: "DUE_CLEARANCE",
            paymentDate: new Date().toISOString().slice(0, 10),
            remarks: ""
        });
        setCollectOpen(true);
    };

    const handleSavePayment = async () => {
        if (!selectedMember) {
            showToast("Select a member", "error");
            return;
        }
        if (!form.paidAmount || Number(form.paidAmount) <= 0) {
            showToast("Enter valid amount", "error");
            return;
        }
        try {
            const res = await apiCall(HttpMethod.POST, "/payments", {
                memberId: selectedMember.id,
                ...form
            });
            showToast(`Payment saved! Receipt: ${res?.receiptNo}`);
            setCollectOpen(false);
            loadPayments();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to record payment", "error");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this payment record?")) return;
        try {
            await apiCall(HttpMethod.DELETE, `/payments/${id}`);
            showToast("Payment deleted");
            loadPayments();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to delete", "error");
        }
    };

    const columns = [
        { field: "receipt_no", headerName: "Receipt No", width: 170 },
        { field: "payment_date", headerName: "Date", width: 110, valueFormatter: (v) => (v ? String(v).slice(0, 10) : "-") },
        { field: "member_name", headerName: "Member", flex: 1, minWidth: 150 },
        { field: "plan_name", headerName: "Plan", width: 130 },
        { field: "payment_type", headerName: "Type", width: 145 },
        {
            field: "paid_amount",
            headerName: "Paid",
            width: 110,
            renderCell: (p) => <Typography fontWeight={700} color="success.main">₹{Number(p.value || 0).toLocaleString("en-IN")}</Typography>
        },
        {
            field: "due_amount",
            headerName: "Due",
            width: 100,
            valueFormatter: (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`
        },
        {
            field: "payment_mode",
            headerName: "Mode",
            width: 115,
            renderCell: (p) => <Chip label={p.value} size="small" variant="outlined" />
        },
        {
            field: "actions",
            headerName: "Actions",
            width: 110,
            sortable: false,
            renderCell: (params) => (
                <Box>
                    <Tooltip title="View Receipt">
                        <IconButton size="small" color="primary" onClick={() => setReceiptRow(params.row)}>
                            <ReceiptLongIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    {canDelete && (
                        <Tooltip title="Delete">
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
        <Box sx={{ maxWidth: 1320, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2.5, flexWrap: "wrap", gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>Payments & Receipts</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Track fee collections, clear member dues and print receipts.
                    </Typography>
                </Box>
                {canCreate && (
                    <AppButton text="Collect Payment / Due" startIcon={<AddIcon />} onClick={openCollect} />
                )}
            </Box>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3, mb: 2 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 5 }}>
                        <AppTextField label="Search Receipt / Member / Phone" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                        <AppDropdown
                            label="Payment Mode"
                            value={mode}
                            options={[
                                { value: "ALL", label: "All Modes" },
                                { value: "CASH", label: "Cash" },
                                { value: "UPI", label: "UPI" },
                                { value: "CARD", label: "Card" },
                                { value: "BANK_TRANSFER", label: "Bank Transfer" }
                            ]}
                            onChange={(e) => setMode(e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>
                        <AppButton text="Apply Filter" fullWidth onClick={loadPayments} />
                    </Grid>
                </Grid>
            </Paper>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3 }}>
                <DataGrid
                    rows={payments}
                    columns={columns}
                    loading={loading}
                    autoHeight
                    pageSizeOptions={[10, 25, 50]}
                    initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                    disableRowSelectionOnClick
                />
            </Paper>

            {/* Collect Payment Modal */}
            <Dialog open={collectOpen} onClose={() => setCollectOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Collect Payment / Clear Due</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12 }}>
                            <Autocomplete
                                size="small"
                                options={members}
                                value={selectedMember}
                                onChange={(_, m) => {
                                    setSelectedMember(m);
                                    if (m && Number(m.due_amount || 0) > 0) {
                                        setForm((prev) => ({ ...prev, paidAmount: String(m.due_amount) }));
                                    }
                                }}
                                getOptionLabel={(m) => `${m.name} (${m.phone || ""}) — Due: ₹${Number(m.due_amount || 0)}`}
                                renderInput={(params) => <TextField {...params} label="Select Member" />}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Amount Paid (₹)"
                                type="number"
                                required
                                value={form.paidAmount}
                                onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDropdown
                                label="Payment Mode"
                                value={form.paymentMode}
                                options={[
                                    { value: "CASH", label: "Cash" },
                                    { value: "UPI", label: "UPI" },
                                    { value: "CARD", label: "Card" },
                                    { value: "BANK_TRANSFER", label: "Bank Transfer" }
                                ]}
                                onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDropdown
                                label="Payment Type"
                                value={form.paymentType}
                                options={[
                                    { value: "DUE_CLEARANCE", label: "Due Clearance" },
                                    { value: "OTHER", label: "Other Fee" }
                                ]}
                                onChange={(e) => setForm({ ...form, paymentType: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDatePicker label="Payment Date" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <AppTextField label="Remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Cancel" variant="outlined" onClick={() => setCollectOpen(false)} />
                    <AppButton text="Save Payment" onClick={handleSavePayment} />
                </DialogActions>
            </Dialog>

            {/* Printable Receipt Modal */}
            <Dialog open={Boolean(receiptRow)} onClose={() => setReceiptRow(null)} maxWidth="xs" fullWidth>
                <DialogTitle>Payment Receipt</DialogTitle>
                <DialogContent dividers>
                    {receiptRow && (
                        <Box sx={{ p: 1 }}>
                            <Typography variant="h6" fontWeight={800} align="center">
                                {settings?.site_name || "PowerGym"}
                            </Typography>
                            <Typography variant="caption" display="block" align="center" color="text.secondary">
                                {settings?.address || ""} {settings?.phone ? `• ${settings.phone}` : ""}
                            </Typography>
                            {settings?.gst_number && (
                                <Typography variant="caption" display="block" align="center" color="text.secondary">
                                    GSTIN: {settings.gst_number}
                                </Typography>
                            )}
                            <Divider sx={{ my: 1.5 }} />
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                                <Typography variant="body2" color="text.secondary">Receipt No:</Typography>
                                <Typography variant="body2" fontWeight={700}>{receiptRow.receipt_no}</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                                <Typography variant="body2" color="text.secondary">Date:</Typography>
                                <Typography variant="body2">{String(receiptRow.payment_date).slice(0, 10)}</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                                <Typography variant="body2" color="text.secondary">Member:</Typography>
                                <Typography variant="body2" fontWeight={600}>{receiptRow.member_name}</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                                <Typography variant="body2" color="text.secondary">Plan / Type:</Typography>
                                <Typography variant="body2">{receiptRow.plan_name || receiptRow.payment_type}</Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                                <Typography variant="body2" color="text.secondary">Mode:</Typography>
                                <Typography variant="body2">{receiptRow.payment_mode}</Typography>
                            </Box>
                            <Divider sx={{ my: 1.5 }} />
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                                <Typography variant="subtitle1" fontWeight={700}>Paid Amount:</Typography>
                                <Typography variant="subtitle1" fontWeight={800} color="success.main">
                                    ₹{Number(receiptRow.paid_amount || 0).toLocaleString("en-IN")}
                                </Typography>
                            </Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                                <Typography variant="body2" color="text.secondary">Remaining Due:</Typography>
                                <Typography variant="body2" fontWeight={600}>
                                    ₹{Number(receiptRow.due_amount || 0).toLocaleString("en-IN")}
                                </Typography>
                            </Box>
                            {settings?.receipt_footer && (
                                <Typography variant="caption" display="block" align="center" color="text.secondary" sx={{ mt: 2 }}>
                                    {settings.receipt_footer}
                                </Typography>
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Close" variant="outlined" onClick={() => setReceiptRow(null)} />
                    <AppButton text="Print" startIcon={<PrintIcon />} onClick={() => window.print()} />
                </DialogActions>
            </Dialog>

            <Snackbar open={toast.open} autoHideDuration={3000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
