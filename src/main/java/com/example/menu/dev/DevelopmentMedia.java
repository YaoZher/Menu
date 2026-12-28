package com.example.menu.dev;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Fill blank fields in the disposable, unpublished copy only. Preserve source revisions and metadata. */
final class DevelopmentMedia {
    private DevelopmentMedia() {}

    private static Map<String, String> read(Path file) throws IOException {
        return new ObjectMapper().readValue(file.toFile(), new TypeReference<>() {});
    }

    static void apply(Connection db, Path dir) throws Exception {
        Map<String, String> covers = read(dir.resolve("images.json"));
        Map<String, String> links = read(dir.resolve("videos.json"));
        Map<String, UUID> imported = new HashMap<>();
        int videoCount = 0;
        try (var query = db.createStatement();
             var rows = query.executeQuery("SELECT id, name, image_id, video_url FROM dishes");
             var image = db.prepareStatement("UPDATE dishes SET image_id = ? WHERE id = ? AND image_id IS NULL");
             var video = db.prepareStatement("UPDATE dishes SET video_url = ? WHERE id = ?")) {
            while (rows.next()) {
                long id = rows.getLong("id");
                String name = rows.getString("name").strip();
                if (rows.getObject("image_id") == null && covers.containsKey(name)) {
                    String filename = covers.get(name);
                    if (!imported.containsKey(filename)) imported.put(filename, store(db, dir, filename));
                    image.setObject(1, imported.get(filename));
                    image.setLong(2, id);
                    image.executeUpdate();
                }
                String current = rows.getString("video_url");
                if ((current == null || current.isBlank()) && links.containsKey(name)) {
                    String bv = links.get(name);
                    if (!bv.matches("BV[0-9A-Za-z]{10}")) throw new IOException("Invalid Bilibili ID for " + name);
                    video.setString(1, "https://www.bilibili.com/video/" + bv + "/");
                    video.setLong(2, id);
                    videoCount += video.executeUpdate();
                }
            }
        }
        System.out.printf("Development media: %d new images, %d new Bilibili links%n", imported.size(), videoCount);
    }

    private static UUID store(Connection db, Path dir, String name) throws Exception {
        if (!name.matches("[a-z0-9-]+\\.jpg")) throw new IOException("Invalid image filename");
        Path path = dir.resolve(name);
        if (Files.isSymbolicLink(path) || Files.size(path) > 5 * 1024 * 1024) throw new IOException("Invalid image " + name);
        byte[] bytes = Files.readAllBytes(path);
        if (bytes.length < 3 || bytes[0] != (byte) 0xff || bytes[1] != (byte) 0xd8
                || ImageIO.read(new ByteArrayInputStream(bytes)) == null) throw new IOException("Invalid JPEG " + name);
        UUID uuid = UUID.nameUUIDFromBytes(bytes);
        try (var insert = db.prepareStatement("INSERT INTO stored_images(id, content_type, content) VALUES (?, 'image/jpeg', ?)")) {
            insert.setObject(1, uuid);
            insert.setBytes(2, bytes);
            insert.executeUpdate();
        }
        return uuid;
    }
}
