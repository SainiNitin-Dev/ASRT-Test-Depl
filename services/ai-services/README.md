# ASRT AI Services (Future Milestone)

This directory is reserved for modular AI microservices, including:
- **AI Driver Portrait Service:** Transforms an uploaded driver face photo into a motorsport portrait wearing configurable ASRT racing suit templates while preserving the driver's original facial appearance and keeping the original photo untouched.
- **AI Content & Business Profile Assistant:** Assists owners/staff with drafting partner, sponsor, and news content (always draft-first, requiring human approval).

## Safety & Cost Rules
- No paid AI APIs are activated silently.
- Generated driver portraits are never published without explicit driver approval.
- The backend `apps/api/app/services/portrait_provider.py` defines a strict provider interface so any open-source/local or approved external image pipeline can be plugged in later.
