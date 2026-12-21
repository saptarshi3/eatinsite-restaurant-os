package com.infinitycorp.resto.tables.api;
import com.infinitycorp.resto.tables.service.TableService;
import com.infinitycorp.resto.tables.api.TableDtos.*;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import java.util.*;
@RestController
public class TableController {
 private final TableService tables;
 public TableController(TableService tables){this.tables=tables;}
 @GetMapping({"/api/admin/tables","/api/tables"}) public List<View> map(@AuthenticationPrincipal AuthUser user){return tables.map(user);}
 @GetMapping({"/api/admin/tables/sections","/api/tables/sections"}) public List<SectionSummary> sections(@AuthenticationPrincipal AuthUser user){return tables.sections(user);}
 @PutMapping("/api/admin/tables/sections/rename") public Map<String,Integer> renameSection(@AuthenticationPrincipal AuthUser user,@Valid @RequestBody SectionRename r){return Map.of("updatedTables",tables.renameSection(user,r.fromSection(),r.toSection()));}
 @GetMapping({"/api/admin/tables/waiter-workloads","/api/tables/waiter-workloads"}) public List<WaiterWorkload> waiterWorkloads(@AuthenticationPrincipal AuthUser user){return tables.waiterWorkloads(user);}
 @PostMapping("/api/admin/tables") @ResponseStatus(org.springframework.http.HttpStatus.CREATED) public Map<String,UUID> create(@AuthenticationPrincipal AuthUser user,@Valid @RequestBody Request r){return Map.of("id",tables.save(user,null,r));}
 @PutMapping("/api/admin/tables/{id}") public Map<String,UUID> update(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id,@Valid @RequestBody Request r){return Map.of("id",tables.save(user,id,r));}
 @PatchMapping("/api/admin/tables/{id}/out-of-service") public void state(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id,@Valid @RequestBody State r){tables.state(user,id,r.outOfService());}
 @PostMapping("/api/admin/tables/{id}/rotate-qr") public void rotate(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id){tables.rotate(user,id);}
 @GetMapping(value="/api/admin/tables/{id}/qr.png",produces="image/png") public byte[] qr(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id){return tables.qr(user,id);}
 @PutMapping("/api/admin/tables/{id}/waiter") public void assign(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id,@Valid @RequestBody Waiter r){tables.assign(user,id,r.waiterId());}
 @DeleteMapping("/api/admin/tables/{id}/waiter") public void unassign(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id){tables.unassign(user,id);}
 @PostMapping("/api/admin/waiters/{id}/reassign") public void reassign(@AuthenticationPrincipal AuthUser user,@PathVariable UUID id,@Valid @RequestBody Waiter r){tables.reassign(user,id,r.waiterId());}
}
