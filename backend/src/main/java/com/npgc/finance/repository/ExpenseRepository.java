package com.npgc.finance.repository;

import com.npgc.finance.entity.Expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Lock;

import jakarta.persistence.LockModeType;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository
        extends JpaRepository<Expense, Long> {

    List<Expense> findByFestivalYear_YearOrderByExpenseDateDesc(
            Integer year);

    List<Expense> findByFestivalYear_YearAndExpenseNameContainingIgnoreCase(
            Integer year, String expenseName);

    @Query("""
        SELECT COALESCE(SUM(e.totalAmount), 0)
        FROM Expense e
        WHERE e.festivalYear.year = :year
        """)
    BigDecimal getTotalExpenses(@Param("year") Integer year);

    long countByFestivalYear_Year(Integer year);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Expense e WHERE e.id = :id")
    Optional<Expense> findByIdForUpdate(@Param("id") Long id);
}