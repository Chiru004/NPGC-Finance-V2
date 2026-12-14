package com.npgc.finance.service;

import com.npgc.finance.entity.EmailRecipient;
import com.npgc.finance.repository.EmailRecipientRepository;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Component
public class EmailRecipientInitializer
        implements ApplicationRunner {

    private final EmailRecipientRepository repository;

    @Value("${app.notifications.email.recipients:}")
    private String configuredRecipients;

    @Value("${app.email.import-existing:false}")
    private boolean importExisting;

    public EmailRecipientInitializer(
            EmailRecipientRepository repository) {

        this.repository = repository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        if (!importExisting) {
            return;
        }

        if (repository.count() > 0) {
            return;
        }

        if (configuredRecipients == null ||
                configuredRecipients.isBlank()) {
            return;
        }

        String[] emails =
                configuredRecipients.split(",");

        for (String value : emails) {

            String email = value.trim()
                    .toLowerCase(Locale.ROOT);

            if (email.isBlank()) {
                continue;
            }

            if (repository.count() >= 20) {
                break;
            }

            if (repository.existsByEmailIgnoreCase(email)) {
                continue;
            }

            EmailRecipient recipient =
                    new EmailRecipient();

            recipient.setName("Committee Email");

            recipient.setEmail(email);

            recipient.setEnabled(true);

            repository.save(recipient);
        }
    }
}