package com.gym.powergym.dashboard;

import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public DashboardService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public Map<String, Object> getSummary() {
        permissionService.requirePermission("DASHBOARD", "VIEW");
        AuthUserPrincipal user = permissionService.currentUser();
        String site = user.getSiteCode();

        Integer totalMembers = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM members WHERE site_code = ?",
                Integer.class, site
        );
        Integer activeMembers = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM members WHERE site_code = ? AND status = 'ACTIVE' AND (plan_expiry_date IS NULL OR plan_expiry_date >= CURRENT_DATE)",
                Integer.class, site
        );
        Integer expiredMembers = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM members WHERE site_code = ? AND status <> 'INACTIVE' AND plan_expiry_date IS NOT NULL AND plan_expiry_date < CURRENT_DATE",
                Integer.class, site
        );
        Integer expiringSoonCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM members WHERE site_code = ? AND status = 'ACTIVE' AND plan_expiry_date IS NOT NULL AND plan_expiry_date >= CURRENT_DATE AND plan_expiry_date <= CURRENT_DATE + INTERVAL '7 days'",
                Integer.class, site
        );
        Integer todayCheckIns = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM attendance WHERE site_code = ? AND attendance_date = CURRENT_DATE",
                Integer.class, site
        );
        Integer activeTrainers = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM trainers WHERE site_code = ? AND status = 'ACTIVE'",
                Integer.class, site
        );
        BigDecimal monthlyRevenue = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(paid_amount), 0) FROM payments WHERE site_code = ? AND DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE)",
                BigDecimal.class, site
        );
        BigDecimal todayRevenue = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(paid_amount), 0) FROM payments WHERE site_code = ? AND payment_date = CURRENT_DATE",
                BigDecimal.class, site
        );
        BigDecimal pendingDues = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(due_amount), 0) FROM members WHERE site_code = ? AND COALESCE(due_amount, 0) > 0",
                BigDecimal.class, site
        );

        List<Map<String, Object>> expiringSoonList = jdbcTemplate.queryForList(
                """
                SELECT id, member_code, name, phone, plan_name, plan_expiry_date, due_amount
                FROM members
                WHERE site_code = ? AND status = 'ACTIVE' AND plan_expiry_date IS NOT NULL
                  AND plan_expiry_date >= CURRENT_DATE AND plan_expiry_date <= CURRENT_DATE + INTERVAL '7 days'
                ORDER BY plan_expiry_date ASC
                LIMIT 10
                """,
                site
        );

        List<Map<String, Object>> recentPayments = jdbcTemplate.queryForList(
                """
                SELECT id, receipt_no, member_name, plan_name, paid_amount, payment_mode, payment_date, payment_type
                FROM payments
                WHERE site_code = ?
                ORDER BY payment_date DESC, id DESC
                LIMIT 8
                """,
                site
        );

        List<Map<String, Object>> recentCheckIns = jdbcTemplate.queryForList(
                """
                SELECT id, member_code, member_name, member_phone, check_in_time, check_out_time, status
                FROM attendance
                WHERE site_code = ? AND attendance_date = CURRENT_DATE
                ORDER BY check_in_time DESC
                LIMIT 8
                """,
                site
        );

        List<Map<String, Object>> monthlyTrend = jdbcTemplate.queryForList(
                """
                SELECT TO_CHAR(DATE_TRUNC('month', payment_date), 'Mon YY') AS month_label,
                       DATE_TRUNC('month', payment_date) AS month_dt,
                       COALESCE(SUM(paid_amount), 0) AS revenue
                FROM payments
                WHERE site_code = ? AND payment_date >= CURRENT_DATE - INTERVAL '6 months'
                GROUP BY DATE_TRUNC('month', payment_date)
                ORDER BY month_dt ASC
                """,
                site
        );

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalMembers", totalMembers != null ? totalMembers : 0);
        stats.put("activeMembers", activeMembers != null ? activeMembers : 0);
        stats.put("expiredMembers", expiredMembers != null ? expiredMembers : 0);
        stats.put("expiringSoonCount", expiringSoonCount != null ? expiringSoonCount : 0);
        stats.put("todayCheckIns", todayCheckIns != null ? todayCheckIns : 0);
        stats.put("activeTrainers", activeTrainers != null ? activeTrainers : 0);
        stats.put("monthlyRevenue", monthlyRevenue != null ? monthlyRevenue : BigDecimal.ZERO);
        stats.put("todayRevenue", todayRevenue != null ? todayRevenue : BigDecimal.ZERO);
        stats.put("pendingDues", pendingDues != null ? pendingDues : BigDecimal.ZERO);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("stats", stats);
        res.put("expiringSoonList", expiringSoonList);
        res.put("recentPayments", recentPayments);
        res.put("recentCheckIns", recentCheckIns);
        res.put("monthlyTrend", monthlyTrend);
        return res;
    }
}
