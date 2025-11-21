import React from 'react';
import { Upload, Image as ImageIcon, Music, RefreshCw } from 'lucide-react';
import { CustomAssets } from '../types';

interface AssetManagerProps {
  assets: CustomAssets;
  setAssets: React.Dispatch<React.SetStateAction<CustomAssets>>;
}

export const AssetManager: React.FC<AssetManagerProps> = ({ assets, setAssets }) => {
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: keyof CustomAssets) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAssets(prev => ({ ...prev, [type]: url }));
    }
  };

  const resetAsset = (type: keyof CustomAssets) => {
    setAssets(prev => ({ ...prev, [type]: null }));
  };

  return (
    <div className="bg-slate-900/90 border-r border-slate-700 p-6 w-full md:w-80 flex flex-col gap-6 h-full overflow-y-auto backdrop-blur-md z-20 absolute md:relative left-0 top-0 md:block hidden">
      <div className="space-y-2">
        <h2 className="text-2xl font-tech text-cyan-400">Engine Config</h2>
        <p className="text-slate-400 text-sm">Customize your assets below. Updates apply on next run.</p>
      </div>

      {/* Player Asset */}
      <div className="space-y-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
        <div className="flex justify-between items-center">
          <label className="font-semibold flex items-center gap-2 text-slate-200">
            <ImageIcon size={16} className="text-blue-400" />
            Player Sprite
          </label>
          {assets.playerImage && (
            <button onClick={() => resetAsset('playerImage')} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
              <RefreshCw size={12} /> Reset
            </button>
          )}
        </div>
        <div className="relative group">
            <input 
                type="file" 
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'playerImage')}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-slate-600 rounded-lg p-4 text-center hover:border-cyan-500 transition-colors bg-slate-900/50">
                {assets.playerImage ? (
                    <div className="flex flex-col items-center">
                        <img src={assets.playerImage} alt="Preview" className="w-12 h-12 object-contain mb-2" />
                        <span className="text-xs text-green-400">Custom Loaded</span>
                    </div>
                ) : (
                    <div className="flex flex-col items-center text-slate-500">
                        <Upload size={24} className="mb-2" />
                        <span className="text-xs">Default: Blue Orb</span>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Obstacle Asset */}
      <div className="space-y-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
        <div className="flex justify-between items-center">
            <label className="font-semibold flex items-center gap-2 text-slate-200">
                <ImageIcon size={16} className="text-orange-400" />
                Obstacle Texture
            </label>
            {assets.obstacleImage && (
                <button onClick={() => resetAsset('obstacleImage')} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                <RefreshCw size={12} /> Reset
                </button>
            )}
        </div>
        <div className="relative group">
            <input 
                type="file" 
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'obstacleImage')}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-slate-600 rounded-lg p-4 text-center hover:border-orange-500 transition-colors bg-slate-900/50">
                {assets.obstacleImage ? (
                    <div className="flex flex-col items-center">
                        <img src={assets.obstacleImage} alt="Preview" className="w-8 h-12 object-cover mb-2" />
                        <span className="text-xs text-green-400">Custom Loaded</span>
                    </div>
                ) : (
                    <div className="flex flex-col items-center text-slate-500">
                        <Upload size={24} className="mb-2" />
                        <span className="text-xs">Default: Fire Pillar</span>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Audio Asset */}
      <div className="space-y-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
         <div className="flex justify-between items-center">
            <label className="font-semibold flex items-center gap-2 text-slate-200">
                <Music size={16} className="text-purple-400" />
                Impact Sound
            </label>
            {assets.audioFile && (
                <button onClick={() => resetAsset('audioFile')} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                <RefreshCw size={12} /> Reset
                </button>
            )}
        </div>
        <div className="relative group">
            <input 
                type="file" 
                accept="audio/*"
                onChange={(e) => handleFileChange(e, 'audioFile')}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-slate-600 rounded-lg p-4 text-center hover:border-purple-500 transition-colors bg-slate-900/50">
                {assets.audioFile ? (
                    <div className="flex flex-col items-center">
                        <Music size={24} className="mb-2 text-green-400" />
                        <span className="text-xs text-green-400">Custom Loaded</span>
                    </div>
                ) : (
                    <div className="flex flex-col items-center text-slate-500">
                        <Upload size={24} className="mb-2" />
                        <span className="text-xs">Default: Synth Thud</span>
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="mt-auto pt-6 text-xs text-slate-500">
        <p>Accepts PNG, JPG, SVG for images.</p>
        <p>MP3, WAV for audio.</p>
      </div>
    </div>
  );
};
