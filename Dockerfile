FROM php:8.2-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        fonts-dejavu-core \
        fonts-liberation \
        libcurl4-openssl-dev \
        libreoffice-calc \
        libreoffice-impress \
        libreoffice-writer \
    && docker-php-ext-install curl \
    && sed -i 's/Listen 80/Listen 10000/' /etc/apache2/ports.conf \
    && sed -i 's/<VirtualHost \*:80>/<VirtualHost *:10000>/' /etc/apache2/sites-available/000-default.conf \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html
COPY . /var/www/html
COPY docker/php.ini /usr/local/etc/php/conf.d/convertify.ini

ENV CONVERTIFY_SOFFICE_PATH=/usr/bin/libreoffice
ENV PORT=10000

EXPOSE 10000
