package com.example.menu;

import com.example.menu.dev.DevelopmentMirror;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class MenuApplication {
    public static void main(String[] args) throws Exception {
        DevelopmentMirror.prepare();
        SpringApplication.run(MenuApplication.class, args);
    }
}
