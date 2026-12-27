package com.example.gym_app.workout;

import com.example.gym_app.exercise.Equipment;
import com.example.gym_app.profile.Goal;
import com.example.gym_app.profile.Profile;
import com.example.gym_app.profile.ProfileRepository;
import com.example.gym_app.user.User;
import com.example.gym_app.user.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.oneOf;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// @Transactional rolls back every test, so nothing stays in the database.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class GenerateWorkoutTest {

    private static final String ANNA = "generate-test-anna@example.com";
    private static final String BEN = "generate-test-ben@example.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProfileRepository profileRepository;

    @Autowired
    private WorkoutRepository workoutRepository;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbc;

    private Long annaId;
    private Long benId;

    @BeforeEach
    void createUsers() {
        annaId = userRepository.save(new User(ANNA)).getId();
        benId = userRepository.save(new User(BEN)).getId();
    }

    @Test
    void answers404WithoutAProfile() throws Exception {
        generate(ANNA).andExpect(status().isNotFound());
    }

    @Test
    void savesAWorkoutForTheSignedInUserWithOnlyTheirEquipment() throws Exception {
        createProfile(annaId);

        // 45 minutes means 5 exercises. Bodyweight is always allowed.
        generate(ANNA)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots.length()").value(5))
                .andExpect(jsonPath("$.slots[*].exercise.equipment", hasItem("DUMBBELL")))
                .andExpect(jsonPath("$.slots[*].exercise.equipment",
                        everyItem(oneOf("DUMBBELL", "BODYWEIGHT"))));

        assertEquals(annaId, latestWorkoutOf(annaId).getUserId());
        getLatest(ANNA)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(latestWorkoutOf(annaId).getId()));
    }

    @Test
    void returnsTheSameWorkoutWithinSixHours() throws Exception {
        createProfile(annaId);
        generate(ANNA).andExpect(status().isOk());
        Long firstId = latestWorkoutOf(annaId).getId();
        makeOlder(firstId, "5 hours 50 minutes");

        generate(ANNA)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(firstId));
    }

    @Test
    void createsANewWorkoutAfterSixHours() throws Exception {
        createProfile(annaId);
        generate(ANNA).andExpect(status().isOk());
        Long firstId = latestWorkoutOf(annaId).getId();
        makeOlder(firstId, "6 hours 10 minutes");

        generate(ANNA).andExpect(status().isOk());

        assertNotEquals(firstId, latestWorkoutOf(annaId).getId());
    }

    @Test
    void neverReturnsAnotherUsersWorkout() throws Exception {
        createProfile(annaId);
        createProfile(benId);
        generate(BEN).andExpect(status().isOk());
        Long benWorkoutId = latestWorkoutOf(benId).getId();

        getLatest(ANNA).andExpect(status().isNotFound());

        generate(ANNA).andExpect(status().isOk());
        assertNotEquals(benWorkoutId, latestWorkoutOf(annaId).getId());
        getLatest(BEN).andExpect(jsonPath("$.id").value(benWorkoutId));
    }

    private void createProfile(Long userId) {
        Profile profile = new Profile(userId);
        profile.apply(Goal.MUSCLE, 3, 45, Set.of(Equipment.DUMBBELL));
        profileRepository.save(profile);
    }

    // The app has no way to change the creation time, so the test changes it in the database.
    private void makeOlder(Long workoutId, String age) {
        entityManager.flush();
        jdbc.update("UPDATE workouts SET created_at = created_at - CAST(? AS interval) WHERE id = ?", age, workoutId);
        entityManager.clear();
    }

    private Workout latestWorkoutOf(Long userId) {
        return workoutRepository.findFirstByUserIdOrderByCreatedAtDescIdDesc(userId).orElseThrow();
    }

    private ResultActions generate(String email) throws Exception {
        return mockMvc.perform(post("/api/workouts/generate")
                .with(oidcLogin().idToken(token -> token.claim("email", email)))
                .with(csrf()));
    }

    private ResultActions getLatest(String email) throws Exception {
        return mockMvc.perform(get("/api/workouts/latest")
                .with(oidcLogin().idToken(token -> token.claim("email", email))));
    }
}
