package com.resourcetrack.department;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class DepartmentDtos {
    private DepartmentDtos() {}
    public record SaveDepartment(@NotBlank @Size(max = 80) String name,
                                 @NotBlank @Size(max = 20) String code,
                                 @Size(max = 120) String location) {}
    public record DepartmentResponse(UUID id, String name, String code, String location) {
        static DepartmentResponse from(Department department) {
            return new DepartmentResponse(department.getId(), department.getName(), department.getCode(), department.getLocation());
        }
    }
}
