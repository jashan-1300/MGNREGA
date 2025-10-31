// backend/scripts/fetchMGNREGAData.js
// Scheduled data fetching script - runs daily at 2 AM to fetch from MGNREGA API

const axios = require('axios');
const { PrismaClient } = require('@prisma/client');
const Redis = require('redis');

const prisma = new PrismaClient();
const redis = Redis.createClient({ url: process.env.REDIS_URL });

async function fetchDistrictData(stateCode, districtCode) {
  const API_BASE = 'https://api.data.gov.in/resource';
  const RESOURCE_ID = 'ee03643a-ee4c-48c2-ac30-9f2ff26ab722';
  const API_KEY = process.env.MGNREGA_API_KEY;

  try {
    const response = await axios.get(`${API_BASE}/${RESOURCE_ID}`, {
      params: {
        'api-key': API_KEY,
        'format': 'json',
        'filters[state_code]': stateCode,
        'filters[district_code]': districtCode
      },
      timeout: 30000
    });
    return response.data.records || [];
  } catch (error) {
    console.error(`Error fetching data for ${districtCode}:`, error.message);
    return null;
  }
}

async function transformAndStore(rawData, districtId) {
  const today = new Date().toISOString().split('T')[0];

  const performanceData = {
    districtId: districtId,
    snapshotDate: new Date(today),
    jobCardsIssued: parseInt(rawData.total_no__of_jobcards_issued) || 0,
    totalWorkers: parseInt(rawData.total_no__of_workers) || 0,
    activeWorkers: parseInt(rawData.total_no__of_active_workers) || 0,
    scWorkers: parseInt(rawData.sc_workers_against_active_workers) || 0,
    stWorkers: parseInt(rawData.st_workers_against_active_workers) || 0,
    womenWorkers: parseInt(rawData.women_workers_against_active_workers) || 0,
    personDaysGenerated: parseInt(rawData.persondays_of_central_liability_so_far) || 0,
    avgDaysEmployment: parseFloat(rawData.average_days_of_employment_provided_per_household) || 0,
    avgWageRate: parseFloat(rawData.average_wage_rate_per_day_per_person_rs__) || 0,
    households100days: parseInt(rawData.total_no_of_hhs_completed_100_days_of_wage_employment) || 0,
    totalExpenditureLakhs: parseFloat(rawData.total_exp_rs__in_lakhs__) || 0,
    wagesPaidLakhs: parseFloat(rawData.wages_rs__in_lakhs_) || 0,
    worksCompleted: parseInt(rawData.number_of_completed_works) || 0,
    worksOngoing: parseInt(rawData.number_of_ongoing_works) || 0
  };

  await prisma.districtPerformance.upsert({
    where: {
      districtId_snapshotDate: {
        districtId: districtId,
        snapshotDate: new Date(today)
      }
    },
    update: performanceData,
    create: performanceData
  });

  const cacheKey = `district:${districtId}:current`;
  await redis.setEx(cacheKey, 86400, JSON.stringify(performanceData));
  console.log(`✓ Stored data for district ${districtId}`);
}

async function dailySyncJob() {
  console.log('=== Starting Daily MGNREGA Data Sync ===');
  const startTime = Date.now();

  await redis.connect();

  const districts = await prisma.district.findMany({
    where: { state: { stateCode: 'UP' } },
    include: { state: true }
  });

  let successCount = 0;
  let failCount = 0;

  for (const district of districts) {
    const rawData = await fetchDistrictData(
      district.state.stateCode,
      district.districtCode
    );

    if (rawData && rawData.length > 0) {
      await transformAndStore(rawData[0], district.id);
      successCount++;
    } else {
      console.warn(`⚠ No data for ${district.districtName}`);
      failCount++;
    }

    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\n=== Sync Complete ===`);
  console.log(`Success: ${successCount} | Failed: ${failCount} | Time: ${duration}s`);

  await redis.disconnect();
  await prisma.$disconnect();
}

if (require.main === module) {
  dailySyncJob().catch(console.error);
}

module.exports = { dailySyncJob };