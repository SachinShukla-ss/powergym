package com.gym.powergym.auth;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.JwtUtil;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuthService {

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final PermissionService permissionService;

    public AuthService(
            JdbcTemplate jdbcTemplate,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            PermissionService permissionService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.permissionService = permissionService;
    }

    public Map<String, Object> login(String userName, String password) {
        if (userName == null || userName.isBlank() || password == null || password.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User Name and Password are required");
        }

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, user_name, password, role, site_code, status FROM users_master WHERE LOWER(user_name) = LOWER(?)",
                userName.trim()
        );
        if (rows.isEmpty()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        Map<String, Object> userRow = rows.get(0);
        int status = userRow.get("status") != null ? ((Number) userRow.get("status")).intValue() : 0;
        if (status != 1) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account is inactive. Please contact Root Administrator.");
        }

        String storedPassword = (String) userRow.get("password");
        if (storedPassword == null || !passwordEncoder.matches(password, storedPassword)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        Integer userId = ((Number) userRow.get("id")).intValue();
        AuthUserPrincipal principal = permissionService.loadPrincipalByUserId(userId);
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unable to load user profile");
        }

        String token = jwtUtil.generateToken(
                principal.getUserId(),
                principal.getUserName(),
                principal.getRole(),
                principal.getSiteCode()
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("token", token);
        result.put("user", toUserResponse(principal));
        return result;
    }

    public Map<String, Object> getCurrentUserProfile() {
        AuthUserPrincipal principal = permissionService.currentUser();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("user", toUserResponse(principal));
        return result;
    }

    public Map<String, Object> changePassword(String currentPassword, String newPassword) {
        AuthUserPrincipal principal = permissionService.currentUser();
        if (currentPassword == null || currentPassword.isBlank() || newPassword == null || newPassword.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters");
        }

        String stored = jdbcTemplate.queryForObject(
                "SELECT password FROM users_master WHERE id = ?",
                String.class,
                principal.getUserId()
        );
        if (stored == null || !passwordEncoder.matches(currentPassword, stored)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }

        jdbcTemplate.update(
                "UPDATE users_master SET password = ?, modify_by = ?, modify_dt = ? WHERE id = ?",
                passwordEncoder.encode(newPassword),
                principal.getUserName(),
                Timestamp.from(Instant.now()),
                principal.getUserId()
        );

        return Map.of("success", true, "message", "Password updated successfully");
    }

    private Map<String, Object> toUserResponse(AuthUserPrincipal p) {
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("userId", p.getUserId());
        user.put("userName", p.getUserName());
        user.put("userDescription", p.getUserDescription());
        user.put("email", p.getEmail());
        user.put("mobile", p.getMobile());
        user.put("role", p.getRole());
        user.put("siteCode", p.getSiteCode());
        user.put("siteName", p.getSiteName());
        user.put("root", p.isRoot());
        user.put("allowedMenus", p.getAllowedMenus());
        return user;
    }
}
