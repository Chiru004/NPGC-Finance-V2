package com.npgc.finance.service;

import com.npgc.finance.dto.DonationRequest;
import com.npgc.finance.entity.Donation;
import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.DonationRepository;
import com.npgc.finance.repository.ExpenseRepository;
import com.npgc.finance.repository.FestivalYearRepository;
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

@Service
public class DonationService {

    private final DonationRepository donationRepository;
    private final FestivalYearRepository yearRepository;
    private final ExpenseRepository expenseRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final DashboardService dashboardService;
    private final AuditLogService auditLogService;

    public DonationService(
            DonationRepository donationRepository,
            FestivalYearRepository yearRepository,
            ExpenseRepository expenseRepository,
            ApplicationEventPublisher eventPublisher,
            DashboardService dashboardService,
            AuditLogService auditLogService) {

        this.donationRepository = donationRepository;
        this.yearRepository = yearRepository;
        this.expenseRepository = expenseRepository;
        this.eventPublisher = eventPublisher;
        this.dashboardService = dashboardService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public Donation createDonation(DonationRequest request) {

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

        Donation donation = new Donation();

        donation.setFestivalYear(festivalYear);
        donation.setDonorName(request.donorName().trim());
        donation.setPhoneNumber(request.phoneNumber());
        donation.setAmount(request.amount());
        donation.setPaymentMethod(request.paymentMethod());
        donation.setPurpose(request.purpose());
        donation.setReceivedBy(request.receivedBy());
        donation.setRemarks(request.remarks());
        donation.setDonationDate(request.donationDate());

        if (request.expenseId() != null) {

            Expense expense = expenseRepository
                    .findById(request.expenseId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Expense not found"
                    ));

            if (!expense.getFestivalYear().getId()
                    .equals(festivalYear.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Donation and expense must belong to the same festival year"
                );
            }

            donation.setExpense(expense);
            donation.setPurpose(expense.getExpenseName());
        }

        // Save donation in MySQL
        Donation savedDonation =
                donationRepository.save(donation);

        // Identify the logged-in user
        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        String recordedBy = authentication != null
                ? authentication.getName()
                : "System";

        // Calculate updated available balance
        Object availableBalance = dashboardService
                .getDashboard(festivalYear.getYear())
                .get("availableBalance");

        String purpose = savedDonation.getPurpose() == null
                || savedDonation.getPurpose().isBlank()
                ? "General Donation"
                : savedDonation.getPurpose();

        // Record activity in audit history
        String auditDescription = """
                Donation of ₹%s received from %s.
                Payment Method: %s
                Purpose: %s
                Available Balance: ₹%s
                """.formatted(
                savedDonation.getAmount().toPlainString(),
                savedDonation.getDonorName(),
                savedDonation.getPaymentMethod(),
                purpose,
                availableBalance
        );

        auditLogService.recordActivity(
                festivalYear.getYear(),
                "DONATION_CREATED",
                "DONATION",
                savedDonation.getId(),
                auditDescription
        );

        // Prepare email subject
        String subject = "New Donation Received - "
                + festivalYear.getYear();

        // Prepare email message
        String message = """
                A new donation has been recorded.

                Festival Year: %s
                Donation ID: %s
                Donor Name: %s
                Donation Amount: ₹%s
                Payment Method: %s
                Purpose: %s
                Donation Date: %s
                Received By: %s
                Recorded By: %s
                Remarks: %s

                Updated Available Balance: ₹%s
                """.formatted(
                festivalYear.getYear(),
                savedDonation.getId(),
                savedDonation.getDonorName(),
                savedDonation.getAmount().toPlainString(),
                savedDonation.getPaymentMethod(),
                purpose,
                savedDonation.getDonationDate(),
                savedDonation.getReceivedBy() == null
                        ? "Not specified"
                        : savedDonation.getReceivedBy(),
                recordedBy,
                savedDonation.getRemarks() == null
                        ? "None"
                        : savedDonation.getRemarks(),
                availableBalance
        );

        // Send notification only after successful commit
        eventPublisher.publishEvent(
                new FinancialNotificationEvent(
                        subject,
                        message
                )
        );

        return savedDonation;
    }

    public List<Donation> getAllDonations(Integer year) {

        return donationRepository
                .findByFestivalYear_YearOrderByDonationDateDesc(year);
    }

    public List<Donation> searchDonations(
            Integer year, String keyword) {

        if (keyword == null || keyword.isBlank()) {
            return getAllDonations(year);
        }

        return donationRepository
                .findByFestivalYear_YearAndDonorNameContainingIgnoreCase(
                        year, keyword.trim());
    }

    public Donation getDonationById(Long id) {

        return donationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Donation not found"
                ));
    }

    public BigDecimal getTotalDonations(Integer year) {

        return donationRepository.getTotalDonations(year);
    }

    public long getDonationCount(Integer year) {

        return donationRepository.countByFestivalYear_Year(year);
    }
}