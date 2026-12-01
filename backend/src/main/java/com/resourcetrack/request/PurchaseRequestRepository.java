package com.resourcetrack.request;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface PurchaseRequestRepository extends JpaRepository<PurchaseRequest, UUID> {
    boolean existsByRequestNumberIgnoreCase(String requestNumber);
    boolean existsByRequestNumberIgnoreCaseAndIdNot(String requestNumber, UUID id);
}
