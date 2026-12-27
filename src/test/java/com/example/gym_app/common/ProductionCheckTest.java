package com.example.gym_app.common;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

class ProductionCheckTest {

    private final ApplicationContextRunner app = new ApplicationContextRunner()
            .withUserConfiguration(ProductionCheck.class)
            .withPropertyValues(
                    "DB_URL=test", "DB_USER=test", "DB_PASSWORD=test",
                    "GOOGLE_CLIENT_ID=test", "GOOGLE_CLIENT_SECRET=test", "OPENROUTER_API_KEY=test");

    @Test
    void startsWhenEverythingIsSet() {
        app.withPropertyValues("spring.profiles.active=prod,openai")
                .run(context -> assertThat(context).hasNotFailed());
    }

    @Test
    void refusesToStartWithTheDevProfile() {
        app.withPropertyValues("spring.profiles.active=prod,dev")
                .run(context -> assertThat(context.getStartupFailure()).hasMessageContaining("'dev' profile"));
    }

    @Test
    void namesTheMissingVariables() {
        app.withPropertyValues("spring.profiles.active=prod", "GOOGLE_CLIENT_SECRET=", "OPENROUTER_API_KEY=")
                .run(context -> assertThat(context.getStartupFailure())
                        .hasMessage("Missing environment variables: GOOGLE_CLIENT_SECRET, OPENROUTER_API_KEY"));
    }
}
