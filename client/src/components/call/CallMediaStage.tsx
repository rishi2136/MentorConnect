import { useEffect, useRef, useState } from "react";

type CallMediaStageProps = {
  counterpart: string;
  localName: string;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMicrophoneMuted: boolean;
  isCameraEnabled: boolean;
};

export const CallMediaStage = ({
  counterpart,
  localName,
  localStream,
  remoteStream,
  isMicrophoneMuted,
  isCameraEnabled,
}: CallMediaStageProps) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const [audioPlaybackBlocked, setAudioPlaybackBlocked] = useState(false);

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
  }, [isCameraEnabled, localStream]);

  useEffect(() => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
    const audio = remoteAudioRef.current;
    if (!audio) return;
    audio.srcObject = remoteStream;
    if (!remoteStream) return;
    void audio
      .play()
      .then(() => setAudioPlaybackBlocked(false))
      .catch(() => setAudioPlaybackBlocked(true));
  }, [remoteStream]);

  const enableRemoteAudio = () => {
    const audio = remoteAudioRef.current;
    if (!audio) return;
    void audio
      .play()
      .then(() => setAudioPlaybackBlocked(false))
      .catch(() => setAudioPlaybackBlocked(true));
  };

  return (
    <div className="session-call-video-grid" ref={stageRef}>
      <div className="session-call-video remote">
        <video ref={remoteVideoRef} autoPlay muted playsInline />
        {!remoteStream && <span>Waiting for the other participant…</span>}
        <div className="session-call-participant-label">
          <span>{counterpart}</span>
          <span aria-label="Remote microphone status">♩</span>
        </div>
      </div>
      <audio ref={remoteAudioRef} autoPlay />
      {audioPlaybackBlocked && remoteStream && (
        <button
          className="session-call-audio-enable"
          type="button"
          onClick={enableRemoteAudio}
        >
          Enable speaker audio
        </button>
      )}
      <div className="session-call-video local">
        {localStream && isCameraEnabled ? (
          <video ref={localVideoRef} autoPlay muted playsInline />
        ) : (
          <div className="session-call-camera-off">Camera off</div>
        )}
        <div className="session-call-participant-label">
          <span>{localName}</span>
          <span aria-label="Local microphone status">
            {isMicrophoneMuted ? "♩̸" : "♩"}
          </span>
        </div>
      </div>
      <button
        className="session-call-fullscreen"
        type="button"
        aria-label="Enter fullscreen"
        title="Enter fullscreen"
        onClick={() => void stageRef.current?.requestFullscreen?.()}
      >
        ↗
      </button>
    </div>
  );
};
