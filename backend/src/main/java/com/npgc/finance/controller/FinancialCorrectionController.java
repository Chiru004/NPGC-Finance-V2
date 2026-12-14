package com.npgc.finance.controller;

import com.npgc.finance.service.FinancialCorrectionService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/corrections")
public class FinancialCorrectionController {

    private final FinancialCorrectionService service;

    @Value("${app.financial.manager.username:chirudeep}")
    private String managerUsername;

    public FinancialCorrectionController(
            FinancialCorrectionService service) {

        this.service = service;
    }

    // ========================================
    // REQUEST MODELS
    // ========================================

    public record OpeningBalanceRequest(

            @NotNull
            @DecimalMin("0.00")
            @Digits(integer = 13, fraction = 2)
            BigDecimal openingBalance

    ) {
    }

    public record DeleteRequest(

            @NotBlank
            @Size(max = 500)
            String reason

    ) {
    }

    // ========================================
    // ADMINISTRATOR PERMISSION
    // ========================================

    private boolean hasPermission(
            Principal principal) {

        return principal != null
                && managerUsername.equals(
                        principal.getName()
                );
    }

    private void verifyPermission(
            Principal principal) {

        if (!hasPermission(principal)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the authorized administrator "
                    + "can make financial corrections"
            );
        }
    }

    @GetMapping("/permission")
    public Map<String, Boolean> getPermission(
            Principal principal) {

        return Map.of(
                "allowed",
                hasPermission(principal)
        );
    }

    // ========================================
    // UPDATE OPENING BALANCE
    // ========================================

    @PatchMapping("/years/{year}/opening-balance")
    public Map<String, Object> updateOpeningBalance(

            @PathVariable Integer year,

            @Valid
            @RequestBody OpeningBalanceRequest request,

            Principal principal) {

        verifyPermission(principal);

        return service.updateOpeningBalance(
                year,
                request.openingBalance()
        );
    }

    // ========================================
    // DELETE DONATION
    // ========================================

    @DeleteMapping("/donations/{id}")
    public Map<String, Object> deleteDonation(

            @PathVariable Long id,

            @Valid
            @RequestBody DeleteRequest request,

            Principal principal) {

        verifyPermission(principal);

        return service.deleteDonation(
                id,
                request.reason()
        );
    }

    // ========================================
    // DELETE EXPENSE
    // ========================================

    @DeleteMapping("/expenses/{id}")
    public Map<String, Object> deleteExpense(

            @PathVariable Long id,

            @Valid
            @RequestBody DeleteRequest request,

            Principal principal) {

        verifyPermission(principal);

        return service.deleteExpense(
                id,
                request.reason()
        );
    }

    // ========================================
    // DELETE PAYMENT
    // ========================================

    @DeleteMapping(
        "/expenses/{expenseId}/payments/{paymentId}"
    )
    public Map<String, Object> deletePayment(

            @PathVariable Long expenseId,

            @PathVariable Long paymentId,

            @Valid
            @RequestBody DeleteRequest request,

            Principal principal) {

        verifyPermission(principal);

        return service.deletePayment(
                expenseId,
                paymentId,
                request.reason()
        );
    }
}