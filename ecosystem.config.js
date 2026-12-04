module.exports = {
  apps: [
    {
      name: "social-frontend",
      script: "serve",
      cwd: "/home/oscar/ServicioSocial/front/socialService-Webservice",
      env: {
        PM2_SERVE_PATH: "./dist/servicesocial-WebSite/browser",
        PM2_SERVE_PORT: 4200,
        PM2_SERVE_SPA: "true",
        PM2_SERVE_HOMEPAGE: "/index.html"
      }
    }
  ]
};
