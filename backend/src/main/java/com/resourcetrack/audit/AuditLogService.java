package com.resourcetrack.audit;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;

@Service
public class AuditLogService {
    private final AuditLogRepository repository;

    public AuditLogService(AuditLogRepository repository) { this.repository = repository; }

    @Transactional
    public void record(String action, String resourceType, UUID resourceId, String summary) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String actor = authentication == null || !authentication.isAuthenticated() ? "system" : authentication.getName();
        repository.save(new AuditLog(actor, action, resourceType, resourceId, summary));
    }

    @Transactional(readOnly = true)
    public List<AuditLog> recent() { return repository.findTop100ByOrderByOccurredAtDesc(); }
}
