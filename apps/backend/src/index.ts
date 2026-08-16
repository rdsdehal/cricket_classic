import Fastify from 'fastify';

const server = Fastify({ logger: true });

server.get('/health', async () => ({ status: 'ok', service: 'browser-cricket-backend' }));

server.listen({ port: 3000, host: '0.0.0.0' }).catch((error: unknown) => {
  server.log.error(error);
  process.exitCode = 1;
});
