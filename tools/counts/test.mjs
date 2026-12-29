import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('schema.sql', import.meta.url), 'utf8'));
const DB = {
  prepare: sql => ({bind: (...args) => () => db.prepare(sql).run(...args)}),
  batch: commands => commands.forEach(run => run())
};
async function post(data, origin = 'https://o3chords.com') {
  const body = JSON.stringify(data);
  const request = new Request('https://example.invalid/count', {
    method: 'POST', body, headers: {origin, 'Content-Length': String(body.length)}
  });
  request.cf = {country: 'ES'};
  return (await worker.fetch(request, {DB})).status;
}
const view = {page: '/', event: 'view', source: 'synthtopia.com', entry: true};
assert.equal(await post(view, 'https://example.org'), 400);
for (const bad of [{source:'user.example'}, {page:'/?private'}, {note:60}, {entry:1}])
  assert.equal(await post({...view, ...bad}), 400);
for (let i=0;i<2;i++) assert.equal(await post(view), 204);
for (const page of ['/o3chords/', '/zero-synth/', '/rpi-audio/', '/'])
  assert.equal(await post({event:'demo', page}), 204);
const rows = db.prepare('SELECT * FROM counts').all();
assert.equal(rows.length, 8);
assert.equal(rows.find(r => r.bucket === 'ES').total, 2);
assert.equal(rows.find(r => r.bucket === 'synthtopia.com').total, 2);
console.log('Collector validation and SQLite totals OK');
