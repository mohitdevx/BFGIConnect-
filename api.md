# Educlinic (BFGI Alumni Connect) — Full API Documentation

Comprehensive REST & WebSocket (Socket.IO) API reference for the **Educlinic / BFGI Alumni Connect** backend service.

---

## Table of Contents

1. [Overview & Base URL](#1-overview--base-url)
2. [Authentication & Authorization](#2-authentication--authorization)
3. [Enums & Constants](#3-enums--constants)
4. [Common Error Responses](#4-common-error-responses)
5. [Health Check](#5-health-check)
6. [Authentication (`/api/auth`)](#6-authentication-apiauth)
7. [Users & Profiles (`/api/users`)](#7-users--profiles-apiusers)
8. [Follows (`/api/follow`)](#8-follows-apifollow)
9. [Posts & Comments (`/api/posts`)](#9-posts--comments-apiposts)
10. [Events & Registrations (`/api/events`)](#10-events--registrations-apievents)
11. [Gallery & Albums (`/api/gallery`)](#11-gallery--albums-apigallery)
12. [Chat (`/api/chat`)](#12-chat-apichat)
13. [Real-Time Socket.IO Events](#13-real-time-socketio-events)
14. [AI Assistant (`/api/ai`)](#14-ai-assistant-apiai)
15. [Admin Portal (`/api/admin-portal`)](#15-admin-portal-apiadmin-portal)
    - [Admin Auth & Self Profile](#151-admin-auth--self-profile)
    - [Admin Management (Super Admin)](#152-admin-management-super-admin-only)
    - [Alumni & Students Management](#153-alumni--students-management)
    - [Pending Registration Requests](#154-pending-registration-requests)
    - [Analytics](#155-analytics)
    - [Help Tickets](#156-help-tickets)

---

## 1. Overview & Base URL

- **Local Base URL:** `http://localhost:<PORT>` (configured via `PORT` environment variable)
- **Content-Type:** `application/json` (Request body limit: `100mb`, supports base64 image data URIs)
- **Credentials:** CORS is enabled with `credentials: true` for allowed origins.

---

## 2. Authentication & Authorization

The API supports two authentication mechanisms, checked in the following precedence order:

1. **Authorization Header (`Bearer <token_or_sessionId>`)**:
   - If the token has 3 dot-separated segments (`xxx.yyy.zzz`), it is verified as a **JWT** signed with `JWT_ACCESS_SECRET`.
   - Otherwise, it is treated as a Redis **Session ID** (`sessionId`).
2. **HTTP Cookies**:
   - `token`: JWT access token (issued on `/api/admin-portal/login`, 24h expiry).
   - `sessionId`: Redis session UUID (issued on `/api/auth/login` and `/api/auth/register` for non-pending roles).

### Role Hierarchy

| Role | Rank | Description |
| :--- | :--- | :--- |
| `USER` | 0 | Student account (requires admin approval after registration) |
| `ALUMNI` | 1 | Alumni account (requires admin approval after registration) |
| `ADMIN` | 2 | School-scoped administrator (accesses users/requests within assigned `schoolCategory`) |
| `SUPER_ADMIN` | 3 | Global administrator with full system & admin-management privileges |

---

## 3. Enums & Constants

### `UserRole`
`USER` | `ALUMNI` | `ADMIN` | `SUPER_ADMIN`

### `SchoolCategory`
- `School_of_Engineering`
- `School_of_Sciences`
- `School_of_Agriculture`
- `School_of_Business_Studies`
- `School_of_Commerce`
- `School_of_Management`
- `School_of_Computer_Applications`
- `School_of_Humanities`
- `School_of_Education`
- `School_of_Law`
- `School_of_Pharmacy`
- `Baba_Farid_Senior_Secondary_School`

### `EventType`
`OFFLINE` | `ONLINE`

### `EventVisibility`
`GLOBAL` | `DEPARTMENTAL`

### `TicketStatus`
`OPEN` | `RESOLVED`

### `TicketPriority`
`LOW` | `MEDIUM` | `HIGH`

### Image Upload Rules
- Supported formats: **PNG**, **JPEG**, **JPG**, **WebP** (external URL or `data:image/<format>;base64,...`).
- **HEIC/HEIF** and **PDF** files are strictly rejected.

---

## 4. Common Error Responses

| Status | Meaning | Example Body |
| :--- | :--- | :--- |
| `400` | Bad Request / Validation Error | `{ "message": "All fields are required" }` |
| `401` | Unauthorized (missing/invalid token or session) | `{ "message": "Unauthorized" }` |
| `403` | Forbidden (insufficient role, school mismatch, or block) | `{ "message": "Forbidden" }` |
| `404` | Resource Not Found | `{ "message": "User not found" }` |
| `500` | Internal Server Error | `{ "message": "Internal server error" }` |

---

## 5. Health Check

### `GET /`
Simple text health check.
- **Auth:** Public
- **Response (`200 OK`):**
```text
API is working...
```

### `GET /api/health`
JSON health check endpoint.
- **Auth:** Public
- **Response (`200 OK`):**
```json
{
  "status": "ok",
  "timestamp": "2026-12-01T14:58:40.000Z"
}
```

---

## 6. Authentication (`/api/auth`)

### `POST /api/auth/register`
Register a new Student (`USER`) or Alumni (`ALUMNI`) account. Students/Alumni are created with `isVerified: false` and require admin approval before logging in. Base64 images are queued for asynchronous Cloudinary upload.

- **Auth:** Public
- **Request Body:**

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `name` | `string` | Yes | Full name |
| `email` | `string` | Yes | Unique email address |
| `password` | `string` | Yes | Plaintext password (hashed with bcrypt) |
| `role` | `UserRole` | Yes | `USER` or `ALUMNI` |
| `schoolCategory` | `SchoolCategory` | Yes | User's school |
| `phoneNumber` | `string` | Yes | 10–15 digits (spaces, `-`, `()`, `+` stripped) |
| `course` | `string` | Yes | Max 50 characters |
| `batchFrom` | `string` | Yes | Max 30 characters |
| `batchTo` | `string` | Yes | Max 30 characters |
| `avatarUrl` | `string` | No | Image URL or base64 data URI |
| `idCardUrl` | `string` | Conditional | Required for `USER`; required for `ALUMNI` if `degreeUrl` is omitted |
| `degreeUrl` | `string` | Conditional | Required for `ALUMNI` if `idCardUrl` is omitted |

- **Demo Request:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav.sharma@bfgi.edu.in",
  "password": "StrongPassword123!",
  "role": "ALUMNI",
  "schoolCategory": "School_of_Engineering",
  "phoneNumber": "+91 9876543210",
  "course": "B.Tech CSE",
  "batchFrom": "2020",
  "batchTo": "2024",
  "idCardUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg..."
}
```

- **Demo Response (`201 Created` for `USER` / `ALUMNI`):**
```json
{
  "message": "Registration request submitted successfully! Your account is pending administrator review and approval before you can log in.",
  "user": {
    "id": 42,
    "name": "Aarav Sharma",
    "email": "aarav.sharma@bfgi.edu.in",
    "role": "ALUMNI",
    "schoolCategory": "School_of_Engineering",
    "avatarUrl": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
    "course": "B.Tech CSE",
    "batchFrom": "2020",
    "batchTo": "2024",
    "isVerified": false
  }
}
```

---

### `POST /api/auth/login`
Authenticate a verified user, create a Redis session, and set the `sessionId` cookie.

- **Auth:** Public
- **Request Body:**
```json
{
  "email": "aarav.sharma@bfgi.edu.in",
  "password": "StrongPassword123!"
}
```

- **Demo Response (`200 OK`):**
```json
{
  "message": "User logged in successfully",
  "sessionId": "b9f8c1d2-4e5a-4c3b-8a2f-1234567890ab",
  "user": {
    "id": 42,
    "name": "Aarav Sharma",
    "email": "aarav.sharma@bfgi.edu.in",
    "role": "ALUMNI",
    "schoolCategory": "School_of_Engineering",
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg",
    "isDeveloper": false,
    "developerTitle": null
  }
}
```
- **Error (`403 Forbidden`):** Returned if `USER`/`ALUMNI` has `isVerified: false`.

---

### `GET /api/auth/logout`
Log out the current user, delete their Redis session, and clear `sessionId` and `token` cookies.

- **Auth:** Public
- **Demo Response (`200 OK`):**
```json
{
  "message": "User logged out successfully"
}
```

---

### `GET /api/auth/me`
Retrieve the currently authenticated user's profile and session/token info.

- **Auth:** Required (`authMiddleware()`)
- **Demo Response (`200 OK`):**
```json
{
  "user": {
    "id": 42,
    "name": "Aarav Sharma",
    "email": "aarav.sharma@bfgi.edu.in",
    "role": "ALUMNI",
    "schoolCategory": "School_of_Engineering",
    "phoneNumber": "9876543210",
    "course": "B.Tech CSE",
    "batchFrom": "2020",
    "batchTo": "2024",
    "isVerified": true,
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg",
    "bio": "Software Engineer @ TechCorp",
    "gender": "Male",
    "socialLink": "https://linkedin.com/in/aarav",
    "isDeveloper": false,
    "developerTitle": null,
    "createdAt": "2026-10-01T10:00:00.000Z"
  },
  "sessionId": "b9f8c1d2-4e5a-4c3b-8a2f-1234567890ab"
}
```

---

## 7. Users & Profiles (`/api/users`)

All endpoints in this section require `authMiddleware()`.

### `GET /api/users`
Fetch verified users (excluding the current user, users who blocked the current user, and—when `search` is empty—users already followed).

- **Auth:** Required
- **Query Parameters:**
  - `limit` (`number`, default `16`, max `50`)
  - `skip` (`number`, default `0`)
  - `search` (`string`, optional — matches `name`, `developerTitle`, `bio`)
  - `role` (`UserRole`, optional — `USER`, `ALUMNI`, `ADMIN`, `SUPER_ADMIN`)
  - `excludeDevs` (`boolean` / `'true'` / `'1'`, optional — excludes developers when not searching)
  - `refresh` (`boolean` / `'true'` / `'1'`, optional — bypasses Redis cache)

- **Demo Response (`200 OK`):**
```json
{
  "users": [
    {
      "id": 45,
      "name": "Priya Verma",
      "role": "ALUMNI",
      "schoolCategory": "School_of_Computer_Applications",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/c_fill,g_face,w_160,h_160,q_auto,f_auto/avatars/45.jpg",
      "bio": "Full Stack Developer",
      "isVerified": true,
      "isDeveloper": false,
      "developerTitle": null,
      "isFollowed": false
    }
  ],
  "total": 1
}
```

---

### `GET /api/users/developers`
Fetch all verified platform developers (`isDeveloper: true`, `isVerified: true`).

- **Auth:** Required
- **Demo Response (`200 OK`):**
```json
{
  "developers": [
    {
      "id": 2,
      "name": "Mohit",
      "email": "mohit@bfgi.edu.in",
      "role": "SUPER_ADMIN",
      "schoolCategory": "School_of_Engineering",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/c_fill,g_face,w_160,h_160,q_auto,f_auto/avatars/2.jpg",
      "bio": "Lead Architect",
      "socialLink": "https://github.com/mohit",
      "isVerified": true,
      "isDeveloper": true,
      "developerTitle": "Lead Full Stack Developer",
      "isFollowed": true
    }
  ]
}
```

---

### `GET /api/users/:id`
Fetch a specific user's public profile. Returns `404` if the target user has blocked the current user.

- **Auth:** Required
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "user": {
    "id": 45,
    "name": "Priya Verma",
    "email": "priya.verma@bfgi.edu.in",
    "role": "ALUMNI",
    "schoolCategory": "School_of_Computer_Applications",
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/c_fill,g_face,w_400,h_400,q_auto,f_auto/avatars/45.jpg",
    "bio": "Full Stack Developer",
    "gender": "Female",
    "socialLink": "https://linkedin.com/in/priya",
    "isVerified": true,
    "isDeveloper": false,
    "developerTitle": null,
    "createdAt": "2026-09-15T08:30:00.000Z"
  }
}
```

---

### `PUT /api/users/profile`
Update the currently authenticated user's profile. Note: `schoolCategory` can only be updated by `ADMIN` or `SUPER_ADMIN`.

- **Auth:** Required
- **Request Body:**
```json
{
  "name": "Aarav Sharma",
  "bio": "Senior Software Engineer @ Acme",
  "gender": "Male",
  "socialLink": "https://linkedin.com/in/aarav",
  "phoneNumber": "9876543210",
  "course": "B.Tech CSE",
  "batchFrom": "2020",
  "batchTo": "2024",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```

- **Demo Response (`200 OK`):**
```json
{
  "message": "Profile updated successfully",
  "user": {
    "id": 42,
    "name": "Aarav Sharma",
    "email": "aarav.sharma@bfgi.edu.in",
    "role": "ALUMNI",
    "schoolCategory": "School_of_Engineering",
    "phoneNumber": "9876543210",
    "course": "B.Tech CSE",
    "batchFrom": "2020",
    "batchTo": "2024",
    "isVerified": true,
    "avatarUrl": "https://example.com/avatar.jpg",
    "bio": "Senior Software Engineer @ Acme",
    "gender": "Male",
    "socialLink": "https://linkedin.com/in/aarav",
    "isDeveloper": false,
    "developerTitle": null,
    "createdAt": "2026-10-01T10:00:00.000Z"
  }
}
```

---

### `POST /api/users/:id/block`
Block a user. Also removes any mutual follow relationships between the two users.

- **Auth:** Required
- **Path Parameters:** `id` (`integer` — target user ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "User blocked successfully"
}
```

---

### `POST /api/users/:id/unblock`
Unblock a previously blocked user.

- **Auth:** Required
- **Path Parameters:** `id` (`integer` — target user ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "User unblocked successfully"
}
```

---

## 8. Follows (`/api/follow`)

All endpoints in this section require `authMiddleware()`.

### `POST /api/follow`
Follow another user. Emits `follow_updated` via Socket.IO to both users.

- **Auth:** Required
- **Request Body:**
```json
{
  "toFollowUserId": 45
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "User followed successfully"
}
```

---

### `DELETE /api/follow`
Unfollow a user. Emits `follow_updated` via Socket.IO to both users.

- **Auth:** Required
- **Request Body:**
```json
{
  "toUnfollowUserId": 45
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "User unfollowed successfully"
}
```

---

### `GET /api/follow/:userId/followers`
List all followers of a user.

- **Auth:** Required
- **Path Parameters:** `userId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "count": 1,
  "followers": [
    {
      "id": 42,
      "name": "Aarav Sharma",
      "email": "aarav.sharma@bfgi.edu.in",
      "role": "ALUMNI",
      "schoolCategory": "School_of_Engineering",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg"
    }
  ]
}
```

---

### `GET /api/follow/:userId/following`
List all users that a user is following.

- **Auth:** Required
- **Path Parameters:** `userId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "count": 1,
  "following": [
    {
      "id": 45,
      "name": "Priya Verma",
      "email": "priya.verma@bfgi.edu.in",
      "role": "ALUMNI",
      "schoolCategory": "School_of_Computer_Applications",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/45.jpg"
    }
  ]
}
```

---

### `GET /api/follow/:userId/counts`
Get follower/following counts and relationship/block status relative to the authenticated user.

- **Auth:** Required
- **Path Parameters:** `userId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "followersCount": 128,
  "followingCount": 54,
  "isFollowing": true,
  "isFollowingMe": false,
  "blockedByMe": false,
  "hasBlockedMe": false
}
```

---

## 9. Posts & Comments (`/api/posts`)

All endpoints in this section require `authMiddleware()`.

### `GET /api/posts`
Fetch paginated community posts.

- **Auth:** Required
- **Query Parameters:**
  - `page` (`number`, default `1`)
  - `limit` (`number`, default `20`)
  - `authorId` (`number`, optional)
  - `tag` (`string`, optional — filters posts containing `#<tag>`)
  - `search` (`string`, optional — searches `title` and `content`)
  - `sortBy` (`string`, optional — `'likes'` to sort by like count desc; default `createdAt` desc)

- **Demo Response (`200 OK`):**
```json
{
  "posts": [
    {
      "id": 10,
      "title": "Hiring: Backend Engineers at Acme",
      "content": "We are looking for BFGI alumni with Node.js experience.",
      "imageUrl": "https://res.cloudinary.com/demo/image/upload/posts/10.jpg",
      "createdAt": "2026-11-28T12:00:00.000Z",
      "updatedAt": "2026-11-28T12:00:00.000Z",
      "createdById": 42,
      "createdBy": {
        "id": 42,
        "name": "Aarav Sharma",
        "role": "ALUMNI",
        "bio": "Software Engineer @ TechCorp",
        "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg",
        "createdAt": "2026-10-01T10:00:00.000Z"
      },
      "_count": {
        "comments": 4,
        "likes": 19
      },
      "isLiked": true,
      "comments": []
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1,
  "hasMore": false
}
```

---

### `GET /api/posts/:id`
Fetch a single post by ID.

- **Auth:** Required
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "id": 10,
  "title": "Hiring: Backend Engineers at Acme",
  "content": "We are looking for BFGI alumni with Node.js experience.",
  "imageUrl": "https://res.cloudinary.com/demo/image/upload/posts/10.jpg",
  "createdAt": "2026-11-28T12:00:00.000Z",
  "updatedAt": "2026-11-28T12:00:00.000Z",
  "createdById": 42,
  "createdBy": {
    "id": 42,
    "name": "Aarav Sharma",
    "role": "ALUMNI",
    "bio": "Software Engineer @ TechCorp",
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg",
    "createdAt": "2026-10-01T10:00:00.000Z"
  },
  "_count": {
    "likes": 19
  },
  "isLiked": true,
  "comments": []
}
```

---

### `POST /api/posts`
Create a new post. Supports `tags` array (appended as formatted `#tag` spans) and base64 `imageUrl` (uploaded to Cloudinary).

- **Auth:** Required
- **Request Body:**
```json
{
  "title": "Campus Placement Tips 2026",
  "content": "Focus on DSA, system design, and clear communication.",
  "imageUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
  "tags": ["placements", "career"]
}
```
- **Demo Response (`201 Created`):**
```json
{
  "id": 11,
  "title": "Campus Placement Tips 2026",
  "content": "Focus on DSA, system design, and clear communication.\n\n<div class=\"mt-4 flex gap-2\"><span class=\"text-[#3b49df] bg-[#3b49df]/10 px-2 py-0.5 rounded font-mono font-medium\">#placements</span> <span class=\"text-[#3b49df] bg-[#3b49df]/10 px-2 py-0.5 rounded font-mono font-medium\">#career</span></div>",
  "imageUrl": "https://res.cloudinary.com/demo/image/upload/posts/11.jpg",
  "createdById": 42,
  "createdAt": "2026-12-01T10:00:00.000Z",
  "updatedAt": "2026-12-01T10:00:00.000Z",
  "createdBy": {
    "id": 42,
    "name": "Aarav Sharma",
    "role": "ALUMNI",
    "bio": "Software Engineer @ TechCorp",
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg",
    "createdAt": "2026-10-01T10:00:00.000Z"
  },
  "comments": [],
  "isLiked": false
}
```

---

### `POST /api/posts/upload`
Upload an image (base64 or URL) to Cloudinary (`editor_images` folder) for use in rich-text post editors.

- **Auth:** Required
- **Request Body:**
```json
{
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
}
```
- **Demo Response (`200 OK`):**
```json
{
  "url": "https://res.cloudinary.com/demo/image/upload/v1700000000/editor_images/abc123.jpg"
}
```

---

### `DELETE /api/posts/:id`
Delete a post (only the post's author can delete it).

- **Auth:** Required
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Post deleted successfully"
}
```

---

### `POST /api/posts/:id/like`
Toggle like/unlike on a post.

- **Auth:** Required
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`201 Created` when liked / `200 OK` when unliked):**
```json
{
  "message": "Post liked"
}
```

---

### `GET /api/posts/:id/comments`
Get paginated top-level comments (`parentId: null`) for a post.

- **Auth:** Required
- **Path Parameters:** `id` (`integer` — post ID)
- **Query Parameters:** `page` (default `1`), `limit` (default `5`)
- **Demo Response (`200 OK`):**
```json
{
  "comments": [
    {
      "id": 101,
      "content": "Very helpful, thank you!",
      "postId": 10,
      "authorId": 45,
      "parentId": null,
      "createdAt": "2026-11-28T13:00:00.000Z",
      "updatedAt": "2026-11-28T13:00:00.000Z",
      "author": {
        "id": 45,
        "name": "Priya Verma",
        "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/45.jpg"
      },
      "_count": {
        "likes": 3,
        "replies": 1
      },
      "isLiked": false,
      "replyCount": 1
    }
  ],
  "page": 1,
  "limit": 5,
  "total": 1,
  "hasMore": false
}
```

---

### `POST /api/posts/:id/comments`
Create a top-level comment or a nested reply (when `parentId` is provided).

- **Auth:** Required
- **Path Parameters:** `id` (`integer` — post ID)
- **Request Body:**
```json
{
  "content": "Great insights!",
  "parentId": null
}
```
- **Demo Response (`201 Created`):**
```json
{
  "id": 102,
  "content": "Great insights!",
  "postId": 10,
  "authorId": 42,
  "parentId": null,
  "createdAt": "2026-12-01T10:15:00.000Z",
  "updatedAt": "2026-12-01T10:15:00.000Z",
  "author": {
    "id": 42,
    "name": "Aarav Sharma",
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg"
  }
}
```

---

### `GET /api/posts/comments/:commentId/replies`
Get paginated replies for a specific comment.

- **Auth:** Required
- **Path Parameters:** `commentId` (`integer`)
- **Query Parameters:** `page` (default `1`), `limit` (default `5`)
- **Demo Response (`200 OK`):**
```json
{
  "replies": [
    {
      "id": 103,
      "content": "Glad it helped!",
      "postId": 10,
      "authorId": 42,
      "parentId": 101,
      "createdAt": "2026-11-28T13:10:00.000Z",
      "updatedAt": "2026-11-28T13:10:00.000Z",
      "author": {
        "id": 42,
        "name": "Aarav Sharma",
        "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg"
      },
      "_count": {
        "likes": 1,
        "replies": 0
      },
      "isLiked": false,
      "replyCount": 0
    }
  ],
  "page": 1,
  "limit": 5,
  "total": 1,
  "hasMore": false
}
```

---

### `POST /api/posts/comments/:commentId/like`
Toggle like/unlike on a comment.

- **Auth:** Required
- **Path Parameters:** `commentId` (`integer`)
- **Demo Response (`201 Created` when liked / `200 OK` when unliked):**
```json
{
  "message": "Comment liked"
}
```

---

### `DELETE /api/posts/comments/:commentId`
Delete a comment (allowed for the comment author or the parent post's author).

- **Auth:** Required
- **Path Parameters:** `commentId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Comment deleted successfully"
}
```

---

## 10. Events & Registrations (`/api/events`)

### `GET /api/events/all-events/:limit/:offset`
*(Alias: `GET /api/events/all/:limit/:offset`)*  
Fetch paginated events with optional time filter and search.

- **Auth:** Public
- **Path Parameters:**
  - `limit` (`integer`, default `8`)
  - `offset` (`integer`, default `0`)
- **Query Parameters:**
  - `filter`: `'upcoming'` (`startDate >= now`) | `'past'` (`startDate < now`)
  - `search` or `q`: Search string across `name`, `place`, `organizedBy`, `description`

- **Demo Response (`200 OK`):**
```json
{
  "events": [
    {
      "id": 5,
      "name": "Annual Alumni Meet 2026",
      "description": "Reconnect with batchmates and faculty at BFGI campus.",
      "organizedBy": "BFGI Alumni Cell",
      "place": "Main Auditorium, BFGI",
      "imageUrl": "https://res.cloudinary.com/demo/image/upload/events/5.jpg",
      "eventType": "OFFLINE",
      "visibility": "GLOBAL",
      "startDate": "2026-12-20T09:00:00.000Z",
      "endDate": "2026-12-20T17:00:00.000Z",
      "registrationLimit": 200,
      "startRegistrationsNow": true,
      "createdById": 1,
      "createdAt": "2026-11-01T10:00:00.000Z",
      "updatedAt": "2026-11-01T10:00:00.000Z",
      "_count": {
        "registrations": 85
      },
      "verifiedRegistrationsCount": 82
    }
  ],
  "total": 1
}
```

---

### `GET /api/events/:id`
Get full details of a single event.

- **Auth:** Public
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "event": {
    "id": 5,
    "name": "Annual Alumni Meet 2026",
    "description": "Reconnect with batchmates and faculty at BFGI campus.",
    "organizedBy": "BFGI Alumni Cell",
    "place": "Main Auditorium, BFGI",
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/events/5.jpg",
    "eventType": "OFFLINE",
    "visibility": "GLOBAL",
    "startDate": "2026-12-20T09:00:00.000Z",
    "endDate": "2026-12-20T17:00:00.000Z",
    "registrationLimit": 200,
    "startRegistrationsNow": true,
    "createdById": 1,
    "createdAt": "2026-11-01T10:00:00.000Z",
    "updatedAt": "2026-11-01T10:00:00.000Z",
    "_count": {
      "registrations": 85
    },
    "verifiedRegistrationsCount": 82
  }
}
```

---

### `POST /api/events/create`
Create a new event.

- **Auth:** Admin Required (`adminMiddleware` — `ADMIN` or `SUPER_ADMIN`)
- **Request Body:**
```json
{
  "name": "Tech Talk: AI in 2027",
  "description": "Live webinar with BFGI alumni.",
  "organizedBy": "School of Engineering",
  "place": "Zoom / Online",
  "eventType": "ONLINE",
  "visibility": "GLOBAL",
  "startDate": "2026-12-25T11:00:00.000Z",
  "endDate": "2026-12-25T13:00:00.000Z",
  "registrationLimit": 500,
  "startRegistrationsNow": true,
  "imageUrl": "data:image/png;base64,iVBORw0KGgo..."
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "Event created successfully",
  "event": {
    "id": 6,
    "name": "Tech Talk: AI in 2027",
    "description": "Live webinar with BFGI alumni.",
    "organizedBy": "School of Engineering",
    "place": "Zoom / Online",
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/events/6.jpg",
    "eventType": "ONLINE",
    "visibility": "GLOBAL",
    "startDate": "2026-12-25T11:00:00.000Z",
    "endDate": "2026-12-25T13:00:00.000Z",
    "registrationLimit": 500,
    "startRegistrationsNow": true,
    "createdById": 2,
    "createdAt": "2026-12-01T10:30:00.000Z",
    "updatedAt": "2026-12-01T10:30:00.000Z"
  }
}
```

---

### `PATCH /api/events/update/:id`
Update an existing event (allowed for creator or a higher-ranked admin role).

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — event ID)
- **Request Body:** Any subset of `createEvent` fields.
- **Demo Response (`200 OK`):**
```json
{
  "message": "Event updated successfully",
  "event": {
    "id": 6,
    "name": "Tech Talk: AI in 2027 (Updated)",
    "registrationLimit": 600
  }
}
```

---

### `DELETE /api/events/delete/:id`
Delete an event (allowed for creator or a higher-ranked admin role).

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — event ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Event deleted successfully"
}
```

---

### `POST /api/events/register/:id`
Register the authenticated user for an event. Enforces `registrationLimit` and prevents duplicate registrations.

- **Auth:** Required (`authMiddleware()`)
- **Path Parameters:** `id` (`integer` — event ID)
- **Request Body:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav.sharma@bfgi.edu.in",
  "countryCode": "+91",
  "contactNo": "9876543210",
  "companyOrCollege": "TechCorp",
  "graduationYear": "2024",
  "linkedInUrl": "https://linkedin.com/in/aarav"
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "Successfully registered for the event",
  "registration": {
    "id": 301,
    "eventId": 5,
    "userId": 42,
    "name": "Aarav Sharma",
    "email": "aarav.sharma@bfgi.edu.in",
    "countryCode": "+91",
    "contactNo": "9876543210",
    "companyOrCollege": "TechCorp",
    "graduationYear": "2024",
    "linkedInUrl": "https://linkedin.com/in/aarav",
    "createdAt": "2026-12-01T11:00:00.000Z",
    "updatedAt": "2026-12-01T11:00:00.000Z"
  }
}
```

---

### `GET /api/events/registrations/:id/:limit/:offset`
Fetch paginated verified-user registrations for an event.

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (event ID), `limit` (default `10`), `offset` (default `0`)
- **Query Parameters:** `search` or `q` (matches `name`, `email`, `companyOrCollege`, `contactNo`)
- **Demo Response (`200 OK`):**
```json
{
  "registrations": [
    {
      "id": 301,
      "eventId": 5,
      "userId": 42,
      "name": "Aarav Sharma",
      "email": "aarav.sharma@bfgi.edu.in",
      "countryCode": "+91",
      "contactNo": "9876543210",
      "companyOrCollege": "TechCorp",
      "graduationYear": "2024",
      "linkedInUrl": "https://linkedin.com/in/aarav",
      "createdAt": "2026-12-01T11:00:00.000Z",
      "user": {
        "id": 42,
        "name": "Aarav Sharma",
        "email": "aarav.sharma@bfgi.edu.in",
        "role": "ALUMNI",
        "isVerified": true
      }
    }
  ],
  "total": 1,
  "event": {
    "id": 5,
    "name": "Annual Alumni Meet 2026",
    "registrationLimit": 200,
    "startRegistrationsNow": true,
    "eventType": "OFFLINE",
    "visibility": "GLOBAL"
  }
}
```

---

### `DELETE /api/events/registrations/:id`
Remove/unregister a specific registration record by registration ID.

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — registration ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "User unregistered successfully"
}
```

---

## 11. Gallery & Albums (`/api/gallery`)

### `GET /api/gallery/all/:limit/:offset`
Get paginated gallery albums with image counts and linked events.

- **Auth:** Public
- **Path Parameters:** `limit` (default `6`), `offset` (default `0`)
- **Query Parameters:** `search` (matches `name`, `category`, `description`)
- **Demo Response (`200 OK`):**
```json
{
  "albums": [
    {
      "id": 1,
      "name": "Convocation 2026",
      "description": "Highlights from the annual convocation ceremony.",
      "category": "Events",
      "coverImageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/covers/1.jpg",
      "createdAt": "2026-10-10T10:00:00.000Z",
      "updatedAt": "2026-10-10T10:00:00.000Z",
      "_count": {
        "images": 24
      },
      "events": [
        {
          "id": 5,
          "name": "Annual Alumni Meet 2026",
          "startDate": "2026-12-20T09:00:00.000Z",
          "place": "Main Auditorium, BFGI",
          "imageUrl": "https://res.cloudinary.com/demo/image/upload/events/5.jpg"
        }
      ]
    }
  ],
  "total": 1
}
```

---

### `GET /api/gallery/:id`
Get full details of an album including all its images and linked events.

- **Auth:** Public
- **Path Parameters:** `id` (`integer` — album ID)
- **Demo Response (`200 OK`):**
```json
{
  "album": {
    "id": 1,
    "name": "Convocation 2026",
    "description": "Highlights from the annual convocation ceremony.",
    "category": "Events",
    "coverImageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/covers/1.jpg",
    "createdAt": "2026-10-10T10:00:00.000Z",
    "updatedAt": "2026-10-10T10:00:00.000Z",
    "images": [
      {
        "id": 12,
        "albumId": 1,
        "imageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/albums/1/img1.jpg",
        "publicId": "educlinic/gallery/albums/1/img1",
        "createdAt": "2026-10-10T10:05:00.000Z"
      }
    ],
    "events": [],
    "_count": {
      "images": 1
    }
  }
}
```

---

### `POST /api/gallery/create`
Create a new gallery album.

- **Auth:** Admin Required (`adminMiddleware`)
- **Request Body:**
```json
{
  "name": "Campus Spring Fest",
  "description": "Cultural performances and campus life.",
  "category": "Campus Life",
  "coverImageUrl": "data:image/jpeg;base64,/9j/4AAQ...",
  "eventIds": [5]
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "Album created successfully",
  "album": {
    "id": 2,
    "name": "Campus Spring Fest",
    "description": "Cultural performances and campus life.",
    "category": "Campus Life",
    "coverImageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/covers/2.jpg",
    "createdAt": "2026-12-01T11:20:00.000Z",
    "updatedAt": "2026-12-01T11:20:00.000Z",
    "_count": { "images": 0 },
    "events": []
  }
}
```

---

### `PATCH /api/gallery/update/:id`
Update an album's metadata, cover image, or linked events.

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — album ID)
- **Request Body:**
```json
{
  "name": "Campus Spring Fest 2026",
  "description": "Updated description",
  "category": "Campus Life",
  "eventIds": [5, 6]
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "Album updated successfully",
  "album": {
    "id": 2,
    "name": "Campus Spring Fest 2026",
    "description": "Updated description",
    "category": "Campus Life",
    "coverImageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/covers/2.jpg",
    "_count": { "images": 0 },
    "events": []
  }
}
```

---

### `DELETE /api/gallery/delete/:id`
Delete an album and remove all its images from Cloudinary.

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — album ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Album deleted successfully"
}
```

---

### `POST /api/gallery/:id/image`
Add a single image (base64 data URI or URL) to an album.

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — album ID)
- **Request Body:**
```json
{
  "image": "data:image/jpeg;base64,/9j/4AAQ..."
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "Image added successfully",
  "image": {
    "id": 15,
    "albumId": 2,
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/albums/2/xyz.jpg",
    "publicId": "educlinic/gallery/albums/2/xyz",
    "createdAt": "2026-12-01T11:30:00.000Z"
  }
}
```

---

### `POST /api/gallery/:id/images`
Add multiple images (up to **10** per batch) to an album.

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — album ID)
- **Request Body:**
```json
{
  "images": [
    "data:image/jpeg;base64,/9j/4AAQ...",
    "https://example.com/photo2.jpg"
  ]
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "2 image(s) added successfully",
  "images": [
    {
      "id": 16,
      "albumId": 2,
      "imageUrl": "https://res.cloudinary.com/demo/image/upload/educlinic/gallery/albums/2/img1.jpg",
      "publicId": "educlinic/gallery/albums/2/img1",
      "createdAt": "2026-12-01T11:32:00.000Z"
    },
    {
      "id": 17,
      "albumId": 2,
      "imageUrl": "https://example.com/photo2.jpg",
      "publicId": null,
      "createdAt": "2026-12-01T11:32:00.000Z"
    }
  ]
}
```

---

### `DELETE /api/gallery/image/:imageId`
Delete a single gallery image (and destroy it in Cloudinary if `publicId` exists).

- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `imageId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Image deleted successfully"
}
```

---

### `DELETE /api/gallery/images/bulk`
Bulk-delete multiple gallery images by ID.

- **Auth:** Admin Required (`adminMiddleware`)
- **Request Body:**
```json
{
  "imageIds": [15, 16, 17]
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "3 image(s) deleted successfully"
}
```

---

## 12. Chat (`/api/chat`)

All endpoints in this section require `authMiddleware()`.

### `GET /api/chat/conversations`
List all active conversations for the current user, sorted by latest message, including unread counts and block flags.

- **Auth:** Required
- **Demo Response (`200 OK`):**
```json
{
  "conversations": [
    {
      "id": 45,
      "participant": {
        "id": 45,
        "name": "Priya Verma",
        "email": "priya.verma@bfgi.edu.in",
        "role": "ALUMNI",
        "schoolCategory": "School_of_Computer_Applications",
        "avatarUrl": "https://res.cloudinary.com/demo/image/upload/c_fill,g_face,w_160,h_160,q_auto,f_auto/avatars/45.jpg",
        "isDeveloper": false,
        "isVerified": true
      },
      "lastMessage": {
        "id": 512,
        "senderId": 45,
        "receiverId": 42,
        "content": "Hey, are you attending the alumni meet?",
        "isRead": false,
        "isEdited": false,
        "createdAt": "2026-12-01T12:00:00.000Z"
      },
      "unreadCount": 2,
      "blockedByMe": false,
      "hasBlockedMe": false
    }
  ]
}
```

---

### `GET /api/chat/messages/:partnerId`
Fetch cursor-paginated message history with a specific user. Automatically marks unread messages from `partnerId` as read.

- **Auth:** Required
- **Path Parameters:** `partnerId` (`integer`)
- **Query Parameters:**
  - `cursor` (`integer`, optional — message ID for pagination)
  - `limit` (`integer`, default `30`)
- **Demo Response (`200 OK`):**
```json
{
  "messages": [
    {
      "id": 512,
      "senderId": 45,
      "receiverId": 42,
      "content": "Hey, are you attending the alumni meet?",
      "isRead": true,
      "isEdited": false,
      "createdAt": "2026-12-01T12:00:00.000Z",
      "sender": {
        "id": 45,
        "name": "Priya Verma",
        "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/45.jpg"
      },
      "receiver": {
        "id": 42,
        "name": "Aarav Sharma",
        "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg"
      }
    }
  ],
  "nextCursor": 482
}
```

---

### `POST /api/chat/send`
Send a message via HTTP. Rejects with `403` if either user has blocked the other. Emits `receive_message` via Socket.IO to both users.

- **Auth:** Required
- **Request Body:**
```json
{
  "receiverId": 45,
  "content": "Yes! See you at the auditorium."
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": {
    "id": 513,
    "senderId": 42,
    "receiverId": 45,
    "content": "Yes! See you at the auditorium.",
    "isRead": false,
    "isEdited": false,
    "createdAt": "2026-12-01T12:05:00.000Z",
    "sender": {
      "id": 42,
      "name": "Aarav Sharma",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg"
    },
    "receiver": {
      "id": 45,
      "name": "Priya Verma",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/45.jpg"
    }
  }
}
```

---

### `POST /api/chat/read/:partnerId`
Mark all unread messages from `partnerId` to the current user as read.

- **Auth:** Required
- **Path Parameters:** `partnerId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "success": true
}
```

---

### `PUT /api/chat/messages/:messageId`
Edit a message sent by the current user. Emits `message_edited` via Socket.IO.

- **Auth:** Required
- **Path Parameters:** `messageId` (`integer`)
- **Request Body:**
```json
{
  "content": "Yes! See you at the main auditorium at 10 AM."
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": {
    "id": 513,
    "senderId": 42,
    "receiverId": 45,
    "content": "Yes! See you at the main auditorium at 10 AM.",
    "isRead": false,
    "isEdited": true,
    "createdAt": "2026-12-01T12:05:00.000Z",
    "sender": {
      "id": 42,
      "name": "Aarav Sharma",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg"
    },
    "receiver": {
      "id": 45,
      "name": "Priya Verma",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/45.jpg"
    }
  }
}
```

---

### `DELETE /api/chat/messages/:messageId`
Delete a message sent by the current user. Emits `message_deleted` via Socket.IO.

- **Auth:** Required
- **Path Parameters:** `messageId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "success": true,
  "messageId": 513
}
```

---

### `POST /api/chat/clear/:partnerId`
Clear chat history with a partner for the current user only (sets `clearedAt` timestamp). Emits `chat_cleared` via Socket.IO.

- **Auth:** Required
- **Path Parameters:** `partnerId` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "success": true
}
```

---

## 13. Real-Time Socket.IO Events

The Socket.IO server runs on the same HTTP server (`transports: ['websocket', 'polling']`).

### Handshake Authentication
Pass `sessionId` via:
- `socket.handshake.auth.sessionId` (or `socket.handshake.auth.token`), **or**
- `sessionId` HTTP cookie.

Upon connection, the user automatically joins room `user:<userId>`.

### Client → Server Events

| Event | Payload | Description |
| :--- | :--- | :--- |
| `send_message` | `{ "receiverId": 45, "content": "Hello!", "tempId": 99123 }` | Queues DB persistence via BullMQ and broadcasts `receive_message` via Kafka / Socket.IO |
| `typing` | `{ "receiverId": 45 }` | Notifies recipient that sender is typing |
| `stop_typing` | `{ "receiverId": 45 }` | Notifies recipient that sender stopped typing |

### Server → Client Events

| Event | Payload | Trigger |
| :--- | :--- | :--- |
| `receive_message` | `{ id, senderId, receiverId, content, isRead, isEdited?, createdAt, sender, receiver, tempId? }` | New message via socket or `POST /api/chat/send` |
| `message_edited` | `{ id, senderId, receiverId, content, isRead, isEdited: true, createdAt, sender, receiver }` | `PUT /api/chat/messages/:messageId` |
| `message_deleted` | `{ messageId, receiverId, senderId }` | `DELETE /api/chat/messages/:messageId` |
| `chat_cleared` | `{ partnerId }` | `POST /api/chat/clear/:partnerId` |
| `user_typing` | `{ senderId }` | Client emits `typing` |
| `user_stop_typing` | `{ senderId }` | Client emits `stop_typing` |
| `follow_updated` | `{ followerId, followingId, isFollowing }` | `POST /api/follow` or `DELETE /api/follow` |
| `error_message` | `{ message }` | Socket validation/block/recipient error |

---

## 14. AI Assistant (`/api/ai`)

### `POST /api/ai/ask`
Query the BFGI / Educlinic AI Assistant. Answers questions related to BFGI and portal navigation (refuses unrelated topics).

- **Auth:** Public
- **Request Body:**
```json
{
  "message": "Where can I find upcoming college events?"
}
```
- **Demo Response (`200 OK`):**
```json
{
  "reply": "You can view all upcoming and past college events on the Events page: [Click Here](/events)."
}
```

---

## 15. Admin Portal (`/api/admin-portal`)

### 15.1 Admin Auth & Self Profile

#### `POST /api/admin-portal/login`
Authenticate an `ADMIN` or `SUPER_ADMIN` and issue a 24-hour JWT (`token` cookie + JSON body).

- **Auth:** Public
- **Request Body:**
```json
{
  "email": "admin@bfgi.edu.in",
  "password": "AdminPassword123!"
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Super Admin",
    "email": "admin@bfgi.edu.in",
    "role": "SUPER_ADMIN",
    "schoolCategory": null,
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/1.jpg"
  }
}
```

#### `GET /api/admin-portal/logout`
Clear `token` and `sessionId` cookies and delete Redis session if present.
- **Auth:** Public
- **Demo Response (`200 OK`):**
```json
{
  "message": "User logged out successfully"
}
```

#### `GET /api/admin-portal/profile`
Get the authenticated admin's profile.
- **Auth:** Admin Required (`adminMiddleware`)
- **Demo Response (`200 OK`):**
```json
{
  "user": {
    "id": 1,
    "name": "Super Admin",
    "email": "admin@bfgi.edu.in",
    "role": "SUPER_ADMIN",
    "schoolCategory": null,
    "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/1.jpg",
    "bio": "Portal Administrator",
    "gender": "Male",
    "socialLink": null,
    "isVerified": true,
    "createdAt": "2026-07-01T09:00:00.000Z",
    "updatedAt": "2026-11-15T10:00:00.000Z"
  }
}
```

#### `PUT /api/admin-portal/profile`
Update the authenticated admin's own profile.
- **Auth:** Admin Required (`adminMiddleware`)
- **Request Body:**
```json
{
  "name": "Super Admin",
  "email": "admin@bfgi.edu.in",
  "bio": "Head of Alumni Relations",
  "gender": "Male",
  "socialLink": "https://linkedin.com/in/admin",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "Profile updated successfully",
  "user": {
    "id": 1,
    "name": "Super Admin",
    "email": "admin@bfgi.edu.in",
    "role": "SUPER_ADMIN",
    "schoolCategory": null,
    "avatarUrl": "https://example.com/avatar.jpg",
    "bio": "Head of Alumni Relations",
    "gender": "Male",
    "socialLink": "https://linkedin.com/in/admin",
    "isVerified": true,
    "createdAt": "2026-07-01T09:00:00.000Z",
    "updatedAt": "2026-12-01T12:15:00.000Z"
  }
}
```

#### `PUT /api/admin-portal/change-password`
Change the authenticated admin's password.
- **Auth:** Admin Required (`adminMiddleware`)
- **Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewStrongPassword456!"
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "Password updated successfully"
}
```

#### `POST /api/admin-portal/upload`
Upload an image to Cloudinary (`admin_avatars` folder).
- **Auth:** Admin Required (`adminMiddleware`)
- **Request Body:**
```json
{
  "image": "data:image/png;base64,iVBORw0KGgo..."
}
```
- **Demo Response (`200 OK`):**
```json
{
  "url": "https://res.cloudinary.com/demo/image/upload/admin_avatars/abc.png"
}
```

---

### 15.2 Admin Management (`SUPER_ADMIN` Only)

#### `GET /api/admin-portal/admins`
List paginated `ADMIN` and `SUPER_ADMIN` accounts.
- **Auth:** `SUPER_ADMIN` only (`403` for `ADMIN`)
- **Query Parameters:** `page` (default `1`), `limit` (default `8`), `search`, `school` / `schoolCategory` (`ALL`, `UNASSIGNED`, or `SchoolCategory`)
- **Demo Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": 3,
      "name": "Engineering Coordinator",
      "email": "eng.admin@bfgi.edu.in",
      "role": "ADMIN",
      "schoolCategory": "School_of_Engineering",
      "avatarUrl": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
      "phoneNumber": null,
      "course": null,
      "batchFrom": null,
      "batchTo": null,
      "bio": null,
      "gender": null,
      "socialLink": null,
      "isVerified": true,
      "createdAt": "2026-08-01T10:00:00.000Z",
      "updatedAt": "2026-08-01T10:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

#### `POST /api/admin-portal/admins`
Create a new `ADMIN` or `SUPER_ADMIN` account (pre-verified).
- **Auth:** `SUPER_ADMIN` only
- **Request Body:**
```json
{
  "name": "Law Coordinator",
  "email": "law.admin@bfgi.edu.in",
  "password": "AdminPassword123!",
  "role": "ADMIN",
  "schoolCategory": "School_of_Law",
  "bio": "Department Coordinator"
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "Admin created successfully",
  "user": {
    "id": 4,
    "name": "Law Coordinator",
    "email": "law.admin@bfgi.edu.in",
    "role": "ADMIN",
    "schoolCategory": "School_of_Law",
    "avatarUrl": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
    "bio": "Department Coordinator",
    "gender": null,
    "socialLink": null,
    "isVerified": true,
    "createdAt": "2026-12-01T12:20:00.000Z",
    "updatedAt": "2026-12-01T12:20:00.000Z"
  }
}
```

#### `PUT /api/admin-portal/admins/:id`
Update an admin account.
- **Auth:** `SUPER_ADMIN` only
- **Path Parameters:** `id` (`integer`)
- **Request Body:** Any subset of `{ name, email, password, role, schoolCategory, avatarUrl, bio, gender, socialLink, isVerified }`.
- **Demo Response (`200 OK`):**
```json
{
  "message": "Admin updated successfully",
  "user": {
    "id": 4,
    "name": "Law Coordinator Updated",
    "email": "law.admin@bfgi.edu.in",
    "role": "ADMIN",
    "schoolCategory": "School_of_Law",
    "isVerified": true
  }
}
```

#### `DELETE /api/admin-portal/admins/:id`
Delete an admin account (cannot delete your own account).
- **Auth:** `SUPER_ADMIN` only
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Admin deleted successfully"
}
```

---

### 15.3 Alumni & Students Management

#### `GET /api/admin-portal/alumni-students`
List verified `USER` (students) and `ALUMNI` accounts. School-scoped for `ADMIN` users.
- **Auth:** Admin Required (`adminMiddleware`)
- **Query Parameters:** `page` (default `1`), `limit` (default `8`), `search`, `role` (`ALL`, `USER`, `ALUMNI`), `school` / `schoolCategory` (`ALL`, `UNASSIGNED`, or `SchoolCategory` — `SUPER_ADMIN` only)
- **Demo Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": 42,
      "name": "Aarav Sharma",
      "email": "aarav.sharma@bfgi.edu.in",
      "role": "ALUMNI",
      "schoolCategory": "School_of_Engineering",
      "avatarUrl": "https://res.cloudinary.com/demo/image/upload/avatars/42.jpg",
      "idCardUrl": "https://res.cloudinary.com/demo/image/upload/id_cards/42.jpg",
      "degreeUrl": null,
      "phoneNumber": "9876543210",
      "course": "B.Tech CSE",
      "batchFrom": "2020",
      "batchTo": "2024",
      "bio": "Software Engineer @ TechCorp",
      "gender": "Male",
      "socialLink": "https://linkedin.com/in/aarav",
      "isVerified": true,
      "isDeveloper": false,
      "developerTitle": null,
      "createdAt": "2026-10-01T10:00:00.000Z",
      "updatedAt": "2026-10-01T10:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

#### `POST /api/admin-portal/alumni-students`
Create a pre-verified Student (`USER`) or Alumni (`ALUMNI`) account.
- **Auth:** Admin Required (`adminMiddleware`)
- **Request Body:**
```json
{
  "name": "Rohan Mehta",
  "email": "rohan.mehta@bfgi.edu.in",
  "password": "Password123!",
  "role": "USER",
  "schoolCategory": "School_of_Engineering",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "User created successfully",
  "user": {
    "id": 50,
    "name": "Rohan Mehta",
    "email": "rohan.mehta@bfgi.edu.in",
    "role": "USER",
    "schoolCategory": "School_of_Engineering",
    "avatarUrl": "https://example.com/avatar.jpg",
    "isVerified": true,
    "createdAt": "2026-12-01T12:30:00.000Z"
  }
}
```

#### `PUT /api/admin-portal/alumni-students/:id`
Update a Student or Alumni account. School-scoped for `ADMIN` users; cannot modify admin accounts.
- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer`)
- **Request Body:** Any subset of `{ name, email, password, role, schoolCategory, avatarUrl, idCardUrl, degreeUrl, bio, gender, socialLink, isVerified, isDeveloper, developerTitle }`.
- **Demo Response (`200 OK`):**
```json
{
  "message": "User updated successfully",
  "user": {
    "id": 50,
    "name": "Rohan Mehta",
    "email": "rohan.mehta@bfgi.edu.in",
    "role": "USER",
    "schoolCategory": "School_of_Engineering",
    "isVerified": true,
    "isDeveloper": true,
    "developerTitle": "Frontend Contributor"
  }
}
```

#### `DELETE /api/admin-portal/alumni-students/:id`
Delete a Student or Alumni account. School-scoped for `ADMIN` users; cannot delete admin accounts.
- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer`)
- **Demo Response (`200 OK`):**
```json
{
  "message": "User deleted successfully"
}
```

---

### 15.4 Pending Registration Requests

#### `GET /api/admin-portal/pending-requests`
List unverified (`isVerified: false`) Student & Alumni registration requests. School-scoped for `ADMIN` users.
- **Auth:** Admin Required (`adminMiddleware`)
- **Query Parameters:** `page` (default `1`), `limit` (default `8`), `search`, `role` (`ALL`, `USER`, `ALUMNI`), `school` / `schoolCategory`
- **Demo Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": 51,
      "name": "Simran Kaur",
      "email": "simran.kaur@bfgi.edu.in",
      "role": "USER",
      "schoolCategory": "School_of_Sciences",
      "avatarUrl": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
      "idCardUrl": "https://res.cloudinary.com/demo/image/upload/id_cards/51.jpg",
      "degreeUrl": null,
      "phoneNumber": "9812345678",
      "course": "B.Sc Physics",
      "batchFrom": "2023",
      "batchTo": "2026",
      "createdAt": "2026-12-01T09:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

#### `PUT /api/admin-portal/pending-requests/:id/approve`
Approve a pending registration request (`isVerified: true`).
- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — user ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Registration request approved",
  "user": {
    "id": 51,
    "name": "Simran Kaur",
    "email": "simran.kaur@bfgi.edu.in",
    "role": "USER",
    "schoolCategory": "School_of_Sciences",
    "isVerified": true
  }
}
```

#### `DELETE /api/admin-portal/pending-requests/:id/decline`
Decline and permanently delete a pending registration request.
- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — user ID)
- **Demo Response (`200 OK`):**
```json
{
  "message": "Registration request declined"
}
```

---

### 15.5 Analytics

All analytics endpoints require `adminMiddleware`.

#### `GET /api/admin-portal/analytics/overview`
Get verified user counts by role.
- **Demo Response (`200 OK`):**
```json
{
  "users": 420,
  "alumni": 890,
  "admins": 12,
  "total": 1322
}
```

#### `GET /api/admin-portal/analytics/school/:role`
Get verified user distribution across all schools for a given role (`USER`, `ALUMNI`, or `ADMIN`).
- **Path Parameters:** `role` (`string`)
- **Demo Response (`200 OK`):**
```json
[
  { "name": "School of Engineering", "value": 310 },
  { "name": "School of Sciences", "value": 95 },
  { "name": "School of Agriculture", "value": 40 },
  { "name": "Not Specified", "value": 5 }
]
```

#### `GET /api/admin-portal/analytics/recent-events`
Get the 3 most recently created events.
- **Demo Response (`200 OK`):**
```json
[
  {
    "id": 6,
    "name": "Tech Talk: AI in 2027",
    "eventType": "ONLINE",
    "startDate": "2026-12-25T11:00:00.000Z",
    "endDate": "2026-12-25T13:00:00.000Z",
    "organizedBy": "School of Engineering"
  }
]
```

#### `GET /api/admin-portal/analytics/community`
Get community post and comment statistics.
- **Demo Response (`200 OK`):**
```json
{
  "totalPosts": 154,
  "postsThisMonth": 18,
  "studentPosts": 62,
  "alumniPosts": 85,
  "commentsThisMonth": 47
}
```

#### `GET /api/admin-portal/analytics/help-tickets`
Get the 2 latest help tickets and total ticket count.
- **Demo Response (`200 OK`):**
```json
{
  "latestTickets": [
    {
      "id": 12,
      "name": "Karan Singh",
      "email": "karan@example.com",
      "phone": "9876543210",
      "title": "Contact Request from Karan Singh",
      "description": "Unable to upload my degree certificate.",
      "status": "OPEN",
      "priority": "MEDIUM",
      "createdById": null,
      "createdAt": "2026-12-01T08:00:00.000Z",
      "updatedAt": "2026-12-01T08:00:00.000Z",
      "createdBy": null
    }
  ],
  "totalCount": 12
}
```

#### `GET /api/admin-portal/analytics/user-registrations`
Get verified user breakdown by role and a 6-month registration trend.
- **Demo Response (`200 OK`):**
```json
{
  "totalVerifiedUsers": 1324,
  "roleStats": [
    { "role": "USER", "total": 420 },
    { "role": "ALUMNI", "total": 890 },
    { "role": "ADMIN", "total": 12 },
    { "role": "SUPER_ADMIN", "total": 2 }
  ],
  "monthlyTrend": [
    { "month": "Jul 26", "count": 110 },
    { "month": "Aug 26", "count": 145 },
    { "month": "Sep 26", "count": 210 },
    { "month": "Oct 26", "count": 195 },
    { "month": "Nov 26", "count": 230 },
    { "month": "Dec 26", "count": 42 }
  ]
}
```

---

### 15.6 Help Tickets

#### `POST /api/admin-portal/help-tickets`
Submit a public contact/help ticket (`message` max 500 characters).
- **Auth:** Public
- **Request Body:**
```json
{
  "name": "Karan Singh",
  "email": "karan@example.com",
  "phone": "9876543210",
  "message": "Unable to upload my degree certificate."
}
```
- **Demo Response (`201 Created`):**
```json
{
  "message": "Ticket created successfully",
  "ticket": {
    "id": 12,
    "name": "Karan Singh",
    "email": "karan@example.com",
    "phone": "9876543210",
    "title": "Contact Request from Karan Singh",
    "description": "Unable to upload my degree certificate.",
    "status": "OPEN",
    "priority": "MEDIUM",
    "createdById": null,
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  }
}
```

#### `GET /api/admin-portal/help-tickets`
List paginated help tickets.
- **Auth:** Admin Required (`adminMiddleware`)
- **Query Parameters:** `page` (default `1`), `limit` (default `5`), `search`
- **Demo Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": 12,
      "name": "Karan Singh",
      "email": "karan@example.com",
      "phone": "9876543210",
      "title": "Contact Request from Karan Singh",
      "description": "Unable to upload my degree certificate.",
      "status": "OPEN",
      "priority": "MEDIUM",
      "createdById": null,
      "createdAt": "2026-12-01T08:00:00.000Z",
      "updatedAt": "2026-12-01T08:00:00.000Z",
      "createdBy": null
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 5,
  "totalPages": 1
}
```

#### `PATCH /api/admin-portal/help-tickets/:id/status`
*(Alias: `PUT /api/admin-portal/help-tickets/:id/status`)*  
Update a help ticket's `status` (`OPEN` | `RESOLVED`) and/or `priority` (`LOW` | `MEDIUM` | `HIGH`).
- **Auth:** Admin Required (`adminMiddleware`)
- **Path Parameters:** `id` (`integer` — ticket ID)
- **Request Body:**
```json
{
  "status": "RESOLVED",
  "priority": "HIGH"
}
```
- **Demo Response (`200 OK`):**
```json
{
  "message": "Ticket updated successfully",
  "ticket": {
    "id": 12,
    "name": "Karan Singh",
    "email": "karan@example.com",
    "phone": "9876543210",
    "title": "Contact Request from Karan Singh",
    "description": "Unable to upload my degree certificate.",
    "status": "RESOLVED",
    "priority": "HIGH",
    "createdById": null,
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T12:40:00.000Z"
  }
}
```
