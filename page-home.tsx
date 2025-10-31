'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    detectLocation();
  }, []);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await fetch('/api/location/detect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            })
          });

          const data = await response.json();

          if (data.status === 'success') {
            router.push(`/district/${data.data.districtId}`);
          } else {
            setError('स्थान का पता नहीं चल सका');
            setLoading(false);
          }
        } catch (err) {
          setError('कुछ गलत हो गया');
          setLoading(false);
        }
      },
      (err) => {
        console.error('Geolocation error:', err);
        setLoading(false);
      }
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600 mx-auto"></div>
          <p className="mt-4 text-xl text-gray-700">आपका स्थान खोजा जा रहा है...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-100 to-white p-6">
      <div className="max-w-2xl mx-auto mt-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-green-800 mb-2">मनरेगा जानकारी</h1>
          <p className="text-lg text-gray-600">अपने जिले का प्रदर्शन देखें</p>
        </div>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg p-8">
          <button
            onClick={() => router.push('/select-district')}
            className="w-full bg-green-600 hover:bg-green-700 text-white text-2xl font-bold py-6 px-8 rounded-lg shadow-md transition-all"
          >
            📍 अपना जिला चुनें
          </button>

          <div className="mt-6 text-center">
            <button
              onClick={detectLocation}
              className="text-green-600 underline text-lg"
            >
              🔄 फिर से स्थान खोजें
            </button>
          </div>
        </div>

        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-blue-800 mb-3">ℹ️ मदद चाहिए?</h3>
          <ul className="space-y-2 text-gray-700">
            <li>• आपके फोन में स्थान सेवा चालू होनी चाहिए</li>
            <li>• हम आपका स्थान स्वचालित रूप से खोज लेंगे</li>
            <li>• या आप मैन्युअल रूप से जिला चुन सकते हैं</li>
          </ul>
        </div>
      </div>
    </div>
  );
}