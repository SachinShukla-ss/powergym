package com.gym.powergym.databasestructure;

public enum SqlDataType {
    // 1. NUMERIC TYPES
    INT("INT"),
    BIGINT("BIGINT"),
    SMALLINT("SMALLINT"),
    // CHANGED: PostgreSQL me TINYINT nahi hota, uski jagah SMALLINT ya INT use hota h (Humne SMALLINT rakha h)
    TINYINT("SMALLINT"),
    FLOAT("DOUBLE PRECISION"), // PostgreSQL me standard float DOUBLE PRECISION hota hai
    REAL("REAL"),
    DECIMAL("DECIMAL(10,2)"),
    MONEY("MONEY"),

    // 2. CHARACTER & STRING TYPES
    VARCHAR("VARCHAR"),
    // CHANGED: PostgreSQL me alag se NVARCHAR nahi hota, VARCHAR hi Unicode/Hindi support karta hai
    NVARCHAR("VARCHAR"),
    CHAR("CHAR"),
    NCHAR("CHAR"),
    // CHANGED: PostgreSQL me VARCHAR(MAX) nahi chalta, uski jagah pure "TEXT" use hota hai
    VARCHAR_MAX("TEXT"),
    NVARCHAR_MAX("TEXT"),

    // 3. DATE & TIME TYPES
    DATE("DATE"),
    TIME("TIME"),
    // CHANGED: PostgreSQL me DATETIME nahi hota, TIMESTAMP use hota hai
    DATETIME("TIMESTAMP"),
    DATETIME2("TIMESTAMP"),
    SMALLDATETIME("TIMESTAMP"),
    TIMESTAMP("TIMESTAMP"),

    // 4. BINARY & SPECIAL TYPES
    // CHANGED: PostgreSQL me BIT ka matlab bit-string hota h, true/false ke liye BOOLEAN use hota h
    BOOLEAN_BIT("BOOLEAN"),
    BINARY("BYTEA"),          // CHANGED: PostgreSQL me binary data ke liye BYTEA datatype hota hai
    VARBINARY("BYTEA"),
    VARBINARY_MAX("BYTEA"),
    UUID("UUID"),             // CHANGED: SQL Server ka UNIQUEIDENTIFIER ab pure "UUID" ban gaya
    XML("XML"),

    // 5. IDENTITY / AUTO-INCREMENT (PostgreSQL SERIAL types)
    // CHANGED: SQL Server ka IDENTITY(1,1) hata kar PostgreSQL ka SERIAL lagaya
    SERIAL("SERIAL"),
    SERIAL_INT("SERIAL"),
    SERIAL_BIGINT("BIGSERIAL");

    private final String baseValue;

    SqlDataType(String baseValue) {
        this.baseValue = baseValue;
    }

    // Default bina length waale data types ke liye call hoga
    public String getValue() {
        return this.baseValue;
    }

    // Dynamic length generate karne ke liye method
    public String withLength(int length) {
        if (this == VARCHAR || this == NVARCHAR) {
            return "VARCHAR(" + length + ")";
        } else if (this == CHAR || this == NCHAR) {
            return "CHAR(" + length + ")";
        }
        // Note: PostgreSQL me BYTEA (Binary) ki koi length specify nahi karni padti, wo dynamic hota hai
        return this.baseValue;
    }
}