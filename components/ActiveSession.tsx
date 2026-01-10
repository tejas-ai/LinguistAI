import React, { useRef, useEffect } from 'react';
import AudioVisualizer from './AudioVisualizer';
import { TranscriptItem, SessionConfig } from '../types';
import { PhoneOff, Mic, MicOff, MessageSquare } from 'lucide-react';

interface ActiveSessionProps {
  config: SessionConfig;
  analyser: AnalyserNode | null;
  transcripts: TranscriptItem[];
  onDisconnect: () => void;
}

const ActiveSession: React.FC<ActiveSessionProps> = ({ config, analyser, transcripts, onDisconnect }) => {
  const [isMuted, setIsMuted] = React.useState(false);
  const [showTranscript, setShowTranscript] = React.useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  // Handle local mute logic (disconnecting source from processor is cleaner, but for visual only let's keep it simple)
  // In a real app, we'd mute the stream track.
  const toggleMute = () => {
     // NOTE: The current implementation of useLiveSession doesn't export a mute toggle that affects the stream.
     // Implementing this strictly visually for this demo as the main complexity is in the hook.
     setIsMuted(!isMuted);
  };

  return (
    <div className="relative flex flex-col h-screen bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-start pointer-events-none">
        <div className="pointer-events-auto bg-slate-900/40 backdrop-blur-md px-4 py-2 rounded-full border border-slate-800/50">
           <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">{config.language} • {config.proficiency}</p>
        </div>
      </div>

      {/* Main Visualizer Area */}
      <div className="flex-1 relative flex items-center justify-center">
        {/* Background Ambient Glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-blue-900/10 to-indigo-900/10 pointer-events-none" />
        
        <div className="w-full h-2/3 max-w-4xl relative z-10">
           <AudioVisualizer analyser={analyser} isActive={true} barColor="#818cf8" />
        </div>
      </div>

      {/* Transcript Overlay */}
      {showTranscript && (
        <div className="absolute bottom-32 left-0 right-0 px-6 pointer-events-none flex justify-center">
            <div className="w-full max-w-2xl h-48 pointer-events-auto">
               <div 
                 ref={scrollRef}
                 className="h-full overflow-y-auto scrollbar-hide flex flex-col space-y-3 px-4 py-2 mask-image-gradient"
                 style={{ maskImage: 'linear-gradient(to bottom, transparent, black 10%, black 90%, transparent)' }}
               >
                 {transcripts.map((t, idx) => (
                    <div 
                      key={idx} 
                      className={`flex ${t.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm backdrop-blur-sm border ${
                         t.sender === 'user' 
                         ? 'bg-blue-600/20 border-blue-500/30 text-blue-100' 
                         : 'bg-slate-800/60 border-slate-700/50 text-slate-200'
                      }`}>
                         {t.text}
                      </div>
                    </div>
                 ))}
                 {transcripts.length === 0 && (
                    <div className="text-center text-slate-500 text-sm mt-10">
                      Start speaking to practice...
                    </div>
                 )}
               </div>
            </div>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-0 left-0 right-0 p-8 flex justify-center items-center gap-6 z-20 bg-gradient-to-t from-slate-950 to-transparent">
        <button 
          onClick={() => setShowTranscript(!showTranscript)}
          className={`p-4 rounded-full transition-all border ${
            showTranscript ? 'bg-slate-800 text-white border-slate-700' : 'bg-transparent text-slate-500 border-slate-800'
          }`}
        >
          <MessageSquare size={24} />
        </button>

        <button 
          onClick={onDisconnect}
          className="p-6 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg shadow-red-900/30 transition-all hover:scale-105 active:scale-95"
        >
          <PhoneOff size={32} />
        </button>

        {/* Note: Real mute would need to be passed into hook */}
        <button 
          className="p-4 rounded-full bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed opacity-50"
          title="Mute not implemented in demo"
        >
           {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
      </div>
    </div>
  );
};

export default ActiveSession;