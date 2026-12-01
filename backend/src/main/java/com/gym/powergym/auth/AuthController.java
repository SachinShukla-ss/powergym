package com.gym.powergym.auth;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> request) {
        return authService.login(request.get("userName"), request.get("password"));
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        return authService.getCurrentUserProfile();
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(@RequestBody Map<String, String> request) {
        return authService.changePassword(request.get("currentPassword"), request.get("newPassword"));
    }
}
