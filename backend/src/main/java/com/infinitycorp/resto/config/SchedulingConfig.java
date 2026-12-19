package com.infinitycorp.resto.config;
@org.springframework.context.annotation.Configuration
@org.springframework.scheduling.annotation.EnableScheduling
@net.javacrumbs.shedlock.spring.annotation.EnableSchedulerLock(defaultLockAtMostFor="PT2M")
public class SchedulingConfig {
 @org.springframework.context.annotation.Bean
 net.javacrumbs.shedlock.core.LockProvider locks(org.springframework.data.redis.connection.RedisConnectionFactory connection){return new net.javacrumbs.shedlock.provider.redis.spring.RedisLockProvider(connection,"resto");}
}
