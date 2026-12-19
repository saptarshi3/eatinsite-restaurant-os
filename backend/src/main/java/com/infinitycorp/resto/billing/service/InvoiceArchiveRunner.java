package com.infinitycorp.resto.billing.service;
@org.springframework.stereotype.Component
public class InvoiceArchiveRunner implements org.springframework.boot.ApplicationRunner {
 private final BillingService billing;public InvoiceArchiveRunner(BillingService billing){this.billing=billing;}
 public void run(org.springframework.boot.ApplicationArguments args){billing.archiveExisting();}
}
