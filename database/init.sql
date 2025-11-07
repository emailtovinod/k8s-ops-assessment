-- K8s Operations Maturity Assessment - Database Initialization
-- This script creates all tables and inserts seed data

-- =====================================================
-- USERS & AUTHENTICATION
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
    CONSTRAINT chk_role CHECK (role IN ('user', 'admin'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_users_role ON users(role);

-- Refresh tokens
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    revoked_at TIMESTAMP,
    is_revoked BOOLEAN DEFAULT false
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- =====================================================
-- ORGANIZATIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
    CONSTRAINT chk_size CHECK (size IN ('small', 'medium', 'large', 'enterprise'))
);

CREATE INDEX idx_organizations_name ON organizations(name);
CREATE INDEX idx_organizations_slug ON organizations(slug);

-- Organization stats
CREATE TABLE IF NOT EXISTS organization_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    total_users INT DEFAULT 0,
    total_assessments INT DEFAULT 0,
    completed_assessments INT DEFAULT 0,
    average_maturity_level DECIMAL(3,2),
    last_assessment_date TIMESTAMP,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- USER PROFILES
-- =====================================================

CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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

-- =====================================================
-- ASSESSMENT CATEGORIES & QUESTIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
    CONSTRAINT chk_weight_positive CHECK (weight > 0)
);

CREATE INDEX idx_categories_active ON categories(is_active);
CREATE INDEX idx_categories_order ON categories(display_order);

-- Questions
CREATE TABLE IF NOT EXISTS questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    description TEXT,
    help_text TEXT,
    display_order INT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    version INT DEFAULT 1,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_question_text_length CHECK (char_length(question_text) > 10)
);

CREATE INDEX idx_questions_category ON questions(category_id);
CREATE INDEX idx_questions_active ON questions(is_active);

-- Question options (4 per question)
CREATE TABLE IF NOT EXISTS question_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- Question history
CREATE TABLE IF NOT EXISTS question_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES users(id),
    change_type VARCHAR(50) NOT NULL,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_change_type CHECK (change_type IN ('create', 'update', 'delete', 'activate', 'deactivate'))
);

CREATE INDEX idx_question_history_question ON question_history(question_id);

-- =====================================================
-- ASSESSMENTS & RESULTS
-- =====================================================

CREATE TABLE IF NOT EXISTS assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    progress_percentage INT DEFAULT 0,
    started_at TIMESTAMP DEFAULT NOW(),
    submitted_at TIMESTAMP,
    completed_at TIMESTAMP,
    last_modified_at TIMESTAMP DEFAULT NOW(),
    admin_notes TEXT,
    locked_by UUID REFERENCES users(id),
    locked_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_status CHECK (status IN ('draft', 'submitted', 'under_review', 'released', 'finalized')),
    CONSTRAINT chk_progress CHECK (progress_percentage BETWEEN 0 AND 100)
);

CREATE INDEX idx_assessments_user ON assessments(user_id);
CREATE INDEX idx_assessments_organization ON assessments(organization_id);
CREATE INDEX idx_assessments_status ON assessments(status);

-- Assessment responses
CREATE TABLE IF NOT EXISTS assessment_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id),
    selected_option_id UUID NOT NULL REFERENCES question_options(id),
    score INT NOT NULL,
    answered_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(assessment_id, question_id)
);

CREATE INDEX idx_responses_assessment ON assessment_responses(assessment_id);
CREATE INDEX idx_responses_question ON assessment_responses(question_id);

-- Assessment scores (by category)
CREATE TABLE IF NOT EXISTS assessment_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id),
    total_questions INT NOT NULL,
    answered_questions INT NOT NULL,
    total_score INT NOT NULL,
    max_possible_score INT NOT NULL,
    weighted_score DECIMAL(5,2) NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    maturity_level INT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_maturity_level_scores CHECK (maturity_level BETWEEN 1 AND 5),
    CONSTRAINT chk_percentage CHECK (percentage BETWEEN 0 AND 100),
    UNIQUE(assessment_id, category_id)
);

CREATE INDEX idx_scores_assessment ON assessment_scores(assessment_id);
CREATE INDEX idx_scores_category ON assessment_scores(category_id);

-- Assessment summary
CREATE TABLE IF NOT EXISTS assessment_summary (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- Organization reports
CREATE TABLE IF NOT EXISTS organization_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id),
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

-- Password reset tokens (separate table for better token management)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_password_reset_user ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_token ON password_reset_tokens(token);
CREATE INDEX idx_password_reset_expires ON password_reset_tokens(expires_at);

-- Recommendations (for maturity level guidance)
CREATE TABLE IF NOT EXISTS recommendations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    maturity_level INT NOT NULL,
    recommendation_text TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'medium',
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_rec_maturity CHECK (maturity_level BETWEEN 1 AND 5),
    CONSTRAINT chk_rec_priority CHECK (priority IN ('low', 'medium', 'high', 'critical'))
);

CREATE INDEX idx_recommendations_category ON recommendations(category_id);
CREATE INDEX idx_recommendations_maturity ON recommendations(maturity_level);

-- =====================================================
-- SEED DATA
-- =====================================================

-- Create system organization
INSERT INTO organizations (id, name, slug, domain, industry, size, country) VALUES
('11111111-1111-1111-1111-111111111111', 'System', 'system', 'k8sassessment.local', 'Technology', 'small', 'USA')
ON CONFLICT (id) DO NOTHING;

-- Create default admin user (password: Admin123!)
-- Hash generated with bcrypt cost factor 12
INSERT INTO users (id, email, password_hash, name, organization_id, role, email_verified) VALUES
('11111111-1111-1111-1111-111111111111',
 'admin@k8sassessment.local',
 '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIeSZwj3.u',
 'System Administrator',
 '11111111-1111-1111-1111-111111111111',
 'admin',
 true)
ON CONFLICT (id) DO NOTHING;

-- Create categories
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
('caaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'FinOps & Cost Optimization', 'finops', 'Cost visibility, rightsizing', 0.7, 10, 'cost', '#f9a825')
ON CONFLICT (id) DO NOTHING;

-- Sample question (Security - RBAC)
INSERT INTO questions (id, category_id, question_text, description, display_order) VALUES
('11111111-1111-1111-1111-111111111111',
 'c4444444-4444-4444-4444-444444444444',
 'How is Role-Based Access Control (RBAC) implemented in your Kubernetes clusters?',
 'Assess the maturity of RBAC implementation and access control policies',
 1)
ON CONFLICT (id) DO NOTHING;

-- Question options
INSERT INTO question_options (question_id, option_text, maturity_level, score, description, display_order) VALUES
('11111111-1111-1111-1111-111111111111',
 'No RBAC configured; all users have cluster-admin access or use default service accounts',
 1, 25,
 'Initial - Significant security risk with overly permissive access',
 1),
('11111111-1111-1111-1111-111111111111',
 'Basic RBAC with namespace-level roles for different teams, but no regular audits',
 2, 50,
 'Developing - Some access control implemented but not comprehensive',
 2),
('11111111-1111-1111-1111-111111111111',
 'Comprehensive RBAC with principle of least privilege, regularly audited, and documented',
 3, 75,
 'Defined - Good security posture with documented policies and regular reviews',
 3),
('11111111-1111-1111-1111-111111111111',
 'Advanced RBAC with automated policy enforcement, SSO/IdP integration, continuous compliance monitoring, and audit logging',
 4, 100,
 'Optimizing - Enterprise-grade security with full automation and continuous improvement',
 4)
ON CONFLICT DO NOTHING;

-- Sample recommendations for Security category
INSERT INTO recommendations (category_id, maturity_level, recommendation_text, priority) VALUES
('c4444444-4444-4444-4444-444444444444', 1, 'Implement basic RBAC with namespace-level roles. Start by defining roles for different teams and removing cluster-admin access where not necessary.', 'critical'),
('c4444444-4444-4444-4444-444444444444', 2, 'Conduct regular RBAC audits and document access control policies. Implement the principle of least privilege across all services.', 'high'),
('c4444444-4444-4444-4444-444444444444', 3, 'Integrate with enterprise SSO/IdP solutions. Set up automated compliance monitoring and implement pod security policies.', 'medium'),
('c4444444-4444-4444-4444-444444444444', 4, 'Implement continuous security scanning, automated policy enforcement, and advanced threat detection. Consider service mesh integration for mTLS.', 'low'),
-- Global recommendations
(NULL, 1, 'Focus on establishing foundational practices across all categories. Prioritize security and observability as your first steps.', 'high'),
(NULL, 2, 'Standardize your processes and begin documentation. Implement basic automation for repetitive tasks.', 'medium'),
(NULL, 3, 'Optimize your existing practices and focus on monitoring and metrics. Begin advanced automation initiatives.', 'medium'),
(NULL, 4, 'Implement continuous improvement practices. Leverage advanced features like service mesh, GitOps, and AI-driven insights.', 'low'),
(NULL, 5, 'Maintain excellence through innovation. Share your practices with the community and contribute to ecosystem improvements.', 'low')
ON CONFLICT DO NOTHING;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Database initialized successfully!';
    RAISE NOTICE '📊 Created tables for users, organizations, categories, questions, and assessments';
    RAISE NOTICE '👤 Default admin user: admin@k8sassessment.local / Admin123!';
    RAISE NOTICE '📝 Created 10 categories and sample questions';
END $$;
