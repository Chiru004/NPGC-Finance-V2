package com.npgc.finance.service;

import com.npgc.finance.entity.EmailRecipient;
import com.npgc.finance.repository.EmailRecipientRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Locale;

@Service
public class EmailRecipientService {

    private final EmailRecipientRepository repository;

    private static final int MAX_RECIPIENTS = 20;

    public EmailRecipientService(
            EmailRecipientRepository repository) {

        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<EmailRecipient> getAllRecipients() {

        return repository.findAllByOrderByNameAsc();
    }

    @Transactional(readOnly = true)
    public List<String> getEnabledEmails() {

        return repository
                .findByEnabledTrueOrderByNameAsc()
                .stream()
                .map(EmailRecipient::getEmail)
                .distinct()
                .toList();
    }

    @Transactional
    public EmailRecipient addRecipient(
            String name,
            String email) {

        String normalizedName = name.trim();

        String normalizedEmail = email.trim()
                .toLowerCase(Locale.ROOT);

        if (normalizedName.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Recipient name is required"
            );
        }

        if (repository.existsByEmailIgnoreCase(
                normalizedEmail)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email address already exists"
            );
        }

        if (repository.count() >= MAX_RECIPIENTS) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum 20 email recipients allowed"
            );
        }

        EmailRecipient recipient =
                new EmailRecipient();

        recipient.setName(normalizedName);

        recipient.setEmail(normalizedEmail);

        recipient.setEnabled(true);

        return repository.save(recipient);
    }

    @Transactional
    public EmailRecipient updateStatus(
            Long id,
            boolean enabled) {

        EmailRecipient recipient = findRecipient(id);

        recipient.setEnabled(enabled);

        return repository.save(recipient);
    }

    @Transactional
    public void deleteRecipient(Long id) {

        EmailRecipient recipient = findRecipient(id);

        repository.delete(recipient);
    }

    private EmailRecipient findRecipient(Long id) {

        return repository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Email recipient not found"
                        )
                );
    }
}