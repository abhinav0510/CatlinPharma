// Takes the data of an installation that still runs on MySQL over to PostgreSQL. The MySQL database is only read.
//
// 1. Start the old version once, so that its MySQL tables are up to date. Then stop it: nothing may change during the copy.
// 2. Start the new version once on the empty PostgreSQL database, so that it creates its tables. Then stop it.
// 3. node scripts/mysql-to-postgres.mjs <mysql database> data.sql [options of the mysql program, e.g. -uroot -h127.0.0.1]
//      MYSQL_PWD holds the password, MYSQL the place of the mysql program if it is not in the PATH
// 4. psql "<address of the PostgreSQL database>" -f data.sql        REPLACES everything in the schema "pharma"
// The uploaded files are not in the database: copy them as well.
import { closeSync, openSync, readFileSync, writeSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const [, , database, output, ...options] = process.argv;
if (!database || !output) { console.error('usage: node scripts/mysql-to-postgres.mjs <mysql database> <output file> [mysql options]'); process.exit(1); }
const mysql = (query, stdout = 'pipe') => {
  const r = spawnSync(process.env.MYSQL || 'mysql', [...options, '-N', '-B', '-r', '--default-character-set=utf8mb4', '--max-allowed-packet=256M', '-e', query, database], { stdio: ['ignore', stdout, 'pipe'], maxBuffer: 1 << 28 });
  if (r.status !== 0) throw Error(r.error?.message || String(r.stderr));
  return stdout === 'pipe' ? String(r.stdout).split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')) : null;
};

// The tables of the new version, in an order in which every reference already exists
const schema = readFileSync(path.join(import.meta.dirname, '../server/src/main/resources/db/migration/V1__Schema.sql'), 'utf8');
const tables = [...schema.matchAll(/^CREATE TABLE (\w+) \(\n([\s\S]*?)\n\);/gm)].map(([, name, body]) => ({ name, columns: [...body.matchAll(/^ {2}(\w+) (bigint|integer|boolean|bytea|citext|text|date|varchar|numeric|timestamp)/gm)].map(([, c, type]) => [c, type]) }));
const present = new Set(mysql('SELECT CONCAT(table_name, ".", column_name) FROM information_schema.columns WHERE table_schema = DATABASE()').map(([c]) => c.toLowerCase()));

const file = openSync(output, 'w');
writeSync(file, `\\set ON_ERROR_STOP on\nSET client_encoding = 'UTF8';\nSET search_path TO pharma, public, extensions;\nBEGIN;\nTRUNCATE ${tables.map((t) => t.name).join(', ')};\n`);
for (const { name, columns } of tables) {
  const both = columns.filter(([c]) => present.has(`${name}.${c}`));
  if (!both.length) { console.log(`${name}: not in the old database, stays empty`); continue; }
  const missing = columns.filter((c) => !both.includes(c)).map(([c]) => c);
  if (missing.length) console.log(`${name}: ${missing.join(', ')} did not exist yet and get their standard values`);
  // Text format of COPY: tab between columns, \N for nothing, backslash before special characters
  const value = ([c, type]) => {
    const q = `\`${c}\``;
    const text = type === 'bytea' ? `CONCAT('\\\\\\\\x', HEX(${q}))` : type === 'boolean' ? `IF(${q}, 't', 'f')`
      : `REPLACE(REPLACE(REPLACE(REPLACE(CAST(${q} AS CHAR), '\\\\', '\\\\\\\\'), '\\t', '\\\\t'), '\\n', '\\\\n'), '\\r', '\\\\r')`;
    return `IFNULL(${text}, '\\\\N')`;
  };
  // A row may point to another one of the same table (areas, customers): those with the lower number first
  const order = columns[0][0] === 'id' ? ' ORDER BY id' : '';
  writeSync(file, `COPY ${name} (${both.map(([c]) => c).join(', ')}) FROM stdin;\n`);
  mysql(`SELECT ${both.map(value).join(', ')} FROM \`${name}\`${order}`, file);
  writeSync(file, '\\.\n');
  const [[count]] = mysql(`SELECT COUNT(*) FROM \`${name}\``);
  // The copy is refused unless every row arrived
  writeSync(file, `DO $$ BEGIN IF (SELECT COUNT(*) FROM ${name}) <> ${count} THEN RAISE EXCEPTION '${name}: % rows instead of ${count}', (SELECT COUNT(*) FROM ${name}); END IF; END $$;\n`);
  if (columns[0][0] === 'id') writeSync(file, `SELECT setval(pg_get_serial_sequence('${name}', 'id'), GREATEST((SELECT MAX(id) FROM ${name}), 1), (SELECT COUNT(*) FROM ${name}) > 0);\n`);
}
writeSync(file, 'COMMIT;\nANALYZE;\n');
closeSync(file);
console.log(`Done: ${output}. Load it with psql -f.`);
