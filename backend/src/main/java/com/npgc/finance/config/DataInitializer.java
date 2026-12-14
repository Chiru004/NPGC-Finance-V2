package com.npgc.finance.config;

import com.npgc.finance.entity.User;
import com.npgc.finance.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;

@Configuration
public class DataInitializer {

    @Bean
    public ApplicationRunner initializeUser(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,

            @Value("${APP_INITIAL_USERNAME:}")
            String username,

            @Value("${APP_INITIAL_PASSWORD:}")
            String password,

            @Value("${APP_INITIAL_FULL_NAME:Chirudeep}")
            String fullName) {

        return args -> {

            if (userRepository.count() > 0) {
                return;
            }

            if (username.isBlank() && password.isBlank()) {
                return;
            }

            if (username.isBlank()
                    || username.length() > 100
                    || password.length() < 12
                    || password.getBytes(StandardCharsets.UTF_8).length > 72) {

                throw new IllegalStateException(
                    "Provide a valid username and a password "
                    + "of at least 12 characters and at most 72 UTF-8 bytes"
                );
            }

            User user = new User();

            user.setUsername(username.trim());
            user.setPasswordHash(
                    passwordEncoder.encode(password));
            user.setFullName(fullName);
            user.setEnabled(true);

            userRepository.save(user);

            System.out.println(
                "NPGC Finance: Initial user created successfully."
            );
        };
    }
}