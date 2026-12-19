package com.infinitycorp.resto.service.api;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.service.service.ServiceRequestService;
import com.infinitycorp.resto.service.api.ServiceDtos.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import java.util.*;
@RestController
public class ServiceRequestController {
 private final ServiceRequestService requests;private final com.infinitycorp.resto.service.service.CustomerHelpService help;
 public ServiceRequestController(ServiceRequestService requests,com.infinitycorp.resto.service.service.CustomerHelpService help){this.requests=requests;this.help=help;}
 @PostMapping("/api/session/service-requests") public View create(@AuthenticationPrincipal GuestSession g,@Valid @RequestBody Create r){return help.create(g,r);}
 @GetMapping("/api/session/service-requests") public List<View> guest(@AuthenticationPrincipal GuestSession g){return requests.guest(g);}
 @GetMapping({"/api/service-requests","/api/admin/service-requests"}) public List<View> list(@AuthenticationPrincipal AuthUser u){return requests.staff(u);}
 @PostMapping("/api/service-requests/{id}/ack") public void acknowledge(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){requests.action(u,id,false);}
 @PostMapping("/api/service-requests/{id}/resolve") public void resolve(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){requests.action(u,id,true);}
 @PatchMapping("/api/admin/service-requests/{id}/assign") public void assign(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Assign r){requests.assign(u,id,r.waiterId());}
}
