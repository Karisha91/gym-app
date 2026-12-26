package com.example.gym_app.workout;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record SetEntry(
        @NotNull
        @PositiveOrZero
        @Max(value = 500, message = "Weight can be at most 500 kg")
        Double weightKg,

        @NotNull
        @Min(1)
        @Max(value = 100, message = "Reps can be at most 100")
        Integer reps
) {}