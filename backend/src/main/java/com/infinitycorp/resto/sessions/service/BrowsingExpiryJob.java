package com.infinitycorp.resto.sessions.service;
@org.springframework.stereotype.Component
public class BrowsingExpiryJob {
 private final SessionService sessions;
 public BrowsingExpiryJob(SessionService sessions){this.sessions=sessions;}
 @org.springframework.scheduling.annotation.Scheduled(fixedDelay=60000)
 @net.javacrumbs.shedlock.spring.annotation.SchedulerLock(name="expireBrowsing",lockAtMostFor="PT50S",lockAtLeastFor="PT10S")
 public void run(){sessions.expire();}
}
