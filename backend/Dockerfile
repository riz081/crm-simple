FROM php:8.4-cli-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends git unzip libpq-dev libpng-dev libjpeg62-turbo-dev libwebp-dev libzip-dev libsqlite3-dev \
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install pdo_pgsql pdo_sqlite gd zip bcmath \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-interaction --prefer-dist --no-scripts --no-autoloader
COPY . .
RUN composer dump-autoload --optimize --no-interaction \
    && cp .env.example .env \
    && chmod +x docker-entrypoint.sh
COPY uploads.ini /usr/local/etc/php/conf.d/uploads.ini
EXPOSE 8000
ENTRYPOINT ["/app/docker-entrypoint.sh"]
