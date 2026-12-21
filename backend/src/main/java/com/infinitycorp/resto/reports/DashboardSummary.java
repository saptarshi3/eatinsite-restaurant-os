package com.infinitycorp.resto.reports;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DashboardSummary(
        LocalDate from, LocalDate to, String timezone,
        long grossCapturedPaise, long refundedPaise, long collectedPaise, long paidInvoiceGrossPaise,
        long orderCount, long activeKitchenOrders, long activeTables, long totalTables, long freeTables,
        long runningOutstandingPaise, long pendingBills, long openRequests, long averagePaidInvoicePaise,
        List<Day> daily, List<Method> methods, List<Category> categories,
        List<Section> sections, List<RunningTable> runningTables, List<Activity> activity) {
    public record Day(LocalDate day, long collectedPaise) {}
    public record Method(String method, long count, long grossCapturedPaise, long refundedPaise, long collectedPaise) {}
    public record Category(String categoryId, String name, long qty, long collectedPaise) {}
    public record Section(String section, long total, long active, long runningOutstandingPaise) {}
    public record RunningTable(UUID id, int number, int capacity, String section, String status, Instant startedAt, long outstandingPaise) {}
    public record Activity(String id, String kind, String title, String detail, Instant at) {}
}
