package com.gym.powergym.users;

import com.gym.powergym.common.ApiException;
import com.gym.powergym.security.AuthUserPrincipal;
import com.gym.powergym.security.MenuPermissionDto;
import com.gym.powergym.security.PermissionService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class UserService {

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final PermissionService permissionService;

    public UserService(JdbcTemplate jdbcTemplate, PasswordEncoder passwordEncoder, PermissionService permissionService) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
        this.permissionService = permissionService;
    }

    public List<MenuPermissionDto> getAllMenusMaster() {
        permissionService.requirePermission("USER_PERMISSIONS", "VIEW");
        return jdbcTemplate.query(
                """
                SELECT menu_code, menu_name, route_path, icon_name, display_order
                FROM menus_master
                WHERE status = 1
                ORDER BY display_order ASC, id ASC
                """,
                (rs, rowNum) -> new MenuPermissionDto(
                        rs.getString("menu_code"),
                        rs.getString("menu_name"),
                        rs.getString("route_path"),
                        rs.getString("icon_name"),
                        rs.getInt("display_order"),
                        false, false, false, false
                )
        );
    }

    public List<Map<String, Object>> listUsers() {
        permissionService.requirePermission("USER_PERMISSIONS", "VIEW");
        AuthUserPrincipal current = permissionService.currentUser();

        String sql = current.isRoot()
                ? """
                  SELECT u.id, u.user_name, u.user_description, u.email, u.mobile, u.role,
                         u.site_code, u.site_name, u.status, u.prepared_by, u.prepared_dt,
                         (SELECT COUNT(*) FROM user_menu_permissions p WHERE p.user_id = u.id AND p.can_view = TRUE) AS menu_count
                  FROM users_master u
                  ORDER BY CASE WHEN UPPER(u.role) = 'ROOT' THEN 0 ELSE 1 END, u.id DESC
                  """
                : """
                  SELECT u.id, u.user_name, u.user_description, u.email, u.mobile, u.role,
                         u.site_code, u.site_name, u.status, u.prepared_by, u.prepared_dt,
                         (SELECT COUNT(*) FROM user_menu_permissions p WHERE p.user_id = u.id AND p.can_view = TRUE) AS menu_count
                  FROM users_master u
                  WHERE UPPER(u.role) <> 'ROOT' AND u.site_code = ?
                  ORDER BY u.id DESC
                  """;

        return current.isRoot()
                ? jdbcTemplate.queryForList(sql)
                : jdbcTemplate.queryForList(sql, current.getSiteCode());
    }

    @Transactional
    public Map<String, Object> createUser(Map<String, Object> body) {
        permissionService.requirePermission("USER_PERMISSIONS", "CREATE");
        AuthUserPrincipal current = permissionService.currentUser();

        String userName = stringVal(body.get("userName"));
        String userDescription = stringVal(body.get("userDescription"));
        String email = stringVal(body.get("email"));
        String mobile = stringVal(body.get("mobile"));
        String password = stringVal(body.get("password"));
        String role = stringVal(body.get("role"));
        String siteCode = stringVal(body.get("siteCode"));
        String siteName = stringVal(body.get("siteName"));
        int status = body.get("status") != null ? ((Number) body.get("status")).intValue() : 1;

        if (userName.isBlank() || mobile.isBlank() || password.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User Name, Mobile and Password are required");
        }
        if (role.isBlank()) {
            role = "STAFF";
        }
        if ("ROOT".equalsIgnoreCase(role) && !current.isRoot()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only ROOT can create a ROOT user");
        }
        if (siteCode.isBlank()) {
            siteCode = current.getSiteCode();
        }
        if (siteName.isBlank()) {
            siteName = current.getSiteName();
        }

        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users_master WHERE LOWER(user_name) = LOWER(?)",
                Integer.class,
                userName
        );
        if (existing != null && existing > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "User Name already exists");
        }

        Timestamp now = Timestamp.from(Instant.now());
        String encoded = passwordEncoder.encode(password);
        String finalRole = role.toUpperCase();
        String finalSiteCode = siteCode;
        String finalSiteName = siteName;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    """
                    INSERT INTO users_master
                    (user_name, user_description, email, mobile, password, role, site_code, site_name, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, userName);
            ps.setString(2, userDescription);
            ps.setString(3, email);
            ps.setString(4, mobile);
            ps.setString(5, encoded);
            ps.setString(6, finalRole);
            ps.setString(7, finalSiteCode);
            ps.setString(8, finalSiteName);
            ps.setInt(9, status);
            ps.setString(10, current.getUserName());
            ps.setTimestamp(11, now);
            return ps;
        }, keyHolder);

        Number generatedId = keyHolder.getKeys() != null && keyHolder.getKeys().containsKey("id")
                ? (Number) keyHolder.getKeys().get("id")
                : keyHolder.getKey();
        Integer newUserId = generatedId != null ? generatedId.intValue() : null;

        if (newUserId != null && body.get("permissions") instanceof List<?> permList && !"ROOT".equalsIgnoreCase(finalRole)) {
            savePermissionsInternal(newUserId, permList, current.getUserName());
        }

        return Map.of("success", true, "message", "User created successfully", "id", newUserId != null ? newUserId : 0);
    }

    @Transactional
    public Map<String, Object> updateUser(Integer id, Map<String, Object> body) {
        permissionService.requirePermission("USER_PERMISSIONS", "EDIT");
        AuthUserPrincipal current = permissionService.currentUser();

        Map<String, Object> target = findUserOrThrow(id);
        String targetRole = String.valueOf(target.get("role"));
        if ("ROOT".equalsIgnoreCase(targetRole) && !current.isRoot()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only ROOT can modify a ROOT user");
        }

        String userDescription = body.containsKey("userDescription") ? stringVal(body.get("userDescription")) : stringVal(target.get("user_description"));
        String email = body.containsKey("email") ? stringVal(body.get("email")) : stringVal(target.get("email"));
        String mobile = body.containsKey("mobile") ? stringVal(body.get("mobile")) : stringVal(target.get("mobile"));
        String role = body.containsKey("role") ? stringVal(body.get("role")).toUpperCase() : targetRole;
        String siteCode = body.containsKey("siteCode") ? stringVal(body.get("siteCode")) : stringVal(target.get("site_code"));
        String siteName = body.containsKey("siteName") ? stringVal(body.get("siteName")) : stringVal(target.get("site_name"));
        int status = body.get("status") != null ? ((Number) body.get("status")).intValue() : ((Number) target.get("status")).intValue();

        if ("ROOT".equalsIgnoreCase(String.valueOf(target.get("user_name")))) {
            role = "ROOT";
            status = 1; // Keep primary root always active
        }
        if ("ROOT".equalsIgnoreCase(role) && !current.isRoot()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only ROOT can assign ROOT role");
        }

        String password = stringVal(body.get("password"));
        Timestamp now = Timestamp.from(Instant.now());

        if (!password.isBlank()) {
            jdbcTemplate.update(
                    """
                    UPDATE users_master
                    SET user_description = ?, email = ?, mobile = ?, role = ?, site_code = ?, site_name = ?, status = ?, password = ?, modify_by = ?, modify_dt = ?
                    WHERE id = ?
                    """,
                    userDescription, email, mobile, role, siteCode, siteName, status,
                    passwordEncoder.encode(password), current.getUserName(), now, id
            );
        } else {
            jdbcTemplate.update(
                    """
                    UPDATE users_master
                    SET user_description = ?, email = ?, mobile = ?, role = ?, site_code = ?, site_name = ?, status = ?, modify_by = ?, modify_dt = ?
                    WHERE id = ?
                    """,
                    userDescription, email, mobile, role, siteCode, siteName, status,
                    current.getUserName(), now, id
            );
        }

        return Map.of("success", true, "message", "User updated successfully");
    }

    @Transactional
    public Map<String, Object> deleteUser(Integer id) {
        permissionService.requirePermission("USER_PERMISSIONS", "DELETE");
        AuthUserPrincipal current = permissionService.currentUser();

        Map<String, Object> target = findUserOrThrow(id);
        if ("ROOT".equalsIgnoreCase(String.valueOf(target.get("role")))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ROOT user cannot be deleted");
        }
        if (Objects.equals(current.getUserId(), id)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot delete your own account");
        }

        jdbcTemplate.update("DELETE FROM user_menu_permissions WHERE user_id = ?", id);
        jdbcTemplate.update("DELETE FROM users_master WHERE id = ?", id);
        return Map.of("success", true, "message", "User deleted successfully");
    }

    public Map<String, Object> getUserPermissions(Integer userId) {
        permissionService.requirePermission("USER_PERMISSIONS", "VIEW");
        Map<String, Object> target = findUserOrThrow(userId);
        boolean targetIsRoot = "ROOT".equalsIgnoreCase(String.valueOf(target.get("role")));

        List<MenuPermissionDto> allMenus = jdbcTemplate.query(
                """
                SELECT m.menu_code, m.menu_name, m.route_path, m.icon_name, m.display_order,
                       COALESCE(p.can_view, FALSE) AS can_view,
                       COALESCE(p.can_create, FALSE) AS can_create,
                       COALESCE(p.can_edit, FALSE) AS can_edit,
                       COALESCE(p.can_delete, FALSE) AS can_delete
                FROM menus_master m
                LEFT JOIN user_menu_permissions p ON p.menu_code = m.menu_code AND p.user_id = ?
                WHERE m.status = 1
                ORDER BY m.display_order ASC, m.id ASC
                """,
                (rs, rowNum) -> new MenuPermissionDto(
                        rs.getString("menu_code"),
                        rs.getString("menu_name"),
                        rs.getString("route_path"),
                        rs.getString("icon_name"),
                        rs.getInt("display_order"),
                        targetIsRoot || rs.getBoolean("can_view"),
                        targetIsRoot || rs.getBoolean("can_create"),
                        targetIsRoot || rs.getBoolean("can_edit"),
                        targetIsRoot || rs.getBoolean("can_delete")
                ),
                userId
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("userId", userId);
        res.put("userName", target.get("user_name"));
        res.put("role", target.get("role"));
        res.put("isRoot", targetIsRoot);
        res.put("permissions", allMenus);
        return res;
    }

    @Transactional
    public Map<String, Object> saveUserPermissions(Integer userId, List<?> permissions) {
        permissionService.requirePermission("USER_PERMISSIONS", "EDIT");
        AuthUserPrincipal current = permissionService.currentUser();

        if (!current.isRoot()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only ROOT can assign user menu permissions");
        }

        Map<String, Object> target = findUserOrThrow(userId);
        if ("ROOT".equalsIgnoreCase(String.valueOf(target.get("role")))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ROOT user already has all menu permissions by default");
        }

        savePermissionsInternal(userId, permissions, current.getUserName());
        return Map.of("success", true, "message", "Menu permissions updated successfully");
    }

    private void savePermissionsInternal(Integer userId, List<?> permissions, String grantedBy) {
        jdbcTemplate.update("DELETE FROM user_menu_permissions WHERE user_id = ?", userId);
        if (permissions == null) {
            return;
        }
        Timestamp now = Timestamp.from(Instant.now());
        for (Object item : permissions) {
            if (!(item instanceof Map<?, ?> map)) {
                continue;
            }
            String menuCode = stringVal(map.get("menuCode"));
            boolean canView = boolVal(map.get("canView"));
            boolean canCreate = boolVal(map.get("canCreate"));
            boolean canEdit = boolVal(map.get("canEdit"));
            boolean canDelete = boolVal(map.get("canDelete"));

            // If user can create/edit/delete, ensure they can view the menu
            if (canCreate || canEdit || canDelete) {
                canView = true;
            }

            if (!menuCode.isBlank() && canView) {
                jdbcTemplate.update(
                        """
                        INSERT INTO user_menu_permissions
                        (user_id, menu_code, can_view, can_create, can_edit, can_delete, granted_by, granted_dt)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        userId, menuCode, true, canCreate, canEdit, canDelete, grantedBy, now
                );
            }
        }
    }

    private Map<String, Object> findUserOrThrow(Integer id) {
        List<Map<String, Object>> list = jdbcTemplate.queryForList("SELECT * FROM users_master WHERE id = ?", id);
        if (list.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "User not found");
        }
        return list.get(0);
    }

    private String stringVal(Object obj) {
        return obj == null ? "" : String.valueOf(obj).trim();
    }

    private boolean boolVal(Object obj) {
        if (obj instanceof Boolean b) return b;
        if (obj != null) return Boolean.parseBoolean(String.valueOf(obj));
        return false;
    }
}
