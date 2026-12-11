package com.example.menu.domain;

import com.fasterxml.jackson.core.JsonProcessingException;  // Jackson 是一个流行的 Java 库，用于处理 JSON 数据。
                                                            // 它提供了用于将 Java 对象序列化为 JSON 字符串以及将 JSON 字符串反序列化为 Java 对象的功能。
import com.fasterxml.jackson.core.type.TypeReference;       // TypeReference： Jackson 提供的一个类，用于在反序列化 JSON 数据时指定目标类型。
                                                            // 它允许你在运行时捕获泛型类型信息，从而正确地将 JSON 数据转换为复杂的 Java 类型（如 List<NoteLine>）。
import com.fasterxml.jackson.databind.ObjectMapper;         // ObjectMapper： Jackson 的核心类，用于执行 JSON 与 Java 对象之间的转换。
                                                            // 它提供了丰富的 API 来读取和写入 JSON 数据，并支持各种配置选项以满足不同的序列化和反序列化需求。
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.List;

@Converter // 注释：@Converter 表示该类是一个 JPA 属性转换器，
           // 用于将实体类的属性值转换为数据库列的值，反之亦然。
public class NoteLinesConverter implements AttributeConverter<List<NoteLine>, String> {
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final TypeReference<List<NoteLine>> TYPE = new TypeReference<>() { };

    @Override
    public String convertToDatabaseColumn(List<NoteLine> value) {
        if (value == null) return null;
        try { return MAPPER.writeValueAsString(value); }
        catch (JsonProcessingException exception) {
            throw new IllegalArgumentException("Cannot persist structured notes", exception);
        }
    }

    @Override
    public List<NoteLine> convertToEntityAttribute(String value) {
        // Null must stay null so an absent embedded submission snapshot stays absent.
        if (value == null) return null;
        try { return List.copyOf(MAPPER.readValue(value, TYPE)); }
        catch (JsonProcessingException exception) {
            throw new IllegalArgumentException("Cannot read structured notes", exception);
        }
    }
}
