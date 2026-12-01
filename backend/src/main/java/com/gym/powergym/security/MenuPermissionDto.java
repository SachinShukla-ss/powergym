package com.gym.powergym.security;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MenuPermissionDto {
    private String menuCode;
    private String menuName;
    private String routePath;
    private String iconName;
    private int displayOrder;
    private boolean canView;
    private boolean canCreate;
    private boolean canEdit;
    private boolean canDelete;
}
