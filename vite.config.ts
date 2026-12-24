import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/** The contact form is left out on purpose, so testing never sends a real email. */
const LOCAL_API_ROUTES = ['/api/chat', '/api/github'];

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const name of ['GROQ_API_KEY', 'GROQ_MODEL']) {
    if (env[name]) process.env[name] ??= env[name];
  }

  return {
    plugins: [
      react(),
      {
        name: 'api-dev-server',
        configureServer(server) {
          // Runs the same functions as the live site, so the preview behaves the same way.
          server.middlewares.use(async (req, res, next) => {
            const route = req.url?.split('?')[0] ?? '';
            if (!LOCAL_API_ROUTES.includes(route)) return next();

            let body = '';
            for await (const chunk of req) body += chunk;

            const response = Object.assign(res, {
              status(code: number) {
                res.statusCode = code;
                return response;
              },
              json(data: unknown) {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(data));
                return response;
              },
            });

            try {
              const { default: handler } = await server.ssrLoadModule(`${route}.ts`);
              await handler(Object.assign(req, { body }), response);
            } catch (error) {
              console.error(`${route} failed:`, error);
              response.status(500).json({ error: 'Backend error.' });
            }
          });
        },
      },
    ],
    assetsInclude: ['**/*.glb'],
  };
});