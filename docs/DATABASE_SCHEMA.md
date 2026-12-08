# ASRT Platform — Database Architecture

All schemas are defined in `apps/api/app/models/` using SQLAlchemy 2.0 and managed via Alembic migrations (`apps/api/alembic/`).

## Domain Groups & Tables

### 1. Identity, RBAC & Security (`models/users.py`)
- **`users`**: Core accounts (`id`, `email`, `password_hash`, `display_name`, `role`, `is_active`, `created_at`, `updated_at`).
- **`admin_audit_logs`**: Immutable audit trail of owner/staff changes (`actor_user_id`, `action`, `resource_type`, `resource_id`, `metadata_json`, `ip_address`, `created_at`).
- **`api_service_tokens`**: Scoped, hashed API tokens for future ARC Discord bot and AI services (`name`, `token_prefix`, `token_hash`, `scopes_json`, `is_active`, `last_used_at`, `expires_at`).

### 2. Owner CMS & Brand System (`models/cms.py`)
- **`brand_settings`**: Singleton-style editable brand tokens (`organization_name`, `tagline`, `primary_color`, `accent_color`, `background_color`, `surface_color`, `text_color`, `muted_text_color`, `heading_font`, `body_font`, `logo_media_id`, `favicon_media_id`, `discord_invite_url`, `social_links_json`, `public_contact_json`).
- **`navigation_items`**: Editable header & footer navigation (`location`, `label`, `href`, `sort_order`, `is_visible`, `open_in_new_tab`).
- **`media_assets`**: Central media library (`filename`, `original_filename`, `mime_type`, `byte_size`, `width`, `height`, `storage_path`, `public_url`, `folder`, `alt_text`, `is_original_preserved`, `parent_asset_id`, `uploaded_by_user_id`).
- **`site_pages`**: Page definitions (`slug`, `title`, `meta_description`, `status`, `published_version_id`, `scheduled_publish_at`).
- **`page_sections`**: Ordered, visually editable sections per page (`page_id`, `section_key`, `section_type`, `sort_order`, `is_visible`, `content_json`, `style_json`, `animation_json`, `responsive_json`).
- **`page_versions`**: Full snapshot history for draft, preview, publish, undo/redo, and rollback (`page_id`, `version_number`, `status`, `snapshot_json`, `change_summary`, `created_by_user_id`, `published_at`).

### 3. Drivers, Sim Shepherds & AI Portraits (`models/drivers.py`)
- **`driver_profiles`**: Public/private driver records (`user_id`, `slug`, `racing_name`, `real_name`, `bio`, `country_code`, `is_public`, `is_featured`, `is_sim_shepherd`, `sim_shepherd_role`, `steam_id_64`, `steam_verified_at`, `steam_profile_url`, `discord_user_id`, `discord_username`, `discord_linked_at`, `avatar_media_id`, `approved_portrait_media_id`).
- **`driver_simulator_profiles`**: Per-simulator records (`driver_id`, `simulator` in `acc | lmu | iracing`, `in_game_name`, `rating_label`, `verification_status` in `verified | self_declared | unavailable`, `verification_source`, `stats_json`, `last_synced_at`).
- **`driver_portrait_jobs`**: Modular AI portrait pipeline (`driver_id`, `original_media_id` [never overwritten], `suit_design_key`, `provider_name`, `status` in `queued | processing | preview_ready | approved | rejected | failed`, `generated_media_id`, `driver_approved`, `approved_by_driver_at`, `error_message`).

### 4. Independent Directories (`models/directory.py`)
Three completely separate tables so each relationship type is independently managed:
- **`partners`**: Approved business partners (`slug`, `name`, `tagline`, `description`, `products_services`, `logo_media_id`, `banner_media_id`, `website_url`, `instagram_url`, `youtube_url`, `discord_url`, `other_links_json`, `is_featured`, `is_published`, `sort_order`).
- **`collaborators`**: Creators, communities, teams, and collaborating organisations (same rich profile + `collaborator_type`).
- **`sponsors`**: Sponsors with dedicated profiles, campaign metadata, tier, start/end dates (`campaign_title`, `campaign_notes`, `tier`, `active_from`, `active_until`).

### 5. Racing System (`models/racing.py`)
- **`racing_events`**: Future-ready events and championships (`slug`, `title`, `championship_name`, `simulator`, `track_name`, `car_class`, `status` in `draft | upcoming | registration_open | live | completed | cancelled`, `starts_at`, `registration_opens_at`, `registration_closes_at`, `max_entries`, `briefing_markdown`, `schedule_json`, `banner_media_id`).
- **`event_entries`**: Driver registrations & entry lists (`event_id`, `driver_id`, `car_number`, `car_model`, `team_name`, `status`, `registered_at`).
- **`race_results`**: Verified official race results (`event_id`, `driver_id`, `position`, `laps_completed`, `best_lap_ms`, `total_time_ms`, `points_awarded`, `status_flag`, `verified_by_user_id`).
- **`championship_standings`**: Aggregated standings per championship and simulator.

### 6. News, Enquiries & ASRT Pit Stop (`models/content.py`)
- **`news_articles`**: Articles & announcements (`slug`, `title`, `excerpt`, `body_markdown`, `category`, `cover_media_id`, `video_url`, `status` in `draft | scheduled | published | archived`, `scheduled_publish_at`, `published_at`, `author_user_id`).
- **`newsletter_subscribers`**: Explicit-consent subscriptions (`email`, `consent_given`, `consent_timestamp`, `unsubscribe_token`, `unsubscribed_at`).
- **`contact_enquiries`**: Categorised enquiries (`enquiry_type` in `general | partnership | collaboration | team`, `sender_name`, `sender_email`, `organization`, `discord_handle`, `message`, `status`, `created_at`).
- **`pit_stop_deals`**: Indian sim-racing hardware deals (`slug`, `title`, `category` in `steering_wheel | wheelbase | pedals | cockpit | seat | shifter | handbrake | monitor | accessory`, `brand`, `retailer_name`, `price_inr`, `mrp_inr`, `availability_status`, `product_url`, `image_media_id`, `source_type` in `manual_approved | partner_feed | affiliate_feed | retailer_api`, `source_reference`, `last_checked_at`, `is_featured`, `is_published`).

### 7. ARC Bot & Automation (`models/integrations.py`)
- **`webhook_endpoints`**: Registered webhook receivers with subscribed event types and HMAC signing.
- **`webhook_deliveries`**: Delivery log with HTTP status, retry count, and error details.
