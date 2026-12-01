package com.resourcetrack.asset;

import com.resourcetrack.audit.AuditLogService;
import com.resourcetrack.common.DuplicateResourceException;
import com.resourcetrack.common.ResourceNotFoundException;
import com.resourcetrack.department.DepartmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import static com.resourcetrack.asset.AssetDtos.*;

@Service
@Transactional
public class AssetService {
    private final AssetRepository repository;
    private final DepartmentRepository departments;
    private final AuditLogService audit;
    public AssetService(AssetRepository repository, DepartmentRepository departments, AuditLogService audit) { this.repository = repository; this.departments = departments; this.audit = audit; }
    @Transactional(readOnly = true)
    public List<AssetResponse> findAll() { return repository.findAll().stream().map(AssetResponse::from).toList(); }
    @Transactional(readOnly = true)
    public AssetResponse findById(UUID id) { return AssetResponse.from(get(id)); }
    public AssetResponse create(SaveAsset input) {
        if (repository.existsByAssetTagIgnoreCase(input.assetTag())) throw new DuplicateResourceException("Asset tag already exists");
        checkDepartment(input.departmentId());
        Asset saved = repository.save(new Asset(input.assetTag().trim(), input.name().trim(), input.category().trim(),
                input.serialNumber(), input.departmentId(), input.purchaseDate(), input.status()));
        audit.record("CREATE", "ASSET", saved.getId(), "Created asset " + saved.getAssetTag());
        return AssetResponse.from(saved);
    }
    public AssetResponse update(UUID id, SaveAsset input) {
        Asset item = get(id);
        if (repository.existsByAssetTagIgnoreCaseAndIdNot(input.assetTag(), id)) throw new DuplicateResourceException("Asset tag already exists");
        checkDepartment(input.departmentId());
        item.setAssetTag(input.assetTag().trim()); item.setName(input.name().trim()); item.setCategory(input.category().trim());
        item.setSerialNumber(input.serialNumber()); item.setDepartmentId(input.departmentId()); item.setPurchaseDate(input.purchaseDate()); item.setStatus(input.status());
        Asset saved = repository.save(item);
        audit.record("UPDATE", "ASSET", saved.getId(), "Updated asset " + saved.getAssetTag());
        return AssetResponse.from(saved);
    }
    public void delete(UUID id) { Asset item = get(id); audit.record("DELETE", "ASSET", id, "Deleted asset " + item.getAssetTag()); repository.delete(item); }
    private Asset get(UUID id) { return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Asset", id)); }
    private void checkDepartment(UUID id) {
        if (id != null && !departments.existsById(id)) throw new ResourceNotFoundException("Department", id);
    }
}
