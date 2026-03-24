"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  Send, Paperclip, AtSign, FileText, Image as ImageIcon, 
  X, Hash, Users, Download, File as FileIcon, Search,
  Phone, Video, MoreVertical, Edit2, Trash2, Check, CheckCheck, Eye,
  Clock, Smile, ChevronDown, UserPlus, Globe, Monitor, ShieldCheck,
  PhoneOff, Mic, MicOff, Volume2, User, Zap, Activity, Server, MessageSquare
} from "lucide-react";
import Avatar from "@/components/Avatar";
import TeamMembersModal from "@/components/TeamMembersModal";
import { motion, AnimatePresence } from "framer-motion";
import AudioCall from "@/components/AudioCall";
import GroupMeeting from "@/components/GroupMeeting";
import { getSocket } from "@/lib/socket";

interface Message {
  id: string;
  content: string;
  receiverId?: string;
  groupId?: string;
  sender: { id: string; name: string; employeeId: string; image?: string };
  mentions: { id: string; name: string; employeeId: string }[];
  attachments: { id: string; name: string; url: string; type: string; size: number }[];
  isEdited: boolean;
  isDeleted: boolean;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
}

interface Channel {
  id: string;
  name: string;
  description?: string;
}

interface UserSuggestion {
  id: string;
  name: string;
  employeeId: string;
  department: string;
  status: string;
  lastSeen: string;
  ipAddress?: string | null;
  macAddress?: string | null;
}

interface Group {
  id: string;
  name: string;
  image?: string;
  department?: string;
  members: UserSuggestion[];
}

export default function ChatPage() {
  const { data: session } = useSession();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [users, setUsers] = useState<UserSuggestion[]>([]);
  const [activeTab, setActiveTab ] = useState<'channels' | 'dms' | 'groups'>('channels');
  const [activeCallStatus, setActiveCallStatus] = useState<'IDLE' | 'CALLING' | 'INCOMING' | 'CONNECTED'>('IDLE');
  const [selectedUser, setSelectedUser] = useState<UserSuggestion | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [dmSearch, setDmSearch] = useState("");
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [isActuallyOnline, setIsActuallyOnline] = useState(false);
  
  // Connectivity & Ping State
  const [pingStatus, setPingStatus] = useState<'IDLE' | 'SENDING' | 'ESTABLISHED' | 'FAILED'>('IDLE');
  const [pingLatency, setPingLatency] = useState<number | null>(null);
  const pingStartTimeRef = useRef<number | null>(null);
  
  // Audio Call State
  const [activeCall, setActiveCall] = useState<{ targetUser?: UserSuggestion } | null>(null);
  const [incomingCaller, setIncomingCaller] = useState<{ id: string; name: string } | null>(null);
  const socketRef = useRef<any>(null);
  
  const role = (session?.user as any)?.role || "USER";
  const dept = (session?.user as any)?.department || "";
  const isAdminOrHOD = role === "ADMIN" || role === "HOD";

  // Mentions state
  const [suggestions, setSuggestions] = useState<UserSuggestion[]>([]);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [cursorPos, setCursorPos] = useState(0);
  const [showMembers, setShowMembers] = useState(false);

  // Floating Date Status
  const [floatingDate, setFloatingDate] = useState<string | null>(null);
  const [toasts, setToasts] = useState<any[]>([]);
  const [typingUsersList, setTypingUsersList] = useState<string[]>([]);
  const [showIntegrations, setShowIntegrations] = useState(false);
  const [isSendingExternal, setIsSendingExternal] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const playSound = () => {
    const audio = new Audio("/notification.wav");
    audio.play().catch(() => {});
  };

  // Fetch initial data
  useEffect(() => {
    fetch("/api/chat/channels")
      .then(res => res.json())
      .then(data => {
        setChannels(data);
        if (data.length > 0 && role !== "ADMIN") setSelectedChannel(data[0]);
      });

    fetch("/api/users/list")
      .then(res => res.json())
      .then(data => setUsers(data.filter((u: any) => u.id !== session?.user?.id)));

    fetch("/api/chat/groups")
      .then(res => res.json())
      .then(data => setGroups(data));
  }, [session?.user?.id, role]);

  const searchParams = useSearchParams();

  // URL Parameter Handling for deep links
  useEffect(() => {
    const userId = searchParams.get("userId");
    const groupId = searchParams.get("groupId");
    const channelId = searchParams.get("channelId");

    if (userId && users.length > 0) {
      const user = users.find(u => u.id === userId);
      if (user) {
        setSelectedUser(user);
        setSelectedGroup(null);
        setSelectedChannel(null);
        setActiveTab("dms");
      }
    } else if (groupId && groups.length > 0) {
      const group = groups.find(g => g.id === groupId);
      if (group) {
        setSelectedGroup(group);
        setSelectedUser(null);
        setSelectedChannel(null);
        setActiveTab("groups");
      }
    } else if (channelId && channels.length > 0) {
      const channel = channels.find(c => c.id === channelId);
      if (channel) {
        setSelectedChannel(channel);
        setSelectedUser(null);
        setSelectedGroup(null);
        setActiveTab("channels");
      }
    }
  }, [searchParams, users, groups, channels]);

  const fetchMessages = useCallback(async () => {
    const targetId = selectedChannel?.id || selectedUser?.id || selectedGroup?.id;
    if (!targetId) return;
    const query = selectedChannel ? `channelId=${selectedChannel.id}` : selectedGroup ? `groupId=${selectedGroup.id}` : `receiverId=${selectedUser?.id}`;
    try {
      const res = await fetch(`/api/chat/messages?${query}`);
      if (res.ok) {
          const data = await res.json();
          setMessages(data);
          
          if (selectedUser) {
              const unread = data.filter((m: any) => m.receiverId === session?.user?.id && !m.readAt);
              if (unread.length > 0) {
                  unread.forEach((m: any) => {
                      fetch("/api/chat/messages", {
                          method: "PATCH",
                          body: JSON.stringify({ id: m.id, action: "READ" })
                      });
                  });
              }
          }
      }
    } catch (e) { console.error(e); }
  }, [selectedChannel, selectedUser, selectedGroup, session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id) return;
    const socket = getSocket(session.user.id, session.user.name || "", (session.user as any).department || "");

    // ─── START: Continuous Heartbeat & Active Pulse ───
    const heartbeatTimer = setInterval(() => {
        if (socket.connected) {
            socket.emit("presence:heartbeat");
        }
    }, 15000); // 15s pulse

    // Join room for current selection
    if (selectedChannel) socket.emit("chat:join", { channelId: selectedChannel.id });
    else if (selectedGroup) socket.emit("chat:join", { channelId: selectedGroup.id });

    const handleNewMessage = (msg: Message) => {
      // Check if message belongs to current view
      const isForCurrent = 
        (selectedChannel && msg.groupId === selectedChannel.id) || 
        (selectedGroup && msg.groupId === selectedGroup.id) ||
        (selectedUser && msg.sender.id === selectedUser.id) ||
        (selectedUser && msg.receiverId === selectedUser.id && msg.sender.id === session.user.id);
      
      if (isForCurrent) {
        setMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        // Play sound for incoming message only if not me
        if (msg.sender.id !== session.user.id) playSound();
      }
    };

    const handlePresenceList = (list: any[]) => {
      setUsers(prev => prev.map(u => {
        const found = list.find(l => l.userId === u.id);
        return found ? { ...u, status: found.status } : { ...u, status: "OFFLINE" };
      }));
    };

    const handlePresenceUpdate = ({ userId, status }: any) => {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u));
    };

    const handleTypingUpdate = ({ channelId, typingUsers: uids }: any) => {
      const currentId = selectedChannel?.id || selectedGroup?.id || selectedUser?.id;
      if (channelId === currentId) {
        const names = uids
          .filter((uid: string) => uid !== session.user.id)
          .map((uid: string) => users.find(u => u.id === uid)?.name || "Someone");
        setTypingUsersList(names);
      }
    };

    const handleChatRefresh = ({ senderId }: any) => {
        if (selectedUser?.id === senderId) fetchMessages();
    };

    const handleNewSocketNotification = (notif: any) => {
        // Just play sound and refresh message count if it's a message
        if (notif.type === 'MESSAGE') { 
            playSound();
            fetchMessages(); 
        }
    };

    const handlePulse = (data: any) => {
        console.log("[SOCKET] Pulse received:", data);
        setIsActuallyOnline(true);
    };

    socket.on("chat:message", handleNewMessage);
    socket.on("chat:refresh", handleChatRefresh);
    socket.on("notification:new", handleNewSocketNotification);
    socket.on("presence:list", handlePresenceList);
    socket.on("presence:update", handlePresenceUpdate);
    socket.on("presence:pulse", handlePulse);
    socket.on("typing:update", handleTypingUpdate);

    return () => {
      clearInterval(heartbeatTimer);
      if (selectedChannel) socket.emit("chat:leave", { channelId: selectedChannel.id });
      else if (selectedGroup) socket.emit("chat:join", { channelId: selectedGroup.id });
      socket.off("chat:message", handleNewMessage);
      socket.off("chat:refresh", handleChatRefresh);
      socket.off("notification:new", handleNewSocketNotification);
      socket.off("presence:list", handlePresenceList);
      socket.off("presence:update", handlePresenceUpdate);
      socket.off("presence:pulse", handlePulse);
      socket.off("typing:update", handleTypingUpdate);
    };
  }, [session, selectedChannel, selectedGroup, selectedUser, fetchMessages, playSound]);

  // Fetch initial messages once on selection
  useEffect(() => {
    fetchMessages();
  }, [selectedChannel, selectedGroup, selectedUser]);

  // Automatic Health Check (Ping) when opening a DM
  useEffect(() => {
      if (selectedUser && isActuallyOnline) {
          setPingStatus('SENDING');
          setPingLatency(null);
          pingStartTimeRef.current = Date.now();
          
          fetch("/api/chat/call/signal", {
              method: "POST",
              body: JSON.stringify({ toId: selectedUser.id, type: "PING", data: "{}" })
          });
          
          const timeout = setTimeout(() => {
              setPingStatus(prev => prev === 'SENDING' ? 'FAILED' : prev);
          }, 6000);
          
          return () => clearTimeout(timeout);
      } else {
          setPingStatus('IDLE');
          setPingLatency(null);
      }
  }, [selectedUser, isActuallyOnline]);

  useEffect(() => {
    if (scrollRef.current && messages.length > 0) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const scrollPos = el.scrollTop;
    
    const msgEls = el.querySelectorAll('.message-item');
    let visibleDate = null;
    for (const msgEl of Array.from(msgEls)) {
        const rect = msgEl.getBoundingClientRect();
        if (rect.top >= 100 && rect.top <= 400) {
            const dateStr = (msgEl as HTMLElement).dataset.date;
            if (dateStr) {
                visibleDate = new Date(dateStr).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
                break;
            }
        }
    }
    setFloatingDate(scrollPos > 100 ? visibleDate : null);
  };

  const handleSend = async () => {
    if (!inputText.trim() && attachments.length === 0) return;
    
    if (editingId) {
      const res = await fetch("/api/chat/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, action: "EDIT", content: inputText })
      });
      if (res.ok) {
        setEditingId(null);
        setInputText("");
        fetchMessages();
      }
      return;
    }

    const res = await fetch("/api/chat/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: inputText,
        channelId: selectedChannel?.id,
        receiverId: selectedUser?.id,
        groupId: selectedGroup?.id,
        attachmentIds: attachments || []
      })
    });

    if (res.ok) {
      const savedMsg = await res.json();
      setInputText("");
      setAttachments([]);
      
      // Emit via socket for real-time push
      if (session?.user?.id) {
          const socket = getSocket(session.user.id);
          if (selectedChannel || selectedGroup) {
              socket.emit("chat:message", savedMsg);
          } else if (selectedUser) {
              // For DM, we can also emit it so the other user gets it
              socket.emit("chat:message", savedMsg);
          }
      }
      
      // Still update local state for safety
      setMessages(prev => [...prev, savedMsg]);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setIsUploading(true);
    const formData = new FormData();
    Array.from(e.target.files).forEach(f => formData.append("files", f));

    try {
      const res = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setAttachments(prev => [...prev, ...data]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName || selectedGroupMembers.length === 0) return;
    const res = await fetch("/api/chat/groups", {
      method: "POST",
      body: JSON.stringify({ name: newGroupName, memberIds: selectedGroupMembers })
    });
    if (res.ok) {
      const group = await res.json();
      setGroups(prev => [...prev, group]);
      setNewGroupName("");
      setSelectedGroupMembers([]);
      setShowCreateGroup(false);
      setSelectedGroup(group);
      setActiveTab('groups');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInputText(val);
    const pos = e.target.selectionStart;

    // Emit typing status
    if (session?.user?.id) {
        const socket = getSocket(session.user.id);
        const channelId = selectedChannel?.id || selectedGroup?.id || selectedUser?.id;
        if (channelId) socket.emit("typing:start", { channelId });
    }

    const lastAtIdx = val.lastIndexOf("@", pos - 1);
    if (lastAtIdx !== -1) {
      const query = val.substring(lastAtIdx + 1, pos);
      if (!query.includes(" ")) {
        setMentionQuery(query);
        setCursorPos(pos);
        const filtered = users.filter(u => u.name.toLowerCase().includes(query.toLowerCase()));
        setSuggestions(filtered);
        setShowSuggestions(filtered.length > 0);
        return;
      }
    }
    setShowSuggestions(false);
  };

  const applyMention = (user: UserSuggestion) => {
    const lastAtIdx = inputText.lastIndexOf("@", cursorPos - 1);
    const newVal = inputText.substring(0, lastAtIdx) + "@" + user.name + " " + inputText.substring(cursorPos);
    setInputText(newVal);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const deleteMessage = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    await fetch("/api/chat/messages", {
        method: "PATCH",
        body: JSON.stringify({ id, action: "DELETE" })
    });
    fetchMessages();
  };

  const startEdit = (msg: Message) => {
    setEditingId(msg.id);
    setInputText(msg.content);
    inputRef.current?.focus();
  };

  const getStatusText = (time: string, status: string) => {
    if (status === "ONLINE") return "Online Now";
    const date = new Date(time);
    const diff = Math.floor((new Date().getTime() - date.getTime()) / 60000);
    if (diff < 1) return "Active just now";
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff/60)}h ago`;
    return date.toLocaleDateString();
  };

  // The server (/api/users/list) already filters based on role/dept. 
  // We just apply the search filter and sorting here.
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(dmSearch.toLowerCase()) || 
    u.employeeId.toLowerCase().includes(dmSearch.toLowerCase())
  ).sort((a, b) => {
    const order: Record<string, number> = { ONLINE: 0, IDLE: 1, OFFLINE: 2 };
    return (order[a.status] ?? 2) - (order[b.status] ?? 2);
  });

  return (
    <div className="chat-layout" style={{ display: "flex", height: "calc(100vh - 100px)", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden", position: "relative", zIndex: 1 }}>
      <div style={{ position: "fixed", top: 80, right: 24, zIndex: 3000, display: "flex", flexDirection: "column", gap: 10 }}>
        {toasts.map(t => (
          <div key={t.id} className="animate-slide-in" style={{ 
            background: "var(--surface)", padding: "12px 20px", borderRadius: 12, border: "1px solid var(--border)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.15)", minWidth: 280, display: "flex", alignItems: "center", gap: 12
          }}>
            <Avatar name={t.message.split(":")[0].replace("DM from ", "")} size={36} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--primary)" }}>New Message</div>
              <div style={{ fontSize: 12, color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.message}</div>
              <button 
                onClick={() => {
                  const parts = t.message.split(":");
                  const senderName = parts[0].replace("DM from ", "").trim();
                  const targetUser = users.find(u => u.name === senderName);
                  if (targetUser) {
                    setSelectedUser(targetUser);
                    setSelectedChannel(null);
                    setSelectedGroup(null);
                    setActiveTab('dms');
                  }
                  setToasts(curr => curr.filter(p => p.id !== t.id));
                }}
                style={{ background: "var(--primary)", color: "white", border: "none", borderRadius: 4, padding: "2px 8px", fontSize: 10, marginTop: 4, cursor: "pointer" }}
              >
                View Chat
              </button>
            </div>
            <button onClick={() => setToasts(curr => curr.filter(p => p.id !== t.id))} className="icon-btn-sm"><X size={14} /></button>
          </div>
        ))}
      </div>

      <div style={{ width: 300, borderRight: "1px solid var(--border)", background: "var(--muted-bg)", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "24px 20px 12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em" }}>Teams Chat</h3>
            <button className="icon-btn" title="Create New Chat" onClick={() => { setActiveTab('dms'); setShowSearchInput(true); }}><UserPlus size={20} /></button>
          </div>
          
          <div style={{ display: "flex", background: "var(--surface)", borderRadius: 12, padding: 4, marginBottom: 8, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.02)" }}>
            <button onClick={() => { setActiveTab('channels'); setShowSearchInput(false); }} style={{ flex: 1, padding: "8px", border: "none", borderRadius: 10, fontSize: 12, fontWeight: activeTab === 'channels' ? 700 : 500, background: activeTab === 'channels' ? "var(--primary)" : "transparent", color: activeTab === 'channels' ? "white" : "var(--muted)", cursor: "pointer", transition: "all 0.2s" }}>Channels</button>
            <button onClick={() => { setActiveTab('groups'); setShowSearchInput(false); }} style={{ flex: 1, padding: "8px", border: "none", borderRadius: 10, fontSize: 12, fontWeight: activeTab === 'groups' ? 700 : 500, background: activeTab === 'groups' ? "var(--primary)" : "transparent", color: activeTab === 'groups' ? "white" : "var(--muted)", cursor: "pointer", transition: "all 0.2s" }}>Groups</button>
            <button onClick={() => setActiveTab('dms')} style={{ flex: 1, padding: "8px", border: "none", borderRadius: 10, fontSize: 12, fontWeight: activeTab === 'dms' ? 700 : 500, background: activeTab === 'dms' ? "var(--primary)" : "transparent", color: activeTab === 'dms' ? "white" : "var(--muted)", cursor: "pointer", transition: "all 0.2s" }}>DMs</button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
            {activeTab === 'channels' ? (
                <div style={{ padding: "10px 0" }}>
                    <div style={{ padding: "0 20px 8px", fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "1px" }}>Public Channels</div>
                    {role === "ADMIN" ? (
                      <div style={{ padding: "30px 20px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
                        Admin cannot joined public groups. <br/> Create a private group to start discussions.
                      </div>
                    ) : channels.map(ch => (
                        <div key={ch.id} onClick={() => {setSelectedChannel(ch); setSelectedUser(null); setSelectedGroup(null);}} style={{ padding: "12px 20px", cursor: "pointer", background: selectedChannel?.id === ch.id ? "var(--primary-light)" : "transparent", color: selectedChannel?.id === ch.id ? "var(--primary)" : "inherit", borderLeft: selectedChannel?.id === ch.id ? "4px solid var(--primary)" : "4px solid transparent", display: "flex", alignItems: "center", gap: 12, fontWeight: selectedChannel?.id === ch.id ? 700 : 400 }}>
                            <Hash size={18} style={{ opacity: 0.7 }} /> 
                            <span style={{ fontSize: 14 }}>{ch.name}</span>
                        </div>
                    ))}
                </div>
            ) : activeTab === 'groups' ? (
                <div style={{ padding: "10px 0" }}>
                    <div style={{ padding: "0 20px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "1px" }}>YOUR GROUPS</span>
                        <button onClick={() => setShowCreateGroup(true)} style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer" }}><UserPlus size={16} /></button>
                    </div>
                    {groups.map(g => (
                        <div key={g.id} onClick={() => { setSelectedGroup(g); setSelectedChannel(null); setSelectedUser(null); }} style={{ padding: "12px 20px", cursor: "pointer", background: selectedGroup?.id === g.id ? "var(--primary-light)" : "transparent", borderLeft: selectedGroup?.id === g.id ? "4px solid var(--primary)" : "4px solid transparent", display: "flex", alignItems: "center", gap: 12 }}>
                            <Avatar name={g.name} size={36} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 14, fontWeight: selectedGroup?.id === g.id ? 700 : 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.name}</div>
                                <div style={{ fontSize: 11, color: "var(--muted)" }}>{g.members.length} members</div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div style={{ padding: "10px 0" }}>
                    <div style={{ padding: "0 20px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "1px" }}>DIRECT MESSAGES</span>
                        <Search size={14} style={{ cursor: "pointer", color: "var(--muted)" }} onClick={() => setShowSearchInput(!showSearchInput)} />
                    </div>
                    
                    {(showSearchInput || dmSearch) && (
                        <div style={{ padding: "0 15px 15px" }}>
                            <div style={{ position: "relative" }}>
                                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                                <input autoFocus value={dmSearch} onChange={e => setDmSearch(e.target.value)} placeholder="Search team member..." style={{ width: "100%", padding: "10px 10px 10px 32px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 13, outline: "none", boxShadow: "0 2px 5px rgba(0,0,0,0.03)" }} />
                            </div>
                        </div>
                    )}
                    
                    {filteredUsers.map(u => (
                        <div key={u.id} onClick={() => { setSelectedUser(u); setSelectedChannel(null); setSelectedGroup(null); setShowSearchInput(false); }} style={{ padding: "12px 20px", cursor: "pointer", background: selectedUser?.id === u.id ? "var(--primary-light)" : "transparent", borderLeft: selectedUser?.id === u.id ? "4px solid var(--primary)" : "4px solid transparent", display: "flex", alignItems: "center", gap: 12, transition: "background 0.2s" }}>
                            <Avatar name={u.name} size={36} showStatus status={u.status as any} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 13, fontWeight: selectedUser?.id === u.id ? 800 : 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.name}</div>
                                <div style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>[{u.employeeId}] - {u.department}</div>
                                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>{getStatusText(u.lastSeen, u.status)}</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--background)" }}>
        {/* Chat Header */}
        {(selectedChannel || selectedUser || selectedGroup) && (
          <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface)", zIndex: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1 }}>
                  {(selectedUser || selectedGroup) && <Avatar name={(selectedUser || selectedGroup)!.name} size={44} showStatus={!!selectedUser} status={selectedUser?.status as any} />}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 900, color: "var(--foreground)", display: "flex", alignItems: "center", gap: 8 }}>
                      {selectedChannel ? `# ${selectedChannel.name}` : (selectedUser || selectedGroup)?.name}
                      {selectedUser && activeCall && activeCallStatus === 'CONNECTED' && activeCall.targetUser?.id === selectedUser.id && (
                          <motion.span 
                              initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                              style={{ background: "#ef4444", color: "white", fontSize: 10, padding: "2px 8px", borderRadius: 20, display: "flex", alignItems: "center", gap: 4, fontWeight: 900 }}
                          >
                              <div style={{ width: 6, height: 6, background: "white", borderRadius: "50%", animation: "pulse 1s infinite" }}></div>
                              ON CALL
                          </motion.span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
                      {selectedChannel?.description || selectedGroup?.department || (selectedUser && `${selectedUser.department} • ${selectedUser.employeeId}`)}
                      {selectedUser && (
                          <span style={{ fontSize: 10, color: "var(--muted)", background: "var(--muted-bg)", padding: "2px 6px", borderRadius: 4, fontFamily: "monospace" }}>
                              {selectedUser.ipAddress || "127.0.0.1"} • {selectedUser.macAddress || "00:00:00:00:00:00"}
                          </span>
                      )}

                      {/* Professional Connectivity Status Bar */}
                      {selectedUser && (
                          <div style={{ 
                              display: "flex", alignItems: "center", gap: 12, background: "rgba(0,0,0,0.04)", 
                              padding: "4px 14px", borderRadius: 12, border: "1px solid var(--border)", 
                              marginLeft: 12, height: 32, boxShadow: "0 2px 5px rgba(0,0,0,0.02)"
                          }}>
                            {/* Local Node */}
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <Monitor size={14} style={{ color: "var(--success)" }} />
                                <div style={{ display: "flex", flexDirection: "column" }}>
                                  <span style={{ fontSize: 8, fontWeight: 900, color: "var(--muted)", lineHeight: 1 }}>LOCAL</span>
                                  <span style={{ fontSize: 10, fontWeight: 800, color: "var(--foreground)", lineHeight: 1 }}>YOU</span>
                                </div>
                            </div>
                            
                            {/* Link A */}
                            <div style={{ width: 30, height: 1, background: pingStatus === 'ESTABLISHED' ? "var(--success)" : "var(--border)", position: "relative" }}>
                                {pingStatus === 'SENDING' && (
                                    <motion.div 
                                        animate={{ left: ["0%", "100%"] }}
                                        transition={{ repeat: Infinity, duration: 1.2 }}
                                        style={{ position: "absolute", top: -2, width: 4, height: 4, background: "var(--primary)", borderRadius: "50%", boxShadow: "0 0 5px var(--primary)" }}
                                    />
                                )}
                            </div>
                            
                            {/* Server Node (The Bridge) */}
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                               <Server size={14} style={{ 
                                  color: pingStatus === 'ESTABLISHED' ? "var(--success)" : 
                                         pingStatus === 'SENDING' ? "var(--primary)" : 
                                         pingStatus === 'FAILED' ? "var(--danger)" : "var(--muted)" 
                               }} />
                               <div style={{ display: "flex", flexDirection: "column" }}>
                                  <span style={{ fontSize: 8, fontWeight: 900, color: "var(--muted)", lineHeight: 1 }}>HUB</span>
                                  <span style={{ fontSize: 10, fontWeight: 800, color: "var(--foreground)", lineHeight: 1 }}>PROJEX</span>
                               </div>
                            </div>

                            {/* Link B */}
                            <div style={{ width: 30, height: 1, background: pingStatus === 'ESTABLISHED' ? "var(--success)" : "var(--border)", position: "relative" }}>
                                {pingStatus === 'SENDING' && (
                                    <motion.div 
                                        animate={{ left: ["0%", "100%"] }}
                                        transition={{ repeat: Infinity, duration: 1.2, delay: 0.6 }}
                                        style={{ position: "absolute", top: -2, width: 4, height: 4, background: "var(--primary)", borderRadius: "50%", boxShadow: "0 0 5px var(--primary)" }}
                                    />
                                )}
                            </div>

                            {/* Remote Node */}
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <Monitor size={14} style={{ 
                                    color: pingStatus === 'ESTABLISHED' ? "var(--success)" : 
                                           pingStatus === 'FAILED' ? "var(--danger)" : "var(--muted)" 
                                }} />
                                <div style={{ display: "flex", flexDirection: "column" }}>
                                  <span style={{ fontSize: 8, fontWeight: 900, color: "var(--muted)", lineHeight: 1 }}>REMOTE</span>
                                  <span style={{ fontSize: 10, fontWeight: 800, color: "var(--foreground)", lineHeight: 1 }}>TARGET</span>
                                </div>
                            </div>
                            
                            {/* Intel Metrics */}
                            <div style={{ 
                                display: "flex", alignItems: "center", gap: 6, marginLeft: 6, paddingLeft: 12, 
                                borderLeft: "1px solid var(--border)", height: "60%" 
                            }}>
                               {pingStatus === 'ESTABLISHED' && pingLatency && (
                                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                      <Activity size={12} style={{ color: "var(--success)" }} />
                                      <span style={{ fontSize: 11, fontWeight: 900, color: "var(--success)", fontFamily: "monospace" }}>{pingLatency}ms</span>
                                  </div>
                               )}
                               {pingStatus === 'FAILED' && (
                                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                      <Zap size={12} style={{ color: "var(--danger)" }} />
                                      <span style={{ fontSize: 11, fontWeight: 900, color: "var(--danger)", fontFamily: "monospace" }}>TIMEOUT</span>
                                  </div>
                               )}
                            </div>
                          </div>
                      )}
                    </div>
                  </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                  {selectedUser && (
                    <>
                      <button onClick={() => window.dispatchEvent(new CustomEvent('projex-start-call', { detail: { targetUser: selectedUser } }))} className="icon-btn-hover" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "8px 12px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: "var(--primary)" }}>
                        <Phone size={18} /> Call
                      </button>
                      <button className="icon-btn-hover" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "8px 12px", borderRadius: 10, cursor: "pointer", color: "var(--muted)" }}>
                        <Video size={18} />
                      </button>
                    </>
                  )}
                  {selectedGroup && (
                       <button onClick={() => window.dispatchEvent(new CustomEvent('projex-start-meeting', { detail: { roomId: selectedGroup.id, roomName: selectedGroup.name } }))} style={{ background: "var(--primary)", color: "white", border: "none", padding: "8px 16px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, boxShadow: "0 4px 12px rgba(59, 130, 246, 0.2)" }}>
                           <Users size={18} /> Start Meeting
                       </button>
                   )}
                  <button className="icon-btn" onClick={() => setShowMembers(true)}><Users size={18} /></button>
                  <button className="icon-btn" onClick={() => setShowSearchInput(!showSearchInput)}><Search size={18} /></button>
                  
                  {/* CROSS-PLATFORM INTEGRATIONS TRAY */}
                  <div style={{ position: "relative" }}>
                    <button className="icon-btn" onClick={() => setShowIntegrations(!showIntegrations)}>
                      <MoreVertical size={18} />
                    </button>
                    <AnimatePresence>
                      {showIntegrations && selectedUser && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          style={{
                            position: "absolute", top: "100%", right: 0, marginTop: 12,
                            background: "white", border: "1px solid #E2E8F0", borderRadius: 16,
                            boxShadow: "0 20px 40px -10px rgba(0,0,0,0.15)", width: 260,
                            zIndex: 9999, padding: 16, display: "flex", flexDirection: "column", gap: 12
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>
                            External Alerts Bridge
                          </div>

                          {[
                            { id: "whatsapp", label: "Send to WhatsApp", icon: <MessageSquare size={16} />, color: "#25D366" },
                            { id: "teams", label: "Send to MS Teams", icon: <Users size={16} />, color: "#5B5FC7" },
                            { id: "telegram", label: "Send via Telegram", icon: <Send size={16} />, color: "#0088cc" },
                            { id: "email", label: "SMTP Urgent Email", icon: <FileText size={16} />, color: "#EA4335" }
                          ].map(platform => (
                            <button
                               key={platform.id}
                               disabled={isSendingExternal !== null || !inputText.trim()}
                               onClick={async () => {
                                  setIsSendingExternal(platform.id);
                                  try {
                                     await fetch("/api/integration/send", {
                                         method: "POST",
                                         headers: { "Content-Type": "application/json" },
                                         body: JSON.stringify({ provider: platform.id, toUserId: selectedUser.id, message: inputText, pushAlert: true })
                                     });
                                     // Flash success toast locally
                                  } catch (e) {
                                     // Handle failure
                                  } finally {
                                     setIsSendingExternal(null);
                                     setShowIntegrations(false);
                                     setInputText(""); // Clear after sending
                                  }
                               }}
                               style={{
                                 display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                                 background: "#F8FAFC", border: "1px solid #F1F5F9", borderRadius: 12,
                                 cursor: (!inputText.trim() || isSendingExternal !== null) ? "not-allowed" : "pointer",
                                 opacity: (!inputText.trim()) ? 0.5 : 1, transition: "0.2s", color: "#0F172A", fontSize: 13, fontWeight: 700
                               }}
                               onMouseEnter={e => { if (inputText.trim()) { e.currentTarget.style.background = "#EFF6FF"; e.currentTarget.style.borderColor = "#BFDBFE"; } }}
                               onMouseLeave={e => { e.currentTarget.style.background = "#F8FAFC"; e.currentTarget.style.borderColor = "#F1F5F9"; }}
                            >
                               <div style={{ color: platform.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                  {isSendingExternal === platform.id ? <div className="animate-pulse"><Activity size={16} /></div> : platform.icon}
                               </div>
                               {isSendingExternal === platform.id ? "Bridging payload..." : platform.label}
                            </button>
                          ))}
                          {!inputText.trim() && (
                            <div style={{ fontSize: 10, color: "var(--danger)", textAlign: "center", fontStyle: "italic", marginTop: -4 }}>
                               Type a message below first to enable external bridging.
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
              </div>
          </div>
        )}

        <div ref={scrollRef} onScroll={handleScroll} style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: 28, position: "relative", scrollBehavior: "smooth" }}>
            {messages.map((msg, i) => {
                const isMe = msg.sender.id === session?.user?.id;
                const isDeleted = msg.isDeleted;
                return (
                    <div key={msg.id} className="message-item" data-date={msg.createdAt} style={{ display: "flex", gap: 14, flexDirection: isMe ? "row-reverse" : "row", alignItems: "flex-start" }}>
                        <Avatar name={msg.sender.name} size={40} />
                        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: isMe ? "flex-end" : "flex-start" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexDirection: isMe ? "row-reverse" : "row" }}>
                                <span style={{ fontWeight: 800, fontSize: 14 }}>{msg.sender.name}</span>
                                <span style={{ fontSize: 11, color: "var(--muted)" }}>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, flexDirection: isMe ? "row-reverse" : "row" }}>
                                <div style={{ padding: "12px 18px", borderRadius: "16px", border: "1px solid var(--border)", maxWidth: "85%", background: isMe ? "var(--primary-light)" : "var(--surface)", color: isDeleted ? "var(--muted)" : "inherit", lineHeight: 1.6, fontSize: 14.5, borderTopRightRadius: isMe ? "4px" : "16px", borderTopLeftRadius: !isMe ? "4px" : "16px" }}>
                                    {msg.content}
                                </div>
                                {isMe && !isDeleted && (
                                    <div className="msg-actions" style={{ display: "flex", gap: 6 }}>
                                        <button onClick={() => startEdit(msg)} className="icon-btn-sm"><Edit2 size={13} /></button>
                                        <button onClick={() => deleteMessage(msg.id)} className="icon-btn-sm"><Trash2 size={13} /></button>
                                    </div>
                                )}
                            </div>
                            {msg.attachments?.length > 0 && (
                                <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
                                    {msg.attachments.map(att => (
                                        <div key={att.id} style={{ padding: "10px 14px", border: "1px solid var(--border)", borderRadius: 12, display: "flex", alignItems: "center", gap: 12, background: "var(--surface)", minWidth: 200 }}>
                                            <FileText size={18} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{att.name}</div>
                                                <div style={{ fontSize: 10, color: "var(--muted)" }}>{(att.size / 1024).toFixed(1)} KB</div>
                                            </div>
                                            <a href={att.url} download style={{ color: "var(--primary)" }}><Download size={16} /></a>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>

        {floatingDate && floatingDate.trim() && (
          <div style={{ position: "sticky", top: 12, left: "50%", transform: "translateX(-50%)", background: "var(--primary)", color: "white", padding: "6px 16px", borderRadius: 20, fontSize: 11, fontWeight: 800, boxShadow: "0 4px 12px rgba(0,0,0,0.15)", zIndex: 10 }}>{floatingDate}</div>
        )}

        {/* Input Area */}
        <div style={{ padding: "16px 24px 24px", background: "var(--surface)", borderTop: "1px solid var(--border)", position: "relative" }}>
            <AnimatePresence>
                {typingUsersList.length > 0 && (
                    <motion.div 
                        initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }}
                        style={{ position: "absolute", top: -25, left: 24, fontSize: 11, color: "var(--primary)", fontWeight: 700, fontStyle: "italic", background: "var(--surface)", padding: "2px 8px", borderRadius: 4, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, border: "1px solid var(--border)", borderBottom: "none" }}
                    >
                        {typingUsersList.length === 1 ? `${typingUsersList[0]} is typing...` : `${typingUsersList.length} people are typing...`}
                    </motion.div>
                )}
            </AnimatePresence>
            
            {attachments.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
                    {attachments.map((att, i) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--muted-bg)", padding: "6px 12px", borderRadius: 10, border: "1px solid var(--border)" }}>
                            <FileIcon size={14} />
                            <span style={{ fontSize: 12, fontWeight: 600 }}>{att.name}</span>
                            <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} style={{ border: "none", background: "none", color: "var(--danger)", cursor: "pointer" }}><X size={14} /></button>
                        </div>
                    ))}
                </div>
            )}

            <div style={{ position: "relative" }}>
                {showSuggestions && (
                    <div style={{ position: "absolute", bottom: "100%", left: 0, width: 240, background: "white", borderRadius: 12, boxShadow: "0 -10px 30px rgba(0,0,0,0.15)", border: "1px solid var(--border)", overflow: "hidden", marginBottom: 10, zIndex: 100 }}>
                        {suggestions.map((u, i) => (
                            <div key={u.id} onClick={() => applyMention(u)} style={{ padding: "10px 16px", cursor: "pointer", background: i === suggestionIndex ? "var(--primary-light)" : "transparent", display: "flex", alignItems: "center", gap: 12 }}>
                                <Avatar name={u.name} size={28} />
                                <div style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</div>
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ display: "flex", gap: 12, alignItems: "flex-end", background: "var(--muted-bg)", padding: "12px 16px", borderRadius: 16, border: "1px solid var(--border)" }}>
                    <label style={{ cursor: "pointer", padding: 6 }}>
                        <Paperclip size={20} color="var(--muted)" />
                        <input type="file" multiple hidden onChange={handleFileUpload} />
                    </label>
                    <textarea 
                        ref={inputRef}
                        value={inputText}
                        onChange={handleInputChange}
                        onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder={editingId ? "Edit message..." : "Type your message here..."}
                        style={{ flex: 1, background: "transparent", border: "none", outline: "none", resize: "none", padding: "8px 0", fontSize: 14, minHeight: 24, maxHeight: 120, fontFamily: "inherit" }}
                    />
                    <div style={{ display: "flex", gap: 4 }}>
                        <button className="icon-btn-sm"><Smile size={20} /></button>
                        <button onClick={handleSend} disabled={!inputText.trim() && attachments.length === 0} style={{ width: 40, height: 40, borderRadius: 12, background: "var(--primary)", border: "none", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", opacity: (!inputText.trim() && attachments.length === 0) ? 0.5 : 1 }}>
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* Meetings and Calls are now handled globally in layout.tsx */}
      
      {showCreateGroup && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 6000 }}>
             <div style={{ background: "white", padding: 32, borderRadius: 24, width: 450, boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
                <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8 }}>Create Group</h3>
                <p style={{ color: "var(--muted)", marginBottom: 24, fontSize: 14 }}>Create a private workspace for your team discussions.</p>
                
                <input value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="Group Name" style={{ width: "100%", padding: "14px 20px", borderRadius: 12, border: "1px solid var(--border)", marginBottom: 20, fontSize: 14 }} />
                
                <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 700 }}>Select Members</div>
                <div style={{ maxHeight: 200, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 12, padding: 8, marginBottom: 24 }}>
                    {users.map(u => (
                        <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px" }}>
                            <input type="checkbox" checked={selectedGroupMembers.includes(u.id)} onChange={e => {
                                if (e.target.checked) setSelectedGroupMembers([...selectedGroupMembers, u.id]);
                                else setSelectedGroupMembers(selectedGroupMembers.filter(id => id !== u.id));
                            }} />
                            <Avatar name={u.name} size={32} />
                            <span style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</span>
                        </div>
                    ))}
                </div>

                <div style={{ display: "flex", gap: 12 }}>
                    <button onClick={() => setShowCreateGroup(false)} style={{ flex: 1, padding: "12px", border: "none", borderRadius: 12, background: "var(--muted-bg)", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                    <button onClick={handleCreateGroup} style={{ flex: 1, padding: "12px", border: "none", borderRadius: 12, background: "var(--primary)", color: "white", fontWeight: 700, cursor: "pointer" }}>Create</button>
                </div>
             </div>
        </div>
      )}

      {showMembers && (
        <TeamMembersModal 
          isOpen={showMembers} 
          onClose={() => setShowMembers(false)} 
          members={selectedGroup ? selectedGroup.members : users}
          title={selectedGroup ? `Members of ${selectedGroup.name}` : "Team Members"}
        />
      )}

      <style jsx>{`
        @keyframes pulse { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }
        .animate-pulse { animation: pulse 1s infinite; }
      `}</style>
    </div>
  );
}
