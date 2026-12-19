package com.infinitycorp.resto.service.service;
@org.springframework.stereotype.Component
public class RequestEscalationJob {
 private final ServiceRequestService requests;
 public RequestEscalationJob(ServiceRequestService requests){this.requests=requests;}
 @org.springframework.scheduling.annotation.Scheduled(fixedDelay=15000)
 @net.javacrumbs.shedlock.spring.annotation.SchedulerLock(name="escalateRequests",lockAtMostFor="PT30S",lockAtLeastFor="PT5S")
 public void run(){requests.escalate();}
}
