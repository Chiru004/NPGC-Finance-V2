package com.npgc.finance.service;

import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.Async;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class FinancialNotificationListener {

    private final EmailNotificationService emailService;

    public FinancialNotificationListener(
            EmailNotificationService emailService) {

        this.emailService = emailService;
    }

    public record FinancialNotificationEvent(
            String subject,
            String message
    ) {
    }

    @Async("emailTaskExecutor")
    @TransactionalEventListener(
        phase = TransactionPhase.AFTER_COMMIT
    )
    public void handleNotification(
            FinancialNotificationEvent event) {

        emailService.sendNotification(
                event.subject(),
                event.message()
        );
    }
}