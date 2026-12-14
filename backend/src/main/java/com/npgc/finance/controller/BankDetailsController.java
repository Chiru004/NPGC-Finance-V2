package com.npgc.finance.controller;

import com.npgc.finance.dto.BankDetailsRequest;
import com.npgc.finance.entity.BankDetails;
import com.npgc.finance.service.BankDetailsService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.http.CacheControl;

@RestController
@RequestMapping("/api/bank")
public class BankDetailsController {

    private final BankDetailsService service;

    public BankDetailsController(
            BankDetailsService service) {

        this.service = service;
    }

    @GetMapping
    public BankDetails getBankDetails(
            @RequestParam Integer year) {

        return service.getBankDetails(year);
    }

    @PutMapping
    public BankDetails saveBankDetails(
            @Valid @RequestBody BankDetailsRequest request) {

        return service.saveBankDetails(request);
    }

    @PostMapping(
        value = "/qr",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public BankDetails uploadQrImage(
            @RequestParam Integer year,
            @RequestParam("file") MultipartFile file) {

        return service.uploadQrImage(year, file);
    }

    @GetMapping("/qr")
    public ResponseEntity<byte[]> getQrImage(
            @RequestParam Integer year) {

        BankDetailsService.QrImage image =
                service.getQrImage(year);

        return ResponseEntity.ok()
                .contentType(
                    MediaType.parseMediaType(
                        image.contentType()
                    )
                )
                .cacheControl(CacheControl.noStore())
                .header(
                    "X-Content-Type-Options",
                    "nosniff"
                )
                .body(image.data());
    }
}