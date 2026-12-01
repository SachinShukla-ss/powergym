package com.gym.powergym.settings;

import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class SettingsService {

    private final JdbcTemplate jdbcTemplate;
    private final PermissionService permissionService;

    public SettingsService(JdbcTemplate jdbcTemplate, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.permissionService = permissionService;
    }

    public Map<String, Object> getSettings() {
        permissionService.requireAnyViewPermission("SETTINGS", "PAYMENTS", "DASHBOARD", "REPORTS");
        AuthUserPrincipal user = permissionService.currentUser();

        List<Map<String, Object>> list = jdbcTemplate.queryForList(
                "SELECT * FROM gym_settings WHERE site_code = ?",
                user.getSiteCode()
        );
        if (list.isEmpty()) {
            return Map.of(
                    "site_code", user.getSiteCode(),
                    "site_name", user.getSiteName(),
                    "tagline", "Train Hard. Stay Strong.",
                    "currency_symbol", "₹"
            );
        }
        return list.get(0);
    }

    public Map<String, Object> updateSettings(Map<String, Object> body) {
        permissionService.requirePermission("SETTINGS", "EDIT");
        AuthUserPrincipal user = permissionService.currentUser();

        String siteName = str(body.get("siteName"));
        if (siteName.isBlank()) siteName = user.getSiteName();

        String tagline = str(body.get("tagline"));
        String phone = str(body.get("phone"));
        String email = str(body.get("email"));
        String address = str(body.get("address"));
        String gstNumber = str(body.get("gstNumber"));
        String currencySymbol = !str(body.get("currencySymbol")).isBlank() ? str(body.get("currencySymbol")) : "₹";
        String receiptFooter = str(body.get("receiptFooter"));

        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM gym_settings WHERE site_code = ?",
                Integer.class,
                user.getSiteCode()
        );
        Timestamp now = Timestamp.from(Instant.now());
        if (count == null || count == 0) {
            jdbcTemplate.update(
                    """
                    INSERT INTO gym_settings (site_code, site_name, tagline, phone, email, address, gst_number, currency_symbol, receipt_footer, modify_by, modify_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    user.getSiteCode(), siteName, tagline, phone, email, address, gstNumber, currencySymbol, receiptFooter, user.getUserName(), now
            );
        } else {
            jdbcTemplate.update(
                    """
                    UPDATE gym_settings
                    SET site_name = ?, tagline = ?, phone = ?, email = ?, address = ?, gst_number = ?,
                        currency_symbol = ?, receipt_footer = ?, modify_by = ?, modify_dt = ?
                    WHERE site_code = ?
                    """,
                    siteName, tagline, phone, email, address, gstNumber, currencySymbol, receiptFooter, user.getUserName(), now, user.getSiteCode()
            );
        }

        // Keep users_master.site_name in sync for this site
        jdbcTemplate.update("UPDATE users_master SET site_name = ? WHERE site_code = ?", siteName, user.getSiteCode());

        return Map.of("success", true, "message", "Gym settings saved successfully");
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
