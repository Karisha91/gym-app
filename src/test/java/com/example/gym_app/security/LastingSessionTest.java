package com.example.gym_app.security;

import com.example.gym_app.user.User;
import com.example.gym_app.user.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// @Transactional rolls back the test user. Spring Session saves in its own
// transactions, so the sessions are deleted by hand after each test.
// RANDOM_PORT starts the real server setup. The mock one ignores the cookie settings.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Transactional
class LastingSessionTest {

    private static final String EMAIL = "lasting-session-test@example.com";
    private static final String COOKIE_NAME = "SESSION";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SessionRepository<? extends Session> sessions;

    private String sessionId;

    @AfterEach
    void deleteSession() {
        if (sessionId != null) {
            sessions.deleteById(sessionId);
        }
    }

    @Test
    void sessionStoredInTheDatabaseKeepsTheUserSignedIn() throws Exception {
        userRepository.save(new User(EMAIL));
        sessionId = storeSignedInSession(sessions);

        mockMvc.perform(get("/api/me").cookie(cookieFor(sessionId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL));
    }

    @Test
    void signOutDeletesTheSession() throws Exception {
        userRepository.save(new User(EMAIL));
        sessionId = storeSignedInSession(sessions);

        mockMvc.perform(post("/api/logout").cookie(cookieFor(sessionId)).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge(COOKIE_NAME, 0));

        assertNull(sessions.findById(sessionId));
        mockMvc.perform(get("/api/me").cookie(cookieFor(sessionId)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void sessionLastsThirtyDaysAndTheCookieSurvivesClosingTheBrowser() throws Exception {
        // Starting the Google sign-in creates a real session and its cookie.
        Cookie cookie = mockMvc.perform(get("/oauth2/authorization/google"))
                .andExpect(status().is3xxRedirection())
                .andReturn().getResponse().getCookie(COOKIE_NAME);

        assertNotNull(cookie);
        sessionId = new String(Base64.getDecoder().decode(cookie.getValue()), StandardCharsets.UTF_8);

        assertEquals(Duration.ofDays(30), sessions.findById(sessionId).getMaxInactiveInterval());
        assertEquals(Duration.ofDays(365).toSeconds(), cookie.getMaxAge());
        assertTrue(cookie.isHttpOnly());
    }

    @Test
    void signedOutVisitorGetsNoSession() throws Exception {
        mockMvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(cookie().doesNotExist(COOKIE_NAME));
    }

    // Generic, so that createSession() and save() agree on the session type.
    private static <S extends Session> String storeSignedInSession(SessionRepository<S> sessions) {
        OidcIdToken idToken = OidcIdToken.withTokenValue("test-token")
                .subject("lasting-session-test")
                .claim("email", EMAIL)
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

    private static Cookie cookieFor(String sessionId) {
        String value = Base64.getEncoder().encodeToString(sessionId.getBytes(StandardCharsets.UTF_8));
        return new Cookie(COOKIE_NAME, value);
    }
}
