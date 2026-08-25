// patient/video-call.js
// Real peer-to-peer video/audio consultation via Agora Web SDK.
// Each appointment already has a unique roomId (generated at booking
// time in server.js) — that becomes the Agora "channel" name, so
// whoever opens this appointment's call (doctor or patient) lands in
// the same private room and actually sees/hears each other — no
// "waiting for moderator" screen, no self-call.

const AGORA_APP_ID = '08124977c3ac4063b5969fc15fcdcd10';

let agoraClient = null;
let localAudioTrack = null;
let localVideoTrack = null;
let micOn = true;
let camOn = true;

async function joinVideoCall(roomId, consultationType) {
  const isAudioOnly = consultationType === 'Audio';

  const overlay = document.createElement('div');
  overlay.id = 'agoraCallOverlay';
  overlay.className = 'fixed inset-0 bg-slate-900 z-50 flex flex-col';
  overlay.innerHTML = `
    <div class="flex justify-between items-center px-4 py-3 bg-slate-950">
      <span class="text-white font-semibold text-sm">${isAudioOnly ? '📞 Audio' : '🎥 Video'} Consultation — connecting...</span>
      <button onclick="leaveVideoCall()" class="text-white/80 hover:text-white bg-red-500/90 hover:bg-red-600 px-3 py-1.5 rounded-lg text-sm font-semibold">✕ Leave</button>
    </div>
    <div class="flex-1 relative overflow-hidden">
      <div id="agoraRemoteContainer" class="w-full h-full flex items-center justify-center">
        <p class="text-white/60 text-sm">Waiting for the other person to join...</p>
      </div>
      <div id="agoraLocalContainer" class="absolute bottom-4 right-4 w-28 h-36 md:w-40 md:h-52 rounded-xl overflow-hidden border-2 border-white/30 bg-black"></div>
    </div>
    <div class="flex justify-center gap-4 py-4 bg-slate-950">
      <button id="agoraMicBtn" onclick="toggleMic()" class="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white text-lg">🎤</button>
      ${isAudioOnly ? '' : `<button id="agoraCamBtn" onclick="toggleCam()" class="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white text-lg">📷</button>`}
      <button onclick="leaveVideoCall()" class="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 text-white text-lg">📵</button>
    </div>
  `;
  document.body.appendChild(overlay);

  try {
    agoraClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

    agoraClient.on('user-published', async (user, mediaType) => {
      await agoraClient.subscribe(user, mediaType);
      const remoteContainer = document.getElementById('agoraRemoteContainer');
      if (mediaType === 'video') {
        remoteContainer.innerHTML = '';
        user.videoTrack.play(remoteContainer);
      }
      if (mediaType === 'audio') {
        user.audioTrack.play();
      }
    });

    agoraClient.on('user-unpublished', () => {
      const remoteContainer = document.getElementById('agoraRemoteContainer');
      if (remoteContainer) remoteContainer.innerHTML = '<p class="text-white/60 text-sm">Other person left the call.</p>';
    });

    await agoraClient.join(AGORA_APP_ID, roomId, null, null);

    localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
    const tracksToPublish = [localAudioTrack];

    if (!isAudioOnly) {
      localVideoTrack = await AgoraRTC.createCameraVideoTrack();
      localVideoTrack.play('agoraLocalContainer');
      tracksToPublish.push(localVideoTrack);
    }

    await agoraClient.publish(tracksToPublish);
    document.querySelector('#agoraCallOverlay .text-sm.font-semibold').textContent =
      `${isAudioOnly ? '📞 Audio' : '🎥 Video'} Consultation — connected`;
  } catch (err) {
    console.log('Agora call error:', err);
    showToast('Camera/mic access failed — check browser permissions.', 'red');
  }
}

function toggleMic() {
  if (!localAudioTrack) return;
  micOn = !micOn;
  localAudioTrack.setEnabled(micOn);
  document.getElementById('agoraMicBtn').classList.toggle('bg-red-500/70', !micOn);
}

function toggleCam() {
  if (!localVideoTrack) return;
  camOn = !camOn;
  localVideoTrack.setEnabled(camOn);
  const btn = document.getElementById('agoraCamBtn');
  if (btn) btn.classList.toggle('bg-red-500/70', !camOn);
}

async function leaveVideoCall() {
  try {
    if (localAudioTrack) { localAudioTrack.close(); localAudioTrack = null; }
    if (localVideoTrack) { localVideoTrack.close(); localVideoTrack = null; }
    if (agoraClient) { await agoraClient.leave(); agoraClient = null; }
  } catch (err) {
    console.log('Leave call error:', err);
  }
  document.getElementById('agoraCallOverlay')?.remove();
  micOn = true;
  camOn = true;
}
