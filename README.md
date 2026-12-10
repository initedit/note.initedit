# note.initedit

`note.initedit` is the Angular frontend for the [api.note.initedit](../api.note.initedit) backend. It provides the browser interface for creating and editing notes, navigating note tabs, locking notes, and managing note visibility.

## Stack

- Angular 15
- TypeScript
- Angular Material and Bootstrap
- CodeMirror editor
- RxJS
- Apache HTTP server for the production container

## Project layout

```text
src/app/note/              Note page and note-level actions
src/app/note-collection/   Tab collection, editor, save, and autosave behavior
src/app/model/             Request and response models
src/app/note.service.ts    HTTP API client and local note settings
src/app/Util.ts            Client-side note utility/encryption helpers
src/environments/          Development and production API configuration
angular.json               Angular build and test configuration
```

## Requirements

- Node.js compatible with the project dependencies
- npm

Install dependencies with:

```bash
cd note.initedit
npm install
```

## API configuration

The development API URL is configured in `src/environments/environment.ts`:

```ts
apiEndpoint: 'https://api.note.initedit.com/api/'
```

For a local backend, point it to:

```ts
apiEndpoint: 'http://localhost:8000/api/'
```

Production builds use `src/environments/environment.prod.ts`. The Docker image replaces the production placeholder at container startup using the `NOTE_API_BACKEND` environment variable.

## Development server

```bash
npm start
```

Open `http://localhost:4200`. The development server reloads when source files change.

## Build and tests

```bash
npm run build
npm run build:prod
npm test
npm run lint
npm run e2e
```

The production build is written to `dist/NoteUI`.

## Docker

Build the frontend image:

```bash
docker build -t initedit/note.initedit:local .
```

Run it against an API:

```bash
docker run -d --name note-ui -p 80:80 \
  -e NOTE_API_BACKEND=https://api.note.initedit.com/api/ \
  initedit/note.initedit:local
```

For a local API:

```bash
docker run -d --name note-ui -p 80:80 \
  -e NOTE_API_BACKEND=http://host.docker.internal:8000/api/ \
  initedit/note.initedit:local
```

The frontend container serves the compiled Angular application through Apache on port 80.

## Docker Compose

The included `docker-compose.yml` starts the frontend, API, migration job, and MySQL service:

```bash
NOTE_API_BACKEND=http://localhost:8000/api/ docker-compose up -d
```

The default ports are:

- Frontend: `80`
- API: `8000`
- MySQL: `3306`

## Features

- Create notes using a slug
- Organize content into tabs
- Edit titles and note content with CodeMirror
- Search and reorder tabs
- Public, protected, and private notes
- Lock/unlock notes with a password

Private note fields use versioned AES-256-GCM ciphertext (`v2.<nonce>.<ciphertext+tag>`) with a fresh random nonce for every field encryption. Password material is derived in the browser with scrypt (N=16384, r=8, p=1, 32-byte key) and stored server-side only as an HMAC verifier. Existing legacy AES-CTR ciphertext and password records require migration before they can be opened by this version.
- Autosave and manual save
- Unsaved-change protection
- Download note content as text

When changing API routes or response shapes, update `src/app/note.service.ts` and the models in `src/app/model/` together with the backend.
