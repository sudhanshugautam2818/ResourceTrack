package com.resourcetrack.config;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

public final class PasswordEncoderFactory {
    private PasswordEncoderFactory() {}

    public static PasswordEncoder create() {
        return new BCryptPasswordEncoder(12);
    }
}
