package com.resourcetrack.department;

import com.resourcetrack.audit.AuditLogService;
import com.resourcetrack.common.DuplicateResourceException;
import com.resourcetrack.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import static com.resourcetrack.department.DepartmentDtos.*;

@Service
@Transactional
public class DepartmentService {
    private final DepartmentRepository repository;
    private final AuditLogService audit;
    public DepartmentService(DepartmentRepository repository, AuditLogService audit) { this.repository = repository; this.audit = audit; }
    @Transactional(readOnly = true)
    public List<DepartmentResponse> findAll() { return repository.findAll().stream().map(DepartmentResponse::from).toList(); }
    @Transactional(readOnly = true)
    public DepartmentResponse findById(UUID id) { return DepartmentResponse.from(get(id)); }
    public DepartmentResponse create(SaveDepartment input) {
        if (repository.existsByCodeIgnoreCase(input.code())) throw new DuplicateResourceException("Department code already exists");
        if (repository.existsByNameIgnoreCase(input.name())) throw new DuplicateResourceException("Department name already exists");
        Department saved = repository.save(new Department(input.name().trim(), input.code().trim(), input.location()));
        audit.record("CREATE", "DEPARTMENT", saved.getId(), "Created department " + saved.getCode());
        return DepartmentResponse.from(saved);
    }
    public DepartmentResponse update(UUID id, SaveDepartment input) {
        Department item = get(id);
        if (repository.existsByCodeIgnoreCaseAndIdNot(input.code(), id)) throw new DuplicateResourceException("Department code already exists");
        if (repository.existsByNameIgnoreCase(input.name()) && !item.getName().equalsIgnoreCase(input.name())) throw new DuplicateResourceException("Department name already exists");
        item.setName(input.name().trim()); item.setCode(input.code().trim()); item.setLocation(input.location());
        Department saved = repository.save(item);
        audit.record("UPDATE", "DEPARTMENT", saved.getId(), "Updated department " + saved.getCode());
        return DepartmentResponse.from(saved);
    }
    public void delete(UUID id) { Department item = get(id); audit.record("DELETE", "DEPARTMENT", id, "Deleted department " + item.getCode()); repository.delete(item); }
    private Department get(UUID id) { return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Department", id)); }
}
