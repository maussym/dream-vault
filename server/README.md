# Dream Vault

Dream Vault is a dream journal for recording, searching and editing dreams and reviewing emotions over time.

**Team** — Maussymzhan Makazhan (team leader, [@maussym](https://github.com/maussym)) and Baubek Serikbay ([@winux125](https://github.com/winux125)).

## Run locally

Tested with Node.js 22.15.0, npm 11.8.0 and Express 5.3.0. From the repository root, run

```sh
cd server
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Set `PORT` to use a different port. The same server serves the journal and the API.

Use `npm start` for a normal run without file watching. Stop the current process with Ctrl+C before switching modes.

Dreams live in memory. The journal starts empty and loses its entries whenever the server restarts, including after code changes in watch mode.

## API

| Method | Path | JSON body | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/dreams` | None | 200, array of dreams | 400, 500 |
| GET | `/api/dreams/:id` | None | 200, one dream | 400, 404, 500 |
| POST | `/api/dreams` | All five fields below | 201, created dream | 400, 413, 415, 500 |
| PUT | `/api/dreams/:id` | All five fields below | 200, updated dream | 400, 404, 413, 415, 500 |
| DELETE | `/api/dreams/:id` | None | 204, no body | 400, 404, 500 |

The optional `search` query matches part of the title or description, ignoring case. No matches returns `[]`. The server assigns a positive integer ID on creation. PUT keeps the ID from the URL.

Send POST and PUT requests with `Content-Type: application/json`. All five fields are required strings.

```json
{
  "title": "Moon train",
  "description": "A train stopped near the ocean.",
  "emotion": "Curious",
  "category": "Fantasy",
  "date": "2026-12-26"
}
```

- `title` and `description` must contain text and have at most 90 and 5,000 characters respectively.
- `emotion` accepts Peaceful, Joyful, Anxious, Curious, Nostalgic or Sad.
- `category` accepts Adventure, Fantasy, Everyday, Lucid, Recurring or Nightmare.
- `date` must be a valid calendar date in `YYYY-MM-DD` format.

Errors return JSON with a `message` field. An invalid ID returns 400. A valid ID with no matching dream returns 404. The server returns 413 for oversized bodies, 415 for unsupported encodings and 500 for unexpected errors.

## Example search

With the sample saved, search for a word in its description.

```sh
curl "http://localhost:3000/api/dreams?search=OCEAN"
```

The tested response was 200 OK. The ID depends on the order in which dreams were created.

```json
[{"id":4,"title":"Moon train","description":"A train stopped near the ocean.","emotion":"Curious","category":"Fantasy","date":"2026-12-26"}]
```

## Project structure

| Folder | Purpose |
| --- | --- |
| `client/` | Journal pages, styles and browser scripts that use fetch. |
| `client/assets/` | Local fonts, artwork and licenses. |
| `server/` | npm scripts, dependencies and this guide. |
| `server/src/` | `app.js` configures Express and `server.js` starts the listener. |
| `server/src/routes/` | Connects HTTP methods and paths to validators and controllers. |
| `server/src/controllers/` | Reads requests, calls the model and sends responses. |
| `server/src/models/` | Stores the in-memory array and handles search and data changes. |
| `server/src/middleware/` | Logs requests, validates input and handles errors. |
