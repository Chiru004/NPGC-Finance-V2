package com.npgc.finance.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

@Service
public class EmailNotificationService {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    EmailNotificationService.class
            );

    private final JavaMailSender mailSender;

    private final EmailRecipientService emailRecipientService;

    @Value("${app.notifications.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${spring.mail.username:}")
    private String sender;

    public EmailNotificationService(
            JavaMailSender mailSender,
            EmailRecipientService emailRecipientService) {

        this.mailSender = mailSender;

        this.emailRecipientService = emailRecipientService;
    }

    public void sendNotification(
            String subject,
            String message) {

        if (!emailEnabled) {

            logger.info("Email notifications are disabled");

            return;
        }

        if (sender == null || sender.isBlank()) {

            logger.warn(
                    "Email sender is not configured"
            );

            return;
        }

        List<String> emailAddresses;

        try {

            emailAddresses =
                    emailRecipientService.getEnabledEmails();

        } catch (Exception e) {

            logger.error(
                    "Unable to retrieve email recipients: {}",
                    e.getClass().getSimpleName()
            );

            return;
        }

        if (emailAddresses.isEmpty()) {

            logger.warn(
                    "No enabled email recipients available"
            );

            return;
        }

        int sentCount = 0;
        int failedCount = 0;

        for (String recipient : emailAddresses) {

            try {

                SimpleMailMessage email =
                        new SimpleMailMessage();

                email.setFrom(sender);

                email.setTo(recipient);

                email.setSubject(
                        "NPGC Finance | " + subject
                );

                email.setText(
                        "NAGARAMPALEM GANESH COMMITTEE\n"
                        + "NPGC FINANCE\n\n"
                        + message
                        + "\n\n"
                        + "--------------------------------\n"
                        + "This is an automated notification "
                        + "from NPGC Finance.\n"
                        + "Please do not reply to this email."
                        + "\n\n"
                        + "Designed & Developed by DeviChirudeep\n"
                        + "\u00A9 "
                        + java.time.Year.now(
                            java.time.ZoneId.of("Asia/Kolkata")
                          ).getValue()
                        + " DeviChirudeep. All rights reserved."
                );

                mailSender.send(email);

                sentCount++;

                logger.info(
                        "Notification email sent successfully"
                );

            } catch (Exception e) {

                failedCount++;

                logger.error(
                        "Unable to send notification email: {}",
                        e.getClass().getSimpleName()
                );
            }
        }

        logger.info(
                "Email notification completed. Sent: {}, Failed: {}",
                sentCount,
                failedCount
        );
    }
}