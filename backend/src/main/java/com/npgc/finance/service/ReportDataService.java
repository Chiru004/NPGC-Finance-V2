package com.npgc.finance.service;

import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.AuditLog;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(
    readOnly = true,
    isolation = Isolation.REPEATABLE_READ
)
public class ReportDataService {

    private final FestivalYearService festivalYearService;
    private final DashboardService dashboardService;
    private final DonationService donationService;
    private final ExpenseService expenseService;
    private final AuditLogService auditLogService;

    public ReportDataService(
            FestivalYearService festivalYearService,
            DashboardService dashboardService,
            DonationService donationService,
            ExpenseService expenseService,
            AuditLogService auditLogService) {

        this.festivalYearService = festivalYearService;
        this.dashboardService = dashboardService;
        this.donationService = donationService;
        this.expenseService = expenseService;
        this.auditLogService = auditLogService;
    }

    public Map<String, Object> getReportData(Integer year) {

        festivalYearService.getByYear(year);

        Map<String, Object> report = new LinkedHashMap<>();

        report.put("committeeName",
                "Nagarampalem Ganesh Committee");

        report.put("year", year);
        report.put("generatedAt", Instant.now());

        report.put("summary",
                dashboardService.getDashboard(year));

        report.put("donations",
                donationService.getAllDonations(year));

        List<Expense> expenses =
                expenseService.getAllExpenses(year);

        List<Map<String, Object>> expenseDetails =
                new ArrayList<>();

        List<Map<String, Object>> payments =
                new ArrayList<>();

        List<Map<String, Object>> outstanding =
                new ArrayList<>();

        for (Expense expense : expenses) {

            Map<String, Object> details =
                    expenseService.getExpenseDetails(
                            expense.getId());

            expenseDetails.add(details);

            Map<String, Object> paymentRecord =
                    new LinkedHashMap<>();

            paymentRecord.put("expenseId",
                    expense.getId());

            paymentRecord.put("expenseName",
                    expense.getExpenseName());

            paymentRecord.put("paymentHistory",
                    expenseService.getPaymentHistory(
                            expense.getId()));

            payments.add(paymentRecord);

            if (!"FULLY_PAID".equals(
                    String.valueOf(details.get("status")))) {

                outstanding.add(details);
            }
        }

        report.put("expenses", expenseDetails);
        report.put("payments", payments);
        report.put("outstanding", outstanding);

        // Retrieve complete audit history
        List<AuditLog> auditHistory = new ArrayList<>();

        int page = 0;
        Page<AuditLog> auditPage;

        do {

            auditPage = auditLogService.getActivityHistory(
                    year, page, 100);

            auditHistory.addAll(auditPage.getContent());

            page++;

        } while (auditPage.hasNext());

        report.put("auditHistory", auditHistory);

        return report;
    }
}