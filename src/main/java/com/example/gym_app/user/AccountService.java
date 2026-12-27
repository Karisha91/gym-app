package com.example.gym_app.user;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.stereotype.Service;

@Service
public class AccountService {

    private final CurrentUser currentUser;
    private final UserRepository userRepository;
    private final FindByIndexNameSessionRepository<? extends Session> sessions;
    private final OAuth2AuthorizedClientService googleTokens;

    public AccountService(
            CurrentUser currentUser,
            UserRepository userRepository,
            FindByIndexNameSessionRepository<? extends Session> sessions,
            OAuth2AuthorizedClientService googleTokens
    ) {
        this.currentUser = currentUser;
        this.userRepository = userRepository;
        this.sessions = sessions;
        this.googleTokens = googleTokens;
    }

    // Sessions go first. If deleting the user then fails, the person can sign in and try again.
    // The other way round, sessions with their email could stay behind.
    public void deleteCurrentUser() {
        Long userId = currentUser.id();
        // For a Google sign-in this name is the Google account ID, not the email.
        String googleId = SecurityContextHolder.getContext().getAuthentication().getName();

        sessions.findByPrincipalName(googleId).keySet().forEach(sessions::deleteById);
        googleTokens.removeAuthorizedClient("google", googleId);

        // The database deletes the profile, workouts and sets too (ON DELETE CASCADE).
        userRepository.deleteById(userId);
    }
}
