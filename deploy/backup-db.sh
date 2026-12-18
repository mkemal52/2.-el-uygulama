#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  echo "Hata: Kok dizinde .env dosyasi bulunamadi."
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

BACKUP_DIR="$ROOT_DIR/backups"
mkdir -p "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%d_%H%M%S)"
CONTAINER_BAK="/var/opt/mssql/MakuPazarDB_${STAMP}.bak"
HOST_BAK="$BACKUP_DIR/MakuPazarDB_${STAMP}.bak"

echo "--> Veritabani yedegi aliniyor: $STAMP"
docker compose exec -T mssql /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b \
  -Q "BACKUP DATABASE [MakuPazarDB] TO DISK = N'${CONTAINER_BAK}' WITH FORMAT, INIT, COMPRESSION;"

MSSQL_CID="$(docker compose ps -q mssql)"
docker cp "${MSSQL_CID}:${CONTAINER_BAK}" "$HOST_BAK"
docker compose exec -T mssql rm -f "$CONTAINER_BAK"

gzip -f "$HOST_BAK"
find "$BACKUP_DIR" -type f -name "MakuPazarDB_*.bak.gz" -mtime +7 -delete

echo "Yedek kaydedildi: ${HOST_BAK}.gz"
