import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';
import { TOOLS, JARVIS_SYSTEM_INSTRUCTION, AUDIO_SAMPLE_RATE, INPUT_SAMPLE_RATE } from '../constants';
import { ToolCallData, UserProfile } from '../types';

type AudioCallback = (level: number) => void;
type LogCallback = (message: string, source: 'user' | 'jarvis' | 'system', type?: 'text' | 'tool' | 'error' | 'turnComplete', isStreaming?: boolean) => void;
type ToolCallback = (toolCall: ToolCallData) => Promise<any>;

export class JarvisService {
  private ai: GoogleGenAI;
  private session: any = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private inputSource: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private outputNode: GainNode | null = null;
  private nextStartTime: number = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private currentVolume: number = 1.0;
  private isAudioOutputEnabled: boolean = true;
  private onLog: LogCallback = () => {};
  private currentModelTranscription: string = '';
  public inputAnalyser: AnalyserNode | null = null;
  public outputAnalyser: AnalyserNode | null = null;
  private userSecret: string = '';

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async connect(
    onLog: LogCallback, 
    onToolCall: ToolCallback,
    onAudioLevel: AudioCallback,
    userProfile?: any // Changed to any to handle the specific structure from App.tsx
  ) {
    this.onLog = onLog;
    if (userProfile?.secret) this.userSecret = userProfile.secret;

    try {
      this.onLog("Initializing F.R.I.D.A.Y. audio matrix...", "system");
      
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: INPUT_SAMPLE_RATE });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: AUDIO_SAMPLE_RATE });

      this.inputAnalyser = this.inputAudioContext.createAnalyser();
      this.inputAnalyser.fftSize = 256;
      this.outputAnalyser = this.outputAudioContext.createAnalyser();
      this.outputAnalyser.fftSize = 256;

      this.outputNode = this.outputAudioContext.createGain();
      this.outputNode.gain.value = this.currentVolume;
      this.outputNode.connect(this.outputAnalyser);
      this.outputAnalyser.connect(this.outputAudioContext.destination);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } 
      });

      this.onLog("Authenticating with Satellite...", "system");
      
      // --- INJECT PROFILE INTO PROMPT ---
      let instruction = JARVIS_SYSTEM_INSTRUCTION;
      if (userProfile) {
          instruction += `\n\n[[USER DATA OVERRIDE]]\n
          NAME: ${userProfile.name}\n
          LOCATION: ${userProfile.location}\n
          SECRET_PHRASE: "${userProfile.secret}"\n
          \n
          RULES FOR F.R.I.D.A.Y:\n
          1. Address user as ${userProfile.name}.\n
          2. If user asks about weather, assume ${userProfile.location} unless specified.\n
          3. If user says "${userProfile.secret}", respond STRICTLY with: "BIOMETRIC SCAN COMPLETE. SENTRY MODE DEACTIVATED. WELCOME BACK, ${userProfile.name}." and trigger a visual unlock effect (text only).
          `;
      }

      const config = {
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } }, // Or 'Aoede' if available for female
          },
          systemInstruction: instruction,
          tools: [{ functionDeclarations: TOOLS }],
        },
      };

      const callbacks = {
        onopen: () => {
          this.onLog(`Connection established. F.R.I.D.A.Y. online. Hello ${userProfile?.name || 'Boss'}.`, "system");
          this.startAudioInputStream(stream);
        },
        onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && this.isAudioOutputEnabled) this.handleAudioOutput(base64Audio);

            let newText = message.serverContent?.outputTranscription?.text || message.serverContent?.modelTurn?.parts?.[0]?.text || '';

            if (newText) {
                this.currentModelTranscription += newText;
                this.onLog(newText, "jarvis", "text", true); 
            }

            if (message.serverContent?.turnComplete) {
                if (this.currentModelTranscription.trim()) this.currentModelTranscription = '';
                this.onLog("", "jarvis", "turnComplete");
            }

            if (message.toolCall) {
                for (const fc of message.toolCall.functionCalls) {
                    this.onLog(`Executing: ${fc.name}`, "jarvis", "tool");
                    try {
                        const result = await onToolCall({ id: fc.id, name: fc.name, args: fc.args });
                        this.session.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result } } });
                    } catch (e) {
                        this.session.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { error: String(e) } } });
                    }
                }
            }
        },
        onerror: (e: ErrorEvent) => { this.onLog("Connection error.", "system", "error"); },
        onclose: (e: CloseEvent) => { this.onLog("Connection closed.", "system"); }
      };

      this.session = await this.ai.live.connect({ ...config, callbacks });
      this.startVisualizerLoop(onAudioLevel);

    } catch (error) {
      this.onLog(`Init failed: ${String(error)}`, "system", "error");
      throw error;
    }
  }

  public setVolume(level: number) {
      this.currentVolume = Math.max(0, Math.min(1, level));
      if (this.outputNode) this.outputNode.gain.value = this.currentVolume;
  }

  public setAudioOutputEnabled(enabled: boolean) {
      this.isAudioOutputEnabled = enabled;
      if (!enabled) this.stopAudioOutput();
  }

  public async sendText(text: string) {
      if (this.session) {
          try {
            await this.session.sendRealtimeInput({
                clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true }
            });
          } catch (e) {
              this.onLog(`Send text failed`, "system", "error");
          }
      }
  }

  public async sendContextUpdate(context: string) {
    if (this.session) await this.sendText(`[SYSTEM EVENT: ${context}]`);
  }

  private startAudioInputStream(stream: MediaStream) {
    if (!this.inputAudioContext || !this.inputAnalyser) return;
    this.inputSource = this.inputAudioContext.createMediaStreamSource(stream);
    this.inputSource.connect(this.inputAnalyser);
    this.processor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
    this.processor.onaudioprocess = (e) => {
        if (!this.isAudioOutputEnabled) return;
        const pcmBlob = createPcmBlob(e.inputBuffer.getChannelData(0), INPUT_SAMPLE_RATE);
        this.session?.sendRealtimeInput({ media: pcmBlob });
    };
    this.inputAnalyser.connect(this.processor);
    this.processor.connect(this.inputAudioContext.destination);
  }

  private async handleAudioOutput(base64Audio: string) {
    if (!this.outputAudioContext || !this.outputNode || !this.isAudioOutputEnabled) return;
    try {
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        const audioBuffer = await decodeAudioData(base64ToUint8Array(base64Audio), this.outputAudioContext, AUDIO_SAMPLE_RATE);
        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputNode);
        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
        this.sources.add(source);
        source.addEventListener('ended', () => this.sources.delete(source));
    } catch (err) { console.error(err); }
  }

  private stopAudioOutput() {
    this.sources.forEach(source => { try { source.stop(); } catch (e) {} });
    this.sources.clear();
  }

  private startVisualizerLoop(cb: AudioCallback) {
    const update = () => {
        if (!this.outputAnalyser || !this.inputAnalyser) return;
        const dataOut = new Uint8Array(this.outputAnalyser.frequencyBinCount);
        const dataIn = new Uint8Array(this.inputAnalyser.frequencyBinCount);
        this.outputAnalyser.getByteFrequencyData(dataOut);
        this.inputAnalyser.getByteFrequencyData(dataIn);
        let sum = 0;
        for(let i = 0; i < dataOut.length; i++) sum += (dataOut[i] * 1.2) + (dataIn[i] * 0.8);
        cb(sum / (dataOut.length * 2));
        if (this.session) requestAnimationFrame(update);
    };
    update();
  }

  async disconnect() {
    this.inputSource?.disconnect();
    this.processor?.disconnect();
    await this.inputAudioContext?.close();
    await this.outputAudioContext?.close();
    this.session = null;
  }

  async sendVideoFrame(base64Image: string) {
    this.session?.sendRealtimeInput({ media: { mimeType: 'image/jpeg', data: base64Image } });
  }
}