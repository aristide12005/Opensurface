import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://pzyvcyrnvgquxlhyidwy.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6eXZjeXJudmdxdXhsaHlpZHd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4MzQ2MTUsImV4cCI6MjA4MTQxMDYxNX0.q_Anp1AXFSlOgm0cbar6qgsKr4j07Xj2saik0fNBFfs'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type UserRole = 'tenant' | 'landlord' | 'commissioner'

export interface User {
  id: string
  email: string
  phone?: string
  full_name: string
  role: UserRole
  avatar_url?: string
  trust_score: number
  verification_status: string
  verification_data?: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Property {
  id: string
  landlord_id: string
  title: string
  description?: string
  property_type: 'apartment' | 'house' | 'room' | 'studio'
  price_range_min?: number
  price_range_max?: number
  exact_price?: number
  location_area?: string
  exact_location?: { x: number; y: number }
  address?: string
  bedrooms?: number
  bathrooms?: number
  area_sqm?: number
  amenities?: Record<string, boolean>
  rules?: Record<string, string>
  neighborhood_info?: Record<string, unknown>
  availability_status: string
  published: boolean
  created_at: string
  updated_at: string
}

export interface PropertyImage {
  id: string
  property_id: string
  image_url: string
  room_type?: string
  is_primary: boolean
  order_index?: number
  created_at: string
}

export interface Property360Scene {
  id: string
  property_id: string
  scene_name: string
  scene_url: string
  scene_type: 'full_property' | 'room'
  room_type?: string
  connected_scenes?: Record<string, string>
  hotspot_data?: Array<{ id: string; target: string; pitch: number; yaw: number; text: string }>
  created_at: string
}

export interface Reservation {
  id: string
  property_id: string
  tenant_id: string
  landlord_id: string
  visit_date: string
  visit_time?: string
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled'
  special_requests?: string
  exact_location_unlocked: boolean
  created_at: string
  updated_at: string
}

export interface ChatRoom {
  id: string
  property_id: string
  participants: string[]
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  id: string
  chat_room_id: string
  sender_id: string
  message_type: 'text' | 'image' | 'voice' | 'document'
  content?: string
  attachment_url?: string
  read_by?: string[]
  created_at: string
}
