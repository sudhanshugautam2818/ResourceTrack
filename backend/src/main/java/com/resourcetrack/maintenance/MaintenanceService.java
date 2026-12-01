package com.resourcetrack.maintenance;

import com.resourcetrack.audit.AuditLogService;
import com.resourcetrack.asset.AssetRepository;
import com.resourcetrack.common.DuplicateResourceException;
import com.resourcetrack.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import static com.resourcetrack.maintenance.MaintenanceStatus.OPEN;
import static com.resourcetrack.maintenance.MaintenanceDtos.*;

@Service
@Transactional
public class MaintenanceService {
    private final MaintenanceRepository repository;
    private final AssetRepository assets;
    private final AuditLogService audit;
    public MaintenanceService(MaintenanceRepository repository, AssetRepository assets, AuditLogService audit) { this.repository = repository; this.assets = assets; this.audit = audit; }
    @Transactional(readOnly = true)
    public List<MaintenanceResponse> findAll() { return repository.findAll().stream().map(MaintenanceResponse::from).toList(); }
    @Transactional(readOnly = true)
    public MaintenanceResponse findById(UUID id) { return MaintenanceResponse.from(get(id)); }
    public MaintenanceResponse create(SaveMaintenanceRecord input, Authentication authentication) {
        if (repository.existsByTicketNumberIgnoreCase(input.ticketNumber())) throw new DuplicateResourceException("Maintenance ticket number already exists");
        boolean admin = authentication.getAuthorities().stream().map(GrantedAuthority::getAuthority).anyMatch("ROLE_ADMIN"::equals);
        if (!admin) input = new SaveMaintenanceRecord(input.ticketNumber(), input.assetId(), input.issue(),
                authentication.getName(), OPEN, input.reportedOn(), null);
        checkAsset(input.assetId()); checkDates(input);
        MaintenanceRecord saved = repository.save(new MaintenanceRecord(input.ticketNumber().trim(), input.assetId(), input.issue().trim(),
                input.reportedBy().trim(), input.status(), input.reportedOn(), input.completedOn()));
        audit.record("CREATE", "MAINTENANCE", saved.getId(), "Created maintenance ticket " + saved.getTicketNumber());
        return MaintenanceResponse.from(saved);
    }
    public MaintenanceResponse update(UUID id, SaveMaintenanceRecord input) {
        MaintenanceRecord item = get(id);
        if (repository.existsByTicketNumberIgnoreCaseAndIdNot(input.ticketNumber(), id)) throw new DuplicateResourceException("Maintenance ticket number already exists");
        checkAsset(input.assetId()); checkDates(input);
        item.setTicketNumber(input.ticketNumber().trim()); item.setAssetId(input.assetId()); item.setIssue(input.issue().trim());
        item.setReportedBy(input.reportedBy().trim()); item.setStatus(input.status()); item.setReportedOn(input.reportedOn()); item.setCompletedOn(input.completedOn());
        MaintenanceRecord saved = repository.save(item);
        audit.record("UPDATE", "MAINTENANCE", saved.getId(), "Updated maintenance ticket " + saved.getTicketNumber());
        return MaintenanceResponse.from(saved);
    }
    public void delete(UUID id) { MaintenanceRecord item = get(id); audit.record("DELETE", "MAINTENANCE", id, "Deleted maintenance ticket " + item.getTicketNumber()); repository.delete(item); }
    private MaintenanceRecord get(UUID id) { return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Maintenance record", id)); }
    private void checkAsset(UUID id) {
        if (!assets.existsById(id)) throw new ResourceNotFoundException("Asset", id);
    }
    private void checkDates(SaveMaintenanceRecord input) {
        if (input.completedOn() != null && input.completedOn().isBefore(input.reportedOn())) {
            throw new IllegalArgumentException("Completion date cannot be before the report date");
        }
        if (input.status() == MaintenanceStatus.COMPLETED && input.completedOn() == null) {
            throw new IllegalArgumentException("Completed maintenance must include a completion date");
        }
    }
}
