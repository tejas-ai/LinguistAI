import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SessionConfig, TranscriptItem } from '../types';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audio-utils';

export const useLiveSession = (config: SessionConfig) => {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [volume, setVolume] = useState(0); // 0-1 range for simple UI feedback if needed
  
  // Audio Context Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  
  // State for visualizer
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  // Playback Timing
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Session Management
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  const connect = useCallback(async () => {
    setError(null);
    
    try {
      // 1. Initialize Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      
      const inputCtx = new AudioContextClass({ sampleRate: 16000 });
      const outputCtx = new AudioContextClass({ sampleRate: 24000 });
      
      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      // 2. Setup Analyser for Visuals (using output context for user to see what AI says + user feedback if needed)
      // Actually, for a conversation, visualizing the OUTPUT (AI voice) is usually more engaging for the "Partner" feel,
      // but showing user input volume confirms they are being heard. Let's visualize the AI output primarily, 
      // but we could swap based on who is talking. For now, let's attach to output.
      const analyserNode = outputCtx.createAnalyser();
      analyserNode.fftSize = 512;
      analyserNode.smoothingTimeConstant = 0.5;
      outputAnalyserRef.current = analyserNode;
      setAnalyser(analyserNode);

      // 3. Request Microphone Access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // 4. Initialize Gemini Client
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const systemInstruction = `You are a friendly, patient, and encouraging language tutor helping the user practice ${config.language}. 
      The user's proficiency level is ${config.proficiency}. 
      The topic of conversation is ${config.topic}. 
      Engage in a natural spoken conversation. 
      If the user makes a significant grammar mistake, gently correct them, but prioritize flow and confidence. 
      Keep responses concise and suitable for spoken conversation.`;

      // 5. Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: systemInstruction,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }, // Options: Puck, Charon, Kore, Fenrir, Zephyr
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            console.log('Session connected');
            setIsConnected(true);
            
            // Setup Audio Input Stream only after connection
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
            
            inputSourceRef.current = source;
            processorRef.current = processor;
          },
          onmessage: async (msg: LiveServerMessage) => {
             // Handle interruptions
             if (msg.serverContent?.interrupted) {
                activeSourcesRef.current.forEach(src => {
                  try { src.stop(); } catch (e) {}
                });
                activeSourcesRef.current.clear();
                nextStartTimeRef.current = 0;
             }

             // Handle Audio Output
             const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (audioData) {
               if (outputCtx.state === 'suspended') {
                  await outputCtx.resume();
               }

               const audioBuffer = await decodeAudioData(
                 base64ToUint8Array(audioData),
                 outputCtx
               );

               const source = outputCtx.createBufferSource();
               source.buffer = audioBuffer;
               source.connect(analyserNode);
               analyserNode.connect(outputCtx.destination);

               // Scheduling
               const currentTime = outputCtx.currentTime;
               // If next start time is in the past, reset it to now
               if (nextStartTimeRef.current < currentTime) {
                 nextStartTimeRef.current = currentTime;
               }

               source.start(nextStartTimeRef.current);
               
               // Advance time
               nextStartTimeRef.current += audioBuffer.duration;
               
               // Track source
               activeSourcesRef.current.add(source);
               source.onended = () => {
                 activeSourcesRef.current.delete(source);
               };
             }

             // Handle Transcriptions
             // The API documentation structure implies transcription events might come separately or within turnComplete
             // Let's handle generic transcription chunks if available
             const outputTrans = msg.serverContent?.outputTranscription;
             const inputTrans = msg.serverContent?.inputTranscription;
             const turnComplete = msg.serverContent?.turnComplete;

             if (outputTrans?.text || inputTrans?.text) {
               setTranscripts(prev => {
                  const newTranscripts = [...prev];
                  const text = outputTrans?.text || inputTrans?.text || '';
                  const sender = outputTrans ? 'model' : 'user';
                  
                  const last = newTranscripts[newTranscripts.length - 1];
                  if (last && last.sender === sender && !last.isComplete) {
                     last.text += text;
                  } else {
                     newTranscripts.push({
                       id: Date.now().toString(),
                       sender,
                       text,
                       isComplete: false
                     });
                  }
                  
                  if (turnComplete && last && last.sender === sender) {
                    last.isComplete = true;
                  }
                  
                  return newTranscripts;
               });
             }
          },
          onclose: () => {
            console.log('Session closed');
            setIsConnected(false);
          },
          onerror: (err) => {
            console.error('Session error:', err);
            setError("Connection error detected.");
            setIsConnected(false);
          }
        }
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to initialize session");
      setIsConnected(false);
    }
  }, [config]);

  const disconnect = useCallback(() => {
    // 1. Close Live Session
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => {
         // session.close() is not explicitly documented in the provided snippets as a standard method for the returned object
         // from connect(), but we should clean up audio nodes.
         // According to guidelines: "Use session.close() to close the connection".
         try {
            session.close();
         } catch(e) {
            console.warn("Could not close session gracefully", e);
         }
      });
      sessionPromiseRef.current = null;
    }

    // 2. Stop Audio Tracks
    if (inputSourceRef.current?.mediaStream) {
       inputSourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
    }
    
    // 3. Disconnect Audio Nodes
    inputSourceRef.current?.disconnect();
    processorRef.current?.disconnect();
    
    // 4. Close Contexts
    inputAudioContextRef.current?.close();
    outputAudioContextRef.current?.close();

    setIsConnected(false);
    setAnalyser(null);
    setTranscripts([]);
  }, []);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connect,
    disconnect,
    isConnected,
    error,
    analyser,
    transcripts
  };
};