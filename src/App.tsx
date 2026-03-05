/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Timer, 
  Zap, 
  RefreshCcw, 
  Info, 
  ChevronRight,
  Target,
  BarChart3
} from 'lucide-react';

// --- Types ---

interface Color {
  r: number;
  g: number;
  b: number;
}

interface GameState {
  level: number;
  score: number;
  timeLeft: number;
  status: 'idle' | 'playing' | 'gameover';
  gridSize: number;
  lastDiff: number;
  bestScore: number;
}

// --- Utilities ---

const rgbToHex = (c: Color) => {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`.toUpperCase();
};

const generateColor = (): Color => ({
  r: Math.floor(Math.random() * 200) + 20, // Avoid too dark/light
  g: Math.floor(Math.random() * 200) + 20,
  b: Math.floor(Math.random() * 200) + 20,
});

const getDifferentColor = (base: Color, diff: number): Color => {
  // Randomly decide which channel to shift, or all
  const factor = Math.random() > 0.5 ? 1 : -1;
  const shift = diff * factor;
  
  return {
    r: Math.max(0, Math.min(255, base.r + shift)),
    g: Math.max(0, Math.min(255, base.g + shift)),
    b: Math.max(0, Math.min(255, base.b + shift)),
  };
};

// --- Components ---

export default function App() {
  const [game, setGame] = useState<GameState>({
    level: 1,
    score: 0,
    timeLeft: 30,
    status: 'idle',
    gridSize: 3, // Start with 3x3
    lastDiff: 0,
    bestScore: Number(localStorage.getItem('chroma_best') || 0),
  });

  const [colors, setColors] = useState<{ base: Color; diff: Color; targetIdx: number }>({
    base: { r: 0, g: 0, b: 0 },
    diff: { r: 0, g: 0, b: 0 },
    targetIdx: -1,
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startNewLevel = useCallback((currentLevel: number) => {
    // Grid size logic: starts at 3x3, goes to 5x5 at level 5, then stays or grows slowly
    let size = 3;
    if (currentLevel > 10) size = 6;
    else if (currentLevel > 4) size = 5;
    else if (currentLevel > 2) size = 4;

    // Difficulty logic: color difference decreases as level increases
    const diff = Math.max(2, Math.floor(50 / (1 + currentLevel * 0.2)));
    
    const base = generateColor();
    const targetColor = getDifferentColor(base, diff);
    const targetIdx = Math.floor(Math.random() * (size * size));

    setColors({ base, diff: targetColor, targetIdx });
    setGame(prev => ({ ...prev, gridSize: size, lastDiff: diff }));
  }, []);

  const startGame = () => {
    setGame(prev => ({
      ...prev,
      level: 1,
      score: 0,
      timeLeft: 30,
      status: 'playing',
    }));
    startNewLevel(1);
  };

  const handleBlockClick = (index: number) => {
    if (game.status !== 'playing') return;

    if (index === colors.targetIdx) {
      // Correct!
      const nextLevel = game.level + 1;
      setGame(prev => ({
        ...prev,
        level: nextLevel,
        score: prev.score + Math.max(1, Math.floor(prev.timeLeft / 5)),
        timeLeft: Math.min(30, prev.timeLeft + 2), // Bonus time
      }));
      startNewLevel(nextLevel);
    } else {
      // Wrong! Penalty
      setGame(prev => ({
        ...prev,
        timeLeft: Math.max(0, prev.timeLeft - 5),
      }));
    }
  };

  useEffect(() => {
    if (game.status === 'playing') {
      timerRef.current = setInterval(() => {
        setGame(prev => {
          if (prev.timeLeft <= 0) {
            if (timerRef.current) clearInterval(timerRef.current);
            const finalScore = prev.score;
            if (finalScore > prev.bestScore) {
              localStorage.setItem('chroma_best', String(finalScore));
            }
            return { ...prev, status: 'gameover', bestScore: Math.max(prev.bestScore, finalScore) };
          }
          return { ...prev, timeLeft: prev.timeLeft - 0.1 };
        });
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [game.status]);

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 max-w-5xl mx-auto">
      {/* Header Section - Editorial Style */}
      <header className="mb-8 border-b-2 border-[#141414] pb-4 flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h1 className="font-display text-5xl md:text-7xl italic leading-none">Chroma Vision</h1>
          <p className="font-mono text-xs uppercase tracking-widest mt-2 opacity-60">
            Art Student Perception Challenge // v1.0.4
          </p>
        </div>
        <div className="flex gap-8 font-mono text-sm">
          <div className="flex flex-col items-end">
            <span className="opacity-50 uppercase text-[10px]">Best Score</span>
            <span className="text-xl font-bold">{game.bestScore}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="opacity-50 uppercase text-[10px]">Current Level</span>
            <span className="text-xl font-bold">{game.level}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Stats & Info */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Timer & Score Widget */}
          <div className="bg-[#141414] text-[#E4E3E0] p-6 rounded-none flex flex-col gap-4 shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]">
            <div className="flex justify-between items-center border-b border-white/20 pb-2">
              <div className="flex items-center gap-2">
                <Timer size={18} className="text-emerald-400" />
                <span className="font-mono uppercase text-xs">Time Remaining</span>
              </div>
              <span className={`text-2xl font-mono ${game.timeLeft < 5 ? 'text-red-500 animate-pulse' : ''}`}>
                {game.timeLeft.toFixed(1)}s
              </span>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Trophy size={18} className="text-amber-400" />
                <span className="font-mono uppercase text-xs">Total Score</span>
              </div>
              <span className="text-4xl font-display italic">{game.score}</span>
            </div>
          </div>

          {/* Visualization / Explanation */}
          <div className="border-2 border-[#141414] p-6 bg-white/50 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 size={18} />
              <h3 className="font-mono uppercase text-xs font-bold">Chromatic Analysis</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs font-mono">
                <span>Base Color</span>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 border border-black" style={{ backgroundColor: rgbToHex(colors.base) }} />
                  <span>{rgbToHex(colors.base)}</span>
                </div>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span>Target Color</span>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 border border-black" style={{ backgroundColor: rgbToHex(colors.diff) }} />
                  <span>{rgbToHex(colors.diff)}</span>
                </div>
              </div>
              
              <div className="pt-4 border-t border-black/10">
                <div className="flex justify-between text-[10px] font-mono uppercase opacity-60 mb-1">
                  <span>Difficulty Delta</span>
                  <span>{game.lastDiff} units</span>
                </div>
                <div className="w-full bg-black/10 h-1.5 overflow-hidden">
                  <motion.div 
                    className="h-full bg-[#141414]"
                    initial={{ width: '100%' }}
                    animate={{ width: `${(game.lastDiff / 50) * 100}%` }}
                  />
                </div>
                <p className="text-[10px] mt-2 leading-relaxed opacity-70 italic">
                  * As the delta decreases, the RGB variance becomes nearly imperceptible to the untrained eye.
                </p>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-auto hidden lg:block">
            <div className="flex items-start gap-3 opacity-60">
              <Info size={16} className="mt-1 shrink-0" />
              <p className="text-xs leading-relaxed">
                艺术生色彩敏感度测试：在网格中找出那个颜色略有不同的色块。随着等级提升，色彩差异将缩小至极限。
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Game Grid */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center min-h-[400px]">
          <AnimatePresence mode="wait">
            {game.status === 'idle' && (
              <motion.div 
                key="idle"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center"
              >
                <div className="mb-8 relative">
                  <div className="absolute -inset-4 border-2 border-dashed border-black/20 rounded-full animate-spin-slow" />
                  <Target size={80} strokeWidth={1} className="mx-auto text-[#141414]" />
                </div>
                <h2 className="text-3xl font-display italic mb-4">Ready to test your vision?</h2>
                <button 
                  onClick={startGame}
                  className="group relative px-12 py-4 bg-[#141414] text-[#E4E3E0] font-mono uppercase tracking-widest text-sm hover:bg-emerald-600 transition-colors"
                >
                  Start Challenge
                  <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 group-hover:translate-x-1 transition-transform" />
                </button>
              </motion.div>
            )}

            {game.status === 'playing' && (
              <motion.div 
                key="playing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full max-w-[500px] aspect-square"
              >
                <div 
                  className="grid gap-2 w-full h-full"
                  style={{ 
                    gridTemplateColumns: `repeat(${game.gridSize}, 1fr)`,
                    gridTemplateRows: `repeat(${game.gridSize}, 1fr)`
                  }}
                >
                  {Array.from({ length: game.gridSize * game.gridSize }).map((_, i) => (
                    <motion.button
                      key={`${game.level}-${i}`}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: i * 0.01 }}
                      whileHover={{ scale: 0.98 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleBlockClick(i)}
                      className="w-full h-full rounded-sm shadow-sm border border-black/5"
                      style={{ 
                        backgroundColor: i === colors.targetIdx ? rgbToHex(colors.diff) : rgbToHex(colors.base) 
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {game.status === 'gameover' && (
              <motion.div 
                key="gameover"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center bg-white border-4 border-[#141414] p-12 shadow-[16px_16px_0px_0px_rgba(20,20,20,1)]"
              >
                <Zap size={48} className="mx-auto mb-6 text-amber-500" />
                <h2 className="text-5xl font-display italic mb-2">Game Over</h2>
                <p className="font-mono text-sm uppercase mb-8 opacity-60">Session Terminated</p>
                
                <div className="grid grid-cols-2 gap-8 mb-12">
                  <div className="text-left border-l-2 border-black pl-4">
                    <span className="block text-[10px] font-mono uppercase opacity-50">Final Score</span>
                    <span className="text-4xl font-bold">{game.score}</span>
                  </div>
                  <div className="text-left border-l-2 border-black pl-4">
                    <span className="block text-[10px] font-mono uppercase opacity-50">Levels Cleared</span>
                    <span className="text-4xl font-bold">{game.level - 1}</span>
                  </div>
                </div>

                <button 
                  onClick={startGame}
                  className="flex items-center justify-center gap-2 w-full py-4 bg-[#141414] text-[#E4E3E0] font-mono uppercase tracking-widest text-sm hover:bg-emerald-600 transition-colors"
                >
                  <RefreshCcw size={16} />
                  Try Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer / Meta */}
      <footer className="mt-12 pt-4 border-t border-[#141414]/10 flex justify-between items-center font-mono text-[10px] opacity-40">
        <span>&copy; 2026 CHROMA VISION SYSTEMS</span>
        <div className="flex gap-4">
          <span>LATENCY: 14MS</span>
          <span>PERCEPTION: OPTIMIZED</span>
        </div>
      </footer>

      {/* Custom Styles for Animation */}
      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 12s linear infinite;
        }
      `}</style>
    </div>
  );
}
