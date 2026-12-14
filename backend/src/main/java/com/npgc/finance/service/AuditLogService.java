package com.npgc.finance.service;

import com.npgc.finance.entity.AuditLog;
import com.npgc.finance.repository.AuditLogRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(
            AuditLogRepository auditLogRepository) {

        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordActivity(
            Integer year,
            String action,
            String entityType,
            Long entityId,
            String description) {

        AuditLog auditLog = new AuditLog();

        auditLog.setFestivalYear(year);
        auditLog.setAction(action);
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setPerformedBy(getCurrentUsername());
        auditLog.setDescription(description);

        auditLogRepository.save(auditLog);
    }

    public Page<AuditLog> getActivityHistory(
            Integer year,
            int page,
            int size) {

        Pageable pageable = createPageable(page, size);

        return auditLogRepository
                .findByFestivalYearOrderByCreatedAtDescIdDesc(
                        year,
                        pageable
                );
    }

    public Page<AuditLog> filterByEntityType(
            Integer year,
            String entityType,
            int page,
            int size) {

        Pageable pageable = createPageable(page, size);

        if (entityType == null || entityType.isBlank()) {

            return getActivityHistory(year, page, size);
        }

        return auditLogRepository
                .findByFestivalYearAndEntityTypeOrderByCreatedAtDescIdDesc(
                        year,
                        entityType.trim().toUpperCase(Locale.ROOT),
                        pageable
                );
    }

    public Page<AuditLog> searchActivities(
            Integer year,
            String keyword,
            int page,
            int size) {

        if (keyword == null || keyword.isBlank()) {

            return getActivityHistory(year, page, size);
        }

        return auditLogRepository.searchAuditLogs(
                year,
                keyword.trim(),
                createPageable(page, size)
        );
    }

    public long getActivityCount(Integer year) {

        return auditLogRepository
                .countByFestivalYear(year);
    }

    private Pageable createPageable(int page, int size) {

        int safePage = Math.max(page, 0);

        int safeSize = Math.min(
                Math.max(size, 1),
                100
        );

        return PageRequest.of(safePage, safeSize);
    }

    private String getCurrentUsername() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        return authentication != null
                ? authentication.getName()
                : "System";
    }
}