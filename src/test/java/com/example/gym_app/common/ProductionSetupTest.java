package com.example.gym_app.common;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Starts the app with the production settings, but with the local test database.
// RANDOM_PORT starts the real server setup. The mock one ignores the cookie settings.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "DB_URL=jdbc:postgresql://localhost:5433/gym_db",
        "DB_USER=gym_user",
        "DB_PASSWORD=gym_password",
        "GOOGLE_CLIENT_ID=test-id",
        "GOOGLE_CLIENT_SECRET=test-secret",
        "OPENROUTER_API_KEY=test-key"
})
@ActiveProfiles("prod")
@AutoConfigureMockMvc
class ProductionSetupTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private SessionRepository<? extends Session> sessions;

    @Test
    void behindAnHttpsProxyGoogleGetsAnHttpsReturnAddress() throws Exception {
        MvcResult result = mockMvc.perform(get("/oauth2/authorization/google")
                        .header("X-Forwarded-Proto", "https")
                        .header("X-Forwarded-Host", "gym.example.com"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", containsString(
                        "redirect_uri=https://gym.example.com/login/oauth2/code/google")))
                .andReturn();

        Cookie cookie = result.getResponse().getCookie("SESSION");
        assertNotNull(cookie);
        // Starting the sign-in stored a real session, so remove it again.
        sessions.deleteById(new String(Base64.getDecoder().decode(cookie.getValue()), StandardCharsets.UTF_8));

        assertTrue(cookie.getSecure());
        assertTrue(cookie.isHttpOnly());
    }

    @Test
    void healthIsPublicAndShowsOnlyTheStatus() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(content().string("{\"status\":\"UP\"}"));
    }

    @Test
    void otherActuatorAddressesDoNotExist() throws Exception {
        mockMvc.perform(get("/actuator")).andExpect(status().isNotFound());
        mockMvc.perform(get("/actuator/env")).andExpect(status().isNotFound());
        mockMvc.perform(get("/actuator/health/db")).andExpect(status().isNotFound());
    }

    @Test
    void privacyPageOpensWithoutSigningIn() throws Exception {
        mockMvc.perform(get("/privacy")).andExpect(forwardedUrl("/index.html"));
        mockMvc.perform(get("/privacy/")).andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void apiStillNeedsSignIn() throws Exception {
        mockMvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
    }
}
