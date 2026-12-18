#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  echo "Hata: Kok dizinde .env dosyasi bulunamadi. Once 'cp deploy/.env.example .env' calistirin."
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

if [[ -z "${MSSQL_SA_PASSWORD:-}" ]]; then
  echo "Hata: .env icinde MSSQL_SA_PASSWORD tanimli degil."
  exit 1
fi

SQLCMD="/opt/mssql-tools18/bin/sqlcmd"
INIT_MODE="${1:-}"

run_sql() {
  local db_name="$1"
  local file_path="$2"
  echo "--> Uygulanıyor ($db_name): $file_path"
  docker compose exec -T mssql "$SQLCMD" \
    -S localhost -U sa -P "$MSSQL_SA_PASSWORD" \
    -d "$db_name" -C -I -b -f 65001 < "$file_path"
}

if [[ "$INIT_MODE" == "--init" ]]; then
  echo "=== Ilk kurulum betikleri calistiriliyor ==="
  run_sql "master" "Database/Scripts/01_VeritabaniOlustur.sql"
  run_sql "MakuPazarDB" "Database/Scripts/02_BaslangicVerileri.sql"
  run_sql "MakuPazarDB" "Database/Scripts/04_SiparisOnayVePuanlama.sql"
  run_sql "MakuPazarDB" "Database/Scripts/05_TeklifKarsiTeklif.sql"
fi

echo "=== Migrasyonlar uygulaniyor ==="
for mig in Database/Migrations/*.sql; do
  run_sql "MakuPazarDB" "$mig"
done

echo "Tamamlandi: MakuPazarDB guncel."
