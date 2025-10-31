'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement } from 'chart.js';
import { Pie, Line } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement);

export default function DistrictPage() {
  const params = useParams();
  const districtId = params.districtId;
  const [data, setData] = useState<any>(null);
  const [trends, setTrends] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDistrictData();
    fetchTrends();
  }, [districtId]);

  const fetchDistrictData = async () => {
    try {
      const response = await fetch(`/api/v1/districts/${districtId}/performance`);
      const result = await response.json();
      if (result.status === 'success') {
        setData(result.data);
      } else {
        setError('डेटा लोड नहीं हो सका');
      }
    } catch (err) {
      setError('कनेक्शन त्रुटि');
    } finally {
      setLoading(false);
    }
  };

  const fetchTrends = async () => {
    try {
      const response = await fetch(`/api/v1/districts/${districtId}/trends?months=6`);
      const result = await response.json();
      if (result.status === 'success') {
        setTrends(result.data);
      }
    } catch (err) {
      console.error('Failed to fetch trends:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center">
          <p className="text-2xl text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-10">कोई डेटा नहीं</div>;
  }

  const getScoreColor = (score: string) => {
    if (score === 'Excellent') return 'bg-green-100 border-green-500 text-green-800';
    if (score === 'Good') return 'bg-blue-100 border-blue-500 text-blue-800';
    if (score === 'Average') return 'bg-yellow-100 border-yellow-500 text-yellow-800';
    return 'bg-red-100 border-red-500 text-red-800';
  };

  const scoreEmoji = (score: string) => {
    if (score === 'Excellent') return '🟢';
    if (score === 'Good') return '🟢';
    if (score === 'Average') return '🟡';
    return '🔴';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-100 to-white p-4">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <h1 className="text-4xl font-bold text-green-800">{data.district_name}</h1>
          <p className="text-gray-600 text-lg">{data.state}</p>
          <p className="text-sm text-gray-500 mt-2">अंतिम अपडेट: {new Date(data.last_updated).toLocaleDateString('hi-IN')}</p>
        </div>

        {/* Performance Score */}
        <div className={`rounded-lg shadow-lg p-8 mb-6 border-l-4 ${getScoreColor(data.metrics.performance_score)}`}>
          <h2 className="text-2xl font-bold mb-2">
            प्रदर्शन स्कोर {scoreEmoji(data.metrics.performance_score)}
          </h2>
          <p className="text-3xl font-bold">{data.metrics.performance_score}</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-blue-500">
            <p className="text-gray-600 text-sm">👷 काम मिले लोग</p>
            <p className="text-3xl font-bold text-blue-600">{(data.metrics.active_workers / 1000).toFixed(1)}K</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-green-500">
            <p className="text-gray-600 text-sm">💰 मिली मजदूरी</p>
            <p className="text-3xl font-bold text-green-600">₹{(data.metrics.wages_paid_lakhs / 10).toFixed(1)}Cr</p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-purple-500">
            <p className="text-gray-600 text-sm">📊 औसत काम के दिन</p>
            <p className="text-3xl font-bold text-purple-600">{Math.round(data.metrics.avg_days_employment)}</p>
          </div>
        </div>

        {/* Trends Chart */}
        {trends && trends.length > 1 && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">📈 6 महीने की प्रवृत्ति</h3>
            <Line
              data={{
                labels: trends.map((t: any) => new Date(t.snapshotDate).toLocaleDateString('hi-IN')),
                datasets: [
                  {
                    label: 'औसत काम के दिन',
                    data: trends.map((t: any) => parseFloat(t.avgDaysEmployment)),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4
                  }
                ]
              }}
            />
          </div>
        )}

        {/* Worker Breakdown */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">👥 मजदूरों का विभाजन</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded">
              <p className="text-sm text-gray-600">कुल मजदूर</p>
              <p className="text-2xl font-bold text-gray-800">{data.metrics.active_workers.toLocaleString('hi-IN')}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded">
              <p className="text-sm text-gray-600">जारी किए गए जॉब कार्ड</p>
              <p className="text-2xl font-bold text-gray-800">{data.metrics.job_cards_issued.toLocaleString('hi-IN')}</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}