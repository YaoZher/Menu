package com.example.menu;

import com.example.menu.domain.ChangeOperation;
import com.example.menu.domain.DishSnapshot;
import com.example.menu.domain.Submission;
import com.example.menu.domain.SubmissionRepository;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:reviewpages;DB_CLOSE_DELAY=-1",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "app.chef.password=Test-password-2026!",
    "app.rate-limit.enabled=false"
})
@AutoConfigureMockMvc
@Transactional
class ReviewPaginationTest {
    private static final String PAGE = "/api/chef/submissions/page";
    @Autowired MockMvc mvc;
    @Autowired SubmissionRepository submissions;

    private long pending(String name) {
        // Identical timestamps exercise the ID tie-breaker on page boundaries.
        DishSnapshot dish = new DishSnapshot(name, null, null, "• 姜\n// 切丝");
        return submissions.save(new Submission(ChangeOperation.CREATE, null, null, null, dish, Instant.EPOCH)).getId();
    }

    private void decide(long id, String decision) throws Exception {
        mvc.perform(post("/api/chef/submissions/{id}/{decision}", id, decision)
                .with(user("chef").roles("CHEF")).with(csrf())).andExpect(status().isOk());
    }

    @Test void pagesAreChefOnlyWithBoundedParameters() throws Exception {
        mvc.perform(get(PAGE)).andExpect(status().isUnauthorized());
        mvc.perform(get(PAGE).with(user("visitor").roles("USER"))).andExpect(status().isForbidden());
        for (String query : new String[] { "status=UNKNOWN", "page=-1", "page=x", "size=0", "size=51" }) {
            mvc.perform(get(PAGE + "?" + query).with(user("chef").roles("CHEF"))).andExpect(status().isBadRequest());
        }
    }

    @Test void onlyRequestedRowsAreReturnedWithGlobalCountsAndStableOrdering() throws Exception {
        pending("凉菜");
        decide(pending("面条"), "approve");
        decide(pending("豆腐"), "reject");
        pending("番茄");
        mvc.perform(get(PAGE).param("size", "1").with(user("chef").roles("CHEF")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(1)).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].after.name").value("番茄"))
                .andExpect(jsonPath("$.items[0].after.noteLines[1].text").value("切丝"))
                .andExpect(jsonPath("$.counts.PENDING").value(2))
                .andExpect(jsonPath("$.counts.APPROVED").value(1))
                .andExpect(jsonPath("$.counts.REJECTED").value(1));
        mvc.perform(get(PAGE + "?page=1&size=1").with(user("chef").roles("CHEF")))
                .andExpect(jsonPath("$.items[0].after.name").value("凉菜"));
        mvc.perform(get(PAGE + "?status=ALL&page=1&size=2").with(user("chef").roles("CHEF")))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].after.name").value("面条"))
                .andExpect(jsonPath("$.items[1].after.name").value("凉菜"));
        for (String state : new String[] { "APPROVED", "REJECTED" }) {
            mvc.perform(get(PAGE).param("status", state).with(user("chef").roles("CHEF")))
                    .andExpect(jsonPath("$.items.length()").value(1))
                    .andExpect(jsonPath("$.items[0].status").value(state));
        }
        mvc.perform(get("/api/chef/submissions?status=ALL").with(user("chef").roles("CHEF")))
                .andExpect(jsonPath("$.length()").value(4));
    }

    @Test void decidingTheLastRowOfAPageFallsBackToTheLastAvailablePage() throws Exception {
        long oldest = pending("茄子");
        long newest = pending("青椒");
        decide(oldest, "reject");
        mvc.perform(get(PAGE + "?page=1&size=1").with(user("chef").roles("CHEF")))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.items[0].after.name").value("青椒"));
        decide(newest, "reject");
        mvc.perform(get(PAGE + "?page=999").with(user("chef").roles("CHEF")))
                .andExpect(jsonPath("$.page").value(0)).andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.counts.PENDING").value(0))
                .andExpect(jsonPath("$.counts.APPROVED").value(0))
                .andExpect(jsonPath("$.counts.REJECTED").value(2));
    }
}
