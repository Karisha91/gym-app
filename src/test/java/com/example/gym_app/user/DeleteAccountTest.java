package com.example.gym_app.user;

import com.example.gym_app.exercise.Equipment;
import com.example.gym_app.exercise.Exercise;
import com.example.gym_app.exercise.ExerciseRepository;
import com.example.gym_app.profile.Goal;
import com.example.gym_app.profile.Profile;
import com.example.gym_app.profile.ProfileRepository;
import com.example.gym_app.workout.SetLog;
import com.example.gym_app.workout.SetLogRepository;
import com.example.gym_app.workout.Workout;
import com.example.gym_app.workout.WorkoutExercise;
import com.example.gym_app.workout.WorkoutExerciseRepository;
import com.example.gym_app.workout.WorkoutRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Really deletes, without a rollback, so it uses its own database. Create it once with:
// docker exec gym-app-db createdb -U gym_user gym_test
@SpringBootTest(properties = "spring.datasource.url=jdbc:postgresql://localhost:5433/gym_test")
@AutoConfigureMockMvc
class DeleteAccountTest {

    private static final String ANNA = "anna@example.com";
    private static final String BEN = "ben@example.com";

    // Every table that holds something about a user.
    private static final List<String> USER_TABLES = List.of(
            "users", "profiles", "profile_equipment", "workouts", "workout_exercises", "set_logs",
            "spring_session", "spring_session_attributes");

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private SessionRepository<? extends Session> sessions;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ProfileRepository profileRepository;
    @Autowired
    private ExerciseRepository exerciseRepository;
    @Autowired
    private WorkoutRepository workoutRepository;
    @Autowired
    private WorkoutExerciseRepository workoutExerciseRepository;
    @Autowired
    private SetLogRepository setLogRepository;

    @BeforeEach
    @AfterEach
    void emptyTheTestDatabase() {
        // Never empty the real database, even if the address above is changed by mistake.
        assertEquals("gym_test", jdbc.queryForObject("SELECT current_database()", String.class));
        jdbc.update("DELETE FROM users");
        jdbc.update("DELETE FROM spring_session");
    }

    @Test
    void deletesEverythingOfTheSignedInUserAndNothingOfOthers() throws Exception {
        createUserWithData(BEN);
        Cookie benSession = signIn(BEN);
        Map<String, Integer> rowsOfBen = countRows();

        createUserWithData(ANNA);
        Cookie annaPhone = signIn(ANNA);
        Cookie annaLaptop = signIn(ANNA);
        Map<String, Integer> rowsOfBoth = countRows();
        USER_TABLES.forEach(table ->
                assertTrue(rowsOfBoth.get(table) > rowsOfBen.get(table), "Anna has no rows in " + table));

        mockMvc.perform(delete("/api/me").cookie(annaPhone).with(csrf()))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("SESSION", 0));

        assertEquals(rowsOfBen, countRows());
        assertFalse(userRepository.existsByEmail(ANNA));
        mockMvc.perform(get("/api/me").cookie(annaPhone)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/me").cookie(annaLaptop)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/me").cookie(benSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(BEN));
    }

    @Test
    void signedOutVisitorCannotDeleteAnything() throws Exception {
        createUserWithData(ANNA);

        mockMvc.perform(delete("/api/me").with(csrf())).andExpect(status().isUnauthorized());

        assertTrue(userRepository.existsByEmail(ANNA));
    }

    @Test
    void deletingWithoutCsrfTokenIsRejected() throws Exception {
        createUserWithData(ANNA);

        mockMvc.perform(delete("/api/me").cookie(signIn(ANNA))).andExpect(status().isForbidden());

        assertTrue(userRepository.existsByEmail(ANNA));
    }

    private Map<String, Integer> countRows() {
        Map<String, Integer> counts = new TreeMap<>();
        for (String table : USER_TABLES) {
            counts.put(table, jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class));
        }
        return counts;
    }

    private void createUserWithData(String email) {
        Long userId = userRepository.save(new User(email)).getId();

        Profile profile = new Profile(userId);
        profile.apply(Goal.MUSCLE, 3, 45, Set.of(Equipment.DUMBBELL));
        profileRepository.save(profile);

        Exercise exercise = exerciseRepository.findAllByOrderByIdAsc().get(0);
        Workout workout = workoutRepository.save(new Workout(userId, Goal.MUSCLE, 45));
        WorkoutExercise slot = workoutExerciseRepository.save(new WorkoutExercise(
                workout, 1, exercise.getMovementPattern(), exercise, 3, 8, 12, null, null));
        setLogRepository.save(new SetLog(slot, 1, 20, 10));
    }

    private Cookie signIn(String email) {
        String sessionId = storeSession(sessions, email);
        return new Cookie("SESSION",
                Base64.getEncoder().encodeToString(sessionId.getBytes(StandardCharsets.UTF_8)));
    }

    // Generic, so that createSession() and save() agree on the session type.
    private static <S extends Session> String storeSession(SessionRepository<S> sessions, String email) {
        // Like Google: the subject is an account ID and differs from the email.
        OidcIdToken idToken = OidcIdToken.withTokenValue("test-token")
                .subject("google-id-of-" + email.split("@")[0])
                .claim("email", email)
                .build();
        var authorities = AuthorityUtils.createAuthorityList("ROLE_USER");
        var authentication = new OAuth2AuthenticationToken(
                new DefaultOidcUser(authorities, idToken), authorities, "google");

        S session = sessions.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authentication));
        sessions.save(session);
        return session.getId();
    }
}
