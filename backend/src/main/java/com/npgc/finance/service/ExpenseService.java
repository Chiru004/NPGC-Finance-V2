package com.npgc.finance.service;

import com.npgc.finance.dto.ExpenseRequest;
import com.npgc.finance.dto.ExpensePaymentRequest;
import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.ExpensePayment;
import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.ExpenseRepository;
import com.npgc.finance.repository.ExpensePaymentRepository;
import com.npgc.finance.repository.FestivalYearRepository;
import com.npgc.finance.repository.DonationRepository;
import com.npgc.finance.service.FinancialNotificationListener.FinancialNotificationEvent;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@Service
@Transactional(readOnly = true)
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpensePaymentRepository paymentRepository;
    private final FestivalYearRepository yearRepository;
    private final DonationRepository donationRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final AuditLogService auditLogService;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            ExpensePaymentRepository paymentRepository,
            FestivalYearRepository yearRepository,
            DonationRepository donationRepository,
            ApplicationEventPublisher eventPublisher,
            AuditLogService auditLogService) {

        this.expenseRepository = expenseRepository;
        this.paymentRepository = paymentRepository;
        this.yearRepository = yearRepository;
        this.donationRepository = donationRepository;
        this.eventPublisher = eventPublisher;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public Expense createExpense(ExpenseRequest request) {

        FestivalYear festivalYear = yearRepository
                .findByYear(request.year())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Festival year not found"
                ));

        if (!festivalYear.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Festival year is inactive"
            );
        }

        Expense expense = new Expense();

        expense.setFestivalYear(festivalYear);
        expense.setExpenseName(request.expenseName().trim());
        expense.setVendorName(request.vendorName());
        expense.setCategory(request.category());
        expense.setTotalAmount(request.totalAmount());
        expense.setRemarks(request.remarks());
        expense.setExpenseDate(request.expenseDate());

        Expense savedExpense =
                expenseRepository.save(expense);

        BigDecimal availableBalance =
                calculateAvailableBalance(festivalYear);

        // Record expense creation in audit history
        String auditDescription = """
                New expense created: %s
                Vendor: %s
                Category: %s
                Total Amount: ₹%s
                Outstanding Amount: ₹%s
                Status: UNPAID
                Available Balance: ₹%s
                """.formatted(
                savedExpense.getExpenseName(),
                displayValue(savedExpense.getVendorName()),
                displayValue(savedExpense.getCategory()),
                savedExpense.getTotalAmount().toPlainString(),
                savedExpense.getTotalAmount().toPlainString(),
                availableBalance.toPlainString()
        );

        auditLogService.recordActivity(
                festivalYear.getYear(),
                "EXPENSE_CREATED",
                "EXPENSE",
                savedExpense.getId(),
                auditDescription
        );

        // Prepare email notification
        String subject = "New Expense Added - "
                + festivalYear.getYear();

        String message = """
                A new expense has been recorded.

                Festival Year: %s
                Expense ID: %s
                Expense Name: %s
                Vendor Name: %s
                Category: %s
                Total Expense Amount: ₹%s
                Amount Paid: ₹0.00
                Outstanding Amount: ₹%s
                Expense Date: %s
                Status: UNPAID
                Recorded By: %s
                Remarks: %s

                Available Balance: ₹%s

                Note: No money has been deducted yet.
                The balance will be reduced when a
                payment is recorded.
                """.formatted(
                festivalYear.getYear(),
                savedExpense.getId(),
                savedExpense.getExpenseName(),
                displayValue(savedExpense.getVendorName()),
                displayValue(savedExpense.getCategory()),
                savedExpense.getTotalAmount().toPlainString(),
                savedExpense.getTotalAmount().toPlainString(),
                savedExpense.getExpenseDate(),
                getCurrentUsername(),
                displayValue(savedExpense.getRemarks()),
                availableBalance.toPlainString()
        );

        eventPublisher.publishEvent(
                new FinancialNotificationEvent(
                        subject,
                        message
                )
        );

        return savedExpense;
    }

    public List<Expense> getAllExpenses(Integer year) {

        return expenseRepository
                .findByFestivalYear_YearOrderByExpenseDateDesc(year);
    }

    public List<Expense> searchExpenses(
            Integer year, String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllExpenses(year);
        }

        return expenseRepository
                .findByFestivalYear_YearAndExpenseNameContainingIgnoreCase(
                        year, keyword.trim());
    }

    public Expense getExpenseById(Long id) {

        return expenseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Expense not found"
                ));
    }

    @Transactional
    public ExpensePayment addPayment(
            Long expenseId,
            ExpensePaymentRequest request) {

        Expense expense = expenseRepository
                .findByIdForUpdate(expenseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Expense not found"
                ));

        if (!expense.getFestivalYear().isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Festival year is inactive"
            );
        }

        BigDecimal alreadyPaid =
                paymentRepository.getTotalPaidByExpense(expenseId);

        BigDecimal outstanding =
                expense.getTotalAmount().subtract(alreadyPaid);

        BigDecimal amount = request.amount();

        if (amount == null || amount.signum() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment must be greater than zero"
            );
        }

        if (amount.compareTo(outstanding) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment exceeds outstanding amount"
            );
        }

        if ("ADVANCE".equals(request.paymentType())
                && alreadyPaid.signum() > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Advance payment must be the first payment"
            );
        }

        if ("FINAL".equals(request.paymentType())
                && amount.compareTo(outstanding) != 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Final payment must settle outstanding amount"
            );
        }

        if (!"FINAL".equals(request.paymentType())
                && amount.compareTo(outstanding) == 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select FINAL for full settlement"
            );
        }

        ExpensePayment payment = new ExpensePayment();

        payment.setExpense(expense);
        payment.setAmount(amount);
        payment.setPaymentType(request.paymentType());
        payment.setPaymentMethod(request.paymentMethod());
        payment.setPaidBy(request.paidBy());
        payment.setRemarks(request.remarks());
        payment.setPaymentDate(request.paymentDate());

        // Save payment in MySQL
        ExpensePayment savedPayment =
                paymentRepository.save(payment);

        BigDecimal totalPaid =
                alreadyPaid.add(amount);

        BigDecimal remainingOutstanding =
                expense.getTotalAmount().subtract(totalPaid);

        FestivalYear festivalYear =
                expense.getFestivalYear();

        BigDecimal availableBalance =
                calculateAvailableBalance(festivalYear);

        String status = remainingOutstanding.signum() == 0
                ? "FULLY_PAID"
                : "PARTIALLY_PAID";

        String subject;
        String auditAction;

        if ("ADVANCE".equals(request.paymentType())) {

            subject = "Advance Payment Recorded";
            auditAction = "ADVANCE_PAYMENT_RECORDED";

        } else if ("FINAL".equals(request.paymentType())) {

            subject = "Expense Fully Settled";
            auditAction = "EXPENSE_FULLY_SETTLED";

        } else {

            subject = "Partial Payment Recorded";
            auditAction = "PARTIAL_PAYMENT_RECORDED";
        }

        // Record payment in audit history
        String auditDescription = """
                Payment of ₹%s recorded for %s.

                Expense ID: %s
                Payment ID: %s
                Payment Type: %s
                Payment Method: %s
                Total Expense: ₹%s
                Previous Payments: ₹%s
                Total Paid: ₹%s
                Outstanding Amount: ₹%s
                Status: %s
                Updated Available Balance: ₹%s
                """.formatted(
                amount.toPlainString(),
                expense.getExpenseName(),
                expense.getId(),
                savedPayment.getId(),
                savedPayment.getPaymentType(),
                savedPayment.getPaymentMethod(),
                expense.getTotalAmount().toPlainString(),
                alreadyPaid.toPlainString(),
                totalPaid.toPlainString(),
                remainingOutstanding.toPlainString(),
                status,
                availableBalance.toPlainString()
        );

        auditLogService.recordActivity(
                festivalYear.getYear(),
                auditAction,
                "EXPENSE",
                expense.getId(),
                auditDescription
        );

        subject = subject + " - " + festivalYear.getYear();

        // Prepare payment notification email
        String message = """
                An expense payment has been recorded.

                Festival Year: %s
                Expense ID: %s
                Payment ID: %s
                Expense Name: %s
                Vendor Name: %s
                Category: %s

                Total Expense Amount: ₹%s
                Previous Payments: ₹%s
                Current Payment: ₹%s
                Total Paid: ₹%s
                Remaining Outstanding: ₹%s

                Payment Type: %s
                Payment Method: %s
                Payment Date: %s
                Paid By: %s
                Recorded By: %s
                Status: %s
                Remarks: %s

                Updated Available Balance: ₹%s
                """.formatted(
                festivalYear.getYear(),
                expense.getId(),
                savedPayment.getId(),
                expense.getExpenseName(),
                displayValue(expense.getVendorName()),
                displayValue(expense.getCategory()),
                expense.getTotalAmount().toPlainString(),
                alreadyPaid.toPlainString(),
                amount.toPlainString(),
                totalPaid.toPlainString(),
                remainingOutstanding.toPlainString(),
                savedPayment.getPaymentType(),
                savedPayment.getPaymentMethod(),
                savedPayment.getPaymentDate(),
                displayValue(savedPayment.getPaidBy()),
                getCurrentUsername(),
                status,
                displayValue(savedPayment.getRemarks()),
                availableBalance.toPlainString()
        );

        // Send email after successful database commit
        eventPublisher.publishEvent(
                new FinancialNotificationEvent(
                        subject,
                        message
                )
        );

        return savedPayment;
    }

    public List<ExpensePayment> getPaymentHistory(
            Long expenseId) {

        getExpenseById(expenseId);

        return paymentRepository
                .findByExpense_IdOrderByPaymentDateDesc(expenseId);
    }

    public Map<String, Object> getExpenseDetails(Long id) {

        Expense expense = getExpenseById(id);

        BigDecimal paid =
                paymentRepository.getTotalPaidByExpense(id);

        BigDecimal outstanding =
                expense.getTotalAmount().subtract(paid);

        BigDecimal allocatedDonations =
                donationRepository.getTotalDonationsByExpense(id);

        BigDecimal fundingRequired =
                expense.getTotalAmount()
                        .subtract(allocatedDonations)
                        .max(BigDecimal.ZERO);

        BigDecimal excessFunding =
                allocatedDonations
                        .subtract(expense.getTotalAmount())
                        .max(BigDecimal.ZERO);

        String status;

        if (outstanding.signum() == 0) {
            status = "FULLY_PAID";
        } else if (paid.signum() == 0) {
            status = "UNPAID";
        } else {
            status = "PARTIALLY_PAID";
        }

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("expense", expense);
        result.put("totalAmount", expense.getTotalAmount());
        result.put("totalPaid", paid);
        result.put("outstanding", outstanding);
        result.put("status", status);
        result.put("allocatedDonations", allocatedDonations);
        result.put("fundingRequired", fundingRequired);
        result.put("excessFunding", excessFunding);

        result.put("donationCount",
                donationRepository.countByExpense_Id(id));

        result.put("donations",
                donationRepository
                    .findByExpense_IdOrderByDonationDateDesc(id));

        return result;
    }

    public Map<String, Object> getExpenseSummary(Integer year) {

        BigDecimal totalExpenses =
                expenseRepository.getTotalExpenses(year);

        BigDecimal totalPaid =
                paymentRepository.getTotalPaidByYear(year);

        BigDecimal advancePaid =
                paymentRepository.getTotalAdvancePaid(year);

        return Map.of(
                "year", year,
                "totalExpenses", totalExpenses,
                "totalPaid", totalPaid,
                "advancePaid", advancePaid,
                "outstanding", totalExpenses.subtract(totalPaid),
                "expenseCount",
                expenseRepository.countByFestivalYear_Year(year)
        );
    }

    private BigDecimal calculateAvailableBalance(
            FestivalYear festivalYear) {

        BigDecimal openingBalance =
                festivalYear.getOpeningBalance();

        BigDecimal totalDonations =
                donationRepository.getTotalDonations(
                        festivalYear.getYear()
                );

        BigDecimal totalPaid =
                paymentRepository.getTotalPaidByYear(
                        festivalYear.getYear()
                );

        return openingBalance
                .add(totalDonations)
                .subtract(totalPaid);
    }

    private String getCurrentUsername() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        return authentication != null
                ? authentication.getName()
                : "System";
    }

    private String displayValue(Object value) {

        if (value == null || value.toString().isBlank()) {
            return "Not specified";
        }

        return value.toString();
    }
}