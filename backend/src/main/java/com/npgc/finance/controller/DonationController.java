package com.npgc.finance.controller;

import com.npgc.finance.dto.DonationRequest;
import com.npgc.finance.entity.Donation;
import com.npgc.finance.service.DonationService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/donations")
public class DonationController {

    private final DonationService service;

    public DonationController(DonationService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Donation createDonation(
            @Valid @RequestBody DonationRequest request) {

        return service.createDonation(request);
    }

    @GetMapping
    public List<Donation> getDonations(
            @RequestParam Integer year,
            @RequestParam(required = false) String search) {

        return service.searchDonations(year, search);
    }

    @GetMapping("/{id}")
    public Donation getDonationById(
            @PathVariable Long id) {

        return service.getDonationById(id);
    }

    @GetMapping("/summary")
    public Map<String, Object> getDonationSummary(
            @RequestParam Integer year) {

        return Map.of(
            "year", year,
            "totalDonations", service.getTotalDonations(year),
            "donationCount", service.getDonationCount(year)
        );
    }
}