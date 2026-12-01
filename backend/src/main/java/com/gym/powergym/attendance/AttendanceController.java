package com.gym.powergym.attendance;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @GetMapping
    public Map<String, Object> list(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String search
    ) {
        return Map.of("success", true, "attendance", attendanceService.listAttendance(date, search));
    }

    @PostMapping("/check-in")
    public Map<String, Object> checkIn(@RequestBody Map<String, Object> body) {
        return attendanceService.checkIn(body);
    }

    @PostMapping("/check-out/{id}")
    public Map<String, Object> checkOut(@PathVariable Integer id) {
        return attendanceService.checkOut(id);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Integer id) {
        return attendanceService.deleteAttendance(id);
    }
}
