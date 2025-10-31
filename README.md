# MGNREGA District Performance Web App - Complete Code Package

## Project Structure

```
mgnrega-webapp/
├── backend/
│   ├── src/
│   │   ├── server.js                 # Main Express server
│   │   ├── routes/
│   │   │   └── districtRoutes.js    # API routes
│   │   └── scripts/
│   │       └── fetchMGNREGAData.js  # Data sync script
│   ├── prisma/
│   │   └── schema.prisma            # Database schema
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx                 # Home page (auto-detect)
│   │   ├── district/
│   │   │   └── [districtId]/
│   │   │       └── page.tsx         # District detail page
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── package.json
│   └── next.config.js
│
└── docs/
    └── README.md
```

## Files Included in This Package

### Backend Files
1. **schema.prisma** - PostgreSQL database schema with Prisma ORM
2. **server.js** - Express server with scheduled cron jobs
3. **districtRoutes.js** - RESTful API endpoints
4. **fetchMGNREGAData.js** - Daily data sync from MGNREGA API
5. **package-backend.json** - Backend dependencies (rename to package.json)

### Frontend Files
1. **page-home.tsx** - Home page with geolocation auto-detect
2. **page-district.tsx** - District performance dashboard
3. **layout.tsx** - Root layout wrapper
4. **globals.css** - Tailwind CSS configuration
5. **package-frontend.json** - Frontend dependencies (rename to package.json)

### Configuration Files
1. **.env.example** - Environment variables template
2. **setup.sh** - Automated setup script

## Quick Start

### Step 1: Clone and Setup

```bash
# Extract all files to your project directory
mkdir mgnrega-webapp && cd mgnrega-webapp

# Create folder structure
mkdir -p backend/src/{routes,scripts,prisma}
mkdir -p frontend/app/district/[districtId]
```

### Step 2: Setup Backend

```bash
cd backend

# Copy your schema.prisma to prisma/ folder
# Copy server.js, districtRoutes.js to src/ folder  
# Copy fetchMGNREGAData.js to src/scripts/ folder

# Rename package-backend.json to package.json
cp ../package-backend.json package.json

# Install dependencies
npm install

# Setup database
npx prisma migrate dev --name init

# Copy .env.example to .env and configure
cp ../.env.example .env
```

### Step 3: Setup Frontend

```bash
cd ../frontend

# Rename package-frontend.json to package.json
cp ../package-frontend.json package.json

# Install dependencies
npm install

# Copy page-home.tsx to app/page.tsx
# Copy page-district.tsx to app/district/[districtId]/page.tsx
# Copy layout.tsx to app/layout.tsx
# Copy globals.css to app/globals.css
```

### Step 4: Run Application

```bash
# Terminal 1: Start Backend
cd backend
npm run dev

# Terminal 2: Start Frontend
cd frontend
npm run dev

# Open http://localhost:3000
```

## API Endpoints

- `GET /api/v1/states` - List all states
- `GET /api/v1/states/:stateCode/districts` - Get districts for a state
- `GET /api/v1/districts/:districtId/performance` - Get district performance
- `GET /api/v1/districts/:districtId/trends?months=6` - Get 6-month trends
- `POST /api/v1/location/detect` - Detect district from coordinates
- `GET /api/v1/health` - Health check

## Environment Variables

```
DATABASE_URL=postgresql://user:password@localhost:5432/mgnrega_db
REDIS_URL=redis://localhost:6379
MGNREGA_API_KEY=your-api-key-from-data.gov.in
NODE_ENV=development
PORT=5000
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

## Database Setup (PostgreSQL + PostGIS)

```bash
# Install PostgreSQL and PostGIS
sudo apt-get install -y postgresql postgresql-contrib postgis

# Create database
sudo -u postgres createdb mgnrega_db
sudo -u postgres psql mgnrega_db -c "CREATE EXTENSION postgis;"

# Create user
sudo -u postgres createuser mgnrega_user
sudo -u postgres psql -c "ALTER USER mgnrega_user WITH PASSWORD 'password';"
```

## Redis Setup

```bash
# Install Redis
sudo apt-get install -y redis-server

# Start Redis
sudo systemctl start redis-server

# Verify
redis-cli ping  # Should return PONG
```

## Production Deployment

### AWS EC2 / DigitalOcean Droplet

1. Create Ubuntu 22.04 instance (4GB RAM)
2. Install Node.js, PostgreSQL, Redis
3. Clone repository
4. Setup environment variables
5. Build frontend: `npm run build`
6. Start backend with PM2: `pm2 start npm --name mgnrega-api -- start`
7. Start frontend with PM2: `pm2 start npm --name mgnrega-web -- start`
8. Setup Nginx as reverse proxy
9. Configure SSL with Let's Encrypt

## Data Sync

The application fetches MGNREGA data daily at 2 AM IST. To manually trigger:

```bash
cd backend
npm run sync-data
```

## Features

✅ Auto-location detection (geolocation)
✅ Low-literacy interface design
✅ Multilingual support (Hindi/English)
✅ Offline mode with caching
✅ Responsive mobile-first design
✅ Performance scoring algorithm
✅ 6-month trend analysis
✅ Production-ready architecture
✅ Rate limiting & security
✅ Health monitoring

## Support

For issues or questions:
1. Check console errors in browser dev tools
2. Check backend server logs
3. Verify Redis is running: `redis-cli ping`
4. Verify PostgreSQL connection: `psql $DATABASE_URL`

## License

MIT License - Feel free to use and modify for your needs