package com.gym.powergym.attendance;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class AttendanceService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public AttendanceService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public List<Map<String, Object>> listAttendance(String dateStr, String search) {
        permissionService.requirePermission("ATTENDANCE", "VIEW");
        AuthUserPrincipal user = permissionService.currentUser();

        LocalDate date = (dateStr != null && !dateStr.isBlank()) ? LocalDate.parse(dateStr.trim()) : LocalDate.now();
        StringBuilder sql = new StringBuilder(
                """
                SELECT a.*, m.plan_name, m.plan_expiry_date, m.status AS member_status
                FROM attendance a
                LEFT JOIN members m ON m.id = a.member_id
                WHERE a.site_code = ? AND a.attendance_date = ?
                """
        );
        List<Object> params = new ArrayList<>();
        params.add(user.getSiteCode());
        params.add(Date.valueOf(date));

        if (search != null && !search.isBlank()) {
            String like = "%" + search.trim().toLowerCase() + "%";
            sql.append(" AND (LOWER(a.member_name) LIKE ? OR LOWER(COALESCE(a.member_phone,'')) LIKE ? OR LOWER(COALESCE(a.member_code,'')) LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
        }
        sql.append(" ORDER BY a.check_in_time DESC, a.id DESC");
        return jdbcTemplate.queryForList(sql.toString(), params.toArray());
    }

    public Map<String, Object> checkIn(Map<String, Object> body) {
        permissionService.requirePermission("ATTENDANCE", "CREATE");
        AuthUserPrincipal user = permissionService.currentUser();

        Integer memberId = body.get("memberId") != null ? Integer.parseInt(String.valueOf(body.get("memberId"))) : null;
        if (memberId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Member is required for check-in");
        }

        List<Map<String, Object>> members = jdbcTemplate.queryForList(
                "SELECT * FROM members WHERE id = ? AND site_code = ?",
                memberId, user.getSiteCode()
        );
        if (members.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Member not found");
        }
        Map<String, Object> member = members.get(0);

        LocalDate today = LocalDate.now();
        Integer openCheckIns = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM attendance WHERE member_id = ? AND attendance_date = ? AND status = 'CHECKED_IN' AND site_code = ?",
                Integer.class,
                memberId, Date.valueOf(today), user.getSiteCode()
        );
        if (openCheckIns != null && openCheckIns > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Member is already checked in today");
        }

        boolean expired = false;
        Date expirySql = (Date) member.get("plan_expiry_date");
        if (expirySql != null && expirySql.toLocalDate().isBefore(today)) {
            expired = true;
        }

        String remarks = body.get("remarks") != null ? String.valueOf(body.get("remarks")).trim() : "";
        if (expired && remarks.isBlank()) {
            remarks = "Membership expired on " + expirySql;
        }

        Timestamp now = Timestamp.from(Instant.now());
        jdbcTemplate.update(
                """
                INSERT INTO attendance
                (member_id, member_code, member_name, member_phone, attendance_date, check_in_time, status, remarks, site_code, marked_by)
                VALUES (?, ?, ?, ?, ?, ?, 'CHECKED_IN', ?, ?, ?)
                """,
                memberId, member.get("member_code"), member.get("name"), member.get("phone"),
                Date.valueOf(today), now, remarks, user.getSiteCode(), user.getUserName()
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("expiredWarning", expired);
        res.put("message", expired
                ? "Checked in with warning: Membership expired on " + expirySql
                : "Check-in marked successfully");
        return res;
    }

    public Map<String, Object> checkOut(Integer id) {
        permissionService.requirePermission("ATTENDANCE", "EDIT");
        AuthUserPrincipal user = permissionService.currentUser();

        int updated = jdbcTemplate.update(
                "UPDATE attendance SET check_out_time = ?, status = 'CHECKED_OUT' WHERE id = ? AND site_code = ? AND status = 'CHECKED_IN'",
                Timestamp.from(Instant.now()), id, user.getSiteCode()
        );
        if (updated == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Active check-in record not found");
        }
        return Map.of("success", true, "message", "Check-out marked successfully");
    }

    public Map<String, Object> deleteAttendance(Integer id) {
        permissionService.requirePermission("ATTENDANCE", "DELETE");
        AuthUserPrincipal user = permissionService.currentUser();

        int updated = jdbcTemplate.update("DELETE FROM attendance WHERE id = ? AND site_code = ?", id, user.getSiteCode());
        if (updated == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Attendance record not found");
        }
        return Map.of("success", true, "message", "Attendance record deleted");
    }
}
