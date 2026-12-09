package com.example.gym_app.workout;

import com.example.gym_app.ai.ExplainRequest;
import com.example.gym_app.ai.ExplainResponse;
import com.example.gym_app.ai.ExplanationService;
import com.example.gym_app.exercise.Exercise;
import com.example.gym_app.exercise.ExerciseRepository;
import com.example.gym_app.profile.Profile;
import com.example.gym_app.profile.ProfileRepository;
import com.example.gym_app.user.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkoutService {

    private final ProfileRepository profileRepository;
    private final ExerciseRepository exerciseRepository;
    private final CurrentUser currentUser;
    private final WorkoutRepository workoutRepository;
    private final WorkoutExerciseRepository workoutExerciseRepository;
    private final SetLogRepository setLogRepository;
    private final ExplanationService explanationService;

    @Transactional
    public WorkoutResponse generate() {

        Workout latest = workoutRepository
                .findFirstByUserIdOrderByCreatedAtDescIdDesc(currentUser.id())
                .orElse(null);

        if (latest != null && WorkoutRules.canReuse(latest.getCreatedAt(), Instant.now())) {
            return toResponse(latest);
        }

        Profile profile = profileRepository.findByUserId(currentUser.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No profile yet"));

        List<Exercise> exercises = WorkoutRules.filterExercisesByEquipment(
                exerciseRepository.findAllByOrderByIdAsc(),
                profile.getUsableEquipment()
        );

        Set<Long> recentExerciseIds = loadRecentExerciseIds();

        List<PlannedSlot> plannedSlots = WorkoutRules.planWorkout(
                profile.getSessionMinutes(),
                exercises,
                profile.getGoal(),
                recentExerciseIds
        );

        return saveWorkout(profile, plannedSlots);
    }

    @Transactional(readOnly = true)
    public WorkoutResponse getLatest() {
        Workout workout = workoutRepository
                .findFirstByUserIdOrderByCreatedAtDescIdDesc(currentUser.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No workout yet"));

        return toResponse(workout);
    }


    private WorkoutResponse toResponse(Workout workout) {
        List<WorkoutExercise> rows =
                workoutExerciseRepository.findByWorkoutIdOrderByPositionAsc(workout.getId());

        Map<Long, List<LoggedSetResponse>> loggedSetsBySlotId = setLogRepository
                .findAllForWorkout(workout.getId())
                .stream()
                .collect(Collectors.groupingBy(
                        log -> log.getWorkoutExercise().getId(),
                        Collectors.mapping(LoggedSetResponse::from, Collectors.toList())
                ));

        return WorkoutResponse.from(workout, rows, loggedSetsBySlotId);
    }

    private WorkoutResponse saveWorkout(Profile profile, List<PlannedSlot> plannedSlots) {
        Workout workout = new Workout(
                profile.getUserId(),
                profile.getGoal(),
                profile.getSessionMinutes()
        );
        Workout savedWorkout = workoutRepository.save(workout);


        ExplainRequest explainRequest = ExplainRequestBuilder.build(
                profile.getGoal(),
                profile.getUsableEquipment(),
                plannedSlots
        );


        ExplainResponse explainResponse = explanationService.explain(explainRequest);
        Map<Integer, String> whyByPosition = explainResponse.slots().stream()
                .collect(Collectors.toMap(
                        ExplainResponse.ResponseSlot::position,
                        ExplainResponse.ResponseSlot::why
                ));


        List<WorkoutExercise> workoutExercises = new ArrayList<>();
        for (int i = 0; i < plannedSlots.size(); i++) {
            PlannedSlot slot = plannedSlots.get(i);
            Double targetWeightKg = null;
            String why = null;

            if (slot.exercise().isPresent()) {
                var exercise = slot.exercise().get();

                if (ProgressionRules.supportsWeightProgression(exercise.getEquipment())) {
                    List<LoggedSet> history = lastSession(profile.getUserId(), exercise.getId());
                    targetWeightKg = ProgressionRules.suggestWeight(slot.scheme(), history)
                            .orElse(null);
                }

                why = whyByPosition.get(i + 1);
            }

            workoutExercises.add(new WorkoutExercise(
                    savedWorkout,
                    i + 1,
                    slot.slotSpec().pattern(),
                    slot.exercise().orElse(null),
                    slot.scheme().sets(),
                    slot.scheme().minReps(),
                    slot.scheme().maxReps(),
                    targetWeightKg,
                    why
            ));
        }

        List<WorkoutExercise> savedRows = workoutExerciseRepository.saveAll(workoutExercises);

        return WorkoutResponse.from(savedWorkout, savedRows, Map.of());
    }

    private List<LoggedSet> lastSession(Long userId, Long exerciseId) {
        List<SetLog> allHistory = setLogRepository.findHistory(userId, exerciseId);

        if (allHistory.isEmpty()) {
            return List.of();
        }

        Long mostRecentSlotId = allHistory.get(0).getWorkoutExercise().getId();

        return allHistory.stream()
                .filter(log -> log.getWorkoutExercise().getId().equals(mostRecentSlotId))
                .map(log -> new LoggedSet(log.getWeightKg(), log.getReps()))
                .toList();
    }

    private Set<Long> loadRecentExerciseIds() {
        return workoutRepository.findFirstByUserIdOrderByIdDesc(currentUser.id())
                .map(workout -> workoutExerciseRepository.findByWorkoutId(workout.getId()).stream()
                        .map(WorkoutExercise::getExercise)
                        .filter(Objects::nonNull)
                        .map(Exercise::getId)
                        .collect(Collectors.toSet()))
                .orElse(Set.of());
    }
}