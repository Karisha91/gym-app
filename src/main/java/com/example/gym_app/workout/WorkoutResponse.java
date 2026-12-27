package com.example.gym_app.workout;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record WorkoutResponse(
        Long id,
        Instant createdAt,
        // From this time on, "Generate workout" makes a new workout.
        Instant nextWorkoutAt,
        List<WorkoutSlotResponse> slots
) {

    public static WorkoutResponse from(
            Workout workout,
            List<WorkoutExercise> rows,
            Map<Long, List<LoggedSetResponse>> loggedSetsBySlotId
    ) {
        List<WorkoutSlotResponse> slots = rows.stream()
                .map(row -> WorkoutSlotResponse.from(
                        row,
                        loggedSetsBySlotId.getOrDefault(row.getId(), List.of())
                ))
                .toList();

        Instant nextWorkoutAt = workout.getCreatedAt().plus(WorkoutRules.REUSE_WINDOW);

        return new WorkoutResponse(workout.getId(), workout.getCreatedAt(), nextWorkoutAt, slots);
    }
}