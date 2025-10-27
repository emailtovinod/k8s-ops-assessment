# Database Schema - Kubernetes Operations Maturity Assessment Tool

## Overview

This document defines the complete PostgreSQL database schema for the K8s Operations Maturity Assessment Tool with support for:
- Multi-tenant organizations
- User authentication and authorization
- Dynamic question management
- 4-option maturity levels per question
- Assessment state management
- Organization-level reporting

## Database Design Philosophy

- **Microservices Pattern**: Each service has its own schema/database
- **Data Isolation**: Organization data is isolated
- **Audit Trail**: Track all changes with timestamps
- **Referential Integrity**: Foreign keys with appropriate CASCADE rules
- **Scalability**: Indexed columns for performance

---

## Schema: auth_db (Authentication Service)

### Table: users

Core user authentication and profile information.

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    organization_id UUID NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    verification_token VARCHAR(255),
    reset_password_token VARCHAR(255),
    reset_password_expires TIMESTAMP,
    failed_login_attempts INT DEFAULT 0,
    locked_until TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login_at TIMESTAMP,

    CONSTRAINT chk_role CHECK (role IN ('user', 'admin')),
    CONSTRAINT chk_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email_verified ON users(email_verified);
```

**Sample Data:**
```sql
INSERT INTO users (email, password_hash, name, organization_id, role, email_verified) VALUES
('admin@example.com', '$2b$10$...', 'System Admin', '11111111-1111-1111-1111-111111111111', 'admin', true),
('john.doe@acme.com', '$2b$10$...', 'John Doe', '22222222-2222-2222-2222-222222222222', 'user', true),
('jane.smith@techcorp.com', '$2b$10$...', 'Jane Smith', '33333333-3333-3333-3333-333333333333', 'user', true);
```

---

### Table: refresh_tokens

JWT refresh tokens for session management.

```sql
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    revoked_at TIMESTAMP,
    is_revoked BOOLEAN DEFAULT false
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
```

---

### Table: audit_logs

Track authentication events and security-related actions.

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
```

**Event Types:**
- `login_success`
- `login_failure`
- `logout`
- `password_change`
- `password_reset_request`
- `email_verification`
- `account_locked`

---

## Schema: organization_db (Organization Service)

### Table: organizations

Multi-tenant organization management.

```sql
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE,
    domain VARCHAR(255),
    industry VARCHAR(100),
    size VARCHAR(50),
    country VARCHAR(100),
    description TEXT,
    logo_url VARCHAR(500),
    website VARCHAR(500),
    is_active BOOLEAN DEFAULT true,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_size CHECK (size IN ('small', 'medium', 'large', 'enterprise')),
    CONSTRAINT chk_slug_format CHECK (slug ~* '^[a-z0-9-]+$')
);

CREATE INDEX idx_organizations_name ON organizations(name);
CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_domain ON organizations(domain);
CREATE INDEX idx_organizations_active ON organizations(is_active);
```

**Sample Data:**
```sql
INSERT INTO organizations (id, name, slug, domain, industry, size, country) VALUES
('22222222-2222-2222-2222-222222222222', 'Acme Corporation', 'acme-corp', 'acme.com', 'Technology', 'large', 'USA'),
('33333333-3333-3333-3333-333333333333', 'TechCorp Industries', 'techcorp', 'techcorp.com', 'Manufacturing', 'enterprise', 'Canada'),
('44444444-4444-4444-4444-444444444444', 'StartupXYZ', 'startupxyz', 'startupxyz.io', 'SaaS', 'small', 'UK');
```

---

### Table: organization_stats

Cached statistics for quick reporting.

```sql
CREATE TABLE organization_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    total_users INT DEFAULT 0,
    total_assessments INT DEFAULT 0,
    completed_assessments INT DEFAULT 0,
    average_maturity_level DECIMAL(3,2),
    last_assessment_date TIMESTAMP,
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_org_stats_organization ON organization_stats(organization_id);
```

---

## Schema: user_db (User Service)

### Table: user_profiles

Extended user profile information.

```sql
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL,
    job_title VARCHAR(255),
    department VARCHAR(255),
    phone VARCHAR(50),
    timezone VARCHAR(50) DEFAULT 'UTC',
    language VARCHAR(10) DEFAULT 'en',
    avatar_url VARCHAR(500),
    bio TEXT,
    linkedin_url VARCHAR(500),
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_user ON user_profiles(user_id);
```

**Preferences JSON Structure:**
```json
{
  "emailNotifications": true,
  "theme": "light",
  "dashboardLayout": "grid",
  "reportFormat": "pdf"
}
```

---

## Schema: assessment_db (Assessment Service)

### Table: categories

Assessment categories (10 main areas).

```sql
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    weight DECIMAL(5,2) DEFAULT 1.0,
    display_order INT NOT NULL,
    icon VARCHAR(100),
    color VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_weight_positive CHECK (weight > 0),
    CONSTRAINT chk_slug_format CHECK (slug ~* '^[a-z0-9-]+$')
);

CREATE INDEX idx_categories_active ON categories(is_active);
CREATE INDEX idx_categories_order ON categories(display_order);
```

**Sample Data:**
```sql
INSERT INTO categories (id, name, slug, description, weight, display_order, icon, color) VALUES
('c1111111-1111-1111-1111-111111111111', 'Container & Image Management', 'container-image', 'Container lifecycle, registries, security scanning', 1.0, 1, 'container', '#1976d2'),
('c2222222-2222-2222-2222-222222222222', 'Cluster Architecture & Configuration', 'cluster-architecture', 'HA, multi-tenancy, node management', 1.0, 2, 'architecture', '#388e3c'),
('c3333333-3333-3333-3333-333333333333', 'Networking & Service Mesh', 'networking', 'CNI, ingress, service mesh, DNS', 1.0, 3, 'network', '#f57c00'),
('c4444444-4444-4444-4444-444444444444', 'Security & Compliance', 'security', 'RBAC, policies, secrets, compliance', 1.5, 4, 'security', '#d32f2f'),
('c5555555-5555-5555-5555-555555555555', 'Observability & Monitoring', 'observability', 'Metrics, logs, traces, alerting', 1.2, 5, 'monitoring', '#7b1fa2'),
('c6666666-6666-6666-6666-666666666666', 'CI/CD & GitOps', 'cicd-gitops', 'Pipeline integration, GitOps practices', 1.0, 6, 'cicd', '#0097a7'),
('c7777777-7777-7777-7777-777777777777', 'Resource Management', 'resource-management', 'Requests/limits, quotas, auto-scaling', 1.0, 7, 'resources', '#5d4037'),
('c8888888-8888-8888-8888-888888888888', 'Disaster Recovery', 'disaster-recovery', 'Backup/restore, HA, incident response', 1.3, 8, 'backup', '#455a64'),
('c9999999-9999-9999-9999-999999999999', 'Multi-tenancy & Governance', 'multi-tenancy', 'Namespace isolation, policies', 0.8, 9, 'governance', '#00796b'),
('caaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'FinOps & Cost Optimization', 'finops', 'Cost visibility, rightsizing', 0.7, 10, 'cost', '#f9a825');
```

---

### Table: questions

Assessment questions with 4-option format.

```sql
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    description TEXT,
    help_text TEXT,
    display_order INT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    version INT DEFAULT 1,
    created_by UUID,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_question_text_length CHECK (char_length(question_text) > 10)
);

CREATE INDEX idx_questions_category ON questions(category_id);
CREATE INDEX idx_questions_active ON questions(is_active);
CREATE INDEX idx_questions_order ON questions(display_order);
```

---

### Table: question_options

Four maturity level options per question.

```sql
CREATE TABLE question_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    maturity_level INT NOT NULL,
    score INT NOT NULL,
    description TEXT,
    display_order INT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_maturity_level CHECK (maturity_level BETWEEN 1 AND 4),
    CONSTRAINT chk_score_range CHECK (score BETWEEN 0 AND 100),
    CONSTRAINT chk_display_order CHECK (display_order BETWEEN 1 AND 4),
    UNIQUE(question_id, maturity_level),
    UNIQUE(question_id, display_order)
);

CREATE INDEX idx_question_options_question ON question_options(question_id);
CREATE INDEX idx_question_options_level ON question_options(maturity_level);
```

**Scoring Convention:**
- Level 1 (Initial/Ad-hoc): 25 points
- Level 2 (Developing): 50 points
- Level 3 (Defined): 75 points
- Level 4 (Optimizing): 100 points

**Sample Question with Options:**
```sql
-- Question
INSERT INTO questions (id, category_id, question_text, description, display_order) VALUES
('q1111111-1111-1111-1111-111111111111',
 'c4444444-4444-4444-4444-444444444444',
 'How is Role-Based Access Control (RBAC) implemented in your Kubernetes clusters?',
 'Assess the maturity of RBAC implementation and access control policies',
 1);

-- Options
INSERT INTO question_options (question_id, option_text, maturity_level, score, description, display_order) VALUES
('q1111111-1111-1111-1111-111111111111',
 'No RBAC configured; all users have cluster-admin access or use default service accounts',
 1, 25,
 'Initial - Significant security risk with overly permissive access',
 1),

('q1111111-1111-1111-1111-111111111111',
 'Basic RBAC with namespace-level roles for different teams, but no regular audits',
 2, 50,
 'Developing - Some access control implemented but not comprehensive',
 2),

('q1111111-1111-1111-1111-111111111111',
 'Comprehensive RBAC with principle of least privilege, regularly audited, and documented',
 3, 75,
 'Defined - Good security posture with documented policies and regular reviews',
 3),

('q1111111-1111-1111-1111-111111111111',
 'Advanced RBAC with automated policy enforcement, SSO/IdP integration, continuous compliance monitoring, and audit logging',
 4, 100,
 'Optimizing - Enterprise-grade security with full automation and continuous improvement',
 4);
```

---

### Table: question_history

Track changes to questions for audit purposes.

```sql
CREATE TABLE question_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    changed_by UUID,
    change_type VARCHAR(50) NOT NULL,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_change_type CHECK (change_type IN ('create', 'update', 'delete', 'activate', 'deactivate'))
);

CREATE INDEX idx_question_history_question ON question_history(question_id);
CREATE INDEX idx_question_history_date ON question_history(created_at DESC);
```

---

## Schema: results_db (Results Service)

### Table: assessments

User assessment sessions with state management.

```sql
CREATE TABLE assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    organization_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    progress_percentage INT DEFAULT 0,
    started_at TIMESTAMP DEFAULT NOW(),
    submitted_at TIMESTAMP,
    completed_at TIMESTAMP,
    last_modified_at TIMESTAMP DEFAULT NOW(),
    admin_notes TEXT,
    locked_by UUID,
    locked_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_status CHECK (status IN ('draft', 'submitted', 'under_review', 'released', 'finalized')),
    CONSTRAINT chk_progress CHECK (progress_percentage BETWEEN 0 AND 100)
);

CREATE INDEX idx_assessments_user ON assessments(user_id);
CREATE INDEX idx_assessments_organization ON assessments(organization_id);
CREATE INDEX idx_assessments_status ON assessments(status);
CREATE INDEX idx_assessments_submitted ON assessments(submitted_at DESC);
```

**Assessment State Machine:**
```
draft → submitted → under_review → finalized
  ↑         ↓
  └─ released (admin action)

draft → reset (admin action) → draft
```

---

### Table: assessment_responses

Individual question responses.

```sql
CREATE TABLE assessment_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    question_id UUID NOT NULL,
    selected_option_id UUID NOT NULL,
    score INT NOT NULL,
    answered_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    UNIQUE(assessment_id, question_id)
);

CREATE INDEX idx_responses_assessment ON assessment_responses(assessment_id);
CREATE INDEX idx_responses_question ON assessment_responses(question_id);
```

---

### Table: assessment_scores

Category-level scores for each assessment.

```sql
CREATE TABLE assessment_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    category_id UUID NOT NULL,
    total_questions INT NOT NULL,
    answered_questions INT NOT NULL,
    total_score INT NOT NULL,
    max_possible_score INT NOT NULL,
    weighted_score DECIMAL(5,2) NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    maturity_level INT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_maturity_level CHECK (maturity_level BETWEEN 1 AND 5),
    CONSTRAINT chk_percentage CHECK (percentage BETWEEN 0 AND 100),
    UNIQUE(assessment_id, category_id)
);

CREATE INDEX idx_scores_assessment ON assessment_scores(assessment_id);
CREATE INDEX idx_scores_category ON assessment_scores(category_id);
CREATE INDEX idx_scores_level ON assessment_scores(maturity_level);
```

**Maturity Level Calculation:**
```
Percentage → Maturity Level
0-20%     → Level 1 (Initial)
21-40%    → Level 2 (Developing)
41-60%    → Level 3 (Defined)
61-80%    → Level 4 (Managed)
81-100%   → Level 5 (Optimizing)
```

---

### Table: assessment_summary

Overall assessment summary with recommendations.

```sql
CREATE TABLE assessment_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID UNIQUE NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    overall_score INT NOT NULL,
    overall_percentage DECIMAL(5,2) NOT NULL,
    overall_maturity_level INT NOT NULL,
    strengths TEXT[],
    weaknesses TEXT[],
    recommendations TEXT,
    top_category VARCHAR(255),
    bottom_category VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT chk_overall_maturity CHECK (overall_maturity_level BETWEEN 1 AND 5)
);

CREATE INDEX idx_summary_assessment ON assessment_summary(assessment_id);
CREATE INDEX idx_summary_level ON assessment_summary(overall_maturity_level);
```

**Sample Summary Data:**
```json
{
  "strengths": [
    "Strong security practices with comprehensive RBAC",
    "Excellent observability with Prometheus and Grafana",
    "Mature CI/CD pipeline with GitOps"
  ],
  "weaknesses": [
    "Limited disaster recovery planning",
    "Inconsistent resource management",
    "Lack of cost optimization practices"
  ],
  "recommendations": "Focus on implementing backup strategies, resource quotas, and cost monitoring tools."
}
```

---

### Table: organization_reports

Aggregated reports by organization.

```sql
CREATE TABLE organization_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    report_date DATE NOT NULL,
    total_assessments INT NOT NULL,
    average_maturity_level DECIMAL(3,2) NOT NULL,
    category_scores JSONB NOT NULL,
    trend_data JSONB,
    generated_at TIMESTAMP DEFAULT NOW(),

    UNIQUE(organization_id, report_date)
);

CREATE INDEX idx_org_reports_organization ON organization_reports(organization_id);
CREATE INDEX idx_org_reports_date ON organization_reports(report_date DESC);
```

**Category Scores JSON:**
```json
{
  "container-image": { "avg_score": 75, "maturity_level": 3 },
  "security": { "avg_score": 85, "maturity_level": 4 },
  "observability": { "avg_score": 68, "maturity_level": 3 }
}
```

---

## Cross-Service Data Relationships

While each microservice has its own database, they reference entities across services using UUIDs:

```
users.organization_id → organizations.id (Organization Service)
assessments.user_id → users.id (Auth Service)
assessments.organization_id → organizations.id (Organization Service)
assessment_responses.question_id → questions.id (Assessment Service)
```

**Important**: These are logical relationships, not enforced by foreign keys across databases.

---

## Database Migrations

### Migration Strategy

Using **node-pg-migrate** or **Flyway** for version-controlled migrations.

**Example Migration File: `001_create_users_table.sql`**
```sql
-- Up Migration
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    organization_id UUID NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login_at TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);

-- Down Migration (for rollback)
DROP TABLE IF EXISTS users;
```

---

## Seed Data

### Admin User Seed

```sql
-- Default admin user (password: Admin123!)
INSERT INTO users (id, email, password_hash, name, organization_id, role, email_verified)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'admin@k8sassessment.local',
    '$2b$10$rKZWpQQy7Z.7Z7Z7Z7Z7ZeZ7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z',
    'System Administrator',
    '11111111-1111-1111-1111-111111111111',
    'admin',
    true
);

-- Admin organization
INSERT INTO organizations (id, name, slug, domain, industry, size, country)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'System',
    'system',
    'k8sassessment.local',
    'Technology',
    'small',
    'USA'
);
```

---

## Performance Optimization

### Indexes Summary

| Table | Indexes | Purpose |
|-------|---------|---------|
| users | email, organization_id, role | Fast lookups |
| organizations | name, slug, domain | Search and unique checks |
| questions | category_id, is_active, display_order | Filtering and sorting |
| question_options | question_id, maturity_level | Join optimization |
| assessments | user_id, organization_id, status | Multi-criteria queries |
| assessment_responses | assessment_id, question_id | Fast lookups |
| assessment_scores | assessment_id, category_id | Reporting queries |

### Query Optimization Tips

1. **Use Connection Pooling**: Max 10-20 connections per service
2. **Prepared Statements**: Prevent SQL injection and improve performance
3. **Pagination**: Always use LIMIT/OFFSET for large result sets
4. **Caching**: Cache frequently accessed data in Redis
5. **Materialized Views**: For complex aggregation queries

---

## Backup and Recovery

### Backup Strategy

1. **Daily Full Backups**: Using `pg_dump`
2. **Continuous WAL Archiving**: Point-in-time recovery
3. **Retention**: 30 days
4. **Testing**: Monthly restore tests

```bash
# Daily backup script
pg_dump -h postgres-service -U k8sassessment -F c -b -v -f backup_$(date +%Y%m%d).dump k8sassessment_db
```

---

## Complete Schema DDL

See `database/schema.sql` for the complete DDL to create all tables, indexes, and constraints.

---

## ER Diagram

```
┌─────────────┐       ┌──────────────────┐
│ organizations│◄──────┤ users            │
│ - id        │       │ - id             │
│ - name      │       │ - email          │
│ - domain    │       │ - organization_id│
│ - industry  │       │ - role           │
└─────────────┘       └─────────┬────────┘
       ▲                        │
       │                        │
       │              ┌─────────▼─────────┐
       │              │ assessments       │
       └──────────────┤ - id              │
                      │ - user_id         │
                      │ - organization_id │
                      │ - status          │
                      └─────────┬─────────┘
                                │
            ┌───────────────────┼───────────────────┐
            ▼                   ▼                   ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│ assessment_      │ │ assessment_      │ │ assessment_      │
│ responses        │ │ scores           │ │ summary          │
│ - assessment_id  │ │ - assessment_id  │ │ - assessment_id  │
│ - question_id    │ │ - category_id    │ │ - overall_score  │
│ - selected_opt   │ │ - percentage     │ │ - strengths      │
└──────────────────┘ └──────────────────┘ └──────────────────┘
         │                       │
         ▼                       ▼
┌──────────────────┐    ┌──────────────────┐
│ questions        │    │ categories       │
│ - id             │    │ - id             │
│ - category_id    ├───►│ - name           │
│ - question_text  │    │ - weight         │
└────────┬─────────┘    └──────────────────┘
         │
         ▼
┌──────────────────┐
│ question_options │
│ - id             │
│ - question_id    │
│ - maturity_level │
│ - score          │
└──────────────────┘
```

---

## Next Steps

1. Create migration files for all tables
2. Implement seed data scripts
3. Set up database initialization in Docker Compose
4. Configure database connection pools in each service
5. Implement ORM models (Prisma/TypeORM)
6. Create database backup scripts

This schema provides a solid foundation for building a scalable, multi-tenant Kubernetes operations maturity assessment tool!
