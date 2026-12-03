package com.resourcetrack.ops;

import com.resourcetrack.config.PasswordEncoderFactory;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.io.Console;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Properties;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Local, interactive recovery tool. It updates only an existing enabled ADMIN
 * account and verifies the result through the running HTTP API.
 */
public final class AdminPasswordReset {
    private static final String TARGET_USERNAME = "resource-admin";
    private static final String DEFAULT_API_URL = "http://127.0.0.1:8080";
    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(java.time.Duration.ofSeconds(5))
            .build();

    private AdminPasswordReset() {}

    public static void main(String[] args) {
        int exitCode;
        try {
            run();
            exitCode = 0;
        } catch (Exception exception) {
            System.err.println("Administrator password reset failed: " + safeMessage(exception));
            exitCode = 1;
        }
        if (exitCode != 0) System.exit(exitCode);
    }

    private static void run() throws Exception {
        Console console = System.console();
        if (console == null) {
            throw new IllegalStateException("Run this utility from an interactive terminal so password input stays hidden.");
        }

        String dbUrl = requiredEnvironment("DB_URL");
        String dbUsername = requiredEnvironment("DB_USERNAME");
        String dbPassword = requiredEnvironment("DB_PASSWORD");
        URI apiBase = URI.create(System.getenv().getOrDefault("RESOURCETRACK_API_URL", DEFAULT_API_URL)
                .replaceAll("/+$", ""));

        int healthStatus = send(HttpRequest.newBuilder(apiBase.resolve("/healthz")).GET().build()).statusCode();
        if (healthStatus != 200) {
            throw new IllegalStateException("The ResourceTrack API/database health check returned HTTP " + healthStatus
                    + ". Start the existing backend before running the reset; no database rows were changed.");
        }
        System.out.println("API/database health check: HTTP 200");

        char[] password = console.readPassword("New password for resource-admin (12–72 characters; input hidden): ");
        char[] confirmation = null;
        byte[] passwordBytes = null;
        byte[] confirmationBytes = null;
        try {
            if (password == null) throw new IllegalStateException("Password input was cancelled.");
            confirmation = console.readPassword("Confirm new password (input hidden): ");
            if (confirmation == null) throw new IllegalStateException("Password confirmation was cancelled.");
            passwordBytes = utf8(password);
            confirmationBytes = utf8(confirmation);
            int characterCount = Character.codePointCount(password, 0, password.length);
            if (characterCount < 12 || passwordBytes.length > 72) {
                throw new IllegalArgumentException("Password must contain at least 12 characters and at most 72 UTF-8 bytes.");
            }
            if (!java.security.MessageDigest.isEqual(passwordBytes, confirmationBytes)) {
                throw new IllegalArgumentException("The password entries do not match.");
            }

            PasswordEncoder encoder = PasswordEncoderFactory.create();
            String passwordHash = encoder.encode(CharBuffer.wrap(password));
            resetExistingAdmin(dbUrl, dbUsername, dbPassword, passwordHash);
            System.out.println("Database update: one existing enabled ADMIN account was updated.");

            verifyAuthenticationApi(apiBase, encoder, password, passwordHash);
        } finally {
            if (password != null) Arrays.fill(password, '\0');
            if (confirmation != null) Arrays.fill(confirmation, '\0');
            if (passwordBytes != null) Arrays.fill(passwordBytes, (byte) 0);
            if (confirmationBytes != null) Arrays.fill(confirmationBytes, (byte) 0);
        }
    }

    private static void resetExistingAdmin(String dbUrl, String dbUsername, String dbPassword, String passwordHash)
            throws SQLException {
        Properties properties = new Properties();
        properties.setProperty("user", dbUsername);
        properties.setProperty("password", dbPassword);

        try (Connection connection = DriverManager.getConnection(dbUrl, properties)) {
            connection.setAutoCommit(false);
            try {
                UUID accountId;
                String storedUsername;
                boolean enabled;
                try (PreparedStatement select = connection.prepareStatement(
                        "SELECT id, username, role, enabled FROM user_accounts WHERE lower(username) = lower(?) FOR UPDATE")) {
                    select.setString(1, TARGET_USERNAME);
                    try (ResultSet result = select.executeQuery()) {
                        if (!result.next()) {
                            throw new IllegalStateException("The resource-admin database account does not exist; no rows were changed.");
                        }
                        accountId = result.getObject("id", UUID.class);
                        storedUsername = result.getString("username");
                        String role = result.getString("role");
                        enabled = result.getBoolean("enabled");
                        if (result.next()) {
                            throw new IllegalStateException("Multiple case-insensitive matches exist; no rows were changed.");
                        }
                        if (!"ADMIN".equals(role)) {
                            throw new IllegalStateException("resource-admin is not an ADMIN account; no rows were changed.");
                        }
                        if (!enabled) {
                            throw new IllegalStateException("resource-admin is disabled; no rows were changed.");
                        }
                    }
                }

                System.out.println("Database account check: existing enabled ADMIN account verified.");
                try (PreparedStatement update = connection.prepareStatement(
                        "UPDATE user_accounts SET password_hash = ? WHERE id = ? AND username = ? AND role = 'ADMIN' AND enabled = TRUE")) {
                    update.setString(1, passwordHash);
                    update.setObject(2, accountId);
                    update.setString(3, storedUsername);
                    if (update.executeUpdate() != 1) {
                        throw new IllegalStateException("The guarded update did not affect exactly one administrator; no changes were committed.");
                    }
                }
                connection.commit();
            } catch (Exception exception) {
                connection.rollback();
                if (exception instanceof SQLException sqlException) throw sqlException;
                if (exception instanceof RuntimeException runtimeException) throw runtimeException;
                throw new IllegalStateException("The account update was rolled back.", exception);
            }
        }
    }

    private static void verifyAuthenticationApi(URI apiBase, PasswordEncoder encoder, char[] password,
                                                String passwordHash) throws Exception {
        if (!encoder.matches(CharBuffer.wrap(password), passwordHash)) {
            throw new IllegalStateException("Local BCrypt verification failed after the database update.");
        }

        byte[] loginBody = ("{\"username\":" + jsonString(TARGET_USERNAME)
                + ",\"password\":" + jsonString(CharBuffer.wrap(password).toString()) + "}")
                .getBytes(StandardCharsets.UTF_8);
        try {
            HttpRequest loginRequest = HttpRequest.newBuilder(apiBase.resolve("/api/auth/login"))
                    .timeout(java.time.Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(loginBody))
                    .build();
            HttpResponse<String> loginResponse = send(loginRequest);
            Arrays.fill(loginBody, (byte) 0);
            if (loginResponse.statusCode() != 200) {
                throw new IllegalStateException("POST /api/auth/login returned HTTP " + loginResponse.statusCode()
                        + ". The database reset committed; inspect backend logs before retrying.");
            }

            String accessToken = jsonField(loginResponse.body(), "accessToken");
            String authenticatedUsername = jsonField(loginResponse.body(), "username");
            String authenticatedRole = jsonField(loginResponse.body(), "role");
            if (accessToken.isBlank() || !TARGET_USERNAME.equalsIgnoreCase(authenticatedUsername)
                    || !"ADMIN".equals(authenticatedRole)) {
                throw new IllegalStateException("Login returned an unexpected account identity or role.");
            }
            System.out.println("POST /api/auth/login: HTTP 200; ADMIN authentication verified.");

            try {
                HttpRequest meRequest = HttpRequest.newBuilder(apiBase.resolve("/api/auth/me"))
                        .header("Authorization", "Bearer " + accessToken).GET().build();
                HttpResponse<String> meResponse = send(meRequest);
                if (meResponse.statusCode() != 200) {
                    throw new IllegalStateException("GET /api/auth/me returned HTTP " + meResponse.statusCode() + ".");
                }
                if (!TARGET_USERNAME.equalsIgnoreCase(jsonField(meResponse.body(), "username"))
                        || !"ADMIN".equals(jsonField(meResponse.body(), "role"))) {
                    throw new IllegalStateException("GET /api/auth/me returned an unexpected account identity or role.");
                }
                System.out.println("GET /api/auth/me: HTTP 200");

                for (String path : new String[]{"/api/assets", "/api/inventory", "/api/departments", "/api/requests", "/api/maintenance"}) {
                    HttpRequest dashboardRequest = HttpRequest.newBuilder(apiBase.resolve(path))
                            .header("Authorization", "Bearer " + accessToken).GET().build();
                    HttpResponse<Void> dashboardResponse = HTTP.send(dashboardRequest, HttpResponse.BodyHandlers.discarding());
                    if (dashboardResponse.statusCode() != 200) {
                        throw new IllegalStateException("GET " + path + " returned HTTP " + dashboardResponse.statusCode() + ".");
                    }
                }
                System.out.println("Dashboard API access: HTTP 200 for all five resource endpoints.");
            } finally {
                HttpRequest logoutRequest = HttpRequest.newBuilder(apiBase.resolve("/api/auth/logout"))
                        .header("Authorization", "Bearer " + accessToken).POST(HttpRequest.BodyPublishers.noBody()).build();
                HttpResponse<Void> logoutResponse = HTTP.send(logoutRequest, HttpResponse.BodyHandlers.discarding());
                if (logoutResponse.statusCode() != 204) {
                    throw new IllegalStateException("Verification token revocation returned HTTP " + logoutResponse.statusCode() + ".");
                }
                System.out.println("Verification token revoked: HTTP 204");
            }
        } finally {
            Arrays.fill(loginBody, (byte) 0);
        }
    }

    private static HttpResponse<String> send(HttpRequest request) throws Exception {
        return HTTP.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    }

    private static byte[] utf8(char[] value) {
        ByteBuffer encoded = StandardCharsets.UTF_8.encode(CharBuffer.wrap(value));
        byte[] bytes = new byte[encoded.remaining()];
        encoded.get(bytes);
        if (encoded.hasArray()) Arrays.fill(encoded.array(), (byte) 0);
        return bytes;
    }

    private static String jsonString(String value) {
        StringBuilder encoded = new StringBuilder(value.length() + 2).append('"');
        for (int index = 0; index < value.length(); index++) {
            char character = value.charAt(index);
            switch (character) {
                case '"' -> encoded.append("\\\"");
                case '\\' -> encoded.append("\\\\");
                case '\b' -> encoded.append("\\b");
                case '\f' -> encoded.append("\\f");
                case '\n' -> encoded.append("\\n");
                case '\r' -> encoded.append("\\r");
                case '\t' -> encoded.append("\\t");
                default -> {
                    if (character < 0x20) encoded.append(String.format("\\u%04x", (int) character));
                    else encoded.append(character);
                }
            }
        }
        return encoded.append('"').toString();
    }

    private static String jsonField(String json, String field) {
        Matcher matcher = Pattern.compile("\\\"" + Pattern.quote(field) + "\\\"\\s*:\\s*\\\"([^\\\"\\\\]*)\\\"")
                .matcher(json);
        return matcher.find() ? matcher.group(1) : "";
    }

    private static String requiredEnvironment(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) throw new IllegalStateException("Required environment variable is missing: " + name);
        return value;
    }

    private static String safeMessage(Exception exception) {
        if (exception instanceof IllegalStateException || exception instanceof IllegalArgumentException) {
            return exception.getMessage();
        }
        if (exception instanceof SQLException) return "database connection/update failed; verify local DB settings and backend logs.";
        if (exception instanceof java.net.ConnectException || exception instanceof java.net.http.HttpConnectTimeoutException) {
            return "could not reach the configured local API; no password or token was printed.";
        }
        return "unexpected local error (details omitted to avoid exposing connection data).";
    }
}
