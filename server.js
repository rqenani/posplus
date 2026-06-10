const express = require('express');
const fs = require('fs/promises');
const fssync = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'storage.json');

app.use(express.json({ limit: '50mb' }));

async function ensureDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  if (!fssync.existsSync(DB_FILE)) {
    await fs.writeFile(DB_FILE, JSON.stringify({ storage: {}, updatedAt: new Date().toISOString() }, null, 2));
  }
}

async function readDb() {
  await ensureDb();
  const raw = await fs.readFile(DB_FILE, 'utf8');
  try {
    const db = JSON.parse(raw || '{}');
    db.storage ||= {};
    return db;
  } catch (err) {
    const backup = path.join(DATA_DIR, `storage-corrupt-${Date.now()}.json`);
    await fs.writeFile(backup, raw || '');
    return { storage: {}, updatedAt: new Date().toISOString(), recoveredFromCorruptFile: true };
  }
}

async function writeDb(db) {
  await ensureDb();
  db.updatedAt = new Date().toISOString();
  const tmp = `${DB_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, DB_FILE);
}

app.get('/api/health', async (_req, res) => {
  await ensureDb();
  res.json({ ok: true, dataDir: DATA_DIR, dbFile: DB_FILE });
});

app.get('/api/storage/:key', async (req, res) => {
  const db = await readDb();
  const key = req.params.key;
  if (!Object.prototype.hasOwnProperty.call(db.storage, key)) return res.status(404).json({ error: 'not_found' });
  res.json({ key, value: db.storage[key] });
});

app.put('/api/storage/:key', async (req, res) => {
  const key = req.params.key;
  if (!req.body || typeof req.body.value !== 'string') {
    return res.status(400).json({ error: 'value_must_be_string' });
  }
  const db = await readDb();
  db.storage[key] = req.body.value;
  await writeDb(db);
  res.json({ ok: true, key, updatedAt: db.updatedAt });
});

app.get('/api/backup', async (_req, res) => {
  const db = await readDb();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="pos-storage-backup-${new Date().toISOString().slice(0,10)}.json"`);
  res.send(JSON.stringify(db, null, 2));
});

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

ensureDb()
  .then(() => app.listen(PORT, () => console.log(`POS Pro running on :${PORT}; data: ${DB_FILE}`)))
  .catch(err => { console.error(err); process.exit(1); });
