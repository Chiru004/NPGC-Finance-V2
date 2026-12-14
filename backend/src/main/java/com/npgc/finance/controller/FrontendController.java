package com.npgc.finance.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class FrontendController {

    @GetMapping({
        "/",
        "/login",
        "/donations",
        "/donations/add",
        "/expenses",
        "/expenses/add",
        "/expenses/{id}/payment",
        "/expenses/{id}/history",
        "/reports",
        "/years",
        "/bank",
        "/qr",
        "/gallery",
        "/audit",
        "/emails",
        "/users"
    })
    public String forwardToFrontend() {

        return "forward:/index.html";
    }
}