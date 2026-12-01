package com.gym.powergym.reports;

import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public ReportService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public Map<String, Object> getReports(String fromDateStr, String toDateStr) {
        permissionService.requirePermission("REPORTS", "VIEW");
        AuthUserPrincipal user = permissionService.currentUser();
        String site = user.getSiteCode();

        LocalDate toDate = (toDateStr != null && !toDateStr.isBlank()) ? LocalDate.parse(toDateStr.trim()) : LocalDate.now();
        LocalDate fromDate = (fromDateStr != null && !fromDateStr.isBlank()) ? LocalDate.parse(fromDateStr.trim()) : toDate.withDayOfMonth(1);

        BigDecimal totalRevenue = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(paid_amount), 0) FROM payments WHERE site_code = ? AND payment_date BETWEEN ? AND ?",
                BigDecimal.class, site, Date.valueOf(fromDate), Date.valueOf(toDate)
        );

        List<Map<String, Object>> modeBreakdown = jdbcTemplate.queryForList(
                """
                SELECT payment_mode, COUNT(*) AS tx_count, COALESCE(SUM(paid_amount), 0) AS total_amount
                FROM payments
                WHERE site_code = ? AND payment_date BETWEEN ? AND ?
                GROUP BY payment_mode
                ORDER BY total_amount DESC
                """,
                site, Date.valueOf(fromDate), Date.valueOf(toDate)
        );

        List<Map<String, Object>> revenueRows = jdbcTemplate.queryForList(
                """
                SELECT receipt_no, member_name, member_phone, plan_name, payment_type,
                       plan_amount, discount_amount, paid_amount, due_amount, payment_mode, payment_date
                FROM payments
                WHERE site_code = ? AND payment_date BETWEEN ? AND ?
                ORDER BY payment_date DESC, id DESC
                """,
                site, Date.valueOf(fromDate), Date.valueOf(toDate)
        );

        List<Map<String, Object>> pendingDues = jdbcTemplate.queryForList(
                """
                SELECT id, member_code, name, phone, plan_name, plan_expiry_date, total_fee, paid_amount, due_amount
                FROM members
                WHERE site_code = ? AND COALESCE(due_amount, 0) > 0
                ORDER BY due_amount DESC
                """,
                site
        );

        List<Map<String, Object>> expiringOrExpired = jdbcTemplate.queryForList(
                """
                SELECT id, member_code, name, phone, plan_name, joining_date, plan_expiry_date, status,
                       CASE
                           WHEN plan_expiry_date < CURRENT_DATE THEN 'EXPIRED'
                           ELSE 'EXPIRING_SOON'
                       END AS expiry_state
                FROM members
                WHERE site_code = ? AND status <> 'INACTIVE' AND plan_expiry_date IS NOT NULL
                  AND plan_expiry_date <= CURRENT_DATE + INTERVAL '7 days'
                ORDER BY plan_expiry_date ASC
                """,
                site
        );

        List<Map<String, Object>> attendanceSummary = jdbcTemplate.queryForList(
                """
                SELECT attendance_date, COUNT(*) AS total_checkins,
                       SUM(CASE WHEN status = 'CHECKED_OUT' THEN 1 ELSE 0 END) AS checked_out_count
                FROM attendance
                WHERE site_code = ? AND attendance_date BETWEEN ? AND ?
                GROUP BY attendance_date
                ORDER BY attendance_date DESC
                """,
                site, Date.valueOf(fromDate), Date.valueOf(toDate)
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("fromDate", fromDate.toString());
        res.put("toDate", toDate.toString());
        res.put("totalRevenue", totalRevenue != null ? totalRevenue : BigDecimal.ZERO);
        res.put("modeBreakdown", modeBreakdown);
        res.put("revenueRows", revenueRows);
        res.put("pendingDues", pendingDues);
        res.put("expiringOrExpired", expiringOrExpired);
        res.put("attendanceSummary", attendanceSummary);
        return res;
    }
}
