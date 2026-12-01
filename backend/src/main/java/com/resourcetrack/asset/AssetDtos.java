package com.resourcetrack.asset;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public final class AssetDtos {
    private AssetDtos() {}
    public record SaveAsset(@NotBlank @Size(max = 40) String assetTag,
                            @NotBlank @Size(max = 120) String name,
                            @NotBlank @Size(max = 60) String category,
                            @Size(max = 80) String serialNumber,
                            UUID departmentId,
                            @PastOrPresent LocalDate purchaseDate,
                            @NotNull AssetStatus status) {}
    public record AssetResponse(UUID id, String assetTag, String name, String category, String serialNumber,
                                UUID departmentId, LocalDate purchaseDate, AssetStatus status) {
        static AssetResponse from(Asset asset) {
            return new AssetResponse(asset.getId(), asset.getAssetTag(), asset.getName(), asset.getCategory(),
                    asset.getSerialNumber(), asset.getDepartmentId(), asset.getPurchaseDate(), asset.getStatus());
        }
    }
}
