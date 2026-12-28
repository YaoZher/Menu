package com.example.menu.dev;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.sql.Connection;
import java.sql.DriverManager;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;

import static java.nio.file.LinkOption.NOFOLLOW_LINKS;
import static java.nio.file.StandardCopyOption.ATOMIC_MOVE;
import static java.nio.file.StandardCopyOption.REPLACE_EXISTING;

/** Runs before Spring opens H2. Only a staged copy is ever opened with JDBC. */
public final class DevelopmentMirror {
    private DevelopmentMirror() {}

    public static void prepare() throws Exception {
        if (!"1".equals(System.getenv("MENU_DEV_MODE"))) return;
        Path dev = Path.of("data", "development").toAbsolutePath().normalize();
        Path config = dev.resolve("mirror-source.txt");
        if (Files.notExists(config, NOFOLLOW_LINKS)) return;
        String expectedUrl = "jdbc:h2:file:" + dev.resolve("menu-dev").toString().replace('\\', '/')
                + ";DB_CLOSE_ON_EXIT=FALSE";
        if (!Files.isRegularFile(dev.resolve("enabled"), NOFOLLOW_LINKS)
                || !Files.isRegularFile(config, NOFOLLOW_LINKS)
                || !dev.toRealPath().equals(dev)
                || !expectedUrl.equals(System.getenv("SPRING_DATASOURCE_URL"))) {
            throw new IOException("Refusing to refresh outside the local development database");
        }
        Path backups = Path.of(Files.readString(config).strip());
        if (!backups.isAbsolute() || !backups.toRealPath().equals(backups.normalize())) {
            throw new IOException("Expected an absolute backup directory without links");
        }
        refresh(dev, backups, db -> DevelopmentMedia.apply(db, Path.of("tools", "dev-media")));
    }

    @FunctionalInterface
    interface Supplement { void apply(Connection db) throws Exception; }

    static void refresh(Path dev, Path backups, Supplement supplement) throws Exception {
        Path target = dev.resolve("menu-dev.mv.db");
        Path snapshot = newest(backups);
        Path stage = Files.createTempDirectory(dev, "refresh-");
        Path file = stage.resolve("copy.mv.db");
        try {
            Files.copy(snapshot, file);
            String hash = sha256(file);
            if (!hash.equals(sha256(snapshot))) throw new IOException("Snapshot changed while copying");
            for (String name : List.of("menu.mv.db.sha256", "confirmed.txt")) {
                Path check = snapshot.resolveSibling(name);
                if (Files.exists(check) && !hash.equalsIgnoreCase(Files.readString(check).strip().split("\\s+")[0])) {
                    throw new IOException("Snapshot checksum mismatch in " + check);
                }
            }
            String url = "jdbc:h2:file:" + stage.resolve("copy").toString().replace('\\', '/')
                    + ";IFEXISTS=TRUE;TRACE_LEVEL_FILE=0";
            try (Connection db = DriverManager.getConnection(url, "sa", "")) {
                db.setAutoCommit(false);
                try (var stmt = db.createStatement()) {
                    for (String table : List.of("dishes", "stored_images", "menu_orders", "submissions",
                            "shopping_entries", "shopping_ingredients", "dish_tags", "tag_categories")) {
                        try (var rows = stmt.executeQuery("SELECT COUNT(*) FROM " + table)) { rows.next(); }
                    }
                    supplement.apply(db);
                    db.commit();
                } catch (Exception e) {
                    db.rollback();
                    throw e;
                }
            }
            if (Files.exists(target, NOFOLLOW_LINKS)) {
                if (!Files.isRegularFile(target, NOFOLLOW_LINKS)) throw new IOException("Invalid test database");
                Path previous = stage.resolve("previous.mv.db");
                Files.copy(target, previous);
                Files.move(previous, dev.resolve("menu-dev.previous.mv.db"), ATOMIC_MOVE, REPLACE_EXISTING);
            }
            Files.move(file, target, ATOMIC_MOVE, REPLACE_EXISTING);
            System.out.println("Development mirror refreshed from " + snapshot + " (SHA-256 " + hash + ")");
        } finally {
            Files.deleteIfExists(file);
            Files.deleteIfExists(stage.resolve("previous.mv.db"));
            Files.deleteIfExists(stage);
        }
    }

    private record Backup(Path file, FileTime time) {}

    static Path newest(Path backups) throws IOException {
        // Only one level deep. Never pick a live sibling db or a nested historical/test copy.
        if (!"backups".equalsIgnoreCase(backups.getFileName().toString())) {
            throw new IOException("Expected the offline backups directory");
        }
        try (var dirs = Files.list(backups)) {
            Backup newest = null;
            var byTime = Comparator.comparing(Backup::time).thenComparing(b -> b.file().toString());
            for (Path dir : dirs.filter(p -> Files.isDirectory(p, NOFOLLOW_LINKS)).toList()) {
                Path file = dir.resolve("menu.mv.db");
                if (!Files.isRegularFile(file, NOFOLLOW_LINKS)) continue;
                Backup candidate = new Backup(file, Files.getLastModifiedTime(file));
                if (newest == null || byTime.compare(candidate, newest) > 0) newest = candidate;
            }
            if (newest == null) throw new IOException("No offline menu snapshot found under " + backups);
            return newest.file();
        }
    }

    private static String sha256(Path file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (var input = new DigestInputStream(Files.newInputStream(file), digest)) {
            input.transferTo(OutputStream.nullOutputStream());
        }
        return HexFormat.of().formatHex(digest.digest());
    }
}
