import React, { useState, useEffect } from 'react';

const API_BASE_URL = 'http://localhost:8000';

const INJURY_TYPES = [
  { id: 'bleeding', name: 'Severe Bleeding' },
  { id: 'fractures', name: 'Fractures & Splinting' },
  { id: 'burns', name: 'Burn Injuries' },
  { id: 'head_injury', name: 'Head & Spine Trauma' },
  { id: 'shock', name: 'Shock Management' },
];

export default function FirstAidPanel() {
  const [selectedInjury, setSelectedInjury] = useState('bleeding');
  const [kbData, setKbData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Track checked steps for interactive checking
  const [checkedSteps, setCheckedSteps] = useState({});

  useEffect(() => {
    fetchFirstAidData(selectedInjury);
  }, [selectedInjury]);

  const fetchFirstAidData = async (injuryId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/firstaid/${injuryId}`);
      if (!response.ok) {
        throw new Error('Failed to retrieve first aid steps');
      }
      const data = await response.json();
      setKbData(data);
      // Reset checklist state when injury type changes
      setCheckedSteps({});
    } catch (err) {
      console.error(err);
      setError('Could not load first aid knowledge base. Verify that the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (index) => {
    setCheckedSteps(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getUrgencyBadge = (urgency) => {
    const norm = (urgency || '').toLowerCase();
    if (norm === 'critical') {
      return 'urgency-badge';
    }
    return 'urgency-badge';
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      
      {/* Red Disclaimer Banner */}
      <div className="emergency-banner border rounded-2xl p-4 shadow-sm relative overflow-hidden flex items-start space-x-3">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg border border-current flex items-center justify-center font-bold mt-0.5" aria-hidden="true">
          !
        </div>
        <div className="space-y-1">
          <h4 className="text-xs uppercase font-bold tracking-widest">Critical Medical Warning</h4>
          <p className="text-xs leading-relaxed opacity-90">
            This application is an AI demonstration. In case of a real traffic accident, immediately dial emergency services (<span className="font-bold underline text-white">911 / 112 / 999</span>) before attempting first aid. Use guidelines for general awareness only.
          </p>
        </div>
      </div>

      {/* Main First Aid Card */}
      <div className="glass-panel glass-panel-hover rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
        
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-800">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white font-display">First Aid Assistant</h2>
              <p className="text-xs text-slate-400">Response procedures for on-scene care</p>
            </div>
          </div>
          
          {kbData && (
            <span className={`text-xs px-3 py-1 font-semibold rounded-full border ${getUrgencyBadge(kbData.urgency)}`}>
              {kbData.urgency} Urgency
            </span>
          )}
        </div>

        {/* Dropdown Selector */}
        <div className="mb-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Select Incident Injury Type</label>
          <select
            value={selectedInjury}
            onChange={(e) => setSelectedInjury(e.target.value)}
            className="w-full bg-slate-900/60 border border-slate-700/50 hover:border-slate-500 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors"
          >
            {INJURY_TYPES.map((type) => (
              <option key={type.id} value={type.id} className="bg-slate-950">
                {type.name}
              </option>
            ))}
          </select>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="py-12 flex flex-col items-center justify-center space-y-3">
            <svg className="animate-spin h-8 w-8 text-rose-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-xs text-slate-400">Loading instructions...</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start space-x-3 text-rose-300 text-sm">
            <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <span className="font-semibold">Error:</span> {error}
            </div>
          </div>
        )}

        {/* Steps Content */}
        {kbData && !loading && !error && (
          <div className="space-y-4 animate-fadeIn">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-md font-bold text-white font-display">{kbData.title}</h3>
              <p className="text-xs text-slate-400 mt-0.5">Perform these steps in chronological order:</p>
            </div>

            <ul className="space-y-3">
              {kbData.steps.map((step, idx) => {
                const isChecked = !!checkedSteps[idx];
                return (
                  <li 
                    key={idx}
                    onClick={() => toggleStep(idx)}
                    className={`flex items-start space-x-3 p-3.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                      isChecked 
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-300' 
                        : 'bg-slate-900/30 border-slate-800/50 hover:bg-slate-900/50 text-slate-200'
                    }`}
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      <div className={`w-5.5 h-5.5 rounded-md flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                        isChecked 
                          ? 'bg-emerald-500 text-slate-950' 
                          : 'bg-slate-800 text-slate-400 border border-slate-700/50'
                      }`}>
                        {isChecked ? (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          idx + 1
                        )}
                      </div>
                    </div>
                    <span className={`text-xs md:text-sm leading-relaxed transition-all duration-200 ${
                      isChecked ? 'line-through opacity-50' : ''
                    }`}>
                      {step}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Checklist Completion Status */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span>Interactive Checklist Progress</span>
              <span className="font-medium text-slate-200">
                {Object.values(checkedSteps).filter(Boolean).length} of {kbData.steps.length} steps completed
              </span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
