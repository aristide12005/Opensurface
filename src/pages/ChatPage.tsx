import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Send, Image, Mic, Paperclip, MoreVertical, Shield, Home } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, ChatRoom, ChatMessage, Property, User } from '@/lib/supabase'
import { format } from 'date-fns'
import { toast } from 'sonner'

export default function ChatPage() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [chatRoom, setChatRoom] = useState<ChatRoom | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [property, setProperty] = useState<Property | null>(null)
  const [otherUser, setOtherUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([])

  useEffect(() => {
    if (!user) return

    async function loadChatRooms() {
      const { data } = await supabase
        .from('chat_rooms')
        .select('*')
        .contains('participants', [user?.id])
        .order('updated_at', { ascending: false })

      if (data) setChatRooms(data)
    }

    loadChatRooms()
  }, [user])

  useEffect(() => {
    if (!roomId || !user) {
      setLoading(false)
      return
    }

    async function loadChatRoom() {
      const { data: room } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('id', roomId)
        .maybeSingle()

      if (room) {
        setChatRoom(room)

        const { data: propData } = await supabase
          .from('properties')
          .select('*')
          .eq('id', room.property_id)
          .maybeSingle()

        setProperty(propData)

        const otherUserId = room.participants.find((p: string) => p !== user?.id)
        if (otherUserId) {
          const { data: otherUserData } = await supabase
            .from('users')
            .select('*')
            .eq('id', otherUserId)
            .maybeSingle()

          setOtherUser(otherUserData)
        }

        const { data: messagesData } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('chat_room_id', roomId)
          .order('created_at', { ascending: true })

        setMessages(messagesData || [])
      }

      setLoading(false)
    }

    loadChatRoom()

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `chat_room_id=eq.${roomId}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as ChatMessage])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId, user])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !user || !roomId || sending) return

    setSending(true)
    const messageText = newMessage.trim()
    setNewMessage('')

    try {
      const { error } = await supabase.from('chat_messages').insert({
        chat_room_id: roomId,
        sender_id: user.id,
        message_type: 'text',
        content: messageText,
        read_by: [user.id]
      })

      if (error) throw error

      await supabase
        .from('chat_rooms')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', roomId)
    } catch (err) {
      toast.error('Failed to send message')
      setNewMessage(messageText)
    } finally {
      setSending(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white p-4">
        <p className="text-slate-600 mb-4">Please sign in to access chat</p>
        <button onClick={() => navigate('/auth?mode=login')} className="text-primary font-medium">
          Sign In
        </button>
      </div>
    )
  }

  if (!roomId) {
    return (
      <div className="min-h-screen bg-white">
        <header className="sticky top-0 z-10 bg-white border-b border-slate-100">
          <div className="flex items-center gap-4 p-4">
            <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-slate-100 rounded-lg transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold">Messages</h1>
          </div>
        </header>

        <div className="p-4">
          {chatRooms.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Home className="w-8 h-8 text-slate-400" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 mb-2">No conversations yet</h2>
              <p className="text-slate-500 mb-4">Start a conversation by viewing a property</p>
              <button
                onClick={() => navigate('/explore')}
                className="bg-primary text-white px-6 py-2 rounded-xl font-medium hover:bg-primary/90 transition"
              >
                Explore Properties
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {chatRooms.map((room) => (
                <button
                  key={room.id}
                  onClick={() => navigate(`/chat/${room.id}`)}
                  className="w-full p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition text-left"
                >
                  <p className="font-medium text-slate-900">Chat Room</p>
                  <p className="text-sm text-slate-500">Property: {room.property_id.slice(0, 8)}...</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {format(new Date(room.updated_at), 'MMM d, h:mm a')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      <header className="flex-shrink-0 bg-white border-b border-slate-100">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/chat')} className="p-2 hover:bg-slate-100 rounded-lg transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-semibold text-slate-900">{otherUser?.full_name || 'Chat'}</h1>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Shield className="w-3 h-3 text-green-500" />
                Verified {otherUser?.role || 'user'}
              </p>
            </div>
          </div>
          <button className="p-2 hover:bg-slate-100 rounded-lg transition">
            <MoreVertical className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {property && (
          <div className="px-4 pb-3">
            <button
              onClick={() => navigate(`/property/${property.id}`)}
              className="w-full bg-slate-50 rounded-xl p-3 text-left hover:bg-slate-100 transition flex items-center gap-3"
            >
              <div className="w-12 h-12 bg-slate-200 rounded-lg flex items-center justify-center">
                <Home className="w-6 h-6 text-slate-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 truncate">{property.title}</p>
                <p className="text-sm text-slate-500">{property.location_area}</p>
              </div>
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-500">Start the conversation</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.sender_id === user.id
            return (
              <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${
                    isOwn
                      ? 'bg-primary text-white rounded-br-md'
                      : 'bg-slate-100 text-slate-900 rounded-bl-md'
                  }`}
                >
                  <p>{message.content}</p>
                  <p className={`text-xs mt-1 ${isOwn ? 'text-white/70' : 'text-slate-400'}`}>
                    {format(new Date(message.created_at), 'h:mm a')}
                  </p>
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex-shrink-0 border-t border-slate-100 p-4">
        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-500">
            <Paperclip className="w-5 h-5" />
          </button>
          <button className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-500">
            <Image className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2.5 bg-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
          />
          {newMessage.trim() ? (
            <button
              onClick={handleSendMessage}
              disabled={sending}
              className="p-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          ) : (
            <button className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-500">
              <Mic className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
