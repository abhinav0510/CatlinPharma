package com.pharmacms.backend.config;

import com.pharmacms.backend.controller.UserController;
import com.pharmacms.backend.entity.Role;
import com.pharmacms.backend.entity.User;
import com.pharmacms.backend.repository.UserRepository;
import org.springframework.boot.Banner;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.InputStreamReader;
import java.time.LocalDateTime;

/**
 * Terminal command: java -jar app.jar --create-super-admin
 * Starts only the database part of the application, so it can run next to a live server.
 * Not a @Configuration on purpose: the normal application must not pick it up.
 */
@EnableAutoConfiguration
@EntityScan("com.pharmacms.backend")
@EnableJpaRepositories(basePackageClasses = UserRepository.class)
public class SuperAdminCommand {
    public static final String FLAG = "--create-super-admin";

    private final Console console = System.console();
    private final BufferedReader in = new BufferedReader(new InputStreamReader(System.in));

    /** @return the exit code */
    public static int run() {
        try (ConfigurableApplicationContext context = new SpringApplicationBuilder(SuperAdminCommand.class)
                .web(WebApplicationType.NONE).bannerMode(Banner.Mode.OFF).logStartupInfo(false)
                .properties("logging.level.root=OFF").run("--logging.level.root=OFF", "--logging.file.name=")) {
            new SuperAdminCommand().ask(context.getBean(UserRepository.class));
            return 0;
        } catch (IllegalArgumentException | IOException e) {
            System.err.println("Not saved: " + e.getMessage());
            return 1;
        } catch (RuntimeException e) {
            Throwable cause = e;
            while (cause.getCause() != null) cause = cause.getCause();
            System.err.println("Could not open the database: " + cause.getMessage());
            return 1;
        }
    }

    private void ask(UserRepository users) throws IOException {
        System.out.println("\nCreate a super admin\n--------------------");
        String email = read("E-mail: ", false);
        UserController.checkEmail(email);
        User user = users.findByEmail(email).orElse(null);
        if (user == null) {
            user = new User();
            user.setEmail(email);
            String name = read("Full name: ", false);
            if (name.isEmpty()) throw new IllegalArgumentException("Name is required");
            user.setName(name);
        } else {
            System.out.println("This account already exists (" + user.getName() + ", " + user.getRole() + ").");
            if (!read("Make it a super admin and set a new password? (yes/no): ", false).equalsIgnoreCase("yes")) {
                throw new IllegalArgumentException("cancelled");
            }
        }
        String password = read("Password (at least 12 characters): ", true);
        if (password.length() < 12) throw new IllegalArgumentException("Password must be at least 12 characters");
        UserController.checkPassword(password);
        if (!password.equals(read("Repeat password: ", true))) throw new IllegalArgumentException("The two passwords are different");

        user.setPassword(new BCryptPasswordEncoder().encode(password));
        user.setRole(Role.ROLE_SUPER_ADMIN);
        user.setActive(true);
        user.setPasswordTemporary(false);
        if (user.getId() != null) user.setPasswordChangedAt(LocalDateTime.now()); // signs out older sessions
        users.save(user);
        System.out.println("\nDone. " + email + " can now sign in at /admin as super admin.");
    }

    private String read(String prompt, boolean secret) throws IOException {
        if (console != null) {
            if (secret) {
                char[] typed = console.readPassword("%s", prompt);
                if (typed == null) throw new IllegalArgumentException("cancelled");
                return new String(typed);
            }
            String line = console.readLine("%s", prompt);
            if (line == null) throw new IllegalArgumentException("cancelled");
            return line.trim();
        }
        // No terminal (input is piped in)
        System.out.print(prompt);
        String line = in.readLine();
        if (line == null) throw new IllegalArgumentException("no input");
        return secret ? line : line.trim();
    }
}
