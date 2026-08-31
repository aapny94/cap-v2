# CAP V2 — Project Stages & Targets

## Current Stage

**Stage:** Documentation + deployment discipline hardening

## Stage Plan

### Stage A — Baseline Documentation (Now)
- [x] Create 4 mandatory docs
- [x] Capture project overview and module map
- [ ] Add GitHub repo links
- [ ] Add real owners per module

### Stage B — Technical Clarity
- [ ] Document all API routes used by `/src/api/*`
- [ ] Map each frontend page to required backend endpoints
- [ ] Define role/permission matrix (admin/staff/etc.)

### Stage C — Deployment Reliability
- [ ] Define exact production deployment flow
- [ ] Add backup + rollback SOP
- [ ] Add release checklist with smoke tests
- [ ] Add uptime/error monitoring plan

### Stage D — Quality & Maintenance
- [ ] Add critical test cases for main workflows
- [ ] Build regression checklist for each release
- [ ] Set bug triage priority rules (P1/P2/P3)

## Immediate Next Actions (Suggested)

1. Confirm production architecture (server, domain, deployment path).
2. Document Strapi content types and permissions.
3. Add one completed deployment report entry.
4. Start logging real bugs in `03-error-bug-report.md`.

## Success Criteria

- Any team member can understand, run, and deploy CAP V2 using docs only.
- New bugs are traceable from report to fix.
- Releases become repeatable with low-risk rollback.

