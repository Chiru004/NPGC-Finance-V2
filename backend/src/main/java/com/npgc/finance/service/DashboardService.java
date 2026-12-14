package com.npgc.finance.service;

import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.DonationRepository;
import com.npgc.finance.repository.ExpenseRepository;
import com.npgc.finance.repository.ExpensePaymentRepository;
import com.npgc.finance.repository.FestivalYearRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.Map;

@Service
public class DashboardService {

    private final FestivalYearRepository yearRepository;
    private final DonationRepository donationRepository;
    private final ExpenseRepository expenseRepository;
    private final ExpensePaymentRepository paymentRepository;

    public DashboardService(
            FestivalYearRepository yearRepository,
            DonationRepository donationRepository,
            ExpenseRepository expenseRepository,
            ExpensePaymentRepository paymentRepository) {

        this.yearRepository = yearRepository;
        this.donationRepository = donationRepository;
        this.expenseRepository = expenseRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(
        readOnly = true,
        isolation = Isolation.REPEATABLE_READ
    )
    public Map<String, Object> getDashboard(Integer year) {

        FestivalYear festivalYear = yearRepository
                .findByYear(year)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Festival year not found"
                ));

        BigDecimal openingBalance =
                festivalYear.getOpeningBalance();

        BigDecimal totalDonations =
                donationRepository.getTotalDonations(year);

        BigDecimal totalExpenses =
                expenseRepository.getTotalExpenses(year);

        BigDecimal totalPaid =
                paymentRepository.getTotalPaidByYear(year);

        BigDecimal advancePaid =
                paymentRepository.getTotalAdvancePaid(year);

        BigDecimal outstanding =
                totalExpenses.subtract(totalPaid);

        BigDecimal availableBalance = openingBalance
                .add(totalDonations)
                .subtract(totalPaid);

        return Map.of(
                "year", year,
                "openingBalance", openingBalance,
                "totalDonations", totalDonations,
                "totalExpenses", totalExpenses,
                "totalPaid", totalPaid,
                "advancePaid", advancePaid,
                "outstanding", outstanding,
                "availableBalance", availableBalance,
                "donationCount",
                donationRepository.countByFestivalYear_Year(year),
                "expenseCount",
                expenseRepository.countByFestivalYear_Year(year)
        );
    }
}