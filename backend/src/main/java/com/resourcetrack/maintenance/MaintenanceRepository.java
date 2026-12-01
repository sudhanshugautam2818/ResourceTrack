package com.resourcetrack.maintenance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface MaintenanceRepository extends JpaRepository<MaintenanceRecord, UUID> {
    boolean existsByTicketNumberIgnoreCase(String ticketNumber);
    boolean existsByTicketNumberIgnoreCaseAndIdNot(String ticketNumber, UUID id);
}
