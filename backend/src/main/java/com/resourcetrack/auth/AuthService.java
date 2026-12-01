package com.resourcetrack.auth;

import com.resourcetrack.common.DuplicateResourceException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import static com.resourcetrack.auth.AuthDtos.*;

@Service
@Transactional
public class AuthService {
    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtEncoder jwtEncoder;
    private final long tokenLifetimeMinutes;

    public AuthService(UserAccountRepository users, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtEncoder jwtEncoder,
                       @Value("${resourcetrack.security.token-lifetime-minutes:20}") long tokenLifetimeMinutes) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtEncoder = jwtEncoder;
        this.tokenLifetimeMinutes = tokenLifetimeMinutes;
    }

    public AuthResponse login(LoginRequest request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BadCredentialsException("Invalid username or password");
        }
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.username().trim(), request.password()));
        UserAccount user = users.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new IllegalStateException("Authenticated account was not found"));
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plus(tokenLifetimeMinutes, ChronoUnit.MINUTES);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("resourcetrack")
                .subject(user.getUsername())
                .id(UUID.randomUUID().toString())
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .claim("role", user.getRole().name())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AuthResponse(token, "Bearer", expiresAt, user.getUsername(), user.getRole());
    }

    public CurrentUserResponse currentUser(Authentication authentication) {
        UserAccount user = users.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new IllegalStateException("Authenticated account was not found"));
        return CurrentUserResponse.from(user);
    }

    public CurrentUserResponse createUser(CreateUserRequest request) {
        ensureBcryptPasswordLength(request.password());
        String username = request.username().trim();
        if (users.existsByUsernameIgnoreCase(username)) throw new DuplicateResourceException("Username already exists");
        UserRole role = request.role() == null ? UserRole.EMPLOYEE : request.role();
        UserAccount created = users.save(new UserAccount(username, passwordEncoder.encode(request.password()), role));
        return CurrentUserResponse.from(created);
    }

    public void changePassword(Authentication authentication, ChangePasswordRequest request) {
        ensureBcryptPasswordLength(request.newPassword());
        UserAccount account = users.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new BadCredentialsException("Invalid current password"));
        if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new BadCredentialsException("Invalid current password");
        }
        if (passwordEncoder.matches(request.newPassword(), account.getPasswordHash())) {
            throw new IllegalArgumentException("Choose a new password different from the current password");
        }
        account.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        users.save(account);
    }

    public void bootstrapAdmin(String username, String password) {
        if (username == null || username.isBlank() || password == null || password.length() < 12) {
            throw new IllegalStateException("Bootstrap administrator credentials must be configured with a password of at least 12 characters");
        }
        ensureBcryptPasswordLength(password);
        if (!users.existsByRole(UserRole.ADMIN)) {
            String normalized = username.trim();
            if (users.existsByUsernameIgnoreCase(normalized)) throw new IllegalStateException("Bootstrap administrator username is already in use");
            users.save(new UserAccount(normalized, passwordEncoder.encode(password), UserRole.ADMIN));
        }
    }

    private void ensureBcryptPasswordLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Passwords must not exceed 72 UTF-8 bytes");
        }
    }
}
