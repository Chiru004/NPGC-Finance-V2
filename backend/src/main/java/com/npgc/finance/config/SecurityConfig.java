package com.npgc.finance.config;

import com.npgc.finance.security.CustomUserDetailsService;

import org.springframework.beans.factory.annotation.Value;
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
import org.springframework.security.web.authentication.rememberme.JdbcTokenRepositoryImpl;
import org.springframework.security.web.authentication.rememberme.PersistentTokenRepository;

import jakarta.servlet.DispatcherType;

import javax.sql.DataSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public PersistentTokenRepository tokenRepository(
            DataSource dataSource) {

        JdbcTokenRepositoryImpl repository =
                new JdbcTokenRepositoryImpl();

        repository.setDataSource(dataSource);

        return repository;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CustomUserDetailsService userDetailsService,
            PersistentTokenRepository tokenRepository,
            @Value("${APP_REMEMBER_ME_KEY}") String rememberMeKey,
            @Value("${APP_SECURE_COOKIES:false}") boolean secureCookies
    ) throws Exception {

        http

            .authorizeHttpRequests(auth -> auth

                .dispatcherTypeMatchers(
                    DispatcherType.ERROR
                ).permitAll()

                .requestMatchers(
                    "/api/auth/login",
                    "/api/auth/csrf"
                ).permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/health"
                ).permitAll()

                .requestMatchers(
                    "/api/**"
                ).authenticated()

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
                    "/emails",
                    "/users"
                ).permitAll()

                .anyRequest().authenticated()
            )

            .userDetailsService(userDetailsService)

            .formLogin(form -> form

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

            .rememberMe(remember -> remember

                .key(rememberMeKey)

                .tokenRepository(tokenRepository)

                .userDetailsService(userDetailsService)

                .rememberMeParameter("remember-me")

                .tokenValiditySeconds(30 * 24 * 60 * 60)

                .useSecureCookie(secureCookies)
            )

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