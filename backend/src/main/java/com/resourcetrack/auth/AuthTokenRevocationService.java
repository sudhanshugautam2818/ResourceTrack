package com.resourcetrack.auth;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;

@Service
@Transactional
public class AuthTokenRevocationService {
    private final RevokedTokenRepository tokens;

    public AuthTokenRevocationService(RevokedTokenRepository tokens) { this.tokens = tokens; }

    public void revoke(Jwt jwt) {
        if (jwt.getId() == null || jwt.getExpiresAt() == null) return;
        tokens.deleteByExpiresAtBefore(Instant.now());
        tokens.save(new RevokedToken(jwt.getId(), jwt.getExpiresAt()));
    }

    @Transactional(readOnly = true)
    public boolean isRevoked(String tokenId) { return tokens.existsByTokenId(tokenId); }
}
