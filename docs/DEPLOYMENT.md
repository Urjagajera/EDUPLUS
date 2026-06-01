# EDUPLUS Production Deployment Runbook

This guide outlines the complete operational procedures for deploying, securing, maintaining, and upgrading the EDUPLUS SaaS platform in production.

---

## 1. System Architecture

Traffic flows securely from DNS through a hardened Nginx proxy, terminating TLS before communicating internally across isolated Docker networks:

```mermaid
graph TD
    Client[Browser Client] -- HTTPS / WSS --> Proxy[Nginx Container: 80/443]
    Proxy -- Route / --> Static[Static Assets Directory]
    Proxy -- Route /api/v1/ --> Backend[FastAPI App: 4 Workers]
    Backend -- Private Link --> Redis[(Redis Container)]
    Backend -- Private Link --> DB[(PostgreSQL Container)]
    Certbot[Certbot Container] -- ACME Challenge --> Proxy
```

---

## 2. Prerequisites

Before launching the production stack on a VPS (Ubuntu/Debian recommended), ensure the following are installed and configured:

1. **Docker Engine & Compose V2**:
   ```bash
   docker --version && docker compose version
   ```
2. **DNS Mapping**:
   Configure `A` records mapping your domain (e.g., `eduplus.io` and `www.eduplus.io`) to the VPS public IP.

---

## 3. Step-by-Step Initial Bootstrap (Solving the SSL Chicken-and-Egg Problem)

Because Nginx is configured to terminate SSL using Let's Encrypt certificates, starting the stack directly via `make prod` will fail if those certificate files do not yet exist on disk. Follow this bootstrap workflow to resolve this:

### Step 3.1: Clone and Configure Environments
1. Clone the repository into your production directory.
2. Create and fill `/backend/.env` with your secure production parameters:
   ```env
   DATABASE_URL=postgresql+asyncpg://eduplus:SECURE_PG_PASSWORD@db:5432/eduplus_db
   SECRET_KEY=SECURE_GENERATED_32_CHAR_SECRET_KEY_HERE
   ENVIRONMENT=production
   ALLOWED_ORIGINS=["https://eduplus.io", "https://www.eduplus.io"]
   REDIS_URL=redis://redis:6379/0
   ```

### Step 3.2: Temporary Bootstrap Nginx Server for Certbot Challenge
1. Create a temporary Nginx bootstrap configuration (`/nginx/bootstrap.conf`) to serve port 80 only:
   ```nginx
   events {}
   http {
       server {
           listen 80;
           server_name eduplus.io www.eduplus.io;
           location /.well-known/acme-challenge/ {
               root /var/www/certbot;
           }
       }
   }
   ```
2. Run a temporary Nginx container using this configuration:
   ```bash
   docker run -d --name nginx_bootstrap -p 80:80 \
     -v $(pwd)/nginx/bootstrap.conf:/etc/nginx/nginx.conf:ro \
     -v certbot_var:/var/www/certbot nginx:stable-alpine
   ```

### Step 3.3: Request Let's Encrypt Certificates
1. Run Certbot manually to acquire your production SSL certificates:
   ```bash
   docker run --rm \
     -v certbot_etc:/etc/letsencrypt \
     -v certbot_var:/var/www/certbot \
     certbot/certbot certonly --webroot \
     --webroot-path=/var/www/certbot \
     --email admin@eduplus.io --agree-tos --no-eff-email \
     -d eduplus.io -d www.eduplus.io
   ```
2. Once the certificates are generated successfully, stop and remove the bootstrap container:
   ```bash
   docker stop nginx_bootstrap && docker rm nginx_bootstrap
   ```

### Step 3.4: Launch the Full Stack
1. Compile the React production build:
   ```bash
   cd frontend && npm install && npm run build && cd ..
   ```
2. Launch the hardened multi-service stack:
   ```bash
   make prod
   ```

---

## 4. Orchestration Commands (Makefile Shortcuts)

Use the root `Makefile` targets to manage the stack securely:

* **Launch dev mode (hot-reloads enabled)**:
  ```bash
  make dev
  ```
* **Launch prod mode (daemonized, isolated ports)**:
  ```bash
  make prod
  ```
* **Run Alembic schema migrations**:
  ```bash
  make migrate
  ```
* **View production logs**:
  ```bash
  make logs
  ```
* **Tear down running containers**:
  ```bash
  make down
  ```
* **Trigger ML pipeline model training**:
  ```bash
  make train-ml
  ```

---

## 5. Security Protocols & Operational Runbooks

### 5.1: Zero-Downtime JWT Secret Key Rotation
If a security breach occurs or a secret key expires, rotate it seamlessly without forcing all active student sessions to log out:

1. Generate a new 32-character key (`NEW_SECRET_KEY`).
2. Move the currently active `SECRET_KEY` into `PREVIOUS_SECRET_KEY`.
3. Set the new key under `SECRET_KEY`.
   ```env
   SECRET_KEY=NEW_SECRET_KEY_HERE
   PREVIOUS_SECRET_KEY=OLD_COMPROMISED_OR_EXPIRED_KEY_HERE
   ```
4. Reload the backend service:
   ```bash
   docker compose -f docker-compose.prod.yml restart backend
   ```
   * *Outcome*: Incoming requests with old JWTs remain validated by `PREVIOUS_SECRET_KEY`, while all new logins receive JWTs signed with `NEW_SECRET_KEY`.
5. After `7 days` (once all old refresh tokens expire), remove `PREVIOUS_SECRET_KEY` from the environment configuration.

### 5.2: Database Backups (`pg_dump`)
Implement a backup script running under a cron scheduler to save snapshots:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/eduplus"
BACKUP_FILE="${BACKUP_DIR}/db_backup_$(date +%F_%T).sql"
mkdir -p ${BACKUP_DIR}

# Execute dump inside container
docker exec eduplus_db_prod pg_dump -U eduplus eduplus_db > ${BACKUP_FILE}

# Retain only the last 30 days of snapshots
find ${BACKUP_DIR} -type f -mtime +30 -name "db_backup_*" -delete
```

#### Restoring a snapshot:
```bash
docker exec -i eduplus_db_prod psql -U eduplus -d eduplus_db < /path/to/backup/db_backup.sql
```

---

## 6. Monitoring & Health Status checks

Use uptime hooks to monitor container health and load-balancer status:

* **Liveness Endpoint** (`GET /health/live`): Returns 200 immediately to signify FastAPI is up.
* **Readiness Endpoint** (`GET /health/ready`): Returns 200 only if:
  1. Postgres connection is verified (`SELECT 1`).
  2. Redis connection is validated (`PING`).
  3. ML classifier model is loaded and ready in memory.
  * If any service fails, it returns `503 Service Unavailable` with details:
    ```json
    {
      "status": "error",
      "components": {
        "database": "connected",
        "redis": "disconnected",
        "ml_classifier": "loaded"
      }
    }
    ```
