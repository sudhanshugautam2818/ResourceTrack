package com.resourcetrack.maintenance;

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
@Table(name = "maintenance_records")
public class MaintenanceRecord {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false, length = 40)
    private String ticketNumber;
    @Column(nullable = false)
    private UUID assetId;
    @Column(nullable = false, length = 500)
    private String issue;
    @Column(nullable = false, length = 80)
    private String reportedBy;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private MaintenanceStatus status;
    @Column(nullable = false)
    private LocalDate reportedOn;
    private LocalDate completedOn;

    protected MaintenanceRecord() {}
    public MaintenanceRecord(String ticketNumber, UUID assetId, String issue, String reportedBy,
                             MaintenanceStatus status, LocalDate reportedOn, LocalDate completedOn) {
        this.ticketNumber = ticketNumber; this.assetId = assetId; this.issue = issue; this.reportedBy = reportedBy;
        this.status = status; this.reportedOn = reportedOn; this.completedOn = completedOn;
    }
    public UUID getId() { return id; }
    public String getTicketNumber() { return ticketNumber; }
    public void setTicketNumber(String ticketNumber) { this.ticketNumber = ticketNumber; }
    public UUID getAssetId() { return assetId; }
    public void setAssetId(UUID assetId) { this.assetId = assetId; }
    public String getIssue() { return issue; }
    public void setIssue(String issue) { this.issue = issue; }
    public String getReportedBy() { return reportedBy; }
    public void setReportedBy(String reportedBy) { this.reportedBy = reportedBy; }
    public MaintenanceStatus getStatus() { return status; }
    public void setStatus(MaintenanceStatus status) { this.status = status; }
    public LocalDate getReportedOn() { return reportedOn; }
    public void setReportedOn(LocalDate reportedOn) { this.reportedOn = reportedOn; }
    public LocalDate getCompletedOn() { return completedOn; }
    public void setCompletedOn(LocalDate completedOn) { this.completedOn = completedOn; }
}
