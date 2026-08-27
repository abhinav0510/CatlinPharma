# Stage 1: Build the application
FROM maven:3.9.6-eclipse-temurin-17 AS builder
WORKDIR /app
COPY pom.xml .
COPY src ./src
# Build the application, skipping tests to speed up the process in production
RUN mvn clean package -DskipTests

# Stage 2: Run the application
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
# Copy the built JAR file from the builder stage
COPY --from=builder /app/target/*.jar app.jar

# Install curl for healthchecks and create directories for uploads and logs
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/* && \
    mkdir -p /app/uploads /var/log/app && \
    chmod -R 777 /app/uploads /var/log/app

# Expose the application port
EXPOSE 8080

# Run the application with the prod profile active
ENTRYPOINT ["java", "-jar", "-Dspring.profiles.active=prod", "app.jar"]
