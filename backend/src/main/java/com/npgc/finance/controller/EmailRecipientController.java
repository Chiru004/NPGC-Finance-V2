package com.npgc.finance.controller;

import com.npgc.finance.entity.EmailRecipient;
import com.npgc.finance.service.EmailRecipientService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/email-recipients")
public class EmailRecipientController {

    private final EmailRecipientService service;

    @Value("${app.email.manager.username:chirudeep}")
    private String managerUsername;

    public EmailRecipientController(
            EmailRecipientService service) {

        this.service = service;
    }

    public record RecipientRequest(

            @NotBlank
            @Size(max = 100)
            String name,

            @NotBlank
            @Email
            @Size(max = 254)
            String email
    ) {
    }

    public record StatusRequest(

            @NotNull
            Boolean enabled
    ) {
    }

    private void verifyPermission(Principal principal) {

        if (principal == null ||
                !managerUsername.equals(
                        principal.getName())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot manage email recipients"
            );
        }
    }

    @GetMapping("/permission")
    public Map<String, Boolean> getPermission(
            Principal principal) {

        boolean allowed = principal != null &&
                managerUsername.equals(
                        principal.getName());

        return Map.of("allowed", allowed);
    }

    @GetMapping
    public List<EmailRecipient> getRecipients(
            Principal principal) {

        verifyPermission(principal);

        return service.getAllRecipients();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmailRecipient addRecipient(

            @Valid
            @RequestBody RecipientRequest request,

            Principal principal) {

        verifyPermission(principal);

        return service.addRecipient(
                request.name(),
                request.email()
        );
    }

    @PatchMapping("/{id}/status")
    public EmailRecipient updateStatus(

            @PathVariable Long id,

            @Valid
            @RequestBody StatusRequest request,

            Principal principal) {

        verifyPermission(principal);

        return service.updateStatus(
                id,
                request.enabled()
        );
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> deleteRecipient(

            @PathVariable Long id,

            Principal principal) {

        verifyPermission(principal);

        service.deleteRecipient(id);

        return Map.of(
                "success", true,
                "message", "Email recipient removed"
        );
    }
}