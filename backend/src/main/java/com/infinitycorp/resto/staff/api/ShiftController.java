package com.infinitycorp.resto.staff.api;
import com.infinitycorp.resto.staff.service.ShiftService;
import com.infinitycorp.resto.tables.service.TableService;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class ShiftController {
 public record Waiter(@NotNull UUID waiterId){}
 public record Bulk(@NotEmpty @Size(max=100) List<@NotNull UUID> tableIds,@NotNull UUID waiterId){}
 private final ShiftService shifts;private final TableService tables;
 public ShiftController(ShiftService shifts,TableService tables){this.shifts=shifts;this.tables=tables;}
 @GetMapping("/api/shifts") public List<Map<String,Object>> list(@AuthenticationPrincipal AuthUser u){return shifts.list(u);}
 @PostMapping("/api/shifts/start") public void start(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Waiter r){shifts.start(u,r.waiterId());}
 @PostMapping("/api/shifts/end") public void end(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Waiter r){shifts.end(u,r.waiterId());}
 @PostMapping("/api/admin/tables/assign-bulk") @org.springframework.transaction.annotation.Transactional public void assign(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Bulk r){r.tableIds().stream().distinct().sorted().forEach(id->tables.assign(u,id,r.waiterId()));}
}
