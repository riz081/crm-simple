#!/bin/sh
set -eu
mkdir -p storage/app/public storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs
if [ ! -s storage/app/.app-key ]; then
  php -r 'echo "base64:".base64_encode(random_bytes(32));' > storage/app/.app-key
  chmod 600 storage/app/.app-key
fi
export APP_KEY="${APP_KEY:-$(cat storage/app/.app-key)}"
sed -i "s|^APP_KEY=.*|APP_KEY=$APP_KEY|" .env
php artisan migrate --force --no-interaction
if [ ! -f storage/app/.seeded ]; then
  php artisan db:seed --force --no-interaction
  touch storage/app/.seeded
fi
php artisan storage:link --force --no-interaction
exec php artisan serve --host=0.0.0.0 --port=8000 --no-reload
