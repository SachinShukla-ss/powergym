import { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    Box,
    Chip,
    Grid,
    Paper,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tabs,
    Typography
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import AppDatePicker from "../../components/common/AppDatePicker";
import AppButton from "../../components/common/AppButton";

export default function Reports() {
    const today = new Date().toISOString().slice(0, 10);
    const firstOfMonth = today.slice(0, 8) + "01";

    const [fromDate, setFromDate] = useState(firstOfMonth);
    const [toDate, setToDate] = useState(today);
    const dateRef = useRef({ fromDate: firstOfMonth, toDate: today });
    dateRef.current = { fromDate, toDate };
    const [tab, setTab] = useState(0);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    const loadReports = useCallback(async () => {
        setError("");
        try {
            const res = await apiCall(HttpMethod.GET, "/reports", null, dateRef.current);
            setData(res);
        } catch (err) {
            setError(err?.response?.data?.message || "Failed to load reports");
        }
    }, []);

    useEffect(() => {
        loadReports();
    }, [loadReports]);

    const exportCsv = (rows, filename) => {
        if (!rows || rows.length === 0) return;
        const headers = Object.keys(rows[0]);
        const csvLines = [
            headers.join(","),
            ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))
        ];
        const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    };

    const revenueRows = data?.revenueRows || [];
    const pendingDues = data?.pendingDues || [];
    const expiringOrExpired = data?.expiringOrExpired || [];
    const attendanceSummary = data?.attendanceSummary || [];

    return (
        <Box sx={{ maxWidth: 1320, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, flexWrap: "wrap", gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>Reports & Analytics</Typography>
                    <Typography variant="body2" color="text.secondary">
                        Revenue collection, pending dues, expiring memberships and attendance summary.
                    </Typography>
                </Box>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3, mb: 2.5 }}>
                <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                        <AppDatePicker label="From Date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                        <AppDatePicker label="To Date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                        <AppButton text="Generate" fullWidth onClick={loadReports} />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: { md: "right" } }}>
                        <Typography variant="body2" color="text.secondary">Total Revenue (Period)</Typography>
                        <Typography variant="h5" fontWeight={800} color="primary">
                            ₹{Number(data?.totalRevenue || 0).toLocaleString("en-IN")}
                        </Typography>
                    </Grid>
                </Grid>

                {(data?.modeBreakdown || []).length > 0 && (
                    <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mt: 2 }}>
                        {data.modeBreakdown.map((m) => (
                            <Chip
                                key={m.payment_mode}
                                label={`${m.payment_mode}: ₹${Number(m.total_amount || 0).toLocaleString("en-IN")} (${m.tx_count} tx)`}
                                variant="outlined"
                                color="primary"
                            />
                        ))}
                    </Box>
                )}
            </Paper>

            <Paper elevation={1} sx={{ borderRadius: 3, overflow: "hidden" }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 2, pt: 1, borderBottom: "1px solid #e2e8f0", flexWrap: "wrap" }}>
                    <Tabs value={tab} onChange={(_, v) => setTab(v)}>
                        <Tab label={`Revenue (${revenueRows.length})`} />
                        <Tab label={`Pending Dues (${pendingDues.length})`} />
                        <Tab label={`Expiring / Expired (${expiringOrExpired.length})`} />
                        <Tab label={`Attendance (${attendanceSummary.length})`} />
                    </Tabs>
                    <AppButton
                        text="Export CSV"
                        size="small"
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={() => {
                            if (tab === 0) exportCsv(revenueRows, "revenue_report.csv");
                            if (tab === 1) exportCsv(pendingDues, "pending_dues.csv");
                            if (tab === 2) exportCsv(expiringOrExpired, "expiring_members.csv");
                            if (tab === 3) exportCsv(attendanceSummary, "attendance_summary.csv");
                        }}
                    />
                </Box>

                <Box sx={{ p: 2, overflowX: "auto" }}>
                    {tab === 0 && (
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Receipt</TableCell>
                                    <TableCell>Date</TableCell>
                                    <TableCell>Member</TableCell>
                                    <TableCell>Plan</TableCell>
                                    <TableCell>Mode</TableCell>
                                    <TableCell align="right">Paid</TableCell>
                                    <TableCell align="right">Due</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {revenueRows.map((r, i) => (
                                    <TableRow key={i}>
                                        <TableCell>{r.receipt_no}</TableCell>
                                        <TableCell>{String(r.payment_date).slice(0, 10)}</TableCell>
                                        <TableCell>{r.member_name}</TableCell>
                                        <TableCell>{r.plan_name}</TableCell>
                                        <TableCell>{r.payment_mode}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 600 }}>₹{Number(r.paid_amount || 0).toLocaleString("en-IN")}</TableCell>
                                        <TableCell align="right">₹{Number(r.due_amount || 0).toLocaleString("en-IN")}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}

                    {tab === 1 && (
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>Member</TableCell>
                                    <TableCell>Phone</TableCell>
                                    <TableCell>Plan</TableCell>
                                    <TableCell align="right">Total Fee</TableCell>
                                    <TableCell align="right">Paid</TableCell>
                                    <TableCell align="right">Pending Due</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {pendingDues.map((m) => (
                                    <TableRow key={m.id}>
                                        <TableCell>{m.member_code}</TableCell>
                                        <TableCell>{m.name}</TableCell>
                                        <TableCell>{m.phone}</TableCell>
                                        <TableCell>{m.plan_name}</TableCell>
                                        <TableCell align="right">₹{Number(m.total_fee || 0).toLocaleString("en-IN")}</TableCell>
                                        <TableCell align="right">₹{Number(m.paid_amount || 0).toLocaleString("en-IN")}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 700, color: "error.main" }}>
                                            ₹{Number(m.due_amount || 0).toLocaleString("en-IN")}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}

                    {tab === 2 && (
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>ID</TableCell>
                                    <TableCell>Member</TableCell>
                                    <TableCell>Phone</TableCell>
                                    <TableCell>Plan</TableCell>
                                    <TableCell>Expiry Date</TableCell>
                                    <TableCell>State</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {expiringOrExpired.map((m) => (
                                    <TableRow key={m.id}>
                                        <TableCell>{m.member_code}</TableCell>
                                        <TableCell>{m.name}</TableCell>
                                        <TableCell>{m.phone}</TableCell>
                                        <TableCell>{m.plan_name}</TableCell>
                                        <TableCell>{String(m.plan_expiry_date).slice(0, 10)}</TableCell>
                                        <TableCell>
                                            <Chip label={m.expiry_state} size="small" color={m.expiry_state === "EXPIRED" ? "error" : "warning"} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}

                    {tab === 3 && (
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Date</TableCell>
                                    <TableCell align="right">Total Check-Ins</TableCell>
                                    <TableCell align="right">Checked Out</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {attendanceSummary.map((a, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell>{String(a.attendance_date).slice(0, 10)}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 600 }}>{a.total_checkins}</TableCell>
                                        <TableCell align="right">{a.checked_out_count}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </Box>
            </Paper>
        </Box>
    );
}
