package com.gym.powergym.databasestructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

@Service
public class DatabaseSeedService {

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeedService(JdbcTemplate jdbcTemplate, PasswordEncoder passwordEncoder) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    public void seedDefaults() {
        seedMenus();
        seedRootUser();
        seedDefaultSettings();
        seedDefaultPlans();
        seedDefaultTrainers();
    }

    private void seedMenus() {
        record MenuDef(String code, String name, String path, String icon, int order, boolean rootOnly) {}

        List<MenuDef> menus = List.of(
                new MenuDef("DASHBOARD", "Dashboard", "/dashboard", "Dashboard", 1, false),
                new MenuDef("MEMBERS", "Members", "/members", "Group", 2, false),
                new MenuDef("ADD_MEMBER", "Add Member", "/members/add", "GroupAdd", 3, false),
                new MenuDef("PLANS", "Plans", "/plans", "Assignment", 4, false),
                new MenuDef("TRAINERS", "Trainers", "/trainers", "FitnessCenter", 5, false),
                new MenuDef("ATTENDANCE", "Attendance", "/attendance", "AccessTime", 6, false),
                new MenuDef("PAYMENTS", "Payments", "/payments", "Payments", 7, false),
                new MenuDef("REPORTS", "Reports", "/reports", "BarChart", 8, false),
                new MenuDef("SETTINGS", "Settings", "/settings", "Settings", 9, false),
                new MenuDef("USER_PERMISSIONS", "User Permissions", "/users", "AdminPanelSettings", 10, false)
        );

        for (MenuDef m : menus) {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM menus_master WHERE menu_code = ?",
                    Integer.class,
                    m.code()
            );
            if (count == null || count == 0) {
                jdbcTemplate.update(
                        "INSERT INTO menus_master (menu_code, menu_name, route_path, icon_name, display_order, is_root_only, status) VALUES (?, ?, ?, ?, ?, ?, 1)",
                        m.code(), m.name(), m.path(), m.icon(), m.order(), m.rootOnly()
                );
            }
        }
    }

    private void seedRootUser() {
        Integer rootCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users_master WHERE LOWER(user_name) = 'root'",
                Integer.class
        );
        if (rootCount == null || rootCount == 0) {
            Timestamp now = Timestamp.from(Instant.now());
            jdbcTemplate.update(
                    """
                    INSERT INTO users_master
                    (user_name, user_description, email, mobile, password, role, site_code, site_name, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    "root",
                    "Root Super Administrator",
                    "root@powergym.com",
                    "9999999999",
                    passwordEncoder.encode("Root@123"),
                    "ROOT",
                    "PG001",
                    "PowerGym Main Branch",
                    1,
                    "SYSTEM",
                    now
            );
            System.out.println("👑 [Seed] Default ROOT user created -> username: root / password: Root@123");
        }
    }

    private void seedDefaultSettings() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM gym_settings WHERE site_code = 'PG001'",
                Integer.class
        );
        if (count == null || count == 0) {
            jdbcTemplate.update(
                    """
                    INSERT INTO gym_settings (site_code, site_name, tagline, phone, email, address, currency_symbol, receipt_footer, modify_by, modify_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    "PG001",
                    "PowerGym Fitness Studio",
                    "Train Hard. Stay Strong.",
                    "9876543210",
                    "contact@powergym.com",
                    "Main Market Road, City Center",
                    "₹",
                    "Thank you for training with PowerGym! Membership fees are non-refundable.",
                    "SYSTEM",
                    Timestamp.from(Instant.now())
            );
        }
    }

    private void seedDefaultPlans() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM membership_plans", Integer.class);
        if (count == null || count == 0) {
            Timestamp now = Timestamp.from(Instant.now());
            Object[][] plans = {
                    {"MONTHLY", "Monthly Plan", 30, 1200.00, "1 Month full gym floor + cardio access"},
                    {"QUARTERLY", "Quarterly Plan", 90, 3200.00, "3 Months gym + cardio + basic diet guidance"},
                    {"HALF_YEARLY", "Half Yearly Plan", 180, 5800.00, "6 Months full access + body assessment"},
                    {"YEARLY", "Yearly Pro Plan", 365, 10500.00, "12 Months all-access + priority trainer support"}
            };
            for (Object[] p : plans) {
                jdbcTemplate.update(
                        """
                        INSERT INTO membership_plans (plan_code, plan_name, duration_days, price, description, site_code, status, prepared_by, prepared_dt)
                        VALUES (?, ?, ?, ?, ?, 'PG001', 'ACTIVE', 'SYSTEM', ?)
                        """,
                        p[0], p[1], p[2], p[3], p[4], now
                );
            }
        }
    }

    private void seedDefaultTrainers() {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM trainers", Integer.class);
        if (count == null || count == 0) {
            Timestamp now = Timestamp.from(Instant.now());
            jdbcTemplate.update(
                    """
                    INSERT INTO trainers (name, phone, email, gender, specialization, experience_years, salary, shift, site_code, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PG001', 'ACTIVE', 'SYSTEM', ?)
                    """,
                    "Rahul Sharma", "9876543210", "rahul@powergym.com", "M", "Strength & Hypertrophy", 5, 25000.00, "Morning (6 AM - 2 PM)", now
            );
            jdbcTemplate.update(
                    """
                    INSERT INTO trainers (name, phone, email, gender, specialization, experience_years, salary, shift, site_code, status, prepared_by, prepared_dt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PG001', 'ACTIVE', 'SYSTEM', ?)
                    """,
                    "Amit Kumar", "9876501234", "amit@powergym.com", "M", "HIIT & Fat Loss", 4, 22000.00, "Evening (2 PM - 10 PM)", now
            );
        }
    }
}
