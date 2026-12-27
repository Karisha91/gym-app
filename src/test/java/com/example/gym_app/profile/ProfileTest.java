package com.example.gym_app.profile;

import com.example.gym_app.user.User;
import com.example.gym_app.user.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// @Transactional rolls back every test, so nothing stays in the database.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProfileTest {

    private static final String ANNA = "profile-test-anna@example.com";
    private static final String BEN = "profile-test-ben@example.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProfileRepository profileRepository;

    @Autowired
    private EntityManager entityManager;

    @BeforeEach
    void createUsers() {
        userRepository.save(new User(ANNA));
        userRepository.save(new User(BEN));
    }

    @Test
    void answers404WhenThereIsNoProfileYet() throws Exception {
        getProfile(ANNA).andExpect(status().isNotFound());
    }

    @Test
    void savedProfileCanBeReadAgain() throws Exception {
        saveProfile(ANNA, profileJson("STRENGTH", 4, 60, "\"DUMBBELL\", \"CABLE\"")).andExpect(status().isOk());

        getProfile(ANNA)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.goal").value("STRENGTH"))
                .andExpect(jsonPath("$.experienceLevel").value("BEGINNER"))
                .andExpect(jsonPath("$.daysPerWeek").value(4))
                .andExpect(jsonPath("$.sessionMinutes").value(60))
                .andExpect(jsonPath("$.equipment", containsInAnyOrder("DUMBBELL", "CABLE")));
    }

    @Test
    void savingAgainUpdatesTheSameProfile() throws Exception {
        long before = profileRepository.count();

        saveProfile(ANNA, profileJson("STRENGTH", 4, 60, "\"DUMBBELL\"")).andExpect(status().isOk());
        saveProfile(ANNA, profileJson("MUSCLE", 2, 30, "\"MACHINE\"")).andExpect(status().isOk());

        assertEquals(before + 1, profileRepository.count());
        getProfile(ANNA)
                .andExpect(jsonPath("$.goal").value("MUSCLE"))
                .andExpect(jsonPath("$.daysPerWeek").value(2))
                .andExpect(jsonPath("$.sessionMinutes").value(30))
                .andExpect(jsonPath("$.equipment", containsInAnyOrder("MACHINE")));
    }

    @Test
    void rejectsDaysOutsideTwoToFive() throws Exception {
        saveProfile(ANNA, profileJson("MUSCLE", 1, 45, ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.daysPerWeek").exists());
        saveProfile(ANNA, profileJson("MUSCLE", 6, 45, ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.daysPerWeek").exists());
    }

    @Test
    void rejectsMinutesThatAreNotAnOption() throws Exception {
        saveProfile(ANNA, profileJson("MUSCLE", 3, 50, ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.sessionMinutes").exists());
    }

    @Test
    void usersNeverSeeOrChangeEachOthersProfile() throws Exception {
        saveProfile(ANNA, profileJson("STRENGTH", 4, 60, "\"DUMBBELL\"")).andExpect(status().isOk());
        getProfile(BEN).andExpect(status().isNotFound());

        saveProfile(BEN, profileJson("FAT_LOSS", 2, 30, "\"MACHINE\"")).andExpect(status().isOk());

        getProfile(ANNA).andExpect(jsonPath("$.goal").value("STRENGTH"));
        getProfile(BEN).andExpect(jsonPath("$.goal").value("FAT_LOSS"));
    }

    private ResultActions getProfile(String email) throws Exception {
        // Write to the database and forget the objects in memory, so this really reads the database.
        entityManager.flush();
        entityManager.clear();
        return mockMvc.perform(get("/api/profile")
                .with(oidcLogin().idToken(token -> token.claim("email", email))));
    }

    private ResultActions saveProfile(String email, String json) throws Exception {
        return mockMvc.perform(put("/api/profile")
                .with(oidcLogin().idToken(token -> token.claim("email", email)))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private static String profileJson(String goal, int days, int minutes, String equipment) {
        return """
                {"goal": "%s", "daysPerWeek": %d, "sessionMinutes": %d, "equipment": [%s]}
                """.formatted(goal, days, minutes, equipment);
    }
}
