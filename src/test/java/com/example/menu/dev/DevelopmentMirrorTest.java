package com.example.menu.dev;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.sql.DriverManager;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DevelopmentMirrorTest {
    @TempDir Path tmp;

    private Path snapshot(String label, int value) throws Exception {
        Path folder = Files.createDirectories(tmp.resolve("backups").resolve(label));
        try (var db = DriverManager.getConnection("jdbc:h2:file:" + folder.resolve("menu"), "sa", "");
             var stmt = db.createStatement()) {
            for (String table : List.of("dishes", "stored_images", "menu_orders", "submissions",
                    "shopping_entries", "shopping_ingredients", "dish_tags", "tag_categories")) {
                stmt.execute("create table " + table + "(id int primary key)");
                stmt.execute("insert into " + table + " values (" + value + ")");
            }
        }
        return folder.resolve("menu.mv.db");
    }

    @Test void refreshReplacesLocalWritesButNeverWritesToBackup() throws Exception {
        Path old = snapshot("old", 1);
        Files.setLastModifiedTime(old, FileTime.fromMillis(1000));
        Path latest = snapshot("new", 2);
        snapshot("nested/unrelated", 3);
        byte[] backup = Files.readAllBytes(latest);
        Path dev = Files.createDirectory(tmp.resolve("development"));
        for (int i = 0; i < 2; i++) {
            DevelopmentMirror.refresh(dev, tmp.resolve("backups"), db -> {
                try (var statement = db.createStatement();
                     var records = statement.executeQuery("select id from submissions")) {
                    assertTrue(records.next());
                    assertEquals(2, records.getInt(1));
                    assertFalse(records.next());
                    statement.execute("insert into submissions values(99)");
                }
            });
        }
        assertArrayEquals(backup, Files.readAllBytes(latest));
        assertTrue(Files.exists(dev.resolve("menu-dev.previous.mv.db")));
    }

    @Test void badChecksumOrFailedSupplementPreservesTestDatabase() throws Exception {
        Path backup = snapshot("one", 1);
        Path backups = tmp.resolve("backups");
        Path dev = Files.createDirectory(tmp.resolve("development"));
        Path current = Files.writeString(dev.resolve("menu-dev.mv.db"), "old");
        assertThrows(IOException.class, () -> DevelopmentMirror.refresh(dev, backups, db -> {
            throw new IOException("failed import");
        }));
        Files.writeString(backup.resolveSibling("confirmed.txt"), "wrong");
        assertThrows(IOException.class, () -> DevelopmentMirror.refresh(dev, backups, db -> fail()));
        assertEquals("old", Files.readString(current));
        assertThrows(IOException.class, () -> DevelopmentMirror.newest(tmp.resolve("db")));
    }
}
