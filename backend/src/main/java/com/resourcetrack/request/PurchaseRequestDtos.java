package com.resourcetrack.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public final class PurchaseRequestDtos {
    private PurchaseRequestDtos() {}
    public record SavePurchaseRequest(@NotBlank @Size(max = 40) String requestNumber,
                                     @NotBlank @Size(max = 120) String itemName,
                                     @NotBlank @Size(max = 80) String requestedBy,
                                     @Min(1) int quantity,
                                     @Size(max = 500) String justification,
                                     @NotNull PurchaseRequestStatus status,
                                     @NotNull @PastOrPresent LocalDate requestedOn) {}
    public record PurchaseRequestResponse(UUID id, String requestNumber, String itemName, String requestedBy,
                                          int quantity, String justification, PurchaseRequestStatus status, LocalDate requestedOn) {
        static PurchaseRequestResponse from(PurchaseRequest request) {
            return new PurchaseRequestResponse(request.getId(), request.getRequestNumber(), request.getItemName(), request.getRequestedBy(),
                    request.getQuantity(), request.getJustification(), request.getStatus(), request.getRequestedOn());
        }
    }
}
