package com.gym.powergym.databasestructure;

import org.springframework.stereotype.Component;
import java.util.*;

@Component
public class DatabaseSchema {

    public Map<String, List<ColumnDefinition>> getSchemaMaster() {
        Map<String, List<ColumnDefinition>> schemaMap = new LinkedHashMap<>();

        // ==========================================
        // 1. TABLE: users_master
        // ==========================================
        List<ColumnDefinition> userMastColumns = new ArrayList<>();
        // CHANGED: SQL Server ka IDENTITY(1,1) hata kar PostgreSQL ka SERIAL use kiya aur PRIMARY KEY constraints me dala
        userMastColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        userMastColumns.add(new ColumnDefinition("user_name", SqlDataType.VARCHAR.withLength(100), "NOT NULL UNIQUE"));
        userMastColumns.add(new ColumnDefinition("user_description", SqlDataType.VARCHAR.withLength(255), "NULL"));
        userMastColumns.add(new ColumnDefinition("email", SqlDataType.VARCHAR.withLength(100), "NULL"));
        userMastColumns.add(new ColumnDefinition("mobile", SqlDataType.VARCHAR.withLength(15), "NOT NULL"));
        userMastColumns.add(new ColumnDefinition("password", SqlDataType.VARCHAR.withLength(255), "NOT NULL"));
        userMastColumns.add(new ColumnDefinition("role", SqlDataType.VARCHAR.withLength(30), "NOT NULL"));
        userMastColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        userMastColumns.add(new ColumnDefinition("site_name", SqlDataType.VARCHAR.withLength(150), "NOT NULL"));
        // PG me integer ke default value ke liye single quotes '' lagana zaroori nahi hota, bas DEFAULT 0 kafi h
        userMastColumns.add(new ColumnDefinition("status", SqlDataType.INT, "DEFAULT 1"));

        userMastColumns.add(new ColumnDefinition("prepared_by", SqlDataType.VARCHAR.withLength(100), "NOT NULL"));
        userMastColumns.add(new ColumnDefinition("prepared_dt", SqlDataType.TIMESTAMP, "NOT NULL"));
        userMastColumns.add(new ColumnDefinition("modify_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        // CHANGED: DATETIME ko TIMESTAMP kiya kyunki PostgreSQL me DATETIME nahi hota
        userMastColumns.add(new ColumnDefinition("modify_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("users_master", userMastColumns);

        // ==========================================
        // 2. TABLE: menus_master
        // ==========================================
        List<ColumnDefinition> menuColumns = new ArrayList<>();
        menuColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        menuColumns.add(new ColumnDefinition("menu_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL UNIQUE"));
        menuColumns.add(new ColumnDefinition("menu_name", SqlDataType.VARCHAR.withLength(100), "NOT NULL"));
        menuColumns.add(new ColumnDefinition("route_path", SqlDataType.VARCHAR.withLength(150), "NOT NULL"));
        menuColumns.add(new ColumnDefinition("icon_name", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        menuColumns.add(new ColumnDefinition("display_order", SqlDataType.INT, "DEFAULT 0"));
        menuColumns.add(new ColumnDefinition("is_root_only", SqlDataType.BOOLEAN_BIT, "DEFAULT FALSE"));
        menuColumns.add(new ColumnDefinition("status", SqlDataType.INT, "DEFAULT 1"));
        schemaMap.put("menus_master", menuColumns);

        // ==========================================
        // 3. TABLE: user_menu_permissions
        // ==========================================
        List<ColumnDefinition> permColumns = new ArrayList<>();
        permColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        permColumns.add(new ColumnDefinition("user_id", SqlDataType.INT, "NOT NULL"));
        permColumns.add(new ColumnDefinition("menu_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        permColumns.add(new ColumnDefinition("can_view", SqlDataType.BOOLEAN_BIT, "DEFAULT TRUE"));
        permColumns.add(new ColumnDefinition("can_create", SqlDataType.BOOLEAN_BIT, "DEFAULT FALSE"));
        permColumns.add(new ColumnDefinition("can_edit", SqlDataType.BOOLEAN_BIT, "DEFAULT FALSE"));
        permColumns.add(new ColumnDefinition("can_delete", SqlDataType.BOOLEAN_BIT, "DEFAULT FALSE"));
        permColumns.add(new ColumnDefinition("granted_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        permColumns.add(new ColumnDefinition("granted_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("user_menu_permissions", permColumns);

        // ==========================================
        // 4. TABLE: membership_plans
        // ==========================================
        List<ColumnDefinition> planColumns = new ArrayList<>();
        planColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        planColumns.add(new ColumnDefinition("plan_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        planColumns.add(new ColumnDefinition("plan_name", SqlDataType.VARCHAR.withLength(100), "NOT NULL"));
        planColumns.add(new ColumnDefinition("duration_days", SqlDataType.INT, "NOT NULL"));
        planColumns.add(new ColumnDefinition("price", SqlDataType.DECIMAL, "NOT NULL"));
        planColumns.add(new ColumnDefinition("description", SqlDataType.VARCHAR_MAX, "NULL"));
        planColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        planColumns.add(new ColumnDefinition("status", SqlDataType.VARCHAR.withLength(20), "DEFAULT 'ACTIVE'"));
        planColumns.add(new ColumnDefinition("prepared_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        planColumns.add(new ColumnDefinition("prepared_dt", SqlDataType.TIMESTAMP, "NULL"));
        planColumns.add(new ColumnDefinition("modify_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        planColumns.add(new ColumnDefinition("modify_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("membership_plans", planColumns);

        // ==========================================
        // 5. TABLE: trainers
        // ==========================================
        List<ColumnDefinition> trainerColumns = new ArrayList<>();
        trainerColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        trainerColumns.add(new ColumnDefinition("name", SqlDataType.VARCHAR.withLength(100), "NOT NULL"));
        trainerColumns.add(new ColumnDefinition("phone", SqlDataType.VARCHAR.withLength(20), "NOT NULL"));
        trainerColumns.add(new ColumnDefinition("email", SqlDataType.VARCHAR.withLength(100), "NULL"));
        trainerColumns.add(new ColumnDefinition("gender", SqlDataType.VARCHAR.withLength(15), "NULL"));
        trainerColumns.add(new ColumnDefinition("specialization", SqlDataType.VARCHAR.withLength(150), "NULL"));
        trainerColumns.add(new ColumnDefinition("experience_years", SqlDataType.INT, "DEFAULT 0"));
        trainerColumns.add(new ColumnDefinition("salary", SqlDataType.DECIMAL, "DEFAULT 0"));
        trainerColumns.add(new ColumnDefinition("shift", SqlDataType.VARCHAR.withLength(50), "NULL"));
        trainerColumns.add(new ColumnDefinition("joining_date", SqlDataType.DATE, "NULL"));
        trainerColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        trainerColumns.add(new ColumnDefinition("status", SqlDataType.VARCHAR.withLength(20), "DEFAULT 'ACTIVE'"));
        trainerColumns.add(new ColumnDefinition("prepared_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        trainerColumns.add(new ColumnDefinition("prepared_dt", SqlDataType.TIMESTAMP, "NULL"));
        trainerColumns.add(new ColumnDefinition("modify_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        trainerColumns.add(new ColumnDefinition("modify_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("trainers", trainerColumns);

        // ==========================================
        // 6. TABLE: members
        // ==========================================
        List<ColumnDefinition> memberColumns = new ArrayList<>();
        memberColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        memberColumns.add(new ColumnDefinition("member_code", SqlDataType.VARCHAR.withLength(50), "NULL"));
        memberColumns.add(new ColumnDefinition("name", SqlDataType.VARCHAR.withLength(150), "NOT NULL"));
        memberColumns.add(new ColumnDefinition("first_name", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("last_name", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("phone", SqlDataType.VARCHAR.withLength(20), "NULL"));
        memberColumns.add(new ColumnDefinition("email", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("gender", SqlDataType.VARCHAR.withLength(15), "NULL"));
        memberColumns.add(new ColumnDefinition("dob", SqlDataType.DATE, "NULL"));
        memberColumns.add(new ColumnDefinition("joining_date", SqlDataType.DATE, "NULL"));
        memberColumns.add(new ColumnDefinition("plan_id", SqlDataType.INT, "NULL"));
        memberColumns.add(new ColumnDefinition("plan_name", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("plan_expiry_date", SqlDataType.DATE, "NULL"));
        memberColumns.add(new ColumnDefinition("trainer_id", SqlDataType.INT, "NULL"));
        memberColumns.add(new ColumnDefinition("trainer_name", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("height_cm", SqlDataType.VARCHAR.withLength(20), "NULL"));
        memberColumns.add(new ColumnDefinition("weight_kg", SqlDataType.VARCHAR.withLength(20), "NULL"));
        memberColumns.add(new ColumnDefinition("blood_group", SqlDataType.VARCHAR.withLength(10), "NULL"));
        memberColumns.add(new ColumnDefinition("emergency_name", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("emergency_mobile", SqlDataType.VARCHAR.withLength(20), "NULL"));
        memberColumns.add(new ColumnDefinition("address", SqlDataType.VARCHAR_MAX, "NULL"));
        memberColumns.add(new ColumnDefinition("city", SqlDataType.VARCHAR.withLength(80), "NULL"));
        memberColumns.add(new ColumnDefinition("state", SqlDataType.VARCHAR.withLength(80), "NULL"));
        memberColumns.add(new ColumnDefinition("pincode", SqlDataType.VARCHAR.withLength(15), "NULL"));
        memberColumns.add(new ColumnDefinition("total_fee", SqlDataType.DECIMAL, "DEFAULT 0"));
        memberColumns.add(new ColumnDefinition("paid_amount", SqlDataType.DECIMAL, "DEFAULT 0"));
        memberColumns.add(new ColumnDefinition("due_amount", SqlDataType.DECIMAL, "DEFAULT 0"));
        memberColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        memberColumns.add(new ColumnDefinition("status", SqlDataType.VARCHAR.withLength(20), "DEFAULT 'ACTIVE'"));
        memberColumns.add(new ColumnDefinition("prepared_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("prepared_dt", SqlDataType.TIMESTAMP, "NULL"));
        memberColumns.add(new ColumnDefinition("modify_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        memberColumns.add(new ColumnDefinition("modify_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("members", memberColumns);

        // ==========================================
        // 7. TABLE: payments
        // ==========================================
        List<ColumnDefinition> paymentColumns = new ArrayList<>();
        paymentColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        paymentColumns.add(new ColumnDefinition("receipt_no", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("member_id", SqlDataType.INT, "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("member_name", SqlDataType.VARCHAR.withLength(150), "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("member_phone", SqlDataType.VARCHAR.withLength(20), "NULL"));
        paymentColumns.add(new ColumnDefinition("plan_id", SqlDataType.INT, "NULL"));
        paymentColumns.add(new ColumnDefinition("plan_name", SqlDataType.VARCHAR.withLength(100), "NULL"));
        paymentColumns.add(new ColumnDefinition("payment_type", SqlDataType.VARCHAR.withLength(30), "DEFAULT 'NEW_MEMBERSHIP'"));
        paymentColumns.add(new ColumnDefinition("plan_amount", SqlDataType.DECIMAL, "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("discount_amount", SqlDataType.DECIMAL, "DEFAULT 0"));
        paymentColumns.add(new ColumnDefinition("paid_amount", SqlDataType.DECIMAL, "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("due_amount", SqlDataType.DECIMAL, "DEFAULT 0"));
        paymentColumns.add(new ColumnDefinition("payment_mode", SqlDataType.VARCHAR.withLength(30), "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("payment_date", SqlDataType.DATE, "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("valid_from", SqlDataType.DATE, "NULL"));
        paymentColumns.add(new ColumnDefinition("valid_to", SqlDataType.DATE, "NULL"));
        paymentColumns.add(new ColumnDefinition("remarks", SqlDataType.VARCHAR_MAX, "NULL"));
        paymentColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        paymentColumns.add(new ColumnDefinition("prepared_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        paymentColumns.add(new ColumnDefinition("prepared_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("payments", paymentColumns);

        // ==========================================
        // 8. TABLE: attendance
        // ==========================================
        List<ColumnDefinition> attendanceColumns = new ArrayList<>();
        attendanceColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        attendanceColumns.add(new ColumnDefinition("member_id", SqlDataType.INT, "NOT NULL"));
        attendanceColumns.add(new ColumnDefinition("member_code", SqlDataType.VARCHAR.withLength(50), "NULL"));
        attendanceColumns.add(new ColumnDefinition("member_name", SqlDataType.VARCHAR.withLength(150), "NOT NULL"));
        attendanceColumns.add(new ColumnDefinition("member_phone", SqlDataType.VARCHAR.withLength(20), "NULL"));
        attendanceColumns.add(new ColumnDefinition("attendance_date", SqlDataType.DATE, "NOT NULL"));
        attendanceColumns.add(new ColumnDefinition("check_in_time", SqlDataType.TIMESTAMP, "NOT NULL"));
        attendanceColumns.add(new ColumnDefinition("check_out_time", SqlDataType.TIMESTAMP, "NULL"));
        attendanceColumns.add(new ColumnDefinition("status", SqlDataType.VARCHAR.withLength(20), "DEFAULT 'CHECKED_IN'"));
        attendanceColumns.add(new ColumnDefinition("remarks", SqlDataType.VARCHAR.withLength(255), "NULL"));
        attendanceColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL"));
        attendanceColumns.add(new ColumnDefinition("marked_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        schemaMap.put("attendance", attendanceColumns);

        // ==========================================
        // 9. TABLE: gym_settings
        // ==========================================
        List<ColumnDefinition> settingsColumns = new ArrayList<>();
        settingsColumns.add(new ColumnDefinition("id", SqlDataType.SERIAL, "PRIMARY KEY"));
        settingsColumns.add(new ColumnDefinition("site_code", SqlDataType.VARCHAR.withLength(50), "NOT NULL UNIQUE"));
        settingsColumns.add(new ColumnDefinition("site_name", SqlDataType.VARCHAR.withLength(150), "NOT NULL"));
        settingsColumns.add(new ColumnDefinition("tagline", SqlDataType.VARCHAR.withLength(255), "NULL"));
        settingsColumns.add(new ColumnDefinition("phone", SqlDataType.VARCHAR.withLength(20), "NULL"));
        settingsColumns.add(new ColumnDefinition("email", SqlDataType.VARCHAR.withLength(100), "NULL"));
        settingsColumns.add(new ColumnDefinition("address", SqlDataType.VARCHAR_MAX, "NULL"));
        settingsColumns.add(new ColumnDefinition("gst_number", SqlDataType.VARCHAR.withLength(50), "NULL"));
        settingsColumns.add(new ColumnDefinition("currency_symbol", SqlDataType.VARCHAR.withLength(10), "DEFAULT '₹'"));
        settingsColumns.add(new ColumnDefinition("receipt_footer", SqlDataType.VARCHAR_MAX, "NULL"));
        settingsColumns.add(new ColumnDefinition("modify_by", SqlDataType.VARCHAR.withLength(100), "NULL"));
        settingsColumns.add(new ColumnDefinition("modify_dt", SqlDataType.TIMESTAMP, "NULL"));
        schemaMap.put("gym_settings", settingsColumns);

        return schemaMap;
    }

    // ==========================================
    // INNER STATIC CLASS (Har type ke liye compatible)
    // ==========================================
    public static class ColumnDefinition {
        private String columnName;
        private String dataTypeStr;
        private String constraints;

        public ColumnDefinition(String columnName, String dataTypeStr, String constraints) {
            this.columnName = columnName;
            this.dataTypeStr = dataTypeStr;
            this.constraints = constraints;
        }

        public ColumnDefinition(String columnName, SqlDataType dataType, String constraints) {
            this.columnName = columnName;
            this.dataTypeStr = dataType.getValue();
            this.constraints = constraints;
        }

        public String getColumnName() { return columnName; }
        public String getDataTypeStr() { return dataTypeStr; }
        public String getConstraints() { return constraints; }
    }
}