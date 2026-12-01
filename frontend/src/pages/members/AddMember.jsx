import { useEffect, useMemo, useState } from "react";
import {
    Alert,
    Box,
    Grid,
    IconButton,
    Paper,
    Snackbar,
    Typography
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useNavigate, useParams } from "react-router-dom";
import useEnterKeyFocus from "../../components/common/useEnterKeyFocus";
import AppTextField from "../../components/common/AppTextField";
import AppDropdown from "../../components/common/AppDropdown";
import AppDatePicker from "../../components/common/AppDatePicker";
import AppButton from "../../components/common/AppButton";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import "./addMember.css";

const EMPTY_FORM = {
    firstName: "",
    lastName: "",
    mobileNo: "",
    email: "",
    gender: "",
    dob: "",
    joiningDate: new Date().toISOString().slice(0, 10),
    planId: "",
    trainerId: "",
    height: "",
    weight: "",
    bloodGroup: "",
    emergencyName: "",
    emergencyMobile: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    discountAmount: "0",
    paidAmount: "",
    paymentMode: "CASH",
    remarks: "",
    status: "ACTIVE"
};

export default function AddMember() {
    const { id } = useParams();
    const isEdit = Boolean(id);
    const handleFormEnter = useEnterKeyFocus();
    const navigate = useNavigate();

    const [memberData, setMemberData] = useState(EMPTY_FORM);
    const [plans, setPlans] = useState([]);
    const [trainers, setTrainers] = useState([]);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    useEffect(() => {
        const loadDropdowns = async () => {
            try {
                const [planRes, trainerRes] = await Promise.all([
                    apiCall(HttpMethod.GET, "/plans?activeOnly=true"),
                    apiCall(HttpMethod.GET, "/trainers?activeOnly=true")
                ]);
                setPlans(planRes?.plans || []);
                setTrainers(trainerRes?.trainers || []);
            } catch {
                // Handled gracefully if dropdown data fails
            }
        };
        loadDropdowns();
    }, []);

    useEffect(() => {
        if (!isEdit) return;
        const loadMember = async () => {
            try {
                const res = await apiCall(HttpMethod.GET, `/members/${id}`);
                const m = res?.member;
                if (m) {
                    setMemberData({
                        ...EMPTY_FORM,
                        firstName: m.first_name || m.name || "",
                        lastName: m.last_name || "",
                        mobileNo: m.phone || "",
                        email: m.email || "",
                        gender: m.gender || "",
                        dob: m.dob ? String(m.dob).slice(0, 10) : "",
                        joiningDate: m.joining_date ? String(m.joining_date).slice(0, 10) : "",
                        planId: m.plan_id ? String(m.plan_id) : "",
                        trainerId: m.trainer_id ? String(m.trainer_id) : "",
                        height: m.height_cm || "",
                        weight: m.weight_kg || "",
                        bloodGroup: m.blood_group || "",
                        emergencyName: m.emergency_name || "",
                        emergencyMobile: m.emergency_mobile || "",
                        address: m.address || "",
                        city: m.city || "",
                        state: m.state || "",
                        pincode: m.pincode || "",
                        status: m.status || "ACTIVE"
                    });
                }
            } catch (err) {
                showToast(err?.response?.data?.message || "Failed to load member", "error");
            }
        };
        loadMember();
    }, [id, isEdit]);

    const handleChange = (field, value) => {
        setMemberData((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const selectedPlan = useMemo(
        () => plans.find((p) => String(p.id) === String(memberData.planId)),
        [plans, memberData.planId]
    );

    const calculatedSummary = useMemo(() => {
        if (!selectedPlan) return { price: 0, net: 0, due: 0, expiry: "-" };
        const price = Number(selectedPlan.price || 0);
        const discount = Number(memberData.discountAmount || 0);
        const net = Math.max(0, price - discount);
        const paid = memberData.paidAmount === "" ? net : Number(memberData.paidAmount || 0);
        const due = Math.max(0, net - paid);
        let expiry = "-";
        if (memberData.joiningDate && selectedPlan.duration_days) {
            const d = new Date(memberData.joiningDate);
            if (!Number.isNaN(d.getTime())) {
                d.setDate(d.getDate() + Number(selectedPlan.duration_days));
                expiry = d.toISOString().slice(0, 10);
            }
        }
        return { price, net, paid, due, expiry };
    }, [selectedPlan, memberData.discountAmount, memberData.paidAmount, memberData.joiningDate]);

    const genderList = [
        { value: "M", label: "Male" },
        { value: "F", label: "Female" },
        { value: "O", label: "Other" }
    ];

    const planOptions = plans.map((p) => ({
        value: String(p.id),
        label: `${p.plan_name} (₹${Number(p.price).toLocaleString("en-IN")} / ${p.duration_days}d)`
    }));

    const trainerOptions = trainers.map((t) => ({
        value: String(t.id),
        label: `${t.name}${t.specialization ? ` - ${t.specialization}` : ""}`
    }));

    const bloodGroupList = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => ({
        value: bg,
        label: bg
    }));

    const handleSave = async () => {
        if (!memberData.firstName.trim()) {
            showToast("First Name is required", "error");
            return;
        }
        if (!memberData.mobileNo.trim()) {
            showToast("Mobile Number is required", "error");
            return;
        }
        if (!isEdit && !memberData.planId) {
            showToast("Please select a Membership Plan", "error");
            return;
        }

        setSaving(true);
        try {
            if (isEdit) {
                await apiCall(HttpMethod.PUT, `/members/${id}`, memberData);
                showToast("Member updated successfully");
                setTimeout(() => navigate("/members"), 600);
            } else {
                const payload = {
                    ...memberData,
                    paidAmount: memberData.paidAmount === "" ? calculatedSummary.net : memberData.paidAmount
                };
                const res = await apiCall(HttpMethod.POST, "/members", payload);
                showToast(`Member registered (${res?.memberCode || ""})!`);
                setMemberData(EMPTY_FORM);
            }
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to save member", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleClose = () => {
        navigate(-1);
    };

    const handleReset = () => {
        setMemberData(EMPTY_FORM);
    };

    return (
        <Box className="member-page">
            <Paper className="member-card" elevation={1} onKeyDown={handleFormEnter}>
                <Box className="member-card-header">
                    <Typography className="page-title">
                        {isEdit ? "Edit Member" : "Add Member"}
                    </Typography>
                    <IconButton className="close-button" onClick={handleClose}>
                        <CloseIcon />
                    </IconButton>
                </Box>

                {/* Personal Information */}
                <Typography className="section-title">Personal Information</Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField
                            label="First Name"
                            required
                            value={memberData.firstName}
                            onChange={(e) => handleChange("firstName", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField
                            label="Last Name"
                            value={memberData.lastName}
                            onChange={(e) => handleChange("lastName", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField
                            label="Mobile Number"
                            required
                            maxLength={15}
                            value={memberData.mobileNo}
                            onChange={(e) => handleChange("mobileNo", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField
                            label="Email"
                            value={memberData.email}
                            onChange={(e) => handleChange("email", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppDropdown
                            label="Gender"
                            required
                            value={memberData.gender}
                            options={genderList}
                            onChange={(e) => handleChange("gender", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppDatePicker
                            label="Date Of Birth"
                            value={memberData.dob}
                            onChange={(e) => handleChange("dob", e.target.value)}
                        />
                    </Grid>
                </Grid>

                {/* Membership Information */}
                <Typography className="section-title">Membership Information</Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppDatePicker
                            label="Joining Date"
                            value={memberData.joiningDate}
                            disabled={isEdit}
                            onChange={(e) => handleChange("joiningDate", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppDropdown
                            label="Membership Plan"
                            required={!isEdit}
                            disabled={isEdit}
                            value={memberData.planId}
                            options={planOptions}
                            onChange={(e) => {
                                handleChange("planId", e.target.value);
                                const found = plans.find((p) => String(p.id) === String(e.target.value));
                                if (found) {
                                    handleChange("paidAmount", String(found.price));
                                }
                            }}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppDropdown
                            label="Trainer"
                            value={memberData.trainerId}
                            options={trainerOptions}
                            onChange={(e) => handleChange("trainerId", e.target.value)}
                        />
                    </Grid>
                    {isEdit && (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                            <AppDropdown
                                label="Status"
                                value={memberData.status}
                                options={[
                                    { value: "ACTIVE", label: "Active" },
                                    { value: "INACTIVE", label: "Inactive" }
                                ]}
                                onChange={(e) => handleChange("status", e.target.value)}
                            />
                        </Grid>
                    )}
                </Grid>

                {/* Fee & Payment (only during new admission) */}
                {!isEdit && (
                    <>
                        <Typography className="section-title">Fee & Initial Payment</Typography>
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <AppTextField
                                    label="Discount (₹)"
                                    type="number"
                                    value={memberData.discountAmount}
                                    onChange={(e) => handleChange("discountAmount", e.target.value)}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <AppTextField
                                    label="Paid Amount (₹)"
                                    type="number"
                                    value={memberData.paidAmount}
                                    onChange={(e) => handleChange("paidAmount", e.target.value)}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <AppDropdown
                                    label="Payment Mode"
                                    value={memberData.paymentMode}
                                    options={[
                                        { value: "CASH", label: "Cash" },
                                        { value: "UPI", label: "UPI" },
                                        { value: "CARD", label: "Card" },
                                        { value: "BANK_TRANSFER", label: "Bank Transfer" }
                                    ]}
                                    onChange={(e) => handleChange("paymentMode", e.target.value)}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <Box sx={{ p: 1.25, bgcolor: "#f8fafc", borderRadius: 2, border: "1px solid #e2e8f0" }}>
                                    <Typography variant="caption" color="text.secondary" display="block">
                                        Net: ₹{calculatedSummary.net} | Due: ₹{calculatedSummary.due}
                                    </Typography>
                                    <Typography variant="caption" fontWeight={700} color="primary">
                                        Valid Till: {calculatedSummary.expiry}
                                    </Typography>
                                </Box>
                            </Grid>
                        </Grid>
                    </>
                )}

                {/* Physical Information */}
                <Typography className="section-title">Physical Information</Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField
                            label="Height (CM)"
                            value={memberData.height}
                            onChange={(e) => handleChange("height", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField
                            label="Weight (KG)"
                            value={memberData.weight}
                            onChange={(e) => handleChange("weight", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppDropdown
                            label="Blood Group"
                            value={memberData.bloodGroup}
                            options={bloodGroupList}
                            onChange={(e) => handleChange("bloodGroup", e.target.value)}
                        />
                    </Grid>
                </Grid>

                {/* Emergency Contact */}
                <Typography className="section-title">Emergency Contact</Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <AppTextField
                            label="Contact Name"
                            value={memberData.emergencyName}
                            onChange={(e) => handleChange("emergencyName", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <AppTextField
                            label="Contact Mobile"
                            value={memberData.emergencyMobile}
                            onChange={(e) => handleChange("emergencyMobile", e.target.value)}
                        />
                    </Grid>
                </Grid>

                {/* Address Information */}
                <Typography className="section-title">Address Information</Typography>
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12 }}>
                        <AppTextField
                            label="Address"
                            multiline
                            rows={3}
                            value={memberData.address}
                            onChange={(e) => handleChange("address", e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField label="City" value={memberData.city} onChange={(e) => handleChange("city", e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField label="State" value={memberData.state} onChange={(e) => handleChange("state", e.target.value)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                        <AppTextField label="Pincode" value={memberData.pincode} onChange={(e) => handleChange("pincode", e.target.value)} />
                    </Grid>
                </Grid>

                <Box className="action-container">
                    {!isEdit && <AppButton text="Reset" onClick={handleReset} variant="outlined" />}
                    <AppButton
                        text={saving ? "Saving..." : isEdit ? "Update Member" : "Save Member"}
                        disabled={saving}
                        onClick={handleSave}
                        variant="contained"
                    />
                </Box>
            </Paper>

            <Snackbar
                open={toast.open}
                autoHideDuration={3500}
                onClose={() => setToast({ ...toast, open: false })}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            >
                <Alert severity={toast.severity}>{toast.msg}</Alert>
            </Snackbar>
        </Box>
    );
}
