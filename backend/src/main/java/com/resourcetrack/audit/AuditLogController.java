package com.resourcetrack.audit;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditLogController {
    private final AuditLogService service;
    public AuditLogController(AuditLogService service) { this.service = service; }

    @GetMapping
    public List<AuditLogResponse> recent() {
        return service.recent().stream().map(AuditLogResponse::from).toList();
    }

    public record AuditLogResponse(UUID id, String actor, String action, String resourceType,
                                   UUID resourceId, String summary, Instant occurredAt) {
        static AuditLogResponse from(AuditLog log) {
            return new AuditLogResponse(log.getId(), log.getActor(), log.getAction(), log.getResourceType(),
                    log.getResourceId(), log.getSummary(), log.getOccurredAt());
        }
    }
}
