package com.resourcetrack.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AdminBootstrapConfiguration {
    @Bean
    ApplicationRunner bootstrapAdministrator(AuthService service,
            @Value("${resourcetrack.security.bootstrap-admin-username:}") String username,
            @Value("${resourcetrack.security.bootstrap-admin-password:}") String password) {
        return args -> {
            if (!username.isBlank() || !password.isBlank()) service.bootstrapAdmin(username, password);
        };
    }
}
