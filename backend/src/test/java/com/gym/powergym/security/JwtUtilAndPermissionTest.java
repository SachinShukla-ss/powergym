package com.gym.powergym.security;

import com.gym.powergym.common.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilAndPermissionTest {

    @Test
    void jwtGenerateAndValidateAndRejectTampered() {
        JwtUtil jwtUtil = new JwtUtil("TestSecretKeyForUnitTestsOnly123456!", 3600_000L);
        String token = jwtUtil.generateToken(7, "rahul", "STAFF", "PG001");
        assertNotNull(token);

        JwtUtil.TokenClaims claims = jwtUtil.validateAndParse(token);
        assertNotNull(claims);
        assertEquals(7, claims.userId());
        assertEquals("rahul", claims.userName());
        assertEquals("STAFF", claims.role());
        assertEquals("PG001", claims.siteCode());

        String tampered = token.substring(0, token.length() - 2) + "xx";
        assertNull(jwtUtil.validateAndParse(tampered));
    }

    @Test
    void rootHasAllPermissionsWhileStaffOnlyHasGrantedMenus() {
        PermissionService service = new PermissionService(null);

        AuthUserPrincipal root = new AuthUserPrincipal(
                1, "root", "Root", null, "9999999999", "ROOT", "PG001", "PowerGym",
                true, List.of(), Map.of()
        );
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(root, null));
        assertDoesNotThrow(() -> service.requirePermission("USER_PERMISSIONS", "DELETE"));
        assertDoesNotThrow(() -> service.requirePermission("PAYMENTS", "CREATE"));

        MenuPermissionDto membersViewOnly = new MenuPermissionDto(
                "MEMBERS", "Members", "/members", "Group", 2, true, false, false, false
        );
        AuthUserPrincipal staff = new AuthUserPrincipal(
                2, "staff1", "Staff 1", null, "8888888888", "STAFF", "PG001", "PowerGym",
                false, List.of(membersViewOnly), Map.of("MEMBERS", membersViewOnly)
        );
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(staff, null));

        assertDoesNotThrow(() -> service.requirePermission("MEMBERS", "VIEW"));
        assertThrows(ApiException.class, () -> service.requirePermission("MEMBERS", "DELETE"));
        assertThrows(ApiException.class, () -> service.requirePermission("PAYMENTS", "VIEW"));
        assertThrows(ApiException.class, () -> service.requirePermission("USER_PERMISSIONS", "VIEW"));

        SecurityContextHolder.clearContext();
    }
}
