import { Hono } from 'hono';
import { loadConfig, type RigConfig } from './config.js';
import { lane } from './lane.js';
import { readNight } from './digest/read.js';
import { readStatus } from './status.js';
import { readNight } from './digest/read.js';
import { sortRows } from './digest/sort.js';
import { Layout } from './views/layout.js';
import { DigestMissing, DigestPage } from './views/digest.js';
import { StatusBoard } from './views/status.js';

export function createApp(config: RigConfig = loadConfig()) {
  const app = new Hono();

  app.get('/health', (c) => c.json({ ok: true, lane: lane().id }));

  app.get('/api/digest/:night', (c) => {
    const night = c.req.param('night');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) return c.json({ error: 'not found' }, 404);
    const result = readNight(config.runsDir, night);
    if (!result.found) return c.json({ night, error: 'no run log' }, 404);
    return c.json({ night, rows: sortRows(result.rows), badLines: result.badLines });
  });

  app.get('/', (c) =>
    c.html(
      <Layout title="status" lane={lane()}>
        <StatusBoard status={readStatus(config)} />
      </Layout>,
    ),
  );

  app.get('/digest/:night', (c) => {
    const night = c.req.param('night');
    const missing = () =>
      c.html(
        <Layout title={`digest ${night}`} lane={lane()}>
          <DigestMissing night={night} />
        </Layout>,
        404,
      );
    if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) return missing();
    const result = readNight(config.runsDir, night);
    if (!result.found) return missing();
    return c.html(
      <Layout title={`digest ${night}`} lane={lane()}>
        <DigestPage night={night} rows={result.rows} badLines={result.badLines} />
      </Layout>,
    );
  });

  return app;
}
