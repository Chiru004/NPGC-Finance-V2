package com.npgc.finance.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ExpenseRequest(

    @NotNull(message = "Festival year is required")
    @Min(2000)
    @Max(2100)
    Integer year,

    @NotBlank(message = "Expense name is required")
    @Size(max = 255)
    String expenseName,

    @Size(max = 255)
    String vendorName,

    @Size(max = 255)
    String category,

    @NotNull(message = "Total amount is required")
    @DecimalMin(value = "0.01")
    @Digits(integer = 13, fraction = 2)
    BigDecimal totalAmount,

    @Size(max = 1000)
    String remarks,

    @NotNull(message = "Expense date is required")
    @PastOrPresent
    LocalDate expenseDate

) {
}