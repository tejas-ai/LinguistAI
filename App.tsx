import React, { useState } from 'react';
import SessionSetup from './components/SessionSetup';
import ActiveSession from './components/ActiveSession';
import { useLiveSession } from './hooks/useLiveSession';
import { SessionConfig, Language, Proficiency, Topic } from './types';

const App: React.FC = () => {
  const [sessionStarted, setSessionStarted] = useState(false);
  const [config, setConfig] = useState<SessionConfig>({
    language: Language.SPANISH,
    proficiency: Proficiency.BEGINNER,
    topic: Topic.CASUAL
  });

  const { connect, disconnect, isConnected, error, analyser, transcripts } = useLiveSession(config);
  const [isLoading, setIsLoading] = useState(false);

  const handleStart = async () => {
    setIsLoading(true);
    await connect();
    setIsLoading(false);
    setSessionStarted(true);
  };

  const handleDisconnect = () => {
    disconnect();
    setSessionStarted(false);
  };

  // If there's an error during the session, go back to setup or show alert
  if (error && sessionStarted) {
    // A simple error handling UI
    return (
      <div className="fixed inset-0 bg-slate-950 flex items-center justify-center p-6 text-center">
        <div className="bg-slate-900 p-8 rounded-2xl border border-red-900/50 max-w-sm">
          <h2 className="text-xl font-bold text-red-400 mb-2">Connection Error</h2>
          <p className="text-slate-400 mb-6">{error}</p>
          <button 
            onClick={handleDisconnect}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-white transition-colors"
          >
            Return to Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-indigo-500/30">
      {!sessionStarted ? (
        <SessionSetup 
          config={config} 
          setConfig={setConfig} 
          onStart={handleStart}
          isLoading={isLoading}
        />
      ) : (
        <ActiveSession 
          config={config}
          analyser={analyser}
          transcripts={transcripts}
          onDisconnect={handleDisconnect}
        />
      )}
    </div>
  );
};

export default App;