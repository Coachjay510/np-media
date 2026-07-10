export type ClientType = 'parent' | 'program' | 'school'
export type EventType = 'game' | 'tournament' | 'practice' | 'photo_shoot' | 'showcase'
export type EventStatus = 'scheduled' | 'covered' | 'cancelled'
export type BookingStatus = 'pending' | 'confirmed' | 'in_production' | 'delivered' | 'complete' | 'cancelled'
export type DeliverableType = 'photos' | 'raw_film' | 'highlight_reel' | 'film_review' | 'social_clips' | 'team_photos' | 'headshots' | 'branding_kit'
export type DeliverableStatus = 'not_started' | 'shooting' | 'editing' | 'ready' | 'delivered'
export type SocialPlatform = 'instagram' | 'tiktok' | 'twitter' | 'youtube' | 'facebook'
export type SocialStatus = 'draft' | 'scheduled' | 'published'
export type PackageType = 'game_photos' | 'game_film' | 'film_review' | 'team_photos' | 'individual_photos' | 'highlight_tape' | 'social_media' | 'branding' | 'season_bundle' | 'custom'

export interface Client {
  id: string
  type: ClientType
  name: string
  email: string
  phone: string | null
  org_name: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Team {
  id: string
  client_id: string | null
  name: string
  sport: string
  age_group: string | null
  season: string | null
  created_at: string
  client?: Client
}

export interface Player {
  id: string
  team_id: string | null
  parent_client_id: string | null
  first_name: string
  last_name: string
  number: string | null
  position: string | null
  grad_year: number | null
  headshot_url: string | null
  notes: string | null
  created_at: string
  team?: Team
}

export interface Package {
  id: string
  name: string
  type: PackageType
  description: string | null
  deliverables: string | null
  price: number | null
  active: boolean
  created_at: string
}

export interface Event {
  id: string
  name: string
  type: EventType
  event_date: string
  event_time: string | null
  location: string | null
  notes: string | null
  status: EventStatus
  created_at: string
  updated_at: string
  bookings?: Booking[]
}

export interface Booking {
  id: string
  client_id: string | null
  package_id: string | null
  event_id: string | null
  team_id: string | null
  status: BookingStatus
  price: number | null
  paid: boolean
  payment_method: string | null
  notes: string | null
  created_at: string
  updated_at: string
  client?: Client
  package?: Package
  event?: Event
  team?: Team
  deliverables?: Deliverable[]
}

export interface Deliverable {
  id: string
  booking_id: string
  type: DeliverableType
  status: DeliverableStatus
  file_url: string | null
  thumbnail_url: string | null
  notes: string | null
  delivered_at: string | null
  created_at: string
  updated_at: string
}

export interface SocialPost {
  id: string
  client_id: string | null
  team_id: string | null
  player_id: string | null
  booking_id: string | null
  platform: SocialPlatform
  caption: string | null
  media_url: string | null
  status: SocialStatus
  scheduled_for: string | null
  published_at: string | null
  tags: string[] | null
  notes: string | null
  created_at: string
  updated_at: string
  client?: Client
  team?: Team
  player?: Player
}
