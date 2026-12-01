package com.resourcetrack.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(@NotBlank @Size(max = 80) String username,
                               @NotBlank @Size(max = 72) String password) {}

    public record ChangePasswordRequest(@NotBlank @Size(max = 72) String currentPassword,
                                        @NotBlank @Size(min = 12, max = 72) String newPassword) {}

    public record CreateUserRequest(@NotBlank @Size(min = 3, max = 80) String username,
                                    @NotBlank @Size(min = 12, max = 72) String password,
                                    UserRole role) {}

    public record AuthResponse(String accessToken, String tokenType, Instant expiresAt,
                               String username, UserRole role) {}

    public record CurrentUserResponse(UUID id, String username, UserRole role) {
        static CurrentUserResponse from(UserAccount user) {
            return new CurrentUserResponse(user.getId(), user.getUsername(), user.getRole());
        }
    }
}
