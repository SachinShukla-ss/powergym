import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import { ProtectedRoute, PermissionGuard } from "./routes/ProtectedRoute";
import { useAuth } from "./context/useAuth";

import Login from "./pages/auth/Login";
import Dashboard from "./pages/dashboard/Dashboard";
import MemberList from "./pages/members/MemberList";
import AddMember from "./pages/members/AddMember";
import MembershipPlans from "./pages/plans/MembershipPlans";
import Trainers from "./pages/trainers/Trainers";
import Attendance from "./pages/attendance/Attendance";
import Payments from "./pages/payments/Payments";
import Reports from "./pages/reports/Reports";
import Settings from "./pages/settings/Settings";
import UserPermissions from "./pages/users/UserPermissions";

function HomeRedirect() {
    const { getFirstAllowedRoute } = useAuth();
    return <Navigate to={getFirstAllowedRoute()} replace />;
}

function NoAccessPage() {
    return (
        <PermissionGuard menuCode="__NONE__">
            <div />
        </PermissionGuard>
    );
}

function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />

            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <MainLayout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<HomeRedirect />} />

                <Route
                    path="dashboard"
                    element={
                        <PermissionGuard menuCode="DASHBOARD">
                            <Dashboard />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="members"
                    element={
                        <PermissionGuard menuCode="MEMBERS">
                            <MemberList />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="members/add"
                    element={
                        <PermissionGuard menuCode="ADD_MEMBER">
                            <AddMember />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="members/edit/:id"
                    element={
                        <PermissionGuard anyOf={["MEMBERS", "ADD_MEMBER"]}>
                            <AddMember />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="plans"
                    element={
                        <PermissionGuard menuCode="PLANS">
                            <MembershipPlans />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="trainers"
                    element={
                        <PermissionGuard menuCode="TRAINERS">
                            <Trainers />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="attendance"
                    element={
                        <PermissionGuard menuCode="ATTENDANCE">
                            <Attendance />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="payments"
                    element={
                        <PermissionGuard menuCode="PAYMENTS">
                            <Payments />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="reports"
                    element={
                        <PermissionGuard menuCode="REPORTS">
                            <Reports />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="settings"
                    element={
                        <PermissionGuard menuCode="SETTINGS">
                            <Settings />
                        </PermissionGuard>
                    }
                />
                <Route
                    path="users"
                    element={
                        <PermissionGuard menuCode="USER_PERMISSIONS">
                            <UserPermissions />
                        </PermissionGuard>
                    }
                />
                <Route path="no-access" element={<NoAccessPage />} />
                <Route path="*" element={<HomeRedirect />} />
            </Route>
        </Routes>
    );
}

export default App;
