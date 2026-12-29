/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Supabase refuses UPDATE and DELETE without a WHERE on API connections. A direct SQL test does not catch that.
test('Every update and delete in the live order receiver has a WHERE', () => {
  const dir = path.resolve(__dirname, '../supabase/migrations');
  const latest = fs.readdirSync(dir).sort().map((name) => fs.readFileSync(path.join(dir, name), 'utf8'))
    .filter((sql) => /function public\.receive_squarespace_orders\(p_key/.test(sql) && /returns jsonb/.test(sql)).pop();
  const start = latest.indexOf('function public.receive_squarespace_orders');
  const body = latest.slice(start, latest.indexOf('end $$;', start));
  const statements = body.split(';').map((s) => s.trim()).filter((s) => /(^|\n)\s*(update|delete from) /.test(s));
  assert.ok(statements.length >= 3);
  for (const statement of statements) assert.match(statement, /\bwhere\b/, statement);
});
