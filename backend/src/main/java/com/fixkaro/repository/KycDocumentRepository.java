package com.fixkaro.repository;

import com.fixkaro.entity.KycDocument;
import com.fixkaro.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KycDocumentRepository extends JpaRepository<KycDocument, Long> {
    List<KycDocument> findByProvider(User provider);
    List<KycDocument> findByProviderAndVerificationStatus(User provider, KycDocument.VerificationStatus status);
}
