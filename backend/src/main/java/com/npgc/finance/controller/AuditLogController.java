package com.npgc.finance.controller;

import com.npgc.finance.entity.AuditLog;
import com.npgc.finance.service.AuditLogService;

import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;

import java.util.Map;
import java.util.LinkedHashMap;

@RestController
@RequestMapping("/api/audit")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(
            AuditLogService auditLogService) {

        this.auditLogService = auditLogService;
    }

    @GetMapping
    public Map<String, Object> getActivityHistory(
            @RequestParam Integer year,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String entityType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<AuditLog> activities;

        if (search != null && !search.isBlank()) {

            activities = auditLogService.searchActivities(
                    year, search, page, size
            );

        } else if (entityType != null
                && !entityType.isBlank()) {

            activities = auditLogService.filterByEntityType(
                    year, entityType, page, size
            );

        } else {

            activities = auditLogService.getActivityHistory(
                    year, page, size
            );
        }

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("year", year);
        result.put("activities", activities.getContent());
        result.put("currentPage", activities.getNumber());
        result.put("pageSize", activities.getSize());
        result.put("totalActivities", activities.getTotalElements());
        result.put("totalPages", activities.getTotalPages());
        result.put("hasNext", activities.hasNext());
        result.put("hasPrevious", activities.hasPrevious());

        return result;
    }

    @GetMapping("/count")
    public Map<String, Object> getActivityCount(
            @RequestParam Integer year) {

        return Map.of(
                "year", year,
                "totalActivities",
                auditLogService.getActivityCount(year)
        );
    }
}