# 🚀 Production VPS Server Deployment Guideline

This guide details the step-by-step setup required to deploy the **AI-Powered Catering Outreach Platform** onto a production Virtual Private Server (VPS) running **Ubuntu 22.04 LTS / 24.04 LTS**.

---

## 1. System Requirements & Prerequisites

### Recommended Specifications
* **CPU**: 2 vCPUs or higher (required for concurrent background discovery scraping and AI generation threads)
* **RAM**: 4 GB RAM minimum (Next.js production build compiler + Docker services require memory headroom)
* **OS**: Ubuntu 22.04 LTS (Clean installation)

### Core Packages Installation
Run the following commands on your server to update packages and install core dependencies:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ufw nginx certbot python3-certbot-nginx
```

### Docker & Docker Compose Installation
Install Docker Engine to run containerized services:

```bash
# Add Docker's official GPG key:
sudo apt-get update
sudo apt-get install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

# Add the repository to Apt sources:
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update

# Install Docker packages:
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin -y
```

---

## 2. Firewall Configuration (UFW)

Lock down the server to allow only secure, required traffic:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow http
sudo ufw allow https
sudo ufw enable
```

---

## 3. Clone & Structure Project

Clone the repository into `/var/www/catering-outreach`:

```bash
sudo mkdir -p /var/www/catering-outreach
sudo chown -R $USER:$USER /var/www/catering-outreach
git clone <repository-url> /var/www/catering-outreach
cd /var/www/catering-outreach
```

---

## 4. Production Environment Configuration

Create a secure production `.env` file in the `backend/` directory:

```bash
nano backend/.env
```

### Template for `backend/.env`
```ini
# Core Configuration
APP_NAME="Catering Outreach Platform"
APP_ENV="production"
DEBUG=false
API_V1_PREFIX="/api/v1"

# Generate a high-entropy secret using: openssl rand -hex 32
SECRET_KEY="your-secure-high-entropy-jwt-key"

# Database Configuration (Postgres Container)
DATABASE_URL="postgresql+asyncpg://postgres_admin:secure_db_password_here@db:5432/catering_outreach"

# Lead Provider Selection ('apify' or 'google')
LEAD_PROVIDER="apify"
APIFY_API_TOKEN="your-apify-api-token"
OPENAI_API_KEY="your-openai-api-key"

# Production CORS Lockdown (Replace with your server domains)
CORS_ORIGINS=["https://app.cateringoutreach.com", "https://api.cateringoutreach.com"]
```

---

## 5. Dockerized Service Orchestration

Ensure `docker-compose.yml` in the project root is configured for production settings:

```yaml
version: "3.8"

services:
  db:
    image: postgres:16-alpine
    container_name: outreach_postgres_db
    restart: always
    environment:
      POSTGRES_USER: postgres_admin
      POSTGRES_PASSWORD: secure_db_password_here
      POSTGRES_DB: catering_outreach
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "127.0.0.1:5432:5432" # Bind to local loopback for security

  backend:
    build: ./backend
    container_name: outreach_fastapi_backend
    restart: always
    environment:
      - DATABASE_URL=postgresql+asyncpg://postgres_admin:secure_db_password_here@db:5432/catering_outreach
      - SECRET_KEY=your-secure-high-entropy-jwt-key
      - APP_ENV=production
      - DEBUG=false
    depends_on:
      - db
    ports:
      - "127.0.0.1:8000:8000"

volumes:
  pgdata:
```

### Launch Containers
```bash
docker compose up -d --build
```

### Run Database Migrations
Run the Alembic migrations inside the active backend container:

```bash
docker compose exec backend alembic upgrade head
```

---

## 6. Frontend Production Compilation

Compile and optimize Next.js for production execution:

1. Install Node.js LTS:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm install -g pm2
   ```

2. Configure Frontend `.env.production`:
   ```bash
   cd /var/www/catering-outreach/frontend
   nano .env.production
   ```
   Add the API endpoint target:
   ```ini
   NEXT_PUBLIC_API_URL=https://api.cateringoutreach.com
   NODE_ENV=production
   ```

3. Build & Run via PM2:
   ```bash
   npm install
   npm run build
   pm2 start npm --name "outreach-frontend" -- start
   pm2 save
   pm2 startup
   ```

---

## 7. Nginx Reverse Proxy & SSL Setup

Configure Nginx to proxy Next.js (port 3000) and FastAPI (port 8000) under SSL:

Create Nginx server blocks:
```bash
sudo nano /etc/nginx/sites-available/catering-outreach
```

### Nginx Server Configuration
```nginx
# 1. API Route Proxy Server Block
server {
    server_name api.cateringoutreach.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# 2. Frontend Application Proxy Server Block
server {
    server_name app.cateringoutreach.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable configuration and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/catering-outreach /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### SSL Registration via Let's Encrypt
```bash
sudo certbot --nginx -d app.cateringoutreach.com -d api.cateringoutreach.com
```
Follow the interactive prompts to enable automatic HTTPS redirection.

---

## 8. Operational Security Guidelines

1. **Hide Developer Sandboxes**: Next.js automatically detects `NODE_ENV=production` inside PM2. This ensures that developer features (Sandbox tools, credentials autofill) are hidden from the login panel.
2. **Access Token Lifespans**: Ensure the JWT keys are kept secure. If keys are updated in the backend `.env`, restart the backend container:
   ```bash
   docker compose restart backend
   ```
3. **Database Backups**: Schedule automated database dumps using a cron job:
   ```bash
   crontab -e
   ```
   Add a daily dump rule:
   ```bash
   0 2 * * * docker exec outreach_postgres_db pg_dump -U postgres_admin catering_outreach > /var/backups/db_backup_$(date +\%F).sql
   ```
