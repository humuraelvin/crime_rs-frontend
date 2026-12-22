# Crime Reporting System (frontend)

Angular 17 + Tailwind CSS front end for a civic crime-reporting platform: citizens file and track complaints, police officers investigate assigned cases, and administrators manage officers, departments, users, reports and system settings.

## Live demo

**https://crime-reporting-system-ruby.vercel.app**

The hosted build runs in **demo mode**: the Spring Boot backend lives in a separate repository, so an `HttpInterceptor` (`src/app/core/demo/`) answers every API call from seeded data kept in your browser's `localStorage`. Nothing leaves your browser; use the "Reset demo data" link in the banner to start over.

Sign in with any email/password, or use the seeded accounts (password `demo1234`):

| Role | Email |
| --- | --- |
| Citizen | `citizen@demo.gov` |
| Police officer | `officer@demo.gov` |
| Administrator | `admin@demo.gov` |

Everything works end to end in demo mode: filing complaints with evidence uploads, status updates and comments, officer assignment, dashboards with charts, PDF report generation and system settings.

### Run locally

```bash
npm ci
npm start          # http://localhost:4200
npm run build      # production build -> dist/crime-reporting-frontend/browser
```

Demo mode is controlled by the `demoMode` flag in `src/environments/environment*.ts`. Set it to `false` and point `apiUrl` at a running backend to use the real HTTP code paths.

---

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.6.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
