#!/bin/bash

# MGNREGA Web App Setup Script
# This script sets up the complete development environment

echo "🚀 Starting MGNREGA Web App Setup..."

# Create project structure
mkdir -p mgnrega-webapp
cd mgnrega-webapp

# Backend setup
echo "📦 Setting up backend..."
mkdir -p backend/src/{routes,scripts,prisma}
cd backend

npm init -y
npm install express cors helmet express-rate-limit node-cron @prisma/client redis axios dotenv
npm install --save-dev typescript @types/node @types/express nodemon ts-node

# Copy files (these should be in your project)
# cp ../files/schema.prisma prisma/schema.prisma
# cp ../files/server.js src/server.js
# cp ../files/districtRoutes.js src/routes/districtRoutes.js
# cp ../files/fetchMGNREGAData.js src/scripts/fetchMGNREGAData.js

cat > .env << 'EOF'
DATABASE_URL="postgresql://user:password@localhost:5432/mgnrega_db"
REDIS_URL="redis://localhost:6379"
MGNREGA_API_KEY="your-api-key"
NODE_ENV="development"
PORT=5000
EOF

echo "✅ Backend setup complete"

# Frontend setup
echo "📦 Setting up frontend..."
cd ../

npx create-next-app@latest frontend --typescript --tailwind --app --eslint
cd frontend

npm install axios chart.js react-chartjs-2

echo "✅ Frontend setup complete"

# Database setup
echo "📦 Setting up PostgreSQL..."
echo "Installing PostgreSQL and PostGIS extension..."
# sudo apt-get install -y postgresql postgresql-contrib postgis

echo "📦 Setting up Redis..."
echo "Installing Redis..."
# sudo apt-get install -y redis-server

echo ""
echo "✅ MGNREGA Web App setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Configure .env files with your API keys and database credentials"
echo "2. Run 'npm run migrate' in backend folder to create database tables"
echo "3. Run 'npm run dev' in backend folder to start the API server"
echo "4. Run 'npm run dev' in frontend folder to start the web app"
echo "5. Open http://localhost:3000 in your browser"
echo ""
echo "For production deployment, refer to deployment.md"