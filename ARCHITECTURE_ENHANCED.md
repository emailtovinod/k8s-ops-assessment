# Kubernetes Operations Maturity Assessment Tool - Enhanced Architecture

## Executive Summary

This document defines the **enhanced architecture** with full authentication, admin capabilities, organization-based multi-tenancy, and comprehensive assessment management features.

## Enhanced Architecture Overview

### Updated Microservices Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Frontend Applications                         │
│  ┌────────────────────────┐    ┌────────────────────────────────┐  │
│  │   User Portal (SPA)    │    │   Admin Portal (SPA)           │  │
│  │   - Assessment UI      │    │   - Question Management        │  │
│  │   - Self Registration  │    │   - User Management            │  │
│  │   - Results Dashboard  │    │   - Organization Reports       │  │
│  └────────────────────────┘    └────────────────────────────────┘  │
└────────────────────────┬─────────────────────┬────────────────────────┘
                         │                     │
                         ▼                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    API Gateway (NGINX Ingress)                       │
│          JWT Validation, Routing, Rate Limiting, CORS                │
└──────┬──────────┬──────────┬──────────┬──────────┬──────────────────┘
       │          │          │          │          │
       ▼          ▼          ▼          ▼          ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│   Auth   │ │Assessment│ │ Results  │ │   User   │ │Organization│
│ Service  │ │ Service  │ │ Service  │ │ Service  │ │  Service  │
│          │ │          │ │          │ │          │ │           │
│ - Login  │ │ - CRUD   │ │ - Submit │ │ - Reg.   │ │ - Multi-  │
│ - JWT    │ │ - Ques.  │ │ - Score  │ │ - Profile│ │   tenant  │
│ - RBAC   │ │ - Admin  │ │ - Report │ │ - Session│ │ - Aggr.   │
└─────┬────┘ └─────┬────┘ └─────┬────┘ └─────┬────┘ └─────┬─────┘
      │            │            │            │            │
      ▼            ▼            ▼            ▼            ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│PostgreSQL│ │PostgreSQL│ │PostgreSQL│ │PostgreSQL│ │PostgreSQL│
│  (Auth)  │ │(Questions)│ │(Results) │ │ (Users)  │ │  (Orgs)  │
└──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘
      │            │            │            │            │
      └────────────┴────────────┴────────────┴────────────┘
                                │
                                ▼
                         ┌──────────┐
                         │  Redis   │
                         │  Cache   │
                         └──────────┘
```

## Core Microservices

### 1. Authentication Service

**Responsibilities:**
- User authentication (login)
- JWT token generation and validation
- Role-based access control (User vs Admin)
- Password hashing (bcrypt)
- Token refresh mechanism
- Session management

**Technology:**
- Node.js + Express + TypeScript
- JWT (jsonwebtoken library)
- bcrypt for password hashing
- Redis for token blacklisting

**API Endpoints:**
```
POST   /api/v1/auth/register       - User self-registration
POST   /api/v1/auth/login          - Login (user/admin)
POST   /api/v1/auth/refresh        - Refresh JWT token
POST   /api/v1/auth/logout         - Logout (blacklist token)
GET    /api/v1/auth/verify         - Verify token validity
POST   /api/v1/auth/change-password - Change password
POST   /api/v1/auth/forgot-password - Password reset request
```

**Database Schema:**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    role VARCHAR(50) NOT NULL DEFAULT 'user', -- 'user' or 'admin'
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login_at TIMESTAMP
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_org ON users(organization_id);
```

**JWT Payload:**
```json
{
  "userId": "uuid",
  "email": "user@example.com",
  "role": "user|admin",
  "organizationId": "uuid",
  "iat": 1234567890,
  "exp": 1234567890
}
```

---

### 2. Organization Service

**Responsibilities:**
- Organization management
- Multi-tenancy support
- Organization-level reporting
- User-organization relationships
- Aggregation by organization

**API Endpoints:**
```
POST   /api/v1/organizations              - Create organization
GET    /api/v1/organizations              - List all organizations (admin)
GET    /api/v1/organizations/{id}         - Get organization details
PUT    /api/v1/organizations/{id}         - Update organization (admin)
DELETE /api/v1/organizations/{id}         - Delete organization (admin)
GET    /api/v1/organizations/{id}/users   - List users in organization
GET    /api/v1/organizations/{id}/stats   - Organization statistics (admin)
GET    /api/v1/organizations/{id}/reports - Aggregated reports (admin)
```

**Database Schema:**
```sql
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255),
    industry VARCHAR(100),
    size VARCHAR(50), -- 'small', 'medium', 'large', 'enterprise'
    country VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_organizations_name ON organizations(name);
CREATE INDEX idx_organizations_domain ON organizations(domain);
```

---

### 3. Assessment Service (Enhanced)

**Responsibilities:**
- Question CRUD operations (admin only)
- Category management
- Question versioning
- Serve questions to users
- 4-option maturity level per question

**API Endpoints:**

**User Endpoints:**
```
GET    /api/v1/assessments              - Get active assessment template
GET    /api/v1/categories               - List all categories
GET    /api/v1/questions                - Get all questions (paginated)
GET    /api/v1/questions/category/{id}  - Get questions by category
```

**Admin Endpoints:**
```
POST   /api/v1/admin/questions          - Create new question
PUT    /api/v1/admin/questions/{id}     - Update question
DELETE /api/v1/admin/questions/{id}     - Delete question
POST   /api/v1/admin/categories         - Create category
PUT    /api/v1/admin/categories/{id}    - Update category
GET    /api/v1/admin/questions/export   - Export questions (JSON/CSV)
POST   /api/v1/admin/questions/import   - Import questions (bulk)
```

**Database Schema:**
```sql
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    weight DECIMAL(5,2) DEFAULT 1.0, -- For weighted scoring
    display_order INT NOT NULL,
    icon VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id),
    question_text TEXT NOT NULL,
    description TEXT, -- Additional context
    display_order INT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    version INT DEFAULT 1,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE question_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    maturity_level INT NOT NULL CHECK (maturity_level BETWEEN 1 AND 4),
    score INT NOT NULL, -- Points: Level 1=25, Level 2=50, Level 3=75, Level 4=100
    description TEXT, -- What this level means
    display_order INT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_questions_category ON questions(category_id);
CREATE INDEX idx_question_options_question ON question_options(question_id);
```

**Question Format Example:**
```json
{
  "id": "uuid",
  "categoryId": "uuid",
  "categoryName": "Security & Compliance",
  "questionText": "How is Role-Based Access Control (RBAC) implemented in your Kubernetes clusters?",
  "description": "Assess the maturity of RBAC implementation",
  "displayOrder": 1,
  "options": [
    {
      "id": "uuid",
      "optionText": "No RBAC configured; all users have cluster-admin access",
      "maturityLevel": 1,
      "score": 25,
      "description": "Initial - Security risk with overly permissive access"
    },
    {
      "id": "uuid",
      "optionText": "Basic RBAC with namespace-level roles for different teams",
      "maturityLevel": 2,
      "score": 50,
      "description": "Developing - Some access control but not comprehensive"
    },
    {
      "id": "uuid",
      "optionText": "Comprehensive RBAC with principle of least privilege, regularly audited",
      "maturityLevel": 3,
      "score": 75,
      "description": "Defined - Good security posture with regular reviews"
    },
    {
      "id": "uuid",
      "optionText": "Advanced RBAC with automated policy enforcement, SSO integration, and continuous compliance monitoring",
      "maturityLevel": 4,
      "score": 100,
      "description": "Optimizing - Enterprise-grade security with automation"
    }
  ]
}
```

---

### 4. User Service (Enhanced)

**Responsibilities:**
- User profile management
- User registration workflow
- User assessment history
- Session tracking

**API Endpoints:**
```
POST   /api/v1/users/register          - Self-registration (public)
GET    /api/v1/users/profile           - Get own profile
PUT    /api/v1/users/profile           - Update own profile
GET    /api/v1/users/assessments       - Get user's assessment history
DELETE /api/v1/users/account           - Delete own account

# Admin endpoints
GET    /api/v1/admin/users             - List all users (paginated)
GET    /api/v1/admin/users/{id}        - Get user details
PUT    /api/v1/admin/users/{id}        - Update user (admin)
DELETE /api/v1/admin/users/{id}        - Delete user (admin)
PUT    /api/v1/admin/users/{id}/activate   - Activate/deactivate user
```

**Database Schema:**
```sql
-- Users table defined in Auth Service

CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_title VARCHAR(255),
    department VARCHAR(255),
    phone VARCHAR(50),
    timezone VARCHAR(50) DEFAULT 'UTC',
    preferences JSONB, -- UI preferences, notification settings
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

**Self-Registration Flow:**
1. User fills form: Name, Email, Organization Name, Job Title
2. System checks if organization exists (by name/domain)
3. If exists, link user to existing org; if not, create new org
4. Create user account (unverified)
5. Send verification email
6. User verifies email and can login

---

### 5. Results Service (Enhanced)

**Responsibilities:**
- Store user responses
- Calculate maturity scores
- Generate individual and organization reports
- Assessment state management (draft, submitted, locked)
- Reset assessments (admin)
- Release for editing (admin)

**Assessment States:**
- **draft** - In progress, can be edited
- **submitted** - Completed by user, locked for editing
- **under_review** - Admin is reviewing
- **released** - Admin released for editing
- **finalized** - Final state, cannot be modified

**API Endpoints:**

**User Endpoints:**
```
POST   /api/v1/assessments/start        - Start new assessment
PUT    /api/v1/assessments/{id}/response - Save response (draft)
POST   /api/v1/assessments/{id}/submit  - Submit assessment (locks it)
GET    /api/v1/assessments/{id}         - Get assessment details
GET    /api/v1/assessments/{id}/results - Get results
GET    /api/v1/assessments/{id}/report  - Generate PDF report
```

**Admin Endpoints:**
```
GET    /api/v1/admin/assessments        - List all assessments
GET    /api/v1/admin/assessments/{id}   - Get assessment details
PUT    /api/v1/admin/assessments/{id}/reset     - Reset assessment (back to draft)
PUT    /api/v1/admin/assessments/{id}/release   - Release for editing
PUT    /api/v1/admin/assessments/{id}/finalize  - Finalize assessment
GET    /api/v1/admin/reports/organization/{id}  - Organization aggregated report
GET    /api/v1/admin/reports/comparison         - Compare organizations
GET    /api/v1/admin/analytics                  - Global analytics
```

**Database Schema:**
```sql
CREATE TABLE assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    -- 'draft', 'submitted', 'under_review', 'released', 'finalized'
    started_at TIMESTAMP DEFAULT NOW(),
    submitted_at TIMESTAMP,
    completed_at TIMESTAMP,
    last_modified_at TIMESTAMP DEFAULT NOW(),
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE assessment_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id),
    selected_option_id UUID NOT NULL REFERENCES question_options(id),
    score INT NOT NULL,
    answered_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(assessment_id, question_id)
);

CREATE TABLE assessment_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id),
    total_questions INT NOT NULL,
    total_score INT NOT NULL,
    max_possible_score INT NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    maturity_level INT NOT NULL CHECK (maturity_level BETWEEN 1 AND 5),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(assessment_id, category_id)
);

CREATE TABLE assessment_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID UNIQUE NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    overall_score INT NOT NULL,
    overall_percentage DECIMAL(5,2) NOT NULL,
    overall_maturity_level INT NOT NULL,
    strengths TEXT[], -- Array of strength areas
    improvements TEXT[], -- Array of improvement areas
    recommendations TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_assessments_user ON assessments(user_id);
CREATE INDEX idx_assessments_org ON assessments(organization_id);
CREATE INDEX idx_assessments_status ON assessments(status);
CREATE INDEX idx_responses_assessment ON assessment_responses(assessment_id);
```

**Scoring Logic:**
- Each question option has a score (25, 50, 75, 100)
- Category score = Sum of question scores / Max possible score * 100
- Overall score = Weighted average of category scores
- Maturity Level:
  - Level 1: 0-20%
  - Level 2: 21-40%
  - Level 3: 41-60%
  - Level 4: 61-80%
  - Level 5: 81-100%

---

## Frontend Applications

### 1. User Portal (React + TypeScript)

**Pages:**
```
/                       - Landing page
/register               - Self-registration
/login                  - Login
/dashboard              - User dashboard
/assessment/start       - Start new assessment
/assessment/{id}        - Take assessment
/assessment/{id}/results - View results
/assessment/{id}/report  - Download PDF report
/profile                - User profile
/history                - Assessment history
```

**Key Components:**
- RegistrationForm
- LoginForm
- AssessmentWizard (multi-step form)
- QuestionCard (with 4 radio options)
- ProgressBar
- ResultsDashboard (charts, radar chart)
- MaturityBadge
- CategoryScoreCard

**State Management:**
- React Context API or Zustand
- Auth Context (user, token, role)
- Assessment Context (current assessment, responses)

**Features:**
- Auto-save draft responses
- Progress indicator
- Category-based navigation
- Responsive design
- Accessibility (WCAG 2.1 AA)

---

### 2. Admin Portal (React + TypeScript)

**Pages:**
```
/admin                      - Admin dashboard
/admin/login                - Admin login
/admin/questions            - Question management
/admin/questions/new        - Create question
/admin/questions/{id}/edit  - Edit question
/admin/categories           - Category management
/admin/users                - User management
/admin/organizations        - Organization management
/admin/assessments          - All assessments
/admin/assessments/{id}     - Assessment details
/admin/reports              - Reports & analytics
/admin/reports/organization/{id} - Org report
```

**Key Components:**
- QuestionEditor (CRUD for questions)
- OptionEditor (4 options with maturity levels)
- UserTable (with actions)
- AssessmentTable (with status, actions)
- OrganizationTable
- AnalyticsDashboard
- ComparisonChart (compare organizations)
- BulkImport (CSV/JSON upload)

**Admin Actions:**
- Create/Edit/Delete questions
- Reset user assessments
- Release assessments for editing
- View organization aggregates
- Export data (CSV, PDF)

---

## Authentication & Authorization

### JWT-Based Authentication

**Flow:**
1. User logs in with email/password
2. Auth service validates credentials
3. Generate JWT access token (15 min expiry)
4. Generate refresh token (7 days expiry)
5. Return both tokens to client
6. Client stores tokens (localStorage/sessionStorage)
7. Client sends access token in Authorization header
8. API Gateway validates JWT on every request
9. If expired, use refresh token to get new access token

**Token Structure:**
```
Authorization: Bearer <JWT_TOKEN>
```

**Middleware (All Services):**
```typescript
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { userId, email, role, organizationId }
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

**Role-Based Access Control (RBAC):**
```typescript
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Usage
app.post('/api/v1/admin/questions', authMiddleware, adminOnly, createQuestion);
```

---

## Enhanced Project Structure

```
kubernetes-ops-assessment/
├── frontend/
│   ├── user-portal/                  # User-facing application
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── LoginForm.tsx
│   │   │   │   │   ├── RegisterForm.tsx
│   │   │   │   │   └── ProtectedRoute.tsx
│   │   │   │   ├── assessment/
│   │   │   │   │   ├── QuestionCard.tsx
│   │   │   │   │   ├── AssessmentWizard.tsx
│   │   │   │   │   ├── ProgressBar.tsx
│   │   │   │   │   └── CategoryNav.tsx
│   │   │   │   ├── results/
│   │   │   │   │   ├── ResultsDashboard.tsx
│   │   │   │   │   ├── RadarChart.tsx
│   │   │   │   │   ├── ScoreCard.tsx
│   │   │   │   │   └── ReportDownload.tsx
│   │   │   │   └── common/
│   │   │   │       ├── Header.tsx
│   │   │   │       ├── Footer.tsx
│   │   │   │       └── Loader.tsx
│   │   │   ├── pages/
│   │   │   │   ├── Landing.tsx
│   │   │   │   ├── Register.tsx
│   │   │   │   ├── Login.tsx
│   │   │   │   ├── Dashboard.tsx
│   │   │   │   ├── Assessment.tsx
│   │   │   │   ├── Results.tsx
│   │   │   │   └── Profile.tsx
│   │   │   ├── contexts/
│   │   │   │   ├── AuthContext.tsx
│   │   │   │   └── AssessmentContext.tsx
│   │   │   ├── services/
│   │   │   │   ├── api.ts
│   │   │   │   ├── authService.ts
│   │   │   │   ├── assessmentService.ts
│   │   │   │   └── userService.ts
│   │   │   ├── hooks/
│   │   │   │   ├── useAuth.ts
│   │   │   │   ├── useAssessment.ts
│   │   │   │   └── useLocalStorage.ts
│   │   │   ├── types/
│   │   │   │   ├── user.ts
│   │   │   │   ├── assessment.ts
│   │   │   │   ├── question.ts
│   │   │   │   └── api.ts
│   │   │   ├── utils/
│   │   │   │   ├── validators.ts
│   │   │   │   ├── formatters.ts
│   │   │   │   └── constants.ts
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── public/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   │
│   └── admin-portal/                 # Admin application
│       ├── src/
│       │   ├── components/
│       │   │   ├── questions/
│       │   │   │   ├── QuestionList.tsx
│       │   │   │   ├── QuestionEditor.tsx
│       │   │   │   ├── OptionEditor.tsx
│       │   │   │   └── BulkImport.tsx
│       │   │   ├── users/
│       │   │   │   ├── UserTable.tsx
│       │   │   │   └── UserDetails.tsx
│       │   │   ├── organizations/
│       │   │   │   ├── OrgTable.tsx
│       │   │   │   └── OrgReport.tsx
│       │   │   ├── assessments/
│       │   │   │   ├── AssessmentTable.tsx
│       │   │   │   ├── AssessmentActions.tsx
│       │   │   │   └── StatusBadge.tsx
│       │   │   └── analytics/
│       │   │       ├── Dashboard.tsx
│       │   │       ├── ComparisonChart.tsx
│       │   │       └── TrendChart.tsx
│       │   ├── pages/
│       │   │   ├── AdminLogin.tsx
│       │   │   ├── Dashboard.tsx
│       │   │   ├── Questions.tsx
│       │   │   ├── Users.tsx
│       │   │   ├── Organizations.tsx
│       │   │   ├── Assessments.tsx
│       │   │   └── Reports.tsx
│       │   └── ...
│       ├── Dockerfile
│       └── package.json
│
├── services/
│   ├── auth-service/                 # NEW: Authentication Service
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   └── authController.ts
│   │   │   ├── models/
│   │   │   │   ├── User.ts
│   │   │   │   └── RefreshToken.ts
│   │   │   ├── routes/
│   │   │   │   └── authRoutes.ts
│   │   │   ├── middleware/
│   │   │   │   ├── authMiddleware.ts
│   │   │   │   └── roleMiddleware.ts
│   │   │   ├── services/
│   │   │   │   ├── authService.ts
│   │   │   │   ├── jwtService.ts
│   │   │   │   └── passwordService.ts
│   │   │   ├── utils/
│   │   │   │   ├── validators.ts
│   │   │   │   └── errors.ts
│   │   │   ├── config/
│   │   │   │   └── database.ts
│   │   │   └── index.ts
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── user-service/
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   ├── userController.ts
│   │   │   │   └── adminUserController.ts
│   │   │   ├── models/
│   │   │   │   ├── User.ts
│   │   │   │   └── UserProfile.ts
│   │   │   ├── routes/
│   │   │   │   ├── userRoutes.ts
│   │   │   │   └── adminRoutes.ts
│   │   │   ├── services/
│   │   │   │   └── userService.ts
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── organization-service/         # NEW: Organization Service
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   └── organizationController.ts
│   │   │   ├── models/
│   │   │   │   └── Organization.ts
│   │   │   ├── routes/
│   │   │   │   └── organizationRoutes.ts
│   │   │   ├── services/
│   │   │   │   ├── organizationService.ts
│   │   │   │   └── reportingService.ts
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── assessment-service/
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   ├── questionController.ts
│   │   │   │   ├── categoryController.ts
│   │   │   │   └── adminQuestionController.ts
│   │   │   ├── models/
│   │   │   │   ├── Category.ts
│   │   │   │   ├── Question.ts
│   │   │   │   └── QuestionOption.ts
│   │   │   ├── routes/
│   │   │   │   ├── questionRoutes.ts
│   │   │   │   └── adminRoutes.ts
│   │   │   ├── services/
│   │   │   │   ├── questionService.ts
│   │   │   │   └── importExportService.ts
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── results-service/
│       ├── src/
│       │   ├── controllers/
│       │   │   ├── assessmentController.ts
│       │   │   ├── resultsController.ts
│       │   │   └── adminAssessmentController.ts
│       │   ├── models/
│       │   │   ├── Assessment.ts
│       │   │   ├── AssessmentResponse.ts
│       │   │   ├── AssessmentScore.ts
│       │   │   └── AssessmentSummary.ts
│       │   ├── routes/
│       │   │   ├── assessmentRoutes.ts
│       │   │   └── adminRoutes.ts
│       │   ├── services/
│       │   │   ├── assessmentService.ts
│       │   │   ├── scoringService.ts
│       │   │   ├── reportService.ts
│       │   │   └── aggregationService.ts
│       │   └── index.ts
│       ├── Dockerfile
│       └── package.json
│
├── shared/                           # Shared code across services
│   ├── types/
│   │   ├── user.ts
│   │   ├── assessment.ts
│   │   └── api.ts
│   ├── middleware/
│   │   ├── authMiddleware.ts
│   │   ├── errorHandler.ts
│   │   └── requestLogger.ts
│   └── utils/
│       ├── logger.ts
│       └── validators.ts
│
├── database/
│   ├── migrations/
│   │   ├── 001_create_users_table.sql
│   │   ├── 002_create_organizations_table.sql
│   │   ├── 003_create_categories_table.sql
│   │   ├── 004_create_questions_table.sql
│   │   ├── 005_create_assessments_table.sql
│   │   └── ...
│   ├── seeds/
│   │   ├── categories.json
│   │   ├── questions.json
│   │   └── admin_user.json
│   └── schema.sql
│
├── kubernetes/
│   ├── base/
│   │   ├── namespace.yaml
│   │   ├── auth-service/
│   │   ├── user-service/
│   │   ├── organization-service/
│   │   ├── assessment-service/
│   │   ├── results-service/
│   │   ├── user-portal/
│   │   ├── admin-portal/
│   │   ├── postgres/
│   │   ├── redis/
│   │   └── ingress/
│   ├── overlays/
│   │   ├── local/
│   │   ├── dev/
│   │   └── prod/
│   └── helm-charts/
│       └── k8s-assessment/
│           ├── Chart.yaml
│           ├── values.yaml
│           ├── values-local.yaml
│           ├── values-prod.yaml
│           └── templates/
│
├── docs/
│   ├── API.md
│   ├── DEPLOYMENT.md
│   ├── DEVELOPMENT.md
│   ├── DATABASE_SCHEMA.md
│   └── ADMIN_GUIDE.md
│
├── scripts/
│   ├── setup-kind.sh
│   ├── deploy-local.sh
│   ├── seed-database.sh
│   ├── create-admin.sh
│   └── teardown.sh
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── build-images.yml
│       └── deploy.yml
│
├── docker-compose.yml               # For local development
├── docker-compose.prod.yml
├── ARCHITECTURE.md
├── ARCHITECTURE_ENHANCED.md
├── STACK_COMPARISON.md
└── README.md
```

---

## Development Workflow

### Phase 1: Core Infrastructure (Week 1)
- [x] Architecture design
- [ ] Database schema design
- [ ] Setup project structure
- [ ] Auth service implementation
- [ ] User service implementation
- [ ] Organization service implementation
- [ ] Docker Compose for local dev

### Phase 2: Assessment & Results (Week 2)
- [ ] Assessment service with CRUD
- [ ] Results service with scoring
- [ ] Create sample questions (85 questions)
- [ ] Admin APIs for question management
- [ ] Unit tests for services

### Phase 3: Frontend Development (Week 3)
- [ ] User portal (registration, login, assessment)
- [ ] Admin portal (question management)
- [ ] Results dashboard with charts
- [ ] PDF report generation
- [ ] E2E tests

### Phase 4: Kubernetes Deployment (Week 4)
- [ ] Dockerize all services
- [ ] Kubernetes manifests
- [ ] Helm charts
- [ ] Setup Kind cluster
- [ ] Deploy to local K8s
- [ ] Monitoring (Prometheus, Grafana)
- [ ] Documentation

---

## Security Considerations

1. **Authentication**
   - JWT with short expiry (15 min)
   - Refresh tokens with rotation
   - Password hashing with bcrypt (10 rounds)
   - Account lockout after failed attempts

2. **Authorization**
   - Role-based access control (User/Admin)
   - Resource-level permissions
   - Organization-based data isolation

3. **API Security**
   - Rate limiting (100 req/min per user)
   - CORS configuration
   - Input validation and sanitization
   - SQL injection prevention (parameterized queries)
   - XSS protection

4. **Kubernetes Security**
   - Network policies (restrict pod-to-pod)
   - Pod security standards
   - Secrets for sensitive data
   - RBAC for K8s resources
   - Image scanning (Trivy)

5. **Data Security**
   - Encryption at rest (PostgreSQL)
   - TLS for all communications
   - PII handling compliance
   - Audit logs for admin actions

---

## Monitoring & Observability

### Metrics (Prometheus)
- Request rate, latency, errors (RED metrics)
- Authentication success/failure rate
- Assessment completion rate
- Database connection pool
- Custom business metrics

### Dashboards (Grafana)
1. **Application Overview**
   - Total users, organizations, assessments
   - Request rate by service
   - Error rate

2. **Business Metrics**
   - Assessments started vs completed
   - Average maturity score by category
   - Organization rankings

3. **Infrastructure**
   - Pod health, CPU, memory
   - Database performance
   - Redis cache hit rate

### Alerts
- Service down
- High error rate (> 5%)
- Database connection failures
- Disk space low
- Response time > 2s

---

## API Gateway Configuration

### NGINX Ingress Rules

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: k8s-assessment-ingress
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/rate-limit: "100"
spec:
  rules:
  - host: k8s-assessment.local
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: user-portal
            port:
              number: 80
      - path: /admin
        pathType: Prefix
        backend:
          service:
            name: admin-portal
            port:
              number: 80
      - path: /api/v1/auth
        pathType: Prefix
        backend:
          service:
            name: auth-service
            port:
              number: 3000
      - path: /api/v1/users
        pathType: Prefix
        backend:
          service:
            name: user-service
            port:
              number: 3001
      - path: /api/v1/organizations
        pathType: Prefix
        backend:
          service:
            name: organization-service
            port:
              number: 3002
      - path: /api/v1/questions
        pathType: Prefix
        backend:
          service:
            name: assessment-service
            port:
              number: 3003
      - path: /api/v1/assessments
        pathType: Prefix
        backend:
          service:
            name: results-service
            port:
              number: 3004
      - path: /api/v1/admin
        pathType: Prefix
        backend:
          service:
            name: results-service
            port:
              number: 3004
```

---

## Next Steps

This enhanced architecture document provides a complete blueprint for implementing a production-ready Kubernetes Operations Maturity Assessment tool with:

✅ Multi-tenant organization support
✅ User self-registration
✅ Admin portal with full CRUD
✅ 4-option question format
✅ Assessment state management
✅ Organization-level reporting
✅ JWT-based authentication
✅ Role-based access control

Ready to proceed with implementation!
