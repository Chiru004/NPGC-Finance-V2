package com.npgc.finance.repository;

import com.npgc.finance.entity.AuditLog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AuditLogRepository
        extends JpaRepository<AuditLog, Long> {

    Page<AuditLog> findByFestivalYearOrderByCreatedAtDescIdDesc(
            Integer festivalYear,
            Pageable pageable
    );

    Page<AuditLog> findByFestivalYearAndEntityTypeOrderByCreatedAtDescIdDesc(
            Integer festivalYear,
            String entityType,
            Pageable pageable
    );

    @Query("""
        SELECT a FROM AuditLog a
        WHERE a.festivalYear = :year
        AND (
            LOWER(a.description) LIKE
                LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(a.performedBy) LIKE
                LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(a.action) LIKE
                LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(a.entityType) LIKE
                LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY a.createdAt DESC, a.id DESC
        """)
    Page<AuditLog> searchAuditLogs(
            @Param("year") Integer year,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    long countByFestivalYear(Integer festivalYear);
}