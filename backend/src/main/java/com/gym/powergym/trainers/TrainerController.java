package com.gym.powergym.trainers;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/trainers")
public class TrainerController {

    private final TrainerService trainerService;

    public TrainerController(TrainerService trainerService) {
        this.trainerService = trainerService;
    }

    @GetMapping
    public Map<String, Object> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return Map.of("success", true, "trainers", trainerService.listTrainers(activeOnly));
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        return trainerService.createTrainer(body);
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        return trainerService.updateTrainer(id, body);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Integer id) {
        return trainerService.deleteTrainer(id);
    }
}
