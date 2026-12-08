# n8n 1.x: más ligero, cabe en los 512 MB del plan gratis de Render
FROM n8nio/n8n:1.90.2
ENV N8N_PORT=5678 \
    PORT=5678 \
    N8N_PROTOCOL=https \
    GENERIC_TIMEZONE=America/Mexico_City \
    TZ=America/Mexico_City \
    N8N_RUNNERS_ENABLED=false \
    N8N_DIAGNOSTICS_ENABLED=false
COPY init-schema.js /home/node/init-schema.js
EXPOSE 5678
ENTRYPOINT ["tini", "--", "/bin/sh", "-c", "node /home/node/init-schema.js; exec /docker-entrypoint.sh"]
