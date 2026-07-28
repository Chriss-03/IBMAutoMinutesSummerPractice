# AutoMinutes

AutoMinutes is a web application for creating meeting records, storing transcripts, generating AI meeting minutes, and tracking action items.

## Project Structure

- `backend/` - Java Spring Boot REST API with JPA/Hibernate persistence.
- `frontend/` - Angular web app for meeting creation, transcript editing, AI generation, result review, and action item updates.
- `backend/docker-compose.yml` - PostgreSQL service for the required relational database setup.

## Backend Profiles

The backend supports multiple local modes:

- Default mode uses a file-based H2 database so local data survives backend restarts.
- `postgres` profile uses PostgreSQL, matching the project requirement.
- `ollama` profile enables local LLM processing through Ollama's OpenAI-compatible API.

## Run With PostgreSQL

From the backend folder:

```bash
cd backend
docker compose up -d
SPRING_PROFILES_ACTIVE=postgres ./mvnw spring-boot:run
```

PostgreSQL defaults:

- database: `autominutes`
- user: `postgres`
- password: `postgres`
- port: `5432`

The API runs on:

```text
http://localhost:8080
```

Swagger UI:

```text
http://localhost:8080/swagger-ui.html
```

## Run With Local Ollama AI

Install/pull the configured model once:

```bash
ollama pull llama3.1:8b
```

Then from the backend folder:

```bash
cd backend
./run-ollama.sh
```

This starts the backend with the `ollama` profile and uses:

```text
http://localhost:11434/v1
```

## Run The Frontend

From the frontend folder:

```bash
cd frontend
npm install
npm run start
```

Open:

```text
http://localhost:4200
```

## Implemented Features

- Create, update, delete, search, sort, and filter meetings.
- Store meeting transcripts and attendees.
- Generate AI minutes from transcripts.
- Save summaries, discussion points, decisions, follow-up notes, and action items.
- Reprocess meetings while preserving previous AI result versions.
- Edit generated action items.
- Edit attendees from the frontend.
- Export generated minutes as a Markdown file.
- Centralized backend validation and error responses.
