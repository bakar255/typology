
#  Typology E-commerce Clone

A full-stack e-commerce website inspired by Typology, built with Next.js, TypeScript, Prisma, PostgreSQL and Stripe.


<div align="center">
  <img src="public/screen.PNG" alt="Typology E-commerce Homepage" width="45%" />
  <img src="public/screen1.PNG" alt="Product Page" width="45%" />
  <br/>
  <img src="public/screen2.png" alt="" width="45%" />
  <img src="public/screen3.PNG" alt="" width="45%" />
</div>


##  Live Demo

**[View Live Site](https://typology-clone.vercel.app/)**

##  Tech Stack

- **Frontend**: Next.js 16 (Pages Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4, lucide-react icons
- **Backend**: Next.js API routes, Prisma ORM, PostgreSQL
- **Auth**: JWT (7-day tokens) + bcrypt password hashing
- **Payments**: Stripe Checkout + webhook
- **State Management**: React Context API

##  Features

### Catalogue
- Home page with animated hero (video + carousel) and best sellers
- Collections by category (`/collection/[slug]`, statically generated and revalidated hourly)
- Product page (`/product/[id]`)
- Search and sorting (relevance, price, rating, newest)

### Accounts
- Register / login / current user (`/api/auth/*`)

### Cart & favorites
- Cart kept in `localStorage` and synced to the database when logged in
- Favorites stored per user

### Checkout
- The client sends only product IDs and quantities; **prices are always read from the database** on the server
- Stripe Checkout session, order saved as `pending`, confirmed as `paid` by the Stripe webhook, then the cart is cleared

### UI / UX
- Responsive design (mobile & desktop)

##  Project Structure

```
src/
├── components/     # UI (navbar, hero, ProductCard, ProductList, BestSellers…)
├── context/        # AuthContext, CartContext, FavoritesContext, SearchContext
├── lib/            # prisma client, JWT helpers
├── pages/
│   ├── api/        # auth, cart, favorites, products, checkout, webhook
│   ├── collection/ # collection list + [slug]
│   ├── product/    # [id]
│   └── cart, checkout, favorites, login, register
└── data/           # static data (slugs, types)
prisma/
└── schema.prisma   # Product, User, CartItem, Favorite, Order
```

##  Getting Started

```bash
# 1. Start PostgreSQL
docker compose up -d

# 2. Install dependencies
npm install

# 3. Create .env (see below), then apply migrations
npm run prisma:migrate

# 4. Run the dev server
npm run dev
```

### Environment variables (`.env`)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | e.g. `postgresql://typology:typology_dev@localhost:5432/typology` |
| `JWT_SECRET` | **Required.** Long random string used to sign auth tokens |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `NEXT_PUBLIC_URL` | Public site URL (defaults to `http://localhost:3000`) |

##  Docker & CI

- `Dockerfile` builds a production image (`npm start` on port 3000).
- `.github/workflows/docker-ci.yml` builds the image on every PR and pushes it to Docker Hub on `master`.
