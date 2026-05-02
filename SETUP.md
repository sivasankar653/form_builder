# Setup & Installation Guide

## System Requirements

### Server Requirements
- **Operating System**: Linux, macOS, Windows
- **Web Server**: Apache 2.4+, Nginx 1.18+
- **PHP Version**: 7.4 or higher
- **PHP Extensions**:
  - curl (for API calls)
  - json (standard library)
  - openssl (for HTTPS)
- **Storage**: Minimum 50MB for application files

### Client Requirements
- **Browsers**:
  - Chrome/Edge 90+
  - Firefox 88+
  - Safari 14+
- **RAM**: Minimum 512MB
- **JavaScript**: Must be enabled
- **Cookies**: Must be enabled (for session management)

### Network Requirements
- **Internet Connection**: Required for AI API calls
- **Firewall**: Ports 80/443 open for HTTPS
- **DNS**: Working DNS resolution

---

## Installation Methods

### Method 1: XAMPP (Windows/macOS/Linux)

#### Step 1: Download XAMPP
```bash
# Visit https://www.apachefriends.org/
# Download version 7.4+ or 8.0+
```

#### Step 2: Install XAMPP
```bash
# Windows: Run installer, install to C:\xampp
# macOS: Drag app to Applications folder
# Linux: Extract archive to home directory
```

#### Step 3: Extract Application
```bash
# Navigate to XAMPP htdocs directory
cd C:\xampp\htdocs  # Windows
cd /Applications/XAMPP/htdocs  # macOS
cd ~/xampp/htdocs  # Linux

# Extract form builder
# Or clone from Git:
git clone https://github.com/yourusername/form-builder.git form_builder
cd form_builder
```

#### Step 4: Start XAMPP
```bash
# Windows: Click "Start" buttons for Apache and MySQL
# macOS/Linux: 
sudo /Applications/XAMPP/xamppfiles/xampp start  # macOS
sudo ~/xampp/xampp start  # Linux
```

#### Step 5: Access Application
```
http://localhost/form_builder/
```

---

### Method 2: Docker (Recommended for Production)

#### Step 1: Create Dockerfile
```dockerfile
FROM php:8.1-apache

# Enable mod_rewrite
RUN a2enmod rewrite

# Install required PHP extensions
RUN docker-php-ext-install curl json

# Copy application
COPY . /var/www/html/form_builder

# Set permissions
RUN chown -R www-data:www-data /var/www/html/form_builder

EXPOSE 80

CMD ["apache2-foreground"]
```

#### Step 2: Create docker-compose.yml
```yaml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "80:80"
    volumes:
      - ./:/var/www/html/form_builder
    environment:
      - UPLOAD_LIMIT=100M
      - MAX_EXECUTION_TIME=300
    restart: unless-stopped
```

#### Step 3: Deploy
```bash
# Build and start
docker-compose up -d

# Access application
# http://localhost/form_builder
```

---

### Method 3: Shared Hosting (cPanel/Plesk)

#### Step 1: Download Files
```bash
# Download ZIP from GitHub
# Extract locally
```

#### Step 2: Upload via FTP/SFTP
```bash
# Use FileZilla or similar FTP client
# Connect to your hosting
# Upload to: public_html/ or www/ directory
```

#### Step 3: Set File Permissions
```bash
# Via FTP: Set permissions to 644 for files, 755 for directories
# Via SSH:
chmod -R 755 form_builder/
chmod -R 644 form_builder/*.php
chmod -R 644 form_builder/api/*.php
```

#### Step 4: Verify Installation
```
http://yourdomain.com/form_builder/
```

---

### Method 4: Traditional Linux/Apache

#### Step 1: Download Application
```bash
# Clone repository
git clone https://github.com/yourusername/form-builder.git /var/www/html/form_builder
cd /var/www/html/form_builder
```

#### Step 2: Set Permissions
```bash
# Set correct ownership
sudo chown -R www-data:www-data /var/www/html/form_builder

# Set correct permissions
sudo chmod -R 755 /var/www/html/form_builder
sudo chmod 644 /var/www/html/form_builder/api/*.php
```

#### Step 3: Create Apache Virtual Host
```apache
<VirtualHost *:80>
    ServerName form-builder.local
    ServerAdmin admin@form-builder.local
    DocumentRoot /var/www/html/form_builder
    
    <Directory /var/www/html/form_builder>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
        
        # Enable mod_rewrite
        RewriteEngine On
        RewriteBase /
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule ^(.*)$ index.html [L]
    </Directory>
    
    ErrorLog ${APACHE_LOG_DIR}/form-builder-error.log
    CustomLog ${APACHE_LOG_DIR}/form-builder-access.log combined
</VirtualHost>
```

#### Step 4: Enable Virtual Host
```bash
# Enable the site
sudo a2ensite form-builder.local

# Enable mod_rewrite
sudo a2enmod rewrite

# Test Apache configuration
sudo apache2ctl configtest

# Restart Apache
sudo systemctl restart apache2
```

#### Step 5: Add to Hosts File
```bash
# Edit /etc/hosts
sudo nano /etc/hosts

# Add line:
127.0.0.1  form-builder.local

# Access application:
# http://form-builder.local/
```

---

### Method 5: Nginx (Linux)

#### Step 1: Install Nginx & PHP-FPM
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install nginx php-fpm php-curl php-json

# RHEL/CentOS
sudo yum install nginx php-fpm php-curl php-json
```

#### Step 2: Download Application
```bash
git clone https://github.com/yourusername/form-builder.git /var/www/form_builder
```

#### Step 3: Create Nginx Configuration
```nginx
server {
    listen 80;
    server_name form-builder.local;
    
    root /var/www/form_builder;
    index index.html index.php;
    
    # Gzip compression
    gzip on;
    gzip_types text/plain text/css text/javascript 
               application/json application/javascript;
    
    # Static file caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # PHP handling
    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }
    
    # Rewrite rules
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # API calls
    location /api/ {
        try_files $uri $uri/ =404;
    }
    
    # Deny access to sensitive files
    location ~ /\. {
        deny all;
    }
}
```

#### Step 4: Enable Configuration
```bash
# Create symlink
sudo ln -s /etc/nginx/sites-available/form-builder \
           /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

---

## Post-Installation Configuration

### Step 1: Verify Installation
```bash
# Check if application loads
curl -I http://localhost/form_builder/

# Should return HTTP 200
```

### Step 2: Add API Keys
1. Open application in browser
2. Click "Settings" (gear icon)
3. Add API keys for desired providers:
   - OpenAI API key
   - Anthropic API key
   - Google Gemini API key
   - Groq API key (optional - can use free tier)

### Step 3: Test Functionality
```bash
# Test basic form creation
# Drag elements to canvas
# Click "Save" button (Ctrl+S)
# Check browser localStorage shows saved form

# Test AI integration
# Open chat panel (chat icon)
# Send a simple message
# Check console (F12) for any errors
```

### Step 4: Optimize Performance (Optional)

#### Enable Caching Headers
```php
// Add to api/ai-proxy.php top
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');
```

#### Enable Compression
```apache
# In .htaccess or VirtualHost
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/plain text/xml
    AddOutputFilterByType DEFLATE text/css text/javascript
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/json
</IfModule>
```

#### Browser Caching
```apache
# In .htaccess
<IfModule mod_expires.c>
    ExpiresActive On
    
    # Images
    ExpiresByType image/jpeg "access plus 1 year"
    ExpiresByType image/gif "access plus 1 year"
    ExpiresByType image/png "access plus 1 year"
    ExpiresByType image/webp "access plus 1 year"
    ExpiresByType image/svg+xml "access plus 1 year"
    
    # CSS/JS
    ExpiresByType text/css "access plus 1 month"
    ExpiresByType application/javascript "access plus 1 month"
    
    # Fonts
    ExpiresByType font/ttf "access plus 1 year"
    ExpiresByType font/otf "access plus 1 year"
    ExpiresByType font/woff "access plus 1 year"
    ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
```

---

## Configuration Files

### .htaccess Configuration
```apache
# Enable mod_rewrite
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /
    
    # Route all requests through index.html
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^(.*)$ index.html [L,QSA]
    
    # Disable indexing
    Options -Indexes
</IfModule>

# Security headers
<IfModule mod_headers.c>
    Header set X-Content-Type-Options "nosniff"
    Header set X-Frame-Options "SAMEORIGIN"
    Header set X-XSS-Protection "1; mode=block"
    Header set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
```

### PHP Configuration
```ini
; Add to php.ini or .user.ini

; Limits
upload_max_filesize = 10M
post_max_size = 10M
max_execution_time = 300
max_input_vars = 5000

; Security
display_errors = Off
log_errors = On
error_log = /var/log/php-errors.log

; Sessions
session.gc_maxlifetime = 3600
session.cookie_httponly = On
session.cookie_secure = On
session.cookie_samesite = "Lax"
```

---

## Troubleshooting Installation

### Issue: "Cannot find index.html"
**Cause**: Application not extracted properly
**Solution**: 
```bash
# Verify files exist
ls -la /path/to/form_builder/

# Should show: index.html, js/, css/, api/
```

### Issue: "PHP files downloaded instead of executed"
**Cause**: PHP not installed or Apache not configured
**Solution**:
```bash
# Check PHP is installed
php -v

# Check Apache PHP module
apache2ctl -M | grep php

# If missing, install:
sudo apt-get install libapache2-mod-php php-fpm
sudo a2enmod php8.1
sudo systemctl restart apache2
```

### Issue: "API calls fail with CORS error"
**Cause**: Browser security blocking requests
**Solution**: Ensure API calls go through ai-proxy.php:
```javascript
// In ui.js - check that callAIChatAPI() uses ai-proxy.php
const response = await fetch('api/ai-proxy.php', {
    method: 'POST',
    // ...
});
```

### Issue: "localStorage not working"
**Cause**: Cookies disabled or private browsing
**Solution**:
```bash
# Check browser settings allow cookies
# For testing in private mode: use --disable-extensions flag
chrome --disable-extensions http://localhost/form_builder
```

### Issue: "Permission denied" errors
**Cause**: Wrong file permissions
**Solution**:
```bash
# Fix permissions
sudo chown -R www-data:www-data /var/www/form_builder
sudo chmod -R 755 /var/www/form_builder
```

### Issue: "API key not saving"
**Cause**: localStorage quota exceeded
**Solution**:
```bash
# Clear localStorage and retry
# In browser console:
# localStorage.clear();
# location.reload();
```

---

## Security Hardening

### 1. HTTPS Configuration

```apache
<VirtualHost *:443>
    ServerName form-builder.example.com
    DocumentRoot /var/www/form_builder
    
    # SSL Configuration
    SSLEngine on
    SSLCertificateFile /etc/ssl/certs/certificate.crt
    SSLCertificateKeyFile /etc/ssl/private/private.key
    
    # Strong SSL
    SSLProtocol -all +TLSv1.2 +TLSv1.3
    SSLCipherSuite HIGH:!aNULL:!MD5
    SSLHonorCipherOrder on
</VirtualHost>

# Redirect HTTP to HTTPS
<VirtualHost *:80>
    ServerName form-builder.example.com
    Redirect permanent / https://form-builder.example.com/
</VirtualHost>
```

### 2. Content Security Policy

```php
<?php
header("Content-Security-Policy: " .
    "default-src 'self'; " .
    "script-src 'self' 'unsafe-inline' cdn.jsdelivr.net cdnjs.cloudflare.com; " .
    "style-src 'self' 'unsafe-inline' fonts.googleapis.com cdnjs.cloudflare.com; " .
    "font-src 'self' fonts.gstatic.com; " .
    "img-src 'self' data: https:; " .
    "connect-src 'self' api.openai.com api.anthropic.com generativelanguage.googleapis.com api.groq.com; " .
    "frame-ancestors 'none';"
);
?>
```

### 3. Firewall Rules

```bash
# UFW (Ubuntu)
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### 4. Rate Limiting

```nginx
# In Nginx config
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

location /api/ {
    limit_req zone=api burst=20 nodelay;
    proxy_pass http://backend;
}
```

---

## Maintenance

### Regular Tasks

#### Daily
- Monitor error logs
- Check API usage
- Verify backups running

#### Weekly
- Review localStorage quota
- Check for security updates
- Test backup restoration

#### Monthly
- Update dependencies
- Review access logs
- Audit API key usage

### Backup Strategy

```bash
#!/bin/bash
# Daily backup script

BACKUP_DIR="/backups/form_builder"
APP_DIR="/var/www/form_builder"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup
tar -czf "$BACKUP_DIR/backup_$DATE.tar.gz" "$APP_DIR"

# Keep only last 30 days
find "$BACKUP_DIR" -name "backup_*.tar.gz" -mtime +30 -delete

# Upload to cloud storage (optional)
# s3cmd put "$BACKUP_DIR/backup_$DATE.tar.gz" s3://my-bucket/
```

### Monitoring

```bash
# Monitor disk usage
df -h /var/www/form_builder

# Monitor PHP errors
tail -f /var/log/php-errors.log

# Monitor Apache logs
tail -f /var/log/apache2/access.log
tail -f /var/log/apache2/error.log

# Monitor system resources
watch -n 1 'ps aux | grep php'
```

---

## Updating

### Update Procedure

```bash
# 1. Backup current version
cp -r /var/www/form_builder /var/www/form_builder.backup

# 2. Download latest version
cd /var/www
git clone --branch main https://github.com/yourusername/form-builder.git form_builder

# 3. Copy configuration
cp form_builder.backup/config.php form_builder/

# 4. Test new version
# Verify in browser

# 5. Swap versions
rm -rf form_builder
mv form_builder form_builder

# 6. Clear caches
rm -rf form_builder/cache/*
```

---

## Support & Resources

- **Documentation**: See README.md and FEATURES.md
- **Issues**: GitHub Issues for bug reports
- **Discussions**: GitHub Discussions for questions
- **Email**: contact@example.com

