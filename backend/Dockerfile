FROM --platform=$BUILDPLATFORM maven:3.10.2-eclipse-temurin-25 AS build
WORKDIR /workspace

COPY backend/pom.xml ./pom.xml
RUN mvn -B -q dependency:go-offline

COPY backend/src ./src
RUN mvn -B package

FROM eclipse-temurin:25-jre-alpine-3.24
WORKDIR /app
RUN apk upgrade --no-cache
COPY --from=build --chown=10001:10001 /workspace/target/resourcetrack-api-0.1.0-SNAPSHOT.jar /app/resourcetrack-api.jar
USER 10001:10001
EXPOSE 10000
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60.0", "-jar", "/app/resourcetrack-api.jar"]
