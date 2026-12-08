# ARC Discord Bot Service (Future Milestone)

This directory is reserved for the independent **ARC Discord Bot** service.

## Architectural Boundary
- ARC runs as its own standalone service and process.
- The ASRT website (`apps/web`) and backend API (`apps/api`) **never require ARC to be online**.
- ARC communicates with `apps/api` exclusively through:
  - Scoped service API tokens (`Authorization: Bearer <token>` backed by `api_service_tokens`).
  - Signed outbound webhooks (`webhook_endpoints` + HMAC-SHA256 verification).

## Planned Integration Endpoints (Foundation Already Modeled)
- Driver Discord linking & role sync (`/api/v1/integrations/arc/...`)
- Community announcements & racing event notifications
- Partner/Sponsor showcase publishing
- AI-assisted moderation & profile drafting hooks
