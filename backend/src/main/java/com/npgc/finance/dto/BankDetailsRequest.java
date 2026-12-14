package com.npgc.finance.dto;

import jakarta.validation.constraints.*;

public record BankDetailsRequest(

    @NotNull(message = "Festival year is required")
    @Min(2000)
    @Max(2100)
    Integer year,

    @NotBlank(message = "Account holder name is required")
    @Size(max = 255)
    String accountHolderName,

    @NotBlank(message = "Bank name is required")
    @Size(max = 255)
    String bankName,

    @NotBlank(message = "Account number is required")
    @Pattern(
        regexp = "[0-9]{6,30}",
        message = "Invalid account number"
    )
    String accountNumber,

    @NotBlank(message = "IFSC code is required")
    @Pattern(
        regexp = "[A-Z]{4}0[A-Z0-9]{6}",
        message = "Invalid IFSC code"
    )
    String ifscCode,

    @Size(max = 255)
    String branchName,

    @Size(max = 255)
    String upiId

) {
}