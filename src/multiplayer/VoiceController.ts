import {
  Room,
  RoomEvent,
  Track,
  RemoteAudioTrack,
  type RemoteParticipant,
} from "livekit-client";
export interface VoiceState {
  connected: boolean;
  connecting?: boolean;
  mic: boolean;
  listening: boolean;
  volume: number;
  speakers: string[];
  microphones: Record<string, boolean>;
  error: string;
}
/** Audio outputs are owned here. Game audio is deliberately never touched. */
export class VoiceController {
  state: VoiceState = {
    connected: false,
    mic: false,
    listening: true,
    volume: 0.65,
    speakers: [],
    microphones: {},
    error: "",
  };
  private room: Room | null = null;
  private outputs = new Map<string, HTMLAudioElement[]>();
  private muted = new Set<string>();
  private disposed = false;
  private connecting = false;
  private ducked = false;
  private generation = 0;
  constructor(
    private token: () => Promise<{ url: string; token: string }>,
    private changed: (s: VoiceState) => void,
    private makeRoom: () => Room = () =>
      new Room({ adaptiveStream: true, dynacast: true }),
  ) {}
  private notify() {
    if (this.disposed) return;
    const microphones: Record<string, boolean> = {};
    for (const participant of this.room?.remoteParticipants?.values() || [])
      if (!participant.identity.startsWith("pose-")) microphones[participant.identity] = participant.isMicrophoneEnabled;
    this.state.microphones = microphones;
    this.changed({ ...this.state, speakers: [...this.state.speakers] });
  }
  async connect() {
    if (this.room || this.connecting || this.disposed) return;
    this.connecting = true;
    const generation = ++this.generation;
    this.state.connecting = true; this.state.listening=true; this.state.mic=false; this.state.error = ""; this.notify();
    try {
      const credentials = await this.token();
      if (this.disposed || generation !== this.generation) return;
      const room = this.makeRoom();
      this.room = room;
      room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
        if (this.disposed || this.room !== room) return;
        if (track.kind !== Track.Kind.Audio) return;
        const element = track.attach() as HTMLAudioElement;
        element.dataset.voiceParticipant = participant.identity;
        const list = this.outputs.get(participant.identity) || [];
        list.push(element);
        this.outputs.set(participant.identity, list);
        element.style.display = "none";
        document.body.appendChild(element);
        this.applyVolume();
        void element.play().catch(() => {
          this.state.error = "Bấm Bật nghe để cho phép phát voice.";
          this.notify();
        });
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        const elements = track.detach();
        for (const element of elements) {
          element.pause();
          element.srcObject = null;
          element.remove();
        }
        for (const [id, items] of this.outputs) {
          const next = items.filter((e) => !elements.includes(e));
          if (next.length) this.outputs.set(id, next);
          else this.outputs.delete(id);
        }
      });
      room.on(RoomEvent.ParticipantDisconnected, (p) => {
        this.outputs.get(p.identity)?.forEach((e) => {
          e.pause();
          e.srcObject = null;
          e.remove();
        });
        this.outputs.delete(p.identity);
      });
      for (const event of [
        RoomEvent.TrackMuted,
        RoomEvent.TrackUnmuted,
        RoomEvent.ParticipantConnected,
        RoomEvent.TrackPublished,
        RoomEvent.TrackUnpublished,
      ])
        room.on(event, () => this.notify());
      room.on(RoomEvent.ActiveSpeakersChanged, (ps) => {
        this.state.speakers = ps.map((p) => p.identity);
        this.notify();
      });
      room.on(RoomEvent.Disconnected, () => {
        if (this.room === room) this.room = null;
        for (const publication of room.localParticipant.audioTrackPublications.values())
          publication.track?.stop();
        for (const items of this.outputs.values())
          for (const e of items) {
            e.pause();
            e.srcObject = null;
            e.remove();
          }
        this.outputs.clear();
        this.state.connected = false;
        this.state.mic = false;
        this.notify();
      });
      room.on(RoomEvent.Reconnecting, () => {
        this.state.error = "Voice đang kết nối lại…";
        this.notify();
      });
      room.on(RoomEvent.Reconnected, () => {
        this.state.connected = true;
        this.state.error = "";
        this.notify();
      });
      await room.connect(credentials.url, credentials.token);
      if (this.disposed || generation !== this.generation) {
        await room.disconnect();
        return;
      }
      await room.localParticipant.setMicrophoneEnabled(false);
      this.state.error = "";
      await room.startAudio().catch(()=>{this.state.error="Bấm Bật nghe để cho phép phát voice.";});
      if(this.disposed||generation!==this.generation){await room.disconnect();return;}
      this.state.connected = true;
      this.applyVolume();
      this.notify();
    } catch (e) {
      this.state.error = "Chưa kết nối được voice. Hãy kiểm tra kết nối và thử lại; bạn vẫn có thể chơi.";
      await this.room?.disconnect();
      this.room = null;
      this.state.connected = false;
      this.state.mic = false;
      this.notify();
    } finally {
      this.connecting = false;
      this.state.connecting = false; this.notify();
    }
  }
  async setMic(enabled: boolean) {
    if (!this.room || !this.state.connected) {
      this.state.error = "Bấm Kết nối voice trước.";
      this.notify();
      return;
    }
    try {
      const room = this.room;
      await room.localParticipant.setMicrophoneEnabled(enabled);
      if (this.disposed || this.room !== room) {
        for (const p of room.localParticipant.audioTrackPublications.values())
          p.track?.stop();
        return;
      }
      this.state.mic = enabled;
      this.state.error = "";
    } catch {
      this.state.mic = false;
      this.state.error =
        "Không bật được micro. Bạn vẫn có thể chơi và nghe voice.";
    }
    this.notify();
  }
  setListening(enabled: boolean) {
    this.state.listening = enabled;
    this.applyVolume();
    if (enabled) {
      void this.room?.startAudio().catch(() => {});
      for (const items of this.outputs.values())
        for (const e of items) void e.play().catch(() => {});
    }
    this.notify();
  }
  setVolume(volume: number) {
    this.state.volume = Math.max(0, Math.min(1, volume));
    this.applyVolume();
    this.notify();
  }
  muteParticipant(id: string, mute: boolean) {
    mute ? this.muted.add(id) : this.muted.delete(id);
    this.applyVolume();
  }
  setDucked(ducked: boolean) {
    this.ducked = ducked;
    this.applyVolume();
  }
  private applyVolume() {
    for (const [id, elements] of this.outputs)
      for (const e of elements) {
        e.muted = !this.state.listening || this.muted.has(id);
        e.volume = this.state.volume * (this.ducked ? 0.4 : 1);
      }
  }
  async disconnect() {
    this.generation++;
    const room = this.room;
    this.room = null;
    if (room) {
      for (const publication of room.localParticipant.audioTrackPublications.values())
        publication.track?.stop();
      await room.disconnect(true);
    }
    for (const items of this.outputs.values())
      for (const e of items) {
        e.pause();
        e.srcObject = null;
        e.remove();
      }
    this.outputs.clear();
    this.state.connected = false;
    this.state.mic = false;
    this.state.speakers = [];
    this.notify();
  }
  dispose() {
    this.disposed = true;
    void this.disconnect();
  }
}
