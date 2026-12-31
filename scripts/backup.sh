#!/usr/bin/env bash
# Copies the database to BACKUP_DIR. docs/deployment.md explains the setup.
set -euo pipefail
umask 077
conf="${BACKUP_CONFIG:-$HOME/.config/bucket-together}"
# Sets BACKUP_DIR, BACKUP_ROOT, KEEP_DAYS, PG_BIN and the PG* connection settings.
set -a
. "$conf/backup.env"
set +a
export PGPASSFILE="$conf/pgpass" PGSSLMODE=verify-full PGSSLROOTCERT="$conf/supabase-ca.crt"
# An unmounted drive must stop the backup, not fill the local disk.
[ -d "$BACKUP_ROOT" ] || { echo "$BACKUP_ROOT is not available" >&2; exit 1; }
mkdir -p "$BACKUP_DIR"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

file="bucket-$(date +%F).dump"
"$PG_BIN/pg_dump" -n public --format=custom --no-owner --no-acl -f "$tmp/$file"
"$PG_BIN/pg_restore" --list "$tmp/$file" >"$tmp/contents"
grep -q 'TABLE DATA public items' "$tmp/contents"
cp "$tmp/$file" "$BACKUP_DIR/$file.part"
cmp "$tmp/$file" "$BACKUP_DIR/$file.part"
mv -f "$BACKUP_DIR/$file.part" "$BACKUP_DIR/$file"
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'bucket-????-??-??.dump' \
  -mtime "+$((KEEP_DAYS - 1))" -delete
echo "saved $file ($(stat -c %s "$BACKUP_DIR/$file") bytes)"
