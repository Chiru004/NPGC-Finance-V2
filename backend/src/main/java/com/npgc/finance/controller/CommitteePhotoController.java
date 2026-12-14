package com.npgc.finance.controller;

import com.npgc.finance.service.CommitteePhotoService;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/gallery")
public class CommitteePhotoController {

    private final CommitteePhotoService service;

    public CommitteePhotoController(
            CommitteePhotoService service) {

        this.service = service;
    }

    @GetMapping
    public List<Map<String, Object>> getPhotos(
            @RequestParam Integer year) {

        return service.getPhotos(year);
    }

    @PostMapping(
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> uploadPhoto(
            @RequestParam Integer year,
            @RequestParam String title,
            @RequestParam(required = false) String description,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        return service.uploadPhoto(
                year,
                title,
                description,
                file,
                authentication.getName()
        );
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> getPhotoImage(
            @PathVariable Long id) {

        CommitteePhotoService.PhotoImage image =
                service.getPhotoImage(id);

        return ResponseEntity.ok()
                .contentType(
                    MediaType.parseMediaType(
                        image.contentType()
                    )
                )
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .body(image.data());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePhoto(
            @PathVariable Long id) {

        service.deletePhoto(id);
    }
}