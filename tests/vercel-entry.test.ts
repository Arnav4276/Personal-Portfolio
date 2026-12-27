import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import vercelHandler from '../api/index.ts';

test('Vercel entrypoint exports Express app and serves API endpoints cleanly', async () => {
  assert.equal(typeof vercelHandler, 'function');

  const server = http.createServer(vercelHandler);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string; service: string };
    assert.equal(health.status, 'ok');
    assert.equal(health.service, 'arnav-dynamic-portfolio');

    const portfolioRes = await fetch(`${baseUrl}/api/portfolio`);
    assert.equal(portfolioRes.status, 200);
    const portfolio = (await portfolioRes.json()) as {
      personal: { name: string };
      projects: unknown[];
      skills: unknown[];
    };
    assert.equal(portfolio.personal.name, 'Arnav Singh');
    assert.ok(portfolio.projects.length >= 8);
    assert.ok(portfolio.skills.length >= 15);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});
