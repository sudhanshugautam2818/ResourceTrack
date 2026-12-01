package com.resourcetrack;

import java.security.SecureRandom;
import java.util.Base64;

final class TestJwtSecrets {
    private static final String VALUE = createValue();

    private TestJwtSecrets() {}

    static String value() {
        return VALUE;
    }

    private static String createValue() {
        byte[] bytes = new byte[48];
        new SecureRandom().nextBytes(bytes);
        return Base64.getEncoder().encodeToString(bytes);
    }
}
