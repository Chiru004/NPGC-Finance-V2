package com.npgc.finance.repository;

import com.npgc.finance.entity.EmailRecipient;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmailRecipientRepository
        extends JpaRepository<EmailRecipient, Long> {

    boolean existsByEmailIgnoreCase(String email);

    List<EmailRecipient> findAllByOrderByNameAsc();

    List<EmailRecipient> findByEnabledTrueOrderByNameAsc();
}