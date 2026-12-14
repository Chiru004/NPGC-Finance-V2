package com.npgc.finance.repository;

import com.npgc.finance.entity.Donation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface DonationRepository
        extends JpaRepository<Donation, Long> {

    List<Donation> findByFestivalYear_YearOrderByDonationDateDesc(
            Integer year);

    List<Donation> findByFestivalYear_YearAndDonorNameContainingIgnoreCase(
            Integer year, String donorName);

    @Query("""
        SELECT COALESCE(SUM(d.amount), 0)
        FROM Donation d
        WHERE d.festivalYear.year = :year
        """)
    BigDecimal getTotalDonations(
            @Param("year") Integer year);

    long countByFestivalYear_Year(Integer year);

    List<Donation> findByExpense_IdOrderByDonationDateDesc(
            Long expenseId);

    @Query("""
        SELECT COALESCE(SUM(d.amount), 0)
        FROM Donation d
        WHERE d.expense.id = :expenseId
        """)
    BigDecimal getTotalDonationsByExpense(
            @Param("expenseId") Long expenseId);

    long countByExpense_Id(Long expenseId);
}