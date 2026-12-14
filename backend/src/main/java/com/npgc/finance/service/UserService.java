package com.npgc.finance.service;

import com.npgc.finance.dto.UserRequest;
import com.npgc.finance.entity.User;
import com.npgc.finance.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.LinkedHashMap;

@Service
public class UserService {

    private static final int MAX_USERS = 20;

    private final UserRepository userRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder(12);

    public UserService(UserRepository userRepository) {

        this.userRepository = userRepository;
    }

    @Transactional
    public Map<String, Object> createUser(
            UserRequest request) {

        String username = request.username()
                .trim()
                .toLowerCase(Locale.ROOT);

        String fullName = request.fullName().trim();

        String password = request.password();

        // Validate username
        if (!username.matches("^[a-z0-9_.-]{3,50}$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid username"
            );
        }

        // Validate full name
        if (fullName.isBlank() || fullName.length() > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid full name"
            );
        }

        // Validate password
        if (password == null
                || password.isBlank()
                || password.length() < 12
                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must have at least 12 characters and at most 72 UTF-8 bytes"
            );
        }

        // Check maximum number of users
        if (userRepository.count() >= MAX_USERS) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Maximum limit of 20 users reached"
            );
        }

        // Prevent duplicate usernames
        if (userRepository.existsByUsername(username)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username already exists"
            );
        }

        // Create user
        User user = new User();

        user.setUsername(username);
        user.setFullName(fullName);
        user.setPasswordHash(
                passwordEncoder.encode(password)
        );
        user.setEnabled(true);

        User savedUser = userRepository.save(user);

        // Return safe user details
        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("id", savedUser.getId());
        result.put("username", savedUser.getUsername());
        result.put("fullName", savedUser.getFullName());
        result.put("enabled", true);
        result.put("message", "User created successfully");

        return result;
    }

    public long getUserCount() {

        return userRepository.count();
    }

    public long getRemainingUserSlots() {

        return Math.max(
                0,
                MAX_USERS - userRepository.count()
        );
    }
}