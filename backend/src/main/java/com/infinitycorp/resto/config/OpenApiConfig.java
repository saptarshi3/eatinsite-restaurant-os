package com.infinitycorp.resto.config;
@org.springframework.context.annotation.Configuration
public class OpenApiConfig {
 @org.springframework.context.annotation.Bean
 org.springdoc.core.customizers.OpenApiCustomizer securityContracts(){return api->{
  if(api.getComponents()==null)api.setComponents(new io.swagger.v3.oas.models.Components());
  api.getComponents().addSecuritySchemes("guestSession",new io.swagger.v3.oas.models.security.SecurityScheme().type(io.swagger.v3.oas.models.security.SecurityScheme.Type.APIKEY).in(io.swagger.v3.oas.models.security.SecurityScheme.In.HEADER).name("X-Session-Token"));
  api.getComponents().addSecuritySchemes("paymentSignature",new io.swagger.v3.oas.models.security.SecurityScheme().type(io.swagger.v3.oas.models.security.SecurityScheme.Type.APIKEY).in(io.swagger.v3.oas.models.security.SecurityScheme.In.HEADER).name("X-Razorpay-Signature"));
  api.getComponents().addSecuritySchemes("partnerKey",new io.swagger.v3.oas.models.security.SecurityScheme().type(io.swagger.v3.oas.models.security.SecurityScheme.Type.APIKEY).in(io.swagger.v3.oas.models.security.SecurityScheme.In.HEADER).name("X-Partner-Key"));
  api.getComponents().addSecuritySchemes("refreshCookie",new io.swagger.v3.oas.models.security.SecurityScheme().type(io.swagger.v3.oas.models.security.SecurityScheme.Type.APIKEY).in(io.swagger.v3.oas.models.security.SecurityScheme.In.COOKIE).name("rt"));
  var registration=api.getComponents().getSchemas()==null?null:api.getComponents().getSchemas().get("StaffForm");
  if(registration!=null){registration.addProperty("document",new io.swagger.v3.oas.models.media.StringSchema().format("binary"));registration.addRequiredItem("document");}
  api.getPaths().forEach((path,item)->item.readOperations().forEach(operation->{
   if(path.equals("/api/auth/logout")){operation.setDescription("Trusted Origin required. Default all=false revokes the current refresh-cookie family even after access-token expiry. all=true additionally requires authenticated staff authority.");operation.setSecurity(java.util.List.of(new io.swagger.v3.oas.models.security.SecurityRequirement().addList("refreshCookie"),new io.swagger.v3.oas.models.security.SecurityRequirement().addList("staffBearer")));}
   else if(path.startsWith("/api/partner/")){operation.setSecurity(java.util.List.of(new io.swagger.v3.oas.models.security.SecurityRequirement().addList("partnerKey")));}
   else if(java.util.Set.of("/api/webhooks/payment","/api/webhooks/reservation-deposit").contains(path)){operation.addSecurityItem(new io.swagger.v3.oas.models.security.SecurityRequirement().addList("paymentSignature"));operation.setDescription("Provider HMAC over the exact raw request body. Never authenticate a payment from browser success.");}
   else if(path.startsWith("/api/session"))operation.addSecurityItem(new io.swagger.v3.oas.models.security.SecurityRequirement().addList("guestSession"));
   else if(path.startsWith("/api/") && !path.startsWith("/api/public/") && !path.startsWith("/api/staff/") && !java.util.Set.of("/api/auth/login","/api/auth/set-password","/api/auth/forgot-password","/api/auth/refresh").contains(path))operation.addSecurityItem(new io.swagger.v3.oas.models.security.SecurityRequirement().addList("staffBearer"));
   if(path.startsWith("/api/admin/"))operation.setDescription(path.equals("/api/admin/staff/invite")?"OWNER only; invite MANAGER or CASHIER through private activation delivery.":"OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped.");
   if(operation.getResponses()!=null)for(String code:java.util.List.of("400","401","403","404","409","429"))operation.getResponses().putIfAbsent(code,new io.swagger.v3.oas.models.responses.ApiResponse().description("ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable"));
  }));
 };}
}
