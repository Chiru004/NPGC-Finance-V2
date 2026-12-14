package com.npgc.finance.service;

import com.npgc.finance.entity.Donation;
import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.ExpensePayment;
import com.npgc.finance.entity.FestivalYear;

import com.npgc.finance.service.FinancialNotificationListener
        .FinancialNotificationEvent;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;

@Service
public class FinancialCorrectionService {

    private final EntityManager entityManager;

    private final AuditLogService auditLogService;

    private final ApplicationEventPublisher eventPublisher;

    public FinancialCorrectionService(
            EntityManager entityManager,
            AuditLogService auditLogService,
            ApplicationEventPublisher eventPublisher) {

        this.entityManager = entityManager;

        this.auditLogService = auditLogService;

        this.eventPublisher = eventPublisher;
    }

    // ========================================
    // UPDATE OPENING BALANCE
    // ========================================

    @Transactional
    public Map<String, Object> updateOpeningBalance(
            Integer year,
            BigDecimal newBalance) {

        if (newBalance == null
                || newBalance.compareTo(BigDecimal.ZERO) < 0
                || newBalance.scale() > 2
                || newBalance.compareTo(
                    new BigDecimal("9999999999999.99")
                ) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid opening balance"
            );
        }

        FestivalYear festivalYear = entityManager
                .createQuery(
                    "SELECT f FROM FestivalYear f "
                    + "WHERE f.year = :year",
                    FestivalYear.class
                )
                .setParameter("year", year)
                .setLockMode(LockModeType.PESSIMISTIC_WRITE)
                .getResultList()
                .stream()
                .findFirst()
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Festival year not found"
                    )
                );

        verifyActiveYear(festivalYear);

        BigDecimal previousBalance =
                festivalYear.getOpeningBalance();

        if (previousBalance.compareTo(newBalance) == 0) {

            return Map.of(
                    "success", true,
                    "message", "Opening balance is unchanged"
            );
        }

        festivalYear.setOpeningBalance(newBalance);

        String description =
                "Festival Year: " + year
                + "\nPrevious Opening Balance: INR "
                + previousBalance.toPlainString()
                + "\nUpdated Opening Balance: INR "
                + newBalance.toPlainString();

        auditLogService.recordActivity(
                year,
                "OPENING_BALANCE_UPDATED",
                "FESTIVAL_YEAR",
                festivalYear.getId(),
                description
        );

        publishNotification(
                "Opening Balance Updated",
                description
        );

        return Map.of(
                "success", true,
                "message", "Opening balance updated",
                "year", year,
                "openingBalance", newBalance
        );
    }

    // ========================================
    // DELETE INCORRECT DONATION
    // ========================================

    @Transactional
    public Map<String, Object> deleteDonation(
            Long id,
            String reason) {

        verifyReason(reason);

        Donation donation = entityManager.find(
                Donation.class,
                id,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (donation == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Donation not found"
            );
        }

        FestivalYear festivalYear =
                donation.getFestivalYear();

        verifyActiveYear(festivalYear);

        Integer year = festivalYear.getYear();

        String description =
                "Donation ID: " + id
                + "\nFestival Year: " + year
                + "\nDonor: " + donation.getDonorName()
                + "\nDeleted Amount: INR "
                + donation.getAmount().toPlainString()
                + "\nReason: " + reason.trim();

        entityManager.remove(donation);

        auditLogService.recordActivity(
                year,
                "DONATION_DELETED",
                "DONATION",
                id,
                description
        );

        publishNotification(
                "Donation Record Deleted",
                description
        );

        return Map.of(
                "success", true,
                "message", "Donation deleted successfully"
        );
    }

    // ========================================
    // DELETE INCORRECT EXPENSE
    // ========================================

    @Transactional
    public Map<String, Object> deleteExpense(
            Long id,
            String reason) {

        verifyReason(reason);

        Expense expense = entityManager.find(
                Expense.class,
                id,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (expense == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Expense not found"
            );
        }

        FestivalYear festivalYear =
                expense.getFestivalYear();

        verifyActiveYear(festivalYear);

        Long paymentCount = entityManager.createQuery(
                "SELECT COUNT(p) FROM ExpensePayment p "
                + "WHERE p.expense.id = :id",
                Long.class
        )
        .setParameter("id", id)
        .getSingleResult();

        if (paymentCount > 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This expense has recorded payments. "
                    + "Correct those payments first."
            );
        }

        Long donationCount = entityManager.createQuery(
                "SELECT COUNT(d) FROM Donation d "
                + "WHERE d.expense.id = :id",
                Long.class
        )
        .setParameter("id", id)
        .getSingleResult();

        if (donationCount > 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This expense has linked donations. "
                    + "Resolve the donation allocations first."
            );
        }

        Integer year = festivalYear.getYear();

        String description =
                "Expense ID: " + id
                + "\nFestival Year: " + year
                + "\nExpense: " + expense.getExpenseName()
                + "\nDeleted Cost: INR "
                + expense.getTotalAmount().toPlainString()
                + "\nReason: " + reason.trim();

        entityManager.remove(expense);

        auditLogService.recordActivity(
                year,
                "EXPENSE_DELETED",
                "EXPENSE",
                id,
                description
        );

        publishNotification(
                "Expense Record Deleted",
                description
        );

        return Map.of(
                "success", true,
                "message", "Expense deleted successfully"
        );
    }

    // ========================================
    // DELETE INCORRECT PAYMENT
    // ========================================

    @Transactional
    public Map<String, Object> deletePayment(
            Long expenseId,
            Long paymentId,
            String reason) {

        verifyReason(reason);

        Expense expense = entityManager.find(
                Expense.class,
                expenseId,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (expense == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Expense not found"
            );
        }

        FestivalYear festivalYear =
                expense.getFestivalYear();

        verifyActiveYear(festivalYear);

        ExpensePayment payment = entityManager.find(
                ExpensePayment.class,
                paymentId,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (payment == null
                || !payment.getExpense().getId()
                        .equals(expenseId)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Payment not found"
            );
        }

        // Correct payments in reverse recording order
        // to preserve advance/partial/final consistency.

        Long latestPaymentId = entityManager.createQuery(
                "SELECT MAX(p.id) FROM ExpensePayment p "
                + "WHERE p.expense.id = :expenseId",
                Long.class
        )
        .setParameter("expenseId", expenseId)
        .getSingleResult();

        if (!paymentId.equals(latestPaymentId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only the most recently recorded payment "
                    + "can be deleted first."
            );
        }

        Integer year = festivalYear.getYear();

        String description =
                "Expense ID: " + expenseId
                + "\nPayment ID: " + paymentId
                + "\nFestival Year: " + year
                + "\nExpense: " + expense.getExpenseName()
                + "\nDeleted Payment: INR "
                + payment.getAmount().toPlainString()
                + "\nReason: " + reason.trim();

        entityManager.remove(payment);

        auditLogService.recordActivity(
                year,
                "PAYMENT_DELETED",
                "EXPENSE",
                expenseId,
                description
        );

        publishNotification(
                "Expense Payment Corrected",
                description
        );

        return Map.of(
                "success", true,
                "message", "Payment deleted successfully"
        );
    }

    // ========================================
    // COMMON VALIDATION
    // ========================================

    private void verifyActiveYear(
            FestivalYear festivalYear) {

        if (!festivalYear.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Inactive festival years cannot be modified"
            );
        }
    }

    private void verifyReason(String reason) {

        if (reason == null
                || reason.isBlank()
                || reason.length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A correction reason is required "
                    + "(maximum 500 characters)"
            );
        }
    }

    private void publishNotification(
            String subject,
            String message) {

        eventPublisher.publishEvent(
                new FinancialNotificationEvent(
                        subject,
                        message
                )
        );
    }
}