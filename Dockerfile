# 1. Build the frontend.
FROM node:24-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Build the backend, with the built frontend inside it.
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /app
COPY pom.xml ./
COPY src/main ./src/main
COPY --from=frontend /frontend/dist ./src/main/resources/static
# The tests need a database, so they run on GitHub and not here.
RUN mvn --batch-mode -DskipTests package

# 3. The final image has only Java and the app.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /app/target/gym-app-*.jar app.jar
# Do not run as root.
RUN useradd --system --no-create-home gym
USER gym
EXPOSE 8080
# The profiles are set here because the command line wins over SPRING_PROFILES_ACTIVE,
# so a wrong variable on the host can't switch on "dev".
ENTRYPOINT ["java", "-jar", "app.jar", "--spring.profiles.active=prod,openai"]
