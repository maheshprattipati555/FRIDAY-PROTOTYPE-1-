import React, { useState, useEffect, useMemo } from 'react';
import { Cloud, Sun, CloudRain, Clock, CheckCircle, Circle, Trash2, Zap, Save, Youtube, MessageCircle, Chrome, Terminal, BarChart3, TrendingUp, Mic } from 'lucide-react';
import { WeatherData, Timer, TodoItem, ChatMessage } from '../types';

// --- 1. SPEED DIAL WIDGET (Cleaned Up) ---
export const SpeedDialWidget: React.FC<{ onLaunch: (app: string) => void }> = ({ onLaunch }) => {
  const apps = [
    { name: 'whatsapp', icon: MessageCircle, label: 'COMMS' },
    { name: 'youtube', icon: Youtube, label: 'VISION' },
    { name: 'google', icon: Chrome, label: 'NET' },
  ];

  return (
    <div className="bg-black/40 border border-cyan-900/30 p-3 rounded-lg backdrop-blur-md">
      <div className="text-xs text-cyan-500/70 mb-2 font-bold tracking-widest flex items-center gap-2">
        <Zap size={12} /> RAPID LAUNCH
      </div>
      <div className="grid grid-cols-3 gap-2">
        {apps.map((app) => (
          <button
            key={app.name}
            onClick={() => onLaunch(app.name)}
            className="flex flex-col items-center justify-center p-2 rounded bg-cyan-900/10 border border-cyan-500/20 hover:bg-cyan-500/20 hover:border-cyan-400 transition-all group h-16"
          >
            <app.icon size={18} className="text-cyan-400 group-hover:text-white mb-1" />
            <span className="text-[9px] text-cyan-600 group-hover:text-cyan-200 uppercase tracking-wider">{app.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// --- 2. INTELLIGENCE FEED WIDGET (Updated for User & Jarvis) ---
export const IntelFeedWidget: React.FC<{ 
    lastMessage: ChatMessage | undefined, 
    isThinking: boolean, 
    liveFeed: { text: string, source: 'user' | 'jarvis' } 
}> = ({ lastMessage, isThinking, liveFeed }) => {
    
    // Determine if we should show a graph based on keywords
    const showGraph = useMemo(() => {
        if (!liveFeed.text) return false;
        const text = liveFeed.text.toLowerCase();
        return text.includes('%') || text.includes('$') || text.match(/\d+/) || text.includes('increase') || text.includes('stat');
    }, [liveFeed.text]);

    const isUser = liveFeed.source === 'user';

    return (
        <div className="bg-black/40 border border-cyan-900/30 p-0 rounded-lg backdrop-blur-md flex flex-col h-64 overflow-hidden relative">
            {/* Header */}
            <div className="p-3 border-b border-cyan-900/30 flex justify-between items-center bg-black/20">
                <div className="text-xs text-cyan-500/70 font-bold tracking-widest flex items-center gap-2">
                    <Terminal size={12} /> INTELLIGENCE FEED
                </div>
                {isThinking && <span className="text-[9px] text-cyan-400 animate-pulse">PROCESSING...</span>}
            </div>

            {/* Content Area */}
            <div className="flex-1 p-3 overflow-y-auto custom-scrollbar flex flex-col gap-3">
                
                {/* Visual Indicator of who is talking */}
                <div className="flex items-center gap-2 mb-1">
                    {isUser ? (
                        <div className="flex items-center gap-1 text-[10px] text-white/70">
                            <Mic size={10} /> <span>COMMANDER</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1 text-[10px] text-cyan-500/70">
                            <Zap size={10} /> <span>JARVIS</span>
                        </div>
                    )}
                </div>

                {/* The Text Reply */}
                <div className={`text-xs font-mono leading-relaxed transition-colors duration-300 ${isUser ? 'text-white' : 'text-cyan-100'}`}>
                    {liveFeed.text ? (
                        <span className="animate-fade-in">{liveFeed.text}</span>
                    ) : isThinking ? (
                        <span className="text-cyan-700 animate-pulse">Decrypting inbound transmission...</span>
                    ) : (
                        <span className="text-gray-600 italic">System Idle. Awaiting query.</span>
                    )}
                </div>

                {/* The "Graph" Section (Conditionally Rendered) */}
                {showGraph && !isThinking && !isUser && (
                    <div className="mt-2 pt-2 border-t border-cyan-900/30 animate-fade-in">
                        <div className="flex items-center gap-2 mb-2">
                            <BarChart3 size={10} className="text-cyan-400" />
                            <span className="text-[9px] text-cyan-500 tracking-wider">DATA VISUALIZATION</span>
                        </div>
                        
                        <div className="flex items-end gap-1 h-16 w-full">
                            {[45, 70, 30, 85, 55, 90, 40].map((h, i) => (
                                <div key={i} className="flex-1 flex flex-col justify-end gap-1 group">
                                    <div 
                                        style={{ height: `${h}%` }} 
                                        className="w-full bg-cyan-500/20 border-t border-cyan-400 rounded-t-sm transition-all duration-500 group-hover:bg-cyan-400/40"
                                    ></div>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-between text-[8px] text-cyan-700 mt-1 font-mono">
                            <span>T-001</span>
                            <span>ANALYSIS</span>
                            <span>PROJECTION</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Decorative Corner Elements */}
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-500/50"></div>
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-500/50"></div>
        </div>
    );
};

// --- 3. QUICK NOTES WIDGET ---
export const QuickNotesWidget: React.FC = () => {
  const [note, setNote] = useState(() => localStorage.getItem('jarvis_quick_note') || '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    localStorage.setItem('jarvis_quick_note', note);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="bg-black/40 border border-cyan-900/30 p-3 rounded-lg backdrop-blur-md flex flex-col h-32">
      <div className="flex justify-between items-center mb-2">
        <div className="text-xs text-cyan-500/70 font-bold tracking-widest flex items-center gap-2">
          <Save size={12} /> MEMORY BANK
        </div>
        {saved && <span className="text-[10px] text-green-400 animate-pulse">SAVED</span>}
      </div>
      <textarea
        className="flex-1 bg-black/50 border border-cyan-900/30 rounded p-2 text-xs text-cyan-300 font-mono resize-none focus:outline-none focus:border-cyan-500/50 custom-scrollbar"
        placeholder="// Enter data fragment..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={handleSave}
      />
    </div>
  );
};

// --- EXISTING WIDGETS ---

export const WeatherWidget: React.FC<{ data: WeatherData | null }> = ({ data }) => {
  if (!data) return (
    <div className="bg-black/40 border border-cyan-900/30 p-3 rounded-lg animate-pulse h-24 flex items-center justify-center text-xs text-cyan-700">
      SCANNING ATMOSPHERE...
    </div>
  );
  return (
    <div className="bg-black/40 border border-cyan-900/30 p-3 rounded-lg backdrop-blur-md">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-2xl font-bold text-white">{data.temperature}°C</div>
          <div className="text-xs text-cyan-400 uppercase tracking-wider">{data.condition}</div>
          <div className="text-[10px] text-gray-500 mt-1">{data.location}</div>
        </div>
        {data.condition.toLowerCase().includes('cloud') ? <Cloud className="text-cyan-400" /> : 
         data.condition.toLowerCase().includes('rain') ? <CloudRain className="text-blue-400" /> : 
         <Sun className="text-yellow-400" />}
      </div>
    </div>
  );
};

export const TimerWidget: React.FC<{ timers: Timer[], onCancel: (id: string) => void }> = ({ timers, onCancel }) => {
  return (
    <div className="bg-black/40 border border-cyan-900/30 p-3 rounded-lg backdrop-blur-md">
      <div className="flex items-center gap-2 text-xs text-cyan-500/70 mb-2 font-bold tracking-widest">
        <Clock size={12} /> CHRONOMETER
      </div>
      <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar">
        {timers.length === 0 ? (
          <div className="text-[10px] text-gray-600 italic py-2 text-center">NO ACTIVE TIMERS</div>
        ) : (
          timers.map(timer => (
            <div key={timer.id} className="flex items-center justify-between bg-black/40 p-2 rounded border border-cyan-900/20">
              <div>
                <div className="text-xs text-cyan-300">{timer.label}</div>
                <div className="font-mono text-lg text-white leading-none">
                  {Math.floor(timer.remaining / 60)}:{(timer.remaining % 60).toString().padStart(2, '0')}
                </div>
              </div>
              <button onClick={() => onCancel(timer.id)} className="text-red-500 hover:text-red-400">
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const TodoWidget: React.FC<{ todos: TodoItem[] }> = ({ todos }) => {
  return (
    <div className="bg-black/40 border border-cyan-900/30 p-3 rounded-lg backdrop-blur-md flex-1">
      <div className="flex items-center gap-2 text-xs text-cyan-500/70 mb-2 font-bold tracking-widest">
        <CheckCircle size={12} /> PROTOCOLS
      </div>
      <div className="space-y-1">
        {todos.length === 0 ? (
            <div className="text-[10px] text-gray-600 italic text-center py-4">ALL TASKS COMPLETE</div>
        ) : (
            todos.map(todo => (
            <div key={todo.id} className="flex items-center gap-2 text-xs text-cyan-200 p-1 hover:bg-cyan-900/10 rounded cursor-pointer group">
                {todo.completed ? <CheckCircle size={12} className="text-green-500" /> : <Circle size={12} className="text-cyan-700 group-hover:text-cyan-400" />}
                <span className={todo.completed ? 'line-through opacity-50' : ''}>{todo.text}</span>
            </div>
            ))
        )}
      </div>
    </div>
  );
};