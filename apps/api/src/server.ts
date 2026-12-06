import Fastify from 'fastify';

const app = Fastify({ logger: true });

app.register(
  async (api) => {
    api.get('/health', async () => ({ status: 'ok' }));
  },
  { prefix: '/api' },
);

try {
  await app.listen({
    host: process.env.HOST ?? '127.0.0.1',
    port: Number(process.env.PORT ?? 3000),
  });
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
