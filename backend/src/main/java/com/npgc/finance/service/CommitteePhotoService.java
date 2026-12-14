package com.npgc.finance.service;

import com.npgc.finance.entity.CommitteePhoto;
import com.npgc.finance.entity.FestivalYear;
import com.npgc.finance.repository.CommitteePhotoRepository;
import com.npgc.finance.repository.FestivalYearRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class CommitteePhotoService {

    private final CommitteePhotoRepository photoRepository;
    private final FestivalYearRepository yearRepository;
    private final AuditLogService auditLogService;

    public CommitteePhotoService(
            CommitteePhotoRepository photoRepository,
            FestivalYearRepository yearRepository,
            AuditLogService auditLogService) {

        this.photoRepository = photoRepository;
        this.yearRepository = yearRepository;
        this.auditLogService = auditLogService;
    }

    public List<Map<String, Object>> getPhotos(Integer year) {

        if (!yearRepository.existsByYear(year)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Festival year not found"
            );
        }

        return photoRepository.findPhotoDetailsByYear(year);
    }

    @Transactional
    public Map<String, Object> uploadPhoto(
            Integer year,
            String title,
            String description,
            MultipartFile file,
            String uploadedBy) {

        FestivalYear festivalYear = yearRepository
                .findByYear(year)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Festival year not found"
                ));

        if (!festivalYear.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Festival year is inactive"
            );
        }

        if (title == null || title.isBlank()
                || title.length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid photo title is required"
            );
        }

        if (description != null
                && description.length() > 1000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Description is too long"
            );
        }

        if (file == null || file.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image file is required"
            );
        }

        if (file.getSize() > 5 * 1024 * 1024) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum image size is 5 MB"
            );
        }

        try {

            byte[] imageBytes = file.getBytes();

            String contentType = validateImage(imageBytes);

            String extension = contentType.equals("image/png")
                    ? ".png" : ".jpg";

            CommitteePhoto photo = new CommitteePhoto();

            photo.setFestivalYear(festivalYear);
            photo.setTitle(title.trim());
            photo.setDescription(description);
            photo.setFileName(UUID.randomUUID() + extension);
            photo.setContentType(contentType);
            photo.setImageData(imageBytes);
            photo.setUploadedBy(uploadedBy);

            CommitteePhoto savedPhoto =
                    photoRepository.save(photo);

            // Record photograph upload in audit history
            String auditDescription = """
                    Committee photograph uploaded.

                    Photo ID: %s
                    Title: %s
                    Festival Year: %s
                    Image Format: %s
                    Image Size: %s bytes
                    """.formatted(
                    savedPhoto.getId(),
                    savedPhoto.getTitle(),
                    year,
                    contentType,
                    imageBytes.length
            );

            auditLogService.recordActivity(
                    year,
                    "PHOTO_UPLOADED",
                    "GALLERY",
                    savedPhoto.getId(),
                    auditDescription
            );

            Map<String, Object> result =
                    new LinkedHashMap<>();

            result.put("id", savedPhoto.getId());
            result.put("year", year);
            result.put("title", savedPhoto.getTitle());
            result.put("description", savedPhoto.getDescription());
            result.put("fileName", savedPhoto.getFileName());
            result.put("contentType", savedPhoto.getContentType());
            result.put("uploadedBy", savedPhoto.getUploadedBy());
            result.put("createdAt", savedPhoto.getCreatedAt());

            return result;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read image"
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

    public PhotoImage getPhotoImage(Long id) {

        CommitteePhoto photo = photoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Photo not found"
                ));

        return new PhotoImage(
                photo.getImageData(),
                photo.getContentType(),
                photo.getFileName()
        );
    }

    @Transactional
    public void deletePhoto(Long id) {

        CommitteePhoto photo = photoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Photo not found"
                ));

        if (!photo.getFestivalYear().isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Festival year is inactive"
            );
        }

        Integer year = photo.getFestivalYear().getYear();

        // Prepare deletion audit details
        String auditDescription = """
                Committee photograph deleted.

                Photo ID: %s
                Title: %s
                Festival Year: %s
                Originally Uploaded By: %s
                """.formatted(
                photo.getId(),
                photo.getTitle(),
                year,
                photo.getUploadedBy()
        );

        // Delete photograph
        photoRepository.delete(photo);

        // Record deletion in audit history
        auditLogService.recordActivity(
                year,
                "PHOTO_DELETED",
                "GALLERY",
                id,
                auditDescription
        );
    }

    public record PhotoImage(
            byte[] data,
            String contentType,
            String fileName
    ) {
    }
}