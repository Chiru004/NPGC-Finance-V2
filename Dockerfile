# Stage 1 - Build React frontend
FROM node:24-alpine AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

RUN npm run build


# Stage 2 - Build Spring Boot backend
FROM maven:3.9-eclipse-temurin-21 AS backend-build

WORKDIR /app/backend

COPY backend/pom.xml ./

RUN mvn dependency:go-offline -B

COPY backend/src ./src

COPY --from=frontend-build /app/frontend/dist/ ./src/main/resources/static/

RUN mvn clean package -DskipTests -B


# Stage 3 - Production server
FROM eclipse-temurin:21-jre

WORKDIR /app

RUN groupadd --system npgc && \
    useradd --system --gid npgc npgc

COPY --from=backend-build /app/backend/target/*.jar /app/app.jar

USER npgc

ENV PORT=8080

EXPOSE 8080

ENTRYPOINT ["java", "-Xms64m", "-Xmx256m", "-XX:+UseSerialGC", "-jar", "/app/app.jar"]