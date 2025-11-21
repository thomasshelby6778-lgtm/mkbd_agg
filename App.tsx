import React, { useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { AssetManager } from './components/AssetManager';
import { GameState, CustomAssets } from './types';
import { Settings, X } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState<number>(0);
  const [showSidebar, setShowSidebar] = useState<boolean>(false);
  
  const [assets, setAssets] = useState<CustomAssets>({
    playerImage: null,
    obstacleImage: null,
    audioFile: null
  });

  return (
    <div className="relative w-full h-screen bg-slate-950 overflow-hidden flex">
      
      {/* Mobile/Sidebar Toggle */}
      <button 
        onClick={(e) => { e.stopPropagation(); setShowSidebar(!showSidebar); }}
        className="absolute top-4 left-4 z-50 p-2 bg-slate-800/80 rounded-full text-cyan-400 border border-cyan-500/50 hover:bg-slate-700 md:hidden backdrop-blur-sm"
      >
        {showSidebar ? <X size={24} /> : <Settings size={24} />}
      </button>

      {/* Asset Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-40 transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${showSidebar ? 'translate-x-0' : '-translate-x-full'} md:flex`}>
        <AssetManager assets={assets} setAssets={setAssets} />
      </div>

      {/* Game Area */}
      <div className="flex-1 relative h-full">
        <GameCanvas 
            gameState={gameState} 
            setGameState={setGameState} 
            score={score} 
            setScore={setScore}
            assets={assets}
        />

        {/* HUD / UI Overlays */}
        <div className="absolute top-0 w-full p-8 pointer-events-none flex justify-center">
            <div className="font-tech text-6xl font-bold text-white drop-shadow-[0_0_10px_rgba(0,0,0,0.8)] stroke-black">
                {score}
            </div>
        </div>

        {/* Start Screen Overlay */}
        {gameState === GameState.MENU && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/40 backdrop-blur-[2px]">
                <div className="text-center animate-pulse">
                    <h1 className="text-5xl md:text-7xl font-tech text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-4 drop-shadow-lg">
                        NEON WINGS
                    </h1>
                    <p className="text-xl text-slate-200 font-semibold tracking-widest">PRESS SPACE OR TAP TO START</p>
                </div>
            </div>
        )}

        {/* Game Over Overlay */}
        {gameState === GameState.GAME_OVER && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-auto bg-black/70 backdrop-blur-sm z-30">
                <div className="bg-slate-900/90 p-8 rounded-2xl border border-red-500/50 text-center shadow-[0_0_50px_rgba(220,38,38,0.3)] max-w-sm w-full mx-4">
                    <h2 className="text-4xl font-tech text-red-500 mb-2">SYSTEM FAILURE</h2>
                    <p className="text-slate-400 mb-6">COLLISION DETECTED</p>
                    
                    <div className="bg-slate-800 rounded-lg p-4 mb-8">
                        <p className="text-sm text-slate-500 uppercase tracking-wider">Final Score</p>
                        <p className="text-5xl font-bold text-white">{score}</p>
                    </div>

                    <button 
                        onClick={() => {
                             setScore(0);
                             setGameState(GameState.PLAYING);
                        }}
                        className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xl rounded-lg uppercase tracking-widest transition-all shadow-lg hover:shadow-cyan-500/25 font-tech"
                    >
                        Reboot System
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default App;
