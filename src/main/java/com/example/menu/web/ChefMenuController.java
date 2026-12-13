package com.example.menu.web;

import com.example.menu.service.MenuService;
import com.example.menu.service.MenuViews.SubmissionView;
import com.example.menu.service.SubmissionCommand;
import java.security.Principal;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/chef/dishes")
public class ChefMenuController {
    private final MenuService menu;

    public ChefMenuController(MenuService menu) { this.menu = menu; }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SubmissionView save(
            @RequestParam(required = false) String operation,
            @RequestParam(required = false) String dishId,
            @RequestParam(required = false) String expectedVersion,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String videoUrl,
            @RequestParam(required = false) String notes,
            @RequestParam(required = false) String imageAction,
            @RequestParam(required = false) String tagIds,
            @RequestPart(required = false) MultipartFile image,
            Principal principal //Principal 对象表示当前经过身份验证的用户。
                                //它提供了有关用户身份的信息，例如用户名、角色和权限。
                                //在 Spring Security 中，Principal 通常用于获取当前登录用户的详细信息，以便在应用程序中进行访问控制和个性化处理。
        ) {
        return menu.saveAsChef(new SubmissionCommand(operation, dishId, expectedVersion, name,
                videoUrl, notes, imageAction, image, tagIds), principal.getName());
    }
}
