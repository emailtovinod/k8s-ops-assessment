# Kubernetes Operation Maturity Assessment

> **Measure. Improve. Excel.**

A cloud-native microservices application designed for CTO organizations to conduct comprehensive Kubernetes operations maturity assessments. Built to demonstrate enterprise-grade microservices architecture best practices.

## Overview

This professional assessment tool enables Cloud Native Architects to conduct discovery workshops and empowers organizations to perform detailed self-assessments of their Kubernetes operations maturity across 10 critical categories with 85 expert-designed questions.

## Key Features

### User Features
- **Self-Registration** - Quick sign-up with Name, Organization, and Email ID
- **Interactive Assessment** - 85 questions with 4-option maturity levels per question
- **Auto-Save Drafts** - Never lose your progress
- **Real-time Scoring** - Instant maturity level calculation (1-5 scale)
- **Visual Dashboards** - Radar charts, category breakdowns, and trend analysis
- **PDF Reports** - Professional, shareable assessment reports
- **Assessment History** - Track improvements over time

### Admin Features
- **Question Management** - Full CRUD operations on assessment questions
- **4-Option Editor** - Create questions with maturity levels (Initial → Optimizing)
- **User Management** - Activate, deactivate, and manage user accounts
- **Assessment Control** - Reset, release for editing, or finalize assessments
- **Organization Reports** - Aggregate results by organization for benchmarking
- **Bulk Import/Export** - JSON/CSV support for question management
- **Analytics Dashboard** - Track platform usage and maturity trends

### Enterprise Capabilities
- **Multi-Tenancy** - Organization-based data isolation
- **Role-Based Access** - User vs Admin permissions with JWT authentication
- **Assessment States** - Draft → Submitted → Under Review → Finalized workflow
- **Audit Logging** - Complete history of changes and actions
- **Professional UI** - Enterprise-grade interface suitable for C-level presentations

## Architecture

The application follows an **enhanced microservices architecture** with dual portals:

```
┌─────────────────┐  ┌─────────────────┐
│  User Portal    │  │  Admin Portal   │
│  (React SPA)    │  │  (React SPA)    │
└────────┬────────┘  └────────┬────────┘
         │                    │
         └────────┬───────────┘
                  │
           ┌──────▼──────┐
           │ API Gateway │
           │   (NGINX)   │
           └──────┬──────┘
                  │
      ┌───────────┼───────────┬───────────┬───────────┐
      │           │           │           │           │
┌─────▼────┐ ┌───▼────┐ ┌────▼────┐ ┌───▼────┐ ┌───▼────┐
│   Auth   │ │  User  │ │  Org.   │ │Assess. │ │Results │
│ Service  │ │Service │ │Service  │ │Service │ │Service │
└──────────┘ └────────┘ └─────────┘ └────────┘ └────────┘
```

**5 Microservices:**
1. **Auth Service** - JWT authentication, login, RBAC, password management
2. **User Service** - Self-registration, profile management
3. **Organization Service** - Multi-tenant support, aggregated reporting
4. **Assessment Service** - Question CRUD, 4-option format, version control
5. **Results Service** - Assessment state management, scoring, PDF reports

## Technology Stack

### Recommended Stack (MVP)

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Frontend** | React 18 + TypeScript + Vite | Single Page Application |
| **API Gateway** | NGINX Ingress Controller | Request routing, rate limiting |
| **Backend Services** | Node.js 20 + Express + TypeScript | Microservices implementation |
| **Database** | PostgreSQL 15 | Primary data store |
| **Cache** | Redis 7 | Session & response caching |
| **Monitoring** | Prometheus + Grafana | Metrics and dashboards |
| **Logging** | Loki + Promtail | Centralized logging |
| **Kubernetes** | Kind (local) | Container orchestration |
| **Deployment** | Helm Charts | Package management |

## Assessment Categories

The tool evaluates Kubernetes operations across **10 categories** with **~85 questions**:

1. **Container & Image Management** - Image lifecycle, registries, security scanning
2. **Cluster Architecture & Configuration** - HA, multi-tenancy, node management
3. **Networking & Service Mesh** - CNI, ingress, service mesh, DNS
4. **Security & Compliance** - RBAC, policies, secrets, compliance frameworks
5. **Observability & Monitoring** - Metrics, logs, traces, alerting
6. **CI/CD & GitOps** - Pipeline integration, GitOps practices, deployment strategies
7. **Resource Management** - Requests/limits, quotas, auto-scaling
8. **Disaster Recovery** - Backup/restore, HA, incident response
9. **Multi-tenancy & Governance** - Namespace isolation, policies, cost allocation
10. **FinOps & Cost Optimization** - Cost visibility, rightsizing, efficiency

## Maturity Levels

- **Level 1: Initial (0-20%)** - Ad-hoc, reactive processes
- **Level 2: Developing (21-40%)** - Basic practices emerging
- **Level 3: Defined (41-60%)** - Standardized processes
- **Level 4: Managed (61-80%)** - Measured and controlled
- **Level 5: Optimizing (81-100%)** - Continuous improvement focus

## Project Structure

```
kubernetes-ops-assessment/
├── frontend/                    # React frontend application
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── pages/              # Page components
│   │   ├── services/           # API clients
│   │   ├── hooks/              # Custom React hooks
│   │   ├── types/              # TypeScript types
│   │   └── utils/              # Utility functions
│   ├── Dockerfile
│   └── package.json
├── services/
│   ├── assessment-service/     # Assessment questionnaire management
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   └── utils/
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── results-service/        # Results calculation and storage
│   │   ├── src/
│   │   ├── Dockerfile
│   │   └── package.json
│   └── user-service/           # Session and user management
│       ├── src/
│       ├── Dockerfile
│       └── package.json
├── kubernetes/
│   ├── base/                   # Base Kubernetes manifests
│   ├── overlays/               # Kustomize overlays
│   │   ├── local/
│   │   ├── dev/
│   │   └── prod/
│   └── helm-charts/            # Helm charts
├── database/
│   ├── migrations/             # Database migrations
│   └── seeds/                  # Seed data (sample questions)
├── monitoring/
│   ├── prometheus/
│   ├── grafana/
│   │   └── dashboards/         # Custom dashboards
│   └── loki/
├── docs/                       # Additional documentation
├── scripts/                    # Utility scripts
│   ├── setup-kind.sh
│   ├── deploy.sh
│   └── teardown.sh
├── ARCHITECTURE.md             # Detailed architecture documentation
├── STACK_COMPARISON.md         # Technology stack comparison
└── README.md                   # This file
```

## Quick Start

### Prerequisites

- Docker 24+ and Docker Compose
- Node.js 20+ (for local development)
- kubectl 1.28+
- Kind 0.20+ (or Minikube)
- 8GB RAM minimum (16GB recommended)
- Helm 3.12+ (optional - only for operators)

### Option 1: Local Development with Docker Compose (Fastest)

```bash
# Clone repository
git clone <repository-url>
cd kubernetes-ops-assessment

# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Initialize database
docker exec -i k8s-assessment-postgres psql -U k8sassessment -d k8sassessment < database/init.sql

# Check status
docker-compose ps
```

**Access:**
- PostgreSQL: `localhost:5432` (user: k8sassessment, password: devpassword)
- Redis: `localhost:6379`

---

### Option 2: Kubernetes with StatefulSets (Recommended - No Helm)

```bash
# 1. Create Kind cluster
./scripts/setup-kind.sh

# 2. Deploy infrastructure and application
./scripts/deploy-to-kind-statefulset.sh

# 3. Access application
kubectl port-forward -n k8s-assessment svc/user-portal 3100:80
kubectl port-forward -n k8s-assessment svc/admin-portal 3200:80
```

**Features:**
- ✅ No Helm dependencies
- ✅ Official PostgreSQL and Redis images
- ✅ Production-ready StatefulSets
- ✅ Automated setup and initialization

---

### Option 3: Quick Deployment Script

```bash
# 1. Create Kind cluster
./scripts/setup-kind.sh

# 2. Deploy everything (PostgreSQL, Redis, Application)
./scripts/deploy-to-kind.sh

# 3. Access application
kubectl port-forward -n k8s-assessment svc/user-portal 3100:80
```

**Note:** The deploy-to-kind.sh script now uses StatefulSets instead of Helm charts for better reliability.

---

### Option 4: Production with Operators (Advanced)

```bash
# Install CloudNativePG for PostgreSQL
kubectl apply -f https://raw.githubusercontent.com/cloudnative-pg/cloudnative-pg/release-1.21/releases/cnpg-1.21.0.yaml

# Install Redis Operator
helm repo add spotahome https://spotahome.github.io/redis-operator
helm install redis-operator spotahome/redis-operator -n k8s-assessment

# Deploy clusters
kubectl apply -f kubernetes/base/postgres/cloudnativepg-cluster.yaml
kubectl apply -f kubernetes/base/redis/redis-failover.yaml
```

**See [ALTERNATIVE_DEPLOYMENTS.md](./ALTERNATIVE_DEPLOYMENTS.md) for 7 PostgreSQL and 6 Redis deployment options**

---

### Default Credentials

**Admin User:**
- Email: `admin@k8sassessment.local`
- Password: `Admin123!`

**Database:**
- User: `k8sassessment`
- Password: `devpassword` (change in production)

## Development

### Local Development (without Kubernetes)

```bash
# Start infrastructure
docker-compose up -d postgres redis

# Terminal 1 - Assessment Service
cd services/assessment-service
npm install
npm run dev

# Terminal 2 - Results Service
cd services/results-service
npm install
npm run dev

# Terminal 3 - Frontend
cd frontend
npm install
npm run dev
```

### Build Docker Images

```bash
# Build all images
docker-compose build

# Or build individually
docker build -t k8s-assessment-frontend:latest ./frontend
docker build -t k8s-assessment-service:latest ./services/assessment-service
docker build -t k8s-results-service:latest ./services/results-service
```

### Run Tests

```bash
# Frontend tests
cd frontend && npm test

# Backend service tests
cd services/assessment-service && npm test
cd services/results-service && npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e
```

## Deployment

### Local Kubernetes (Kind)

```bash
# Create cluster with ingress support
kind create cluster --config kubernetes/kind-config.yaml

# Load images into Kind
kind load docker-image k8s-assessment-frontend:latest
kind load docker-image k8s-assessment-service:latest
kind load docker-image k8s-results-service:latest

# Deploy
helm upgrade --install k8s-assessment ./kubernetes/helm-charts/k8s-assessment
```

### Production Considerations

For production deployments:
- Use managed Kubernetes (EKS, GKE, AKS)
- Implement TLS/SSL certificates
- Configure external database (RDS, Cloud SQL)
- Set up CI/CD pipeline
- Configure backup and disaster recovery
- Implement network policies
- Enable pod security policies
- Configure resource requests/limits
- Set up horizontal pod autoscaling

## Monitoring & Observability

### Access Grafana Dashboards

```bash
kubectl port-forward svc/kube-prometheus-stack-grafana 3001:80

# Default credentials
Username: admin
Password: prom-operator
```

### Pre-built Dashboards

- **Application Overview** - Request rate, latency, error rate
- **Kubernetes Cluster** - Node metrics, pod health
- **PostgreSQL** - Query performance, connections
- **Redis** - Cache hit rate, memory usage
- **Custom Business Metrics** - Assessments completed, score distribution

### Access Prometheus

```bash
kubectl port-forward svc/kube-prometheus-stack-prometheus 9090:9090
```

### View Logs (Loki)

```bash
# Access via Grafana > Explore > Loki
# Or use LogCLI
logcli query '{app="assessment-service"}'
```

## API Documentation

Complete API documentation is available in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

### Quick Reference

**Auth Service (Port 3000)**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login with JWT
- `POST /api/auth/logout` - User logout
- `POST /api/auth/password-reset/request` - Request password reset
- `POST /api/auth/password-reset/confirm` - Confirm password reset
- `POST /api/auth/verify-email` - Verify email address
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/verify` - Verify token validity

**Assessment Service (Port 3003)**
- `POST /api/assessments` - Create new assessment or get existing draft
- `GET /api/assessments/in-progress` - Get user's in-progress assessment
- `GET /api/assessments/:id` - Get assessment details
- `GET /api/assessments/:id/current` - Get current question with progress
- `POST /api/assessments/:id/answer` - Submit answer to question
- `POST /api/assessments/:id/complete` - Complete assessment
- `GET /api/assessments/meta/categories` - Get all categories
- `GET /api/assessments/meta/categories/:id/questions` - Get questions by category

**Results Service (Port 3004)**
- `POST /api/results/:id/calculate` - Calculate and store scores
- `GET /api/results/:id/report` - Get full assessment report (JSON)
- `GET /api/results/:id/report/pdf` - Download PDF report
- `GET /api/results/:id/recommendations` - Get recommendations

### Environment Variables

**Auth Service:**
- `JWT_SECRET` - Secret key for JWT signing (required in production)
- `JWT_EXPIRES_IN` - Access token expiration (default: '15m')
- `REFRESH_TOKEN_EXPIRES_IN` - Refresh token expiration (default: '7d')
- `EMAIL_VERIFICATION_REQUIRED` - Enable email verification (default: 'false')
- `DATABASE_URL` - PostgreSQL connection string
- `CORS_ORIGIN` - Allowed CORS origin (default: 'http://localhost:3100')

**Assessment & Results Services:**
- `DATABASE_URL` - PostgreSQL connection string
- `CORS_ORIGIN` - Allowed CORS origin
- `PORT` - Service port (3003 for assessment, 3004 for results)

## Design Patterns Demonstrated

This project showcases the following microservices patterns:

1. **API Gateway Pattern** - Centralized entry point via NGINX Ingress
2. **Database per Service** - Each service has its own database schema
3. **Service Discovery** - Kubernetes DNS for service-to-service communication
4. **Circuit Breaker** - Resilience patterns with timeout and retries
5. **Sidecar Pattern** - Logging and monitoring agents
6. **Health Check Pattern** - Liveness and readiness probes
7. **Configuration Externalization** - ConfigMaps and Secrets
8. **Aggregator Pattern** - Results service aggregates data
9. **Event-Driven Architecture** - Async processing with message queues
10. **CQRS** - Read/write separation in Results service

## Contributing

This is a demonstration/workshop tool. Contributions welcome:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - feel free to use for workshops and demonstrations.

## Support

For questions or issues:
- Create an issue in the repository
- Contact the architecture team

## Implementation Status

### ✅ Completed (75% Overall)

**Architecture & Design (100%)**
- ✅ Complete microservices architecture (5 services)
- ✅ Enhanced architecture with auth, admin, multi-org
- ✅ Professional UX/UI design system
- ✅ Database schema with 20+ tables including password_reset_tokens and recommendations
- ✅ Sample questionnaire with 85 questions (4 options each)

**Infrastructure (100%)**
- ✅ Docker Compose for local development
- ✅ PostgreSQL StatefulSet deployment
- ✅ Redis StatefulSet deployment
- ✅ Alternative deployment options (7 PostgreSQL, 6 Redis)
- ✅ Kind cluster setup scripts
- ✅ Automated deployment scripts
- ✅ Kubernetes manifest samples

**Database (100%)**
- ✅ Complete schema with init.sql
- ✅ Users, organizations, categories, questions, assessments
- ✅ Password reset tokens table
- ✅ Recommendations table with global and category-specific recommendations
- ✅ Assessment state machine
- ✅ Seed data with admin user

**Backend Services (100%)**
- ✅ **Auth Service** - Complete with registration, login, password reset, email verification, JWT tokens
- ✅ **Assessment Service** - Complete with assessment CRUD, question navigation, progress tracking, auto-save
- ✅ **Results Service** - Complete with scoring calculation, recommendations engine, PDF report generation
- ✅ All services with health checks and database connectivity
- ✅ Comprehensive error handling and validation
- ✅ Rate limiting for auth endpoints
- ✅ 4-option question format
- ✅ Assessment state machine
- ✅ Seed data with admin user

**Shared Components (100%)**
- ✅ TypeScript type definitions
- ✅ JWT authentication middleware
- ✅ RBAC middleware

### 🚧 Requires Implementation (25%)

**Frontend Applications (30%)**
- 🚧 User Portal (structure & design ready, needs API integration)
- 🚧 Admin Portal (structure & design ready, needs API integration)
- 🚧 Authentication pages and context
- 🚧 Assessment wizard with real-time progress
- 🚧 Results visualization and PDF download

**Deployment (40%)**
- 🚧 Dockerfiles for all services
- 🚧 Complete Kubernetes manifests
- 🚧 Helm charts
- 🚧 Monitoring dashboards

**See [DEPLOYMENT_STATUS.md](./DEPLOYMENT_STATUS.md) for detailed progress and implementation plan**

---

## Roadmap

### Phase 1: Foundation (✅ Complete)
- [x] Architecture design
- [x] Database schema
- [x] UX/UI design system
- [x] Deployment infrastructure
- [x] Alternative deployment options
- [x] Comprehensive documentation

### Phase 2: Core Implementation (In Progress)
- [ ] Backend services implementation
- [ ] Frontend applications implementation
- [ ] Dockerfiles and images
- [ ] Complete Kubernetes manifests
- [ ] End-to-end testing

### Phase 3: Enhancement
- [ ] User authentication flows
- [ ] PDF report generation
- [ ] Enhanced analytics
- [ ] Email notifications
- [ ] Historical tracking

### Phase 4: Advanced Features
- [ ] Service mesh integration (Istio)
- [ ] Advanced security (OPA policies)
- [ ] Multi-cluster support
- [ ] ML-based insights
- [ ] Mobile app

---

## Documentation

### Architecture & Design
- [Architecture Overview](./ARCHITECTURE.md) - Base microservices architecture
- [Enhanced Architecture](./ARCHITECTURE_ENHANCED.md) - Complete 5-service architecture with auth
- [Database Schema](./DATABASE_SCHEMA.md) - Complete PostgreSQL schema (20+ tables)
- [UX/UI Design](./UX_UI_DESIGN.md) - Professional design system with wireframes
- [Stack Comparison](./STACK_COMPARISON.md) - Technology choices and rationale

### Deployment & Operations
- [Implementation Guide](./IMPLEMENTATION_GUIDE.md) - Complete deployment guide (500+ lines)
- [Deployment Status](./DEPLOYMENT_STATUS.md) - Current status and implementation plan
- [Alternative Deployments](./ALTERNATIVE_DEPLOYMENTS.md) - PostgreSQL & Redis alternatives

### Assessment Content
- [Sample Questionnaire](./SAMPLE_QUESTIONNAIRE.md) - 85 questions with 4-option format

### Quick Reference
```
├── ARCHITECTURE.md              - Base architecture
├── ARCHITECTURE_ENHANCED.md     - Enhanced with auth/admin/multi-org
├── DATABASE_SCHEMA.md           - Complete DB schema
├── UX_UI_DESIGN.md             - Design system & wireframes
├── IMPLEMENTATION_GUIDE.md      - Deployment instructions
├── DEPLOYMENT_STATUS.md         - Progress tracking
├── ALTERNATIVE_DEPLOYMENTS.md   - PostgreSQL/Redis options
├── SAMPLE_QUESTIONNAIRE.md      - Assessment questions
└── STACK_COMPARISON.md          - Technology analysis
```

---

## Deployment Options Summary

| Option | Setup | Complexity | Production Ready | Use Case |
|--------|-------|------------|------------------|----------|
| **Docker Compose** | 5 min | Low | Dev/Test | Local development |
| **StatefulSets** | 10 min | Low | Yes | Local K8s, self-hosted |
| **Quick Script** | 10 min | Low | Yes | Automated deployment |
| **Operators** | 20 min | Medium | Yes | Production self-hosted |
| **Cloud Managed** | 5 min | Low | Yes | Production cloud |

**Recommendation**: Start with **Docker Compose** for development, use **StatefulSets** or **Quick Script** for local Kubernetes, and **Operators** or **Cloud Managed** for production.

**Note:** All deployment options now use official PostgreSQL and Redis images via StatefulSets. Bitnami Helm charts are no longer used as they have been deprecated.

---

## Authors

**Senior Cloud Native Architect**
Cloud Native Architecture Team

---

**Built with ☁️ for Cloud Native Architects**
