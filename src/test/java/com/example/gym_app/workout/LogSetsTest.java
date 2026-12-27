package com.example.gym_app.workout;

import com.example.gym_app.exercise.Exercise;
import com.example.gym_app.exercise.ExerciseRepository;
import com.example.gym_app.exercise.MovementPattern;
import com.example.gym_app.profile.Goal;
import com.example.gym_app.user.User;
import com.example.gym_app.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// @Transactional rolls back every test, so nothing stays in the database.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LogSetsTest {

    private static final String EMAIL = "log-sets-test@example.com";
    private static final String OTHER_EMAIL = "log-sets-other@example.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Autowired
    private WorkoutRepository workoutRepository;

    @Autowired
    private WorkoutExerciseRepository workoutExerciseRepository;

    @Autowired
    private SetLogRepository setLogRepository;

    private Workout workout;
    private WorkoutExercise slot;

    @BeforeEach
    void createWorkoutWithOneExercise() {
        User user = userRepository.save(new User(EMAIL));
        Exercise exercise = exerciseRepository.findAllByOrderByIdAsc().get(0);

        workout = workoutRepository.save(new Workout(user.getId(), Goal.MUSCLE, 45));
        slot = workoutExerciseRepository.save(new WorkoutExercise(
                workout, 1, exercise.getMovementPattern(), exercise, 3, 8, 12, null, null));
    }

    @Test
    void emptyListDeletesTheSavedSets() throws Exception {
        logSets("""
                {"sets": [{"weightKg": 20, "reps": 12}]}
                """).andExpect(status().isNoContent());
        assertEquals(1, savedSets().size());

        logSets("""
                {"sets": []}
                """).andExpect(status().isNoContent());
        assertEquals(0, savedSets().size());
    }

    @Test
    void acceptsWeightAndRepsAtTheLimit() throws Exception {
        logSets("""
                {"sets": [{"weightKg": 500, "reps": 100}]}
                """).andExpect(status().isNoContent());

        assertEquals(1, savedSets().size());
    }

    @Test
    void rejectsWeightAboveTheLimit() throws Exception {
        logSets("""
                {"sets": [{"weightKg": 500.5, "reps": 10}]}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors['sets[0].weightKg']")
                        .value("Weight can be at most 500 kg"));
    }

    @Test
    void rejectsRepsAboveTheLimit() throws Exception {
        logSets("""
                {"sets": [{"weightKg": 20, "reps": 101}]}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors['sets[0].reps']")
                        .value("Reps can be at most 100"));
    }

    // The most important rule: nobody can write to another user's workout.
    @Test
    void anotherUsersWorkoutAnswers404AndStaysUnchanged() throws Exception {
        userRepository.save(new User(OTHER_EMAIL));
        setLogRepository.save(new SetLog(slot, 1, 20, 12));

        logSetsAs(OTHER_EMAIL, workout, slot, """
                {"sets": [{"weightKg": 99, "reps": 1}]}
                """).andExpect(status().isNotFound());

        assertOnlySavedSetIs(20, 12);
    }

    @Test
    void ownWorkoutWithAnotherUsersExerciseAnswers404() throws Exception {
        User other = userRepository.save(new User(OTHER_EMAIL));
        Workout otherWorkout = workoutRepository.save(new Workout(other.getId(), Goal.MUSCLE, 45));
        setLogRepository.save(new SetLog(slot, 1, 20, 12));

        logSetsAs(OTHER_EMAIL, otherWorkout, slot, """
                {"sets": [{"weightKg": 99, "reps": 1}]}
                """).andExpect(status().isNotFound());

        assertOnlySavedSetIs(20, 12);
    }

    @Test
    void rejectsSetsForASkippedExercise() throws Exception {
        // No exercise fitted the user's equipment, so the slot is empty.
        WorkoutExercise skipped = workoutExerciseRepository.save(new WorkoutExercise(
                workout, 2, MovementPattern.PULL, null, 3, 8, 12, null, null));

        logSetsAs(EMAIL, workout, skipped, """
                {"sets": [{"weightKg": 20, "reps": 12}]}
                """).andExpect(status().isBadRequest());

        assertEquals(0, savedSets().size());
    }

    private void assertOnlySavedSetIs(double weightKg, int reps) {
        List<SetLog> sets = savedSets();
        assertEquals(1, sets.size());
        assertEquals(weightKg, sets.get(0).getWeightKg());
        assertEquals(reps, sets.get(0).getReps());
    }

    private ResultActions logSets(String json) throws Exception {
        return logSetsAs(EMAIL, workout, slot, json);
    }

    private ResultActions logSetsAs(String email, Workout workout, WorkoutExercise slot, String json)
            throws Exception {
        return mockMvc.perform(put("/api/workouts/{workoutId}/slots/{slotId}/sets", workout.getId(), slot.getId())
                .with(oidcLogin().idToken(token -> token.claim("email", email)))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private List<SetLog> savedSets() {
        return setLogRepository.findAllForWorkout(workout.getId());
    }
}
