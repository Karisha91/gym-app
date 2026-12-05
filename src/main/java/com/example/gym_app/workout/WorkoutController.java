package com.example.gym_app.workout;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workouts")
@RequiredArgsConstructor
public class WorkoutController {

    private final WorkoutService workoutService;
    private final SetLogService setLogService;

    @PostMapping("/generate")
    public WorkoutResponse generate() {
        return workoutService.generate();
    }


    @PutMapping("/{workoutId}/slots/{slotId}/sets")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logSets(
            @PathVariable Long workoutId,
            @PathVariable Long slotId,
            @Valid @RequestBody LogSetsRequest request
    ) {
        setLogService.logSets(workoutId, slotId, request);
    }


    @GetMapping("/latest")
    public WorkoutResponse getLatest() {
        return workoutService.getLatest();
    }

}