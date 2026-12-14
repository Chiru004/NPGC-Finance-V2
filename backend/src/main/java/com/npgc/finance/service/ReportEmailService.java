package com.npgc.finance.service;

import com.npgc.finance.dto.ReportType;
import com.npgc.finance.dto.ReportFormat;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.Instant;
import java.time.Year;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;

@Service
public class ReportEmailService {

    private final JavaMailSender mailSender;

    private final PdfReportService pdfReportService;

    private final ExcelReportService excelReportService;

    private final ReportDataService reportDataService;

    private final EmailRecipientService emailRecipientService;

    @Value("${app.notifications.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${spring.mail.username:}")
    private String sender;

    public ReportEmailService(
            JavaMailSender mailSender,
            PdfReportService pdfReportService,
            ExcelReportService excelReportService,
            ReportDataService reportDataService,
            EmailRecipientService emailRecipientService) {

        this.mailSender = mailSender;

        this.pdfReportService = pdfReportService;

        this.excelReportService = excelReportService;

        this.reportDataService = reportDataService;

        this.emailRecipientService = emailRecipientService;
    }

    public Map<String, Object> sendReport(
            Integer year,
            ReportType reportType,
            ReportFormat format,
            String requestedBy) throws IOException {

        // Check email configuration

        if (!emailEnabled) {

            throw new IllegalStateException(
                    "Email notifications are disabled.");
        }

        if (sender == null || sender.isBlank()) {

            throw new IllegalStateException(
                    "Email sender is not configured.");
        }

        // Retrieve enabled recipients from MySQL

        List<String> emailAddresses =
                emailRecipientService.getEnabledEmails();

        if (emailAddresses.isEmpty()) {

            throw new IllegalStateException(
                    "No enabled committee email recipients configured.");
        }

        // Retrieve a single financial snapshot

        Map<String, Object> reportData =
                reportDataService.getReportData(year);

        String baseFileName =
                "NPGC_" + reportType.name()
                        + "_Report_" + year;

        byte[] pdfData = null;

        byte[] excelData = null;

        // Generate PDF from shared snapshot

        if (format == ReportFormat.PDF
                || format == ReportFormat.BOTH) {

            pdfData = pdfReportService.generatePdf(
                    reportData, reportType);
        }

        // Generate Excel from the same snapshot

        if (format == ReportFormat.EXCEL
                || format == ReportFormat.BOTH) {

            excelData = excelReportService.generateExcel(
                    reportData, reportType);
        }

        // Check attachment size

        long totalBytes =
                (pdfData == null ? 0L : pdfData.length)
                + (excelData == null ? 0L : excelData.length);

        if (totalBytes > 17L * 1024 * 1024) {

            throw new IllegalStateException(
                    "Reports are too large for email. "
                    + "Please use the download option.");
        }

        // Use the same report generation timestamp

        Instant snapshotTime =
                (Instant) reportData.get("generatedAt");

        String generatedAt =
                DateTimeFormatter
                        .ofPattern("dd-MM-yyyy HH:mm:ss")
                        .withZone(ZoneId.of("Asia/Kolkata"))
                        .format(snapshotTime);

        String reportName =
                reportType == ReportType.ANNUAL
                        ? "Annual Financial Report"
                        : reportType.name().replace("_", " ")
                                + " Report";

        String subject =
                "NPGC Finance | "
                        + reportName + " | " + year;

        int copyrightYear =
                Year.now(
                    ZoneId.of("Asia/Kolkata")
                ).getValue();

        // Email content

        String body =
                "NAGARAMPALEM GANESH COMMITTEE\n"
                + "================================\n\n"

                + "Dear Committee Member,\n\n"

                + "Please find attached the requested "
                + "financial report.\n\n"

                + "Festival Year: " + year + "\n"
                + "Report Type: " + reportName + "\n"
                + "File Format: " + format.name() + "\n"
                + "Requested By: " + requestedBy + "\n"
                + "Generated At: " + generatedAt + " IST\n\n"

                + "This report is generated automatically "
                + "from NPGC Finance records.\n\n"

                + "This document is confidential and intended "
                + "for internal committee use only.\n\n"

                + "Regards,\n"
                + "Nagarampalem Ganesh Committee\n\n"

                + "================================\n"
                + "Designed & Developed by DeviChirudeep\n"
                + "\u00A9 " + copyrightYear
                + " DeviChirudeep. All rights reserved.";

        int sentCount = 0;

        List<String> failedRecipients =
                new ArrayList<>();

        // Send reports separately to enabled recipients

        for (String recipient : emailAddresses) {

            try {

                MimeMessage message =
                        mailSender.createMimeMessage();

                MimeMessageHelper helper =
                        new MimeMessageHelper(
                                message, true, "UTF-8");

                helper.setFrom(sender);

                helper.setTo(recipient);

                helper.setSubject(subject);

                helper.setText(body, false);

                // Attach PDF

                if (pdfData != null) {

                    helper.addAttachment(
                            baseFileName + ".pdf",
                            new ByteArrayResource(pdfData),
                            "application/pdf");
                }

                // Attach Excel

                if (excelData != null) {

                    helper.addAttachment(
                            baseFileName + ".xlsx",
                            new ByteArrayResource(excelData),
                            "application/vnd.openxmlformats-"
                            + "officedocument.spreadsheetml.sheet");
                }

                mailSender.send(message);

                sentCount++;

            } catch (MessagingException | MailException ex) {

                failedRecipients.add(recipient);
            }
        }

        // Prepare email delivery response

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("year", year);

        response.put("reportType", reportType);

        response.put("format", format);

        response.put("requestedBy", requestedBy);

        response.put("generatedAt", generatedAt + " IST");

        response.put("sentCount", sentCount);

        response.put(
                "failedCount",
                failedRecipients.size());

        // Return counts rather than private recipient addresses

        response.put(
                "success",
                failedRecipients.isEmpty());

        response.put(
                "message",
                failedRecipients.isEmpty()
                        ? "Reports sent successfully."
                        : sentCount == 0
                                ? "Report delivery failed."
                                : "Reports sent to some recipients.");

        return response;
    }
}