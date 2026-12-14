package com.npgc.finance.config;

import com.npgc.finance.security.CustomUserDetailsService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

import jakarta.servlet.DispatcherType;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CustomUserDetailsService userDetailsService
    ) throws Exception {

        http

            .authorizeHttpRequests(auth -> auth

                .dispatcherTypeMatchers(
                    DispatcherType.ERROR
                ).permitAll()

                // Public authentication endpoints

                .requestMatchers(
                    "/api/auth/login",
                    "/api/auth/csrf"
                ).permitAll()

                // Public financial dashboard

                .requestMatchers(
                    HttpMethod.GET,
                    "/health",
                    "/api/public/dashboard",
                    "/api/public/years"
                ).permitAll()

                // Individual user management disabled

                .requestMatchers(
                    "/api/users",
                    "/api/users/**"
                ).denyAll()

                // All financial APIs require committee PIN

                .requestMatchers(
                    "/api/**"
                ).authenticated()

                // React frontend pages and assets

                .requestMatchers(
                    HttpMethod.GET,
                    "/",
                    "/index.html",
                    "/login",
                    "/assets/**",
                    "/favicon.svg",
                    "/favicon.ico",
                    "/icons.svg",
                    "/donations",
                    "/donations/add",
                    "/expenses",
                    "/expenses/add",
                    "/expenses/*/payment",
                    "/expenses/*/history",
                    "/reports",
                    "/years",
                    "/bank",
                    "/qr",
                    "/gallery",
                    "/audit",
                    "/emails"
                ).permitAll()

                .anyRequest().authenticated()
            )

            .userDetailsService(userDetailsService)

            // Shared PIN authentication

            .formLogin(form -> form

                .loginPage("/login")

                .loginProcessingUrl("/api/auth/login")

                .successHandler(
                    (request, response, authentication) ->
                        response.setStatus(200)
                )

                .failureHandler(
                    (request, response, exception) ->
                        response.setStatus(401)
                )

                .permitAll()
            )

            // Lock application / Logout

            .logout(logout -> logout

                .logoutUrl("/api/auth/logout")

                .invalidateHttpSession(true)

                .clearAuthentication(true)

                .deleteCookies(
                    "JSESSIONID",
                    "remember-me"
                )

                .logoutSuccessHandler(
                    (request, response, authentication) ->
                        response.setStatus(200)
                )
            )

            // Unauthorized request handling

            .exceptionHandling(exception -> exception

                .authenticationEntryPoint(
                    new HttpStatusEntryPoint(
                        HttpStatus.UNAUTHORIZED
                    )
                )
            );

        return http.build();
    }
}