package com.resourcetrack.maintenance;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public final class MaintenanceDtos {
    private MaintenanceDtos() {}
    public record SaveMaintenanceRecord(@NotBlank @Size(max = 40) String ticketNumber,
                                        @NotNull UUID assetId,
                                        @NotBlank @Size(max = 500) String issue,
                                        @NotBlank @Size(max = 80) String reportedBy,
                                        @NotNull MaintenanceStatus status,
                                        @NotNull @PastOrPresent LocalDate reportedOn,
                                        LocalDate completedOn) {}
    public record MaintenanceResponse(UUID id, String ticketNumber, UUID assetId, String issue, String reportedBy,
                                      MaintenanceStatus status, LocalDate reportedOn, LocalDate completedOn) {
        static MaintenanceResponse from(MaintenanceRecord record) {
            return new MaintenanceResponse(record.getId(), record.getTicketNumber(), record.getAssetId(), record.getIssue(),
                    record.getReportedBy(), record.getStatus(), record.getReportedOn(), record.getCompletedOn());
        }
    }
}
