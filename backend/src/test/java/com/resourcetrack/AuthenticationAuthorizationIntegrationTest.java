package com.resourcetrack;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.resourcetrack.asset.AssetService;
import com.resourcetrack.auth.AuthDtos.AuthResponse;
import com.resourcetrack.auth.AuthDtos.LoginRequest;
import com.resourcetrack.auth.AuthService;
import com.resourcetrack.auth.UserAccount;
import com.resourcetrack.auth.UserAccountRepository;
import com.resourcetrack.auth.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.authentication.BadCredentialsException;
import java.time.LocalDate;
import java.util.UUID;
import static com.resourcetrack.asset.AssetDtos.SaveAsset;
import static com.resourcetrack.asset.AssetStatus.AVAILABLE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest
@AutoConfigureMockMvc
class AuthenticationAuthorizationIntegrationTest {
    @DynamicPropertySource
    static void configureTestJwtSecret(DynamicPropertyRegistry registry) {
        registry.add("resourcetrack.security.jwt-secret", TestJwtSecrets::value);
    }

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserAccountRepository users;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthService authService;
    @Autowired private AssetService assetService;

    @Test
    void requiresLoginAndAppliesAdminAndEmployeePermissions() throws Exception {
        mvc.perform(get("/api/assets")).andExpect(status().isUnauthorized());

        String suffix = UUID.randomUUID().toString();
        String employeeName = "employee-" + suffix;
        String employeePassword = UUID.randomUUID().toString() + UUID.randomUUID();
        users.save(new UserAccount(employeeName, passwordEncoder.encode(employeePassword), UserRole.EMPLOYEE));
        AuthResponse employee = authService.login(new LoginRequest(employeeName, employeePassword));
        String employeeHeader = "Bearer " + employee.accessToken();

        mvc.perform(get("/api/assets").header("Authorization", employeeHeader))
                .andExpect(status().isOk());
        mvc.perform(get("/api/audit-logs").header("Authorization", employeeHeader))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/inventory").header("Authorization", employeeHeader)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku":"DENY-%s","name":"Forbidden write","quantityOnHand":1,"reorderLevel":0,"unit":"piece"}
                                """.formatted(suffix)))
                .andExpect(status().isForbidden());

        String assetTag = "AUTH-" + suffix.substring(0, 8);
        var asset = assetService.create(new SaveAsset(assetTag, "Temporary auth test asset", "Computer", null, null,
                LocalDate.of(2026, 1, 15), AVAILABLE));
        mvc.perform(post("/api/maintenance").header("Authorization", employeeHeader)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"ticketNumber":"AUTH-MT-%s","assetId":"%s","issue":"Employee-reported test issue","reportedBy":"Different person","status":"COMPLETED","reportedOn":"2026-02-11"}
                                """.formatted(suffix.substring(0, 8), asset.id())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.reportedBy").value(employeeName));

        String requestBody = """
                {"requestNumber":"AUTH-PR-%s","itemName":"Test item","requestedBy":"Different person","quantity":1,"justification":"Role test","status":"APPROVED","requestedOn":"2026-02-10"}
                """.formatted(suffix.substring(0, 8));
        String created = mvc.perform(post("/api/requests").header("Authorization", employeeHeader)
                        .contentType(MediaType.APPLICATION_JSON).content(requestBody))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.requestedBy").value(employeeName)).andReturn().getResponse().getContentAsString();
        JsonNode request = objectMapper.readTree(created);
        mvc.perform(put("/api/requests/{id}", request.get("id").asText()).header("Authorization", employeeHeader)
                        .contentType(MediaType.APPLICATION_JSON).content(requestBody))
                .andExpect(status().isForbidden());

        String adminName = "admin-" + suffix;
        String adminPassword = UUID.randomUUID().toString() + UUID.randomUUID();
        users.save(new UserAccount(adminName, passwordEncoder.encode(adminPassword), UserRole.ADMIN));
        AuthResponse admin = authService.login(new LoginRequest(adminName, adminPassword));
        mvc.perform(post("/api/inventory").header("Authorization", "Bearer " + admin.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku":"ADMIN-%s","name":"Admin-created test item","quantityOnHand":3,"reorderLevel":1,"unit":"piece"}
                                """.formatted(suffix.substring(0, 8))))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(adminName, "wrong-password"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesTheJwtImmediately() throws Exception {
        String username = "logout-" + UUID.randomUUID();
        String password = UUID.randomUUID().toString() + UUID.randomUUID();
        users.save(new UserAccount(username, passwordEncoder.encode(password), UserRole.EMPLOYEE));
        AuthResponse session = authService.login(new LoginRequest(username, password));
        String authorization = "Bearer " + session.accessToken();

        mvc.perform(get("/api/auth/me").header("Authorization", authorization))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("EMPLOYEE"));
        mvc.perform(post("/api/auth/logout").header("Authorization", authorization))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/assets").header("Authorization", authorization))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void passwordChangeVerifiesCurrentPasswordAndStoresOnlyTheNewHash() throws Exception {
        String username = "rotate-" + UUID.randomUUID();
        String oldPassword = UUID.randomUUID().toString() + UUID.randomUUID();
        String newPassword = UUID.randomUUID().toString() + UUID.randomUUID();
        UserAccount account = users.save(new UserAccount(username, passwordEncoder.encode(oldPassword), UserRole.EMPLOYEE));
        AuthResponse session = authService.login(new LoginRequest(username, oldPassword));

        mvc.perform(put("/api/auth/password").header("Authorization", "Bearer " + session.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("currentPassword", oldPassword, "newPassword", newPassword))))
                .andExpect(status().isNoContent());

        UserAccount updated = users.findById(account.getId()).orElseThrow();
        org.junit.jupiter.api.Assertions.assertTrue(passwordEncoder.matches(newPassword, updated.getPasswordHash()));
        org.junit.jupiter.api.Assertions.assertFalse(passwordEncoder.matches(oldPassword, updated.getPasswordHash()));
        org.junit.jupiter.api.Assertions.assertThrows(BadCredentialsException.class,
                () -> authService.login(new LoginRequest(username, oldPassword)));
        org.junit.jupiter.api.Assertions.assertEquals(UserRole.EMPLOYEE,
                authService.login(new LoginRequest(username, newPassword)).role());
    }
}
