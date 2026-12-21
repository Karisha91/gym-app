package com.example.gym_app.user;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DevCurrentUser implements CurrentUser {

    public static final String DEV_EMAIL = "dev@gym.local";

    private final UserRepository userRepository;

    public DevCurrentUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public Long id() {
        return userRepository.findByEmail(DEV_EMAIL)
                .orElseThrow(() -> new IllegalStateException("Dev user missing - run with the 'dev' profile"))
                .getId();
    }
}