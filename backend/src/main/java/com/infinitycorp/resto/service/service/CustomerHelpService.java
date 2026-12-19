package com.infinitycorp.resto.service.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.service.api.ServiceDtos.*;
import com.infinitycorp.resto.billing.service.BillingService;
@org.springframework.stereotype.Service
public class CustomerHelpService {
 private final ServiceRequestService requests;private final BillingService billing;
 public CustomerHelpService(ServiceRequestService requests,BillingService billing){this.requests=requests;this.billing=billing;}
 @org.springframework.transaction.annotation.Transactional
 public View create(GuestSession guest,Create request){
  if(request.type()==Type.BILL && "PAID".equals(billing.request(guest).status()))throw AppException.conflict("BILL_ALREADY_PAID","Bill has already been settled");
  return requests.create(guest,request.type(),request.message());
 }
}
