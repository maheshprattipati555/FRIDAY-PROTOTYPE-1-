import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Preferences } from '@capacitor/preferences';
import { App as CapacitorApp } from '@capacitor/app';
import { JarvisService } from './services/jarvisService';
import SetupWizard from './components/SetupWizard';
import ProfileSetup from './components/ProfileSetup'; // <--- NEW COMPONENT
import JarvisOrb from './components/JarvisOrb';
import VisionOverlay from './components/VisionOverlay';
import HologramMode from './components/HologramMode';
import { WeatherWidget, TimerWidget, TodoWidget, SpeedDialWidget, QuickNotesWidget, IntelFeedWidget } from './components/Widgets';
import { LogEntry, WeatherData, Timer, TodoItem, ToolCallData, ChatMessage, UserProfile } from './types'; // Ensure UserProfile is in types.ts or define locally
import { Mic, Power, Video, VideoOff, Keyboard, Terminal, Send, Zap, Box } from 'lucide-react';

// --- INTERFACES ---
interface AppConfig { native: (cmd: string) => string; web: (cmd: string) => string; }

// --- APP LIBRARY ---
const APP_LIBRARY: Record<string, AppConfig> = {
  'whatsapp': { native: (cmd) => 'whatsapp://send', web: (cmd) => 'https://web.whatsapp.com' },
  'instagram': { native: (cmd) => 'instagram://', web: (cmd) => 'https://www.instagram.com' },
  'twitter': { native: (cmd) => 'twitter://', web: (cmd) => 'https://twitter.com' },
  'youtube': { native: (cmd) => cmd ? `vnd.youtube://results?search_query=${encodeURIComponent(cmd)}` : 'vnd.youtube://', web: (cmd) => `https://www.youtube.com/results?search_query=${encodeURIComponent(cmd)}` },
  'spotify': { native: (cmd) => `spotify:search:${encodeURIComponent(cmd)}`, web: (cmd) => `https://open.spotify.com/search/$` },
  'google': { native: (cmd) => `googlechrome://www.google.com/search?q=${encodeURIComponent(cmd)}`, web: (cmd) => `https://www.google.com/search?q=${encodeURIComponent(cmd)}` },
  'maps': { native: (cmd) => `geo:0,0?q=${encodeURIComponent(cmd)}`, web: (cmd) => `https://maps.google.com/?q=${encodeURIComponent(cmd)}` },
  'settings': { native: () => 'android.settings.SETTINGS', web: () => '' },
  'camera': { native: () => 'camera:', web: () => '' },
  'gallery': { native: () => 'content://media/internal/images/media', web: () => '' },
  'calendar': { native: () => 'content://com.android.calendar/time/', web: () => 'https://calendar.google.com' },
  'clock': { native: () => 'content://com.android.deskclock/clock', web: () => '' },
  'amazon': { native: () => 'com.amazon.mobile.shopping.web://', web: () => 'https://amazon.in' },
  'flipkart': { native: () => 'flipkart://', web: () => 'https://flipkart.com' },
  'zomato': { native: () => 'zomato://', web: () => 'https://zomato.com' },
  'swiggy': { native: () => 'swiggy://', web: () => 'https://swiggy.com' }
};

// --- HELPER COMPONENTS ---
const FormattedMessage: React.FC<{ text: string }> = ({ text }) => {
  const blocks = text.split(/(```[\s\S]*?```)/g);
  return (
    <div className="text-sm leading-relaxed">
      {blocks.map((block, index) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          return (
            <div key={index} className="my-3 rounded-md overflow-hidden border border-gray-700 bg-[#0d1117] shadow-sm">
               <div className="p-3 overflow-x-auto custom-scrollbar"><pre className="font-mono text-xs text-gray-300 whitespace-pre">{block.slice(3, -3).trim()}</pre></div>
            </div>
          );
        }
        return <span key={index}>{block}</span>;
      })}
    </div>
  );
};

const ArcReactor: React.FC<{ isActive: boolean; audioLevel: number }> = ({ isActive, audioLevel }) => {
    const pulse = 1 + (audioLevel / 100); 
    return (
        <div className="relative flex items-center justify-center w-64 h-64 transition-opacity duration-1000 ease-in-out" style={{ opacity: isActive ? 1 : 0.3 }}>
            <div className="absolute inset-0 bg-cyan-500/20 blur-[60px] rounded-full animate-pulse" />
            <div className="absolute w-56 h-56 rounded-full border border-cyan-900/50 border-dashed animate-[spin_10s_linear_infinite]"></div>
            <div className="absolute w-52 h-52 rounded-full border-2 border-cyan-800/30 animate-[spin_15s_linear_infinite_reverse]"></div>
            <div className="absolute w-40 h-40 rounded-full border-4 border-t-cyan-400 border-r-cyan-500/30 border-b-cyan-400 border-l-cyan-500/30 animate-[spin_3s_linear_infinite] shadow-[0_0_20px_cyan]" />
            <div className="absolute w-32 h-32 rounded-full border border-white/20 flex items-center justify-center">
                <div className="w-28 h-28 rounded-full border border-dashed border-cyan-300/40 animate-[spin_20s_linear_infinite]" />
            </div>
            <div className="relative w-20 h-20 bg-white rounded-full shadow-[0_0_40px_#22d3ee] flex items-center justify-center z-10 transition-transform duration-75" style={{ transform: `scale(${pulse})` }}>
                <div className="absolute inset-0 bg-cyan-100 rounded-full blur-sm" />
            </div>
            <div className="absolute -bottom-12 text-center">
                 <div className="text-cyan-400 text-[10px] tracking-[0.3em] font-bold animate-pulse">{isActive ? "F.R.I.D.A.Y. ONLINE" : "SYSTEM STANDBY"}</div>
            </div>
        </div>
    );
};

const WelcomeAnimation: React.FC<{ userName: string; onComplete: () => void }> = ({ userName, onComplete }) => {
  const [text, setText] = useState('');
  const fullText = `WELCOME BACK, ${userName.toUpperCase()}. SYSTEMS ONLINE.`;
  useEffect(() => {
    let i = 0;
    const typing = setInterval(() => {
      setText(fullText.substring(0, i + 1));
      i++;
      if (i === fullText.length) { clearInterval(typing); setTimeout(onComplete, 1500); }
    }, 50);
    return () => clearInterval(typing);
  }, []);
  return (
    <div className="h-screen w-screen bg-black flex flex-col items-center justify-center text-jarvis-blue font-mono z-50 absolute top-0 left-0">
      <div className="mt-8 text-xl tracking-[0.2em] drop-shadow-[0_0_10px_rgba(0,216,255,0.8)]">{text}<span className="animate-pulse">_</span></div>
    </div>
  );
};

// --- DASHBOARD ---
const Dashboard: React.FC<{ apiKey: string; onLogout: () => void; userProfile: any }> = ({ apiKey, onLogout, userProfile }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [timers, setTimers] = useState<Timer[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [hologramMode, setHologramMode] = useState(false);
  const [hologramLibraryVisible, setHologramLibraryVisible] = useState(true);
  const [currentHologramShape, setCurrentHologramShape] = useState<string>('reactor');
  const [currentMood, setCurrentMood] = useState('NEUTRAL'); 
  const [contextData, setContextData] = useState({ timeOfDay: 'Day', activity: 'Idle' });
  const [isTypeMode, setIsTypeMode] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [liveFeed, setLiveFeed] = useState<{ text: string; source: 'user' | 'jarvis' }>({ text: '', source: 'jarvis' });

  const jarvisRef = useRef<JarvisService | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const thinkingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastContextUpdate = useRef<number>(0);
  const isTypeModeRef = useRef(isTypeMode);

  useEffect(() => { isTypeModeRef.current = isTypeMode; }, [isTypeMode]);

  useEffect(() => {
      const checkContext = () => {
          const hour = new Date().getHours();
          let timeOfDay = 'Night';
          if (hour >= 5 && hour < 12) timeOfDay = 'Morning';
          else if (hour >= 12 && hour < 17) timeOfDay = 'Afternoon';
          else if (hour >= 17 && hour < 22) timeOfDay = 'Evening';
          setContextData(prev => ({ ...prev, timeOfDay }));
      };
      checkContext();
      const interval = setInterval(checkContext, 60000); 
      return () => clearInterval(interval);
  }, []);

  const addLog = useCallback((message: string, source: LogEntry['source'], type: LogEntry['type'] = 'text') => {
    setLogs(prev => [...prev, { timestamp: new Date(), source, message, type }].slice(-50));
  }, []);

  const addChatMessage = useCallback((text: string, role: 'user' | 'model' | 'system', isStreaming: boolean = false, isSystemEvent: boolean = false) => {
    setChatHistory(prev => {
        if (role === 'model' || role === 'system') setIsThinking(false);
        const lastMsg = prev[prev.length - 1];
        if (isStreaming && role === 'model' && lastMsg && lastMsg.role === 'model') {
            return [...prev.slice(0, -1), { ...lastMsg, text: lastMsg.text + text, timestamp: new Date() }];
        }
        return [...prev, { id: Math.random().toString(36).substring(7), role, text, timestamp: new Date(), isSystemEvent }];
    });
  }, []);

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [logs]);
  useEffect(() => { if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: 'smooth' }); }, [chatHistory, isTypeMode, isThinking]);
  useEffect(() => { if (jarvisRef.current) jarvisRef.current.setAudioOutputEnabled(!isTypeMode); }, [isTypeMode, isConnected]);

  const handleCancelTimer = (id: string) => {
      setTimers(prev => prev.filter(t => t.id !== id));
      addLog("Timer manually cancelled.", "user");
  };

  const handleLaunchApp = async (appName: string, command: string = '') => {
      const appKey = appName.toLowerCase();
      let matchKey = Object.keys(APP_LIBRARY).find(k => appKey.includes(k));
      if (!matchKey) { matchKey = 'google'; addLog(`App not found. Searching ${appName}...`, 'system', 'tool'); } 
      else { addLog(`Launching ${matchKey.toUpperCase()}...`, 'system', 'tool'); }
      
      const config = APP_LIBRARY[matchKey];
      const nativeLink = config.native(command);
      const webLink = config.web(command);
      try {
          const { completed } = await CapacitorApp.openUrl({ url: nativeLink });
          if (!completed && webLink) window.open(webLink, '_blank');
      } catch (e) { if (webLink) window.open(webLink, '_blank'); }
      setActiveApp(appName);
  };

  const handleToolCall = async (toolCall: ToolCallData): Promise<any> => {
    const { name, args } = toolCall;
    switch (name) {
      case 'setTimer':
        setTimers(prev => [...prev, { id: Math.random().toString(), label: args.label || 'Timer', duration: args.seconds, remaining: args.seconds, status: 'running' }]);
        return { success: true, message: `Timer set for ${args.seconds} seconds.` };
      case 'cancelTimer':
        setTimers(prev => prev.filter(t => !args.label || t.label.includes(args.label)));
        return { success: true, message: `Stopped timer.` };
      case 'getWeather': return { temperature: 22, condition: 'Clear', location: args.location };
      case 'launchApp': 
        await handleLaunchApp(args.appName, args.command);
        return { status: 'launched', app: args.appName };
      case 'googleSearch': {
        addLog(`Searching Network: "${args.query}"`, 'system', 'tool');
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(args.query)}`;
        window.open(searchUrl, '_blank');
        return { result: "Search results opened in browser for user visibility." };
      }
      case 'changeHologramShape':
          setCurrentHologramShape(args.shape.toLowerCase());
          setHologramMode(true);
          return { success: true };
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  };

  const handleMoodChange = useCallback((newMood: string) => {
      if (newMood !== currentMood) {
          setCurrentMood(newMood);
          if (isConnected && jarvisRef.current) {
              const now = Date.now();
              if (now - lastContextUpdate.current > 10000) {
                  lastContextUpdate.current = now;
                  jarvisRef.current.sendContextUpdate(`User appears ${newMood}.`);
              }
          }
      }
  }, [currentMood, isConnected, addLog]);

  const toggleConnection = async (forceState?: boolean) => {
    const targetState = forceState !== undefined ? forceState : !isConnected;
    if (!targetState) {
      await jarvisRef.current?.disconnect();
      setIsConnected(false);
      addLog("Systems powered down.", "system");
    } else {
      setIsConnecting(true);
      try {
          const service = new JarvisService(apiKey);
          jarvisRef.current = service;
          await service.connect(
              (msg, src, type, isStreaming) => {
                  if (type === 'turnComplete') { setIsThinking(false); return; }
                  if (type === 'text') setLiveFeed({ text: msg, source: src === 'user' ? 'user' : 'jarvis' });
                  if (type === 'text' && src === 'jarvis') { 
                      if (isTypeModeRef.current) addChatMessage(msg, 'model', isStreaming); 
                      if (!isStreaming) addLog(msg, src, type as any); 
                  }
                  else if (type === 'tool') { 
                      if (isTypeModeRef.current) addChatMessage(msg, 'system', false, true); 
                      addLog(msg, src, type); 
                  }
                  else { addLog(msg, src, type as any); }
              },
              handleToolCall,
              (level) => setAudioLevel(level),
              userProfile 
          );
          setIsConnected(true);
          addLog(`F.R.I.D.A.Y. engaged.`, "system");
      } catch (error) { console.error(error); addLog("Connection failed.", "system", "error"); } finally { setIsConnecting(false); }
    }
  };

  const toggleTypeMode = () => { if (!isConnected) toggleConnection(true).then(() => setIsTypeMode(true)); else setIsTypeMode(prev => !prev); };
  const toggleVisionMode = () => { if (!isConnected) toggleConnection(true).then(() => { setVideoEnabled(true); setHologramMode(false); }); else { setVideoEnabled(prev => !prev); setHologramMode(false); } };
  const toggleHologramMode = () => { if (!isConnected) toggleConnection(true).then(() => { setHologramMode(true); setVideoEnabled(false); }); else { setHologramMode(prev => !prev); } };

  const handleTextSubmit = async (e: React.FormEvent) => {
      e.preventDefault(); if (!inputText.trim()) return;
      if (!isConnected || !jarvisRef.current) { addLog("System offline.", "system"); return; }
      addChatMessage(inputText, 'user'); 
      setLiveFeed({ text: inputText, source: 'user' }); 
      setIsThinking(true);
      try { await jarvisRef.current.sendText(inputText); } catch (e) { setIsThinking(false); }
      setInputText('');
  };

  return (
    <div className="min-h-screen bg-jarvis-bg text-jarvis-blue font-mono relative overflow-hidden selection:bg-jarvis-blue selection:text-jarvis-bg">
      {videoEnabled && isConnected && ( <VisionOverlay isActive={videoEnabled} onLog={(msg) => addLog(msg, 'system')} audioLevel={audioLevel} onVideoFrame={(base64) => jarvisRef.current?.sendVideoFrame(base64)} onMoodChange={handleMoodChange} /> )}
      {hologramMode && isConnected && ( <HologramMode onClose={() => setHologramMode(false)} shape={currentHologramShape} showLibrary={hologramLibraryVisible} onSelectShape={() => setHologramLibraryVisible(false)} /> )}
      {!videoEnabled && !hologramMode && ( <div className="absolute inset-0 pointer-events-none"><div className="absolute inset-0 bg-[linear-gradient(rgba(0,216,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,216,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px]" /><div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(5,5,16,0.8)_100%)]" /></div> )}

      <div className={`relative z-10 flex flex-col h-screen p-4 md:p-6 max-w-7xl mx-auto transition-opacity duration-500 ${videoEnabled || hologramMode ? 'bg-black/10' : ''}`}>
        <header className="flex justify-between items-center mb-4 border-b border-jarvis-border/30 pb-4 bg-black/20 backdrop-blur-sm rounded-lg p-2">
          <div className="flex flex-col">
            <h1 className="text-2xl md:text-3xl font-bold tracking-widest text-white shadow-black drop-shadow-md" style={{ fontFamily: 'Rajdhani' }}>F.R.I.D.A.Y.</h1>
            <div className="flex items-center gap-2 text-xs text-jarvis-blue/60"><span className="w-2 h-2 bg-jarvis-blue rounded-full animate-pulse" /><span className="shadow-black drop-shadow-sm">STARK INDUSTRIES // MARK L</span></div>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right hidden md:block"><div className="text-xs text-gray-400">AUTHORIZED</div><div className="text-sm font-mono text-white">{userProfile.name.toUpperCase()}</div></div>
             <button onClick={onLogout} className="text-xs text-red-500 hover:text-red-400 border border-red-900/30 px-2 py-1 rounded hover:bg-red-500/10 transition-colors backdrop-blur-md bg-black/40">LOGOUT</button>
             <div className={`px-3 py-1 rounded border backdrop-blur-md bg-black/40 ${isConnected ? 'border-jarvis-blue text-jarvis-blue' : 'border-red-500/50 text-red-500'}`}>{isConnected ? 'ONLINE' : 'OFFLINE'}</div>
          </div>
        </header>

        <main className="flex-1 flex flex-col md:flex-row gap-6 relative overflow-y-auto min-h-0 custom-scrollbar">
          <div className={`w-full md:w-1/4 flex flex-col gap-4 z-20 transition-opacity duration-300 ${videoEnabled || hologramMode ? 'opacity-60' : 'opacity-100'}`}>
            <IntelFeedWidget lastMessage={chatHistory.filter(m => m.role === 'model').slice(-1)[0]} isThinking={isThinking} liveFeed={liveFeed} />
            <SpeedDialWidget onLaunch={handleLaunchApp} />
            <QuickNotesWidget />
            <WeatherWidget data={weather} />
          </div>
          <div className="w-full md:w-1/2 flex flex-col relative min-h-[300px] h-full pointer-events-none">
             {isTypeMode ? (
                 <div className="flex flex-col h-full bg-black/40 rounded-lg border border-jarvis-border/30 backdrop-blur-md overflow-hidden animate-fade-in pointer-events-auto">
                     <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                        {chatHistory.map((msg) => (
                           <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} ${msg.isSystemEvent ? 'justify-center' : ''}`}>
                              {msg.isSystemEvent ? (
                                  <div className="flex items-center gap-1.5 bg-jarvis-blue/10 border border-jarvis-blue/20 rounded-full px-3 py-1">
                                      <Zap className="w-3 h-3 text-yellow-400" />
                                      <span className="text-[10px] uppercase tracking-wider text-cyan-200">{msg.text.replace('Executing protocol:', '').trim()}</span>
                                  </div>
                              ) : (
                                  <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm shadow-md ${msg.role === 'user' ? 'bg-jarvis-blue/20 text-cyan-50 border border-jarvis-blue/30 rounded-tr-none' : 'bg-gray-800/90 text-gray-100 border border-gray-700 rounded-tl-none'}`}>
                                      <FormattedMessage text={msg.text} />
                                  </div>
                              )}
                           </div>
                        ))}
                        <div ref={chatEndRef} />
                     </div>
                     <div className="p-3 bg-black/60 border-t border-jarvis-border/30"><form onSubmit={handleTextSubmit} className="flex gap-2"><input type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="Type command..." className="flex-1 bg-black/40 border border-jarvis-blue/30 text-white font-mono text-sm p-3 rounded" /><button type="submit" disabled={!inputText.trim()} className="bg-jarvis-blue/10 text-jarvis-blue border border-jarvis-blue/30 p-3 rounded"><Send className="w-4 h-4" /></button></form></div>
                 </div>
             ) : (
                 !videoEnabled && !hologramMode && (
                 <div className="flex flex-col items-center justify-center h-full pointer-events-auto">
                     <ArcReactor isActive={isConnected} audioLevel={audioLevel} />
                 </div>
                 )
             )}
          </div>
          <div className={`w-full md:w-1/4 flex flex-col gap-4 z-20 transition-opacity duration-300 ${videoEnabled || hologramMode ? 'opacity-60' : 'opacity-100'}`}>
            <div className="flex justify-center py-2 bg-black/20 rounded-lg border border-cyan-900/20 min-h-[100px] items-center">
               <JarvisOrb isActive={isConnected} audioLevel={audioLevel} />
            </div>
            <TimerWidget timers={timers} onCancel={handleCancelTimer} />
            <TodoWidget todos={todos} />
          </div>
        </main>
        <footer className="mt-4 flex flex-col md:flex-row gap-4 items-stretch h-48 md:h-40 flex-shrink-0 z-20">
           <div className="flex-1 bg-black/60 border border-jarvis-border/30 rounded-lg p-3 font-mono text-xs overflow-y-auto custom-scrollbar relative backdrop-blur-md">
              <div className="sticky top-0 bg-black/80 backdrop-blur w-full pb-2 mb-2 border-b border-white/10 flex items-center gap-2"><Terminal className="w-3 h-3 text-jarvis-blue" /><span className="text-gray-400">SYSTEM OPERATIONS LOG</span></div>
              <div className="space-y-1">{logs.map((log, i) => (<div key={i} className={`flex gap-2 ${log.type === 'error' ? 'text-red-400' : log.source === 'user' ? 'text-white' : 'text-cyan-300'}`}><span className="text-gray-600">[{log.timestamp.toLocaleTimeString()}]</span><span className="uppercase opacity-70 w-16 text-[10px] tracking-wider">{log.source}</span><span>{log.message}</span></div>))}<div ref={logsEndRef} /></div>
           </div>
           <div className="w-full md:w-auto flex md:flex-col gap-2 justify-center min-w-[120px]">
              <button onClick={() => toggleConnection()} disabled={isConnecting} className={`flex-1 md:flex-auto flex items-center justify-center gap-2 p-4 rounded-lg border transition-all duration-300 hover:scale-[1.02] active:scale-95 backdrop-blur-md ${isConnected ? 'bg-red-500/10 border-red-500 text-red-500 hover:bg-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'bg-jarvis-blue/10 border-jarvis-blue text-jarvis-blue hover:bg-jarvis-blue/20 shadow-[0_0_15px_rgba(0,216,255,0.3)]'} disabled:opacity-50 disabled:cursor-not-allowed`}>{isConnecting ? (<div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />) : (isConnected ? <Power className="w-6 h-6" /> : <Mic className="w-6 h-6" />)}<span className="font-bold">{isConnected ? 'DISENGAGE' : 'INITIALIZE'}</span></button>
              <div className="flex gap-2 h-12">
                  <button onClick={toggleVisionMode} disabled={!isConnected} className={`flex-1 flex items-center justify-center rounded border transition-colors backdrop-blur-md ${videoEnabled ? 'bg-jarvis-blue text-black border-jarvis-blue shadow-[0_0_10px_rgba(0,216,255,0.4)]' : 'bg-black/40 border-gray-700 text-gray-500 hover:border-jarvis-blue hover:text-jarvis-blue'}`} title="Toggle Visual Sensors (AR)">{videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}</button>
                  <button onClick={toggleHologramMode} disabled={!isConnected} className={`flex-1 flex items-center justify-center rounded border transition-colors backdrop-blur-md ${hologramMode ? 'bg-jarvis-blue text-black border-jarvis-blue shadow-[0_0_10px_rgba(0,216,255,0.4)]' : 'bg-black/40 border-gray-700 text-gray-500 hover:border-jarvis-blue hover:text-jarvis-blue'}`} title="Holographic Interface"><Box className="w-4 h-4" /></button>
                  <button onClick={toggleTypeMode} className={`flex-1 flex items-center justify-center rounded border transition-colors backdrop-blur-md ${isTypeMode ? 'bg-jarvis-blue text-black border-jarvis-blue shadow-[0_0_10px_rgba(0,216,255,0.4)]' : 'bg-black/40 border-gray-700 text-gray-500 hover:border-white hover:text-white'}`} title={isTypeMode ? "Switch to Voice Mode" : "Switch to Type Mode"}><Keyboard className="w-4 h-4" /></button>
              </div>
           </div>
        </footer>
      </div>
    </div>
  );
};

// --- APP ROOT ---
const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    const checkData = async () => {
      try {
        const key = await Preferences.get({ key: 'jarvis_api_key' });
        const name = await Preferences.get({ key: 'friday_user_name' });
        const location = await Preferences.get({ key: 'friday_user_location' });
        const secret = await Preferences.get({ key: 'friday_security_phrase' });

        if (key.value) {
          setApiKey(key.value);
        }
        
        if (name.value && location.value) {
          setUserProfile({ name: name.value, location: location.value, secret: secret.value });
        }

        // If we have both key and profile, show welcome
        if (key.value && name.value) {
            setShowWelcome(true);
        }

      } catch (error) {
        console.error("Storage failed:", error);
      } finally {
        setIsLoading(false);
      }
    };
    checkData();
  }, []);

  const handleSetupComplete = async (key: string) => {
    setApiKey(key);
    // Don't show welcome yet, we need profile
  };

  const handleProfileComplete = async () => {
     // Fetch the newly saved profile data
     const name = await Preferences.get({ key: 'friday_user_name' });
     const location = await Preferences.get({ key: 'friday_user_location' });
     const secret = await Preferences.get({ key: 'friday_security_phrase' });
     setUserProfile({ name: name.value, location: location.value, secret: secret.value });
     setShowWelcome(true);
  };

  const handleLogout = async () => {
    await Preferences.clear();
    setApiKey(null);
    setUserProfile(null);
  };

  if (isLoading) return <div className="bg-black h-screen w-screen" />;

  if (!apiKey) {
    return <SetupWizard onComplete={handleSetupComplete} />;
  }

  // If we have API Key but no Profile -> Show Profile Setup
  if (!userProfile) {
     return <ProfileSetup onComplete={handleProfileComplete} />;
  }

  if (showWelcome) {
    return (
      <WelcomeAnimation 
        userName={userProfile.name} 
        onComplete={() => setShowWelcome(false)} 
      />
    );
  }

  return <Dashboard apiKey={apiKey} onLogout={handleLogout} userProfile={userProfile} />;
};

export default App;