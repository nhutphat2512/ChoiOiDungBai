import {PublishedAudioCache} from './PublishedAudioCache.ts';
/** Spatial playback for published recordings; procedural effects are DEMO only. */
import * as THREE from 'three';

export interface AudioStatus {
  isMuted: boolean;
  isLiveChantPlaying: boolean;
  liveChantVolume: number;
  ambientVolume: number;
  currentDistanceToStage: number;
  liveChantUrl:string;
  liveChantTime: number;
  liveChantDuration: number;
}

export class SimulatorAudioManager {
  private ctx: AudioContext | null = null;
  private panner: PannerNode | null = null;
  private masterVolume = 1;
  private disposed = false;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private chantGain: GainNode | null = null;
  private clipEnvelope: GainNode | null = null;

  // Real MP3 Audio Element
  private liveAudio: HTMLAudioElement | null = null;
  private prelude:HTMLAudioElement|null=null;
  private liveAudioSource: MediaElementAudioSourceNode | null = null;
  private isLivePlaying: boolean = false;
  private liveVolume: number = 0.85;
  private ambVolume: number = 0.55;

  // Ambient interval
  private ambientInterval: number | null = null;

  // Bài Chòi stage 3D location in Hoi An world
  private readonly STAGE_POSITION = new THREE.Vector3(0, 1.2, -6.0);
  private currentDistance: number = 10;

  constructor() {
    this.initAudioElement();
  }

  private initAudioElement() {
    if (typeof window === 'undefined') return;
    try {
      this.liveAudio = new Audio();
      // Published media redirects to cross-origin signed Supabase URLs.
      // WebAudio otherwise receives silence even when HTML media can play.
      this.liveAudio.crossOrigin = 'anonymous';
      this.liveAudio.preload = 'auto';
      this.liveAudio.loop = false;
      this.liveAudio.onended = () => { this.isLivePlaying = false; };
      this.liveAudio.onerror = () => { this.isLivePlaying = false; };
    } catch (err) {
      console.warn('Could not initialize live MP3 audio element', err);
    }
  }

  private readonly audioCache=new PublishedAudioCache();
  private retryRequest:{url:string;onEnded?: (failed?:boolean)=>void;onProgress?: (remaining:number)=>void}|null=null;
  public preloadPublishedCall(url?:string){return this.audioCache.prepare(url);}
  public async retryPublishedCall(){
    if(this.needsGesture)return this.resumePublishedCall();
    const saved=this.retryRequest;
    return saved?this.playPublishedCall(saved.url,saved.onEnded,saved.onProgress):false;
  }
  private playbackEpoch=0;
  private gestureRequired=false;
  public get needsGesture(){return this.gestureRequired;}
  public async resumePublishedCall(){
    if(!this.liveAudio||!this.gestureRequired)return false;
    this.initContext();const epoch=this.playbackEpoch;
    try{const resume=this.ctx?.state==='suspended'?this.ctx.resume():Promise.resolve();await Promise.all([resume,this.liveAudio.play()]);if(epoch!==this.playbackEpoch)return false;this.gestureRequired=false;this.isLivePlaying=true;return true;}catch{return false;}
  }


  /** Full-byte preload, decode readiness and autoplay check; no audible preview. */
  public async unlockForGesture():Promise<boolean>{
    this.initContext();const media=this.liveAudio;if(!media)return false;
    const muted=media.muted;media.muted=true;
    if(!media.src)media.src='data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
    try{if(!this.prelude&&typeof Audio!=='undefined')this.prelude=new Audio();const prelude=this.prelude;if(prelude){prelude.src=media.src;prelude.muted=true;}const play=media.play(),preludePlay=prelude?.play(),resume=this.ctx?.resume();await Promise.all([play,preludePlay,resume]);if(prelude){prelude.pause();prelude.currentTime=0;}media.pause();media.currentTime=0;this.gestureRequired=false;return this.ctx?.state==='running';}catch{this.gestureRequired=true;return false;}finally{media.muted=muted;this.prelude?.pause();}
  }
  public async preparePrelude(url:string){
    if(!await this.audioCache.prepare(url))return false;
    if(!this.prelude)this.prelude=new Audio();const media=this.prelude;media.src=this.audioCache.source(url);media.preload='auto';media.load();media.muted=true;
    try{await media.play();media.pause();media.currentTime=0;return true;}catch{return false;}finally{media.pause();media.muted=this.isMuted;}
  }
  public async playPrelude(){if(!this.prelude)return false;this.prelude.volume=this.masterVolume*this.liveVolume;this.prelude.muted=this.isMuted;try{await this.prelude.play();return true;}catch{return false;}}
  public stopPrelude(){this.prelude?.pause();}
  public setLiveRate(rate:number){if(this.liveAudio)this.liveAudio.playbackRate=Math.max(.98,Math.min(1.02,rate));}
  public async prepareSynchronizedCall(url:string, duration:number):Promise<boolean> {
    this.pauseLiveChant();const preparationEpoch=this.playbackEpoch;
    if (!(await this.audioCache.prepare(url)) || !this.liveAudio || this.disposed || preparationEpoch!==this.playbackEpoch) return false;
    const media=this.liveAudio;const source=this.audioCache.source(url);
    if(media.src!==source){media.src=source;media.load();}
    if(media.readyState<3) {
      const ready=await new Promise<boolean>(resolve=>{
        const done=(ok:boolean)=>{clearTimeout(timer);media.removeEventListener("canplay",yes);media.removeEventListener("error",no);resolve(ok);};
        const yes=()=>done(true),no=()=>done(false),timer=setTimeout(()=>done(false),12000);
        media.addEventListener("canplay",yes,{once:true});media.addEventListener("error",no,{once:true});
      });
      if(!ready || this.disposed || preparationEpoch!==this.playbackEpoch)return false;
    }
    if(!Number.isFinite(media.duration)||Math.abs(media.duration-duration)>.6)return false;
    this.initContext();const muted=media.muted;
    try {
      media.muted=true;
      const resume=this.ctx?.state==='suspended'?this.ctx.resume():Promise.resolve();
      await Promise.all([resume,media.play()]);media.pause();media.currentTime=0;
      if(this.disposed || this.ctx?.state==='suspended')return false;
      this.gestureRequired=false;return true;
    }catch{this.gestureRequired=true;return false;}
    finally{if(preparationEpoch===this.playbackEpoch){media.pause();media.muted=muted;this.isLivePlaying=false;}}
  }
  public async playPublishedCall(url?: string, onEnded?:(failed?:boolean)=>void, onProgress?:(remaining:number)=>void, synchronizedOffset?:()=>number, onBlocked?:()=>void): Promise<boolean> {
    this.pauseLiveChant();
    const epoch=this.playbackEpoch;
    if (!url || !this.liveAudio) return false;
    this.retryRequest={url,onEnded,onProgress};
    let completed=false;
    const finish=(failed=false)=>{
      if(completed || epoch!==this.playbackEpoch || this.disposed)return;
      completed=true;this.isLivePlaying=false;
      onEnded?.(failed);
    };
    this.liveAudio.onended = () => finish();
    this.liveAudio.onerror = () => {this.audioCache.invalidate(url);finish(true);};
    this.liveAudio.ontimeupdate=()=>{if(epoch!==this.playbackEpoch||!this.liveAudio)return;const remaining=this.liveAudio!.duration-this.liveAudio!.currentTime;if(Number.isFinite(remaining))onProgress?.(remaining);};
    const source=this.audioCache.source(url);
    if(!synchronizedOffset || this.liveAudio.src!==source)this.liveAudio.src=source;
    if(synchronizedOffset){
      // Streaming may not have metadata yet. A slow device catches up locally; never restart the room.
      if(this.liveAudio.readyState<1){
        const media=this.liveAudio;
        const ready=await new Promise<boolean>(resolve=>{
          const done=(ok:boolean)=>{clearTimeout(timer);media.removeEventListener('loadedmetadata',yes);media.removeEventListener('error',no);resolve(ok);};
          const yes=()=>done(true),no=()=>done(false),timer=setTimeout(()=>done(false),12000);
          media.addEventListener('loadedmetadata',yes,{once:true});media.addEventListener('error',no,{once:true});
        });
        if(!ready||epoch!==this.playbackEpoch||this.disposed)return false;
      }
      try{const offset=Math.max(0,synchronizedOffset());if(Number.isFinite(this.liveAudio.duration)&&offset>=this.liveAudio.duration)return false;this.liveAudio.currentTime=offset<=.15?0:offset;}catch{return false;}
    }
    this.audioCache.setActive(this.liveAudio.src);
    this.initContext();
    // Tiny edge ramps suppress clicks without crossfading or shortening a verse.
    const envelope=()=>{
      if(epoch!==this.playbackEpoch || !this.ctx || !this.clipEnvelope || !this.liveAudio)return;
      const now=this.ctx.currentTime, gain=this.clipEnvelope.gain;
      gain.cancelScheduledValues(now);gain.setValueAtTime(0,now);gain.linearRampToValueAtTime(1,now+.012);
      const remaining=this.liveAudio.duration-this.liveAudio.currentTime;
      if(Number.isFinite(remaining)&&remaining>.03){gain.setValueAtTime(1,now+remaining-.012);gain.linearRampToValueAtTime(0,now+remaining);}
    };
    this.liveAudio.onplaying=envelope;
    this.liveAudio.onwaiting=()=>{if(synchronizedOffset)setTimeout(()=>{if(epoch===this.playbackEpoch && this.liveAudio && !this.liveAudio.paused && this.liveAudio.readyState<3)onBlocked?.();},350);if(this.ctx&&this.clipEnvelope){this.clipEnvelope.gain.cancelScheduledValues(this.ctx.currentTime);this.clipEnvelope.gain.setValueAtTime(1,this.ctx.currentTime);}};
    try {
      await this.liveAudio.play();
      if(epoch!==this.playbackEpoch)return false;
      if(this.ctx?.state==='suspended'){this.liveAudio.pause();this.gestureRequired=true;return false;}
      // Do not seek forward after play resolves: that can cut the first sung syllable.
      // Small clock drift is corrected with bounded playback rate by the synchronizer.
      this.isLivePlaying=true;
      return true;
    } catch(error) { this.gestureRequired=(error as {name?:string})?.name==='NotAllowedError'; return false; }
  }

  private initContext() {
    if (this.disposed) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      // Ambient Gain
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambVolume;
      this.ambientGain.connect(this.masterGain);

      // Chant Gain (Positional & Attenuation)
      this.chantGain = this.ctx.createGain();
      this.chantGain.gain.value = this.liveVolume;
      const compressor=this.ctx.createDynamicsCompressor();
      compressor.threshold.value=-12;compressor.knee.value=12;compressor.ratio.value=4;
      const voiceBoost=this.ctx.createGain();voiceBoost.gain.value=1.8;
      this.chantGain.connect(voiceBoost);voiceBoost.connect(compressor);compressor.connect(this.masterGain);

      // Connect HTML5 live audio through Web Audio graph for filtering & spatial mixing
      if (this.liveAudio && !this.liveAudioSource) {
        try {
          this.liveAudioSource = this.ctx.createMediaElementSource(this.liveAudio);
          this.panner = this.ctx.createPanner();
          this.panner.panningModel = 'HRTF';
          this.panner.distanceModel = 'inverse';
          this.panner.refDistance = 22;
          this.panner.rolloffFactor = .45;
          this.panner.maxDistance = 80;
          this.panner.positionX.value = this.STAGE_POSITION.x;
          this.panner.positionY.value = this.STAGE_POSITION.y;
          this.panner.positionZ.value = this.STAGE_POSITION.z;
          this.clipEnvelope = this.ctx.createGain();
          this.liveAudioSource.connect(this.clipEnvelope);
          this.clipEnvelope.connect(this.panner);
          this.panner.connect(this.chantGain);
        } catch {
          // If already connected or CORS, fallback to direct element volume control
        }
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(()=>{});
    }
  }

  // Update Spatial Distance Attenuation relative to player position
  public updateSpatialDistance(playerPos: THREE.Vector3, camera?: THREE.Camera) {
    if (this.ctx && this.panner) {
      const listener = this.ctx.listener;
      listener.positionX.value = playerPos.x; listener.positionY.value = playerPos.y + 1.6; listener.positionZ.value = playerPos.z;
      if (camera) { const direction = new THREE.Vector3(); camera.getWorldDirection(direction); listener.forwardX.value = direction.x; listener.forwardY.value = direction.y; listener.forwardZ.value = direction.z; listener.upX.value = 0; listener.upY.value = 1; listener.upZ.value = 0; }
    }
    this.currentDistance = playerPos.distanceTo(this.STAGE_POSITION);

    // Realistic sound falloff:
    // Within 8m (inside arena): 100% volume
    // Beyond 8m to 48m (walking down the street or by the river): smooth inverse linear attenuation
    const minRadius = 8.0;
    const maxRadius = 45.0;

    let attenuation = 1.0;
    if (this.currentDistance > minRadius) {
      const t = Math.min(1.0, (this.currentDistance - minRadius) / (maxRadius - minRadius));
      attenuation = Math.max(0.12, 1.0 - t * 0.85); // Retains faint echoing chant in distant streets
    }

    if (this.chantGain && this.ctx) {
      const effectiveVol = this.isMuted ? 0 : this.liveVolume * (this.panner ? 1 : attenuation);
      this.chantGain.gain.setTargetAtTime(effectiveVol, this.ctx.currentTime, 0.1);
    } else if (this.liveAudio) {
      this.liveAudio.volume = this.isMuted ? 0 : this.masterVolume * this.liveVolume * attenuation;
    }
  }

  // Play / Pause the real MP3 Recording
  public async toggleLiveChant(): Promise<boolean> {
    this.initContext();
    if (!this.liveAudio?.getAttribute('src')) return false;

    if (this.isLivePlaying) {
      this.liveAudio.pause();
      this.isLivePlaying = false;
    } else {
      try {
        await this.liveAudio.play();
        this.isLivePlaying = true;
      } catch (e) {
        console.warn('Audio play restricted by browser policy until user interacts', e);
      }
    }
    return this.isLivePlaying;
  }

  public playLiveChant() {
    this.initContext();
    if (this.liveAudio?.getAttribute('src') && !this.isLivePlaying) {
      this.liveAudio.play().then(() => {
        this.isLivePlaying = true;
      }).catch(() => {
        // Handled silently
      });
    }
  }

  public pauseLiveChant() {
    this.retryRequest=null;
    this.gestureRequired=false;
    this.playbackEpoch++;
    if(this.liveAudio){
      this.liveAudio.pause();
      this.liveAudio.playbackRate=1;
      this.liveAudio.onended=null;
      this.liveAudio.onerror=null;
      this.liveAudio.ontimeupdate=null;
      this.liveAudio.onplaying=null;
      this.liveAudio.onwaiting=null;
      if(this.ctx&&this.clipEnvelope){this.clipEnvelope.gain.cancelScheduledValues(this.ctx.currentTime);this.clipEnvelope.gain.setValueAtTime(1,this.ctx.currentTime);}
    }
    this.isLivePlaying=false;
  }

  public seekLiveChant(timeSeconds: number) {
    if (this.liveAudio && Number.isFinite(timeSeconds)) {
      this.liveAudio.currentTime = Math.max(0, Math.min(timeSeconds, this.liveAudio.duration || 180));
    }
  }

  public setLiveChantVolume(volume: number) {
    this.liveVolume = Math.max(0, Math.min(1, volume));
    if (this.chantGain && this.ctx) {
      this.chantGain.gain.setTargetAtTime(this.isMuted ? 0 : this.liveVolume, this.ctx.currentTime, 0.05);
    }
    if (this.liveAudio) {
      this.liveAudio.volume = this.liveAudioSource ? 1 : this.masterVolume * this.liveVolume;
    }
  }

  public setAmbientVolume(volume: number) {
    this.ambVolume = Math.max(0, Math.min(1, volume));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.isMuted ? 0 : this.ambVolume, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime, 0.05);
    }
    if (this.liveAudio) {
      this.liveAudio.muted = this.isMuted;
    }
    return this.isMuted;
  }

  public getStatus(): AudioStatus {
    return {
      isMuted: this.isMuted,
      isLiveChantPlaying: this.isLivePlaying,
      liveChantVolume: this.liveVolume,
      ambientVolume: this.ambVolume,
      currentDistanceToStage: Math.round(this.currentDistance * 10) / 10,
      liveChantUrl:this.retryRequest?.url||"",
      liveChantTime: this.liveAudio?.currentTime || 0,
      liveChantDuration: this.liveAudio?.duration || 166,
    };
  }

  private lanternSoundUntil=0;
  /** Original synthesized non-musical water-like chime, no third-party recording. */
  public playLanternRelease(){
    if(this.isMuted||this.ambVolume<=0||performance.now()<this.lanternSoundUntil)return;
    this.initContext();if(!this.ctx||!this.masterGain)return;this.lanternSoundUntil=performance.now()+1800;
    const t=this.ctx.currentTime,osc=this.ctx.createOscillator(),gain=this.ctx.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(523.25,t);osc.frequency.exponentialRampToValueAtTime(392,t+1.3);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.025*this.ambVolume,t+.12);gain.gain.exponentialRampToValueAtTime(.0001,t+1.5);
    osc.connect(gain);gain.connect(this.masterGain);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+1.6);
  }

  // Realistic footstep sound on stone/wood
  public playFootstep(surface: 'stone' | 'wood' = 'stone') {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(surface === 'stone' ? 320 : 180, t);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(surface === 'stone' ? 95 : 65, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.07);

    gain.gain.setValueAtTime(0.09 * this.liveVolume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  // Festival drum
  public playFestivalDrum(intensity: number = 0.6) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.38);

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(75, t);
    subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.42);

    gain.gain.setValueAtTime(intensity * 0.7 * this.liveVolume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    osc.connect(gain);
    subOsc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    subOsc.start(t);
    osc.stop(t + 0.46);
    subOsc.stop(t + 0.46);
  }

  // Mõ tre
  public playBambooBlock(volume: number = 0.5) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(840, t);
    filter.Q.setValueAtTime(5.0, t);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(860, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.11);

    gain.gain.setValueAtTime(volume * 0.6 * this.liveVolume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.13);
  }

  // Chiêng đồng
  public playGong(pitch: number = 440, volume: number = 0.4) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, t);

    harm.type = 'sine';
    harm.frequency.setValueAtTime(pitch * 2.76, t);

    gain.gain.setValueAtTime(volume * 0.4 * this.liveVolume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

    osc.connect(gain);
    harm.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    harm.start(t);
    osc.stop(t + 1.25);
    harm.stop(t + 1.25);
  }

  public playCardMatch() {
    if (this.isMuted) return;
    this.playBambooBlock(0.65);
    setTimeout(() => this.playGong(659.25, 0.4), 100);
  }

  public playVictoryFanfare() {
    if (this.isMuted) return;
    this.playFestivalDrum(0.85);
    setTimeout(() => this.playFestivalDrum(0.75), 180);
    setTimeout(() => this.playFestivalDrum(0.95), 360);
    setTimeout(() => this.playBambooBlock(0.7), 480);
    setTimeout(() => this.playGong(523.25, 0.5), 650);
    setTimeout(() => this.playGong(659.25, 0.6), 850);
    setTimeout(() => this.playGong(783.99, 0.7), 1050);
  }

  public playInteraction() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(720, t + 0.1);

    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.12);
  }

  // Camera shutter sound for Photo Mode
  public playCameraShutter() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // Click 1 (Mirror up)
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(800, t);
    osc1.frequency.exponentialRampToValueAtTime(300, t + 0.04);
    g1.gain.setValueAtTime(0.3, t);
    g1.gain.exponentialRampToValueAtTime(0.01, t + 0.04);
    osc1.connect(g1);
    g1.connect(this.masterGain);
    osc1.start(t);
    osc1.stop(t + 0.05);

    // Click 2 (Curtain close)
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(1200, t + 0.06);
    osc2.frequency.exponentialRampToValueAtTime(400, t + 0.12);
    g2.gain.setValueAtTime(0.25, t + 0.06);
    g2.gain.exponentialRampToValueAtTime(0.005, t + 0.13);
    osc2.connect(g2);
    g2.connect(this.masterGain);
    osc2.start(t + 0.06);
    osc2.stop(t + 0.14);
  }

  public setMasterVolume(val: number) {
    const norm = Math.max(0, Math.min(100, val)) / 100;
    this.masterVolume = norm;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : norm, this.ctx.currentTime, 0.05);
    }
  }

  public setMusicVolume(val: number) {
    this.ambVolume = Math.max(0, Math.min(100, val)) / 100;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.ambVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxVolume(val: number) {
    this.liveVolume = Math.max(0, Math.min(100, val)) / 100;
    if (this.chantGain && this.ctx) {
      this.chantGain.gain.setTargetAtTime(this.liveVolume, this.ctx.currentTime, 0.05);
    }
    if (this.liveAudio) {
      this.liveAudio.volume = this.liveAudioSource ? 1 : this.masterVolume * this.liveVolume;
    }
  }

  public setMuteState(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.05);
    }
    if (this.liveAudio) {
      this.liveAudio.muted = muted;
    }
  }

  public startAmbient() {
    if (this.ambientInterval) return;
    this.initContext();

    // Start live chanting gently if not already playing
    // Recordings are started only by a published, card-linked call.

    // Ambient gentle water & wind pulses
    this.ambientInterval = window.setInterval(() => {
      if (!this.isMuted && Math.random() < 0.4) {
        const notes = [329.63, 392.0, 440.0, 523.25, 659.25];
        const note = notes[Math.floor(Math.random() * notes.length)];
        this.playGong(note, 0.1 * this.ambVolume);
      }
    }, 5000);
  }

  public stopAmbient() {
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    this.pauseLiveChant();
  }

  public dispose() {
    this.disposed = true;this.stopPrelude();if(this.prelude){this.prelude.src='';this.prelude=null;}
    this.stopAmbient();
    if (this.liveAudio) {
      this.liveAudio.pause();
      this.liveAudio.src = '';
      this.liveAudio = null;
    }
    this.audioCache.dispose();
    if (this.ctx) {
      void this.ctx.close().catch(()=>{});
      this.ctx = null;
    }
  }
}
