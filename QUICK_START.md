# Quick Start Guide

## Start the New Frontend (3 Commands)

```bash
# 1. Install the service
sudo cp "/opt/Tech5/T5-ABIS/Test-ABIS new feature/abis-frontend.service" /etc/systemd/system/ && \
sudo systemctl daemon-reload && \
sudo systemctl enable abis-frontend.service

# 2. Update nginx and reload
sudo cp /tmp/t5php_updated.conf /etc/nginx/sites-available/t5php.conf && \
sudo nginx -t && \
sudo systemctl reload nginx

# 3. Start the service
sudo systemctl start abis-frontend.service && \
sudo systemctl status abis-frontend.service
```

## Access Points

- **New Frontend**: https://103.38.173.74/
- **Old Frontend**: https://103.38.173.74/old/
- **New Database Viewer**: https://103.38.173.74/db_viewer.html
- **Old Database Viewer**: https://103.38.173.74/old/db_viewer.html

## Check Status

```bash
# Check if service is running
sudo systemctl status abis-frontend.service

# Check logs
tail -f "/opt/Tech5/T5-ABIS/Test-ABIS new feature/server.log"

# Check if port is listening
ss -tlnp | grep 5000
```

## Stop/Restart

```bash
# Stop
sudo systemctl stop abis-frontend.service

# Restart
sudo systemctl restart abis-frontend.service

# View logs
journalctl -u abis-frontend.service -f
```

Done!
