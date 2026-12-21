package com.infinitycorp.resto.reports;

import java.time.LocalDate;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class DashboardController {
    private final DashboardService dashboards;

    public DashboardController(DashboardService dashboards) {
        this.dashboards = dashboards;
    }

    @GetMapping("/api/admin/dashboard/summary")
    public DashboardSummary summary(@AuthenticationPrincipal AuthUser user,
                                    @RequestParam(required = false) LocalDate from,
                                    @RequestParam(required = false) LocalDate to) {
        return dashboards.summary(user, from, to);
    }
}
