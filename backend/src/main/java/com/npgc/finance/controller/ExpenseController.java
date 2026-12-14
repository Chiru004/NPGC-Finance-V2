package com.npgc.finance.controller;

import com.npgc.finance.dto.ExpenseRequest;
import com.npgc.finance.dto.ExpensePaymentRequest;
import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.ExpensePayment;
import com.npgc.finance.service.ExpenseService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService service;

    public ExpenseController(ExpenseService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Expense createExpense(
            @Valid @RequestBody ExpenseRequest request) {

        return service.createExpense(request);
    }

    @GetMapping
    public List<Expense> getExpenses(
            @RequestParam Integer year,
            @RequestParam(required = false) String search) {

        return service.searchExpenses(year, search);
    }

    @GetMapping("/{id}")
    public Map<String, Object> getExpenseDetails(
            @PathVariable Long id) {

        return service.getExpenseDetails(id);
    }

    @PostMapping("/{id}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public ExpensePayment addPayment(
            @PathVariable Long id,
            @Valid @RequestBody ExpensePaymentRequest request) {

        return service.addPayment(id, request);
    }

    @GetMapping("/{id}/payments")
    public List<ExpensePayment> getPaymentHistory(
            @PathVariable Long id) {

        return service.getPaymentHistory(id);
    }

    @GetMapping("/summary")
    public Map<String, Object> getExpenseSummary(
            @RequestParam Integer year) {

        return service.getExpenseSummary(year);
    }
}