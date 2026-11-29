import type { CallStatus } from "./types";

const MicIcon = ({ muted = false }: { muted?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect x="8" y="3" width="8" height="12" rx="4" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
    {muted && <path d="m4 4 16 16" />}
  </svg>
);

const VideoIcon = ({ disabled = false }: { disabled?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect x="3" y="7" width="12" height="10" rx="2" />
    <path d="m15 10 6-3v10l-6-3" />
    {disabled && <path d="m4 4 16 16" />}
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M7 4 4 6c0 8 6 14 14 14l2-3-5-3-2 2a11 11 0 0 1-5-5l2-2-3-5Z" />
  </svg>
);

type CallControlsProps = {
  callStatus: CallStatus;
  localStream: MediaStream | null;
  canJoin: boolean;
  isMicrophoneMuted: boolean;
  isCameraEnabled: boolean;
  onJoin: () => void;
  onLeave: () => void;
  onToggleMicrophone: () => void;
  onToggleCamera: () => void;
  isTestingDevices: boolean;
  onTestDevices: () => void;
  onBackHome: () => void;
};

export const CallControls = ({
  callStatus,
  localStream,
  canJoin,
  isMicrophoneMuted,
  isCameraEnabled,
  onJoin,
  onLeave,
  onToggleMicrophone,
  onToggleCamera,
  isTestingDevices,
  onTestDevices,
  onBackHome,
}: CallControlsProps) => (
  <div className="session-call-controls">
    {localStream ? (
      <>
        <button
          className="session-call-control-button"
          type="button"
          onClick={onToggleMicrophone}
          aria-label={isMicrophoneMuted ? "Unmute microphone" : "Mute microphone"}
          title={isMicrophoneMuted ? "Unmute microphone" : "Mute microphone"}
        >
          <MicIcon muted={isMicrophoneMuted} />
        </button>
        <button
          className="session-call-control-button"
          type="button"
          onClick={onToggleCamera}
          aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
          title={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
        >
          <VideoIcon disabled={!isCameraEnabled} />
        </button>
        <button
          className="session-call-control-button session-call-end"
          type="button"
          onClick={onLeave}
          aria-label="End call"
          title="End call"
        >
          <PhoneIcon />
        </button>
        <button
          className="session-call-back-home"
          type="button"
          onClick={onBackHome}
        >
          Back Home
        </button>
      </>
    ) : (
      <>
        {callStatus === "idle" && (
          <button
            className="session-call-badge-button"
            type="button"
            onClick={onTestDevices}
            disabled={isTestingDevices}
            aria-busy={isTestingDevices}
            aria-label="Test camera and microphone"
            title="Test camera and microphone"
          >
            {isTestingDevices ? "Checking devices…" : "Test camera & microphone"}
          </button>
        )}
        <button
          className="session-call-control-button session-call-join"
          type="button"
          onClick={onJoin}
          disabled={!canJoin}
          aria-label="Start video call"
          title={
            callStatus === "joining"
              ? "Requesting camera and microphone access"
              : "Start video call"
          }
        >
          {callStatus === "joining" ? "…" : <PhoneIcon />}
        </button>
        <button
          className="session-call-back-home"
          type="button"
          onClick={onBackHome}
        >
          Back Home
        </button>
      </>
    )}
  </div>
);
