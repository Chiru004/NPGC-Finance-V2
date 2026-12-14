package com.npgc.finance.service;

import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.FestivalYearRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.util.List;

@Service
public class FestivalYearService {

    private final FestivalYearRepository repository;
    private final AuditLogService auditLogService;

    public FestivalYearService(
            FestivalYearRepository repository,
            AuditLogService auditLogService) {

        this.repository = repository;
        this.auditLogService = auditLogService;
    }

    public List<FestivalYear> getAllYears() {

        return repository.findAll(
                Sort.by(
                        Sort.Direction.DESC,
                        "year"
                )
        );
    }

    public FestivalYear getByYear(Integer year) {

        return repository.findByYear(year)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Festival year not found"
                ));
    }

    @Transactional
    public FestivalYear createYear(FestivalYear festivalYear) {

        Integer year = festivalYear.getYear();

        if (year == null || year < 2000 || year > 2100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid festival year"
            );
        }

        if (repository.existsByYear(year)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Festival year already exists"
            );
        }

        if (festivalYear.getOpeningBalance() == null) {

            festivalYear.setOpeningBalance(BigDecimal.ZERO);
        }

        FestivalYear newYear = new FestivalYear();

        newYear.setYear(year);
        newYear.setOpeningBalance(
                festivalYear.getOpeningBalance()
        );
        newYear.setActive(true);

        // Save festival year in MySQL
        FestivalYear savedYear = repository.save(newYear);

        // Prepare audit description
        String auditDescription = """
                New festival year created.

                Festival Year: %s
                Opening Balance: ₹%s
                Status: ACTIVE
                """.formatted(
                savedYear.getYear(),
                savedYear.getOpeningBalance().toPlainString()
        );

        // Record activity in audit history
        auditLogService.recordActivity(
                savedYear.getYear(),
                "FESTIVAL_YEAR_CREATED",
                "FESTIVAL_YEAR",
                savedYear.getId(),
                auditDescription
        );

        return savedYear;
    }
}