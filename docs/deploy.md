# Deploying Sprint Raid

The production stack is the same Compose file as development, plus `docker-compose.prod.yml`. Caddy is
the only published service. It serves everything from one origin: `/api/*` and `/socket.io/*` go to the
server, and every other path goes to the web app.

## 1. Configure

Create a `.env` file in the repo root. It is git-ignored.

```bash
POSTGRES_PASSWORD=<output of: openssl rand -hex 32>   # hex only: / @ # + would break the database URL
WEB_ORIGIN=https://sprintraid.cglabs.dev      # the public URL people open
SITE_ADDRESS=sprintraid.cglabs.dev            # a domain on OCI, or :80 behind a tunnel
```

`POSTGRES_PASSWORD` only takes effect when the database volume is first created. To change it later,
change it inside Postgres too.

## 2a. Oracle Cloud Always Free (primary host)

1. Create an Ampere A1 VM: Ubuntu 24.04, 2 OCPU, 12 GB RAM, in the Mumbai or Hyderabad region.
2. Open ports 80 and 443:
   - In the VCN **security list**, add ingress rules for TCP 80 and 443 from 0.0.0.0/0.
   - On the VM itself:
     ```bash
     sudo iptables -I INPUT -p tcp -m multiport --dports 80,443 -j ACCEPT
     sudo netfilter-persistent save
     ```
3. Install Docker:
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   ```
   Then log out and back in.
4. Point the DNS record for `SITE_ADDRESS` at the VM's public IP.
5. Clone the repo into `/opt/sprint-raid`, add `.env`, and start the stack:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env up -d --build
   ```
   Caddy fetches the HTTPS certificate automatically on first start.

OCI may reclaim Always Free VMs that stay idle for 7 days. Keep the nightly backup running (below).

## 2b. Laptop + Cloudflare Tunnel (fallback)

1. In `.env`, set `SITE_ADDRESS=:80` and set `WEB_ORIGIN` to the tunnel URL.
2. Start the stack with the same `up` command as above.
3. Run the tunnel:
   ```bash
   cloudflared tunnel --url http://localhost:80
   ```
   A quick tunnel gets a new random `*.trycloudflare.com` URL on every run. Update `WEB_ORIGIN` and
   restart the server whenever it changes. A named tunnel on your own domain keeps the URL stable.

## 3. Demo data

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec server pnpm --filter @sprint-raid/server seed
```

This prints the facilitator link for the demo team.

## 4. Backups

`scripts/backup.sh` writes `backups/sprint_raid-<UTC time>.dump` and deletes dumps older than 7 days.
Run it every night from cron:

```cron
30 2 * * * cd /opt/sprint-raid && mkdir -p backups && ./scripts/backup.sh >> backups/backup.log 2>&1
```

To restore a dump into an empty database:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec -T db \
  pg_restore -U sr -d sprint_raid --clean --if-exists < backups/sprint_raid-<time>.dump
```

Uploading dumps to OCI Object Storage (20 GB free) comes later, once the OCI account exists.

## 5. Updating

Back up first, then pull and rebuild:

```bash
cd /opt/sprint-raid
./scripts/backup.sh
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env up -d --build
```

The server applies new database migrations when it starts. Live rooms are held in memory, so update
between meetings. Update the server before the Jira extension: a newer extension refuses to start a
meeting on a server that does not support picked stories.

## 6. Jira extension against the deployed site

1. Run `pnpm --filter @sprint-raid/extension build`.
2. Load `apps/extension/dist` as an unpacked extension.
3. Paste the facilitator link from the deployed setup page into the extension.
4. Chrome asks once for access to the deployed origin.

The extension stays read-only for Jira.
