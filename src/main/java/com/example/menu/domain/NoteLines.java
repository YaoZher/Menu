package com.example.menu.domain;

import java.util.ArrayList;
import java.util.List;

public final class NoteLines {
    private NoteLines() { }

    public static List<NoteLine> parse(String notes) {          //将整段备注拆分出“配料”和“步骤”，返回一个解析过后的 List<NoteLine> 对象列表。
        if (notes == null || notes.isBlank()) return List.of(); //.isBlank() 方法用于检查字符串是否为空或仅包含空白字符（如空格、制表符、换行符等）。
                                                                // 如果 notes 为 null 或者是空白字符串，则返回一个空的不可变列表 List.of()。
                                                                //import org.springframework.util.StringUtils;
                                                                //
                                                                //if (!StringUtils.hasText(notes)) return List.of();
        List<NoteLine> result = new ArrayList<>();
        for (String rawLine : notes.split("\\R", -1)) {  //"\\R" 是一个正则表达式模式，表示匹配任何换行符，包括 \n、\r 和 \r\n。它用于将多行文本拆分为单独的行。
            String text = rawLine.strip();  //strip() 方法用于去除字符串开头和结尾的空白字符（包括空格、制表符、换行符等）。
                                            // 它返回一个新的字符串，其中不包含开头和结尾的空白字符。
            NoteLine.Type type = NoteLine.Type.NOTE;
            if (text.startsWith("•") || text.startsWith("·")) {
                type = NoteLine.Type.INGREDIENT;
                text = text.substring(1).strip();
            } else if (text.startsWith("//")) {
                type = NoteLine.Type.STEP;
                text = text.substring(2).strip();
            }
            if (!text.isEmpty()) result.add(new NoteLine(type, text));
        }
        return List.copyOf(result);
    }
}
