# BOMIEL REST API Documentation

Complete reference for every endpoint of the BOMIEL REST API: methods, authentication requirements, request bodies, sample responses, and error codes.

**Base URL (local):** `http://localhost:3000`
**Content type:** `application/json`

## Table of Contents

- [1. Authentication](#1-authentication)
    - [1.1 Login (get a token)](#11-login-get-a-token)
    - [1.2 Token scenarios](#12-token-scenarios)
    - [1.3 Ownership](#13-ownership)
- [2. Conventions](#2-conventions)
    - [2.1 Access summary](#21-access-summary)
    - [2.2 IDs](#22-ids)
    - [2.3 Validation rules (all resources)](#23-validation-rules-all-resources)
    - [2.4 Bulk create](#24-bulk-create)
- [3. General Endpoints](#3-general-endpoints)
- [4. Movies](#4-movies)
    - [4.1 GET /api/movies](#41-get-apimovies)
    - [4.2 GET /api/movies/:id](#42-get-apimoviesid)
    - [4.3 POST /api/movies](#43-post-apimovies)
    - [4.4 POST /api/movies/bulk](#44-post-apimoviesbulk)
    - [4.5 PUT /api/movies/:id](#45-put-apimoviesid)
    - [4.6 PATCH /api/movies/:id](#46-patch-apimoviesid)
    - [4.7 DELETE /api/movies/:id](#47-delete-apimoviesid)
- [5. Genres](#5-genres)
    - [5.1 GET /api/genres](#51-get-apigenres)
    - [5.2 GET /api/genres/:id](#52-get-apigenresid)
    - [5.3 POST /api/genres](#53-post-apigenres)
    - [5.4 POST /api/genres/bulk](#54-post-apigenresbulk)
    - [5.5 PUT /api/genres/:id](#55-put-apigenresid)
    - [5.6 PATCH /api/genres/:id](#56-patch-apigenresid)
    - [5.7 DELETE /api/genres/:id](#57-delete-apigenresid)
- [6. Directors](#6-directors)
    - [6.1 GET /api/directors](#61-get-apidirectors)
    - [6.2 GET /api/directors/:id](#62-get-apidirectorsid)
    - [6.3 POST /api/directors](#63-post-apidirectors)
    - [6.4 POST /api/directors/bulk](#64-post-apidirectorsbulk)
    - [6.5 PUT /api/directors/:id](#65-put-apidirectorsid)
    - [6.6 PATCH /api/directors/:id](#66-patch-apidirectorsid)
    - [6.7 DELETE /api/directors/:id](#67-delete-apidirectorsid)
- [7. Actors](#7-actors)
    - [7.1 GET /api/actors](#71-get-apiactors)
    - [7.2 GET /api/actors/:id](#72-get-apiactorsid)
    - [7.3 POST /api/actors](#73-post-apiactors)
    - [7.4 POST /api/actors/bulk](#74-post-apiactorsbulk)
    - [7.5 PUT /api/actors/:id](#75-put-apiactorsid)
    - [7.6 PATCH /api/actors/:id](#76-patch-apiactorsid)
    - [7.7 DELETE /api/actors/:id](#77-delete-apiactorsid)
- [8. Movie Actors](#8-movie-actors)
    - [8.1 GET /api/movieActors](#81-get-apimovieactors)
    - [8.2 GET /api/movieActors/:id](#82-get-apimovieactorsid)
    - [8.3 POST /api/movieActors](#83-post-apimovieactors)
    - [8.4 POST /api/movieActors/bulk](#84-post-apimovieactorsbulk)
    - [8.5 PUT /api/movieActors/:id](#85-put-apimovieactorsid)
    - [8.6 PATCH /api/movieActors/:id](#86-patch-apimovieactorsid)
    - [8.7 DELETE /api/movieActors/:id](#87-delete-apimovieactorsid)
- [9. Reviews](#9-reviews)
    - [9.1 GET /api/reviews](#91-get-apireviews)
    - [9.2 GET /api/reviews/:id](#92-get-apireviewsid)
    - [9.3 POST /api/reviews](#93-post-apireviews)
    - [9.4 POST /api/reviews/bulk](#94-post-apireviewsbulk)
    - [9.5 PUT /api/reviews/:id](#95-put-apireviewsid)
    - [9.6 PATCH /api/reviews/:id](#96-patch-apireviewsid)
    - [9.7 DELETE /api/reviews/:id](#97-delete-apireviewsid)
- [10. Status Codes](#10-status-codes)
- [11. Quick Postman Checklist](#11-quick-postman-checklist)

---

## 1. Authentication

The API uses Firebase Authentication. Protected routes need a Firebase **ID token** sent as a Bearer token:

```
Authorization: Bearer <idToken>
```

### 1.1 Login (get a token)

`POST /api/auth/login` (no token required)

Request body:

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

`200 OK`

```json
{
  "message": "Login successful",
  "userId": "FIREBASE_UID",
  "email": "user@example.com",
  "idToken": "eyJhbGciOiJSUzI1NiIs...",
  "refreshToken": "AMf-vBx...",
  "expiresIn": "3600"
}
```

Errors:

| Status | Body |
|---|---|
| 400 | `{"message": "Email and password are required."}` |
| 401 | `{"message": "Firebase sign-in failed.", "code": "INVALID_LOGIN_CREDENTIALS"}` |
| 429 | `{"message": "Firebase sign-in failed.", "code": "TOO_MANY_ATTEMPTS_TRY_LATER"}` |
| 503 | `{"message": "Login is not configured. Set FIREBASE_WEB_API_KEY in .env."}` |
| 502 | `{"message": "Unable to contact Firebase Authentication."}` |

The token expires after about one hour (`expiresIn` is in seconds). Log in again to get a new one.

### 1.2 Token scenarios

| Scenario | Header | Response |
|---|---|---|
| Valid token | `Authorization: Bearer <idToken>` | Request proceeds |
| Invalid or expired token | `Authorization: Bearer abc123` | `401` `{"message": "Invalid or expired Firebase ID token."}` |
| Missing token | (no Authorization header) | `401` `{"message": "Authentication required. Use Authorization: Bearer <Firebase ID token>."}` |

### 1.3 Ownership

- When a record is created, the server stamps it with `userId` (the signed-in user's Firebase UID).
- `PUT`, `PATCH`, and `DELETE` work only on records you own. Another account receives:
  `403` `{"message": "You can only modify or delete your own records."}`
- A request body whose `userId` differs from the token's user is rejected with `403` `{"message": "userId must match the signed-in user"}`.
- Records created on the website store `ownerId` instead of `userId`; the API treats either field as the owner.
- A missing record returns `404` before the ownership check can pass: `{"message": "Record not found"}`.

---

## 2. Conventions

### 2.1 Access summary

| Resource | GET (list / one) | POST, bulk, PUT, PATCH, DELETE |
|---|---|---|
| `/api/movies` | **Bearer token** (returns only your movies) | Bearer token, owner for PUT/PATCH/DELETE |
| `/api/genres` | Public | Bearer token, owner for PUT/PATCH/DELETE |
| `/api/directors` | Public | Bearer token, owner for PUT/PATCH/DELETE |
| `/api/actors` | Public | Bearer token, owner for PUT/PATCH/DELETE |
| `/api/movieActors` | Public | Bearer token, owner for PUT/PATCH/DELETE |
| `/api/reviews` | Public | Bearer token, owner for PUT/PATCH/DELETE |

### 2.2 IDs

IDs are generated by the server as zero-padded sequential numbers: `001`, `002`, `003`, and so on. The lowest unused number is assigned, so the ID of a deleted record is reused. Do **not** send `id` or `<resource>Id` in a request body; they are rejected as unknown fields.

Each record in a response contains both `id` and a matching field with the same value:

| Resource | ID field |
|---|---|
| movies | `movieId` |
| genres | `genreId` |
| directors | `directorId` |
| actors | `actorId` |
| movieActors | `movieActorId` |
| reviews | `reviewId` |

### 2.3 Validation rules (all resources)

| Condition | Response |
|---|---|
| Body is not a JSON object | `400` `{"message": "Request body must be a JSON object"}` |
| Empty body `{}` | `400` `{"message": "Request body cannot be empty"}` |
| Unknown field in body | `400` `{"message": "Unknown field(s): foo"}` |
| Required field missing (POST, PUT) | `400` `{"message": "Please provide all required <resource> information. Missing: field1, field2"}` |
| Record does not exist | `404` `{"message": "<Resource> not found"}` |
| Server or database error | `500` `{"message": "Error ...", "error": "<details>"}` |

- **POST and PUT** need every required field.
- **PATCH** accepts any subset of the allowed fields (at least one).

### 2.4 Bulk create

`POST /api/<resource>/bulk` creates many records in one atomic request.

- Body: `{"records": [ {...}, {...} ]}`
- Maximum **450** records per request.
- The whole payload is validated first. If any record is invalid, nothing is created:

```json
{
  "message": "One or more records have invalid data. No records were created.",
  "errors": [
    { "index": 1, "message": "Please provide all required ... Missing: title" }
  ]
}
```

- Success: `201 Created` with `{"message": "N <resource> created successfully", "count": N, "records": [...]}`.
- Other errors: `400` `{"message": "Please provide a non-empty records array"}` or `{"message": "A maximum of 450 records can be uploaded per request"}`.

---

## 3. General Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | No | API status |
| GET | `/health` | No | Firestore connection check |

`GET /` returns `200`:
```json
{ "message": "BOMIEL REST API is running", "status": "Online" }
```

`GET /health` returns `200` `{"status": "ok", "database": "connected"}`, or `503` `{"status": "error", "database": "unavailable", "message": "..."}`.

---

## 4. Movies

Base path: `/api/movies`

**All movie routes require a Bearer token**, including GET. GET returns only the movies owned by the signed-in user.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/movies` | Bearer | List your movies (supports query parameters) |
| GET | `/api/movies/:id` | Bearer | Get one of your movies |
| POST | `/api/movies` | Bearer | Create a movie |
| POST | `/api/movies/bulk` | Bearer | Create many movies |
| PUT | `/api/movies/:id` | Bearer, owner | Replace a movie |
| PATCH | `/api/movies/:id` | Bearer, owner | Update some fields |
| DELETE | `/api/movies/:id` | Bearer, owner | Delete a movie |

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | string | Yes | Movie title |
| `description` | string | Yes | Short description |
| `releaseYear` | number | Yes | Year released |
| `genreId` | string | Yes | ID of a genre, for example `"001"` |
| `directorId` | string | No | ID of a director |
| `duration` | number | Yes | Length in minutes |
| `rating` | number | Yes | Rating, for example `8.8` |
| `receivedOscar` | boolean | Yes | `true` or `false` |
| `posterURL` | string | Yes | Poster image URL |
| `image` | string | No | Image URL |
| `backgroundURL` | string | No | Background image URL |

`userId` is set automatically. A movie with the same `title` and `releaseYear` (ignoring case and extra spaces) already in the collection is rejected with `409`.

### 4.1 GET /api/movies

Query parameters (optional, combine freely; all must match):

| Parameter | Matching | Example |
|---|---|---|
| `title` | Partial text, not case-sensitive | `?title=incep` |
| `releaseYear` | Exact number | `?releaseYear=2010` |
| `genreId` | Exact (keep leading zeros) | `?genreId=001` |
| `directorId` | Exact (keep leading zeros) | `?directorId=001` |
| `duration` | Exact number | `?duration=148` |
| `rating` | Exact number | `?rating=8.8` |
| `receivedOscar` | `true` or `false` | `?receivedOscar=true` |
| `movieId` | Exact | `?movieId=001` |
| `id` | Exact | `?id=001` |

```
GET /api/movies
GET /api/movies?title=incep
GET /api/movies?genreId=001&receivedOscar=true
```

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
    "image": "https://example.com/inception.jpg",
    "backgroundURL": "https://example.com/inception-bg.jpg",
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
]
```

No matches returns `200` with `[]`. Parameters not listed above are ignored.

### 4.2 GET /api/movies/:id

`GET /api/movies/001` returns `200 OK` with one movie object:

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
  "posterURL": "https://example.com/inception.jpg",
  "image": "https://example.com/inception.jpg",
  "backgroundURL": "https://example.com/inception-bg.jpg",
  "userId": "FIREBASE_UID",
  "movieId": "001",
  "id": "001"
}
```

`404` `{"message": "Movie not found"}` if the movie does not exist or belongs to another user.

### 4.3 POST /api/movies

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
  "posterURL": "https://example.com/inception.jpg",
  "image": "https://example.com/inception.jpg",
  "backgroundURL": "https://example.com/inception-bg.jpg"
}
```
`201 Created`
```json
{
  "message": "Movie created successfully",
  "movie": {
    "title": "Inception",
    "description": "A thief enters people's dreams to steal secrets.",
    "releaseYear": 2010,
    "genreId": "001",
    "directorId": "001",
    "duration": 148,
    "rating": 8.8,
    "receivedOscar": true,
    "posterURL": "https://example.com/inception.jpg",
    "image": "https://example.com/inception.jpg",
    "backgroundURL": "https://example.com/inception-bg.jpg",
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
}
```

Errors: `400` (missing or unknown field), `401`, `409` `{"message": "A movie with that title and release year already exists."}`.

### 4.4 POST /api/movies/bulk

Request:

```json
{
  "records": [
    {
      "title": "Interstellar",
      "description": "Explorers travel through a wormhole.",
      "releaseYear": 2014,
      "genreId": "001",
      "duration": 169,
      "rating": 8.7,
      "receivedOscar": true,
      "posterURL": "https://example.com/interstellar.jpg"
    },
    {
      "title": "The Prestige",
      "description": "Two rival magicians compete.",
      "releaseYear": 2006,
      "genreId": "001",
      "duration": 130,
      "rating": 8.5,
      "receivedOscar": false,
      "posterURL": "https://example.com/prestige.jpg"
    }
  ]
}
```
`201 Created`
```json
{
  "message": "2 movies created successfully",
  "count": 2,
  "records": [
    {
      "title": "Interstellar",
      "releaseYear": 2014,
      "userId": "FIREBASE_UID",
      "movieId": "002",
      "id": "002"
    },
    {
      "title": "The Prestige",
      "releaseYear": 2006,
      "userId": "FIREBASE_UID",
      "movieId": "003",
      "id": "003"
    }
  ]
}
```

Returns `409` if any movie duplicates an existing one (or another movie in the same request). See [2.4](#24-bulk-create) for validation errors.

### 4.5 PUT /api/movies/:id

Replaces the whole record. Send **every** field, including the optional `directorId`, `image`, and `backgroundURL`.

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
  "movie": {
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
    "backgroundURL": "https://example.com/inception-bg.jpg",
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
}
```

### 4.6 PATCH /api/movies/:id

Updates only the fields you send.

Request:

```json
{
  "rating": 9.2
}
```
`200 OK`
```json
{
  "message": "Movie updated successfully",
  "movie": {
    "title": "Inception (Updated)",
    "description": "Updated description.",
    "releaseYear": 2010,
    "genreId": "001",
    "directorId": "001",
    "duration": 148,
    "rating": 9.2,
    "receivedOscar": true,
    "posterURL": "https://example.com/inception.jpg",
    "image": "https://example.com/inception.jpg",
    "backgroundURL": "https://example.com/inception-bg.jpg",
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
}
```

### 4.7 DELETE /api/movies/:id

`DELETE /api/movies/001` returns `200 OK`:

```json
{
  "message": "Movie deleted successfully",
  "movie": {
    "title": "Inception (Updated)",
    "description": "Updated description.",
    "releaseYear": 2010,
    "genreId": "001",
    "directorId": "001",
    "duration": 148,
    "rating": 9.2,
    "receivedOscar": true,
    "posterURL": "https://example.com/inception.jpg",
    "image": "https://example.com/inception.jpg",
    "backgroundURL": "https://example.com/inception-bg.jpg",
    "userId": "FIREBASE_UID",
    "movieId": "001",
    "id": "001"
  }
}
```

The movie's ID becomes free and is used by the next movie created. A second delete of the same ID returns `404` `{"message": "Movie not found"}`.

---

## 5. Genres

Base path: `/api/genres`

GET is **public** (no token needed). POST, bulk, PUT, PATCH, and DELETE need a Bearer token; PUT, PATCH, and DELETE also need ownership.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/genres` | No | List all genres |
| GET | `/api/genres/:id` | No | Get one genre |
| POST | `/api/genres` | Bearer | Create a genre |
| POST | `/api/genres/bulk` | Bearer | Create many genres |
| PUT | `/api/genres/:id` | Bearer, owner | Replace a genre |
| PATCH | `/api/genres/:id` | Bearer, owner | Update some fields |
| DELETE | `/api/genres/:id` | Bearer, owner | Delete a genre |

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `genreName` | string | Yes | Name of the genre |
| `description` | string | Yes | Short description |

`userId` is set automatically.

### 5.1 GET /api/genres

`200 OK`
```json
[
  {
    "genreName": "Sci-Fi",
    "description": "Science fiction films",
    "userId": "FIREBASE_UID",
    "genreId": "001",
    "id": "001"
  }
]
```

### 5.2 GET /api/genres/:id

`200 OK`
```json
{
  "genreName": "Sci-Fi",
  "description": "Science fiction films",
  "userId": "FIREBASE_UID",
  "genreId": "001",
  "id": "001"
}
```

`404` `{"message": "Genre not found"}` if the ID does not exist.

### 5.3 POST /api/genres

Request:
```json
{
  "genreName": "Sci-Fi",
  "description": "Science fiction films"
}
```
`201 Created`
```json
{
  "message": "Genre created successfully",
  "genre": {
    "genreName": "Sci-Fi",
    "description": "Science fiction films",
    "userId": "FIREBASE_UID",
    "genreId": "001",
    "id": "001"
  }
}
```

### 5.4 POST /api/genres/bulk

Request:
```json
{
  "records": [
    {
      "genreName": "Sci-Fi",
      "description": "Science fiction films"
    },
    {
      "genreName": "Sci-Fi",
      "description": "Science fiction films"
    }
  ]
}
```
`201 Created`
```json
{
  "message": "2 genres created successfully",
  "count": 2,
  "records": [
    {
      "genreName": "Sci-Fi",
      "description": "Science fiction films",
      "userId": "FIREBASE_UID",
      "genreId": "001",
      "id": "001"
    },
    {
      "genreName": "Sci-Fi",
      "description": "Science fiction films",
      "userId": "FIREBASE_UID",
      "genreId": "002",
      "id": "002"
    }
  ]
}
```

### 5.5 PUT /api/genres/:id

Send every field. Request:
```json
{
  "genreName": "Sci-Fi (Updated)",
  "description": "Science fiction films"
}
```
`200 OK`
```json
{
  "message": "Genre replaced successfully",
  "genre": {
    "genreName": "Sci-Fi (Updated)",
    "description": "Science fiction films",
    "userId": "FIREBASE_UID",
    "genreId": "001",
    "id": "001"
  }
}
```

### 5.6 PATCH /api/genres/:id

Request:
```json
{
  "description": "Films about future science and technology"
}
```
`200 OK`
```json
{
  "message": "Genre updated successfully",
  "genre": {
    "genreName": "Sci-Fi",
    "description": "Films about future science and technology",
    "userId": "FIREBASE_UID",
    "genreId": "001",
    "id": "001"
  }
}
```

### 5.7 DELETE /api/genres/:id

`200 OK`
```json
{
  "message": "Genre deleted successfully",
  "genre": {
    "genreName": "Sci-Fi",
    "description": "Science fiction films",
    "userId": "FIREBASE_UID",
    "genreId": "001",
    "id": "001"
  }
}
```

---

## 6. Directors

Base path: `/api/directors`

GET is **public** (no token needed). POST, bulk, PUT, PATCH, and DELETE need a Bearer token; PUT, PATCH, and DELETE also need ownership.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/directors` | No | List all directors |
| GET | `/api/directors/:id` | No | Get one director |
| POST | `/api/directors` | Bearer | Create a director |
| POST | `/api/directors/bulk` | Bearer | Create many directors |
| PUT | `/api/directors/:id` | Bearer, owner | Replace a director |
| PATCH | `/api/directors/:id` | Bearer, owner | Update some fields |
| DELETE | `/api/directors/:id` | Bearer, owner | Delete a director |

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `firstName` | string | Yes | First name |
| `lastName` | string | Yes | Last name |
| `nationality` | string | Yes | Nationality |
| `birthyear` | number | Yes | Year of birth |

`userId` is set automatically.

### 6.1 GET /api/directors

`200 OK`
```json
[
  {
    "firstName": "Christopher",
    "lastName": "Nolan",
    "nationality": "British",
    "birthyear": 1970,
    "userId": "FIREBASE_UID",
    "directorId": "001",
    "id": "001"
  }
]
```

### 6.2 GET /api/directors/:id

`200 OK`
```json
{
  "firstName": "Christopher",
  "lastName": "Nolan",
  "nationality": "British",
  "birthyear": 1970,
  "userId": "FIREBASE_UID",
  "directorId": "001",
  "id": "001"
}
```

`404` `{"message": "Director not found"}` if the ID does not exist.

### 6.3 POST /api/directors

Request:
```json
{
  "firstName": "Christopher",
  "lastName": "Nolan",
  "nationality": "British",
  "birthyear": 1970
}
```
`201 Created`
```json
{
  "message": "Director created successfully",
  "director": {
    "firstName": "Christopher",
    "lastName": "Nolan",
    "nationality": "British",
    "birthyear": 1970,
    "userId": "FIREBASE_UID",
    "directorId": "001",
    "id": "001"
  }
}
```

### 6.4 POST /api/directors/bulk

Request:
```json
{
  "records": [
    {
      "firstName": "Christopher",
      "lastName": "Nolan",
      "nationality": "British",
      "birthyear": 1970
    },
    {
      "firstName": "Christopher",
      "lastName": "Nolan",
      "nationality": "British",
      "birthyear": 1970
    }
  ]
}
```
`201 Created`
```json
{
  "message": "2 directors created successfully",
  "count": 2,
  "records": [
    {
      "firstName": "Christopher",
      "lastName": "Nolan",
      "nationality": "British",
      "birthyear": 1970,
      "userId": "FIREBASE_UID",
      "directorId": "001",
      "id": "001"
    },
    {
      "firstName": "Christopher",
      "lastName": "Nolan",
      "nationality": "British",
      "birthyear": 1970,
      "userId": "FIREBASE_UID",
      "directorId": "002",
      "id": "002"
    }
  ]
}
```

### 6.5 PUT /api/directors/:id

Send every field. Request:
```json
{
  "firstName": "Christopher",
  "lastName": "Nolan",
  "nationality": "British-American",
  "birthyear": 1970
}
```
`200 OK`
```json
{
  "message": "Director replaced successfully",
  "director": {
    "firstName": "Christopher",
    "lastName": "Nolan",
    "nationality": "British-American",
    "birthyear": 1970,
    "userId": "FIREBASE_UID",
    "directorId": "001",
    "id": "001"
  }
}
```

### 6.6 PATCH /api/directors/:id

Request:
```json
{
  "nationality": "British-American"
}
```
`200 OK`
```json
{
  "message": "Director updated successfully",
  "director": {
    "firstName": "Christopher",
    "lastName": "Nolan",
    "nationality": "British-American",
    "birthyear": 1970,
    "userId": "FIREBASE_UID",
    "directorId": "001",
    "id": "001"
  }
}
```

### 6.7 DELETE /api/directors/:id

`200 OK`
```json
{
  "message": "Director deleted successfully",
  "director": {
    "firstName": "Christopher",
    "lastName": "Nolan",
    "nationality": "British",
    "birthyear": 1970,
    "userId": "FIREBASE_UID",
    "directorId": "001",
    "id": "001"
  }
}
```

---

## 7. Actors

Base path: `/api/actors`

GET is **public** (no token needed). POST, bulk, PUT, PATCH, and DELETE need a Bearer token; PUT, PATCH, and DELETE also need ownership.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/actors` | No | List all actors |
| GET | `/api/actors/:id` | No | Get one actor |
| POST | `/api/actors` | Bearer | Create a actor |
| POST | `/api/actors/bulk` | Bearer | Create many actors |
| PUT | `/api/actors/:id` | Bearer, owner | Replace a actor |
| PATCH | `/api/actors/:id` | Bearer, owner | Update some fields |
| DELETE | `/api/actors/:id` | Bearer, owner | Delete a actor |

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `firstName` | string | Yes | First name |
| `lastName` | string | Yes | Last name |
| `nationality` | string | Yes | Nationality |
| `birthyear` | number | Yes | Year of birth |

`userId` is set automatically.

### 7.1 GET /api/actors

`200 OK`
```json
[
  {
    "firstName": "Leonardo",
    "lastName": "DiCaprio",
    "nationality": "American",
    "birthyear": 1974,
    "userId": "FIREBASE_UID",
    "actorId": "001",
    "id": "001"
  }
]
```

### 7.2 GET /api/actors/:id

`200 OK`
```json
{
  "firstName": "Leonardo",
  "lastName": "DiCaprio",
  "nationality": "American",
  "birthyear": 1974,
  "userId": "FIREBASE_UID",
  "actorId": "001",
  "id": "001"
}
```

`404` `{"message": "Actor not found"}` if the ID does not exist.

### 7.3 POST /api/actors

Request:
```json
{
  "firstName": "Leonardo",
  "lastName": "DiCaprio",
  "nationality": "American",
  "birthyear": 1974
}
```
`201 Created`
```json
{
  "message": "Actor created successfully",
  "actor": {
    "firstName": "Leonardo",
    "lastName": "DiCaprio",
    "nationality": "American",
    "birthyear": 1974,
    "userId": "FIREBASE_UID",
    "actorId": "001",
    "id": "001"
  }
}
```

### 7.4 POST /api/actors/bulk

Request:
```json
{
  "records": [
    {
      "firstName": "Leonardo",
      "lastName": "DiCaprio",
      "nationality": "American",
      "birthyear": 1974
    },
    {
      "firstName": "Leonardo",
      "lastName": "DiCaprio",
      "nationality": "American",
      "birthyear": 1974
    }
  ]
}
```
`201 Created`
```json
{
  "message": "2 actors created successfully",
  "count": 2,
  "records": [
    {
      "firstName": "Leonardo",
      "lastName": "DiCaprio",
      "nationality": "American",
      "birthyear": 1974,
      "userId": "FIREBASE_UID",
      "actorId": "001",
      "id": "001"
    },
    {
      "firstName": "Leonardo",
      "lastName": "DiCaprio",
      "nationality": "American",
      "birthyear": 1974,
      "userId": "FIREBASE_UID",
      "actorId": "002",
      "id": "002"
    }
  ]
}
```

### 7.5 PUT /api/actors/:id

Send every field. Request:
```json
{
  "firstName": "Leonardo",
  "lastName": "DiCaprio",
  "nationality": "American",
  "birthyear": 1975
}
```
`200 OK`
```json
{
  "message": "Actor replaced successfully",
  "actor": {
    "firstName": "Leonardo",
    "lastName": "DiCaprio",
    "nationality": "American",
    "birthyear": 1975,
    "userId": "FIREBASE_UID",
    "actorId": "001",
    "id": "001"
  }
}
```

### 7.6 PATCH /api/actors/:id

Request:
```json
{
  "nationality": "American"
}
```
`200 OK`
```json
{
  "message": "Actor updated successfully",
  "actor": {
    "firstName": "Leonardo",
    "lastName": "DiCaprio",
    "nationality": "American",
    "birthyear": 1974,
    "userId": "FIREBASE_UID",
    "actorId": "001",
    "id": "001"
  }
}
```

### 7.7 DELETE /api/actors/:id

`200 OK`
```json
{
  "message": "Actor deleted successfully",
  "actor": {
    "firstName": "Leonardo",
    "lastName": "DiCaprio",
    "nationality": "American",
    "birthyear": 1974,
    "userId": "FIREBASE_UID",
    "actorId": "001",
    "id": "001"
  }
}
```

---

## 8. Movie Actors

Base path: `/api/movieActors`

GET is **public** (no token needed). POST, bulk, PUT, PATCH, and DELETE need a Bearer token; PUT, PATCH, and DELETE also need ownership.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/movieActors` | No | List all movie actors |
| GET | `/api/movieActors/:id` | No | Get one movie actor |
| POST | `/api/movieActors` | Bearer | Create a movie actor |
| POST | `/api/movieActors/bulk` | Bearer | Create many movie actors |
| PUT | `/api/movieActors/:id` | Bearer, owner | Replace a movie actor |
| PATCH | `/api/movieActors/:id` | Bearer, owner | Update some fields |
| DELETE | `/api/movieActors/:id` | Bearer, owner | Delete a movie actor |

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `movieId` | string | Yes | ID of the movie, for example `"001"` |
| `actorId` | string | Yes | ID of the actor |
| `characterName` | string | Yes | Character the actor plays |

`userId` is set automatically.

### 8.1 GET /api/movieActors

`200 OK`
```json
[
  {
    "movieId": "001",
    "actorId": "001",
    "characterName": "Dom Cobb",
    "userId": "FIREBASE_UID",
    "movieActorId": "001",
    "id": "001"
  }
]
```

### 8.2 GET /api/movieActors/:id

`200 OK`
```json
{
  "movieId": "001",
  "actorId": "001",
  "characterName": "Dom Cobb",
  "userId": "FIREBASE_UID",
  "movieActorId": "001",
  "id": "001"
}
```

`404` `{"message": "MovieActor not found"}` if the ID does not exist.

### 8.3 POST /api/movieActors

Request:
```json
{
  "movieId": "001",
  "actorId": "001",
  "characterName": "Dom Cobb"
}
```
`201 Created`
```json
{
  "message": "MovieActor created successfully",
  "movieActor": {
    "movieId": "001",
    "actorId": "001",
    "characterName": "Dom Cobb",
    "userId": "FIREBASE_UID",
    "movieActorId": "001",
    "id": "001"
  }
}
```

### 8.4 POST /api/movieActors/bulk

Request:
```json
{
  "records": [
    {
      "movieId": "001",
      "actorId": "001",
      "characterName": "Dom Cobb"
    },
    {
      "movieId": "001",
      "actorId": "001",
      "characterName": "Dom Cobb"
    }
  ]
}
```
`201 Created`
```json
{
  "message": "2 movieActors created successfully",
  "count": 2,
  "records": [
    {
      "movieId": "001",
      "actorId": "001",
      "characterName": "Dom Cobb",
      "userId": "FIREBASE_UID",
      "movieActorId": "001",
      "id": "001"
    },
    {
      "movieId": "001",
      "actorId": "001",
      "characterName": "Dom Cobb",
      "userId": "FIREBASE_UID",
      "movieActorId": "002",
      "id": "002"
    }
  ]
}
```

### 8.5 PUT /api/movieActors/:id

Send every field. Request:
```json
{
  "movieId": "001",
  "actorId": "001",
  "characterName": "Dom Cobb (Updated)"
}
```
`200 OK`
```json
{
  "message": "MovieActor replaced successfully",
  "movieActor": {
    "movieId": "001",
    "actorId": "001",
    "characterName": "Dom Cobb (Updated)",
    "userId": "FIREBASE_UID",
    "movieActorId": "001",
    "id": "001"
  }
}
```

### 8.6 PATCH /api/movieActors/:id

Request:
```json
{
  "characterName": "Cobb"
}
```
`200 OK`
```json
{
  "message": "MovieActor updated successfully",
  "movieActor": {
    "movieId": "001",
    "actorId": "001",
    "characterName": "Cobb",
    "userId": "FIREBASE_UID",
    "movieActorId": "001",
    "id": "001"
  }
}
```

### 8.7 DELETE /api/movieActors/:id

`200 OK`
```json
{
  "message": "MovieActor deleted successfully",
  "movieActor": {
    "movieId": "001",
    "actorId": "001",
    "characterName": "Dom Cobb",
    "userId": "FIREBASE_UID",
    "movieActorId": "001",
    "id": "001"
  }
}
```

---

## 9. Reviews

Base path: `/api/reviews`

GET is **public** (no token needed). POST, bulk, PUT, PATCH, and DELETE need a Bearer token; PUT, PATCH, and DELETE also need ownership.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/reviews` | No | List all reviews |
| GET | `/api/reviews/:id` | No | Get one review |
| POST | `/api/reviews` | Bearer | Create a review |
| POST | `/api/reviews/bulk` | Bearer | Create many reviews |
| PUT | `/api/reviews/:id` | Bearer, owner | Replace a review |
| PATCH | `/api/reviews/:id` | Bearer, owner | Update some fields |
| DELETE | `/api/reviews/:id` | Bearer, owner | Delete a review |

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `movieId` | string | Yes | ID of the reviewed movie |
| `reviewerName` | string | Yes | Name of the reviewer |
| `rating` | number | Yes | Rating given |
| `comment` | string | Yes | Review text |
| `reviewDate` | string | Yes | Review date, for example `"2026-12-11"` |

`userId` is set automatically.

### 9.1 GET /api/reviews

`200 OK`
```json
[
  {
    "movieId": "001",
    "reviewerName": "Dexter",
    "rating": 9,
    "comment": "Great movie.",
    "reviewDate": "2026-12-11",
    "userId": "FIREBASE_UID",
    "reviewId": "001",
    "id": "001"
  }
]
```

### 9.2 GET /api/reviews/:id

`200 OK`
```json
{
  "movieId": "001",
  "reviewerName": "Dexter",
  "rating": 9,
  "comment": "Great movie.",
  "reviewDate": "2026-12-11",
  "userId": "FIREBASE_UID",
  "reviewId": "001",
  "id": "001"
}
```

`404` `{"message": "Review not found"}` if the ID does not exist.

### 9.3 POST /api/reviews

Request:
```json
{
  "movieId": "001",
  "reviewerName": "Dexter",
  "rating": 9,
  "comment": "Great movie.",
  "reviewDate": "2026-12-11"
}
```
`201 Created`
```json
{
  "message": "Review created successfully",
  "review": {
    "movieId": "001",
    "reviewerName": "Dexter",
    "rating": 9,
    "comment": "Great movie.",
    "reviewDate": "2026-12-11",
    "userId": "FIREBASE_UID",
    "reviewId": "001",
    "id": "001"
  }
}
```

### 9.4 POST /api/reviews/bulk

Request:
```json
{
  "records": [
    {
      "movieId": "001",
      "reviewerName": "Dexter",
      "rating": 9,
      "comment": "Great movie.",
      "reviewDate": "2026-12-11"
    },
    {
      "movieId": "001",
      "reviewerName": "Dexter",
      "rating": 9,
      "comment": "Great movie.",
      "reviewDate": "2026-12-11"
    }
  ]
}
```
`201 Created`
```json
{
  "message": "2 reviews created successfully",
  "count": 2,
  "records": [
    {
      "movieId": "001",
      "reviewerName": "Dexter",
      "rating": 9,
      "comment": "Great movie.",
      "reviewDate": "2026-12-11",
      "userId": "FIREBASE_UID",
      "reviewId": "001",
      "id": "001"
    },
    {
      "movieId": "001",
      "reviewerName": "Dexter",
      "rating": 9,
      "comment": "Great movie.",
      "reviewDate": "2026-12-11",
      "userId": "FIREBASE_UID",
      "reviewId": "002",
      "id": "002"
    }
  ]
}
```

### 9.5 PUT /api/reviews/:id

Send every field. Request:
```json
{
  "movieId": "001",
  "reviewerName": "Dexter",
  "rating": 10,
  "comment": "Updated: an excellent movie.",
  "reviewDate": "2026-12-11"
}
```
`200 OK`
```json
{
  "message": "Review replaced successfully",
  "review": {
    "movieId": "001",
    "reviewerName": "Dexter",
    "rating": 10,
    "comment": "Updated: an excellent movie.",
    "reviewDate": "2026-12-11",
    "userId": "FIREBASE_UID",
    "reviewId": "001",
    "id": "001"
  }
}
```

### 9.6 PATCH /api/reviews/:id

Request:
```json
{
  "comment": "Amazing visuals and story."
}
```
`200 OK`
```json
{
  "message": "Review updated successfully",
  "review": {
    "movieId": "001",
    "reviewerName": "Dexter",
    "rating": 9,
    "comment": "Amazing visuals and story.",
    "reviewDate": "2026-12-11",
    "userId": "FIREBASE_UID",
    "reviewId": "001",
    "id": "001"
  }
}
```

### 9.7 DELETE /api/reviews/:id

`200 OK`
```json
{
  "message": "Review deleted successfully",
  "review": {
    "movieId": "001",
    "reviewerName": "Dexter",
    "rating": 9,
    "comment": "Great movie.",
    "reviewDate": "2026-12-11",
    "userId": "FIREBASE_UID",
    "reviewId": "001",
    "id": "001"
  }
}
```

---

## 10. Status Codes

| Code | Meaning | When it happens |
|---|---|---|
| 200 | OK | GET, PUT, PATCH, DELETE succeeded |
| 201 | Created | POST or bulk POST succeeded |
| 400 | Bad Request | Missing, empty, or unknown fields; invalid bulk payload |
| 401 | Unauthorized | Missing, invalid, or expired token; wrong login |
| 403 | Forbidden | Signed in but not the owner of the record |
| 404 | Not Found | Record does not exist |
| 409 | Conflict | Duplicate movie (same title and release year) |
| 429 | Too Many Requests | Too many failed login attempts |
| 500 | Server Error | Firestore or server problem |
| 502 / 503 | Upstream or config error | Firebase login unreachable or `FIREBASE_WEB_API_KEY` not set |

---

## 11. Quick Postman Checklist

1. `POST /api/auth/login` and copy `idToken`.
2. Set **Authorization → Bearer Token** to the token.
3. Test the three token cases on `GET /api/movies`: valid (200), invalid (401), missing (401).
4. Test GET, POST, PUT, PATCH, DELETE and confirm each result in Firestore.
5. Test query parameters, for example `GET /api/movies?title=incep`.
6. Test ownership: PATCH a record with a different account's token (expect 403).
7. Save a screenshot of each request showing the method, URL, Authorization header, status code, and response body.