package com.fixkaro.repository;

import com.fixkaro.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRole(User.Role role);

    @Query("SELECT u FROM User u WHERE u.role = 'PROVIDER' AND u.available = true " +
           "AND u.active = true AND u.currentJobId IS NULL " +
           "AND u.providerStatus IN ('VERIFIED','EMERGENCY_ELIGIBLE')")
    List<User> findAvailableProviders();

    @Query("SELECT u FROM User u WHERE u.role = 'PROVIDER' AND u.available = true " +
           "AND u.active = true AND u.currentJobId IS NULL " +
           "AND u.emergencyEligible = true " +
           "AND u.providerStatus IN ('VERIFIED','EMERGENCY_ELIGIBLE') " +
           "AND FIND_IN_SET(:skill, REPLACE(u.skills, ', ', ',')) > 0")
    List<User> findEmergencyEligibleProvidersBySkill(@Param("skill") String skill);

    @Query("SELECT u FROM User u WHERE u.role = 'PROVIDER' AND u.available = true " +
           "AND u.active = true AND u.currentJobId IS NULL " +
           "AND u.providerStatus IN ('VERIFIED','EMERGENCY_ELIGIBLE') " +
           "AND FIND_IN_SET(:skill, REPLACE(u.skills, ', ', ',')) > 0")
    List<User> findAvailableProvidersBySkill(@Param("skill") String skill);

    Optional<User> findByResetToken(String resetToken);
}
