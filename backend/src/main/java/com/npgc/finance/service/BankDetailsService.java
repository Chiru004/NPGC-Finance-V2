package com.npgc.finance.service;

import com.npgc.finance.dto.BankDetailsRequest;
import com.npgc.finance.entity.BankDetails;
import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.BankDetailsRepository;
import com.npgc.finance.repository.FestivalYearRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;

@Service
@Transactional(readOnly = true)
public class BankDetailsService {

    private final BankDetailsRepository bankRepository;
    private final FestivalYearRepository yearRepository;
    private final EntityManager entityManager;
    private final AuditLogService auditLogService;

    public BankDetailsService(
            BankDetailsRepository bankRepository,
            FestivalYearRepository yearRepository,
            EntityManager entityManager,
            AuditLogService auditLogService) {

        this.bankRepository = bankRepository;
        this.yearRepository = yearRepository;
        this.entityManager = entityManager;
        this.auditLogService = auditLogService;
    }

    private FestivalYear getActiveYearForUpdate(Integer year) {

        FestivalYear festivalYear = yearRepository
                .findByYear(year)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Festival year not found"
                ));

        entityManager.refresh(
                festivalYear,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (!festivalYear.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Festival year is inactive"
            );
        }

        return festivalYear;
    }

    public BankDetails getBankDetails(Integer year) {

        return bankRepository
                .findByFestivalYear_Year(year)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Bank details not configured"
                ));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BankDetails saveBankDetails(
            BankDetailsRequest request) {

        FestivalYear festivalYear =
                getActiveYearForUpdate(request.year());

        BankDetails bankDetails = bankRepository
                .findByFestivalYear_Year(request.year())
                .orElseGet(BankDetails::new);

        // Identify whether details are new or existing
        boolean isUpdate = bankDetails.getId() != null;

        String previousAccount =
                maskAccountNumber(bankDetails.getAccountNumber());

        String previousBank = bankDetails.getBankName();

        bankDetails.setFestivalYear(festivalYear);
        bankDetails.setAccountHolderName(
                request.accountHolderName().trim());
        bankDetails.setBankName(
                request.bankName().trim());
        bankDetails.setAccountNumber(
                request.accountNumber());
        bankDetails.setIfscCode(
                request.ifscCode());
        bankDetails.setBranchName(
                request.branchName());
        bankDetails.setUpiId(
                request.upiId());

        BankDetails savedBankDetails =
                bankRepository.save(bankDetails);

        String action = isUpdate
                ? "BANK_DETAILS_UPDATED"
                : "BANK_DETAILS_CREATED";

        String description = """
                Bank account details %s.

                Account Holder: %s
                Bank Name: %s
                Account Number: %s
                IFSC Code: %s
                Festival Year: %s
                """.formatted(
                isUpdate ? "updated" : "created",
                savedBankDetails.getAccountHolderName(),
                savedBankDetails.getBankName(),
                maskAccountNumber(
                        savedBankDetails.getAccountNumber()
                ),
                savedBankDetails.getIfscCode(),
                festivalYear.getYear()
        );

        if (isUpdate) {

            description += """

                    Previous Bank: %s
                    Previous Account: %s
                    """.formatted(
                    previousBank,
                    previousAccount
            );
        }

        // Save audit record in the same transaction
        auditLogService.recordActivity(
                festivalYear.getYear(),
                action,
                "BANK",
                savedBankDetails.getId(),
                description
        );

        return savedBankDetails;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BankDetails uploadQrImage(
            Integer year, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "QR image is required"
            );
        }

        if (file.getSize() > 5 * 1024 * 1024) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image must be smaller than 5 MB"
            );
        }

        try {

            byte[] imageBytes = file.getBytes();

            String contentType =
                    validateImage(imageBytes);

            getActiveYearForUpdate(year);

            BankDetails bankDetails =
                    getBankDetails(year);

            // Identify whether the QR already exists
            boolean isReplacement =
                    bankDetails.getQrImage() != null;

            bankDetails.setQrImage(imageBytes);
            bankDetails.setQrContentType(contentType);

            BankDetails savedBankDetails =
                    bankRepository.save(bankDetails);

            String action = isReplacement
                    ? "QR_CODE_REPLACED"
                    : "QR_CODE_UPLOADED";

            String description = """
                    Donation QR image %s.

                    Festival Year: %s
                    Account Holder: %s
                    Bank Name: %s
                    Image Format: %s
                    Image Size: %s bytes
                    """.formatted(
                    isReplacement ? "replaced" : "uploaded",
                    year,
                    savedBankDetails.getAccountHolderName(),
                    savedBankDetails.getBankName(),
                    contentType,
                    imageBytes.length
            );

            // Record QR activity in audit history
            auditLogService.recordActivity(
                    year,
                    action,
                    "BANK",
                    savedBankDetails.getId(),
                    description
            );

            return savedBankDetails;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read QR image"
            );
        }
    }

    private String validateImage(byte[] imageBytes)
            throws IOException {

        try (ImageInputStream input =
                ImageIO.createImageInputStream(
                    new ByteArrayInputStream(imageBytes))) {

            if (input == null) {
                throw invalidImage();
            }

            Iterator<ImageReader> readers =
                    ImageIO.getImageReaders(input);

            if (!readers.hasNext()) {
                throw invalidImage();
            }

            ImageReader reader = readers.next();

            try {

                reader.setInput(input, true, true);

                String format = reader.getFormatName();

                boolean png =
                        "PNG".equalsIgnoreCase(format);

                boolean jpeg =
                        "JPEG".equalsIgnoreCase(format);

                if (!png && !jpeg) {
                    throw invalidImage();
                }

                if (reader.getWidth(0) > 4096
                        || reader.getHeight(0) > 4096) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Image dimensions exceed 4096 pixels"
                    );
                }

                if (reader.read(0) == null) {
                    throw invalidImage();
                }

                return png ? "image/png" : "image/jpeg";

            } finally {
                reader.dispose();
            }
        }
    }

    private ResponseStatusException invalidImage() {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only valid PNG and JPEG images are allowed"
        );
    }

    public QrImage getQrImage(Integer year) {

        BankDetails bankDetails =
                getBankDetails(year);

        if (bankDetails.getQrImage() == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "QR image not uploaded"
            );
        }

        return new QrImage(
                bankDetails.getQrImage(),
                bankDetails.getQrContentType()
        );
    }

    // Protect account numbers in audit history
    private String maskAccountNumber(String accountNumber) {

        if (accountNumber == null
                || accountNumber.isBlank()) {

            return "Not configured";
        }

        if (accountNumber.length() <= 4) {
            return "****";
        }

        return "****" + accountNumber.substring(
                accountNumber.length() - 4
        );
    }

    public record QrImage(
            byte[] data,
            String contentType
    ) {
    }
}