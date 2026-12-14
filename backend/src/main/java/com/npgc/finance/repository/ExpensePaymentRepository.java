package com.npgc.finance.repository;

import com.npgc.finance.entity.ExpensePayment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface ExpensePaymentRepository
        extends JpaRepository<ExpensePayment, Long> {

    List<ExpensePayment> findByExpense_IdOrderByPaymentDateDesc(
            Long expenseId);

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM ExpensePayment p
        WHERE p.expense.id = :expenseId
        """)
    BigDecimal getTotalPaidByExpense(
            @Param("expenseId") Long expenseId);

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM ExpensePayment p
        WHERE p.expense.festivalYear.year = :year
        """)
    BigDecimal getTotalPaidByYear(
            @Param("year") Integer year);

    @Query("""
        SELECT COALESCE(SUM(p.amount), 0)
        FROM ExpensePayment p
        WHERE p.expense.festivalYear.year = :year
        AND p.paymentType = 'ADVANCE'
        """)
    BigDecimal getTotalAdvancePaid(
            @Param("year") Integer year);
}