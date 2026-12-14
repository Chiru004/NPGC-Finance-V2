package com.npgc.finance.service;

import com.npgc.finance.dto.ReportType;
import com.npgc.finance.entity.Donation;
import com.npgc.finance.entity.Expense;
import com.npgc.finance.entity.ExpensePayment;
import com.npgc.finance.entity.AuditLog;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.ZoneId;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class ExcelReportService {

    private final ReportDataService reportDataService;

    public ExcelReportService(
            ReportDataService reportDataService) {

        this.reportDataService = reportDataService;
    }

    // Generate Excel using the selected festival year

    public byte[] generateExcel(
            Integer year,
            ReportType reportType) throws IOException {

        return generateExcel(
                reportDataService.getReportData(year),
                reportType);
    }

    // Generate Excel using a shared financial snapshot

    @SuppressWarnings("unchecked")
    public byte[] generateExcel(
            Map<String, Object> data,
            ReportType reportType) throws IOException {

        try (
                Workbook workbook = new XSSFWorkbook();
                ByteArrayOutputStream output =
                        new ByteArrayOutputStream()
        ) {

            CellStyle headerStyle =
                    createHeaderStyle(workbook);

            CellStyle amountStyle =
                    createAmountStyle(workbook);

            createSummarySheet(
                    workbook, data,
                    headerStyle, amountStyle);

            if (reportType == ReportType.ANNUAL
                    || reportType == ReportType.DONATIONS) {

                createDonationSheet(
                        workbook,
                        (List<Donation>) data.get("donations"),
                        headerStyle,
                        amountStyle);
            }

            if (reportType == ReportType.ANNUAL
                    || reportType == ReportType.EXPENSES) {

                createExpenseSheet(
                        workbook,
                        "Expenses",
                        (List<Map<String, Object>>)
                                data.get("expenses"),
                        headerStyle,
                        amountStyle);
            }

            if (reportType == ReportType.ANNUAL
                    || reportType == ReportType.PAYMENTS) {

                createPaymentSheet(
                        workbook,
                        (List<Map<String, Object>>)
                                data.get("payments"),
                        headerStyle,
                        amountStyle);
            }

            if (reportType == ReportType.ANNUAL
                    || reportType == ReportType.OUTSTANDING) {

                createExpenseSheet(
                        workbook,
                        "Outstanding",
                        (List<Map<String, Object>>)
                                data.get("outstanding"),
                        headerStyle,
                        amountStyle);
            }

            if (reportType == ReportType.ANNUAL
                    || reportType == ReportType.AUDIT) {

                createAuditSheet(
                        workbook,
                        (List<AuditLog>)
                                data.get("auditHistory"),
                        headerStyle);
            }

            workbook.write(output);

            return output.toByteArray();
        }
    }

    // Header styling

    private CellStyle createHeaderStyle(
            Workbook workbook) {

        CellStyle style = workbook.createCellStyle();

        Font font = workbook.createFont();

        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        font.setFontHeightInPoints((short) 12);

        style.setFont(font);

        style.setFillForegroundColor(
                IndexedColors.VIOLET.getIndex());

        style.setFillPattern(
                FillPatternType.SOLID_FOREGROUND);

        style.setVerticalAlignment(
                VerticalAlignment.CENTER);

        return style;
    }

    // Currency formatting

    private CellStyle createAmountStyle(
            Workbook workbook) {

        CellStyle style = workbook.createCellStyle();

        style.setDataFormat(
                workbook.createDataFormat()
                        .getFormat("\"₹\" #,##0.00"));

        return style;
    }

    // Create worksheet headers

    private void createHeader(
            Sheet sheet,
            CellStyle headerStyle,
            String... headers) {

        Row row = sheet.createRow(0);

        row.setHeightInPoints(28);

        for (int i = 0; i < headers.length; i++) {

            Cell cell = row.createCell(i);

            cell.setCellValue(headers[i]);
            cell.setCellStyle(headerStyle);
        }

        sheet.createFreezePane(0, 1);
    }

    // Write cell values

    private void writeCell(
            Row row,
            int column,
            Object value) {

        Cell cell = row.createCell(column);

        if (value == null) {

            cell.setCellValue("");

        } else if (value instanceof Number number) {

            cell.setCellValue(number.doubleValue());

        } else {

            String text = String.valueOf(value);

            cell.setCellValue(
                    text.length() > 32767
                            ? text.substring(0, 32767)
                            : text);
        }
    }

    // Write financial amounts

    private void writeAmount(
            Row row,
            int column,
            Object value,
            CellStyle amountStyle) {

        writeCell(row, column, value);

        row.getCell(column)
                .setCellStyle(amountStyle);
    }

    // Automatically resize columns

    private void resizeColumns(
            Sheet sheet,
            int columns) {

        for (int i = 0; i < columns; i++) {

            sheet.autoSizeColumn(i);

            int width = sheet.getColumnWidth(i) + 768;

            sheet.setColumnWidth(
                    i,
                    Math.min(width, 15000));
        }
    }

    // Financial Summary worksheet

    @SuppressWarnings("unchecked")
    private void createSummarySheet(
            Workbook workbook,
            Map<String, Object> data,
            CellStyle headerStyle,
            CellStyle amountStyle) {

        Sheet sheet =
                workbook.createSheet("Financial Summary");

        createHeader(
                sheet,
                headerStyle,
                "Particulars",
                "Value");

        int index = 1;

        Row committeeRow = sheet.createRow(index++);

        writeCell(committeeRow, 0, "Committee");
        writeCell(committeeRow, 1,
                data.get("committeeName"));

        Row yearRow = sheet.createRow(index++);

        writeCell(yearRow, 0, "Festival Year");
        writeCell(yearRow, 1, data.get("year"));

        Row generatedRow = sheet.createRow(index++);

        writeCell(generatedRow, 0, "Generated At (IST)");

        writeCell(generatedRow, 1,
                formatInstant(
                        (Instant) data.get("generatedAt")));

        Map<String, Object> summary =
                (Map<String, Object>) data.get("summary");

        String[][] fields = {

                {"Opening Balance", "openingBalance"},
                {"Total Donations", "totalDonations"},
                {"Total Expenses", "totalExpenses"},
                {"Total Paid", "totalPaid"},
                {"Advance Paid", "advancePaid"},
                {"Outstanding", "outstanding"},
                {"Available Balance", "availableBalance"}
        };

        for (String[] field : fields) {

            Row row = sheet.createRow(index++);

            writeCell(row, 0, field[0]);

            writeAmount(
                    row,
                    1,
                    summary.get(field[1]),
                    amountStyle);
        }

        resizeColumns(sheet, 2);
    }

    // Donations worksheet

    private void createDonationSheet(
            Workbook workbook,
            List<Donation> donations,
            CellStyle headerStyle,
            CellStyle amountStyle) {

        Sheet sheet = workbook.createSheet("Donations");

        createHeader(
                sheet,
                headerStyle,
                "ID",
                "Donor Name",
                "Date",
                "Amount",
                "Purpose",
                "Received By",
                "Remarks");

        int index = 1;

        for (Donation donation : donations) {

            Row row = sheet.createRow(index++);

            writeCell(row, 0, donation.getId());
            writeCell(row, 1, donation.getDonorName());
            writeCell(row, 2, donation.getDonationDate());

            writeAmount(
                    row, 3,
                    donation.getAmount(),
                    amountStyle);

            writeCell(row, 4, donation.getPurpose());
            writeCell(row, 5, donation.getReceivedBy());
            writeCell(row, 6, donation.getRemarks());
        }

        resizeColumns(sheet, 7);
    }

    // Expenses and Outstanding worksheets

    private void createExpenseSheet(
            Workbook workbook,
            String sheetName,
            List<Map<String, Object>> expenses,
            CellStyle headerStyle,
            CellStyle amountStyle) {

        Sheet sheet = workbook.createSheet(sheetName);

        createHeader(
                sheet,
                headerStyle,
                "ID",
                "Expense Name",
                "Vendor",
                "Category",
                "Date",
                "Total Amount",
                "Paid",
                "Outstanding",
                "Status",
                "Remarks");

        int index = 1;

        for (Map<String, Object> details : expenses) {

            Expense expense =
                    (Expense) details.get("expense");

            Row row = sheet.createRow(index++);

            writeCell(row, 0, expense.getId());
            writeCell(row, 1, expense.getExpenseName());
            writeCell(row, 2, expense.getVendorName());
            writeCell(row, 3, expense.getCategory());
            writeCell(row, 4, expense.getExpenseDate());

            writeAmount(
                    row, 5,
                    details.get("totalAmount"),
                    amountStyle);

            writeAmount(
                    row, 6,
                    details.get("totalPaid"),
                    amountStyle);

            writeAmount(
                    row, 7,
                    details.get("outstanding"),
                    amountStyle);

            writeCell(row, 8, details.get("status"));
            writeCell(row, 9, expense.getRemarks());
        }

        resizeColumns(sheet, 10);
    }

    // Payment History worksheet

    @SuppressWarnings("unchecked")
    private void createPaymentSheet(
            Workbook workbook,
            List<Map<String, Object>> paymentRecords,
            CellStyle headerStyle,
            CellStyle amountStyle) {

        Sheet sheet =
                workbook.createSheet("Payment History");

        createHeader(
                sheet,
                headerStyle,
                "Payment ID",
                "Expense ID",
                "Expense Name",
                "Payment Date",
                "Payment Type",
                "Amount",
                "Paid By",
                "Remarks");

        int index = 1;

        for (Map<String, Object> record : paymentRecords) {

            List<ExpensePayment> payments =
                    (List<ExpensePayment>)
                            record.get("paymentHistory");

            for (ExpensePayment payment : payments) {

                Row row = sheet.createRow(index++);

                writeCell(row, 0, payment.getId());
                writeCell(row, 1, record.get("expenseId"));
                writeCell(row, 2, record.get("expenseName"));
                writeCell(row, 3, payment.getPaymentDate());
                writeCell(row, 4, payment.getPaymentType());

                writeAmount(
                        row, 5,
                        payment.getAmount(),
                        amountStyle);

                writeCell(row, 6, payment.getPaidBy());
                writeCell(row, 7, payment.getRemarks());
            }
        }

        resizeColumns(sheet, 8);
    }

    // Audit History worksheet

    private void createAuditSheet(
            Workbook workbook,
            List<AuditLog> auditHistory,
            CellStyle headerStyle) {

        Sheet sheet =
                workbook.createSheet("Audit History");

        createHeader(
                sheet,
                headerStyle,
                "ID",
                "Date and Time (IST)",
                "Action",
                "Entity Type",
                "Entity ID",
                "Performed By",
                "Description");

        int index = 1;

        for (AuditLog audit : auditHistory) {

            Row row = sheet.createRow(index++);

            writeCell(row, 0, audit.getId());

            writeCell(
                    row, 1,
                    formatInstant(audit.getCreatedAt()));

            writeCell(row, 2, audit.getAction());
            writeCell(row, 3, audit.getEntityType());
            writeCell(row, 4, audit.getEntityId());
            writeCell(row, 5, audit.getPerformedBy());
            writeCell(row, 6, audit.getDescription());
        }

        resizeColumns(sheet, 7);
    }

    // Convert timestamps to Indian Standard Time

    private String formatInstant(Instant instant) {

        if (instant == null) {
            return "";
        }

        return DateTimeFormatter
                .ofPattern("dd-MM-yyyy HH:mm:ss")
                .withZone(ZoneId.of("Asia/Kolkata"))
                .format(instant);
    }
}