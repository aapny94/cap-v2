# CAP V2 — Project Introduction

## Project Summary

CAP V2 appears to be an internal business operations app with modules for:

- Dashboard and announcements
- Customer CRM
- Contract and "The Contract" flows
- Project and project logs tracking
- Payment trail / payment proof
- Service list and service type
- User management and settings
- PDF generation (invoice, quotation, draft/full contract, project report)

## Objectives

- Centralize operations (customer, contract, project, payment) in one system.
- Standardize document output through PDF templates.
- Improve tracking and traceability of project and payment workflows.

## Main Tech Stack

### Frontend
- React 19 + Vite 7
- MUI 7 + styled-components
- react-router-dom
- @react-pdf/renderer + pdf-lib

### Backend
- Strapi 5.33.x
- users-permissions plugin
- PostgreSQL driver (`pg`)
- Nodemailer provider

## Important Paths

- Frontend root: `/`
- Backend root: `/backend`
- Frontend APIs: `/src/api`
- Frontend pages: `/src/pages`
- PDF templates: `/src/pdf`

## Run Commands

### Frontend
```bash
npm install
npm run dev
```
Default scripts show frontend can run with Vite (including `start` on port 2332).

### Backend
```bash
cd backend
npm install
npm run develop
```

## Assumptions / Notes

- Root `.env` exists and backend `.env.example` indicates Strapi env requirements.
- Deployment target currently inferred from local build + Docker usage in your environment.
- Add exact production URL, server, and branch strategy in next update.

