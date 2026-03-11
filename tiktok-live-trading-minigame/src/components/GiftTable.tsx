import React from 'react';
import { LONG_GIFTS, SHORT_GIFTS } from '../types';

export const GiftTable: React.FC = () => {
  return (
    <div className="tiktok-card p-8">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-black italic tracking-tighter">
          GIFT <span className="text-tiktok-cyan">IMPACT</span> <span className="text-tiktok-red">GUIDE</span>
        </h2>
        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-white/5 px-3 py-1 rounded-full">
          Interactive Rules
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Long Gifts */}
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b border-tiktok-cyan/20 pb-4">
            <div className="w-10 h-10 rounded-full bg-tiktok-cyan/10 flex items-center justify-center text-tiktok-cyan">
              📈
            </div>
            <div>
              <h3 className="text-tiktok-cyan font-black italic text-lg leading-none">LONG POSITION</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Price Goes Up</p>
            </div>
          </div>
          
          <div className="space-y-2">
            {LONG_GIFTS.map((gift) => (
              <div key={gift.name} className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-tiktok-cyan/30 transition-colors group">
                <div className="flex items-center gap-4">
                  <span className="text-3xl group-hover:scale-125 transition-transform">{gift.icon}</span>
                  <div>
                    <div className="text-white font-bold text-sm">{gift.name}</div>
                    <div className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">{gift.cost} Coins</div>
                  </div>
                </div>
                <div className="text-tiktok-cyan font-black text-lg">+{gift.impact}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Short Gifts */}
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b border-tiktok-red/20 pb-4">
            <div className="w-10 h-10 rounded-full bg-tiktok-red/10 flex items-center justify-center text-tiktok-red">
              📉
            </div>
            <div>
              <h3 className="text-tiktok-red font-black italic text-lg leading-none">SHORT POSITION</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Price Goes Down</p>
            </div>
          </div>
          
          <div className="space-y-2">
            {SHORT_GIFTS.map((gift) => (
              <div key={gift.name} className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-tiktok-red/30 transition-colors group">
                <div className="flex items-center gap-4">
                  <span className="text-3xl group-hover:scale-125 transition-transform">{gift.icon}</span>
                  <div>
                    <div className="text-white font-bold text-sm">{gift.name}</div>
                    <div className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">{gift.cost} Coins</div>
                  </div>
                </div>
                <div className="text-tiktok-red font-black text-lg">{gift.impact}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-6 bg-tiktok-cyan/5 border border-tiktok-cyan/10 rounded-2xl">
          <h4 className="text-tiktok-cyan font-black italic mb-3 uppercase">Chat Commands</h4>
          <ul className="space-y-3">
            <li className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Type <span className="text-white font-bold">"long"</span></span>
              <span className="text-tiktok-cyan font-bold">+0.5</span>
            </li>
            <li className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Type <span className="text-white font-bold">"short"</span></span>
              <span className="text-tiktok-red font-bold">-0.5</span>
            </li>
          </ul>
        </div>
        
        <div className="p-6 bg-tiktok-red/5 border border-tiktok-red/10 rounded-2xl">
          <h4 className="text-tiktok-red font-black italic mb-3 uppercase">Live Multiplier</h4>
          <p className="text-[10px] text-slate-400 leading-relaxed font-bold uppercase tracking-widest">
            Gifts have 10x more impact than chat messages. Coordinate with your audience to create massive candles!
          </p>
        </div>
      </div>
    </div>
  );
};
