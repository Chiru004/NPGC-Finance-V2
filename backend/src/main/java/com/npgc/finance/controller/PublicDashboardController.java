package com.npgc.finance.controller;

import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.FestivalYearRepository;
import com.npgc.finance.service.DashboardService;

import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicDashboardController {

    private final DashboardService dashboardService;

    private final FestivalYearRepository yearRepository;

    public PublicDashboardController(
            DashboardService dashboardService,
            FestivalYearRepository yearRepository) {

        this.dashboardService = dashboardService;

        this.yearRepository = yearRepository;
    }

    // Public festival years

    @GetMapping("/years")
    public List<Map<String, Object>> getYears() {

        return yearRepository.findAll()
                .stream()
                .sorted(
                    Comparator.comparing(
                        FestivalYear::getYear
                    ).reversed()
                )
                .map(year -> Map.<String, Object>of(
                    "year", year.getYear(),
                    "active", year.isActive()
                ))
                .toList();
    }

    // Public financial dashboard

    @GetMapping("/dashboard")
    public Map<String, Object> getDashboard(
            @RequestParam Integer year) {

        Map<String, Object> data =
                dashboardService.getDashboard(year);

        return Map.of(
                "year", year,
                "openingBalance", data.get("openingBalance"),
                "availableBalance", data.get("availableBalance"),
                "totalDonations", data.get("totalDonations"),
                "totalExpenses", data.get("totalExpenses"),
                "totalPaid", data.get("totalPaid"),
                "advancePaid", data.get("advancePaid"),
                "outstanding", data.get("outstanding"),
                "donationCount", data.get("donationCount"),
                "expenseCount", data.get("expenseCount")
        );
    }
}