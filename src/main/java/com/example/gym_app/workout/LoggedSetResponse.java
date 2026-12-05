package com.example.gym_app.workout;

public record LoggedSetResponse(Double weightKg, int reps) {

    public static LoggedSetResponse from(SetLog setLog) {
        return new LoggedSetResponse(setLog.getWeightKg(), setLog.getReps());
    }
}