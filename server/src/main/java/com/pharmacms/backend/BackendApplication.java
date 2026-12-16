package com.pharmacms.backend;

import com.pharmacms.backend.config.SuperAdminCommand;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableAsync
public class BackendApplication {

	public static void main(String[] args) {
		if (java.util.Arrays.asList(args).contains(SuperAdminCommand.FLAG)) {
			System.exit(SuperAdminCommand.run());
		}
		SpringApplication.run(BackendApplication.class, args);
	}

}
