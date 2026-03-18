import { useState, useEffect, useRef } from "react";
import { Phone, PhoneOff, Mic, MicOff, Volume2, User, Clock, AlertCircle, Minus, Maximize2, ChevronDown, ChevronUp } from "lucide-react";
import Avatar from "./Avatar";
import { getSocket, disconnectSocket } from "@/lib/socket";

interface AudioCallProps {
  currentUser: { id: string; name: string };
  targetUser?: { id: string; name: string }; 
  isIncoming?: boolean;
  onClose: () => void;
  onStatusChange?: (status: 'IDLE' | 'CALLING' | 'INCOMING' | 'CONNECTED') => void;
}

export default function AudioCall({ currentUser, targetUser, isIncoming, onClose, onStatusChange }: AudioCallProps) {
  const [callStatus, setCallStatus] = useState<'IDLE' | 'CALLING' | 'INCOMING' | 'CONNECTED'>('IDLE');
  const [remoteUser, setRemoteUser] = useState<{ id: string; name: string } | null>(targetUser || null);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  
  const pc = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const ringingAudio = useRef<HTMLAudioElement | null>(null);
  const socket = useRef<any>(null);

  const ICE_SERVERS = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ]
  };

  useEffect(() => {
    ringingAudio.current = new Audio("/audiocall.wav");
    if (ringingAudio.current) ringingAudio.current.loop = true;

    // Initialize socket
    socket.current = getSocket(currentUser.id);

    const handleSignal = async ({ fromId, signal }: any) => {
      console.log(`AudioCall signal from ${fromId}:`, signal.type || 'candidate');
      if (signal.type === 'offer') {
        if (callStatus === 'IDLE' || callStatus === 'INCOMING') {
          setRemoteUser({ id: fromId, name: "Incoming User..." });
          setCallStatus('INCOMING');
          (window as any).pendingOffer = signal;
        }
      } else if (signal.type === 'answer') {
        if (pc.current) {
          try {
            await pc.current.setRemoteDescription(new RTCSessionDescription(signal));
            setCallStatus('CONNECTED');
          } catch (e) {
            console.error("Error setting remote description", e);
          }
        }
      } else if (signal.candidate) {
        if (pc.current) {
          try {
            await pc.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } catch (e) {
            console.error("Error adding ice candidate", e);
          }
        }
      } else if (signal.type === 'hangup') {
        handleRemoteHangup();
      }
    };

    socket.current.on("signal", handleSignal);

    if (targetUser && !isIncoming) {
      startCall();
    } else if (isIncoming) {
      setCallStatus('INCOMING');
      ringingAudio.current?.play().catch(() => {});
    }

    return () => {
      if (socket.current) {
        socket.current.off("signal", handleSignal);
      }
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (callStatus === 'CALLING' || callStatus === 'INCOMING') {
      ringingAudio.current?.play().catch(() => {});
    } else {
      ringingAudio.current?.pause();
      if (ringingAudio.current) ringingAudio.current.currentTime = 0;
    }
    if (onStatusChange) onStatusChange(callStatus);
  }, [callStatus]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (callStatus === 'CONNECTED') {
      timer = setInterval(() => setDuration(d => d + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [callStatus]);

  const cleanup = () => {
    if (localStream.current) {
      localStream.current.getTracks().forEach(track => track.stop());
      localStream.current = null;
    }
    if (pc.current) {
      pc.current.onicecandidate = null;
      pc.current.ontrack = null;
      pc.current.oniceconnectionstatechange = null;
      pc.current.close();
      pc.current = null;
    }
    ringingAudio.current?.pause();
  };

  const initPeerConnection = () => {
    if (pc.current) return pc.current;

    const newPc = new RTCPeerConnection(ICE_SERVERS);

    newPc.onicecandidate = (event) => {
      if (event.candidate && remoteUser) {
        socket.current.emit("signal", { toId: remoteUser.id, signal: { candidate: event.candidate } });
      }
    };

    newPc.ontrack = (event) => {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0];
      }
    };

    newPc.oniceconnectionstatechange = () => {
      if (newPc.iceConnectionState === 'disconnected' || newPc.iceConnectionState === 'failed') {
        setErrorMessage("Connection lost");
        setTimeout(onClose, 2000);
      }
    };

    pc.current = newPc;
    return newPc;
  };

  const startCall = async () => {
    if (!targetUser) return;
    setCallStatus('CALLING');
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStream.current = stream;
      
      const newPc = initPeerConnection();
      stream.getTracks().forEach(track => newPc.addTrack(track, stream));
      
      const offer = await newPc.createOffer();
      await newPc.setLocalDescription(offer);
      
      socket.current.emit("signal", { toId: targetUser.id, signal: offer });
    } catch (err) {
      console.error("Failed to start call", err);
      setErrorMessage("Microphone access denied");
      setTimeout(onClose, 3000);
    }
  };

  const acceptCall = async () => {
    const offer = (window as any).pendingOffer;
    if (!offer || !remoteUser) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStream.current = stream;
      
      const newPc = initPeerConnection();
      stream.getTracks().forEach(track => newPc.addTrack(track, stream));
      
      await newPc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await newPc.createAnswer();
      await newPc.setLocalDescription(answer);
      
      socket.current.emit("signal", { toId: remoteUser.id, signal: answer });
      setCallStatus('CONNECTED');
    } catch (err) {
      console.error("Failed to accept call", err);
      setErrorMessage("Could not connect");
      setTimeout(onClose, 3000);
    }
  };

  const handleRemoteHangup = () => {
    setCallStatus('IDLE');
    setErrorMessage("Call ended by user");
    setTimeout(onClose, 2000);
  };

  const hangup = () => {
    if (remoteUser) {
      socket.current.emit("signal", { toId: remoteUser.id, signal: { type: 'hangup' } });
    }
    cleanup();
    onClose();
  };

  const toggleMute = () => {
    if (localStream.current) {
      localStream.current.getAudioTracks()[0].enabled = isMuted;
      setIsMuted(!isMuted);
    }
  };

  const formatTime = (s: number) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 10000,
      width: isMinimized ? 240 : 320, 
      background: 'var(--surface)', 
      borderRadius: isMinimized ? 20 : 28,
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', 
      border: '1px solid var(--border)',
      padding: isMinimized ? '12px 16px' : '32px 24px', 
      display: 'flex', 
      flexDirection: isMinimized ? 'row' : 'column', 
      alignItems: 'center',
      gap: isMinimized ? 12 : 0,
      animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
      backdropFilter: 'blur(20px)',
      transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
      cursor: isMinimized ? 'pointer' : 'default'
    }} onClick={() => isMinimized && setIsMinimized(false)}>
      <style jsx>{`
        @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .pulse { animation: pulseBg 2s infinite; }
        @keyframes pulseBg { 0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(79, 116, 253, 0.4); } 70% { transform: scale(1.05); box-shadow: 0 0 0 20px rgba(79, 116, 253, 0); } 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(79, 116, 253, 0); } }
      `}</style>
      
      {!isMinimized && (
        <button 
          onClick={(e) => { e.stopPropagation(); setIsMinimized(true); }}
          style={{ position: 'absolute', top: 16, left: 16, background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}
        >
          <ChevronDown size={20} />
        </button>
      )}

      <div style={{ position: 'relative', marginBottom: isMinimized ? 0 : 24 }}>
        <div className={callStatus === 'CALLING' || callStatus === 'INCOMING' ? 'pulse' : ''} style={{ borderRadius: '50%' }}>
          <Avatar name={remoteUser?.name || "..."} size={isMinimized ? 40 : 96} />
        </div>
        {!isMinimized && (
          <div style={{ position: 'absolute', bottom: 4, right: 4, background: 'var(--primary)', border: '4px solid var(--surface)', borderRadius: '50%', padding: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
            <Volume2 size={18} color="white" />
          </div>
        )}
      </div>

      <div style={{ flex: 1, textAlign: isMinimized ? 'left' : 'center' }}>
        <h3 style={{ fontSize: isMinimized ? 14 : 22, fontWeight: 900, marginBottom: isMinimized ? 0 : 8, color: 'var(--foreground)' }}>
            {remoteUser?.name?.split(' ')[0] || "User"}
            {!isMinimized && ` ${remoteUser?.name?.split(' ').slice(1).join(' ') || ""}`}
        </h3>
        
        {isMinimized ? (
            <div style={{ fontSize: 10, color: callStatus === 'CONNECTED' ? 'var(--success)' : 'var(--muted)', fontWeight: 800 }}>
                {callStatus === 'CONNECTED' ? formatTime(duration) : 'Calling...'}
            </div>
        ) : (
            <div style={{ 
                fontSize: 12, 
                color: errorMessage ? 'var(--danger)' : (callStatus === 'CONNECTED' ? 'var(--success)' : 'var(--muted)'), 
                fontWeight: 800, 
                textTransform: 'uppercase', 
                letterSpacing: 1.5, 
                marginBottom: 32, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: 8,
                background: errorMessage ? 'var(--danger-light)' : (callStatus === 'CONNECTED' ? 'var(--success-light)' : 'var(--muted-bg)'),
                padding: '6px 14px',
                borderRadius: 20
            }}>
                {callStatus === 'CONNECTED' ? <Clock size={14} /> : errorMessage ? <AlertCircle size={14} /> : <div className="animate-pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }} />}
                {errorMessage || (
                callStatus === 'CALLING' ? 'Calling...' : 
                callStatus === 'INCOMING' ? 'Incoming Call' : 
                callStatus === 'CONNECTED' ? `Live • ${formatTime(duration)}` : 'Disconnected'
                )}
            </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: isMinimized ? 8 : 24, alignItems: 'center' }}>
        {callStatus === 'INCOMING' ? (
          <>
            <button onClick={acceptCall} style={{ width: isMinimized ? 36 : 64, height: isMinimized ? 36 : 64, borderRadius: '50%', background: 'var(--success)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', boxShadow: '0 8px 16px rgba(16, 185, 129, 0.3)', transition: '0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
              <Phone size={isMinimized ? 18 : 28} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); hangup(); }} style={{ width: isMinimized ? 36 : 64, height: isMinimized ? 36 : 64, borderRadius: '50%', background: 'var(--danger)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', boxShadow: '0 8px 16px rgba(239, 68, 68, 0.3)', transition: '0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
              <PhoneOff size={isMinimized ? 18 : 28} />
            </button>
          </>
        ) : (
          <>
            <button onClick={(e) => { e.stopPropagation(); toggleMute(); }} style={{ width: isMinimized ? 36 : 56, height: isMinimized ? 36 : 56, borderRadius: '50%', background: isMuted ? 'var(--danger-light)' : 'var(--muted-bg)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isMuted ? 'var(--danger)' : 'var(--foreground)', cursor: 'pointer', transition: '0.2s' }}>
              {isMuted ? <MicOff size={isMinimized ? 16 : 24} /> : <Mic size={isMinimized ? 16 : 24} />}
            </button>
            <button onClick={(e) => { e.stopPropagation(); hangup(); }} style={{ width: isMinimized ? 36 : 64, height: isMinimized ? 36 : 64, borderRadius: '50%', background: 'var(--danger)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', boxShadow: '0 8px 16px rgba(239, 68, 68, 0.3)', transition: '0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
              <PhoneOff size={isMinimized ? 18 : 28} />
            </button>
          </>
        )}
      </div>

      <audio ref={remoteAudioRef} autoPlay />
    </div>
  );
}
