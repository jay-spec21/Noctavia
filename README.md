# BOMIEL REST API

An Express REST API backed by Firebase Firestore. It exposes full CRUD (GET, POST, PUT, PATCH, DELETE) for a movie database and protects write operations with Firebase Authentication Bearer tokens. Every record is owned by the account that created it.

## Project Overview

The API manages six related Firestore collections: `movies`, `genres`, `directors`, `actors`, `movieActors`, and `reviews`. It connects to Firestore through the Firebase Admin SDK, verifies Firebase ID tokens on protected routes, and generates sequential document IDs (`001`, `002`, `003`, ...) using Firestore transactions. A deleted record's ID is reused by the next record created.

The same Firebase project is shared with the companion React website, so records created in Postman and on the website behave the same way.

## Technologies Used

- Node.js (CommonJS)
- Express 5
- Firebase Admin SDK (Firestore and Authentication)
- Firebase Authentication REST API (email/password login)
- dotenv (environment variables)
- cors
- Postman (API testing)

## Project Structure

```
BOMIEL_REST_API/
├── server.js                      # App entry point, route mounting, error handler
├── testFirestore.js               # Quick Firestore connection test
├── package.json
├── .gitignore                     # Excludes node_modules, .env, credentials/*.json
├── configuration/
│   └── firebaseConfig.js          # Admin SDK setup, ID generator, transactions
├── middleware/
│   ├── verifyToken.js             # Verifies the Firebase ID token (Bearer)
│   └── recordAccess.js            # Stamps userId, enforces record ownership
├── routes/
│   ├── authroutes.js              # POST /api/auth/login
│   ├── movieRoutes.js
│   ├── genreRoutes.js
│   ├── directorRoutes.js
│   ├── actorRoutes.js
│   ├── movieActorRoutes.js
│   └── reviewRoutes.js
├── controllers/                   # CRUD logic and validation per collection
├── scripts/
│   └── migrateToNumericIds.js     # One-time ID migration utility
└── credentials/
    └── README.txt                 # Place serviceAccountKey.json here (never commit it)
```

## Installation and Setup

### 0. Clone the repository

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

### 1. Requirements

- Node.js (LTS) and npm
- A Firebase project with Firestore enabled
- Firebase Authentication with the **Email/Password** provider enabled
- At least one user account created in Firebase Authentication

### 2. Install dependencies

```bash
npm install
```

Dependencies: `express`, `firebase-admin`, `dotenv`, `cors`.

### 3. Add the service account key

In the Firebase console, go to **Project settings → Service accounts → Generate new private key**. Save the file as:

```
credentials/serviceAccountKey.json
```

Alternatively, keep the file anywhere and set `GOOGLE_APPLICATION_CREDENTIALS` to its path. **Never commit or share this file.** It is excluded by `.gitignore`.

### 4. Create the `.env` file

Create a file named `.env` in the project root:

```env
FIREBASE_WEB_API_KEY=your-firebase-web-api-key
PORT=3000
# Optional: comma-separated list of allowed origins (defaults to all)
CLIENT_ORIGIN=http://localhost:5173
# Optional: path to the service account key if it is not in credentials/
# GOOGLE_APPLICATION_CREDENTIALS=./credentials/serviceAccountKey.json
```

| Variable | Required | Description |
|---|---|---|
| `FIREBASE_WEB_API_KEY` | Yes | Firebase **Web API key** (Project settings → General). Used by the login endpoint. |
| `PORT` | No | Server port. Default `3000`. |
| `CLIENT_ORIGIN` | No | Allowed CORS origins, comma-separated. |
| `GOOGLE_APPLICATION_CREDENTIALS` | No | Path to the service account JSON. |

### 5. Run the server

```bash
npm start
```

The API runs at `http://localhost:3000`. To test the Firestore connection on its own:

```bash
node testFirestore.js
```

### Optional: ID migration

`scripts/migrateToNumericIds.js` converts older IDs to zero-padded numbers and updates references. Back up Firestore first.

```bash
npm run migrate:ids:preview   # preview only, writes nothing
npm run migrate:ids:apply     # apply the changes
```

## Authentication

Protected routes require a Firebase ID token in the `Authorization` header:

```
Authorization: Bearer <idToken>
```

### Get a token

`POST /api/auth/login`

Request:
```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

Response `200 OK`:
```json
{
  "message": "Login successful",
  "userId": "FIREBASE_UID",
  "email": "user@example.com",
  "idToken": "eyJhbGciOi...",
  "refreshToken": "AMf-vB...",
  "expiresIn": "3600"
}
```

Tokens expire after about one hour; log in again to get a new one.

### Token scenarios

| Scenario | Header | Result |
|---|---|---|
| Valid token | `Authorization: Bearer <idToken>` | Request proceeds |
| Invalid or expired token | `Authorization: Bearer abc123` | `401` `{"message": "Invalid or expired Firebase ID token."}` |
| Missing token | none | `401` `{"message": "Authentication required. Use Authorization: Bearer <Firebase ID token>."}` |

### Ownership

- New records are stamped with the signed-in user's Firebase UID as `userId`.
- `PUT`, `PATCH`, and `DELETE` are allowed only for the record's owner. Other accounts receive `403` `{"message": "You can only modify or delete your own records."}`.
- Records created on the website store `ownerId` instead of `userId`. The API accepts either field.

## API Endpoints

Base URL: `http://localhost:3000`

### General

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | No | API status message |
| GET | `/health` | No | Checks the Firestore connection |
| POST | `/api/auth/login` | No | Email/password login, returns `idToken` |

### Resource endpoints

The same set of endpoints exists for each collection.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/<resource>` | See note | List records |
| GET | `/api/<resource>/:id` | See note | Get one record |
| POST | `/api/<resource>` | Bearer | Create one record |
| POST | `/api/<resource>/bulk` | Bearer | Create many records (max 450) |
| PUT | `/api/<resource>/:id` | Bearer, owner | Replace a whole record |
| PATCH | `/api/<resource>/:id` | Bearer, owner | Update only the fields sent |
| DELETE | `/api/<resource>/:id` | Bearer, owner | Delete a record |

`<resource>` is one of `movies`, `genres`, `directors`, `actors`, `movieActors`, `reviews`.

**GET access note:** all `/api/movies` routes (including GET) require a Bearer token, and GET returns only the signed-in user's movies. GET on genres, directors, actors, movieActors, and reviews is public.

### Query parameters (movies)

`GET /api/movies` accepts optional query parameters. They filter the signed-in user's movies, and several can be combined (all must match).

| Parameter | Matching | Example |
|---|---|---|
| `title` | Partial text, not case-sensitive | `?title=incep` |
| `releaseYear` | Exact number | `?releaseYear=2010` |
| `genreId` | Exact (keep leading zeros) | `?genreId=001` |
| `directorId` | Exact (keep leading zeros) | `?directorId=001` |
| `duration` | Exact number (minutes) | `?duration=148` |
| `rating` | Exact number | `?rating=8.8` |
| `receivedOscar` | `true` or `false` | `?receivedOscar=true` |
| `movieId` | Exact | `?movieId=001` |
| `id` | Exact | `?id=001` |

Examples:

```
GET /api/movies?title=incep
GET /api/movies?genreId=001&receivedOscar=true
GET /api/movies?directorId=001&releaseYear=2010
```

A filter with no matches returns `200 OK` with an empty array `[]`. Parameters that are not listed above are ignored. Query parameters are not available on the other resources.

### Fields per resource

| Resource | Required fields | Optional fields |
|---|---|---|
| `movies` | `title`, `description`, `releaseYear`, `genreId`, `duration`, `rating`, `receivedOscar`, `posterURL` | `directorId`, `image`, `backgroundURL` |
| `genres` | `genreName`, `description` | none |
| `directors` | `firstName`, `lastName`, `nationality`, `birthyear` | none |
| `actors` | `firstName`, `lastName`, `nationality`, `birthyear` | none |
| `movieActors` | `movieId`, `actorId`, `characterName` | none |
| `reviews` | `movieId`, `reviewerName`, `rating`, `comment`, `reviewDate` | none |

Unknown fields are rejected with `400`. `userId` is set automatically from the token. IDs (`id` and the matching `movieId`, `genreId`, etc.) are generated by the server and cannot be sent in the body.

For `PUT`, send every field, including the optional movie fields (`directorId`, `image`, `backgroundURL`).

## Sample Requests and Responses (Movies)

All examples use the header `Authorization: Bearer <idToken>`.

### GET all movies

`GET /api/movies`

`200 OK`
```json
[
  {
    "title": "Inception",
    "description": "A thief enters people's dreams to steal secrets.",
    "releaseYear": 2010,
    "genreId": "001",
    "directorId": "001",
    "duration": 148,
    "rating": 8.8,
    "receivedOscar": true,
    "posterURL": "https://example.com/inception.jpg",
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
]
```

### GET movies with query parameters

`GET /api/movies?genreId=001&receivedOscar=true`

`200 OK` returns only the movies that match every parameter, in the same format as the list above.

### GET one movie

`GET /api/movies/001` returns `200 OK` with the movie object above.
An unknown or not-owned ID returns `404` `{"message": "Movie not found"}`.

### POST create a movie

`POST /api/movies`

Request:
```json
{
  "title": "Inception",
  "description": "A thief enters people's dreams to steal secrets.",
  "releaseYear": 2010,
  "genreId": "001",
  "directorId": "001",
  "duration": 148,
  "rating": 8.8,
  "receivedOscar": true,
  "posterURL": "https://example.com/inception.jpg"
}
```

`201 Created`
```json
{
  "message": "Movie created successfully",
  "movie": {
    "title": "Inception",
    "releaseYear": 2010,
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
}
```

Errors:
- `400` `{"message": "Please provide all required movie information. Missing: title"}`
- `400` `{"message": "Unknown field(s): foo"}`
- `409` `{"message": "A movie with that title and release year already exists."}`

### POST bulk create

`POST /api/movies/bulk`

Request:
```json
{
  "records": [
    { "title": "Interstellar", "description": "Explorers travel through a wormhole.", "releaseYear": 2014, "genreId": "001", "duration": 169, "rating": 8.7, "receivedOscar": true, "posterURL": "https://example.com/interstellar.jpg" },
    { "title": "The Prestige", "description": "Two rival magicians compete.", "releaseYear": 2006, "genreId": "001", "duration": 130, "rating": 8.5, "receivedOscar": false, "posterURL": "https://example.com/prestige.jpg" }
  ]
}
```

`201 Created`
```json
{
  "message": "2 movies created successfully",
  "count": 2,
  "records": [ { "id": "002", "title": "Interstellar" }, { "id": "003", "title": "The Prestige" } ]
}
```

The whole request is validated first and written in one transaction. If any record is invalid, nothing is created.

### PUT replace a movie

`PUT /api/movies/001`

Request:
```json
{
  "title": "Inception (Updated)",
  "description": "Updated description.",
  "releaseYear": 2010,
  "genreId": "001",
  "directorId": "001",
  "duration": 148,
  "rating": 9.0,
  "receivedOscar": true,
  "posterURL": "https://example.com/inception.jpg",
  "image": "https://example.com/inception.jpg",
  "backgroundURL": "https://example.com/inception-bg.jpg"
}
```

`200 OK`
```json
{
  "message": "Movie replaced successfully",
  "movie": { "title": "Inception (Updated)", "rating": 9.0, "movieId": "001", "id": "001" }
}
```

### PATCH update some fields

`PATCH /api/movies/001`

Request:
```json
{ "rating": 9.2 }
```

`200 OK`
```json
{
  "message": "Movie updated successfully",
  "movie": { "title": "Inception (Updated)", "rating": 9.2, "movieId": "001", "id": "001" }
}
```

### DELETE a movie

`DELETE /api/movies/001`

`200 OK`
```json
{
  "message": "Movie deleted successfully",
  "movie": { "title": "Inception (Updated)", "movieId": "001", "id": "001" }
}
```

Deleting a record that does not exist returns `404` `{"message": "Movie not found"}`.

## Sample Request Bodies (Other Resources)

**Genre** (`POST /api/genres`)
```json
{ "genreName": "Sci-Fi", "description": "Science fiction films" }
```

**Director** (`POST /api/directors`)
```json
{ "firstName": "Christopher", "lastName": "Nolan", "nationality": "British", "birthyear": 1970 }
```

**Actor** (`POST /api/actors`)
```json
{ "firstName": "Leonardo", "lastName": "DiCaprio", "nationality": "American", "birthyear": 1974 }
```

**Movie actor** (`POST /api/movieActors`)
```json
{ "movieId": "001", "actorId": "001", "characterName": "Dom Cobb" }
```

**Review** (`POST /api/reviews`)
```json
{ "movieId": "001", "reviewerName": "Dexter", "rating": 9, "comment": "Great movie.", "reviewDate": "2026-12-11" }
```

Their responses follow the movie pattern: `{ "message": "<Resource> created successfully", "<resource>": { ... } }` with the response key being `genre`, `director`, `actor`, `movieActor`, or `review`.

## Status Codes

| Code | Meaning |
|---|---|
| 200 | Request succeeded |
| 201 | Record created |
| 400 | Invalid body, missing or unknown fields |
| 401 | Missing, invalid, or expired token |
| 403 | Signed in, but not the owner of the record |
| 404 | Record not found |
| 409 | Duplicate movie (same title and release year) |
| 500 | Server or database error |

## Security

- The service account key (`credentials/*.json`) and `.env` are listed in `.gitignore` and must never be committed.
- If a key is ever pushed by accident, revoke it in the Firebase console and generate a new one. Deleting the file is not enough because it stays in git history.
- Write requests are verified with `auth.verifyIdToken` on the server.

## Testing with Postman

1. Send `POST /api/auth/login` and copy `idToken`.
2. Set the Authorization type to **Bearer Token** and paste the token.
3. Test each method (GET, POST, PUT, PATCH, DELETE) and record the method, URL, Authorization header, status code, and response.
4. Test a valid, an invalid, and a missing token.
5. Test the query parameters, for example `GET /api/movies?title=incep`.
6. Test ownership by sending a PATCH with a different account's token (expect `403`).
7. Verify create, update, and delete results in the Firestore console.

## Before Pushing to GitHub

- Run `git status` and confirm `.env` and `credentials/serviceAccountKey.json` are **not** listed.
- If you upload files through the GitHub website (drag and drop), `.gitignore` is not applied. Select only the project files and leave out `.env`, `credentials/*.json`, and `node_modules/`.
- Never paste the service account key or your `.env` values in the README, issues, or screenshots.

## Author

John Albert F. Bomiel
BSIT, College of Computer Studies, San Pablo Colleges
SIA101 Laboratory Examination