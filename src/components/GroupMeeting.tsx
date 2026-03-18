import { useState, useEffect, useRef } from "react";
import { 
  PhoneOff, Mic, MicOff, Camera, CameraOff, 
  Monitor, StopCircle, User, Maximize2, Minimize2, 
  Layout, Grid, Users, MoreVertical
} from "lucide-react";
import Avatar from "./Avatar";
import { getSocket } from "@/lib/socket";

interface Participant {
  id: string;
  name: string;
  stream?: MediaStream;
  pc?: RTCPeerConnection;
}

interface GroupMeetingProps {
  currentUser: { id: string; name: string };
  roomId: string;
  roomName: string;
  onClose: () => void;
}

export default function GroupMeeting({ currentUser, roomId, roomName, onClose }: GroupMeetingProps) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'presenter'>('grid');
  const [error, setError] = useState<string | null>(null);

  const localStream = useRef<MediaStream | null>(null);
  const pcs = useRef<Map<string, RTCPeerConnection>>(new Map());
  const socket = useRef<any>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    socket.current = getSocket(currentUser.id);
    socket.current.emit("join_room", roomId);

    socket.current.on("room_participants", async (userIds: string[]) => {
      // New user receives existing participants
      userIds.forEach(id => {
        createPeerConnection(id, true); // Initiate offer to existing ones
      });
    });

    socket.current.on("user_joined", ({ userId }: { userId: string }) => {
      // Existing user receives new user - wait for their offer
      createPeerConnection(userId, false);
    });

    socket.current.on("user_left", ({ userId }: { userId: string }) => {
      removeParticipant(userId);
    });

    socket.current.on("signal", async ({ fromId, signal }: any) => {
      const pc = pcs.current.get(fromId);
      if (!pc) return;

      if (signal.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.current.emit("signal", { toId: fromId, signal: answer });
      } else if (signal.type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
      } else if (signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(console.error);
      }
    });

    return () => {
      stopLocalStream();
      pcs.current.forEach(pc => pc.close());
      socket.current.emit("leave_room", roomId);
      socket.current.off("room_participants");
      socket.current.off("user_joined");
      socket.current.off("user_left");
      socket.current.off("signal");
    };
  }, [roomId]);

  const createPeerConnection = async (userId: string, isInitiator: boolean) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });

    pcs.current.set(userId, pc);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.current.emit("signal", { toId: userId, signal: { candidate: event.candidate } });
      }
    };

    pc.ontrack = (event) => {
      setParticipants(prev => {
        const found = prev.find(p => p.id === userId);
        if (found) {
          found.stream = event.streams[0];
          return [...prev];
        }
        return [...prev, { id: userId, name: "Participant", stream: event.streams[0] }];
      });
    };

    if (localStream.current) {
      localStream.current.getTracks().forEach(track => {
        pc.addTrack(track, localStream.current!);
      });
    }

    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.current.emit("signal", { toId: userId, signal: offer });
    }

    return pc;
  };

  const removeParticipant = (userId: string) => {
    const pc = pcs.current.get(userId);
    if (pc) pc.close();
    pcs.current.delete(userId);
    setParticipants(prev => prev.filter(p => p.id !== userId));
  };

  const startMedia = async (video: boolean) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
      localStream.current = stream;
      setIsVideoOn(video);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      
      // Add tracks to all existing peer connections
      pcs.current.forEach(pc => {
        stream.getTracks().forEach(track => {
          pc.addTrack(track, stream);
        });
      });
    } catch (err) {
      setError("Permission denied for media");
    }
  };

  const stopLocalStream = () => {
    if (localStream.current) {
      localStream.current.getTracks().forEach(t => t.stop());
      localStream.current = null;
    }
    setIsVideoOn(false);
    setIsScreenSharing(false);
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      stopLocalStream();
      startMedia(isVideoOn);
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        stopLocalStream();
        localStream.current = stream;
        setIsScreenSharing(true);
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        
        pcs.current.forEach(pc => {
          stream.getTracks().forEach(track => {
            pc.addTrack(track, stream);
          });
        });
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000, 
      background: '#0a0a0c', color: 'white',
      display: 'flex', flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{ padding: '20px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ background: 'var(--primary)', padding: 10, borderRadius: 12 }}>
            <Users size={20} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{roomName}</h2>
            <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>{participants.length + 1} people in meeting • LAN Mode</p>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => setLayoutMode(layoutMode === 'grid' ? 'presenter' : 'grid')} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', padding: '10px 16px', borderRadius: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
            {layoutMode === 'grid' ? <Layout size={18} /> : <Grid size={18} />}
            Layout
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      <div style={{ flex: 1, padding: 24, display: 'grid', gridTemplateColumns: layoutMode === 'grid' ? 'repeat(auto-fit, minmax(320px, 1fr))' : '1fr 300px', gap: 20 }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: layoutMode === 'grid' ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', gap: 16 }}>
          {/* Local User */}
          <div style={{ position: 'relative', borderRadius: 24, background: '#1c1c1f', overflow: 'hidden', aspectRatio: '16/9', border: '2px solid rgba(255,255,255,0.05)' }}>
            <video ref={localVideoRef} autoPlay muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {!isVideoOn && !isScreenSharing && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
                <Avatar name={currentUser.name} size={96} />
                <span style={{ fontWeight: 700, fontSize: 18 }}>You</span>
              </div>
            )}
            <div style={{ position: 'absolute', bottom: 16, left: 16, background: 'rgba(0,0,0,0.5)', padding: '6px 14px', borderRadius: 12, fontSize: 12, fontWeight: 700, backdropFilter: 'blur(10px)' }}>
              You (Local) {isMuted && '• Muted'}
            </div>
          </div>

          {/* Remote Participants */}
          {participants.map(p => (
            <RemoteParticipant key={p.id} participant={p} />
          ))}
        </div>

        {layoutMode === 'presenter' && (
          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 24, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>Participants</h4>
            {/* List Mini Previews */}
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div style={{ padding: '24px 40px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 40 }}>
        <div style={{ display: 'flex', gap: 16 }}>
          <button onClick={() => setIsMuted(!isMuted)} style={{ 
            width: 56, height: 56, borderRadius: '50%', border: 'none', cursor: 'pointer',
            background: isMuted ? '#ef4444' : 'rgba(255,255,255,0.08)', 
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' 
          }}>
            {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
          </button>
          
          <button onClick={() => isVideoOn ? stopLocalStream() : startMedia(true)} style={{ 
            width: 56, height: 56, borderRadius: '50%', border: 'none', cursor: 'pointer',
            background: isVideoOn ? 'var(--primary)' : 'rgba(255,255,255,0.08)', 
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' 
          }}>
            {isVideoOn ? <Camera size={24} /> : <CameraOff size={24} />}
          </button>

          <button onClick={toggleScreenShare} style={{ 
            width: 56, height: 56, borderRadius: '50%', border: 'none', cursor: 'pointer',
            background: isScreenSharing ? '#eab308' : 'rgba(255,255,255,0.08)', 
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' 
          }}>
            <Monitor size={24} />
          </button>
        </div>

        <button onClick={onClose} style={{ 
          padding: '14px 40px', borderRadius: 40, border: 'none', cursor: 'pointer',
          background: '#ef4444', color: 'white', fontWeight: 800, fontSize: 15,
          display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 10px 20px rgba(239, 68, 68, 0.2)'
        }}>
          <PhoneOff size={20} /> Leave Meeting
        </button>

        <div style={{ position: 'absolute', right: 40, display: 'flex', gap: 12 }}>
          <button className="icon-btn" style={{ background: 'rgba(255,255,255,0.05)', color: 'white' }}><MoreVertical size={20} /></button>
        </div>
      </div>
    </div>
  );
}

function RemoteParticipant({ participant }: { participant: Participant }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && participant.stream) {
      videoRef.current.srcObject = participant.stream;
    }
  }, [participant.stream]);

  return (
    <div style={{ position: 'relative', borderRadius: 24, background: '#1c1c1f', overflow: 'hidden', aspectRatio: '16/9', border: '1px solid rgba(255,255,255,0.05)' }}>
      <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      {!participant.stream && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
          <Avatar name={participant.name} size={64} />
          <span style={{ fontWeight: 700 }}>{participant.name}</span>
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(0,0,0,0.5)', padding: '4px 12px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
        {participant.name}
      </div>
    </div>
  );
}
