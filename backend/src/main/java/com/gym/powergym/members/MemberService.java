package com.gym.powergym.members;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class MemberService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public MemberService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public List<Map<String, Object>> listMembers(String search, String filterStatus) {
        permissionService.requireAnyViewPermission("MEMBERS", "ATTENDANCE", "PAYMENTS", "DASHBOARD");
        AuthUserPrincipal user = permissionService.currentUser();

        StringBuilder sql = new StringBuilder(
                """
                SELECT m.*,
                       CASE
                           WHEN m.status = 'INACTIVE' THEN 'INACTIVE'
                           WHEN m.plan_expiry_date IS NOT NULL AND m.plan_expiry_date < CURRENT_DATE THEN 'EXPIRED'
                           WHEN m.plan_expiry_date IS NOT NULL AND m.plan_expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'EXPIRING_SOON'
                           ELSE 'ACTIVE'
                       END AS membership_state
                FROM members m
                WHERE m.site_code = ?
                """
        );
        List<Object> params = new ArrayList<>();
        params.add(user.getSiteCode());

        if (search != null && !search.isBlank()) {
            String like = "%" + search.trim().toLowerCase() + "%";
            sql.append(" AND (LOWER(COALESCE(m.name,'')) LIKE ? OR LOWER(COALESCE(m.phone,'')) LIKE ? OR LOWER(COALESCE(m.member_code,'')) LIKE ? OR LOWER(COALESCE(m.email,'')) LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
        }

        if (filterStatus != null && !filterStatus.isBlank() && !"ALL".equalsIgnoreCase(filterStatus)) {
            switch (filterStatus.toUpperCase()) {
                case "ACTIVE" -> sql.append(" AND m.status = 'ACTIVE' AND (m.plan_expiry_date IS NULL OR m.plan_expiry_date >= CURRENT_DATE)");
                case "EXPIRED" -> sql.append(" AND m.status <> 'INACTIVE' AND m.plan_expiry_date IS NOT NULL AND m.plan_expiry_date < CURRENT_DATE");
                case "EXPIRING_SOON" -> sql.append(" AND m.status = 'ACTIVE' AND m.plan_expiry_date IS NOT NULL AND m.plan_expiry_date >= CURRENT_DATE AND m.plan_expiry_date <= CURRENT_DATE + INTERVAL '7 days'");
                case "INACTIVE" -> sql.append(" AND m.status = 'INACTIVE'");
                case "WITH_DUES" -> sql.append(" AND COALESCE(m.due_amount, 0) > 0");
            }
        }

        sql.append(" ORDER BY m.id DESC");
        return jdbcTemplate.queryForList(sql.toString(), params.toArray());
    }

    public Map<String, Object> getMemberDetail(Integer id) {
        permissionService.requireAnyViewPermission("MEMBERS", "ADD_MEMBER", "PAYMENTS", "ATTENDANCE");
        AuthUserPrincipal user = permissionService.currentUser();

        List<Map<String, Object>> list = jdbcTemplate.queryForList(
                "SELECT * FROM members WHERE id = ? AND site_code = ?",
                id, user.getSiteCode()
        );
        if (list.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Member not found");
        }
        Map<String, Object> member = list.get(0);

        List<Map<String, Object>> payments = jdbcTemplate.queryForList(
                "SELECT * FROM payments WHERE member_id = ? AND site_code = ? ORDER BY payment_date DESC, id DESC LIMIT 20",
                id, user.getSiteCode()
        );
        List<Map<String, Object>> attendance = jdbcTemplate.queryForList(
                "SELECT * FROM attendance WHERE member_id = ? AND site_code = ? ORDER BY attendance_date DESC, id DESC LIMIT 20",
                id, user.getSiteCode()
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("member", member);
        res.put("payments", payments);
        res.put("attendance", attendance);
        return res;
    }

    @Transactional
    public Map<String, Object> createMember(Map<String, Object> body) {
        permissionService.requireAnyPermissionCreate("ADD_MEMBER", "MEMBERS");
        AuthUserPrincipal user = permissionService.currentUser();

        String firstName = str(body.get("firstName"));
        String lastName = str(body.get("lastName"));
        String phone = str(body.get("mobileNo"));
        if (phone.isBlank()) phone = str(body.get("phone"));
        String fullName = (firstName + " " + lastName).trim();
        if (fullName.isBlank()) fullName = str(body.get("name"));

        if (fullName.isBlank() || phone.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "First Name and Mobile Number are required");
        }

        String email = str(body.get("email"));
        String gender = str(body.get("gender"));
        LocalDate dob = parseDate(body.get("dob"));
        LocalDate joiningDate = parseDate(body.get("joiningDate"));
        if (joiningDate == null) joiningDate = LocalDate.now();

        Integer planId = parseInt(body.get("planId"));
        if (planId == null) planId = parseInt(body.get("plan"));

        String planName = "";
        int durationDays = 0;
        BigDecimal planPrice = BigDecimal.ZERO;

        if (planId != null) {
            List<Map<String, Object>> plans = jdbcTemplate.queryForList(
                    "SELECT * FROM membership_plans WHERE id = ? AND site_code = ?",
                    planId, user.getSiteCode()
            );
            if (!plans.isEmpty()) {
                Map<String, Object> p = plans.get(0);
                planName = str(p.get("plan_name"));
                durationDays = ((Number) p.get("duration_days")).intValue();
                planPrice = (BigDecimal) p.get("price");
            }
        }
        if (planName.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid Membership Plan is required");
        }

        LocalDate expiryDate = joiningDate.plusDays(durationDays);

        Integer trainerId = parseInt(body.get("trainerId"));
        if (trainerId == null) trainerId = parseInt(body.get("trainer"));
        String trainerName = "";
        if (trainerId != null) {
            List<Map<String, Object>> trainers = jdbcTemplate.queryForList(
                    "SELECT name FROM trainers WHERE id = ? AND site_code = ?",
                    trainerId, user.getSiteCode()
            );
            if (!trainers.isEmpty()) {
                trainerName = str(trainers.get(0).get("name"));
            }
        }

        BigDecimal discount = parseDecimal(body.get("discountAmount"), BigDecimal.ZERO);
        BigDecimal netFee = planPrice.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal paidAmount = body.containsKey("paidAmount") && !str(body.get("paidAmount")).isBlank()
                ? parseDecimal(body.get("paidAmount"), BigDecimal.ZERO)
                : netFee;
        BigDecimal dueAmount = netFee.subtract(paidAmount).max(BigDecimal.ZERO);
        String paymentMode = !str(body.get("paymentMode")).isBlank() ? str(body.get("paymentMode")).toUpperCase() : "CASH";

        Timestamp now = Timestamp.from(Instant.now());
        String finalFullName = fullName;
        String finalPhone = phone;
        LocalDate finalJoiningDate = joiningDate;
        Integer finalPlanId = planId;
        String finalPlanName = planName;
        Integer finalTrainerId = trainerId;
        String finalTrainerName = trainerName;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    """
                    INSERT INTO members
                    (name, first_name, last_name, phone, email, gender, dob, joining_date,
                     plan_id, plan_name, plan_expiry_date, trainer_id, trainer_name,
                     height_cm, weight_kg, blood_group, emergency_name, emergency_mobile,
                     address, city, state, pincode, total_fee, paid_amount, due_amount,
                     site_code, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, finalFullName);
            ps.setString(2, firstName);
            ps.setString(3, lastName);
            ps.setString(4, finalPhone);
            ps.setString(5, email);
            ps.setString(6, gender);
            ps.setDate(7, dob != null ? Date.valueOf(dob) : null);
            ps.setDate(8, Date.valueOf(finalJoiningDate));
            ps.setObject(9, finalPlanId);
            ps.setString(10, finalPlanName);
            ps.setDate(11, Date.valueOf(expiryDate));
            ps.setObject(12, finalTrainerId);
            ps.setString(13, finalTrainerName);
            ps.setString(14, str(body.get("height")));
            ps.setString(15, str(body.get("weight")));
            ps.setString(16, str(body.get("bloodGroup")));
            ps.setString(17, str(body.get("emergencyName")));
            ps.setString(18, str(body.get("emergencyMobile")));
            ps.setString(19, str(body.get("address")));
            ps.setString(20, str(body.get("city")));
            ps.setString(21, str(body.get("state")));
            ps.setString(22, str(body.get("pincode")));
            ps.setBigDecimal(23, netFee);
            ps.setBigDecimal(24, paidAmount);
            ps.setBigDecimal(25, dueAmount);
            ps.setString(26, user.getSiteCode());
            ps.setString(27, user.getUserName());
            ps.setTimestamp(28, now);
            return ps;
        }, keyHolder);

        Number generatedId = keyHolder.getKeys() != null && keyHolder.getKeys().containsKey("id")
                ? (Number) keyHolder.getKeys().get("id")
                : keyHolder.getKey();
        int memberId = generatedId != null ? generatedId.intValue() : 0;
        String memberCode = String.format("PGM-%04d", memberId);
        jdbcTemplate.update("UPDATE members SET member_code = ? WHERE id = ?", memberCode, memberId);

        String receiptNo = null;
        if (paidAmount.compareTo(BigDecimal.ZERO) > 0 || netFee.compareTo(BigDecimal.ZERO) > 0) {
            receiptNo = "RCP-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + memberId;
            jdbcTemplate.update(
                    """
                    INSERT INTO payments
                    (receipt_no, member_id, member_name, member_phone, plan_id, plan_name, payment_type,
                     plan_amount, discount_amount, paid_amount, due_amount, payment_mode, payment_date,
                     valid_from, valid_to, remarks, site_code, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, 'NEW_MEMBERSHIP', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    receiptNo, memberId, finalFullName, finalPhone, finalPlanId, finalPlanName,
                    planPrice, discount, paidAmount, dueAmount, paymentMode, Date.valueOf(LocalDate.now()),
                    Date.valueOf(finalJoiningDate), Date.valueOf(expiryDate),
                    str(body.get("remarks")), user.getSiteCode(), user.getUserName(), now
            );
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("message", "Member registered successfully");
        res.put("id", memberId);
        res.put("memberCode", memberCode);
        res.put("receiptNo", receiptNo);
        return res;
    }

    @Transactional
    public Map<String, Object> updateMember(Integer id, Map<String, Object> body) {
        permissionService.requireAnyPermissionEdit("MEMBERS", "ADD_MEMBER");
        AuthUserPrincipal user = permissionService.currentUser();

        List<Map<String, Object>> list = jdbcTemplate.queryForList(
                "SELECT * FROM members WHERE id = ? AND site_code = ?",
                id, user.getSiteCode()
        );
        if (list.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Member not found");
        }
        Map<String, Object> old = list.get(0);

        String firstName = body.containsKey("firstName") ? str(body.get("firstName")) : str(old.get("first_name"));
        String lastName = body.containsKey("lastName") ? str(body.get("lastName")) : str(old.get("last_name"));
        String phone = body.containsKey("mobileNo") ? str(body.get("mobileNo"))
                : (body.containsKey("phone") ? str(body.get("phone")) : str(old.get("phone")));
        String fullName = (firstName + " " + lastName).trim();
        if (fullName.isBlank()) fullName = str(old.get("name"));

        Integer trainerId = body.containsKey("trainerId") ? parseInt(body.get("trainerId"))
                : (body.containsKey("trainer") ? parseInt(body.get("trainer")) : (old.get("trainer_id") != null ? ((Number) old.get("trainer_id")).intValue() : null));
        String trainerName = str(old.get("trainer_name"));
        if (trainerId != null) {
            List<Map<String, Object>> tr = jdbcTemplate.queryForList("SELECT name FROM trainers WHERE id = ? AND site_code = ?", trainerId, user.getSiteCode());
            trainerName = !tr.isEmpty() ? str(tr.get(0).get("name")) : "";
        } else {
            trainerName = "";
        }

        LocalDate dob = body.containsKey("dob") ? parseDate(body.get("dob")) : (old.get("dob") != null ? ((Date) old.get("dob")).toLocalDate() : null);
        String status = body.containsKey("status") && !str(body.get("status")).isBlank()
                ? str(body.get("status")).toUpperCase()
                : str(old.get("status"));

        jdbcTemplate.update(
                """
                UPDATE members
                SET name = ?, first_name = ?, last_name = ?, phone = ?, email = ?, gender = ?, dob = ?,
                    trainer_id = ?, trainer_name = ?, height_cm = ?, weight_kg = ?, blood_group = ?,
                    emergency_name = ?, emergency_mobile = ?, address = ?, city = ?, state = ?, pincode = ?,
                    status = ?, modify_by = ?, modify_dt = ?
                WHERE id = ? AND site_code = ?
                """,
                fullName, firstName, lastName, phone,
                body.containsKey("email") ? str(body.get("email")) : str(old.get("email")),
                body.containsKey("gender") ? str(body.get("gender")) : str(old.get("gender")),
                dob != null ? Date.valueOf(dob) : null,
                trainerId, trainerName,
                body.containsKey("height") ? str(body.get("height")) : str(old.get("height_cm")),
                body.containsKey("weight") ? str(body.get("weight")) : str(old.get("weight_kg")),
                body.containsKey("bloodGroup") ? str(body.get("bloodGroup")) : str(old.get("blood_group")),
                body.containsKey("emergencyName") ? str(body.get("emergencyName")) : str(old.get("emergency_name")),
                body.containsKey("emergencyMobile") ? str(body.get("emergencyMobile")) : str(old.get("emergency_mobile")),
                body.containsKey("address") ? str(body.get("address")) : str(old.get("address")),
                body.containsKey("city") ? str(body.get("city")) : str(old.get("city")),
                body.containsKey("state") ? str(body.get("state")) : str(old.get("state")),
                body.containsKey("pincode") ? str(body.get("pincode")) : str(old.get("pincode")),
                status, user.getUserName(), Timestamp.from(Instant.now()), id, user.getSiteCode()
        );

        return Map.of("success", true, "message", "Member updated successfully");
    }

    @Transactional
    public Map<String, Object> renewMembership(Integer id, Map<String, Object> body) {
        permissionService.requireAnyPermissionEdit("MEMBERS", "PAYMENTS");
        AuthUserPrincipal user = permissionService.currentUser();

        List<Map<String, Object>> list = jdbcTemplate.queryForList(
                "SELECT * FROM members WHERE id = ? AND site_code = ?",
                id, user.getSiteCode()
        );
        if (list.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Member not found");
        }
        Map<String, Object> member = list.get(0);

        Integer planId = parseInt(body.get("planId"));
        if (planId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Membership Plan is required");
        }
        List<Map<String, Object>> plans = jdbcTemplate.queryForList(
                "SELECT * FROM membership_plans WHERE id = ? AND site_code = ?",
                planId, user.getSiteCode()
        );
        if (plans.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Selected plan not found");
        }
        Map<String, Object> plan = plans.get(0);
        String planName = str(plan.get("plan_name"));
        int durationDays = ((Number) plan.get("duration_days")).intValue();
        BigDecimal planPrice = (BigDecimal) plan.get("price");

        LocalDate startDate = parseDate(body.get("startDate"));
        if (startDate == null) {
            Date oldExpSql = (Date) member.get("plan_expiry_date");
            if (oldExpSql != null && oldExpSql.toLocalDate().isAfter(LocalDate.now())) {
                startDate = oldExpSql.toLocalDate().plusDays(1);
            } else {
                startDate = LocalDate.now();
            }
        }
        LocalDate newExpiry = startDate.plusDays(durationDays);

        BigDecimal discount = parseDecimal(body.get("discountAmount"), BigDecimal.ZERO);
        BigDecimal netFee = planPrice.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal paidAmount = body.containsKey("paidAmount") && !str(body.get("paidAmount")).isBlank()
                ? parseDecimal(body.get("paidAmount"), BigDecimal.ZERO)
                : netFee;
        BigDecimal newDue = netFee.subtract(paidAmount).max(BigDecimal.ZERO);
        String paymentMode = !str(body.get("paymentMode")).isBlank() ? str(body.get("paymentMode")).toUpperCase() : "CASH";

        BigDecimal existingTotal = member.get("total_fee") != null ? (BigDecimal) member.get("total_fee") : BigDecimal.ZERO;
        BigDecimal existingPaid = member.get("paid_amount") != null ? (BigDecimal) member.get("paid_amount") : BigDecimal.ZERO;
        BigDecimal existingDue = member.get("due_amount") != null ? (BigDecimal) member.get("due_amount") : BigDecimal.ZERO;

        Timestamp now = Timestamp.from(Instant.now());
        jdbcTemplate.update(
                """
                UPDATE members
                SET plan_id = ?, plan_name = ?, plan_expiry_date = ?, status = 'ACTIVE',
                    total_fee = ?, paid_amount = ?, due_amount = ?, modify_by = ?, modify_dt = ?
                WHERE id = ? AND site_code = ?
                """,
                planId, planName, Date.valueOf(newExpiry),
                existingTotal.add(netFee), existingPaid.add(paidAmount), existingDue.add(newDue),
                user.getUserName(), now, id, user.getSiteCode()
        );

        String receiptNo = "RCP-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + id + "-" + (System.currentTimeMillis() % 1000);
        jdbcTemplate.update(
                """
                INSERT INTO payments
                (receipt_no, member_id, member_name, member_phone, plan_id, plan_name, payment_type,
                 plan_amount, discount_amount, paid_amount, due_amount, payment_mode, payment_date,
                 valid_from, valid_to, remarks, site_code, prepared_by, prepared_dt)
                VALUES (?, ?, ?, ?, ?, ?, 'RENEWAL', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                receiptNo, id, str(member.get("name")), str(member.get("phone")), planId, planName,
                planPrice, discount, paidAmount, newDue, paymentMode, Date.valueOf(LocalDate.now()),
                Date.valueOf(startDate), Date.valueOf(newExpiry), str(body.get("remarks")),
                user.getSiteCode(), user.getUserName(), now
        );

        return Map.of(
                "success", true,
                "message", "Membership renewed successfully",
                "newExpiryDate", newExpiry.toString(),
                "receiptNo", receiptNo
        );
    }

    @Transactional
    public Map<String, Object> deleteMember(Integer id) {
        permissionService.requirePermission("MEMBERS", "DELETE");
        AuthUserPrincipal user = permissionService.currentUser();

        int updated = jdbcTemplate.update("DELETE FROM members WHERE id = ? AND site_code = ?", id, user.getSiteCode());
        if (updated == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Member not found");
        }
        return Map.of("success", true, "message", "Member deleted successfully");
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private Integer parseInt(Object o) {
        String s = str(o);
        if (s.isBlank()) return null;
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private LocalDate parseDate(Object o) {
        String s = str(o);
        if (s.isBlank()) return null;
        return LocalDate.parse(s);
    }

    private BigDecimal parseDecimal(Object o, BigDecimal fallback) {
        String s = str(o);
        if (s.isBlank()) return fallback;
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
