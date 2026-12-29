package com.codewalnut.auth;

import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LoginService {
    private static final Logger logger = LoggerFactory.getLogger(LoginService.class);
    private static final String INVALID_CREDENTIALS = "Invalid username or password";

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final TokenService tokens;

    public LoginService(UserRepository users, PasswordEncoder passwords, TokenService tokens) {
        this.users = users;
        this.passwords = passwords;
        this.tokens = tokens;
    }

    public LoginResponse login(LoginRequest request) {
        String username = request.username().trim();
        Optional<UserAccount> account = users.findById(username);
        if (account.isEmpty() || !passwords.matches(request.password(), account.get().passwordHash())) {
            logger.warn("Login rejected");
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_CREDENTIALS);
        }

        UserAccount authenticatedAccount = account.get();
        logger.info("Login accepted");
        return new LoginResponse(tokens.issue(authenticatedAccount), authenticatedAccount.role());
    }
}
