// Records the automatic 10-second voice note for family.
// OWNER: Member 3

let current = null; // { recorder, stream, timer }

// Resolves with an audio Blob, or null if recording isn't possible. Never rejects.
export async function recordVoiceNote(ms = 10000) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return null;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    return null; // permission denied or no mic: alerts still go out
  }
  return new Promise((resolve) => {
    let recorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      resolve(null);
      return;
    }
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearTimeout(current?.timer);
      current = null;
      resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || "audio/webm" }) : null);
    };
    recorder.start();
    current = { recorder, stream, timer: setTimeout(stopVoiceNote, ms) };
  });
}

export function stopVoiceNote() {
  if (current?.recorder && current.recorder.state !== "inactive") current.recorder.stop();
}
