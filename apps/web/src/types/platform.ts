export interface SocialLinkItem {
  platform: string;
  label: string;
  url: string;
  is_configured?: boolean;
}

export interface BrandSettings {
  organization_name: string;
  full_name: string;
  tagline: string;
  background_color: string;
  surface_color: string;
  surface_elevated_color: string;
  accent_color: string;
  accent_hover_color: string;
  text_color: string;
  muted_text_color: string;
  heading_font: string;
  body_font: string;
  mono_font: string;
  discord_invite_url: string;
  social_links_json: SocialLinkItem[];
  public_contact_json: Record<string, string>;
  updated_at?: string;
}

export interface NavigationItem {
  id: string;
  location: string;
  label: string;
  href: string;
  sort_order: number;
  is_visible: boolean;
  open_in_new_tab: boolean;
}

export interface PageSection {
  id: string;
  section_key: string;
  section_type: string;
  title: string;
  sort_order: number;
  is_visible: boolean;
  content_json: Record<string, unknown>;
  style_json: Record<string, unknown>;
  animation_json: Record<string, unknown>;
  responsive_json: Record<string, unknown>;
}

export interface SitePage {
  id: string;
  slug: string;
  title: string;
  meta_description: string;
  status: string;
  published_at: string | null;
  sections: PageSection[];
}

export interface DriverSimulator {
  simulator: "acc" | "lmu" | "iracing" | string;
  in_game_name: string | null;
  primary_class: string | null;
  verification_status: "verified" | "self_declared" | "unavailable" | string;
  verification_source: string | null;
  stats_json: Record<string, unknown>;
}

export interface DriverCard {
  id: string;
  slug: string;
  racing_name: string;
  country_code: string;
  car_number: string | null;
  bio: string;
  is_featured: boolean;
  is_sim_shepherd: boolean;
  sim_shepherd_role: string | null;
  steam_verified: boolean;
  discord_linked: boolean;
  simulators: DriverSimulator[];
}

export interface DirectoryCard {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  website_url: string | null;
  is_featured: boolean;
  category_label: string;
}

export interface NewsCard {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  published_at: string | null;
}

export interface RacingEventCard {
  id: string;
  slug: string;
  title: string;
  championship_name: string | null;
  simulator: string;
  track_name: string;
  car_class: string;
  status: string;
  starts_at: string | null;
}

export interface PitStopDealCard {
  id: string;
  slug: string;
  title: string;
  category: string;
  brand: string;
  retailer_name: string;
  price_inr: number;
  mrp_inr: number | null;
  availability_status: string;
  product_url: string;
  source_type: string;
  last_checked_at: string;
}

export interface HomePagePayload {
  brand: BrandSettings;
  navigation: NavigationItem[];
  page: SitePage;
  featured_drivers: DriverCard[];
  sim_shepherds_count: number;
  featured_partners: DirectoryCard[];
  featured_sponsors: DirectoryCard[];
  latest_news: NewsCard[];
  upcoming_events: RacingEventCard[];
  featured_pit_stop_deals: PitStopDealCard[];
}
