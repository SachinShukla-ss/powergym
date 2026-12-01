package com.gym.powergym.plans;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class PlanService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public PlanService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public List<Map<String, Object>> listPlans(boolean activeOnly) {
        if (activeOnly) {
            permissionService.requireAnyViewPermission("PLANS", "MEMBERS", "ADD_MEMBER", "PAYMENTS");
        } else {
            permissionService.requirePermission("PLANS", "VIEW");
        }
        AuthUserPrincipal user = permissionService.currentUser();

        String sql = activeOnly
                ? "SELECT * FROM membership_plans WHERE site_code = ? AND status = 'ACTIVE' ORDER BY duration_days ASC, id ASC"
                : "SELECT * FROM membership_plans WHERE site_code = ? ORDER BY duration_days ASC, id ASC";
        return jdbcTemplate.queryForList(sql, user.getSiteCode());
    }

    public Map<String, Object> createPlan(Map<String, Object> body) {
        permissionService.requirePermission("PLANS", "CREATE");
        AuthUserPrincipal user = permissionService.currentUser();

        String planCode = str(body.get("planCode")).toUpperCase();
        String planName = str(body.get("planName"));
        int durationDays = body.get("durationDays") != null ? ((Number) body.get("durationDays")).intValue() : 0;
        BigDecimal price = body.get("price") != null ? new BigDecimal(String.valueOf(body.get("price"))) : BigDecimal.ZERO;
        String description = str(body.get("description"));
        String status = str(body.get("status"));
        if (status.isBlank()) status = "ACTIVE";

        if (planName.isBlank() || durationDays <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Plan Name and positive Duration (days) are required");
        }
        if (planCode.isBlank()) {
            planCode = planName.toUpperCase().replaceAll("[^A-Z0-9]+", "_");
        }

        Timestamp now = Timestamp.from(Instant.now());
        String finalCode = planCode;
        String finalStatus = status.toUpperCase();

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    """
                    INSERT INTO membership_plans
                    (plan_code, plan_name, duration_days, price, description, site_code, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, finalCode);
            ps.setString(2, planName);
            ps.setInt(3, durationDays);
            ps.setBigDecimal(4, price);
            ps.setString(5, description);
            ps.setString(6, user.getSiteCode());
            ps.setString(7, finalStatus);
            ps.setString(8, user.getUserName());
            ps.setTimestamp(9, now);
            return ps;
        }, keyHolder);

        Number id = keyHolder.getKeys() != null && keyHolder.getKeys().containsKey("id")
                ? (Number) keyHolder.getKeys().get("id")
                : keyHolder.getKey();

        return Map.of("success", true, "message", "Plan created successfully", "id", id != null ? id.intValue() : 0);
    }

    public Map<String, Object> updatePlan(Integer id, Map<String, Object> body) {
        permissionService.requirePermission("PLANS", "EDIT");
        AuthUserPrincipal user = permissionService.currentUser();

        List<Map<String, Object>> existing = jdbcTemplate.queryForList(
                "SELECT * FROM membership_plans WHERE id = ? AND site_code = ?",
                id, user.getSiteCode()
        );
        if (existing.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Plan not found");
        }
        Map<String, Object> old = existing.get(0);

        String planCode = body.containsKey("planCode") ? str(body.get("planCode")).toUpperCase() : str(old.get("plan_code"));
        String planName = body.containsKey("planName") ? str(body.get("planName")) : str(old.get("plan_name"));
        int durationDays = body.get("durationDays") != null ? ((Number) body.get("durationDays")).intValue() : ((Number) old.get("duration_days")).intValue();
        BigDecimal price = body.get("price") != null ? new BigDecimal(String.valueOf(body.get("price"))) : (BigDecimal) old.get("price");
        String description = body.containsKey("description") ? str(body.get("description")) : str(old.get("description"));
        String status = body.containsKey("status") ? str(body.get("status")).toUpperCase() : str(old.get("status"));

        jdbcTemplate.update(
                """
                UPDATE membership_plans
                SET plan_code = ?, plan_name = ?, duration_days = ?, price = ?, description = ?, status = ?, modify_by = ?, modify_dt = ?
                WHERE id = ? AND site_code = ?
                """,
                planCode, planName, durationDays, price, description, status, user.getUserName(), Timestamp.from(Instant.now()), id, user.getSiteCode()
        );

        return Map.of("success", true, "message", "Plan updated successfully");
    }

    public Map<String, Object> deletePlan(Integer id) {
        permissionService.requirePermission("PLANS", "DELETE");
        AuthUserPrincipal user = permissionService.currentUser();
        int updated = jdbcTemplate.update(
                "DELETE FROM membership_plans WHERE id = ? AND site_code = ?",
                id, user.getSiteCode()
        );
        if (updated == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Plan not found");
        }
        return Map.of("success", true, "message", "Plan deleted successfully");
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
