import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', '.data');
mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(join(dataDir, 'kiea.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS app_snapshots (
    id TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS document_texts (
    document_id TEXT PRIMARY KEY,
    text TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS audit_events (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    type TEXT NOT NULL,
    actor TEXT NOT NULL,
    created_at TEXT NOT NULL,
    payload TEXT NOT NULL
  );
`);

const insertState = db.prepare(`
  INSERT INTO app_snapshots (id, payload, updated_at)
  VALUES ('app-state', ?, ?)
  ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at
`);
const insertDocumentText = db.prepare(`
  INSERT INTO document_texts (document_id, text, updated_at)
  VALUES (?, ?, ?)
  ON CONFLICT(document_id) DO UPDATE SET text = excluded.text, updated_at = excluded.updated_at
`);
const insertAudit = db.prepare(`
  INSERT INTO audit_events (id, case_id, type, actor, created_at, payload)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET payload = excluded.payload
`);

const server = createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method === 'GET' && request.url === '/health') {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method !== 'POST') {
    sendJson(response, 404, { error: 'Not found' });
    return;
  }

  try {
    const body = await readJson(request);
    const now = new Date().toISOString();

    if (request.url === '/api/state') {
      insertState.run(JSON.stringify(body), now);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.url === '/api/document-text') {
      insertDocumentText.run(body.documentId, body.text, now);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.url === '/api/audit') {
      insertAudit.run(body.id, body.caseId, body.type, body.actor, body.createdAt, JSON.stringify(body));
      sendJson(response, 200, { ok: true });
      return;
    }

    sendJson(response, 404, { error: 'Not found' });
  } catch (error) {
    sendJson(response, 500, { error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

const port = Number(process.env.PORT || 4174);
server.listen(port, () => {
  console.log(`KIEA local backend listening on http://localhost:${port}`);
});

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let data = '';
    request.on('data', (chunk) => {
      data += chunk;
      if (data.length > 5_000_000) {
        reject(new Error('Request body too large'));
        request.destroy();
      }
    });
    request.on('end', () => resolve(data ? JSON.parse(data) : {}));
    request.on('error', reject);
  });
}
