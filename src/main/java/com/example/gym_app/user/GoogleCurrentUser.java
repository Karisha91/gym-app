package com.example.gym_app.user;

import org.springframework.context.annotation.Profile;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

@Component
@Profile("!dev")
public class GoogleCurrentUser implements CurrentUser {

    private final UserRepository userRepository;

    public GoogleCurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public Long id() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !(authentication.getPrincipal() instanceof OidcUser oidcUser)) {
            throw new IllegalStateException("No signed-in user");
        }

        return userRepository.findByEmail(oidcUser.getEmail())
                .orElseThrow(() -> new IllegalStateException("Signed-in user has no account row"))
                .getId();
    }
}