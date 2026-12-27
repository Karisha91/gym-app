# Frontend

The React app of the Gym Workout Generator. The [main README](../README.md) explains the project and how to run all of it.

Run these commands in this folder:

| Command | What it does |
|---|---|
| `npm ci` | Installs the packages |
| `npm run dev` | Starts the app on <http://localhost:5173>. It needs the backend on port 8080. |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code style |
| `npm run build` | Checks the types and builds the app into `dist` |
| `npm run generate-pwa-assets` | Makes the app icons again from `public/icon.svg` |

| Folder in `src` | What is in it |
|---|---|
| `api` | Calls to the backend, and their types |
| `auth` | Shows the welcome page or the app |
| `components` | Smaller parts, such as the exercise card |
| `hooks` | The rest timer |
| `onboarding` | The setup questions |
| `pages` | Full pages |
| `profile` | The choices for goal, days, time and equipment |
| `test` | Test setup |
