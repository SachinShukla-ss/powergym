package com.gym.powergym.payments;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class PaymentService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public PaymentService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public List<Map<String, Object>> listPayments(String search, String mode, String fromDate, String toDate) {
        permissionService.requirePermission("PAYMENTS", "VIEW");
        AuthUserPrincipal user = permissionService.currentUser();

        StringBuilder sql = new StringBuilder("SELECT * FROM payments WHERE site_code = ?");
        List<Object> params = new ArrayList<>();
        params.add(user.getSiteCode());

        if (search != null && !search.isBlank()) {
            String like = "%" + search.trim().toLowerCase() + "%";
            sql.append(" AND (LOWER(member_name) LIKE ? OR LOWER(COALESCE(member_phone,'')) LIKE ? OR LOWER(receipt_no) LIKE ?)");
            params.add(like);
            params.add(like);
            params.add(like);
        }
        if (mode != null && !mode.isBlank() && !"ALL".equalsIgnoreCase(mode)) {
            sql.append(" AND UPPER(payment_mode) = ?");
            params.add(mode.trim().toUpperCase());
        }
        if (fromDate != null && !fromDate.isBlank()) {
            sql.append(" AND payment_date >= ?");
            params.add(Date.valueOf(LocalDate.parse(fromDate.trim())));
        }
        if (toDate != null && !toDate.isBlank()) {
            sql.append(" AND payment_date <= ?");
            params.add(Date.valueOf(LocalDate.parse(toDate.trim())));
        }

        sql.append(" ORDER BY payment_date DESC, id DESC");
        return jdbcTemplate.queryForList(sql.toString(), params.toArray());
    }

    @Transactional
    public Map<String, Object> collectDueOrPayment(Map<String, Object> body) {
        permissionService.requirePermission("PAYMENTS", "CREATE");
        AuthUserPrincipal user = permissionService.currentUser();

        Integer memberId = body.get("memberId") != null ? Integer.parseInt(String.valueOf(body.get("memberId"))) : null;
        if (memberId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Member is required");
        }

        List<Map<String, Object>> members = jdbcTemplate.queryForList(
                "SELECT * FROM members WHERE id = ? AND site_code = ?",
                memberId, user.getSiteCode()
        );
        if (members.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Member not found");
        }
        Map<String, Object> member = members.get(0);

        BigDecimal paidAmount = body.get("paidAmount") != null && !String.valueOf(body.get("paidAmount")).isBlank()
                ? new BigDecimal(String.valueOf(body.get("paidAmount"))) : BigDecimal.ZERO;
        if (paidAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Paid amount must be greater than 0");
        }

        String paymentMode = body.get("paymentMode") != null && !String.valueOf(body.get("paymentMode")).isBlank()
                ? String.valueOf(body.get("paymentMode")).toUpperCase() : "CASH";
        String paymentType = body.get("paymentType") != null && !String.valueOf(body.get("paymentType")).isBlank()
                ? String.valueOf(body.get("paymentType")).toUpperCase() : "DUE_CLEARANCE";
        LocalDate paymentDate = body.get("paymentDate") != null && !String.valueOf(body.get("paymentDate")).isBlank()
                ? LocalDate.parse(String.valueOf(body.get("paymentDate"))) : LocalDate.now();
        String remarks = body.get("remarks") != null ? String.valueOf(body.get("remarks")).trim() : "";

        BigDecimal existingPaid = member.get("paid_amount") != null ? (BigDecimal) member.get("paid_amount") : BigDecimal.ZERO;
        BigDecimal existingDue = member.get("due_amount") != null ? (BigDecimal) member.get("due_amount") : BigDecimal.ZERO;
        BigDecimal remainingDue = existingDue.subtract(paidAmount).max(BigDecimal.ZERO);

        jdbcTemplate.update(
                "UPDATE members SET paid_amount = ?, due_amount = ?, modify_by = ?, modify_dt = ? WHERE id = ? AND site_code = ?",
                existingPaid.add(paidAmount), remainingDue, user.getUserName(), Timestamp.from(Instant.now()), memberId, user.getSiteCode()
        );

        String receiptNo = "RCP-" + paymentDate.format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + memberId + "-" + (System.currentTimeMillis() % 1000);
        jdbcTemplate.update(
                """
                INSERT INTO payments
                (receipt_no, member_id, member_name, member_phone, plan_id, plan_name, payment_type,
                 plan_amount, discount_amount, paid_amount, due_amount, payment_mode, payment_date,
                 remarks, site_code, prepared_by, prepared_dt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                receiptNo, memberId, member.get("name"), member.get("phone"),
                member.get("plan_id"), member.get("plan_name"), paymentType,
                existingDue.compareTo(BigDecimal.ZERO) > 0 ? existingDue : paidAmount,
                paidAmount, remainingDue, paymentMode, Date.valueOf(paymentDate),
                remarks, user.getSiteCode(), user.getUserName(), Timestamp.from(Instant.now())
        );

        return Map.of("success", true, "message", "Payment recorded successfully", "receiptNo", receiptNo, "remainingDue", remainingDue);
    }

    public Map<String, Object> deletePayment(Integer id) {
        permissionService.requirePermission("PAYMENTS", "DELETE");
        AuthUserPrincipal user = permissionService.currentUser();
        int updated = jdbcTemplate.update("DELETE FROM payments WHERE id = ? AND site_code = ?", id, user.getSiteCode());
        if (updated == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Payment record not found");
        }
        return Map.of("success", true, "message", "Payment deleted successfully");
    }
}
