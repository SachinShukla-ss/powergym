package com.gym.powergym.users;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/menus")
    public Map<String, Object> getAllMenus() {
        return Map.of("success", true, "menus", userService.getAllMenusMaster());
    }

    @GetMapping
    public Map<String, Object> listUsers() {
        return Map.of("success", true, "users", userService.listUsers());
    }

    @PostMapping
    public Map<String, Object> createUser(@RequestBody Map<String, Object> body) {
        return userService.createUser(body);
    }

    @PutMapping("/{id}")
    public Map<String, Object> updateUser(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        return userService.updateUser(id, body);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> deleteUser(@PathVariable Integer id) {
        return userService.deleteUser(id);
    }

    @GetMapping("/{id}/permissions")
    public Map<String, Object> getUserPermissions(@PathVariable Integer id) {
        return userService.getUserPermissions(id);
    }

    @PutMapping("/{id}/permissions")
    public Map<String, Object> saveUserPermissions(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        Object permsObj = body.get("permissions");
        List<?> perms = permsObj instanceof List<?> list ? list : List.of();
        return userService.saveUserPermissions(id, perms);
    }
}
