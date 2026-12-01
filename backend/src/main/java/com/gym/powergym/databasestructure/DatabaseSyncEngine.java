package com.gym.powergym.databasestructure;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.List;
import java.util.Map;

@Configuration
public class DatabaseSyncEngine {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private DatabaseSchema databaseSchema;

    @Autowired
    private DatabaseSeedService databaseSeedService;

    @EventListener(ApplicationReadyEvent.class)
    public void syncDatabaseSchema() {
        System.out.println("====================================================");
        System.out.println("🔄 [Auto-Init] Starting Database Schema Sync Engine...");
        System.out.println("====================================================");

        Map<String, List<DatabaseSchema.ColumnDefinition>> schemaMap = databaseSchema.getSchemaMaster();

        for (Map.Entry<String, List<DatabaseSchema.ColumnDefinition>> entry : schemaMap.entrySet()) {
            String tableName = entry.getKey().toLowerCase(); // CHANGED: PostgreSQL prefers lowercase names
            List<DatabaseSchema.ColumnDefinition> columns = entry.getValue();

            try {
                // CHANGED: Added TABLE_SCHEMA = 'public' filter for exact PostgreSQL match
                String checkTableSql = "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES " +
                        "WHERE TABLE_SCHEMA = 'public' AND TABLE_NAME = ?";
                Integer tableExists = jdbcTemplate.queryForObject(checkTableSql, Integer.class, tableName);

                if (tableExists == null || tableExists == 0) {
                    createFreshTable(tableName, columns);
                } else {
                    syncMissingColumns(tableName, columns);
                }

            } catch (Exception e) {
                System.err.println("❌ Error syncing table '" + tableName + "': " + e.getMessage());
            }
        }
        System.out.println("====================================================");
        System.out.println("✅ [Auto-Init] Database Schema Sync Process Completed!");
        System.out.println("====================================================");

        try {
            databaseSeedService.seedDefaults();
        } catch (Exception e) {
            System.err.println("❌ Error seeding default data: " + e.getMessage());
        }
    }

    private void createFreshTable(String tableName, List<DatabaseSchema.ColumnDefinition> columns) {
        System.out.println("📁 [New Table Found] '" + tableName + "' is missing in DB. Creating fresh...");

        StringBuilder createSql = new StringBuilder("CREATE TABLE ").append(tableName).append(" (");

        for (int i = 0; i < columns.size(); i++) {
            DatabaseSchema.ColumnDefinition col = columns.get(i);
            String columnName = col.getColumnName().toLowerCase(); // CHANGED: Column name forced to lowercase

            createSql.append("\n  ").append(columnName).append(" ")
                    .append(col.getDataTypeStr()).append(" ")
                    .append(col.getConstraints() != null ? col.getConstraints() : "");

            if (i < columns.size() - 1) {
                createSql.append(",");
            }
        }
        createSql.append("\n);");

        jdbcTemplate.execute(createSql.toString());
        System.out.println("🎯 Successfully Created Table: " + tableName);
    }

    private void syncMissingColumns(String tableName, List<DatabaseSchema.ColumnDefinition> columns) {
        for (DatabaseSchema.ColumnDefinition col : columns) {
            String columnName = col.getColumnName().toLowerCase(); // CHANGED: Column name forced to lowercase

            // CHANGED: Added TABLE_SCHEMA = 'public' for strict column scanning
            String checkColSql = "SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS " +
                    "WHERE TABLE_SCHEMA = 'public' AND TABLE_NAME = ? AND COLUMN_NAME = ?";
            Integer colExists = jdbcTemplate.queryForObject(checkColSql, Integer.class, tableName, columnName);

            if (colExists == null || colExists == 0) {
                System.out.println("➕ [New Column Detected] Adding '" + columnName + "' to '" + tableName + "'");

                String constraints = col.getConstraints() != null ? col.getConstraints() : "";

                // PostgreSQL standard ALTER syntax
                String alterSql = "ALTER TABLE " + tableName + " ADD COLUMN " + columnName + " " + col.getDataTypeStr() + " " + constraints;

                jdbcTemplate.execute(alterSql);
                System.out.println("🎯 Successfully Added Column: " + columnName);
            }
        }
    }
}