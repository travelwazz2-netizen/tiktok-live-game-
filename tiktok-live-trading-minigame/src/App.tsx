import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TradingChart } from './components/TradingChart';
import { GiftTable } from './components/GiftTable';
import { ImpactParticles } from './components/ImpactParticles';
import { Candle, Timeframe, TIMEFRAME_MS, LONG_GIFTS, SHORT_GIFTS, Gift, SideConfig } from './types';
import { MessageSquare, Gift as GiftIcon, TrendingUp, TrendingDown, Clock, Info, Settings, Link as LinkIcon, ExternalLink, Volume2, Swords, Trophy, Pause } from 'lucide-react';
import { voiceService } from './services/voiceService';
import { BattleSetup } from './components/BattleSetup';

const INITIAL_PRICE = 1000.00;

export default function App() {
  const [currentPrice, setCurrentPrice] = useState(INITIAL_PRICE);
  const [baseCandles, setBaseCandles] = useState<Candle[]>([]);
  const [timeframe, setTimeframe] = useState<Timeframe>('1m');
  const [lastAction, setLastAction] = useState<{ type: 'long' | 'short', amount: number, label: string } | null>(null);
  
  const [chatInput, setChatInput] = useState('');
  const [recentEvents, setRecentEvents] = useState<{ id: number, text: string, type: 'chat' | 'gift' }[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [tiktokId, setTiktokId] = useState('');
  const [isImpactActive, setIsImpactActive] = useState(false);
  const [impactType, setImpactType] = useState<'long' | 'short' | null>(null);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [showBattleSetup, setShowBattleSetup] = useState(false);
  const [longConfig, setLongConfig] = useState<SideConfig>({ name: 'BULLS', logo: '🐂', color: '#00f2ea' });
  const [shortConfig, setShortConfig] = useState<SideConfig>({ name: 'BEARS', logo: '🐻', color: '#ff0050' });
  const [lastRawEvent, setLastRawEvent] = useState<any>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  
  const current1mCandleRef = useRef<Candle | null>(null);
  const isPausedRef = useRef(isPaused);
  const isVoiceEnabledRef = useRef(isVoiceEnabled);
  const eventIdCounter = useRef(0);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    isVoiceEnabledRef.current = isVoiceEnabled;
  }, [isVoiceEnabled]);

  useEffect(() => {
    const now = Date.now();
    const roundedTime = Math.floor(now / TIMEFRAME_MS['1m']) * TIMEFRAME_MS['1m'];
    const initialCandle: Candle = {
      timestamp: roundedTime,
      open: INITIAL_PRICE,
      high: INITIAL_PRICE,
      low: INITIAL_PRICE,
      close: INITIAL_PRICE,
    };
    current1mCandleRef.current = initialCandle;
    setBaseCandles([initialCandle]);
  }, []);

  const displayCandles = React.useMemo(() => {
    if (timeframe === '1m') return baseCandles;
    const interval = TIMEFRAME_MS[timeframe];
    const aggregated: Candle[] = [];
    let currentAgg: Candle | null = null;

    baseCandles.forEach(c => {
      const bucketTime = Math.floor(c.timestamp / interval) * interval;
      if (!currentAgg || currentAgg.timestamp !== bucketTime) {
        if (currentAgg) aggregated.push(currentAgg);
        currentAgg = { ...c, timestamp: bucketTime };
      } else {
        currentAgg.high = Math.max(currentAgg.high, c.high);
        currentAgg.low = Math.min(currentAgg.low, c.low);
        currentAgg.close = c.close;
      }
    });
    if (currentAgg) aggregated.push(currentAgg);
    return aggregated;
  }, [baseCandles, timeframe]);

  const updatePrice = (delta: number, label: string, type: 'long' | 'short', excitement: 'low' | 'medium' | 'high' | 'legendary' = 'low', cost?: number) => {
    if (isPausedRef.current) return;

    setCurrentPrice(prev => {
      const next = prev + delta;
      if (current1mCandleRef.current) {
        current1mCandleRef.current.close = next;
        current1mCandleRef.current.high = Math.max(current1mCandleRef.current.high, next);
        current1mCandleRef.current.low = Math.min(current1mCandleRef.current.low, next);
        setBaseCandles(prevCandles => {
          const newCandles = [...prevCandles];
          newCandles[newCandles.length - 1] = { ...current1mCandleRef.current! };
          return newCandles;
        });
      }
      return next;
    });
    setLastAction({ type, amount: delta, label });
    
    // Trigger visual impact ONLY for top 2 expensive gifts (high or legendary excitement)
    if (excitement === 'high' || excitement === 'legendary') {
      setIsImpactActive(true);
      setImpactType(type);
      setTimeout(() => setIsImpactActive(false), excitement === 'legendary' ? 800 : 400);
    }

    if (isVoiceEnabledRef.current) {
      voiceService.speak(label, excitement, cost);
    }

    setTimeout(() => setLastAction(null), 2000);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const roundedTime = Math.floor(now / TIMEFRAME_MS['1m']) * TIMEFRAME_MS['1m'];
      if (current1mCandleRef.current && roundedTime > current1mCandleRef.current.timestamp) {
        const prevClose = current1mCandleRef.current.close;
        const newCandle: Candle = {
          timestamp: roundedTime,
          open: prevClose,
          high: prevClose,
          low: prevClose,
          close: prevClose,
        };
        current1mCandleRef.current = newCandle;
        setBaseCandles(prev => [...prev.slice(-1000), newCandle]);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let eventSource: EventSource;

    const connect = () => {
      setConnectionStatus('connecting');
      eventSource = new EventSource('/api/events');
      
      eventSource.onopen = () => {
        console.log('SSE Connection Opened');
        setConnectionStatus('connected');
      };

      eventSource.onerror = (err) => {
        console.error('SSE Connection Error:', err);
        setConnectionStatus('error');
        eventSource.close();
        // Try to reconnect after 5 seconds
        setTimeout(connect, 5000);
      };

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          setLastRawEvent(payload);
          const { type, data } = payload;
          
          if (type === 'chat' || type === 'comment') {
            const text = (data.comment || data.text || '').toLowerCase().trim();
            if (text.includes('!long') || text === 'long') {
              updatePrice(0.5, `${data.nickname} says long`, 'long', 'low');
              addEvent(`${data.nickname}: long`, 'chat');
            } else if (text.includes('!short') || text.includes('!shot') || text === 'short' || text === 'shot') {
              updatePrice(-0.5, `${data.nickname} says short`, 'short', 'low');
              addEvent(`${data.nickname}: short`, 'chat');
            }
          } else if (type === 'gift') {
            const rawGiftName = data.giftName || data.gift_name || '';
            // Robust cleaning: remove "Gift " prefix, trim, and handle smart quotes
            const giftName = rawGiftName
              .replace(/^Gift\s+/i, '')
              .replace(/[‘’]/g, "'") // Normalize smart quotes
              .replace(/[“”]/g, '"')
              .trim();
            
            const longGift = LONG_GIFTS.find(g => 
              g.name.toLowerCase().replace(/[‘’]/g, "'") === giftName.toLowerCase()
            );
            const shortGift = SHORT_GIFTS.find(g => 
              g.name.toLowerCase().replace(/[‘’]/g, "'") === giftName.toLowerCase()
            );
            
            if (longGift) {
              const excitement = longGift.cost >= 1000 ? 'legendary' : longGift.cost >= 100 ? 'high' : 'medium';
              updatePrice(longGift.impact, `${data.nickname} sent ${giftName}`, 'long', excitement, longGift.cost);
              addEvent(`${data.nickname} sent ${giftName}`, 'gift');
            } else if (shortGift) {
              const excitement = shortGift.cost >= 1000 ? 'legendary' : shortGift.cost >= 100 ? 'high' : 'medium';
              updatePrice(shortGift.impact, `${data.nickname} sent ${giftName}`, 'short', excitement, shortGift.cost);
              addEvent(`${data.nickname} sent ${giftName}`, 'gift');
            }
          }
        } catch (err) {
          console.error('Error parsing SSE event:', err);
        }
      };
    };

    connect();
    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  const addEvent = (text: string, type: 'chat' | 'gift') => {
    const id = ++eventIdCounter.current;
    setRecentEvents(prev => [{ id, text, type }, ...prev].slice(0, 10));
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    await fetch('/api/tiktok/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'chat',
        data: { comment: chatInput, nickname: 'Simulator' }
      })
    });
    setChatInput('');
  };

  const handleGiftClick = async (gift: Gift) => {
    await fetch('/api/tiktok/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'gift',
        data: { giftName: gift.name, nickname: 'Simulator' }
      })
    });
  };

  return (
    <div className="min-h-screen bg-[#010101] text-white font-sans selection:bg-tiktok-cyan selection:text-black">
      {/* Navigation / Header */}
      <nav className="border-b border-white/10 bg-[#010101]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center overflow-hidden">
              <div className="w-full h-full bg-gradient-to-br from-tiktok-cyan to-tiktok-red opacity-80" />
            </div>
            <h1 className="text-xl font-black tracking-tighter italic">
              TIKTOK <span className="text-tiktok-cyan">LIVE</span> <span className="text-tiktok-red">TRADER</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-black/40 rounded-full border border-white/5">
              <div className={`w-2 h-2 rounded-full animate-pulse ${
                connectionStatus === 'connected' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 
                connectionStatus === 'connecting' ? 'bg-amber-400' : 'bg-red-400'
              }`} />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'connecting' ? 'Connecting...' : 'Offline'}
              </span>
            </div>
            <button 
              onClick={() => setIsVoiceEnabled(!isVoiceEnabled)}
              className={`p-2 rounded-full transition-colors ${isVoiceEnabled ? 'text-tiktok-cyan' : 'text-slate-500'}`}
              title={isVoiceEnabled ? "Disable Voice" : "Enable Voice"}
            >
              <Volume2 className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setShowSettings(true)}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
            <div className="bg-tiktok-red px-3 py-1 rounded-full text-[10px] font-bold animate-pulse">
              LIVE
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Chart Section */}
        <div className="lg:col-span-8 space-y-6">
          {/* Battle Header */}
          <div className="tiktok-card p-6 flex items-center justify-between bg-gradient-to-r from-tiktok-cyan/5 via-transparent to-tiktok-red/5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-tiktok-cyan/10 flex items-center justify-center text-4xl border-2 border-tiktok-cyan/20 shadow-[0_0_20px_rgba(0,242,234,0.2)]">
                {longConfig.logo}
              </div>
              <div>
                <div className="text-tiktok-cyan font-black italic text-2xl tracking-tighter leading-none">{longConfig.name}</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Long Position</div>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="text-4xl font-black italic tracking-tighter text-white/20">VS</div>
              <button 
                onClick={() => setShowBattleSetup(true)}
                className="mt-2 flex items-center gap-2 bg-white/5 hover:bg-white/10 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors"
              >
                <Swords className="w-3 h-3" /> Edit Battle
              </button>
            </div>

            <div className="flex items-center gap-4 text-right">
              <div>
                <div className="text-tiktok-red font-black italic text-2xl tracking-tighter leading-none">{shortConfig.name}</div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Short Position</div>
              </div>
              <div className="w-16 h-16 rounded-full bg-tiktok-red/10 flex items-center justify-center text-4xl border-2 border-tiktok-red/20 shadow-[0_0_20px_rgba(255,0,80,0.2)]">
                {shortConfig.logo}
              </div>
            </div>
          </div>

          <motion.div 
            animate={isImpactActive ? {
              x: [0, -4, 4, -4, 4, 0],
              y: [0, 2, -2, 2, -2, 0],
              transition: { duration: 0.3 }
            } : {}}
            className={`tiktok-card p-1 overflow-hidden relative transition-all duration-300 ${
              isImpactActive 
                ? impactType === 'long' 
                  ? 'ring-2 ring-tiktok-cyan shadow-[0_0_30px_rgba(0,242,234,0.4)]' 
                  : 'ring-2 ring-tiktok-red shadow-[0_0_30px_rgba(255,0,80,0.4)]'
                : ''
            }`}
          >
            {isPaused && (
              <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-30 flex items-center justify-center">
                <div className="bg-white text-black px-6 py-3 rounded-2xl font-black italic flex items-center gap-3 shadow-2xl">
                  <Pause className="w-6 h-6" /> BATTLE PAUSED
                </div>
              </div>
            )}
            <div className="absolute top-4 left-4 z-10 flex items-center gap-3">
              <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Current Price</div>
                <div className="text-xl font-mono font-bold text-tiktok-cyan">
                  ${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md p-1 rounded-lg border border-white/10">
                {(['1m', '5m', '15m', '1h'] as Timeframe[]).map(tf => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                      timeframe === tf ? 'bg-white text-black' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tf.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[450px] md:h-[600px] relative">
              <TradingChart data={displayCandles} currentPrice={currentPrice} timeframe={timeframe} />
              
              {/* Impact Flash Overlay */}
              <AnimatePresence>
                {isImpactActive && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.15 }}
                      exit={{ opacity: 0 }}
                      className={`absolute inset-0 z-[5] pointer-events-none ${
                        impactType === 'long' ? 'bg-tiktok-cyan' : 'bg-tiktok-red'
                      }`}
                    />
                    <ImpactParticles type={impactType!} />
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Action Feedback Overlay */}
            <AnimatePresence>
              {lastAction && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.5 }}
                  className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 px-8 py-4 rounded-3xl font-black text-4xl shadow-[0_0_50px_rgba(0,0,0,0.5)] pointer-events-none border-4 ${
                    lastAction.type === 'long' 
                      ? 'bg-tiktok-cyan/20 text-tiktok-cyan border-tiktok-cyan/50' 
                      : 'bg-tiktok-red/20 text-tiktok-red border-tiktok-red/50'
                  }`}
                >
                  {lastAction.type === 'long' ? '🚀' : '📉'} {lastAction.amount > 0 ? '+' : ''}{lastAction.amount}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          
          {/* Chat Simulation (Moved here for better space usage if needed, but keeping it in sidebar for now) */}
        </div>

        {/* Interaction Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Chat Simulation */}
          <div className="tiktok-card p-5">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-2">
              <MessageSquare className="w-3 h-3" /> Live Chat
            </h2>
            <form onSubmit={handleChatSubmit} className="relative">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type '!long' or '!short'..."
                className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-2 text-xs focus:outline-none focus:border-tiktok-cyan transition-colors"
              />
              <button 
                type="submit"
                className="absolute right-1 top-1 bottom-1 px-4 bg-white text-black rounded-full font-bold text-[10px] hover:bg-tiktok-cyan transition-colors"
              >
                SEND
              </button>
            </form>
          </div>

          {/* Compact Gift List (The "Side List") */}
          <div className="tiktok-card p-5 flex flex-col max-h-[500px]">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
              <GiftIcon className="w-3 h-3" /> Balanced Gift List
            </h2>
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
              {/* Long Gifts */}
              <div className="space-y-2">
                <div className="text-[9px] font-black text-tiktok-cyan uppercase tracking-widest border-b border-tiktok-cyan/20 pb-1">Long Positions</div>
                {LONG_GIFTS.map((gift) => (
                  <button
                    key={gift.name}
                    onClick={() => handleGiftClick(gift)}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5 hover:border-tiktok-cyan/30 transition-all group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg group-hover:scale-110 transition-transform">{gift.icon}</span>
                      <div className="text-left">
                        <div className="text-[10px] font-bold text-white leading-none">{gift.name}</div>
                        <div className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">{gift.cost} Coins</div>
                      </div>
                    </div>
                    <div className="text-tiktok-cyan font-black text-xs">+{gift.impact}</div>
                  </button>
                ))}
              </div>

              {/* Short Gifts */}
              <div className="space-y-2">
                <div className="text-[9px] font-black text-tiktok-red uppercase tracking-widest border-b border-tiktok-red/20 pb-1">Short Positions</div>
                {SHORT_GIFTS.map((gift) => (
                  <button
                    key={gift.name}
                    onClick={() => handleGiftClick(gift)}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5 hover:border-tiktok-red/30 transition-all group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg group-hover:scale-110 transition-transform">{gift.icon}</span>
                      <div className="text-left">
                        <div className="text-[10px] font-bold text-white leading-none">{gift.name}</div>
                        <div className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">{gift.cost} Coins</div>
                      </div>
                    </div>
                    <div className="text-tiktok-red font-black text-xs">{gift.impact}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Feed */}
          <div className="tiktok-card p-5 flex flex-col h-[200px]">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-2">
              <Clock className="w-3 h-3" /> Activity Feed
            </h2>
            <div className="space-y-2 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <AnimatePresence initial={false}>
                {recentEvents.map((event) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-start gap-2 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className={`w-0.5 h-6 rounded-full shrink-0 ${event.type === 'gift' ? 'bg-amber-400' : 'bg-tiktok-cyan'}`} />
                    <div className="text-[10px] text-slate-300 leading-tight">
                      {event.text}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tiktok-card w-full max-w-md p-8 relative z-10"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black italic">CONNECTION <span className="text-tiktok-cyan">SETUP</span></h2>
                <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">TikTok Username</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">@</span>
                    <input 
                      type="text" 
                      value={tiktokId}
                      onChange={(e) => setTiktokId(e.target.value)}
                      placeholder="username"
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-4 py-3 text-white focus:outline-none focus:border-tiktok-cyan"
                    />
                  </div>
                </div>

                <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
                    <LinkIcon className="w-4 h-4" /> TikFinity Integration
                  </div>
                  <div className="text-xs text-slate-400 leading-relaxed">
                    TikFinity is the easiest way to connect. Go to <strong>TikFinity.com</strong>:
                    <ol className="list-decimal list-inside mt-2 space-y-1">
                      <li>Go to <strong>Actions & Events</strong></li>
                      <li>Create a new <strong>Webhook</strong> action</li>
                      <li>Paste the URL below into the <strong>Webhook URL</strong> field</li>
                      <li>Set <strong>Method</strong> to POST</li>
                      <li>Add events for <strong>Chat</strong> and <strong>Gifts</strong></li>
                    </ol>
                  </div>
                  <div className="bg-black/40 p-3 rounded-lg font-mono text-[10px] text-indigo-300 break-all">
                    {window.location.origin}/webhook
                  </div>
                  <div className="text-[9px] text-slate-500 italic">
                    Alternative: {window.location.origin}/api/tiktok/event
                  </div>
                  <a 
                    href="https://tikfinity.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-white hover:text-tiktok-cyan transition-colors"
                  >
                    OPEN TIKFINITY <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {lastRawEvent && (
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Last Signal Received
                    </div>
                    <pre className="bg-black/40 p-3 rounded-lg font-mono text-[9px] text-slate-400 overflow-x-auto max-h-32">
                      {JSON.stringify(lastRawEvent, null, 2)}
                    </pre>
                  </div>
                )}

                <div className="pt-4 border-t border-white/10">
                  <button 
                    onClick={async () => {
                      await fetch('/webhook', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          type: 'chat',
                          data: { nickname: 'System Test', comment: 'Connection is working!' }
                        })
                      });
                    }}
                    className="w-full py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-500/20 transition-all"
                  >
                    SEND TEST SIGNAL
                  </button>
                </div>

                <button 
                  onClick={() => setShowSettings(false)}
                  className="w-full py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest hover:bg-tiktok-cyan transition-all"
                >
                  SAVE & CONNECT
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="max-w-7xl mx-auto mt-12 p-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-[10px] font-bold tracking-widest uppercase">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-tiktok-cyan animate-pulse" />
            System Online
          </div>
          <div className="flex items-center gap-2">
            <Info className="w-3 h-3" />
            Interactive Simulation
          </div>
        </div>
        <div>© 2026 TikTok Live Trading Minigame</div>
      </footer>
      <AnimatePresence>
        {showBattleSetup && (
          <BattleSetup
            longConfig={longConfig}
            shortConfig={shortConfig}
            onUpdateLong={setLongConfig}
            onUpdateShort={setShortConfig}
            onClose={() => setShowBattleSetup(false)}
            isPaused={isPaused}
            onTogglePause={() => setIsPaused(!isPaused)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
