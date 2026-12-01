package com.gym.powergym.trainers;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
public class TrainerService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public TrainerService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public List<Map<String, Object>> listTrainers(boolean activeOnly) {
        if (activeOnly) {
            permissionService.requireAnyViewPermission("TRAINERS", "MEMBERS", "ADD_MEMBER");
        } else {
            permissionService.requirePermission("TRAINERS", "VIEW");
        }
        AuthUserPrincipal user = permissionService.currentUser();

        String sql = activeOnly
                ? """
                  SELECT t.*, (SELECT COUNT(*) FROM members m WHERE m.trainer_id = t.id AND m.status = 'ACTIVE') AS active_members_count
                  FROM trainers t
                  WHERE t.site_code = ? AND t.status = 'ACTIVE'
                  ORDER BY t.name ASC
                  """
                : """
                  SELECT t.*, (SELECT COUNT(*) FROM members m WHERE m.trainer_id = t.id AND m.status = 'ACTIVE') AS active_members_count
                  FROM trainers t
                  WHERE t.site_code = ?
                  ORDER BY t.id DESC
                  """;

        return jdbcTemplate.queryForList(sql, user.getSiteCode());
    }

    public Map<String, Object> createTrainer(Map<String, Object> body) {
        permissionService.requirePermission("TRAINERS", "CREATE");
        AuthUserPrincipal user = permissionService.currentUser();

        String name = str(body.get("name"));
        String phone = str(body.get("phone"));
        if (name.isBlank() || phone.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Trainer Name and Phone are required");
        }

        String email = str(body.get("email"));
        String gender = str(body.get("gender"));
        String specialization = str(body.get("specialization"));
        int experienceYears = body.get("experienceYears") != null && !str(body.get("experienceYears")).isBlank()
                ? ((Number) Integer.parseInt(str(body.get("experienceYears")))).intValue() : 0;
        BigDecimal salary = body.get("salary") != null && !str(body.get("salary")).isBlank()
                ? new BigDecimal(str(body.get("salary"))) : BigDecimal.ZERO;
        String shift = str(body.get("shift"));
        LocalDate joiningDate = !str(body.get("joiningDate")).isBlank() ? LocalDate.parse(str(body.get("joiningDate"))) : LocalDate.now();
        String status = !str(body.get("status")).isBlank() ? str(body.get("status")).toUpperCase() : "ACTIVE";

        Timestamp now = Timestamp.from(Instant.now());
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    """
                    INSERT INTO trainers
                    (name, phone, email, gender, specialization, experience_years, salary, shift, joining_date, site_code, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, name);
            ps.setString(2, phone);
            ps.setString(3, email);
            ps.setString(4, gender);
            ps.setString(5, specialization);
            ps.setInt(6, experienceYears);
            ps.setBigDecimal(7, salary);
            ps.setString(8, shift);
            ps.setDate(9, Date.valueOf(joiningDate));
            ps.setString(10, user.getSiteCode());
            ps.setString(11, status);
            ps.setString(12, user.getUserName());
            ps.setTimestamp(13, now);
            return ps;
        }, keyHolder);

        Number id = keyHolder.getKeys() != null && keyHolder.getKeys().containsKey("id")
                ? (Number) keyHolder.getKeys().get("id")
                : keyHolder.getKey();

        return Map.of("success", true, "message", "Trainer added successfully", "id", id != null ? id.intValue() : 0);
    }

    public Map<String, Object> updateTrainer(Integer id, Map<String, Object> body) {
        permissionService.requirePermission("TRAINERS", "EDIT");
        AuthUserPrincipal user = permissionService.currentUser();

        List<Map<String, Object>> existing = jdbcTemplate.queryForList(
                "SELECT * FROM trainers WHERE id = ? AND site_code = ?",
                id, user.getSiteCode()
        );
        if (existing.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Trainer not found");
        }
        Map<String, Object> old = existing.get(0);

        String name = body.containsKey("name") ? str(body.get("name")) : str(old.get("name"));
        String phone = body.containsKey("phone") ? str(body.get("phone")) : str(old.get("phone"));
        String email = body.containsKey("email") ? str(body.get("email")) : str(old.get("email"));
        String gender = body.containsKey("gender") ? str(body.get("gender")) : str(old.get("gender"));
        String specialization = body.containsKey("specialization") ? str(body.get("specialization")) : str(old.get("specialization"));
        int experienceYears = body.get("experienceYears") != null && !str(body.get("experienceYears")).isBlank()
                ? Integer.parseInt(str(body.get("experienceYears")))
                : (old.get("experience_years") != null ? ((Number) old.get("experience_years")).intValue() : 0);
        BigDecimal salary = body.get("salary") != null && !str(body.get("salary")).isBlank()
                ? new BigDecimal(str(body.get("salary")))
                : (old.get("salary") != null ? (BigDecimal) old.get("salary") : BigDecimal.ZERO);
        String shift = body.containsKey("shift") ? str(body.get("shift")) : str(old.get("shift"));
        Date joiningDate = body.containsKey("joiningDate") && !str(body.get("joiningDate")).isBlank()
                ? Date.valueOf(LocalDate.parse(str(body.get("joiningDate"))))
                : (Date) old.get("joining_date");
        String status = body.containsKey("status") ? str(body.get("status")).toUpperCase() : str(old.get("status"));

        jdbcTemplate.update(
                """
                UPDATE trainers
                SET name = ?, phone = ?, email = ?, gender = ?, specialization = ?, experience_years = ?,
                    salary = ?, shift = ?, joining_date = ?, status = ?, modify_by = ?, modify_dt = ?
                WHERE id = ? AND site_code = ?
                """,
                name, phone, email, gender, specialization, experienceYears, salary, shift, joiningDate, status,
                user.getUserName(), Timestamp.from(Instant.now()), id, user.getSiteCode()
        );

        return Map.of("success", true, "message", "Trainer updated successfully");
    }

    public Map<String, Object> deleteTrainer(Integer id) {
        permissionService.requirePermission("TRAINERS", "DELETE");
        AuthUserPrincipal user = permissionService.currentUser();
        int updated = jdbcTemplate.update("DELETE FROM trainers WHERE id = ? AND site_code = ?", id, user.getSiteCode());
        if (updated == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Trainer not found");
        }
        return Map.of("success", true, "message", "Trainer deleted successfully");
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
