package com.infinitycorp.resto.realtime;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
@RestController
public class PushController {
 public record Subscription(@NotBlank @Size(max=2048) String endpoint,@NotBlank @Size(max=180) String p256dh,@NotBlank @Size(max=80) String auth){}
 public record Endpoint(@NotBlank @Size(max=2048) String endpoint){}
 private final PushDelivery push;public PushController(PushDelivery push){this.push=push;}
 @GetMapping("/api/push/key") public Map<String,String> key(){return Map.of("publicKey",push.publicKey());}
 @PostMapping("/api/push/subscriptions") public void subscribe(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Subscription r){push.subscribe(u,r.endpoint(),r.p256dh(),r.auth());}
 @DeleteMapping("/api/push/subscriptions") public void remove(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Endpoint r){push.remove(u,r.endpoint());}
}
