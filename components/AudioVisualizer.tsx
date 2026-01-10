import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
  barColor?: string;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ 
  analyser, 
  isActive, 
  barColor = '#60A5FA' 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size to match display size for sharpness
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const bufferLength = analyser ? analyser.frequencyBinCount : 0;
    const dataArray = analyser ? new Uint8Array(bufferLength) : new Uint8Array(0);

    const render = () => {
      if (!isActive) {
        ctx.clearRect(0, 0, rect.width, rect.height);
        // Draw a flat line or simple idle animation
        ctx.beginPath();
        ctx.moveTo(0, rect.height / 2);
        ctx.lineTo(rect.width, rect.height / 2);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.stroke();
        return;
      }

      if (analyser) {
        analyser.getByteFrequencyData(dataArray);
      }

      ctx.clearRect(0, 0, rect.width, rect.height);

      const barWidth = (rect.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      // Draw mirrored visualization from center
      const centerX = rect.width / 2;
      
      // We only use a subset of the frequency data for better visuals (low to mid frequencies)
      const meaningfulDataLength = Math.floor(bufferLength * 0.4); 
      
      // Calculate average volume for a glow effect
      let sum = 0;
      for (let i = 0; i < meaningfulDataLength; i++) {
        sum += dataArray[i];
      }
      const avgVolume = sum / meaningfulDataLength;
      
      // Draw Glow
      const gradient = ctx.createRadialGradient(
        centerX, 
        rect.height / 2, 
        10, 
        centerX, 
        rect.height / 2, 
        100 + avgVolume
      );
      gradient.addColorStop(0, `${barColor}40`); // Transparent center
      gradient.addColorStop(1, 'transparent');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, rect.width, rect.height);


      // Draw Bars
      ctx.fillStyle = barColor;
      
      // We'll draw bars symmetrically around the center
      const barsToDraw = 40; // Number of bars on one side
      const step = Math.floor(meaningfulDataLength / barsToDraw);
      const widthPerBar = rect.width / (barsToDraw * 2 + 1);
      const gap = widthPerBar * 0.2;
      const actualBarWidth = widthPerBar - gap;

      for (let i = 0; i < barsToDraw; i++) {
        const valueIndex = i * step;
        const value = dataArray[valueIndex] || 0;
        
        // Scale height
        barHeight = (value / 255) * (rect.height * 0.8);
        if (barHeight < 4) barHeight = 4; // Minimum height

        const y = (rect.height - barHeight) / 2;

        // Right side
        ctx.fillRect(centerX + (i * widthPerBar) + gap/2, y, actualBarWidth, barHeight);
        
        // Left side
        ctx.fillRect(centerX - ((i + 1) * widthPerBar) + gap/2, y, actualBarWidth, barHeight);
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [analyser, isActive, barColor]);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full"
      style={{ width: '100%', height: '100%' }}
    />
  );
};

export default AudioVisualizer;