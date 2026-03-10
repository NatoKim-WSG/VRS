# New Frontend Installation Guide

This guide explains how to switch to the new ABIS frontend while keeping the old frontend as backup.

## What Was Done

1. **Database Viewer Updates Applied**
   - Updated `db_viewer.js` with improved delete functionality and cache-busting
   - Updated `db_api.php` with ABIS integration for complete system deletion
   - Both files now support deleting records from both ABIS and database in one operation

2. **Frontend Configuration**
   - New frontend location: `/opt/Tech5/T5-ABIS/Test-ABIS new feature/frontend`
   - Old frontend kept at: `/opt/Tech5/T5-ABIS/frontend` (backup)
   - Startup scripts created: `start_server.sh` and `stop_server.sh`

## Installation Steps

### Step 1: Update Nginx Configuration

Run these commands to update nginx:

```bash
# Backup current config
sudo cp /etc/nginx/sites-available/t5php.conf /etc/nginx/sites-available/t5php.conf.backup

# Update the config file
sudo nano /etc/nginx/sites-available/t5php.conf
```

Replace the content with the new configuration from `/tmp/t5php_updated.conf`:

```bash
sudo cp /tmp/t5php_updated.conf /etc/nginx/sites-available/t5php.conf
```

### Step 2: Test Nginx Configuration

```bash
sudo nginx -t
```

If the test is successful, reload nginx:

```bash
sudo systemctl reload nginx
```

### Step 3: Install and Start the New Frontend Service

**Option A: Using systemd service (recommended for production)**

```bash
# Copy service file
sudo cp "/opt/Tech5/T5-ABIS/Test-ABIS new feature/abis-frontend.service" /etc/systemd/system/

# Reload systemd
sudo systemctl daemon-reload

# Enable service to start on boot
sudo systemctl enable abis-frontend.service

# Start the service
sudo systemctl start abis-frontend.service

# Check status
sudo systemctl status abis-frontend.service
```

**Option B: Using startup script (for testing)**

```bash
cd "/opt/Tech5/T5-ABIS/Test-ABIS new feature"
./start_server.sh
```

To stop the server:
```bash
./stop_server.sh
```

### Step 4: Verify Installation

1. Check if Flask server is running:
   ```bash
   ps aux | grep python | grep server.py
   ```

2. Check if port 5000 is listening:
   ```bash
   netstat -tlnp | grep 5000
   # or
   ss -tlnp | grep 5000
   ```

3. Access the frontends:
   - **New frontend**: https://103.38.173.74/
   - **Old frontend (backup)**: https://103.38.173.74/old/
   - **Database viewer (new)**: https://103.38.173.74/db_viewer.html
   - **Database viewer (old)**: https://103.38.173.74/old/db_viewer.html

## Features of New Frontend

1. **No ADB Required**: The new frontend doesn't use Android Debug Bridge
2. **Different Flow**: Improved user workflow
3. **Database Viewer Integration**:
   - Delete records from ABIS and database in one operation
   - Improved error handling
   - Cache-busting for real-time updates

## Rollback Instructions

If you need to revert to the old frontend:

```bash
# Stop the new frontend service
sudo systemctl stop abis-frontend.service
sudo systemctl disable abis-frontend.service

# Restore old nginx config
sudo cp /etc/nginx/sites-available/t5php.conf.backup /etc/nginx/sites-available/t5php.conf

# Reload nginx
sudo nginx -t && sudo systemctl reload nginx
```

## Troubleshooting

### Server won't start
- Check logs: `tail -f "/opt/Tech5/T5-ABIS/Test-ABIS new feature/server.log"`
- Check if port 5000 is already in use: `netstat -tlnp | grep 5000`

### Cannot access new frontend
- Verify Flask server is running: `ps aux | grep python | grep server.py`
- Check nginx error logs: `sudo tail -f /var/log/nginx/error.log`
- Verify nginx config: `sudo nginx -t`

### Database viewer not working
- Check if PHP server is running on port 9001: `ps aux | grep php`
- Check database connection: `PGPASSWORD=tech123 psql -h localhost -U postgres -d abis -c "SELECT 1;"`
- Check ABIS service: `curl http://localhost:8080/T5CloudService/1.0/status`

## File Locations

- New frontend: `/opt/Tech5/T5-ABIS/Test-ABIS new feature/frontend/`
- Old frontend: `/opt/Tech5/T5-ABIS/frontend/`
- Nginx config: `/etc/nginx/sites-available/t5php.conf`
- Service file: `/etc/systemd/system/abis-frontend.service`
- Server logs: `/opt/Tech5/T5-ABIS/Test-ABIS new feature/server.log`
