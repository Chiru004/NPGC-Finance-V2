package com.npgc.finance.repository;

import com.npgc.finance.entity.CommitteePhoto;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Map;

public interface CommitteePhotoRepository
        extends JpaRepository<CommitteePhoto, Long> {

    @Query("""
        SELECT new map(
            p.id as id,
            p.title as title,
            p.description as description,
            p.fileName as fileName,
            p.contentType as contentType,
            p.uploadedBy as uploadedBy,
            p.createdAt as createdAt
        )
        FROM CommitteePhoto p
        WHERE p.festivalYear.year = :year
        ORDER BY p.createdAt DESC
        """)
    List<Map<String, Object>> findPhotoDetailsByYear(
            @Param("year") Integer year);

    long countByFestivalYear_Year(Integer year);
}