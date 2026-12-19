package com.infinitycorp.resto.reports;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.*;
import java.time.LocalDate;
@RestController
public class ReportController {
 private final ReportService reports;public ReportController(ReportService reports){this.reports=reports;}
 @GetMapping("/api/admin/reports/{kind}") public ResponseEntity<?> get(@AuthenticationPrincipal AuthUser u,@PathVariable String kind,@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to,@RequestParam(defaultValue="50") int limit,@RequestParam(defaultValue="0") int offset,@RequestHeader(name="Accept",defaultValue="application/json") String accept){var page=reports.read(u,kind,from,to,limit,offset);return accept.contains("text/csv")?ResponseEntity.ok().contentType(MediaType.parseMediaType("text/csv")).header("Content-Disposition","attachment; filename=report.csv").body(reports.csv(page)):ResponseEntity.ok(page);}
}
