# Wedding invitation

An Express 5 and TypeScript app that renders the invitation from a Handlebars (`.hbs`) view and stores RSVPs and guestbook messages in MongoDB through TypeORM entities and repositories.

TypeORM's MongoDB integration provides basic support and uses MongoDB Node.js driver 7 or newer. It does not support every TypeORM feature available for relational databases.

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB Atlas or local MongoDB connection string. Keep credentials private.
3. Run `npm install`, then `npm run dev`.
4. Open `http://localhost:3000`.

The app creates `guestbook` and `rsvps` collections in the database named by `MONGODB_DB` (default: `marriage_invitation`).

## Project structure

- `src/controllers/` handles HTTP requests and validates submitted form data.
- `src/services/` contains guestbook and RSVP operations.
- `src/models/` defines MongoDB document types and collections.
- `src/config/database.ts` initializes the TypeORM `DataSource` and registered entities.
- `src/routes/` maps API endpoints to controllers.
- `src/views/index.hbs` is the Handlebars invitation view.
- `public/art/` contains the invitation illustrations served as static assets.

Use `npm run build` to compile TypeScript into `dist/`, then `npm start` to run the compiled app. Use `npm run format` to format TypeScript, Handlebars, SVG, JSON, and Markdown files with Prettier.

## Put it behind Cloudflare

Run Express on a Node.js host and use Cloudflare Tunnel to publish it. This keeps the Express origin port private. This setup retains MongoDB storage; Cloudflare's published Express Workers example uses D1 instead.

1. Deploy the project to a Node.js server or VM and set `MONGODB_URI`, `MONGODB_DB`, and `PORT` in that host's environment.
2. In MongoDB Atlas, add the Node host's outbound IP to the cluster network access list. Use a database user scoped to this app's database.
3. Install `cloudflared` on the same host and create a named tunnel while signed in to your Cloudflare account.
4. In the Cloudflare dashboard, open **Networking > Tunnels**, select the tunnel, and add a **Published application** route. Point your hostname (for example, `invite.example.com`) to `http://localhost:3000`.
5. Keep tunnel credentials on the host and outside the repository. Start the app with `npm start` and run the tunnel as a managed service.

See the [Cloudflare Tunnel setup guide](https://developers.cloudflare.com/tunnel/get-started/) for current dashboard steps.

## API

- `GET /api/health` - service and database connection status
- `GET /api/guestbook` - latest 50 messages
- `POST /api/guestbook` - `{ "name": "...", "message": "..." }`
- `POST /api/rsvp` - `{ "name": "...", "attendance": "joyfully accepts", "guests": 2, "dietary": "..." }`
