package com.resourcetrack.inventory;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class InventoryDtos {
    private InventoryDtos() {}
    public record SaveInventoryItem(@NotBlank @Size(max = 40) String sku,
                                    @NotBlank @Size(max = 120) String name,
                                    @Min(0) int quantityOnHand,
                                    @Min(0) int reorderLevel,
                                    @Size(max = 40) String unit) {}
    public record InventoryResponse(UUID id, String sku, String name, int quantityOnHand, int reorderLevel, String unit) {
        static InventoryResponse from(InventoryItem item) {
            return new InventoryResponse(item.getId(), item.getSku(), item.getName(), item.getQuantityOnHand(), item.getReorderLevel(), item.getUnit());
        }
    }
}
