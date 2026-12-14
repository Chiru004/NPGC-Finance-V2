package com.npgc.finance.controller;

import com.npgc.finance.dto.ReportType;
import com.npgc.finance.dto.ReportFormat;
import com.npgc.finance.service.PdfReportService;
import com.npgc.finance.service.ExcelReportService;
import com.npgc.finance.service.ReportEmailService;
import com.npgc.finance.service.ReportDataService;
import com.npgc.finance.service.ReportRateLimitService;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final PdfReportService pdfReportService;
    private final ExcelReportService excelReportService;
    private final ReportEmailService reportEmailService;
    private final ReportDataService reportDataService;
    private final ReportRateLimitService reportRateLimitService;

    public ReportController(
            PdfReportService pdfReportService,
            ExcelReportService excelReportService,
            ReportEmailService reportEmailService,
            ReportDataService reportDataService,
            ReportRateLimitService reportRateLimitService) {

        this.pdfReportService = pdfReportService;
        this.excelReportService = excelReportService;
        this.reportEmailService = reportEmailService;
        this.reportDataService = reportDataService;
        this.reportRateLimitService = reportRateLimitService;
    }

    // Download PDF, Excel or both

    @GetMapping("/download")
    public ResponseEntity<byte[]> downloadReport(

            @RequestParam Integer year,

            @RequestParam(defaultValue = "ANNUAL")
            ReportType type,

            @RequestParam(defaultValue = "PDF")
            ReportFormat format

    ) throws IOException {

        String baseFileName =
                "NPGC_" + type.name() + "_Report_" + year;

        // Retrieve a single financial snapshot

        Map<String, Object> reportData =
                reportDataService.getReportData(year);

        byte[] fileData;

        String fileName;

        MediaType contentType;

        switch (format) {

            case PDF -> {

                fileData =
                        pdfReportService.generatePdf(
                                reportData, type);

                fileName = baseFileName + ".pdf";

                contentType =
                        MediaType.APPLICATION_PDF;
            }

            case EXCEL -> {

                fileData =
                        excelReportService.generateExcel(
                                reportData, type);

                fileName = baseFileName + ".xlsx";

                contentType = MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument"
                        + ".spreadsheetml.sheet");
            }

            case BOTH -> {

                // Both reports use the same snapshot

                byte[] pdfData =
                        pdfReportService.generatePdf(
                                reportData, type);

                byte[] excelData =
                        excelReportService.generateExcel(
                                reportData, type);

                fileData = createZip(
                        baseFileName,
                        pdfData,
                        excelData);

                fileName = baseFileName + ".zip";

                contentType =
                        MediaType.parseMediaType(
                                "application/zip");
            }

            default -> throw new IllegalArgumentException(
                    "Unsupported report format");
        }

        return ResponseEntity.ok()

                .contentType(contentType)

                .contentLength(fileData.length)

                .cacheControl(CacheControl.noStore())

                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + fileName + "\"")

                .header(
                        "X-Content-Type-Options",
                        "nosniff")

                .body(fileData);
    }

    // Send reports through email

    @PostMapping("/email")
    public ResponseEntity<Map<String, Object>> emailReport(

            @RequestParam Integer year,

            @RequestParam(defaultValue = "ANNUAL")
            ReportType type,

            @RequestParam(defaultValue = "BOTH")
            ReportFormat format,

            Principal principal

    ) throws IOException {

        String requestedBy = principal.getName();

        // Check email request rate limit

        long retryAfter =
                reportRateLimitService
                        .checkAndRecordRequest(requestedBy);

        if (retryAfter > 0) {

            Map<String, Object> response =
                    new LinkedHashMap<>();

            response.put("success", false);

            response.put("rateLimited", true);

            response.put(
                    "retryAfterSeconds",
                    retryAfter);

            response.put(
                    "message",
                    "Email request limit reached. "
                    + "Please try again after "
                    + retryAfter + " seconds.");

            return ResponseEntity

                    .status(429)

                    .header(
                            "Retry-After",
                            String.valueOf(retryAfter))

                    .cacheControl(CacheControl.noStore())

                    .body(response);
        }

        // Send the requested reports

        Map<String, Object> result =
                reportEmailService.sendReport(
                        year,
                        type,
                        format,
                        requestedBy);

        int sentCount =
                ((Number) result.get("sentCount")).intValue();

        if (sentCount == 0) {

            return ResponseEntity

                    .status(502)

                    .cacheControl(CacheControl.noStore())

                    .body(result);
        }

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(result);
    }

    // Create ZIP containing PDF and Excel

    private byte[] createZip(
            String baseFileName,
            byte[] pdfData,
            byte[] excelData) throws IOException {

        try (
                ByteArrayOutputStream output =
                        new ByteArrayOutputStream();

                ZipOutputStream zip =
                        new ZipOutputStream(output)
        ) {

            ZipEntry pdfEntry =
                    new ZipEntry(baseFileName + ".pdf");

            zip.putNextEntry(pdfEntry);

            zip.write(pdfData);

            zip.closeEntry();

            ZipEntry excelEntry =
                    new ZipEntry(baseFileName + ".xlsx");

            zip.putNextEntry(excelEntry);

            zip.write(excelData);

            zip.closeEntry();

            zip.finish();

            return output.toByteArray();
        }
    }
}