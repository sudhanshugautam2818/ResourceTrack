package com.resourcetrack;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.resourcetrack.auth.AuthService;
import com.resourcetrack.auth.UserAccount;
import com.resourcetrack.auth.UserAccountRepository;
import com.resourcetrack.auth.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.junit.jupiter.api.BeforeEach;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest
@AutoConfigureMockMvc
class ResourceTrackApiIntegrationTest {
    @DynamicPropertySource
    static void configureTestJwtSecret(DynamicPropertyRegistry registry) {
        registry.add("resourcetrack.security.jwt-secret", TestJwtSecrets::value);
    }

    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserAccountRepository users;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthService authService;
    private String adminToken;

    @BeforeEach
    void createTemporaryAdminSession() {
        String username = "test-admin-" + UUID.randomUUID();
        String password = UUID.randomUUID().toString() + UUID.randomUUID();
        users.save(new UserAccount(username, passwordEncoder.encode(password), UserRole.ADMIN));
        adminToken = "Bearer " + authService.login(new com.resourcetrack.auth.AuthDtos.LoginRequest(username, password)).accessToken();
    }

    private ResultActions adminPerform(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", adminToken));
    }

    @Test
    void readinessEndpointConfirmsDatabaseConnectivity() throws Exception {
        mvc.perform(get("/healthz"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));
    }

    @Test
    void createsAndReadsAllResourceTypesUsingTheInMemoryTestDatabase() throws Exception {
        String departmentJson = adminPerform(post("/api/departments").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Product Design","code":"DESIGN","location":"Pune"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Product Design"))
                .andReturn().getResponse().getContentAsString();
        UUID departmentId = UUID.fromString(objectMapper.readTree(departmentJson).get("id").asText());

        String assetJson = adminPerform(post("/api/assets").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assetTag":"AST-DEMO-001","name":"Demo laptop","category":"Computer","serialNumber":"DEMO-001","departmentId":"%s","purchaseDate":"2026-01-15","status":"AVAILABLE"}
                                """.formatted(departmentId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assetTag").value("AST-DEMO-001"))
                .andReturn().getResponse().getContentAsString();
        UUID assetId = UUID.fromString(objectMapper.readTree(assetJson).get("id").asText());

        adminPerform(post("/api/inventory").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku":"SUP-DEMO-001","name":"USB-C cable","quantityOnHand":8,"reorderLevel":2,"unit":"pieces"}
                                """))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.quantityOnHand").value(8));

        adminPerform(get("/api/audit-logs")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].action").value("CREATE"))
                .andExpect(jsonPath("$[0].resourceType").value("INVENTORY"));

        adminPerform(post("/api/requests").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"requestNumber":"PR-DEMO-001","itemName":"Laptop stand","requestedBy":"Aarav Demo","quantity":2,"justification":"Ergonomic setup","status":"PENDING","requestedOn":"2026-02-10"}
                                """))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"));

        adminPerform(post("/api/maintenance").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"ticketNumber":"MT-DEMO-001","assetId":"%s","issue":"Keyboard key is stuck","reportedBy":"Aarav Demo","status":"OPEN","reportedOn":"2026-02-11"}
                                """.formatted(assetId)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.assetId").value(assetId.toString()));

        adminPerform(get("/api/departments")).andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value("DESIGN"));
        adminPerform(get("/api/assets/{id}", assetId)).andExpect(status().isOk()).andExpect(jsonPath("$.departmentId").value(departmentId.toString()));
        adminPerform(get("/api/inventory")).andExpect(status().isOk()).andExpect(jsonPath("$[0].sku").value("SUP-DEMO-001"));
        adminPerform(get("/api/requests")).andExpect(status().isOk()).andExpect(jsonPath("$[0].requestNumber").value("PR-DEMO-001"));
        adminPerform(get("/api/maintenance")).andExpect(status().isOk()).andExpect(jsonPath("$[0].ticketNumber").value("MT-DEMO-001"));
    }

    @Test
    void validatesInputAndReturnsConsistentNotFoundErrors() throws Exception {
        adminPerform(post("/api/inventory").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku":"BAD-DEMO","name":"Invalid item","quantityOnHand":-1,"reorderLevel":0,"unit":"pieces"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.quantityOnHand").exists());

        adminPerform(get("/api/assets/{id}", UUID.randomUUID()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Asset")));
    }

    @Test
    void updatesAndDeletesInventoryItems() throws Exception {
        String created = adminPerform(post("/api/inventory").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku":"SUP-DEMO-002","name":"HDMI cable","quantityOnHand":5,"reorderLevel":1,"unit":"pieces"}
                                """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode item = objectMapper.readTree(created);
        String id = item.get("id").asText();

        adminPerform(put("/api/inventory/{id}", id).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"sku":"SUP-DEMO-002","name":"HDMI cable","quantityOnHand":4,"reorderLevel":2,"unit":"pieces"}
                                """))
                .andExpect(status().isOk()).andExpect(jsonPath("$.quantityOnHand").value(4));

        adminPerform(delete("/api/inventory/{id}", id)).andExpect(status().isNoContent());
        adminPerform(get("/api/inventory/{id}", id)).andExpect(status().isNotFound());
    }

    @Test
    void allowsTheLocalViteOriginToCallApiRoutes() throws Exception {
        mvc.perform(options("/api/assets")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
