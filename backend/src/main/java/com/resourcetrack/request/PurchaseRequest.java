package com.resourcetrack.request;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "purchase_requests")
public class PurchaseRequest {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false, unique = true, length = 40)
    private String requestNumber;
    @Column(nullable = false, length = 120)
    private String itemName;
    @Column(nullable = false, length = 80)
    private String requestedBy;
    @Column(nullable = false)
    private int quantity;
    @Column(length = 500)
    private String justification;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private PurchaseRequestStatus status;
    @Column(nullable = false)
    private LocalDate requestedOn;

    protected PurchaseRequest() {}
    public PurchaseRequest(String requestNumber, String itemName, String requestedBy, int quantity,
                           String justification, PurchaseRequestStatus status, LocalDate requestedOn) {
        this.requestNumber = requestNumber; this.itemName = itemName; this.requestedBy = requestedBy;
        this.quantity = quantity; this.justification = justification; this.status = status; this.requestedOn = requestedOn;
    }
    public UUID getId() { return id; }
    public String getRequestNumber() { return requestNumber; }
    public void setRequestNumber(String requestNumber) { this.requestNumber = requestNumber; }
    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }
    public String getRequestedBy() { return requestedBy; }
    public void setRequestedBy(String requestedBy) { this.requestedBy = requestedBy; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public String getJustification() { return justification; }
    public void setJustification(String justification) { this.justification = justification; }
    public PurchaseRequestStatus getStatus() { return status; }
    public void setStatus(PurchaseRequestStatus status) { this.status = status; }
    public LocalDate getRequestedOn() { return requestedOn; }
    public void setRequestedOn(LocalDate requestedOn) { this.requestedOn = requestedOn; }
}
