# API Documentation

Complete API reference for the Kubernetes Operations Maturity Assessment Tool.

## Base URLs

- **Auth Service**: `http://localhost:3000`
- **Assessment Service**: `http://localhost:3003`
- **Results Service**: `http://localhost:3004`

## Authentication

Most endpoints require JWT authentication. Include the access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

Refresh tokens are stored in HTTP-only cookies and automatically sent with requests.

---

## Auth Service API

### POST /api/auth/register

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe",
  "organizationName": "Acme Corp",
  "jobTitle": "DevOps Engineer" // optional
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "organization_id": "uuid",
      "role": "user",
      "email_verified": true,
      "created_at": "2025-11-07T12:00:00Z"
    },
    "message": "Registration successful. You can now log in."
  }
}
```

**Errors:**
- `409`: Email already registered
- `400`: Validation error
- `429`: Too many registration attempts

---

### POST /api/auth/login

Log in to an existing account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "organizationId": "uuid",
      "role": "user"
    },
    "accessToken": "jwt_token_here"
  }
}
```

The refresh token is set in an HTTP-only cookie named `refreshToken`.

**Errors:**
- `401`: Invalid credentials
- `401`: Account is locked (too many failed attempts)
- `401`: Account is deactivated
- `401`: Email not verified (if email verification is required)
- `429`: Too many login attempts

---

### POST /api/auth/logout

Log out and revoke refresh token.

**Request Body:**
```json
{
  "userId": "uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### POST /api/auth/password-reset/request

Request a password reset token.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "If an account exists with this email, a password reset link has been sent."
}
```

**Note:** For security, the response is the same whether or not the email exists.

**Errors:**
- `429`: Too many password reset requests

---

### POST /api/auth/password-reset/confirm

Confirm password reset with token.

**Request Body:**
```json
{
  "token": "reset_token_here",
  "newPassword": "NewSecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Password has been reset successfully"
}
```

**Errors:**
- `400`: Invalid or expired token
- `400`: Token already used
- `400`: Password validation error

---

### POST /api/auth/verify-email

Verify email address with token.

**Request Body:**
```json
{
  "token": "verification_token_here"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "user": {
      "id": "uuid",
      "email": "user@example.com"
    }
  },
  "message": "Email verified successfully"
}
```

---

### POST /api/auth/refresh

Refresh access token using refresh token from cookie.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_token_here"
  }
}
```

**Errors:**
- `401`: No refresh token provided
- `401`: Invalid refresh token
- `401`: Refresh token expired or revoked

---

### POST /api/auth/verify

Verify if the current access token is valid.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Token is valid"
}
```

**Errors:**
- `401`: No token provided
- `401`: Invalid token

---

## Assessment Service API

### POST /api/assessments

Create a new assessment or return existing draft.

**Request Body:**
```json
{
  "userId": "uuid",
  "organizationId": "uuid"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "assessment": {
      "id": "uuid",
      "userId": "uuid",
      "organizationId": "uuid",
      "status": "draft",
      "progressPercentage": 0,
      "startedAt": "2025-11-07T12:00:00Z"
    },
    "currentQuestion": {
      "id": "uuid",
      "categoryId": "uuid",
      "categoryName": "Security & Compliance",
      "categorySlug": "security",
      "questionText": "How is RBAC implemented?",
      "description": "Assess RBAC maturity",
      "helpText": "Consider access control policies",
      "displayOrder": 1,
      "options": [
        {
          "id": "uuid",
          "questionId": "uuid",
          "optionText": "No RBAC configured",
          "maturityLevel": 1,
          "score": 25,
          "description": "Initial - Significant security risk",
          "displayOrder": 1
        },
        // ... 3 more options
      ]
    }
  }
}
```

---

### GET /api/assessments/in-progress

Get user's in-progress assessment.

**Query Parameters:**
- `userId` (string, required): User ID

**Response (200):**
```json
{
  "success": true,
  "data": {
    "assessment": {
      "id": "uuid",
      "userId": "uuid",
      "organizationId": "uuid",
      "status": "draft",
      "progressPercentage": 45,
      "startedAt": "2025-11-07T12:00:00Z"
    },
    "currentQuestion": { /* ... */ },
    "progress": {
      "totalQuestions": 20,
      "answeredQuestions": 9,
      "percentage": 45
    }
  }
}
```

**Errors:**
- `404`: No in-progress assessment found

---

### GET /api/assessments/:id

Get assessment details.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "organizationId": "uuid",
    "status": "draft",
    "progressPercentage": 45,
    "startedAt": "2025-11-07T12:00:00Z",
    "submittedAt": null,
    "completedAt": null
  }
}
```

---

### GET /api/assessments/:id/current

Get current question with progress.

**Query Parameters:**
- `userId` (string, required): User ID

**Response (200):**
```json
{
  "success": true,
  "data": {
    "question": {
      "id": "uuid",
      "categoryId": "uuid",
      "categoryName": "Security & Compliance",
      "questionText": "How is RBAC implemented?",
      "options": [ /* ... */ ]
    },
    "progress": {
      "totalQuestions": 20,
      "answeredQuestions": 9,
      "percentage": 45
    }
  }
}
```

**Errors:**
- `404`: Assessment not found or unauthorized

---

### POST /api/assessments/:id/answer

Submit answer to a question.

**Request Body:**
```json
{
  "userId": "uuid",
  "questionId": "uuid",
  "selectedOptionId": "uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "progress": {
      "totalQuestions": 20,
      "answeredQuestions": 10,
      "percentage": 50
    },
    "nextQuestion": {
      "id": "uuid",
      "categoryName": "Observability & Monitoring",
      "questionText": "Next question text",
      "options": [ /* ... */ ]
    }
  }
}
```

**Errors:**
- `400`: Invalid question or option
- `400`: Cannot modify completed assessment
- `404`: Assessment not found or unauthorized

---

### POST /api/assessments/:id/complete

Complete the assessment.

**Request Body:**
```json
{
  "userId": "uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "assessmentId": "uuid"
  },
  "message": "Assessment completed successfully"
}
```

**Errors:**
- `400`: Not all questions answered
- `400`: Assessment already completed
- `404`: Assessment not found or unauthorized

---

### GET /api/assessments/meta/categories

Get all assessment categories.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Security & Compliance",
      "slug": "security",
      "description": "RBAC, policies, secrets, compliance",
      "weight": 1.5,
      "displayOrder": 4,
      "icon": "security",
      "color": "#d32f2f"
    }
    // ... more categories
  ]
}
```

---

### GET /api/assessments/meta/categories/:categoryId/questions

Get questions for a specific category.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "category_id": "uuid",
      "question_text": "How is RBAC implemented?",
      "description": "Assess RBAC maturity",
      "help_text": "Consider access control",
      "display_order": 1,
      "options": [
        {
          "id": "uuid",
          "question_id": "uuid",
          "option_text": "No RBAC configured",
          "maturity_level": 1,
          "score": 25,
          "description": "Initial",
          "display_order": 1
        }
        // ... more options
      ]
    }
    // ... more questions
  ]
}
```

---

## Results Service API

### POST /api/results/:assessmentId/calculate

Calculate and store scores for a completed assessment.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "overallScore": 1250,
    "overallPercentage": 62.5,
    "overallMaturityLevel": 3,
    "categoryScores": [
      {
        "categoryId": "uuid",
        "categoryName": "Security & Compliance",
        "totalQuestions": 5,
        "answeredQuestions": 5,
        "totalScore": 350,
        "maxPossibleScore": 500,
        "weightedScore": 105,
        "percentage": 70.0,
        "maturityLevel": 4
      }
      // ... more categories
    ]
  }
}
```

**Errors:**
- `400`: Assessment not found
- `400`: Assessment not yet submitted

---

### GET /api/results/:assessmentId/report

Get full assessment report in JSON format.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "assessmentId": "uuid",
    "userId": "uuid",
    "organizationId": "uuid",
    "overallScore": 1250,
    "overallPercentage": 62.5,
    "overallMaturityLevel": 3,
    "categoryScores": [ /* ... */ ],
    "recommendations": {
      "global": [
        {
          "recommendation_text": "Optimize your existing practices...",
          "priority": "medium"
        }
      ],
      "byCategory": [
        {
          "recommendation_text": "Implement basic RBAC...",
          "priority": "critical",
          "category_name": "Security & Compliance"
        }
      ]
    },
    "strengths": ["Observability & Monitoring", "CI/CD & GitOps"],
    "weaknesses": ["Security & Compliance", "Disaster Recovery"],
    "completedAt": "2025-11-07T14:00:00Z"
  }
}
```

**Errors:**
- `404`: Assessment not found

---

### GET /api/results/:assessmentId/report/pdf

Download assessment report as PDF.

**Response (200):**
- Content-Type: `application/pdf`
- Content-Disposition: `attachment; filename="assessment-{id}.pdf"`

Returns a PDF file with:
- Overall assessment results
- Maturity level breakdown
- Key strengths and weaknesses
- Category-by-category scores
- Recommendations

**Errors:**
- `404`: Assessment not found
- `500`: PDF generation failed

---

### GET /api/results/:assessmentId/recommendations

Get recommendations for an assessment.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "global": [
      {
        "recommendation_text": "Focus on establishing foundational practices...",
        "priority": "high"
      }
    ],
    "byCategory": [
      {
        "recommendation_text": "Implement basic RBAC with namespace-level roles...",
        "priority": "critical",
        "category_name": "Security & Compliance"
      }
    ]
  }
}
```

---

## Maturity Levels

The assessment uses a 5-level maturity scale:

| Level | Name | Percentage Range | Description |
|-------|------|------------------|-------------|
| 1 | Initial | 0-20% | Ad-hoc, reactive processes |
| 2 | Developing | 21-40% | Basic practices emerging |
| 3 | Defined | 41-60% | Standardized processes |
| 4 | Managed | 61-80% | Measured and controlled |
| 5 | Optimizing | 81-100% | Continuous improvement focus |

---

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "error": "Error message here",
  "details": [  // optional, for validation errors
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

Common HTTP status codes:
- `400`: Bad Request (validation error, business logic error)
- `401`: Unauthorized (missing or invalid token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (duplicate resource)
- `429`: Too Many Requests (rate limited)
- `500`: Internal Server Error
- `503`: Service Unavailable (database connection issue)

---

## Rate Limiting

The following rate limits apply:

- **Registration**: 5 attempts per hour per IP
- **Login**: 10 attempts per 15 minutes per IP
- **Password Reset**: 3 attempts per hour per IP

After exceeding rate limits, requests will receive a `429 Too Many Requests` response.

---

## Environment Variables

### Auth Service

- `PORT` - Server port (default: 3000)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT signing
- `JWT_EXPIRES_IN` - Access token expiration (default: '15m')
- `REFRESH_TOKEN_EXPIRES_IN` - Refresh token expiration (default: '7d')
- `EMAIL_VERIFICATION_REQUIRED` - Require email verification (default: 'false')
- `CORS_ORIGIN` - Allowed CORS origin (default: 'http://localhost:3100')
- `NODE_ENV` - Environment (development/production)

### Assessment Service

- `PORT` - Server port (default: 3003)
- `DATABASE_URL` - PostgreSQL connection string
- `CORS_ORIGIN` - Allowed CORS origin (default: 'http://localhost:3100')
- `NODE_ENV` - Environment (development/production)

### Results Service

- `PORT` - Server port (default: 3004)
- `DATABASE_URL` - PostgreSQL connection string
- `CORS_ORIGIN` - Allowed CORS origin (default: 'http://localhost:3100')
- `NODE_ENV` - Environment (development/production)

---

## Testing the API

### Using cURL

**Register a user:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "name": "Test User",
    "organizationName": "Test Org"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#"
  }'
```

**Create assessment:**
```bash
curl -X POST http://localhost:3003/api/assessments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "userId": "YOUR_USER_ID",
    "organizationId": "YOUR_ORG_ID"
  }'
```

---

## Health Check Endpoints

All services provide health check endpoints:

- `GET /health` - Returns service health status and database connectivity
- `GET /ready` - Returns readiness status for Kubernetes probes

Example response:
```json
{
  "status": "healthy",
  "service": "auth-service",
  "timestamp": "2025-11-07T12:00:00.000Z",
  "database": "connected"
}
```
