package com.example.gym_app.security;

import com.example.gym_app.user.User;
import com.example.gym_app.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SecurityRulesTest {

    private static final String EMAIL = "security-test@example.com";

    private static final String PROFILE_JSON = """
            {
              "goal": "MUSCLE",
              "experienceLevel": "BEGINNER",
              "daysPerWeek": 3,
              "sessionMinutes": 45,
              "equipment": ["DUMBBELL"]
            }
            """;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Test
    void apiEndpointsAnswer401WhenNotSignedIn() throws Exception {
        mockMvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/profile")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/workouts/latest")).andExpect(status().isUnauthorized());
    }

    @Test
    void signedInUserSeesTheirOwnEmail() throws Exception {
        userRepository.save(new User(EMAIL));

        mockMvc.perform(get("/api/me").with(signedInAs(EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL));
    }

    @Test
    void writesWithoutCsrfTokenAreRejected() throws Exception {
        userRepository.save(new User(EMAIL));

        mockMvc.perform(put("/api/profile")
                        .with(signedInAs(EMAIL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PROFILE_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    void writesWithCsrfTokenAreAccepted() throws Exception {
        userRepository.save(new User(EMAIL));

        mockMvc.perform(put("/api/profile")
                        .with(signedInAs(EMAIL))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PROFILE_JSON))
                .andExpect(status().isOk());
    }

    @Test
    void logoutAnswers200SoTheFrontendCanReactToIt() throws Exception {
        mockMvc.perform(post("/api/logout").with(signedInAs(EMAIL)).with(csrf()))
                .andExpect(status().isOk());
    }

    @Test
    void pagesOutsideTheApiAreNotBehindTheLogin() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(result -> assertNotEquals(401, result.getResponse().getStatus()));
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor signedInAs(String email) {
        return oidcLogin().idToken(token -> token.claim("email", email));
    }
}