export const environment = {
  production: false,
  /**
   * Demo mode answers every API call inside the browser (see src/app/core/demo).
   * Set to false to talk to the real Spring Boot backend at `apiUrl`.
   */
  demoMode: true,
  apiUrl: 'http://localhost:8080/api/v1',
  googleAuthClientId: '953367299599-c4cj1t3urqmvbcmt4ve7qj9m429nsvqp.apps.googleusercontent.com'
};
