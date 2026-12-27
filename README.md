# Gym Workout Generator

A web app for gym beginners. You answer four questions, and the app makes a full-body workout that fits your goal, time and equipment. You log your sets, and the app uses them to set the weights for later workouts.

**Status:** the app is not live yet. It runs on a local computer. The AI model for the explanations still has to be chosen (see [The AI part](#the-ai-part)).

<p>
  <img src="docs/images/welcome.png" width="200" alt="Welcome page with a Get started button">
  <img src="docs/images/setup.png" width="200" alt="Setup, step 4 of 4: choosing equipment">
  <img src="docs/images/workout.png" width="200" alt="Workout page showing the first exercise">
  <img src="docs/images/logging.png" width="200" alt="An exercise with two sets ticked and the rest timer running">
</p>

## What it does

- Asks for your goal, days per week, session length and equipment.
- Makes a workout with 4 to 8 exercise slots, chosen from 55 exercises.
- Shows sets, reps, a short reason and instructions for each exercise.
- Saves the weight and reps of each set you tick, and starts a 90-second rest timer.
- Adds 2.5 kg the next time you get an exercise, if you reached the top reps in every set.
- Uses Google sign-in. You can delete your account and all its data in the app.

## Tech

- **Backend:** Java 21, Spring Boot 4, Spring Security, JPA, Flyway, PostgreSQL 16
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, TanStack Query
- **AI:** OpenRouter
- **Checks:** JUnit, Vitest, GitHub Actions
- **Server setup:** one Docker image with the frontend and the backend

## How it is built

The frontend calls a REST API under `/api`. The backend makes the workouts and stores everything in PostgreSQL.

| Folder | What is in it |
|---|---|
| `src/main/java/com/example/gym_app/workout` | Workout rules, weight rules and set logging |
| `src/main/java/com/example/gym_app/ai` | The AI request, the check of its answer and the fallback |
| `src/main/java/com/example/gym_app/security` | Google sign-in and access rules |
| `src/main/resources/db/migration` | Database tables and the exercise list |
| `frontend/src` | The React app |

### Main decisions

- **Rules control the workout, not the AI.** Java code chooses the exercises, sets, reps and weights. The same rules can be tested without an AI.
- **The user's data stays with the user.** The backend always looks for a workout by its ID and its owner. A workout of another user gives a 404.
- **Sign-in sessions are in the database.** A server restart does not sign people out.

### The AI part

The AI writes only one sentence per exercise: why it fits. It gets the goal, the equipment and the chosen exercises. It never gets the email address, and it can't change the workout.

The backend checks every answer. There must be one sentence for each exercise, with at most 150 characters and no digits. If the answer fails the check, or the AI can't be reached, the app shows a fallback sentence: "Chosen to balance your workout."

**Right now, the default model no longer works.** It is no longer free, and OpenRouter answers with error 404. A new model still has to be chosen. Until then, the app shows the fallback sentence.

## Run it on your computer

You need Java 21, Node.js 24 and Docker. Ports 5433, 8080 and 5173 must be free. You don't need a Google or AI key.

1. Start the database from the main folder:

   ```
   docker compose up -d
   ```

2. Start the backend from the main folder.

   Windows (PowerShell):

   ```
   .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
   ```

   macOS or Linux:

   ```
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
   ```

3. Start the frontend in a second terminal:

   ```
   cd frontend
   npm ci
   npm run dev
   ```

4. Open <http://localhost:5173>.

> **Warning:** the `dev` profile switches off sign-in. Everyone who opens the app is the same test user, `dev@gym.local`. Use it only on a local computer, never on a server.

With this setup:

- The app opens on the setup questions, not on the welcome page, because the test user is always signed in.
- The "Sign out" button shows an error, because there is no sign-in to end.
- The AI is never called. Each exercise shows a fixed sample sentence instead.

To run the app with Google sign-in, or as a Docker image, see [docs/deployment.md](docs/deployment.md).

## Test it

The backend tests need the database from step 1. One test deletes data, so it has its own database. Create it once:

```
docker exec gym-app-db createdb -U gym_user gym_test
```

Then run the backend tests from the main folder (`.\mvnw.cmd test` on Windows):

```
./mvnw test
```

Run the frontend checks from the `frontend` folder:

```
npm test
npm run lint
npm run build
```

On Windows, open the folder with a capital drive letter (`C:\`, not `c:\`), or the frontend tests can fail.

GitHub runs the same checks on every pull request and on `main`.

## Known limits

- The app is not live yet, and the AI model is not chosen yet.
- It makes only full-body workouts for beginners.
- The number of days per week is saved, but it does not change the workout.
- You can get a new workout only 6 hours after the last one.
- You can't swap an exercise or see old workouts.
- Weights are only in kilograms, and always go up by 2.5 kg.
- If your equipment does not fit a slot, the workout has fewer exercises.
- You need an internet connection to load a workout and save sets.
