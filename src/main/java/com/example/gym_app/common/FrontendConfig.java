package com.example.gym_app.common;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// In production Spring Boot serves the built frontend. It finds index.html for "/" by itself,
// but the privacy page has its own address, and the frontend decides what to show there.
@Configuration
public class FrontendConfig implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addViewController("/privacy").setViewName("forward:/index.html");
        registry.addViewController("/privacy/").setViewName("forward:/index.html");
    }
}
