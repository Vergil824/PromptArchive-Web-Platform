# Supabase Integration Guide

## ✅ Completed Steps

### 1. Dependencies Installed
- `psycopg2-binary` - PostgreSQL adapter for Python
- `supabase` - Supabase Python client
- `python-dotenv` - Environment variable management

### 2. Configuration Files Created
- `.env` - Local environment variables (not committed)
- `.env.example` - Template for team members
- `settings.py` - Updated with PostgreSQL/SQLite fallback logic

### 3. Database Configuration
The project now supports **dual database mode**:
- **SQLite** (default) - For offline local development
- **PostgreSQL** (Supabase) - For production and team development

---

## 📋 Next Steps - Fill in Credentials

### Where to Find Supabase Credentials (2025 Updated)

1. **Go to your Supabase project dashboard**
   - URL: https://supabase.com/dashboard/projects

2. **Get Database Credentials**
   - Click the **"Connect" button** at the top of the page (this opens a modal)
   - Scroll down to **"Session Pooler"** section
   - Click **"View Parameters"** to see connection details:
     - Host
     - Database name (usually `postgres`)
     - User (usually `postgres`)
     - Port (should be `6543` for session pooler)

3. **Get Database Password**
   ⚠️ **The password is NOT displayed anywhere for security**
   - If you saved it when creating the project, use that
   - Otherwise, reset it:
     - Click **"Project Settings"** (bottom left of dashboard)
     - Click **"Database"** under Configuration
     - Find "Database password" section
     - Click **"Reset database password"**

4. **Get API Credentials**
   - Click **"Project Settings"** (bottom left of dashboard)
   - Click **"API"** under Configuration
   - Copy these values:
     - Project URL
     - anon public key
     - service_role key (keep this secret!)

### Update Your .env File

Open `.env` and fill in these values:

```env
# Enable Supabase (change to true when ready)
USE_SUPABASE=true

# Database Connection
SUPABASE_DB_HOST=db.xxxxxxxxxxxxx.supabase.co
SUPABASE_DB_PASSWORD=your_actual_password_here

# Supabase API
SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 🚀 Running Migrations

After filling in credentials:

```bash
# Activate virtual environment
source venv/bin/activate

# Run Django migrations to create tables in Supabase
python manage.py migrate

# (Optional) Create a superuser for Django admin
python manage.py createsuperuser
```

---

## 🔄 Switching Between Databases

### Use Supabase (Production/Team)
```env
USE_SUPABASE=true
```

### Use SQLite (Offline Local Development)
```env
USE_SUPABASE=false
```

---

## 🔧 Troubleshooting

### "Connection refused" or "Could not connect"
- Check your Supabase project is not paused (free tier pauses after inactivity)
- Verify HOST and PASSWORD are correct
- Check internet connection

### "SSL connection error"
- The config already includes `sslmode: require` - this is correct for Supabase

### "Permission denied for database"
- Make sure you're using the `postgres` user
- Check password is correct (no extra spaces)

### Want to start fresh?
```bash
# Drop all tables in Supabase (via Supabase SQL Editor)
# Then re-run migrations
python manage.py migrate
```

---

## 📦 Next Phase: Storage Integration

Once database is working, we'll set up:
- Supabase Storage bucket for screenshots
- Custom Django storage backend
- File upload endpoints

---

## 🔐 Security Reminders

- ✅ `.env` is already in `.gitignore` - never commit it!
- ✅ Use `.env.example` to share structure with team
- ✅ Keep `SUPABASE_SERVICE_KEY` secret - it has admin access
- ✅ `SUPABASE_ANON_KEY` is safe for frontend use
