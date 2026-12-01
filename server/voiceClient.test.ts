import test from "node:test";
import assert from "node:assert/strict";
import { VoiceController } from "../src/multiplayer/VoiceController.ts";
function fakeVoice(rejectMic = false) {
  const callbacks = new Map(),
    micCalls: boolean[] = [],
    track = {
      stopped: false,
      stop() {
        this.stopped = true;
      },
    };
  const room: any = {
    on: (event: any, fn: any) => callbacks.set(event, fn),
    connect: async () => {},
    disconnect: async () => {},
    startAudio: async () => {},
    localParticipant: {
      audioTrackPublications: new Map([["mic", { track }]]),
      setMicrophoneEnabled: async (value: boolean) => {
        micCalls.push(value);
        if (value && rejectMic) throw Error("denied");
      },
    },
  };
  let reports = 0;
  const controller = new VoiceController(
    async () => ({ url: "wss://fixture.invalid", token: "test-only" }),
    () => {
      reports++;
    },
    () => room,
  );
  return { controller, track, micCalls, callbacks, reports: () => reports };
}
test("voice mic defaults off, listening and volume are independent, leaving stops the microphone", async () => {
  const { controller: c, track, micCalls } = fakeVoice();
  assert.equal(c.state.mic, false);
  await c.connect();
  assert.deepEqual(micCalls, [false]);
  assert.equal(c.state.listening,true);
  await c.setMic(true);
  assert.equal(c.state.mic, true);
  c.setListening(false);
  assert.equal(c.state.listening, false);
  assert.equal(c.state.mic, true);
  c.setVolume(0.3);
  assert.equal(c.state.volume, 0.3);
  await c.setMic(false);
  assert.equal(c.state.mic, false);
  assert.equal(c.state.listening, false);
  c.setListening(true);
  assert.equal(c.state.mic, false);
  await c.setMic(true);
  await c.disconnect();
  assert.equal(track.stopped, true);
  assert.equal(c.state.mic, false);
  assert.equal(c.state.connected, false);
});
test("denied mic does not disconnect the room or change game audio", async () => {
  const { controller: c } = fakeVoice(true);
  await c.connect();
  await c.setMic(true);
  assert.equal(c.state.mic, false);
  assert.equal(c.state.connected, true);
  assert.match(c.state.error, /vẫn có thể chơi/);
  c.setListening(false);
  assert.equal(c.state.connected, true);
  c.dispose();
});
test("voice connection failure is optional and keeps mic off", async () => {
  const c = new VoiceController(
    async () => {
      throw Error("Voice chưa cấu hình");
    },
    () => {},
  );
  await c.connect();
  assert.equal(c.state.connected, false);
  assert.equal(c.state.mic, false);
  assert.match(c.state.error, /Chưa kết nối được voice/);
  c.setListening(false);
  c.setVolume(0.2);
  assert.equal(c.state.mic, false);
  c.dispose();
});

test('leaving while token is pending cancels connect and never opens the microphone',async()=>{
 let resolve!:(v:{url:string;token:string})=>void,created=0;
 const c=new VoiceController(()=>new Promise(r=>resolve=r),()=>{},()=>{created++;return {} as any;});
 const pending=c.connect();assert.equal(c.state.connecting,true);await c.disconnect();resolve({url:'wss://fixture.invalid',token:'test-only'});await pending;
 assert.equal(created,0);assert.equal(c.state.connected,false);assert.equal(c.state.mic,false);assert.equal(c.state.connecting,false);
});

test('blocked voice playback keeps connected listening state and never opens mic',async()=>{
 const micCalls:boolean[]=[];const room:any={on(){},connect:async()=>{},disconnect:async()=>{},startAudio:async()=>{throw Error('autoplay blocked');},localParticipant:{audioTrackPublications:new Map(),setMicrophoneEnabled:async(v:boolean)=>{micCalls.push(v);}}};
 const c=new VoiceController(async()=>({url:'wss://fixture.invalid',token:'fixture'}),()=>{},()=>room);await c.connect();assert.equal(c.state.connected,true);assert.equal(c.state.listening,true);assert.equal(c.state.mic,false);assert.deepEqual(micCalls,[false]);assert.match(c.state.error,/Bật nghe/);c.dispose();
});
