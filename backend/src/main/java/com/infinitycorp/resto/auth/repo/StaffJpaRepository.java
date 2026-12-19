package com.infinitycorp.resto.auth.repo;
import com.infinitycorp.resto.staff.domain.AppUser;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
/** Global identifiers are unique in the guide schema; tenant authority comes from the matched staff record. */
public interface StaffJpaRepository extends JpaRepository<AppUser,UUID> {
 @Lock(LockModeType.PESSIMISTIC_WRITE)
 @Query("select u from AppUser u where lower(u.email)=:identifier or u.phone=:identifier")
 Optional<AppUser> findForLogin(@Param("identifier") String identifier);
}
