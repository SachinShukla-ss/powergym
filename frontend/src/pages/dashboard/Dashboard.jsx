import { useEffect, useState } from "react";
import {
    Alert,
    Box,
    Chip,
    CircularProgress,
    Grid,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Typography
} from "@mui/material";
import GroupIcon from "@mui/icons-material/Group";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import { useNavigate } from "react-router-dom";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppButton from "../../components/common/AppButton";

export default function Dashboard() {
    const navigate = useNavigate();
    const { user, hasPermission } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [data, setData] = useState(null);

    const loadSummary = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await apiCall(HttpMethod.GET, "/dashboard/summary");
            setData(res);
        } catch (err) {
            setError(err?.response?.data?.message || "Failed to load dashboard summary");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSummary();
    }, []);

    if (loading) {
        return (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (error) {
        return (
            <Alert severity="error" action={<AppButton text="Retry" size="small" onClick={loadSummary} />}>
                {error}
            </Alert>
        );
    }

    const stats = data?.stats || {};
    const trend = data?.monthlyTrend || [];
    const maxRev = Math.max(1, ...trend.map((t) => Number(t.revenue || 0)));

    const kpis = [
        { label: "Total Members", value: stats.totalMembers ?? 0, icon: <GroupIcon />, color: "#2563eb", bg: "#eff6ff" },
        { label: "Active Members", value: stats.activeMembers ?? 0, icon: <VerifiedUserIcon />, color: "#16a34a", bg: "#f0fdf4" },
        { label: "Expiring Soon (7d)", value: stats.expiringSoonCount ?? 0, icon: <WarningAmberIcon />, color: "#d97706", bg: "#fffbeb" },
        { label: "Expired Plans", value: stats.expiredMembers ?? 0, icon: <EventBusyIcon />, color: "#dc2626", bg: "#fef2f2" },
        { label: "Today's Check-Ins", value: stats.todayCheckIns ?? 0, icon: <AccessTimeIcon />, color: "#0891b2", bg: "#ecfeff" },
        { label: "Monthly Revenue", value: `₹${Number(stats.monthlyRevenue || 0).toLocaleString("en-IN")}`, icon: <CurrencyRupeeIcon />, color: "#7c3aed", bg: "#f5f3ff" },
        { label: "Pending Dues", value: `₹${Number(stats.pendingDues || 0).toLocaleString("en-IN")}`, icon: <AccountBalanceWalletIcon />, color: "#be123c", bg: "#fff1f2" },
        { label: "Active Trainers", value: stats.activeTrainers ?? 0, icon: <FitnessCenterIcon />, color: "#0f766e", bg: "#f0fdfa" }
    ];

    return (
        <Box sx={{ maxWidth: 1320, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 3 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>
                        Dashboard
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Welcome, {user?.userDescription || user?.userName} • {user?.siteName} ({user?.siteCode})
                    </Typography>
                </Box>
                <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                    {hasPermission("ADD_MEMBER", "CREATE") && (
                        <AppButton text="+ Add Member" onClick={() => navigate("/members/add")} />
                    )}
                    {hasPermission("ATTENDANCE", "VIEW") && (
                        <AppButton text="Mark Attendance" variant="outlined" onClick={() => navigate("/attendance")} />
                    )}
                    {hasPermission("USER_PERMISSIONS", "VIEW") && (
                        <AppButton text="Manage Permissions" variant="outlined" color="secondary" onClick={() => navigate("/users")} />
                    )}
                </Box>
            </Box>

            <Grid container spacing={2} sx={{ mb: 3 }}>
                {kpis.map((k) => (
                    <Grid key={k.label} size={{ xs: 12, sm: 6, md: 3 }}>
                        <Paper
                            elevation={1}
                            sx={{
                                p: 2.25,
                                borderRadius: 3,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                borderLeft: `4px solid ${k.color}`
                            }}
                        >
                            <Box>
                                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                    {k.label}
                                </Typography>
                                <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5 }}>
                                    {k.value}
                                </Typography>
                            </Box>
                            <Box
                                sx={{
                                    width: 46,
                                    height: 46,
                                    borderRadius: 2.5,
                                    bgcolor: k.bg,
                                    color: k.color,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}
                            >
                                {k.icon}
                            </Box>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, lg: 7 }}>
                    <Paper elevation={1} sx={{ p: 2.5, borderRadius: 3, height: "100%" }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                            Expiring Soon (Next 7 Days)
                        </Typography>
                        {(data?.expiringSoonList || []).length === 0 ? (
                            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                                No memberships expiring in the next 7 days.
                            </Typography>
                        ) : (
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Member</TableCell>
                                        <TableCell>Phone</TableCell>
                                        <TableCell>Plan</TableCell>
                                        <TableCell>Expiry Date</TableCell>
                                        <TableCell align="right">Due</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(data?.expiringSoonList || []).map((m) => (
                                        <TableRow key={m.id} hover>
                                            <TableCell>
                                                <Typography fontWeight={600} variant="body2">{m.name}</Typography>
                                                <Typography variant="caption" color="text.secondary">{m.member_code}</Typography>
                                            </TableCell>
                                            <TableCell>{m.phone}</TableCell>
                                            <TableCell>{m.plan_name}</TableCell>
                                            <TableCell>
                                                <Chip label={String(m.plan_expiry_date)} size="small" color="warning" />
                                            </TableCell>
                                            <TableCell align="right">₹{Number(m.due_amount || 0).toLocaleString("en-IN")}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, lg: 5 }}>
                    <Paper elevation={1} sx={{ p: 2.5, borderRadius: 3, height: "100%" }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                            Revenue Trend (Last 6 Months)
                        </Typography>
                        {trend.length === 0 ? (
                            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                                No payment history yet.
                            </Typography>
                        ) : (
                            <Box sx={{ display: "flex", alignItems: "flex-end", gap: 2, height: 190, pt: 3 }}>
                                {trend.map((t) => {
                                    const rev = Number(t.revenue || 0);
                                    const pct = Math.max(10, Math.round((rev / maxRev) * 100));
                                    return (
                                        <Box key={t.month_label} sx={{ flex: 1, textAlign: "center" }}>
                                            <Typography variant="caption" fontWeight={600}>
                                                ₹{rev.toLocaleString("en-IN")}
                                            </Typography>
                                            <Box
                                                sx={{
                                                    height: `${pct * 1.2}px`,
                                                    bgcolor: "primary.main",
                                                    borderRadius: "8px 8px 0 0",
                                                    mt: 0.5,
                                                    transition: "height 0.3s ease"
                                                }}
                                            />
                                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                                {t.month_label}
                                            </Typography>
                                        </Box>
                                    );
                                })}
                            </Box>
                        )}
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 6 }}>
                    <Paper elevation={1} sx={{ p: 2.5, borderRadius: 3 }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                            Recent Payments
                        </Typography>
                        {(data?.recentPayments || []).length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No payments recorded yet.</Typography>
                        ) : (
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Receipt</TableCell>
                                        <TableCell>Member</TableCell>
                                        <TableCell>Mode</TableCell>
                                        <TableCell align="right">Paid</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(data?.recentPayments || []).map((p) => (
                                        <TableRow key={p.id}>
                                            <TableCell>{p.receipt_no}</TableCell>
                                            <TableCell>{p.member_name}</TableCell>
                                            <TableCell><Chip label={p.payment_mode} size="small" variant="outlined" /></TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                                                ₹{Number(p.paid_amount || 0).toLocaleString("en-IN")}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 6 }}>
                    <Paper elevation={1} sx={{ p: 2.5, borderRadius: 3 }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                            Today&apos;s Check-Ins
                        </Typography>
                        {(data?.recentCheckIns || []).length === 0 ? (
                            <Typography variant="body2" color="text.secondary">No check-ins marked today.</Typography>
                        ) : (
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Member</TableCell>
                                        <TableCell>Phone</TableCell>
                                        <TableCell>Time</TableCell>
                                        <TableCell>Status</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(data?.recentCheckIns || []).map((a) => (
                                        <TableRow key={a.id}>
                                            <TableCell>{a.member_name}</TableCell>
                                            <TableCell>{a.member_phone}</TableCell>
                                            <TableCell>
                                                {a.check_in_time ? new Date(a.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={a.status}
                                                    size="small"
                                                    color={a.status === "CHECKED_IN" ? "success" : "default"}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
}
