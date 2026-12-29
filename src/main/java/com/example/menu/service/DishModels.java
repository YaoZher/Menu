package com.example.menu.service;

import com.example.menu.domain.Dish;
import com.example.menu.domain.SubmissionRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
public class DishModels {
    private final SubmissionRepository submissions;
    private final Map<String, String> urls = new HashMap<>();

    public DishModels(SubmissionRepository submissions, ObjectMapper mapper) throws IOException {
        this.submissions = submissions;
        try (var input = new ClassPathResource("dish-models.json").getInputStream()) {
            Map<String, String> catalog = mapper.readValue(input, new TypeReference<>() {});
            catalog.forEach((name, slug) -> {
                if (!slug.matches("[a-z0-9]+(?:-[a-z0-9]+)*")) {
                    throw new IllegalArgumentException("Invalid dish model: " + slug);
                }
                String url = "/assets/models/" + slug + ".glb";
                if (new ClassPathResource("static" + url).exists()) urls.put(name, url);
            });
        }
    }

    public Map<Long, String> forMenu(List<Dish> dishes) {
        if (dishes.isEmpty() || urls.isEmpty()) return Map.of();
        var result = new HashMap<Long, String>();
        // Bind to the first registered name of this dish, even after multiple approved edits.
        // IDs are scoped to this database, never hard-coded into the model catalog.
        var ids = dishes.stream().map(Dish::getId).toList();
        for (var previous : submissions.publishedRenames(ids, urls.keySet())) {
            result.putIfAbsent(previous.getDishId(), urls.get(previous.getName()));
        }
        for (Dish dish : dishes) {
            String url = urls.get(dish.getName().strip());
            if (url != null) result.putIfAbsent(dish.getId(), url);
        }
        return result;
    }
}
