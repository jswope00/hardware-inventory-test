# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Hardware store inventory management CRUD application.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (port 8080, path /api)
│   └── inventory/          # React + Vite frontend (port 18174, path /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Application Features

### Hardware Store Inventory Management
- Full CRUD for inventory items (SKU, name, description, category, quantity, reorder point, price, supplier, location)
- Category management with item counts
- Summary stats: total items, total value, low stock count, category count
- Search by name/SKU, filter by category, toggle low-stock view
- Low stock alerts (highlighted when quantity <= reorderPoint)
- 26 seeded example items across 8 categories

### Database Schema
- `categories` table: id, name, description
- `inventory_items` table: id, sku, name, description, category_id, quantity, reorder_point, unit_price, supplier, location, created_at, updated_at

### API Endpoints
- `GET/POST /api/inventory` — list (with search/filter) and create items
- `GET/PUT/DELETE /api/inventory/:id` — get, update, delete item
- `GET/POST /api/categories` — list and create categories
- `DELETE /api/categories/:id` — delete category

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references`

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

### `artifacts/inventory` (`@workspace/inventory`)

React + Vite frontend. Uses `@workspace/api-client-react` React Query hooks for all data fetching.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

- `pnpm --filter @workspace/db run push` — sync schema to DB

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`).

- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
