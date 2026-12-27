package com.example.gym_app.workout;

import com.example.gym_app.exercise.Equipment;
import com.example.gym_app.exercise.Exercise;
import com.example.gym_app.exercise.MovementPattern;
import com.example.gym_app.profile.Goal;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class WorkoutResponseTest {

    @Test
    void mapsWorkoutAndRowsInOrder() {
        Workout workout = new Workout(1L, Goal.MUSCLE, 60);

        WorkoutExercise row1 = filledRow(workout, 1L);
        WorkoutExercise row2 = skippedRow(workout, 2L);

        WorkoutResponse response = WorkoutResponse.from(workout, List.of(row1, row2), Map.of());

        assertEquals(workout.getCreatedAt(), response.createdAt());
        assertEquals(2, response.slots().size());
        assertFalse(response.slots().get(0).skipped());
        assertEquals("Goblet Squat", response.slots().get(0).exercise().name());
        assertTrue(response.slots().get(1).skipped());
    }

    @Test
    void nextWorkoutIsPossibleSixHoursAfterThisOne() {
        Workout workout = new Workout(1L, Goal.MUSCLE, 60);

        WorkoutResponse response = WorkoutResponse.from(workout, List.of(), Map.of());

        assertEquals(workout.getCreatedAt().plus(Duration.ofHours(6)), response.nextWorkoutAt());
    }

    @Test
    void attachesLoggedSetsToTheirOwnSlotOnly() {
        Workout workout = new Workout(1L, Goal.MUSCLE, 60);

        WorkoutExercise row1 = filledRow(workout, 1L);
        WorkoutExercise row2 = skippedRow(workout, 2L);


        Map<Long, List<LoggedSetResponse>> loggedSetsBySlotId = Map.of(
                1L, List.of(new LoggedSetResponse(20.0, 12))
        );

        WorkoutResponse response = WorkoutResponse.from(workout, List.of(row1, row2), loggedSetsBySlotId);

        assertEquals(1, response.slots().get(0).loggedSets().size());
        assertEquals(20.0, response.slots().get(0).loggedSets().get(0).weightKg());
        assertEquals(12, response.slots().get(0).loggedSets().get(0).reps());

        assertTrue(response.slots().get(1).loggedSets().isEmpty());
    }

    private WorkoutExercise filledRow(Workout workout, Long id) {
        Exercise squat = new Exercise();
        squat.setName("Goblet Squat");
        squat.setMovementPattern(MovementPattern.SQUAT);
        squat.setEquipment(Equipment.DUMBBELL);
        squat.setCompound(true);

        WorkoutExercise row = new WorkoutExercise(
                workout, 1, MovementPattern.SQUAT, squat, 3, 8, 12, null, null
        );
        ReflectionTestUtils.setField(row, "id", id);
        return row;
    }

    private WorkoutExercise skippedRow(Workout workout, Long id) {
        WorkoutExercise row = new WorkoutExercise(
                workout, 2, MovementPattern.PULL, null, 3, 8, 12, null, null
        );
        ReflectionTestUtils.setField(row, "id", id);
        return row;
    }
}