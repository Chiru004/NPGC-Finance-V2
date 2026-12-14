package com.npgc.finance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserRequest(

        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50)
        @Pattern(
            regexp = "^[a-zA-Z0-9_.-]+$",
            message = "Invalid username"
        )
        String username,

        @NotBlank(message = "Full name is required")
        @Size(max = 100)
        String fullName,

        @NotBlank(message = "Password is required")
        @Size(
            min = 12,
            max = 72,
            message = "Password must contain 12 to 72 characters"
        )
        String password

) {
}