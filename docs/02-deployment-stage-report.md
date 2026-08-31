# CAP V2 — Deployment Stage Report

## Environments

- **Local Dev**: Active
  - Frontend via Vite
  - Backend via Strapi develop
- **Staging**: Not documented yet
- **Production**: Not documented yet (to be filled)

## Current Deployment Architecture (to confirm)

- Frontend build generated to `/dist`
- Backend served by Strapi
- Database expected on PostgreSQL
- Docker-based hosting likely used in server environment

## Standard Deployment Checklist

### Frontend
- [ ] `npm ci` (or `npm install`)
- [ ] `npm run build`
- [ ] Verify new files in `dist`
- [ ] Backup currently served build
- [ ] Replace served build files
- [ ] Hard refresh and smoke test key pages

### Backend
- [ ] Pull latest code
- [ ] Install dependencies
- [ ] Validate env variables
- [ ] Run Strapi build/start
- [ ] Run API smoke checks

## Stage Status

### Stage 1 — Project setup
- Status: ✅ Done
- Notes: Frontend + backend structure established.

### Stage 2 — Core modules
- Status: ✅ Mostly done
- Notes: CRM, contract, project, payment modules present in source tree.

### Stage 3 — Deployment hardening
- Status: ⏳ In progress
- Needed:
  - Define staging/prod pipeline
  - Backup/rollback SOP
  - Monitoring and alerting

### Stage 4 — Operations documentation
- Status: ⏳ In progress
- Needed:
  - API endpoint inventory
  - Role/permission matrix
  - Incident playbook

