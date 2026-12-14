package com.npgc.finance.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record DonationRequest(

    @NotNull(message = "Festival year is required")
    @Min(2000)
    @Max(2100)
    Integer year,

    @NotBlank(message = "Donor name is required")
    @Size(max = 255)
    String donorName,

    @Size(max = 20)
    String phoneNumber,

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01",
                message = "Amount must be greater than zero")
    @Digits(integer = 13, fraction = 2)
    BigDecimal amount,

    @NotBlank(message = "Payment method is required")
    @Pattern(
        regexp = "CASH|UPI|BANK",
        message = "Payment method must be CASH, UPI or BANK"
    )
    String paymentMethod,

    @Size(max = 255)
    String purpose,

    @Positive
    Long expenseId,

    @Size(max = 255)
    String receivedBy,

    @Size(max = 1000)
    String remarks,

    @NotNull(message = "Donation date is required")
    @PastOrPresent(message = "Donation date cannot be in the future")
    LocalDate donationDate

) {
}