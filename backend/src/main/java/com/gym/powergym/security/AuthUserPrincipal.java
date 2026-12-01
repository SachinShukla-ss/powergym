package com.gym.powergym.security;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuthUserPrincipal {
    private Integer userId;
    private String userName;
    private String userDescription;
    private String email;
    private String mobile;
    private String role;
    private String siteCode;
    private String siteName;
    private boolean root;
    private List<MenuPermissionDto> allowedMenus;
    private Map<String, MenuPermissionDto> permissionMap;
}
