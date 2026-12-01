import { useCallback, useEffect, useState } from "react";
import {
    Alert,
    Box,
    Checkbox,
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
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import SecurityIcon from "@mui/icons-material/Security";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { apiCall } from "../../services/apiCall";
import { HttpMethod } from "../../utils/pgEnum";
import { useAuth } from "../../context/useAuth";
import AppTextField from "../../components/common/AppTextField";
import AppDropdown from "../../components/common/AppDropdown";
import AppButton from "../../components/common/AppButton";

const ROLE_OPTIONS = [
    { value: "ADMIN", label: "Admin" },
    { value: "STAFF", label: "Staff" },
    { value: "RECEPTIONIST", label: "Receptionist" },
    { value: "TRAINER", label: "Trainer" }
];

const STATUS_OPTIONS = [
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" }
];

export default function UserPermissions() {
    const { user: currentUser, hasPermission, refreshProfile } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ open: false, msg: "", severity: "success" });

    // Create / Edit User Dialog
    const [userDialogOpen, setUserDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [userForm, setUserForm] = useState({
        userName: "",
        userDescription: "",
        mobile: "",
        email: "",
        password: "",
        role: "STAFF",
        siteCode: currentUser?.siteCode || "PG001",
        siteName: currentUser?.siteName || "PowerGym Main Branch",
        status: "1"
    });

    // Menu Permissions Dialog
    const [permDialogOpen, setPermDialogOpen] = useState(false);
    const [permTarget, setPermTarget] = useState(null);
    const [permRows, setPermRows] = useState([]);
    const [permSaving, setPermSaving] = useState(false);

    const canCreate = hasPermission("USER_PERMISSIONS", "CREATE");
    const canEdit = hasPermission("USER_PERMISSIONS", "EDIT");
    const canDelete = hasPermission("USER_PERMISSIONS", "DELETE");

    const showToast = (msg, severity = "success") => setToast({ open: true, msg, severity });

    const loadUsers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiCall(HttpMethod.GET, "/users");
            setUsers(res?.users || []);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load users", "error");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const openAddUser = () => {
        setEditingUser(null);
        setUserForm({
            userName: "",
            userDescription: "",
            mobile: "",
            email: "",
            password: "",
            role: "STAFF",
            siteCode: currentUser?.siteCode || "PG001",
            siteName: currentUser?.siteName || "PowerGym Main Branch",
            status: "1"
        });
        setUserDialogOpen(true);
    };

    const openEditUser = (u) => {
        setEditingUser(u);
        setUserForm({
            userName: u.user_name || "",
            userDescription: u.user_description || "",
            mobile: u.mobile || "",
            email: u.email || "",
            password: "",
            role: u.role || "STAFF",
            siteCode: u.site_code || "PG001",
            siteName: u.site_name || "",
            status: String(u.status ?? 1)
        });
        setUserDialogOpen(true);
    };

    const handleSaveUser = async () => {
        if (!userForm.userName.trim() || !userForm.mobile.trim()) {
            showToast("User Name and Mobile are required", "error");
            return;
        }
        if (!editingUser && !userForm.password.trim()) {
            showToast("Password is required for new user", "error");
            return;
        }
        try {
            const payload = {
                ...userForm,
                status: Number(userForm.status)
            };
            if (editingUser) {
                await apiCall(HttpMethod.PUT, `/users/${editingUser.id}`, payload);
                showToast("User updated successfully");
            } else {
                await apiCall(HttpMethod.POST, "/users", payload);
                showToast("User created! Now assign their menu permissions.");
            }
            setUserDialogOpen(false);
            loadUsers();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to save user", "error");
        }
    };

    const handleDeleteUser = async (u) => {
        if (!window.confirm(`Delete user "${u.user_name}"?`)) return;
        try {
            await apiCall(HttpMethod.DELETE, `/users/${u.id}`);
            showToast("User deleted");
            loadUsers();
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to delete user", "error");
        }
    };

    const openPermissions = async (u) => {
        try {
            const res = await apiCall(HttpMethod.GET, `/users/${u.id}/permissions`);
            setPermTarget(u);
            setPermRows(res?.permissions || []);
            setPermDialogOpen(true);
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to load user permissions", "error");
        }
    };

    const togglePerm = (menuCode, field) => {
        setPermRows((prev) =>
            prev.map((row) => {
                if (row.menuCode !== menuCode) return row;
                const nextVal = !row[field];
                if (field === "canView" && !nextVal) {
                    return { ...row, canView: false, canCreate: false, canEdit: false, canDelete: false };
                }
                if (field !== "canView" && nextVal) {
                    return { ...row, [field]: true, canView: true };
                }
                return { ...row, [field]: nextVal };
            })
        );
    };

    const setAllPermissions = (mode) => {
        setPermRows((prev) =>
            prev.map((r) => {
                if (mode === "ALL") {
                    return { ...r, canView: true, canCreate: true, canEdit: true, canDelete: true };
                }
                if (mode === "VIEW_ONLY") {
                    return { ...r, canView: true, canCreate: false, canEdit: false, canDelete: false };
                }
                return { ...r, canView: false, canCreate: false, canEdit: false, canDelete: false };
            })
        );
    };

    const handleSavePermissions = async () => {
        if (!permTarget) return;
        setPermSaving(true);
        try {
            await apiCall(HttpMethod.PUT, `/users/${permTarget.id}/permissions`, {
                permissions: permRows
            });
            showToast(`Menu permissions saved for ${permTarget.user_name}`);
            setPermDialogOpen(false);
            loadUsers();
            if (permTarget.id === currentUser?.userId) {
                refreshProfile();
            }
        } catch (err) {
            showToast(err?.response?.data?.message || "Failed to save permissions", "error");
        } finally {
            setPermSaving(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 1250, mx: "auto" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 3 }}>
                <Box>
                    <Typography variant="h4" fontWeight={700}>
                        Users & Menu Permissions
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        ROOT has full access to all menus. Assign specific menu permissions to each user below.
                    </Typography>
                </Box>
                {canCreate && (
                    <AppButton
                        text="Create User"
                        startIcon={<PersonAddIcon />}
                        onClick={openAddUser}
                    />
                )}
            </Box>

            <Paper elevation={1} sx={{ p: 2, borderRadius: 3, overflowX: "auto" }}>
                <Table size="small">
                    <TableHead>
                        <TableRow sx={{ bgcolor: "#f8fafc" }}>
                            <TableCell><strong>User Name</strong></TableCell>
                            <TableCell><strong>Full Name</strong></TableCell>
                            <TableCell><strong>Mobile</strong></TableCell>
                            <TableCell><strong>Role</strong></TableCell>
                            <TableCell><strong>Site</strong></TableCell>
                            <TableCell><strong>Granted Menus</strong></TableCell>
                            <TableCell><strong>Status</strong></TableCell>
                            <TableCell align="right"><strong>Actions</strong></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {!loading && users.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                                    No users found.
                                </TableCell>
                            </TableRow>
                        )}
                        {users.map((u) => {
                            const isRootUser = String(u.role).toUpperCase() === "ROOT";
                            return (
                                <TableRow key={u.id} hover>
                                    <TableCell sx={{ fontWeight: 600 }}>{u.user_name}</TableCell>
                                    <TableCell>{u.user_description || "-"}</TableCell>
                                    <TableCell>{u.mobile}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={u.role}
                                            size="small"
                                            color={isRootUser ? "warning" : "primary"}
                                        />
                                    </TableCell>
                                    <TableCell>{u.site_code} ({u.site_name})</TableCell>
                                    <TableCell>
                                        {isRootUser ? (
                                            <Chip label="ALL MENUS (ROOT)" size="small" color="success" />
                                        ) : (
                                            <Chip label={`${u.menu_count || 0} Menus`} size="small" variant="outlined" />
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={Number(u.status) === 1 ? "Active" : "Inactive"}
                                            size="small"
                                            color={Number(u.status) === 1 ? "success" : "default"}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        {currentUser?.root && (
                                            <Tooltip title="Assign Menu Permissions">
                                                <IconButton color="primary" size="small" onClick={() => openPermissions(u)}>
                                                    <SecurityIcon />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        {canEdit && (
                                            <Tooltip title="Edit User">
                                                <IconButton size="small" onClick={() => openEditUser(u)}>
                                                    <EditIcon />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        {canDelete && !isRootUser && (
                                            <Tooltip title="Delete User">
                                                <IconButton color="error" size="small" onClick={() => handleDeleteUser(u)}>
                                                    <DeleteIcon />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </Paper>

            {/* Create / Edit User Dialog */}
            <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingUser ? `Edit User: ${editingUser.user_name}` : "Create New User"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="User Name"
                                required
                                disabled={Boolean(editingUser)}
                                value={userForm.userName}
                                onChange={(e) => setUserForm({ ...userForm, userName: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Full Name / Description"
                                value={userForm.userDescription}
                                onChange={(e) => setUserForm({ ...userForm, userDescription: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Mobile"
                                required
                                value={userForm.mobile}
                                onChange={(e) => setUserForm({ ...userForm, mobile: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Email"
                                value={userForm.email}
                                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDropdown
                                label="Role"
                                required
                                disabled={String(editingUser?.role).toUpperCase() === "ROOT"}
                                value={userForm.role}
                                options={String(editingUser?.role).toUpperCase() === "ROOT" ? [{ value: "ROOT", label: "ROOT" }] : ROLE_OPTIONS}
                                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppDropdown
                                label="Status"
                                value={userForm.status}
                                options={STATUS_OPTIONS}
                                onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Site Code"
                                value={userForm.siteCode}
                                onChange={(e) => setUserForm({ ...userForm, siteCode: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <AppTextField
                                label="Site Name"
                                value={userForm.siteName}
                                onChange={(e) => setUserForm({ ...userForm, siteName: e.target.value })}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <AppTextField
                                label={editingUser ? "New Password (leave blank to keep unchanged)" : "Password"}
                                type="password"
                                required={!editingUser}
                                value={userForm.password}
                                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Cancel" variant="outlined" onClick={() => setUserDialogOpen(false)} />
                    <AppButton text="Save User" onClick={handleSaveUser} />
                </DialogActions>
            </Dialog>

            {/* Menu Permissions Dialog */}
            <Dialog open={permDialogOpen} onClose={() => setPermDialogOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>
                    Menu Permissions — {permTarget?.user_description || permTarget?.user_name} ({permTarget?.role})
                </DialogTitle>
                <DialogContent dividers>
                    {String(permTarget?.role).toUpperCase() === "ROOT" ? (
                        <Alert severity="info">
                            ROOT user automatically has full access (View, Create, Edit, Delete) to every menu.
                        </Alert>
                    ) : (
                        <>
                            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
                                <AppButton text="Select All" size="small" onClick={() => setAllPermissions("ALL")} />
                                <AppButton text="View Only All" size="small" variant="outlined" onClick={() => setAllPermissions("VIEW_ONLY")} />
                                <AppButton text="Clear All" size="small" variant="outlined" color="error" onClick={() => setAllPermissions("CLEAR")} />
                            </Box>
                            <Table size="small">
                                <TableHead>
                                    <TableRow sx={{ bgcolor: "#f8fafc" }}>
                                        <TableCell><strong>Menu Name</strong></TableCell>
                                        <TableCell><strong>Route</strong></TableCell>
                                        <TableCell align="center"><strong>Show Menu (View)</strong></TableCell>
                                        <TableCell align="center"><strong>Create</strong></TableCell>
                                        <TableCell align="center"><strong>Edit</strong></TableCell>
                                        <TableCell align="center"><strong>Delete</strong></TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {permRows.map((row) => (
                                        <TableRow key={row.menuCode} hover>
                                            <TableCell sx={{ fontWeight: 600 }}>{row.menuName}</TableCell>
                                            <TableCell sx={{ color: "text.secondary", fontSize: 12 }}>{row.routePath}</TableCell>
                                            <TableCell align="center">
                                                <Checkbox
                                                    checked={Boolean(row.canView)}
                                                    onChange={() => togglePerm(row.menuCode, "canView")}
                                                />
                                            </TableCell>
                                            <TableCell align="center">
                                                <Checkbox
                                                    checked={Boolean(row.canCreate)}
                                                    onChange={() => togglePerm(row.menuCode, "canCreate")}
                                                />
                                            </TableCell>
                                            <TableCell align="center">
                                                <Checkbox
                                                    checked={Boolean(row.canEdit)}
                                                    onChange={() => togglePerm(row.menuCode, "canEdit")}
                                                />
                                            </TableCell>
                                            <TableCell align="center">
                                                <Checkbox
                                                    checked={Boolean(row.canDelete)}
                                                    onChange={() => togglePerm(row.menuCode, "canDelete")}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <AppButton text="Close" variant="outlined" onClick={() => setPermDialogOpen(false)} />
                    {String(permTarget?.role).toUpperCase() !== "ROOT" && (
                        <AppButton
                            text={permSaving ? "Saving..." : "Save Permissions"}
                            disabled={permSaving}
                            onClick={handleSavePermissions}
                        />
                    )}
                </DialogActions>
            </Dialog>

            <Snackbar
                open={toast.open}
                autoHideDuration={3500}
                onClose={() => setToast({ ...toast, open: false })}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            >
                <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })}>
                    {toast.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
}
