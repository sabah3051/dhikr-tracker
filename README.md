# Dhikr Tracker

A calm, celestial web app for tracking daily recitations of **Salawat**, **Istighfar**, and **Tasbih Fatima** toward a **100,000** recitation goal each.

## Features

- **Three dedicated dhikr panels** — Salawat (`صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ`), Istighfar (`اَسْتَغْفِرُاللهَ`), and Tasbih Fatima (`سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ`), each starting cleanly at `0 / 100,000`.
- **Direct inline logging** — Enter any custom count or tap quick-add pills (`+33`, `+100`, `+313`, `+1000`) directly on each board, with an instant one-click **Undo** toast.
- **Milestone progress bars** — Track progress toward upcoming milestones (`1,000`, `5,000`, `10,000`, `25,000`, `50,000`, `75,000`, `100,000`).
- **Journal & history** — Click **Today** on any panel to view, edit, or delete logged entries in the Journal (`/history`).
- **Periwinkle Aura aesthetic** — Live animated WebGL blue-periwinkle plasma background, floating cool-toned 3D stars, sparkle border accents, Syne display typography, Amiri Arabic calligraphy, and a custom pixelated crescent moon logo.

## Tech Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Framer Motion (`artifacts/dhikr-tracker`)
- **Backend**: Express 5, TypeScript, Zod (`artifacts/api-server`)
- **Database**: PostgreSQL + Drizzle ORM (`lib/db`)
- **API Contract**: OpenAPI + Orval generated React Query hooks (`lib/api-spec`, `lib/api-client-react`)
