import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { 
  Settings as SettingsIcon, 
  User, 
  Sliders, 
  ShieldAlert, 
  Cpu, 
  HelpCircle,
  Database,
  Radio
} from 'lucide-react';

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  
  const [batchInterval, setBatchInterval] = useState(5000);
  const [sdkThrottling, setSdkThrottling] = useState(200);
  const [telemetryEnabled, setTelemetryEnabled] = useState(true);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Page Heading */}
      <div>
        <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight">System Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Configure telemetry collection thresholds and client-side parameters.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Left Side: General Profile Card */}
        <div className="bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="flex items-center space-x-3.5 border-b border-slate-100 dark:border-slate-800/50 pb-4">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500">
              <User className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">Active Profile</h3>
          </div>

          <div className="flex items-center space-x-4">
            <div className="h-14 w-14 rounded-xl bg-gradient-to-tr from-[#6366F1] to-[#22D3EE] flex items-center justify-center text-white text-xl font-bold">
              {user ? user.full_name.split(' ').map(n=>n[0]).join('') : 'JD'}
            </div>
            <div className="text-left space-y-1">
              <p className="font-extrabold text-sm text-slate-800 dark:text-white">{user ? user.full_name : 'Jane Doe'}</p>
              <p className="text-xs text-slate-450 dark:text-slate-500">{user ? user.email : 'jane.doe@eduplus.com'}</p>
              <span className="inline-flex px-2 py-0.5 rounded-md text-[9px] uppercase tracking-wider bg-indigo-50 text-indigo-650 dark:bg-indigo-950/40 dark:text-cyan-400 font-extrabold border border-indigo-100/10">
                {user ? user.role : 'Student'}
              </span>
            </div>
          </div>
        </div>

        {/* Middle: Throttling & SDK tuning */}
        <div className="lg:col-span-2 bg-white dark:bg-[#0B0F19] border border-slate-200/60 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="flex items-center space-x-3.5 border-b border-slate-100 dark:border-slate-800/50 pb-4">
            <div className="p-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-500">
              <Sliders className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-slate-880 dark:text-white">Telemetry Engine Calibration</h3>
          </div>

          <div className="space-y-5">
            {/* Toggle SDK */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 text-left">
                <p className="text-xs font-bold text-slate-800 dark:text-white">Background Telemetry Ingestion</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Enable or disable client-side behavioral logging.</p>
              </div>
              <button 
                onClick={() => setTelemetryEnabled(!telemetryEnabled)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  telemetryEnabled ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              >
                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  telemetryEnabled ? 'translate-x-5' : 'translate-x-0'
                }`} />
              </button>
            </div>

            {/* Throttling range */}
            <div className="space-y-2 text-left">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-850 dark:text-white">Batch Upload Frequency</span>
                <span className="text-indigo-500 dark:text-cyan-400">{batchInterval / 1000} seconds</span>
              </div>
              <input 
                type="range" 
                min="1000" 
                max="10000" 
                step="500"
                value={batchInterval} 
                onChange={(e) => setBatchInterval(Number(e.target.value))}
                className="w-full accent-indigo-500" 
              />
              <p className="text-[9px] text-slate-400 dark:text-slate-500">Determines how frequently the TelemetrySDK auto-flushes buffered events in the background.</p>
            </div>

            {/* Scroll throttling range */}
            <div className="space-y-2 text-left">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-850 dark:text-white">Scroll Position Throttling</span>
                <span className="text-indigo-500 dark:text-cyan-400">{sdkThrottling} ms</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="500" 
                step="50"
                value={sdkThrottling} 
                onChange={(e) => setSdkThrottling(Number(e.target.value))}
                className="w-full accent-indigo-500" 
              />
              <p className="text-[9px] text-slate-400 dark:text-slate-500">Controls mouse/scroll hook limits to prevent main browser thread performance degradation.</p>
            </div>

          </div>
        </div>

      </div>

      {/* Database/Network sync status */}
      <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-200/50 dark:border-slate-800/80 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3 text-left">
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-white">Real-Time Sync Engine</p>
            <p className="text-[10px] text-slate-450 dark:text-slate-500">Client-side SDK hooks are calibrated to production database instances.</p>
          </div>
        </div>
        <div className="text-xs font-extrabold text-emerald-600 bg-white dark:bg-[#0B0F19] dark:text-emerald-400 border border-slate-200/50 dark:border-slate-800/60 px-4.5 py-2 rounded-xl">
          Latencies Stable (&lt; 20ms)
        </div>
      </div>

    </div>
  );
}
