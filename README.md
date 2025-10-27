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
- Helm 3.12+
- Kind 0.20+ (or Minikube)
- 8GB RAM minimum (16GB recommended)

### 1. Clone Repository

```bash
git clone <repository-url>
cd kubernetes-ops-assessment
```

### 2. Create Kind Cluster

```bash
./scripts/setup-kind.sh
```

### 3. Deploy Infrastructure

```bash
# Deploy PostgreSQL
helm install postgres bitnami/postgresql -f kubernetes/helm-charts/postgres-values.yaml

# Deploy Redis
helm install redis bitnami/redis -f kubernetes/helm-charts/redis-values.yaml

# Deploy monitoring stack
helm install kube-prometheus-stack prometheus-community/kube-prometheus-stack
```

### 4. Deploy Application

```bash
# Using Helm
helm install k8s-assessment ./kubernetes/helm-charts/k8s-assessment

# Or using kubectl with Kustomize
kubectl apply -k kubernetes/overlays/local
```

### 5. Access Application

```bash
# Frontend
kubectl port-forward svc/frontend 3000:80

# Grafana
kubectl port-forward svc/kube-prometheus-stack-grafana 3001:80

# Open browser
open http://localhost:3000
```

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

### Assessment Service API

- `GET /api/v1/assessments` - List all assessment templates
- `GET /api/v1/assessments/{id}` - Get specific assessment
- `GET /api/v1/questions` - Get questions by category
- `GET /api/v1/categories` - List all categories

### Results Service API

- `POST /api/v1/results` - Submit assessment results
- `GET /api/v1/results/{sessionId}` - Get assessment results
- `GET /api/v1/results/{sessionId}/report` - Generate PDF report
- `GET /api/v1/analytics` - Aggregate analytics

Full API documentation available at: `http://localhost:8080/api/docs`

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

## Roadmap

### Phase 1: MVP (Current)
- [x] Architecture design
- [ ] Basic frontend UI
- [ ] Assessment service
- [ ] Results service
- [ ] Local Kubernetes deployment

### Phase 2: Enhancement
- [ ] User authentication
- [ ] PDF report generation
- [ ] Enhanced analytics
- [ ] Multi-language support
- [ ] Historical tracking

### Phase 3: Advanced
- [ ] Service mesh integration (Istio)
- [ ] Advanced security (OPA policies)
- [ ] Multi-cluster support
- [ ] SaaS version
- [ ] Mobile app

## Authors

**Senior Cloud Native Architect**
Cloud Native Architecture Team

---

## Documentation

- [Architecture Details](./ARCHITECTURE.md) - Comprehensive architecture guide
- [Stack Comparison](./STACK_COMPARISON.md) - Technology choices and rationale
- [API Documentation](./docs/API.md) - Detailed API specs
- [Deployment Guide](./docs/DEPLOYMENT.md) - Production deployment guide
- [Development Guide](./docs/DEVELOPMENT.md) - Developer setup guide

---

**Built with ☁️ for Cloud Native Architects**
