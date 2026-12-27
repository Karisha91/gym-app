# Running the app on a server

One Docker image contains everything. Spring Boot serves the built frontend and the API from the same address.

## Environment variables

Real values never go into Git. If a required variable is missing, the app stops at startup and names it.

| Name | Required | What it is | Example |
|---|---|---|---|
| `DB_URL` | yes | Address of the PostgreSQL database. It must start with `jdbc:postgresql://`. | `jdbc:postgresql://db.example.com:5432/gym_db` |
| `DB_USER` | yes | Database user | `gym_user` |
| `DB_PASSWORD` | yes | Database password | `a-long-random-password` |
| `GOOGLE_CLIENT_ID` | yes | Client ID from the Google Cloud console | `1234-abc.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | yes | Client secret that belongs to that ID | `your-google-secret` |
| `OPENROUTER_API_KEY` | yes | Key for the AI explanations | `your-openrouter-key` |
| `OPENROUTER_MODEL` | no | AI model. The default is in `application.properties`. | `provider/model-name` |
| `PORT` | no | Port the app listens on. Many hosts set it themselves. The default is 8080. | `8080` |

Many hosts show the database address as `postgres://user:password@host:5432/name`.
Split it into the three `DB_` variables, and write the address as `jdbc:postgresql://host:5432/name`.

## Run the image on your own computer

1. Start the database: `docker compose up -d`
2. Build the image: `docker build -t gym-app .`
3. Create a file called `.env` in the project folder. Git and the Docker image ignore it. Don't put quotes around the values.

   ```
   DB_URL=jdbc:postgresql://host.docker.internal:5433/gym_db
   DB_USER=gym_user
   DB_PASSWORD=gym_password
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   OPENROUTER_API_KEY=
   ```

   `host.docker.internal` means "this computer", seen from inside the container (Docker Desktop).
4. Run it: `docker run --rm --name gym-app -p 8080:8080 --env-file .env gym-app`
5. Open <http://localhost:8080>. Stop the app with `Ctrl+C`, or with `docker stop gym-app`.

## Google sign-in

Add the return address to the OAuth client in the Google Cloud console, under "Authorized redirect URIs":

- on your own computer: `http://localhost:8080/login/oauth2/code/google`
- on a server: `https://<your-address>/login/oauth2/code/google`

## Good to know

- The image always starts with the profiles `prod` and `openai`. The `dev` profile switches off sign-in, so the app refuses to start if it is on.
- The host must handle HTTPS and send the `X-Forwarded-Proto` and `X-Forwarded-Host` headers, or keep the original `Host` header. The app trusts these headers, so it must only be reachable through the host's proxy.
- `/actuator/health` answers `{"status":"UP"}` with status 200, or `{"status":"DOWN"}` with status 503. It also checks the database.
- The database tables are created and updated at startup.
