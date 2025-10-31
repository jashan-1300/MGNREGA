// backend/routes/districtRoutes.js
// API routes for district performance data

const express = require('express');
const { PrismaClient } = require('@prisma/client');
const Redis = require('redis');

const router = express.Router();
const prisma = new PrismaClient();
const redis = Redis.createClient({ url: process.env.REDIS_URL });

router.get('/states', async (req, res) => {
  try {
    const states = await prisma.state.findMany({
      select: { id: true, stateCode: true, stateName: true }
    });
    res.json({
      status: 'success',
      data: states,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/states/:stateCode/districts', async (req, res) => {
  try {
    const districts = await prisma.district.findMany({
      where: { state: { stateCode: req.params.stateCode } },
      select: {
        id: true,
        districtCode: true,
        districtName: true,
        latitude: true,
        longitude: true
      }
    });
    res.json({
      status: 'success',
      data: districts,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/districts/:districtId/performance', async (req, res) => {
  const { districtId } = req.params;
  const cacheKey = `district:${districtId}:current`;

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({
        status: 'success',
        data: JSON.parse(cached),
        source: 'cache',
        timestamp: new Date().toISOString()
      });
    }

    const performance = await prisma.districtPerformance.findFirst({
      where: { districtId: parseInt(districtId) },
      orderBy: { snapshotDate: 'desc' },
      include: { district: { include: { state: true } } }
    });

    if (!performance) {
      return res.status(404).json({
        status: 'error',
        message: 'No data found for this district'
      });
    }

    const response = {
      district_name: performance.district.districtName,
      state: performance.district.state.stateName,
      metrics: {
        job_cards_issued: performance.jobCardsIssued,
        active_workers: performance.activeWorkers,
        avg_days_employment: parseFloat(performance.avgDaysEmployment),
        wages_paid_lakhs: parseFloat(performance.wagesPaidLakhs),
        performance_score: calculatePerformanceScore(performance)
      },
      last_updated: performance.snapshotDate
    };

    await redis.setEx(cacheKey, 86400, JSON.stringify(response));

    res.json({
      status: 'success',
      data: response,
      source: 'database',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/districts/:districtId/trends', async (req, res) => {
  const { districtId } = req.params;
  const months = parseInt(req.query.months) || 6;

  try {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const trends = await prisma.districtPerformance.findMany({
      where: {
        districtId: parseInt(districtId),
        snapshotDate: { gte: startDate }
      },
      orderBy: { snapshotDate: 'asc' }
    });

    res.json({
      status: 'success',
      data: trends,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.post('/location/detect', async (req, res) => {
  const { latitude, longitude } = req.body;

  if (!latitude || !longitude) {
    return res.status(400).json({
      status: 'error',
      message: 'Latitude and longitude required'
    });
  }

  try {
    const cacheKey = `location:${latitude}:${longitude}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
      return res.json({
        status: 'success',
        data: JSON.parse(cached),
        source: 'cache'
      });
    }

    const nearest = await prisma.$queryRaw`
      SELECT 
        d.id, 
        d.district_name, 
        d.state_id,
        s.state_name,
        earth_distance(
          ll_to_earth(CAST(d.latitude AS FLOAT), CAST(d.longitude AS FLOAT)),
          ll_to_earth(${latitude}, ${longitude})
        ) as distance_meters
      FROM districts d
      JOIN states s ON d.state_id = s.id
      ORDER BY distance_meters
      LIMIT 1
    `;

    if (nearest.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Could not determine district'
      });
    }

    const result = {
      districtId: nearest[0].id,
      districtName: nearest[0].district_name,
      stateName: nearest[0].state_name,
      distance_km: (nearest[0].distance_meters / 1000).toFixed(2)
    };

    await redis.setEx(cacheKey, 604800, JSON.stringify(result));

    res.json({
      status: 'success',
      data: result,
      source: 'geocoding'
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

function calculatePerformanceScore(perf) {
  let score = 0;

  if (perf.avgDaysEmployment >= 80) score += 30;
  else if (perf.avgDaysEmployment >= 50) score += 20;
  else score += 10;

  const activeRatio = perf.activeWorkers / perf.totalWorkers;
  if (activeRatio >= 0.7) score += 30;
  else if (activeRatio >= 0.5) score += 20;
  else score += 10;

  if (perf.worksCompleted > perf.worksOngoing) score += 25;
  else score += 15;

  const wageRatio = perf.wagesPaidLakhs / perf.totalExpenditureLakhs;
  if (wageRatio >= 0.6) score += 15;
  else score += 5;

  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Average';
  return 'Needs Improvement';
}

module.exports = router;