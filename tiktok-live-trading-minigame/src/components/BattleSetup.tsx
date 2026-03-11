import React from 'react';
import { SideConfig } from '../types';
import { X, Save, Trophy, Swords, Pause, Play } from 'lucide-react';

interface BattleSetupProps {
  longConfig: SideConfig;
  shortConfig: SideConfig;
  onUpdateLong: (config: SideConfig) => void;
  onUpdateShort: (config: SideConfig) => void;
  onClose: () => void;
  isPaused: boolean;
  onTogglePause: () => void;
}

export const BattleSetup: React.FC<BattleSetupProps> = ({
  longConfig,
  shortConfig,
  onUpdateLong,
  onUpdateShort,
  onClose,
  isPaused,
  onTogglePause
}) => {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="tiktok-card w-full max-w-2xl overflow-hidden">
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-tiktok-cyan/10 to-tiktok-red/10">
          <div className="flex items-center gap-3">
            <Swords className="text-white w-6 h-6" />
            <h2 className="text-2xl font-black italic tracking-tighter">BATTLE <span className="text-tiktok-cyan">SETUP</span></h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Long Side Setup */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-tiktok-cyan font-black italic uppercase text-sm">
                <Trophy className="w-4 h-4" /> Long Side (Bullish)
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Name</label>
                  <input
                    type="text"
                    value={longConfig.name}
                    onChange={(e) => onUpdateLong({ ...longConfig, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-tiktok-cyan transition-colors"
                    placeholder="e.g. BULLS"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Logo Emoji</label>
                  <input
                    type="text"
                    value={longConfig.logo}
                    onChange={(e) => onUpdateLong({ ...longConfig, logo: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-tiktok-cyan transition-colors text-center text-2xl"
                    placeholder="🐂"
                  />
                </div>
              </div>
            </div>

            {/* Short Side Setup */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-tiktok-red font-black italic uppercase text-sm">
                <Trophy className="w-4 h-4" /> Short Side (Bearish)
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Name</label>
                  <input
                    type="text"
                    value={shortConfig.name}
                    onChange={(e) => onUpdateShort({ ...shortConfig, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-tiktok-red transition-colors"
                    placeholder="e.g. BEARS"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Logo Emoji</label>
                  <input
                    type="text"
                    value={shortConfig.logo}
                    onChange={(e) => onUpdateShort({ ...shortConfig, logo: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-tiktok-red transition-colors text-center text-2xl"
                    placeholder="🐻"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex items-center justify-between">
            <button
              onClick={onTogglePause}
              className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-black italic transition-all ${
                isPaused 
                ? 'bg-tiktok-cyan text-black hover:scale-105' 
                : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
              {isPaused ? 'START BATTLE' : 'PAUSE BATTLE'}
            </button>

            <button
              onClick={onClose}
              className="flex items-center gap-2 bg-white text-black px-8 py-3 rounded-2xl font-black italic hover:scale-105 transition-transform"
            >
              <Save className="w-5 h-5" />
              SAVE & START
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
