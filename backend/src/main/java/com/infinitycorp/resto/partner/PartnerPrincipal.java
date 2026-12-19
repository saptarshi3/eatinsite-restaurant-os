package com.infinitycorp.resto.partner;
import java.util.*;
/** Verified integration identity. Contains no API credential or user-supplied tenant. */
public record PartnerPrincipal(UUID restaurantId,UUID partnerKeyId,Set<String> scopes){
 public PartnerPrincipal{scopes=Set.copyOf(scopes);}
 public void require(String scope){if(!scopes.contains(scope))throw com.infinitycorp.resto.common.AppException.forbidden("Partner scope required");}
}
