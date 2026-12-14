package com.npgc.finance.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserDetails committeeUser;

    public CustomUserDetailsService(
            PasswordEncoder passwordEncoder,
            @Value("${APP_COMMITTEE_ACCESS_CODE}") String accessCode) {

        if (!accessCode.matches("[0-9]{6}")) {

            throw new IllegalStateException(
                "Committee PIN must contain exactly 6 digits"
            );
        }

        this.committeeUser = User
                .withUsername("chirudeep")
                .password(passwordEncoder.encode(accessCode))
                .roles("USER")
                .build();
    }

    @Override
    public UserDetails loadUserByUsername(String username)
            throws UsernameNotFoundException {

        if (!"chirudeep".equals(username)) {

            throw new UsernameNotFoundException(
                    "Invalid committee access"
            );
        }

        return committeeUser;
    }
}