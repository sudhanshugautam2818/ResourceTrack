package com.resourcetrack.inventory;

import com.resourcetrack.audit.AuditLogService;
import com.resourcetrack.common.DuplicateResourceException;
import com.resourcetrack.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import static com.resourcetrack.inventory.InventoryDtos.*;

@Service
@Transactional
public class InventoryService {
    private final InventoryRepository repository;
    private final AuditLogService audit;
    public InventoryService(InventoryRepository repository, AuditLogService audit) { this.repository = repository; this.audit = audit; }
    @Transactional(readOnly = true)
    public List<InventoryResponse> findAll() { return repository.findAll().stream().map(InventoryResponse::from).toList(); }
    @Transactional(readOnly = true)
    public InventoryResponse findById(UUID id) { return InventoryResponse.from(get(id)); }
    public InventoryResponse create(SaveInventoryItem input) {
        if (repository.existsBySkuIgnoreCase(input.sku())) throw new DuplicateResourceException("Inventory SKU already exists");
        InventoryItem saved = repository.save(new InventoryItem(input.sku().trim(), input.name().trim(), input.quantityOnHand(), input.reorderLevel(), input.unit()));
        audit.record("CREATE", "INVENTORY", saved.getId(), "Created inventory item " + saved.getSku());
        return InventoryResponse.from(saved);
    }
    public InventoryResponse update(UUID id, SaveInventoryItem input) {
        InventoryItem item = get(id);
        if (repository.existsBySkuIgnoreCaseAndIdNot(input.sku(), id)) throw new DuplicateResourceException("Inventory SKU already exists");
        item.setSku(input.sku().trim()); item.setName(input.name().trim()); item.setQuantityOnHand(input.quantityOnHand());
        item.setReorderLevel(input.reorderLevel()); item.setUnit(input.unit());
        InventoryItem saved = repository.save(item);
        audit.record("UPDATE", "INVENTORY", saved.getId(), "Updated inventory item " + saved.getSku());
        return InventoryResponse.from(saved);
    }
    public void delete(UUID id) { InventoryItem item = get(id); audit.record("DELETE", "INVENTORY", id, "Deleted inventory item " + item.getSku()); repository.delete(item); }
    private InventoryItem get(UUID id) { return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Inventory item", id)); }
}
