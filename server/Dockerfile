# Stage 1: build. The tests run in the GitHub workflow, where a database exists.
FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B clean package -DskipTests

# Stage 2: run
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 app && mkdir -p /app/uploads /var/log/app
COPY --from=builder /app/target/*.jar app.jar
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080
# The volumes of earlier versions belong to root, so they are handed over at the start. The application itself runs without root rights.
ENTRYPOINT ["sh", "-c", "chown -R app /app/uploads /var/log/app && exec setpriv --reuid=app --regid=app --init-groups java -jar app.jar"]
