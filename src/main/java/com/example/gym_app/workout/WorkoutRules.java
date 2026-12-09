package com.example.gym_app.workout;

import com.example.gym_app.exercise.Equipment;
import com.example.gym_app.exercise.Exercise;
import com.example.gym_app.exercise.MovementPattern;
import com.example.gym_app.profile.Goal;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

public class WorkoutRules {

    private static final Map<Integer, Integer> WORKOUT_MINUTES_TO_EXERCISE_COUNT = Map.of(
            30, 4,
            45, 5,
            60, 6,
            75, 7,
            90, 8
    );

    private static final List<SlotSpec> SLOTS = List.of(
            new SlotSpec(MovementPattern.SQUAT, CompoundRule.COMPOUND_ONLY),
            new SlotSpec(MovementPattern.PUSH, CompoundRule.COMPOUND_ONLY),
            new SlotSpec(MovementPattern.HINGE, CompoundRule.COMPOUND_ONLY),
            new SlotSpec(MovementPattern.PULL, CompoundRule.COMPOUND_ONLY),
            new SlotSpec(MovementPattern.CORE, CompoundRule.ANY),
            new SlotSpec(MovementPattern.PULL, CompoundRule.COMPOUND_ONLY),
            new SlotSpec(MovementPattern.PUSH, CompoundRule.ISOLATION_ONLY),
            new SlotSpec(MovementPattern.SQUAT, CompoundRule.ISOLATION_ONLY)
    );

    private static final Map<Goal, SetScheme> COMPOUND_SCHEMES = Map.of(
            Goal.STRENGTH, new SetScheme(3, 5, 5),
            Goal.MUSCLE, new SetScheme(3, 8, 12),
            Goal.FAT_LOSS, new SetScheme(3, 12, 15)
    );

    private static final SetScheme FILLER_SCHEME = new SetScheme(2, 12, 15);

    public static final Duration REUSE_WINDOW = Duration.ofHours(6);

    public static boolean canReuse(Instant createdAt, Instant now) {
        return now.isBefore(createdAt.plus(REUSE_WINDOW));
    }

    public static SetScheme schemeFor(Goal goal, SlotSpec slot) {
        if (slot.compoundRule() == CompoundRule.COMPOUND_ONLY) {
            return COMPOUND_SCHEMES.get(goal);
        } else {
            return FILLER_SCHEME;
        }
    }

    public static int getExerciseCount(int workoutMinutes) {
        Integer exerciseCount = WORKOUT_MINUTES_TO_EXERCISE_COUNT.get(workoutMinutes);
        if (exerciseCount == null) {
            throw new IllegalArgumentException("Invalid workout minutes: " + workoutMinutes);
        }
        return exerciseCount;
    }

    public static List<SlotSpec> getSlotsForMinutes(int workoutMinutes) {
        int count = getExerciseCount(workoutMinutes);
        return SLOTS.subList(0, count);
    }

    public static boolean isValidExerciseForSlot(SlotSpec slotSpec, Exercise exercise) {
        if (slotSpec.pattern() != exercise.getMovementPattern()) {
            return false;
        }

        switch (slotSpec.compoundRule()) {
            case COMPOUND_ONLY:
                return exercise.isCompound();
            case ISOLATION_ONLY:
                return !exercise.isCompound();
            case ANY:
                return true;
            default:
                throw new IllegalArgumentException("Unknown compound rule: " + slotSpec.compoundRule());
        }
    }

    public static List<Exercise> findCandidatesForSlot(SlotSpec slotSpec, List<Exercise> availableExercises) {
        return availableExercises.stream()
                .filter(exercise -> isValidExerciseForSlot(slotSpec, exercise))
                .toList();
    }

    public static Optional<Exercise> pickFirstUnused(
            List<Exercise> candidates,
            List<Exercise> alreadyPicked,
            Set<Long> recentExerciseIds
    ) {

        List<Exercise> available = candidates.stream()
                .filter(exercise -> !alreadyPicked.contains(exercise))
                .toList();


        Optional<Exercise> notRecent = available.stream()
                .filter(exercise -> exercise.getId() == null || !recentExerciseIds.contains(exercise.getId()))
                .findFirst();

        if (notRecent.isPresent()) {
            return notRecent;
        }


        return available.stream().findFirst();
    }

    public static PlannedSlot planSlot(
            SlotSpec slotSpec,
            List<Exercise> availableExercises,
            List<Exercise> alreadyPicked,
            Goal goal,
            Set<Long> recentExerciseIds
    ) {
        List<Exercise> candidates = findCandidatesForSlot(slotSpec, availableExercises);
        Optional<Exercise> pickedExercise = pickFirstUnused(candidates, alreadyPicked, recentExerciseIds);
        SetScheme scheme = schemeFor(goal, slotSpec);
        return new PlannedSlot(slotSpec, pickedExercise, scheme);
    }

    public static List<PlannedSlot> planWorkout(
            int workoutMinutes,
            List<Exercise> availableExercises,
            Goal goal,
            Set<Long> recentExerciseIds
    ) {
        List<SlotSpec> slots = getSlotsForMinutes(workoutMinutes);
        List<Exercise> alreadyPicked = new ArrayList<>();
        List<PlannedSlot> plannedSlots = new ArrayList<>();

        for (SlotSpec slotSpec : slots) {
            PlannedSlot plannedSlot = planSlot(slotSpec, availableExercises, alreadyPicked, goal, recentExerciseIds);
            plannedSlots.add(plannedSlot);
            plannedSlot.exercise().ifPresent(alreadyPicked::add);
        }

        return plannedSlots;
    }

    public static List<Exercise> filterExercisesByEquipment(List<Exercise> exercises, Set<Equipment> availableEquipment) {
        return exercises.stream()
                .filter(exercise -> availableEquipment.contains(exercise.getEquipment()))
                .toList();
    }
}