import React from 'react';
import PredictionForm from './components/PredictionForm';
import FirstAidPanel from './components/FirstAidPanel';
import './App.css';

export default function App() {
  return (
    <div className="min-h-screen pb-12 flex flex-col font-sans">
      {/* Header Bar */}
      <header className="w-full py-5 px-6 glass-panel border-b sticky top-0 z-50">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative flex items-center justify-center">
              <div className="relative w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
                <svg className="w-5 h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold font-display tracking-tight flex items-center m-0 leading-none">
                SafeDrive <span className="ml-1.5 px-2 py-0.5 text-[9px] uppercase tracking-widest font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">AI</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide mt-0.5">Accident Severity Prediction & First Aid Dispatch</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="hidden sm:inline-flex items-center text-xs text-slate-400 bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-600 mr-2"></span>
              Status: Live Server Connected
            </span>
          </div>
        </div>
      </header>

      {/* Main Dashboard Layout */}
      <main className="flex-grow max-w-3xl w-full mx-auto px-4 md:px-6 py-10 md:py-14">
        <div className="space-y-12">
          
          {/* Left Column - Predictor Form */}
          <div className="flex flex-col space-y-4">
            <div className="px-1">
              <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Predictive Analysis</span>
              <h2 className="text-2xl md:text-3xl font-bold font-display mt-1">Severity Prognosis</h2>
              <p className="text-xs md:text-sm text-slate-400 mt-2 leading-relaxed">
                Utilize our optimized XGBoost machine learning model to compute real-time accident severity risk indices. Adjust the environmental parameters below to model various highway and urban crash scenarios.
              </p>
            </div>
            
            <PredictionForm />
          </div>

          {/* Right Column - First Aid Guidelines */}
          <div className="flex flex-col space-y-4">
            <div className="px-1">
              <span className="text-xs uppercase tracking-widest text-rose-400 font-bold">Emergency Response</span>
              <h2 className="text-2xl md:text-3xl font-bold font-display mt-1">First-Responder Protocol</h2>
              <p className="text-xs md:text-sm text-slate-400 mt-2 leading-relaxed">
                Review interactive first-responder steps for critical injuries. This knowledge base provides on-scene instructions to assist bystanders before emergency crews arrive.
              </p>
            </div>

            <FirstAidPanel />
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-xs text-slate-500 border-t border-slate-900 mt-auto bg-slate-950/40">
        <p className="max-w-md mx-auto px-4 leading-relaxed">
          SafeDrive AI © {new Date().getFullYear()} — Built for research and development demonstration. Model parameters configured with simulated crash indicators.
        </p>
      </footer>
    </div>
  );
}
