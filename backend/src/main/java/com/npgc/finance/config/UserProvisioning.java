package com.npgc.finance.config;

import com.npgc.finance.dto.UserRequest;
import com.npgc.finance.service.UserService;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        name = "app.users.provision.enabled",
        havingValue = "true"
)
public class UserProvisioning implements ApplicationRunner {

    private final UserService userService;
    private final Environment environment;

    public UserProvisioning(
            UserService userService,
            Environment environment) {

        this.userService = userService;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {

        String username = environment.getProperty(
                "APP_NEW_USERNAME");

        String fullName = environment.getProperty(
                "APP_NEW_FULL_NAME");

        String password = environment.getProperty(
                "APP_NEW_PASSWORD");

        if (username == null || username.isBlank()
                || fullName == null || fullName.isBlank()
                || password == null || password.isBlank()) {

            throw new IllegalStateException(
                    "New user credentials are not configured"
            );
        }

        UserRequest request = new UserRequest(
                username,
                fullName,
                password
        );

        userService.createUser(request);

        System.out.println(
                "Committee user created successfully: "
                + username
        );

        System.out.println(
                "Total accounts: "
                + userService.getUserCount()
        );

        System.out.println(
                "Remaining account slots: "
                + userService.getRemainingUserSlots()
        );
    }
}