package com.npgc.finance.repository;

import com.npgc.finance.entity.BankDetails;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BankDetailsRepository
        extends JpaRepository<BankDetails, Long> {

    Optional<BankDetails> findByFestivalYear_Year(
            Integer year);

    boolean existsByFestivalYear_Year(Integer year);
}