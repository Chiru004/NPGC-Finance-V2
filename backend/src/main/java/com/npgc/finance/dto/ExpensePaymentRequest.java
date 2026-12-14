package com.npgc.finance.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpensePaymentRequest(

    @NotNull(message = "Payment amount is required")
    @DecimalMin(value = "0.01")
    @Digits(integer = 13, fraction = 2)
    BigDecimal amount,

    @NotBlank(message = "Payment type is required")
    @Pattern(
        regexp = "ADVANCE|PARTIAL|FINAL",
        message = "Invalid payment type"
    )
    String paymentType,

    @NotBlank(message = "Payment method is required")
    @Pattern(
        regexp = "CASH|UPI|BANK",
        message = "Invalid payment method"
    )
    String paymentMethod,

    @Size(max = 255)
    String paidBy,

    @Size(max = 1000)
    String remarks,

    @NotNull(message = "Payment date is required")
    @PastOrPresent
    LocalDate paymentDate

) {
}