import React, { useState } from 'react';

const API_BASE_URL = 'http://localhost:8000';

export default function PredictionForm() {
  const [inputs, setInputs] = useState({
    weather: 'Sunny',
    hour: 12,
    road_type: 'Urban',
    visibility: 10.0,
    temperature: 20.0,
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleInputChange = (name, value) => {
    setInputs(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const formatHour = (h) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const displayHour = h % 12 === 0 ? 12 : h % 12;
    return `${displayHour}:00 ${period} (${h.toString().padStart(2, '0')}:00)`;
  };

  const getVisibilityLabel = (v) => {
    if (v <= 1.0) return 'Dense Fog / Zero Visibility';
    if (v <= 3.0) return 'Poor Visibility';
    if (v <= 6.0) return 'Moderate Visibility';
    return 'Clear / Excellent Visibility';
  };

  const getTempColorClass = (t) => {
    if (t <= 0) return 'text-sky-400';
    if (t >= 35) return 'text-rose-500';
    if (t >= 25) return 'text-amber-500';
    return 'text-emerald-400';
  };

  const formatApiError = (detail) => {
    if (Array.isArray(detail)) {
      return detail.map(item => item.msg || 'Invalid value').join('; ');
    }
    if (typeof detail === 'string') return detail;
    return 'Failed to generate prediction';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          weather: inputs.weather,
          hour: parseInt(inputs.hour),
          road_type: inputs.road_type,
          visibility: parseFloat(inputs.visibility),
          temperature: parseFloat(inputs.temperature),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(formatApiError(errorData.detail));
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Unable to connect to the backend server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <div className="glass-panel glass-panel-hover rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
        
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white font-display">Severity Predictor</h2>
            <p className="text-xs text-slate-400">Configure parameters to analyze crash risk</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Weather & Road Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Weather</label>
              <select
                value={inputs.weather}
                onChange={(e) => handleInputChange('weather', e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-700/50 hover:border-slate-500 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              >
                <option value="Sunny">Sunny / Clear</option>
                <option value="Rainy">Rainy</option>
                <option value="Foggy">Foggy</option>
                <option value="Snowy">Snowy / Icy</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Road Type</label>
              <select
                value={inputs.road_type}
                onChange={(e) => handleInputChange('road_type', e.target.value)}
                className="w-full bg-slate-900/60 border border-slate-700/50 hover:border-slate-500 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              >
                <option value="Urban">Urban Street</option>
                <option value="Highway">Expressway / Highway</option>
                <option value="Rural">Rural Road</option>
              </select>
            </div>
          </div>

          {/* Hour slider */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Time of Day</label>
              <span className="text-xs px-2 py-0.5 bg-indigo-500/20 text-indigo-300 font-medium rounded-full">
                {formatHour(inputs.hour)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="23"
              value={inputs.hour}
              onChange={(e) => handleInputChange('hour', parseInt(e.target.value))}
              className="w-full accent-indigo-500 bg-slate-800 rounded-lg appearance-none h-2 cursor-pointer"
            />
          </div>

          {/* Visibility slider */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Visibility</label>
              <span className="text-xs px-2 py-0.5 bg-teal-500/20 text-teal-300 font-medium rounded-full">
                {inputs.visibility.toFixed(1)} km - {getVisibilityLabel(inputs.visibility)}
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="10.0"
              step="0.1"
              value={inputs.visibility}
              onChange={(e) => handleInputChange('visibility', parseFloat(e.target.value))}
              className="w-full accent-teal-500 bg-slate-800 rounded-lg appearance-none h-2 cursor-pointer"
            />
          </div>

          {/* Temperature Input */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Ambient Temperature</label>
              <span className={`text-xs font-semibold ${getTempColorClass(inputs.temperature)}`}>
                {inputs.temperature}°C
              </span>
            </div>
            <div className="flex items-center space-x-3">
              <input
                type="range"
                min="-20"
                max="50"
                value={inputs.temperature}
                onChange={(e) => handleInputChange('temperature', parseInt(e.target.value))}
                className="w-full accent-emerald-500 bg-slate-800 rounded-lg appearance-none h-2 cursor-pointer"
              />
              <input
                type="number"
                min="-20"
                max="50"
                value={inputs.temperature}
                onChange={(e) => handleInputChange('temperature', parseInt(e.target.value) || 0)}
                className="w-20 bg-slate-900/60 border border-slate-700/50 rounded-xl px-2.5 py-1 text-center text-sm text-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-xl font-semibold font-display shadow-lg transition-all duration-300 transform active:scale-[0.98] ${
              loading 
                ? 'bg-indigo-600/50 text-slate-300 cursor-not-allowed' 
                : 'bg-gradient-to-r from-indigo-500 to-teal-500 hover:from-indigo-600 hover:to-teal-600 text-white shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:-translate-y-[1px]'
            }`}
          >
            {loading ? (
              <div className="flex items-center justify-center space-x-2">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Calculating severity...</span>
              </div>
            ) : (
              'Run Prediction'
            )}
          </button>
        </form>

        {/* Error Output */}
        {error && (
          <div className="mt-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start space-x-3 text-rose-300 text-sm animate-pulse-slow">
            <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <span className="font-semibold">Backend Connection Issue:</span> {error}
            </div>
          </div>
        )}

        {/* Prediction Results */}
        {result && (
          <div className="mt-8 border-t border-slate-800/80 pt-6 animate-fadeIn">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Prediction Result</h3>
              <span className={`text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full border ${
                result.mode === 'real_model' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}>
                {result.mode === 'real_model' ? 'XGBoost Active' : 'Simulated Model'}
              </span>
            </div>

            {/* Severity Card */}
            <div className={`severity-card ${result.prediction.toLowerCase()} p-5 rounded-2xl border mb-6 animate-fadeIn`}>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider font-semibold opacity-70">Predicted Severity</span>
                  <h4 className="text-3xl font-extrabold tracking-tight font-display mt-0.5">
                    {result.prediction}
                  </h4>
                </div>
                <div className={`severity-mark ${result.prediction.toLowerCase()} w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg font-mono border-2`}>
                  {Math.round(result.probabilities[result.prediction] * 100)}%
                </div>
              </div>
              <p className="text-xs mt-3.5 opacity-80 leading-relaxed border-t border-slate-700/30 pt-3">
                {result.prediction === 'Severe' 
                  ? 'High probability of critical vehicle damage and bodily injuries. Ensure emergency medical services (EMS) are notified immediately.'
                  : result.prediction === 'High'
                  ? 'Elevated probability of serious vehicle damage. Exercise caution and ensure emergency resources are available.'
                  : result.prediction === 'Moderate' 
                  ? 'Probable major damage to property and potential non-life-threatening injuries. Drive safety resources to the site.'
                  : 'Low risk of bodily injuries. Standard minor crash protocol applies. Document crash site and move vehicles to the shoulder.'
                }
              </p>
            </div>

            {/* Probability Bars */}
            <div className="space-y-3.5">
              <span className="text-xs font-semibold text-slate-400 block mb-1">Probability Distribution</span>
              {Object.entries(result.probabilities).map(([label, value]) => {
                const percentage = Math.round(value * 100);
                const isWinner = label === result.prediction;
                
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className={isWinner ? 'text-slate-100 font-bold' : 'text-slate-400'}>{label}</span>
                      <span className={isWinner ? 'text-slate-100 font-bold' : 'text-slate-400'}>{percentage}%</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800/80">
                      <div
                        className={`severity-bar ${label.toLowerCase()} h-full rounded-full ${isWinner ? 'opacity-100' : 'opacity-40'}`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
