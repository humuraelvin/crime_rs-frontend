export const environment = {
  production: true,
  /**
   * The hosted demo has no backend: all data is served from the browser
   * (localStorage). Flip to false and point `apiUrl` at the Spring Boot API
   * to run against a real server.
   */
  demoMode: true,
  apiUrl: 'https://api.crime-reporting-system.invalid/api/v1',
  googleAuthClientId: '953367299599-c4cj1t3urqmvbcmt4ve7qj9m429nsvqp.apps.googleusercontent.com',
  facebookAppId: 'YOUR_FACEBOOK_APP_ID'
};
