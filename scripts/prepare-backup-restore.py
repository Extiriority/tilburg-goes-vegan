"""Prepare D1 exports for restore into an EMPTY isolated database.

D1 may export data before the table referenced by a foreign key exists.
Create the complete schema first, then import data with deferred foreign keys.
Uses Python's SQLite parser; does not print SQL, credentials or signed URLs.
"""
import pathlib
import sqlite3
import sys

if len(sys.argv) != 3:
    raise SystemExit('Usage: python scripts/prepare-backup-restore.py INPUT.sql OUTPUT.sql')
source, target = map(pathlib.Path, sys.argv[1:])
if source.resolve() == target.resolve() or target.exists():
    raise SystemExit('Choose a new output file; original backup must be preserved.')
statements = []
pending = ''
for line in source.read_text(encoding='utf-8').splitlines(keepends=True):
    # complete_statement recognizes quoted semicolons and trigger bodies.
    pending += line
    if sqlite3.complete_statement(pending):
        statements.append(pending.strip())
        pending = ''
if pending.strip():
    raise SystemExit('Incomplete SQL export; restore was not prepared.')
schema, data = [], []
for statement in statements:
    upper = statement.lstrip().upper()
    if upper.startswith('PRAGMA '):
        continue
    if upper.startswith(('CREATE TABLE ', 'CREATE INDEX ', 'CREATE UNIQUE INDEX ', 'CREATE VIEW ', 'CREATE TRIGGER ')):
        schema.append(statement)
    elif upper.startswith('INSERT INTO '):
        data.append(statement)
    elif upper == 'DELETE FROM SQLITE_SEQUENCE;':
        # Empty restore target: its sequence table is already empty. Explicit
        # sqlite_sequence inserts later in the export preserve original values.
        continue
    else:
        raise SystemExit('Unexpected SQL statement; review backup without exposing its contents.')
target.write_text('PRAGMA defer_foreign_keys=ON;\n' + '\n'.join(schema + data) + '\n', encoding='utf-8')
print('Restore SQL prepared: complete schema before data. Original backup preserved.')
