package com.example.menu.service;

import com.example.menu.domain.DishRepository;
import com.example.menu.domain.StoredImage;
import com.example.menu.domain.StoredImageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;//IIOImage类是Java中用于表示图像的类，它封装了图像数据、缩略图和元数据等信息，常用于图像的读取和写入操作。
import javax.imageio.ImageIO;//ImageIO类是Java中用于处理图像的类，提供了读取、写入和操作图像的功能，支持多种图像格式，如PNG、JPEG等。
import javax.imageio.ImageReader;//ImageReader类是Java中用于读取图像的类，它提供了从输入源中读取图像数据的方法，并支持多种图像格式的读取。
import javax.imageio.ImageWriter;//ImageWriter类是Java中用于写入图像的类，它提供了将图像数据写入输出目标的方法，并支持多种图像格式的写入。
import javax.imageio.stream.MemoryCacheImageInputStream;//MemoryCacheImageInputStream类是Java中用于从内存缓存中读取图像数据的输入流，它可以将字节数组或其他输入源包装为图像输入流，以便进行图像处理和读取。
import javax.imageio.stream.MemoryCacheImageOutputStream;//MemoryCacheImageOutputStream类是Java中用于将图像数据写入内存缓存的输出流，它可以将图像数据写入字节数组或其他输出目标，以便进行图像处理和保存。
import java.awt.AlphaComposite;//AlphaComposite类用于在图形上下文中设置透明度和混合模式，以便在绘制图像时实现透明效果。
import java.awt.Graphics2D;//Graphics2D类是Java 2D API中的一个类，用于在图形上下文中进行高级绘图操作，如绘制形状、文本和图像。
import java.awt.image.BufferedImage;//BufferedImage类是Java中用于表示图像的类，它提供了对图像像素数据的访问和操作。
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.UUID;

@Service
public class ImageService {
    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private final StoredImageRepository images;
    private final DishRepository dishes;

    public ImageService(StoredImageRepository images, DishRepository dishes) {
        this.images = images;
        this.dishes = dishes;
    }

    @Transactional
    public UUID save(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("请选择需要上传的图片");
        if (file.getSize() > MAX_BYTES) throw ApiException.tooLarge("图片大小不能超过 5 MB");
        ImageContent sanitized = sanitize(file);
        UUID id = UUID.randomUUID();
        images.save(new StoredImage(id, sanitized.contentType(), sanitized.bytes()));
        return id;
    }

    private ImageContent sanitize(MultipartFile file) {
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(file.getBytes()))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw ApiException.badRequest("请选择有效的 PNG 或 JPEG 图片");
            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!format.equals("png") && !format.equals("jpeg") && !format.equals("jpg")) {
                    throw ApiException.badRequest("仅支持 PNG 或 JPEG 图片");
                }
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > 4096 || height > 4096 || (long) width * height > 16_000_000) {
                    throw ApiException.badRequest("图片宽高不能超过 4096 像素，且总像素不能超过 1600 万");
                }
                BufferedImage source = reader.read(0);
                if (source == null) throw ApiException.badRequest("图片无法读取，请重新选择");
                boolean png = format.equals("png");
                BufferedImage clean = new BufferedImage(width, height,
                        png ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
                Graphics2D graphics = clean.createGraphics();
                try {
                    // Copy PNG colors and alpha without compositing or premultiplication rounding.
                    if (png) graphics.setComposite(AlphaComposite.Src);
                    graphics.drawImage(source, 0, 0, null);
                }
                finally { graphics.dispose(); source.flush(); }
                try {
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    ImageWriter writer = ImageIO.getImageWritersByFormatName(png ? "png" : "jpeg").next();
                    try (var output = new MemoryCacheImageOutputStream(buffer)) {
                        writer.setOutput(output);
                        writer.write(null, new IIOImage(clean, null, null), writer.getDefaultWriteParam());
                        output.flush();
                    } finally { writer.dispose(); }
                    if (buffer.size() > MAX_BYTES) throw ApiException.tooLarge("图片处理后超过 5 MB，请压缩后重试");
                    return new ImageContent(buffer.toByteArray(), png ? "image/png" : "image/jpeg");
                } finally { clean.flush(); }
            } finally { reader.dispose(); }
        } catch (ApiException exception) {
            throw exception;
        } catch (IOException | RuntimeException exception) {
            throw ApiException.badRequest("图片无法读取，请上传有效的 PNG 或 JPEG 图片");
        }
    }

    @Transactional(readOnly = true)
    public ImageContent read(UUID id, boolean chef) {
        if (!chef && !dishes.existsByImageId(id)) throw ApiException.notFound("图片不存在");
        StoredImage image = images.findById(id).orElseThrow(() -> ApiException.notFound("图片不存在"));
        return new ImageContent(image.getContent(), image.getContentType());
    }

    public record ImageContent(byte[] bytes, String contentType) { }
}
