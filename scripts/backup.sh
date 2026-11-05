#!/usr/bin/env bash
# Nightly Postgres backup: a custom-format dump in ./backups/, keeping 7 days.
# Cron example (2:30 every night):
#   30 2 * * * cd /opt/sprint-raid && mkdir -p backups && ./scripts/backup.sh >> backups/backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="backups/sprint_raid-${stamp}.dump"
compose=(docker compose -f docker-compose.yml -f docker-compose.prod.yml)
"${compose[@]}" exec -T db pg_dump -U sr -d sprint_raid -Fc > "${file}.part"
mv "${file}.part" "$file"
find backups -name 'sprint_raid-*.dump' -mtime +7 -delete
echo "Backup written: $file ($(du -h "$file" | cut -f1))"
