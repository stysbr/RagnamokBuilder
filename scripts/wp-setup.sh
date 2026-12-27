#!/usr/bin/env bash
set -euo pipefail

echo "Waiting for WordPress files & MariaDB connection..."
for i in $(seq 1 30); do
  if docker compose exec -T wpcli test -f wp-config.php && docker compose exec -T wpcli wp db check >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

ADMIN_PASSWORD="${WP_ADMIN_PASSWORD:-$(openssl rand -base64 16 | tr -d '/+=')}"

docker compose exec -T wpcli wp core install \
  --url="http://localhost:8088" \
  --title="Ragnamok Dev" \
  --admin_user="admin" \
  --admin_password="${ADMIN_PASSWORD}" \
  --admin_email="admin@example.com" \
  --skip-email || true

docker compose exec -T wpcli wp theme activate ragnamok-builder
docker compose exec -T wpcli wp plugin install woocommerce --activate || true
docker compose exec -T wpcli wp rewrite structure '/%postname%/' --hard || true

echo "Ragnamok WordPress Lab ready at http://localhost:8088"
echo "Admin user: admin | Admin password: ${ADMIN_PASSWORD}"
