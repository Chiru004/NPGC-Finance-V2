package com.npgc.finance.controller;

import com.npgc.finance.dto.UserRequest;
import com.npgc.finance.entity.User;
import com.npgc.finance.repository.UserRepository;
import com.npgc.finance.service.UserService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@RestController
@RequestMapping("/api/users")
public class UserManagementController {

    private final UserService userService;

    private final UserRepository userRepository;

    public UserManagementController(
            UserService userService,
            UserRepository userRepository) {

        this.userService = userService;
        this.userRepository = userRepository;
    }

    private boolean isAdmin(Principal principal) {

        return principal != null
                && "chirudeep".equals(principal.getName());
    }

    private void verifyAdmin(Principal principal) {

        if (!isAdmin(principal)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access required"
            );
        }
    }

    // Check permission

    @GetMapping("/permission")
    public Map<String, Boolean> checkPermission(
            Principal principal) {

        return Map.of(
                "allowed", isAdmin(principal)
        );
    }

    // List all registered members

    @GetMapping
    public Map<String, Object> getUsers(
            Principal principal) {

        verifyAdmin(principal);

        List<Map<String, Object>> members =
                userRepository.findAll(
                        Sort.by("id").ascending()
                )
                .stream()
                .map(this::safeUserDetails)
                .toList();

        return Map.of(
                "members", members,
                "totalUsers", members.size(),
                "maxUsers", 20,
                "remainingSlots",
                Math.max(0, 20 - members.size())
        );
    }

    // Create a new member

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public synchronized Map<String, Object> createMember(
            @Valid @RequestBody UserRequest request,
            Principal principal) {

        verifyAdmin(principal);

        return userService.createUser(request);
    }

    // Return user details without passwords

    private Map<String, Object> safeUserDetails(
            User user) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("id", user.getId());
        result.put("username", user.getUsername());
        result.put("fullName", user.getFullName());
        result.put("enabled", user.isEnabled());
        result.put("createdAt", user.getCreatedAt());

        result.put(
                "role",
                "chirudeep".equals(user.getUsername())
                        ? "ADMIN"
                        : "MEMBER"
        );

        return result;
    }
}