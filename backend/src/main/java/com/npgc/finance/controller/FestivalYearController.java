package com.npgc.finance.controller;

import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.service.FestivalYearService;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.util.List;

@RestController
@RequestMapping("/api/years")
public class FestivalYearController {

    private final FestivalYearService service;

    public FestivalYearController(FestivalYearService service) {
        this.service = service;
    }

    @GetMapping
    public List<FestivalYear> getAllYears() {
        return service.getAllYears();
    }

    @GetMapping("/{year}")
    public FestivalYear getByYear(@PathVariable Integer year) {
        return service.getByYear(year);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FestivalYear createYear(
            @RequestBody FestivalYear festivalYear) {
        return service.createYear(festivalYear);
    }
}