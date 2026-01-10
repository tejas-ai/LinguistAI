import React from 'react';
import { SessionConfig, Language, Proficiency, Topic } from '../types';
import { Mic, Globe, GraduationCap, MessageSquare } from 'lucide-react';

interface SessionSetupProps {
  config: SessionConfig;
  setConfig: React.Dispatch<React.SetStateAction<SessionConfig>>;
  onStart: () => void;
  isLoading: boolean;
}

const SessionSetup: React.FC<SessionSetupProps> = ({ config, setConfig, onStart, isLoading }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-950 text-slate-100">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-600/20 text-blue-400 mb-4 ring-1 ring-blue-500/50">
            <Mic size={32} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            LinguistAI
          </h1>
          <p className="text-slate-400">Your real-time conversational partner.</p>
        </div>

        <div className="space-y-6 bg-slate-900/50 p-6 rounded-2xl border border-slate-800 backdrop-blur-xl">
          {/* Language Selection */}
          <div className="space-y-3">
            <label className="flex items-center text-sm font-medium text-slate-300">
              <Globe className="w-4 h-4 mr-2 text-indigo-400" />
              Target Language
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(Language).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setConfig({ ...config, language: lang })}
                  className={`px-4 py-2 text-sm rounded-lg transition-all duration-200 border ${
                    config.language === lang
                      ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750 hover:border-slate-600'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Proficiency Selection */}
          <div className="space-y-3">
            <label className="flex items-center text-sm font-medium text-slate-300">
              <GraduationCap className="w-4 h-4 mr-2 text-indigo-400" />
              Proficiency Level
            </label>
            <div className="flex rounded-lg bg-slate-800 p-1 border border-slate-700">
              {Object.values(Proficiency).map((level) => (
                <button
                  key={level}
                  onClick={() => setConfig({ ...config, proficiency: level })}
                  className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                    config.proficiency === level
                      ? 'bg-slate-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Topic Selection */}
          <div className="space-y-3">
            <label className="flex items-center text-sm font-medium text-slate-300">
              <MessageSquare className="w-4 h-4 mr-2 text-indigo-400" />
              Topic
            </label>
            <select
              value={config.topic}
              onChange={(e) => setConfig({ ...config, topic: e.target.value as Topic })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none appearance-none"
            >
              {Object.values(Topic).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <button
            onClick={onStart}
            disabled={isLoading}
            className="w-full py-4 text-center text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl font-semibold shadow-lg shadow-indigo-900/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Connecting...' : 'Start Conversation'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SessionSetup;