package com.resourcetrack.request;

import com.resourcetrack.audit.AuditLogService;
import com.resourcetrack.common.DuplicateResourceException;
import com.resourcetrack.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import static com.resourcetrack.request.PurchaseRequestStatus.PENDING;
import static com.resourcetrack.request.PurchaseRequestDtos.*;

@Service
@Transactional
public class PurchaseRequestService {
    private final PurchaseRequestRepository repository;
    private final AuditLogService audit;
    public PurchaseRequestService(PurchaseRequestRepository repository, AuditLogService audit) { this.repository = repository; this.audit = audit; }
    @Transactional(readOnly = true)
    public List<PurchaseRequestResponse> findAll() { return repository.findAll().stream().map(PurchaseRequestResponse::from).toList(); }
    @Transactional(readOnly = true)
    public PurchaseRequestResponse findById(UUID id) { return PurchaseRequestResponse.from(get(id)); }
    public PurchaseRequestResponse create(SavePurchaseRequest input, Authentication authentication) {
        if (repository.existsByRequestNumberIgnoreCase(input.requestNumber())) throw new DuplicateResourceException("Request number already exists");
        boolean admin = authentication.getAuthorities().stream().map(GrantedAuthority::getAuthority).anyMatch("ROLE_ADMIN"::equals);
        if (!admin) input = new SavePurchaseRequest(input.requestNumber(), input.itemName(), authentication.getName(),
                input.quantity(), input.justification(), PENDING, input.requestedOn());
        PurchaseRequest saved = repository.save(new PurchaseRequest(input.requestNumber().trim(), input.itemName().trim(),
                input.requestedBy().trim(), input.quantity(), input.justification(), input.status(), input.requestedOn()));
        audit.record("CREATE", "PURCHASE_REQUEST", saved.getId(), "Created purchase request " + saved.getRequestNumber());
        return PurchaseRequestResponse.from(saved);
    }
    public PurchaseRequestResponse update(UUID id, SavePurchaseRequest input) {
        PurchaseRequest item = get(id);
        if (repository.existsByRequestNumberIgnoreCaseAndIdNot(input.requestNumber(), id)) throw new DuplicateResourceException("Request number already exists");
        item.setRequestNumber(input.requestNumber().trim()); item.setItemName(input.itemName().trim()); item.setRequestedBy(input.requestedBy().trim());
        item.setQuantity(input.quantity()); item.setJustification(input.justification()); item.setStatus(input.status()); item.setRequestedOn(input.requestedOn());
        PurchaseRequest saved = repository.save(item);
        audit.record("UPDATE", "PURCHASE_REQUEST", saved.getId(), "Updated purchase request " + saved.getRequestNumber());
        return PurchaseRequestResponse.from(saved);
    }
    public void delete(UUID id) { PurchaseRequest item = get(id); audit.record("DELETE", "PURCHASE_REQUEST", id, "Deleted purchase request " + item.getRequestNumber()); repository.delete(item); }
    private PurchaseRequest get(UUID id) { return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Purchase request", id)); }
}
