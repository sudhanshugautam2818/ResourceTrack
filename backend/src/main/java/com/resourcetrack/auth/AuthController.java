package com.resourcetrack.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import static com.resourcetrack.auth.AuthDtos.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;
    private final AuthTokenRevocationService revocations;

    public AuthController(AuthService service, AuthTokenRevocationService revocations) {
        this.service = service;
        this.revocations = revocations;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) { return service.login(request); }

    @GetMapping("/me")
    public CurrentUserResponse me(JwtAuthenticationToken authentication) { return service.currentUser(authentication); }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public CurrentUserResponse createUser(@Valid @RequestBody CreateUserRequest request) { return service.createUser(request); }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(JwtAuthenticationToken authentication) { revocations.revoke(authentication.getToken()); }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(JwtAuthenticationToken authentication,
                               @Valid @RequestBody ChangePasswordRequest request) {
        service.changePassword(authentication, request);
    }
}
