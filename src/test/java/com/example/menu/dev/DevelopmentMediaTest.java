package com.example.menu.dev;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class DevelopmentMediaTest {
    @Test void preservesExistingMediaAndOnlyFillsMatchingDishes() throws Exception {
        try (var db = DriverManager.getConnection("jdbc:h2:mem:" + UUID.randomUUID());
             var sql = db.createStatement()) {
            sql.execute("create table dishes (id bigint primary key, name varchar, image_id uuid, video_url varchar)");
            sql.execute("create table stored_images (id uuid primary key, content_type varchar, content blob)");
            UUID original = UUID.randomUUID();
            sql.execute("insert into dishes values (1,'麻辣虾滑',null,' '), (2,'麻辣虾滑','" + original +
                    "','https://example.com/original'),(3,'其他菜',null,null)");
            for (int i = 0; i < 2; i++) DevelopmentMedia.apply(db, Path.of("tools/dev-media"));
            try (var rows = sql.executeQuery("select * from dishes order by id")) {
                assertTrue(rows.next());
                assertNotNull(rows.getObject("image_id"));
                assertTrue(rows.getString("video_url").matches("https://www\\.bilibili\\.com/video/BV\\w{10}/"));
                assertTrue(rows.next());
                assertEquals(original, rows.getObject("image_id"));
                assertEquals("https://example.com/original", rows.getString("video_url"));
                assertTrue(rows.next());
                assertNull(rows.getObject("image_id"));
                assertNull(rows.getString("video_url"));
            }
            try (var photos = sql.executeQuery("select * from stored_images")) {
                assertTrue(photos.next());
                assertEquals("image/jpeg", photos.getString("content_type"));
                assertNotNull(ImageIO.read(photos.getBinaryStream("content")));
                assertFalse(photos.next());
            }
        }
    }
}
