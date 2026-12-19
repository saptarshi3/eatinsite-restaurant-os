package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.*;
@RestController
public class PartnerController {
 /** Reject fractional JSON numbers instead of Jackson's default truncation for integer fields. */
 public static class StrictInteger extends com.fasterxml.jackson.databind.JsonDeserializer<Integer>{
  @Override public Integer deserialize(com.fasterxml.jackson.core.JsonParser parser,com.fasterxml.jackson.databind.DeserializationContext context)throws java.io.IOException{
   if(parser.currentToken()!=com.fasterxml.jackson.core.JsonToken.VALUE_NUMBER_INT)return (Integer)context.handleUnexpectedToken(Integer.class,parser);
   return parser.getIntValue();
  }
 }
 public record CreateKey(@NotBlank @Size(max=100) String label,@NotEmpty Set<String> scopes){}
 public record CreateHold(@NotBlank @Size(max=120) String guestName,@NotBlank @Pattern(regexp="\\+[1-9][0-9]{7,14}") String guestPhone,@com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=StrictInteger.class) int partySize,OffsetDateTime startAt,@com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=StrictInteger.class) Integer durationMinutes,UUID tableId){}
 private final PartnerKeys keys;private final Reservations reservations;
 public PartnerController(PartnerKeys keys,Reservations reservations){this.keys=keys;this.reservations=reservations;}
 @GetMapping("/api/admin/partner-keys") public List<Map<String,Object>> list(@AuthenticationPrincipal AuthUser actor){return keys.list(actor);}
 @PostMapping("/api/admin/partner-keys") public ResponseEntity<PartnerKeys.Issued> create(@AuthenticationPrincipal AuthUser actor,@Valid @RequestBody CreateKey request){return ResponseEntity.status(201).cacheControl(CacheControl.noStore()).body(keys.create(actor,request.label(),request.scopes()));}
 @PostMapping("/api/admin/partner-keys/{id}/rotate") public ResponseEntity<PartnerKeys.Issued> rotate(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID id){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(keys.rotate(actor,id));}
 @DeleteMapping("/api/admin/partner-keys/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void revoke(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID id){keys.revoke(actor,id);}
 @GetMapping("/api/partner/availability") public List<Reservations.Available> availability(@AuthenticationPrincipal PartnerPrincipal partner,@RequestParam OffsetDateTime startAt,@RequestParam OffsetDateTime endAt,@RequestParam int partySize){return reservations.availability(partner,reservations.range(startAt,endAt,null),partySize);}
 @PostMapping("/api/partner/reservations") @ResponseStatus(HttpStatus.CREATED) public Reservations.Hold hold(@AuthenticationPrincipal PartnerPrincipal partner,@Valid @RequestBody CreateHold request){return reservations.hold(partner,reservations.range(request.startAt(),null,request.durationMinutes()),request.partySize(),request.guestName(),request.guestPhone(),request.tableId());}
}
