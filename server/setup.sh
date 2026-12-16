#!/usr/bin/env bash
# Sets up Dhoondo's partner server on a fresh Ubuntu VPS (22.04 or newer).
# Run as root:   sudo bash setup.sh api.dhoondo.pk
# The web address must already point to this server's IP address (an "A record" at your domain seller).
set -euo pipefail
DOMAIN="${1:?Give the web address, e.g. api.dhoondo.pk}"
PB_VERSION="0.39.4"
HERE="$(cd "$(dirname "$0")" && pwd)"

apt-get update -y
apt-get install -y unzip curl debian-keyring debian-archive-keyring apt-transport-https gnupg ufw

# PocketBase: the database, logins and photo storage, in one program.
id dhoondo >/dev/null 2>&1 || useradd --system --home /opt/dhoondo --shell /usr/sbin/nologin dhoondo
mkdir -p /opt/dhoondo
curl -fsSL -o /tmp/pb.zip "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip"
unzip -o -q /tmp/pb.zip pocketbase -d /opt/dhoondo
rm -rf /opt/dhoondo/pb_migrations /opt/dhoondo/pb_hooks
cp -r "$HERE/pb_migrations" "$HERE/pb_hooks" /opt/dhoondo/
chown -R dhoondo:dhoondo /opt/dhoondo

cat > /etc/systemd/system/dhoondo.service <<UNIT
[Unit]
Description=Dhoondo partner server (PocketBase)
After=network.target
[Service]
User=dhoondo
WorkingDirectory=/opt/dhoondo
ExecStart=/opt/dhoondo/pocketbase serve --http=127.0.0.1:8090 --origins=https://6nmgmpzj54-coder.github.io
Restart=always
LimitNOFILE=4096
[Install]
WantedBy=multi-user.target
UNIT

# Caddy: gives the server a secure https address (free certificate, renewed automatically).
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y && apt-get install -y caddy
fi
cat > /etc/caddy/Caddyfile <<CADDY
${DOMAIN} {
  request_body { max_size 10MB }
  reverse_proxy 127.0.0.1:8090
}
CADDY

# Daily backup of the database and photos, kept for 14 days.
cat > /etc/cron.daily/dhoondo-backup <<'BAK'
#!/bin/sh
mkdir -p /var/backups/dhoondo
tar -czf /var/backups/dhoondo/pb_data-$(date +%F).tgz -C /opt/dhoondo pb_data
find /var/backups/dhoondo -name 'pb_data-*.tgz' -mtime +14 -delete
BAK
chmod +x /etc/cron.daily/dhoondo-backup

ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
systemctl daemon-reload
systemctl enable --now dhoondo
systemctl restart caddy
sleep 3
echo
echo "Done. Next: make your admin login for the PocketBase dashboard:"
echo "  sudo -u dhoondo /opt/dhoondo/pocketbase superuser upsert YOUR-EMAIL A-STRONG-PASSWORD --dir=/opt/dhoondo/pb_data"
echo "Then open https://${DOMAIN}/_/ and log in."
