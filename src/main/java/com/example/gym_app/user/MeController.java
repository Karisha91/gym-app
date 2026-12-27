package com.example.gym_app.user;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
public class MeController {

    private final CurrentUser currentUser;
    private final UserRepository userRepository;
    private final AccountService accountService;

    public MeController(CurrentUser currentUser, UserRepository userRepository, AccountService accountService) {
        this.currentUser = currentUser;
        this.userRepository = userRepository;
        this.accountService = accountService;
    }

    @GetMapping
    public MeResponse me() {
        User user = userRepository.findById(currentUser.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again"));

        return new MeResponse(user.getEmail());
    }

    // Takes no user id on purpose: it can only delete the signed-in user.
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMe(HttpServletRequest request, HttpServletResponse response) {
        accountService.deleteCurrentUser();
        // Ends this request's session too, which also removes the cookie.
        new SecurityContextLogoutHandler().logout(request, response, null);
    }
}
