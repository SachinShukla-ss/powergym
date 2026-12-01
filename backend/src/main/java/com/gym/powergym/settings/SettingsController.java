package com.gym.powergym.settings;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public Map<String, Object> get() {
        return Map.of("success", true, "settings", settingsService.getSettings());
    }

    @PutMapping
    public Map<String, Object> update(@RequestBody Map<String, Object> body) {
        return settingsService.updateSettings(body);
    }
}
