package com.fixkaro.dto.request;

import java.util.List;

public class UserRequests {

    public static class UpdateProfileRequest {
        private String name;
        private String phone;
        private String address;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
    }

    public static class UpdateSkillsRequest {
        private List<String> skills;

        public List<String> getSkills() { return skills; }
        public void setSkills(List<String> skills) { this.skills = skills; }
    }

    public static class KycUploadRequest {
        private List<KycDocumentItem> documents;

        public List<KycDocumentItem> getDocuments() { return documents; }
        public void setDocuments(List<KycDocumentItem> documents) { this.documents = documents; }

        public static class KycDocumentItem {
            private String type;
            private String url;

            public String getType() { return type; }
            public void setType(String type) { this.type = type; }
            public String getUrl() { return url; }
            public void setUrl(String url) { this.url = url; }
        }
    }

    public static class AdminUserStatusRequest {
        private Boolean isBlocked;

        public Boolean getIsBlocked() { return isBlocked; }
        public void setIsBlocked(Boolean isBlocked) { this.isBlocked = isBlocked; }
    }

    public static class AdminProviderStatusRequest {
        private String status;
        private String rejectionReason;

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getRejectionReason() { return rejectionReason; }
        public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    }

    public static class AvailabilityRequest {
        private Boolean available;

        public Boolean getAvailable() { return available; }
        public void setAvailable(Boolean available) { this.available = available; }
    }
}
