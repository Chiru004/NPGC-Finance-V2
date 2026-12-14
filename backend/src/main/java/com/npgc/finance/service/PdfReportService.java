package com.npgc.finance.service;

import com.npgc.finance.dto.ReportType;
import com.npgc.finance.entity.Donation;
import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.ExpensePayment;
import com.npgc.finance.entity.AuditLog;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.Year;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Locale;

@Service
public class PdfReportService {

    private final ReportDataService reportDataService;

    public PdfReportService(
            ReportDataService reportDataService) {

        this.reportDataService = reportDataService;
    }

    // Generate PDF using the selected festival year

    public byte[] generatePdf(
            Integer year,
            ReportType reportType) throws IOException {

        return generatePdf(
                reportDataService.getReportData(year),
                reportType);
    }

    // Generate PDF using a shared financial snapshot

    @SuppressWarnings("unchecked")
    public byte[] generatePdf(
            Map<String, Object> data,
            ReportType reportType) throws IOException {

        Integer year =
                ((Number) data.get("year")).intValue();

        try (
                PDDocument document = new PDDocument();
                ByteArrayOutputStream output =
                        new ByteArrayOutputStream()
        ) {

            document.getDocumentInformation()
                    .setTitle("NPGC Finance - "
                            + reportType.name()
                            + " Report " + year);

            document.getDocumentInformation()
                    .setAuthor(
                            "Nagarampalem Ganesh Committee");

            document.getDocumentInformation()
                    .setCreator(
                            "NPGC Finance - DeviChirudeep");

            try (PdfWriter writer =
                         new PdfWriter(document, year)) {

                writer.heading(
                        reportType == ReportType.ANNUAL
                                ? "ANNUAL FINANCIAL REPORT"
                                : reportType.name()
                                        .replace("_", " ")
                                        + " REPORT");

                writer.line(
                        "Generated at: "
                                + formatInstant(
                                (Instant) data.get("generatedAt"))
                                + " IST");

                // Financial Summary

                writer.heading("Financial Summary");

                Map<String, Object> summary =
                        (Map<String, Object>) data.get("summary");

                writer.field("Opening Balance",
                        money(summary.get("openingBalance")));

                writer.field("Total Donations",
                        money(summary.get("totalDonations")));

                writer.field("Total Expenses",
                        money(summary.get("totalExpenses")));

                writer.field("Total Paid",
                        money(summary.get("totalPaid")));

                writer.field("Advance Paid",
                        money(summary.get("advancePaid")));

                writer.field("Outstanding",
                        money(summary.get("outstanding")));

                writer.field("Available Balance",
                        money(summary.get("availableBalance")));

                // Donation Records

                if (reportType == ReportType.ANNUAL
                        || reportType == ReportType.DONATIONS) {

                    writer.heading("Donation Records");

                    List<Donation> donations =
                            (List<Donation>) data.get("donations");

                    if (donations.isEmpty()) {

                        writer.line(
                                "No donation records found.");
                    }

                    for (Donation donation : donations) {

                        writer.record(
                                donation.getDonorName());

                        writer.field("Donation ID",
                                donation.getId());

                        writer.field("Date",
                                donation.getDonationDate());

                        writer.field("Amount",
                                money(donation.getAmount()));

                        writer.field("Purpose",
                                donation.getPurpose());

                        writer.field("Received By",
                                donation.getReceivedBy());

                        writer.field("Remarks",
                                donation.getRemarks());

                        writer.separator();
                    }
                }

                // Expense Records

                if (reportType == ReportType.ANNUAL
                        || reportType == ReportType.EXPENSES) {

                    writeExpenses(
                            writer,
                            "Expense Records",
                            (List<Map<String, Object>>)
                                    data.get("expenses"));
                }

                // Payment History

                if (reportType == ReportType.ANNUAL
                        || reportType == ReportType.PAYMENTS) {

                    writer.heading("Payment History");

                    List<Map<String, Object>> records =
                            (List<Map<String, Object>>)
                                    data.get("payments");

                    boolean found = false;

                    for (Map<String, Object> record : records) {

                        List<ExpensePayment> payments =
                                (List<ExpensePayment>)
                                        record.get("paymentHistory");

                        if (payments.isEmpty()) {
                            continue;
                        }

                        found = true;

                        writer.record(
                                String.valueOf(
                                        record.get("expenseName")));

                        writer.field("Expense ID",
                                record.get("expenseId"));

                        for (ExpensePayment payment : payments) {

                            writer.field("Payment ID",
                                    payment.getId());

                            writer.field("Date",
                                    payment.getPaymentDate());

                            writer.field("Payment Type",
                                    payment.getPaymentType());

                            writer.field("Amount",
                                    money(payment.getAmount()));

                            writer.field("Paid By",
                                    payment.getPaidBy());

                            writer.field("Remarks",
                                    payment.getRemarks());

                            writer.separator();
                        }
                    }

                    if (!found) {

                        writer.line(
                                "No payment records found.");
                    }
                }

                // Outstanding Expenses

                if (reportType == ReportType.ANNUAL
                        || reportType == ReportType.OUTSTANDING) {

                    writeExpenses(
                            writer,
                            "Outstanding Expenses",
                            (List<Map<String, Object>>)
                                    data.get("outstanding"));
                }

                // Audit History

                if (reportType == ReportType.ANNUAL
                        || reportType == ReportType.AUDIT) {

                    writer.heading("Audit History");

                    List<AuditLog> logs =
                            (List<AuditLog>)
                                    data.get("auditHistory");

                    if (logs.isEmpty()) {

                        writer.line(
                                "No audit records found.");
                    }

                    for (AuditLog audit : logs) {

                        writer.record(
                                audit.getAction());

                        writer.field("Audit ID",
                                audit.getId());

                        writer.field("Date and Time",
                                formatInstant(
                                        audit.getCreatedAt())
                                        + " IST");

                        writer.field("Performed By",
                                audit.getPerformedBy());

                        writer.field("Entity Type",
                                audit.getEntityType());

                        writer.field("Entity ID",
                                audit.getEntityId());

                        writer.field("Description",
                                audit.getDescription());

                        writer.separator();
                    }
                }

                writer.heading("End of Report");

                writer.line(
                        "Generated by NPGC Finance.");

                writer.line(
                        "For internal committee use only.");

                writer.line(
                        "Designed and developed by DeviChirudeep.");
            }

            document.save(output);

            return output.toByteArray();
        }
    }

    // Write expense and outstanding records

    private void writeExpenses(
            PdfWriter writer,
            String title,
            List<Map<String, Object>> expenses)
            throws IOException {

        writer.heading(title);

        if (expenses.isEmpty()) {

            writer.line(
                    "No expense records found.");
        }

        for (Map<String, Object> details : expenses) {

            Expense expense =
                    (Expense) details.get("expense");

            writer.record(expense.getExpenseName());

            writer.field("Expense ID",
                    expense.getId());

            writer.field("Date",
                    expense.getExpenseDate());

            writer.field("Vendor",
                    expense.getVendorName());

            writer.field("Category",
                    expense.getCategory());

            writer.field("Total Amount",
                    money(details.get("totalAmount")));

            writer.field("Total Paid",
                    money(details.get("totalPaid")));

            writer.field("Outstanding",
                    money(details.get("outstanding")));

            writer.field("Status",
                    details.get("status"));

            writer.field("Remarks",
                    expense.getRemarks());

            writer.separator();
        }
    }

    // Format currency

    private static String money(Object value) {

        if (value == null) {
            return "Not available";
        }

        try {

            BigDecimal amount =
                    new BigDecimal(value.toString());

            return "INR " + String.format(
                    Locale.US,
                    "%,.2f", amount);

        } catch (NumberFormatException exception) {

            return String.valueOf(value);
        }
    }

    // Convert timestamps to Indian Standard Time

    private static String formatInstant(Instant instant) {

        if (instant == null) {
            return "";
        }

        return DateTimeFormatter
                .ofPattern("dd-MM-yyyy HH:mm:ss")
                .withZone(ZoneId.of("Asia/Kolkata"))
                .format(instant);
    }

    // PDF page layout and formatting

    private static class PdfWriter
            implements AutoCloseable {

        private static final Color PURPLE =
                new Color(65, 15, 80);

        private static final Color GOLD =
                new Color(225, 174, 55);

        private static final Color DARK =
                new Color(35, 35, 40);

        private static final float MARGIN = 42;

        private final PDDocument document;
        private final Integer year;

        private final PDType1Font normalFont =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA);

        private final PDType1Font boldFont =
                new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD);

        private PDPageContentStream stream;

        private float pageWidth;
        private float pageHeight;
        private float y;

        private int pageNumber = 0;

        PdfWriter(
                PDDocument document,
                Integer year) throws IOException {

            this.document = document;
            this.year = year;

            newPage();
        }

        // Create a new PDF page

        private void newPage() throws IOException {

            if (stream != null) {
                closePage();
            }

            PDPage page =
                    new PDPage(PDRectangle.A4);

            document.addPage(page);

            pageNumber++;

            pageWidth =
                    page.getMediaBox().getWidth();

            pageHeight =
                    page.getMediaBox().getHeight();

            stream =
                    new PDPageContentStream(document, page);

            // Purple Header

            stream.setNonStrokingColor(PURPLE);

            stream.addRect(
                    0, pageHeight - 90,
                    pageWidth, 90);

            stream.fill();

            // Gold Border

            stream.setNonStrokingColor(GOLD);

            stream.addRect(
                    0, pageHeight - 93,
                    pageWidth, 3);

            stream.fill();

            // Committee Name

            drawText(
                    "NAGARAMPALEM GANESH COMMITTEE",
                    MARGIN,
                    pageHeight - 35,
                    17,
                    boldFont,
                    Color.WHITE);

            drawText(
                    "NPGC Finance | Festival Year: " + year,
                    MARGIN,
                    pageHeight - 60,
                    12,
                    normalFont,
                    GOLD);

            y = pageHeight - 120;
        }

        // Automatically create a page when needed

        private void ensureSpace(float height)
                throws IOException {

            if (y - height < 75) {
                newPage();
            }
        }

        // Section heading

        private void heading(String text)
                throws IOException {

            ensureSpace(70);

            y -= 8;

            stream.setNonStrokingColor(PURPLE);

            stream.addRect(
                    MARGIN,
                    y - 8,
                    pageWidth - (2 * MARGIN),
                    27);

            stream.fill();

            drawText(
                    text,
                    MARGIN + 10,
                    y + 1,
                    13,
                    boldFont,
                    Color.WHITE);

            y -= 28;
        }

        // Record heading

        private void record(String text)
                throws IOException {

            ensureSpace(70);

            writeWrapped(
                    text, 12, boldFont, PURPLE);

            y -= 3;
        }

        // Label and value

        private void field(
                String label,
                Object value) throws IOException {

            String text =
                    value == null
                            ? "-"
                            : String.valueOf(value);

            line(label + ": " + text);
        }

        private void line(String text)
                throws IOException {

            writeWrapped(
                    text, 10.5f, normalFont, DARK);
        }

        // Automatic text wrapping

        private void writeWrapped(
                String text,
                float fontSize,
                PDType1Font font,
                Color color) throws IOException {

            float maxWidth =
                    pageWidth - (2 * MARGIN);

            float lineHeight = fontSize + 5;

            String[] paragraphs =
                    safeText(text, font).split("\n", -1);

            for (String paragraph : paragraphs) {

                StringBuilder current =
                        new StringBuilder();

                for (String word :
                        paragraph.split("\\s+")) {

                    String candidate =
                            current.length() == 0
                                    ? word
                                    : current + " " + word;

                    float width =
                            font.getStringWidth(candidate)
                                    / 1000 * fontSize;

                    if (width <= maxWidth) {

                        current.setLength(0);
                        current.append(candidate);

                    } else {

                        if (current.length() > 0) {

                            ensureSpace(lineHeight);

                            drawText(
                                    current.toString(),
                                    MARGIN, y,
                                    fontSize, font, color);

                            y -= lineHeight;

                            current.setLength(0);
                        }

                        for (int i = 0;
                             i < word.length(); i++) {

                            String next =
                                    current.toString()
                                            + word.charAt(i);

                            if (font.getStringWidth(next)
                                    / 1000 * fontSize
                                    > maxWidth) {

                                ensureSpace(lineHeight);

                                drawText(
                                        current.toString(),
                                        MARGIN, y,
                                        fontSize, font, color);

                                y -= lineHeight;

                                current.setLength(0);
                            }

                            current.append(word.charAt(i));
                        }
                    }
                }

                ensureSpace(lineHeight);

                drawText(
                        current.toString(),
                        MARGIN, y,
                        fontSize, font, color);

                y -= lineHeight;
            }
        }

        // Draw text on PDF

        private void drawText(
                String text,
                float x,
                float positionY,
                float size,
                PDType1Font font,
                Color color) throws IOException {

            stream.beginText();

            stream.setFont(font, size);

            stream.setNonStrokingColor(color);

            stream.newLineAtOffset(x, positionY);

            stream.showText(
                    safeText(text, font)
                            .replace('\n', ' '));

            stream.endText();
        }

        // Handle unsupported font characters

        private String safeText(
                String text,
                PDType1Font font) throws IOException {

            if (text == null) {
                return "";
            }

            text = text.replace("₹", "INR ");

            StringBuilder result =
                    new StringBuilder();

            for (int codePoint :
                    text.codePoints().toArray()) {

                if (codePoint == '\n') {

                    result.append('\n');

                } else if (
                        Character.isISOControl(codePoint)) {

                    result.append(' ');

                } else {

                    String character =
                            new String(
                                    Character.toChars(codePoint));

                    try {

                        font.getStringWidth(character);

                        result.append(character);

                    } catch (IllegalArgumentException exception) {

                        result.append('?');
                    }
                }
            }

            return result.toString();
        }

        // Separator between records

        private void separator()
                throws IOException {

            ensureSpace(15);

            stream.setStrokingColor(
                    new Color(215, 215, 220));

            stream.setLineWidth(0.5f);

            stream.moveTo(MARGIN, y);

            stream.lineTo(
                    pageWidth - MARGIN, y);

            stream.stroke();

            y -= 14;
        }

        // Footer and Developer Copyright

        private void closePage()
                throws IOException {

            if (stream == null) {
                return;
            }

            // Gold Footer Line

            stream.setStrokingColor(GOLD);

            stream.setLineWidth(1);

            stream.moveTo(MARGIN, 60);

            stream.lineTo(
                    pageWidth - MARGIN, 60);

            stream.stroke();

            // Confidential Notice

            drawText(
                    "NPGC Finance - Confidential",
                    MARGIN,
                    45,
                    9,
                    normalFont,
                    Color.GRAY);

            // Automatic Copyright Year

            int copyrightYear =
                    Year.now(
                            ZoneId.of("Asia/Kolkata"))
                            .getValue();

            drawText(
                    "© " + copyrightYear
                            + " DeviChirudeep. All rights reserved.",
                    MARGIN,
                    28,
                    8,
                    normalFont,
                    Color.GRAY);

            // Page Number

            drawText(
                    "Page " + pageNumber,
                    pageWidth - 90,
                    45,
                    9,
                    normalFont,
                    Color.GRAY);

            stream.close();

            stream = null;
        }

        @Override
        public void close() throws IOException {

            closePage();
        }
    }
}