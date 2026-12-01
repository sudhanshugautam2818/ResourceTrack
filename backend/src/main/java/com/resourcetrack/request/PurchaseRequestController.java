package com.resourcetrack.request;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;
import java.util.List;
import java.util.UUID;
import static com.resourcetrack.request.PurchaseRequestDtos.*;

@RestController
@RequestMapping("/api/requests")
public class PurchaseRequestController {
    private final PurchaseRequestService service;
    public PurchaseRequestController(PurchaseRequestService service) { this.service = service; }
    @GetMapping public List<PurchaseRequestResponse> findAll() { return service.findAll(); }
    @GetMapping("/{id}") public PurchaseRequestResponse findById(@PathVariable UUID id) { return service.findById(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public PurchaseRequestResponse create(@Valid @RequestBody SavePurchaseRequest input, Authentication authentication) { return service.create(input, authentication); }
    @PutMapping("/{id}") public PurchaseRequestResponse update(@PathVariable UUID id, @Valid @RequestBody SavePurchaseRequest input) { return service.update(id, input); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id) { service.delete(id); }
}
