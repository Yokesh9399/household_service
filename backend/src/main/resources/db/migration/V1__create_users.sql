CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('CUSTOMER','PROVIDER','ADMIN') NOT NULL DEFAULT 'CUSTOMER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    address VARCHAR(255),
    profile_picture VARCHAR(500),
    -- Provider-specific fields (null for customers/admins)
    provider_status ENUM('NEW','UNDER_OBSERVATION','VERIFIED','EMERGENCY_ELIGIBLE','SUSPENDED','REJECTED') NULL,
    skills TEXT NULL,
    is_available BOOLEAN NULL DEFAULT TRUE,
    average_rating DECIMAL(3,2) NULL DEFAULT 0.00,
    completed_jobs INT NULL DEFAULT 0,
    emergency_eligible BOOLEAN NULL DEFAULT FALSE,
    current_job_id BIGINT NULL,
    -- OTP fields
    otp_code VARCHAR(10) NULL,
    otp_expires_at DATETIME NULL,
    otp_attempts INT NOT NULL DEFAULT 0,
    reset_token VARCHAR(255) NULL,
    reset_token_expires_at DATETIME NULL,
    -- Audit
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role),
    INDEX idx_users_provider_status (provider_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
