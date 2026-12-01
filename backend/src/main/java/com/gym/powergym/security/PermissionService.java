package com.gym.powergym.security;

import com.gym.powergym.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PermissionService {

    private final JdbcTemplate jdbcTemplate;

    public PermissionService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public AuthUserPrincipal loadPrincipalByUserId(Integer userId) {
        List<Map<String, Object>> users = jdbcTemplate.queryForList(
                "SELECT id, user_name, user_description, email, mobile, role, site_code, site_name, status FROM users_master WHERE id = ?",
                userId
        );
        if (users.isEmpty()) {
            return null;
        }
        Map<String, Object> u = users.get(0);
        int status = u.get("status") != null ? ((Number) u.get("status")).intValue() : 0;
        if (status != 1) {
            return null;
        }

        String role = String.valueOf(u.get("role"));
        boolean isRoot = "ROOT".equalsIgnoreCase(role);

        List<MenuPermissionDto> allowedMenus = loadEffectiveMenusForUser(userId, isRoot);
        Map<String, MenuPermissionDto> permMap = new LinkedHashMap<>();
        for (MenuPermissionDto dto : allowedMenus) {
            permMap.put(dto.getMenuCode(), dto);
        }

        return new AuthUserPrincipal(
                ((Number) u.get("id")).intValue(),
                (String) u.get("user_name"),
                (String) u.get("user_description"),
                (String) u.get("email"),
                (String) u.get("mobile"),
                role,
                (String) u.get("site_code"),
                (String) u.get("site_name"),
                isRoot,
                allowedMenus,
                permMap
        );
    }

    public List<MenuPermissionDto> loadEffectiveMenusForUser(Integer userId, boolean isRoot) {
        if (isRoot) {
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
                            true, true, true, true
                    )
            );
        }

        return jdbcTemplate.query(
                """
                SELECT m.menu_code, m.menu_name, m.route_path, m.icon_name, m.display_order,
                       p.can_view, p.can_create, p.can_edit, p.can_delete
                FROM menus_master m
                INNER JOIN user_menu_permissions p ON p.menu_code = m.menu_code
                WHERE m.status = 1 AND p.user_id = ? AND p.can_view = TRUE
                ORDER BY m.display_order ASC, m.id ASC
                """,
                (rs, rowNum) -> new MenuPermissionDto(
                        rs.getString("menu_code"),
                        rs.getString("menu_name"),
                        rs.getString("route_path"),
                        rs.getString("icon_name"),
                        rs.getInt("display_order"),
                        rs.getBoolean("can_view"),
                        rs.getBoolean("can_create"),
                        rs.getBoolean("can_edit"),
                        rs.getBoolean("can_delete")
                ),
                userId
        );
    }

    public AuthUserPrincipal currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthUserPrincipal principal)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return principal;
    }

    public void requirePermission(String menuCode, String action) {
        AuthUserPrincipal user = currentUser();
        if (user.isRoot()) {
            return;
        }
        MenuPermissionDto perm = user.getPermissionMap().get(menuCode);
        if (perm == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied for menu: " + menuCode);
        }
        boolean allowed = switch (action.toUpperCase()) {
            case "VIEW" -> perm.isCanView();
            case "CREATE" -> perm.isCanCreate();
            case "EDIT" -> perm.isCanEdit();
            case "DELETE" -> perm.isCanDelete();
            default -> false;
        };
        if (!allowed) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have " + action + " permission for " + menuCode);
        }
    }

    public void requireAnyViewPermission(String... menuCodes) {
        requireAnyPermission("VIEW", menuCodes);
    }

    public void requireAnyPermissionCreate(String... menuCodes) {
        requireAnyPermission("CREATE", menuCodes);
    }

    public void requireAnyPermissionEdit(String... menuCodes) {
        requireAnyPermission("EDIT", menuCodes);
    }

    public void requireAnyPermission(String action, String... menuCodes) {
        AuthUserPrincipal user = currentUser();
        if (user.isRoot()) {
            return;
        }
        for (String code : menuCodes) {
            MenuPermissionDto perm = user.getPermissionMap().get(code);
            if (perm != null) {
                boolean ok = switch (action.toUpperCase()) {
                    case "VIEW" -> perm.isCanView();
                    case "CREATE" -> perm.isCanCreate();
                    case "EDIT" -> perm.isCanEdit();
                    case "DELETE" -> perm.isCanDelete();
                    default -> false;
                };
                if (ok) {
                    return;
                }
            }
        }
        throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
    }
}
