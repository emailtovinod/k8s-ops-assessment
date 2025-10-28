# Implementation Guide - Production-Ready Deployment

This guide provides step-by-step instructions to deploy the complete Kubernetes Operation Maturity Assessment application.

## Project Structure Created

```
kubernetes-ops-assessment/
├── frontend/
│   ├── user-portal/          # React user-facing application
│   └── admin-portal/         # React admin application
├── services/
│   ├── auth-service/         # JWT authentication & RBAC
│   ├── user-service/         # User management & registration
│   ├── organization-service/ # Multi-tenant org management
│   ├── assessment-service/   # Question CRUD & management
│   └── results-service/      # Scoring & reporting
├── shared/                   # Shared types & middleware
├── database/                 # Migrations & seeds
├── kubernetes/              # K8s manifests & Helm charts
├── scripts/                 # Deployment scripts
└── docker-compose.yml       # Local development setup
```

## Prerequisites

- Node.js 20+
- Docker & Docker Compose
- kubectl 1.28+
- Kind 0.20+ or Minikube
- Helm 3.12+
- 16GB RAM recommended

## Quick Start - Local Development

### 1. Clone and Setup

```bash
cd kubernetes-ops-assessment

# Install dependencies for all services (run this script)
./scripts/install-dependencies.sh
```

### 2. Start Infrastructure with Docker Compose

```bash
# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Wait for services to be healthy
docker-compose ps

# Run database migrations
npm run migrate
```

### 3. Start All Services

```bash
# Terminal 1 - Auth Service
cd services/auth-service
npm run dev

# Terminal 2 - User Service
cd services/user-service
npm run dev

# Terminal 3 - Organization Service
cd services/organization-service
npm run dev

# Terminal 4 - Assessment Service
cd services/assessment-service
npm run dev

# Terminal 5 - Results Service
cd services/results-service
npm run dev

# Terminal 6 - User Portal
cd frontend/user-portal
npm run dev

# Terminal 7 - Admin Portal
cd frontend/admin-portal
npm run dev
```

**OR use Docker Compose for everything:**

```bash
docker-compose up
```

### 4. Access Applications

- **User Portal**: http://localhost:3100
- **Admin Portal**: http://localhost:3200
- **API Gateway**: http://localhost:8080

**Default Admin Credentials:**
- Email: admin@k8sassessment.local
- Password: Admin123!

## Production Deployment - Kubernetes

### Option 1: Kind (Local Kubernetes)

```bash
# Create Kind cluster with ingress support
./scripts/setup-kind.sh

# Deploy application
./scripts/deploy-to-kind.sh

# Access application
kubectl port-forward -n k8s-assessment svc/user-portal 3100:80
kubectl port-forward -n k8s-assessment svc/admin-portal 3200:80
```

### Option 2: StatefulSet Deployment (Recommended - No Helm)

```bash
# Deploy PostgreSQL and Redis using StatefulSets
kubectl apply -f kubernetes/base/postgres/statefulset.yaml
kubectl apply -f kubernetes/base/redis/statefulset.yaml

# Wait for infrastructure to be ready
kubectl wait --for=condition=ready pod -l app=postgres -n k8s-assessment --timeout=300s
kubectl wait --for=condition=ready pod -l app=redis -n k8s-assessment --timeout=300s

# Initialize database
kubectl cp database/init.sql k8s-assessment/postgres-0:/tmp/
kubectl exec -it postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment -f /tmp/init.sql

# Deploy application
kubectl apply -k kubernetes/overlays/local
```

**Note:** StatefulSets use official PostgreSQL and Redis images, no Helm dependencies required.

### Option 3: kubectl with Kustomize

```bash
# Deploy to local environment
kubectl apply -k kubernetes/overlays/local

# Deploy to production
kubectl apply -k kubernetes/overlays/prod
```

## Service Architecture

### 1. Auth Service (Port 3000)

**Endpoints:**
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh JWT token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/verify` - Verify token

**Environment Variables:**
```env
PORT=3000
DATABASE_URL=postgresql://user:pass@localhost:5432/k8sassessment
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
```

### 2. User Service (Port 3001)

**Endpoints:**
- `POST /api/v1/users/register` - Self-registration
- `GET /api/v1/users/profile` - Get user profile
- `PUT /api/v1/users/profile` - Update profile
- `GET /api/v1/admin/users` - List all users (admin)
- `PUT /api/v1/admin/users/:id` - Update user (admin)

### 3. Organization Service (Port 3002)

**Endpoints:**
- `POST /api/v1/organizations` - Create organization
- `GET /api/v1/organizations/:id` - Get organization
- `GET /api/v1/organizations/:id/stats` - Organization stats
- `GET /api/v1/organizations/:id/reports` - Aggregated reports

### 4. Assessment Service (Port 3003)

**Endpoints:**
- `GET /api/v1/questions` - Get all questions
- `GET /api/v1/questions/category/:id` - Get by category
- `POST /api/v1/admin/questions` - Create question (admin)
- `PUT /api/v1/admin/questions/:id` - Update question (admin)
- `DELETE /api/v1/admin/questions/:id` - Delete question (admin)

### 5. Results Service (Port 3004)

**Endpoints:**
- `POST /api/v1/assessments/start` - Start assessment
- `PUT /api/v1/assessments/:id/response` - Save response
- `POST /api/v1/assessments/:id/submit` - Submit assessment
- `GET /api/v1/assessments/:id/results` - Get results
- `GET /api/v1/admin/assessments` - List all (admin)
- `PUT /api/v1/admin/assessments/:id/reset` - Reset (admin)

## Database Setup

### Schema Overview

**5 Service Databases:**
1. **auth_db**: users, refresh_tokens, audit_logs
2. **user_db**: user_profiles
3. **organization_db**: organizations, organization_stats
4. **assessment_db**: categories, questions, question_options
5. **results_db**: assessments, assessment_responses, assessment_scores

### Run Migrations

```bash
# Run all migrations
npm run migrate

# Rollback
npm run migrate:down

# Create new migration
npm run migrate:create my-migration
```

### Seed Data

```bash
# Seed database with sample data
npm run seed

# This creates:
# - Default admin user
# - 10 categories
# - 85 sample questions with 4 options each
# - Sample organizations
```

## Frontend Applications

### User Portal (React + TypeScript + Vite)

**Key Features:**
- Self-registration flow
- Login with JWT
- Assessment wizard with 85 questions
- 4-option selection per question
- Progress tracking
- Results dashboard with charts
- PDF report download

**Pages:**
- `/` - Landing page
- `/register` - Registration
- `/login` - Login
- `/dashboard` - User dashboard
- `/assessment/:id` - Take assessment
- `/results/:id` - View results

### Admin Portal (React + TypeScript + Vite)

**Key Features:**
- Admin authentication
- Question CRUD interface
- 4-option question editor
- User management table
- Organization reports
- Assessment state management
- Analytics dashboard

**Pages:**
- `/admin` - Admin dashboard
- `/admin/questions` - Question management
- `/admin/questions/:id/edit` - Question editor
- `/admin/users` - User management
- `/admin/organizations` - Organization management
- `/admin/assessments` - All assessments
- `/admin/reports` - Reports & analytics

## Configuration Files

### TypeScript Configuration (tsconfig.json)

All services use the same base configuration:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Environment Variables

Create `.env` files for each service based on `.env.example`:

```env
# Common for all services
NODE_ENV=development
DATABASE_URL=postgresql://k8sassessment:devpassword@localhost:5432/k8sassessment
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key-change-in-production

# Service-specific
PORT=3000  # Different for each service
```

## Docker Images

### Multi-stage Build Example

All services use optimized multi-stage builds:

```dockerfile
# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
RUN npm ci --production
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

### Build All Images

```bash
# Build all service images
./scripts/build-images.sh

# Or individually
docker build -t k8s-assessment/auth-service:latest ./services/auth-service
docker build -t k8s-assessment/user-service:latest ./services/user-service
# ... etc
```

## Kubernetes Deployment

### Namespace

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: k8s-assessment
  labels:
    app: k8s-assessment
```

### Each Service Gets:

1. **Deployment** - ReplicaSet with 3 replicas
2. **Service** - ClusterIP for internal access
3. **ConfigMap** - Non-sensitive configuration
4. **Secret** - Sensitive data (DB passwords, JWT secrets)
5. **HPA** - Horizontal Pod Autoscaler
6. **NetworkPolicy** - Restrict pod-to-pod communication

### Ingress Configuration

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: k8s-assessment-ingress
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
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
      # ... other services
```

## Monitoring & Observability

### Prometheus + Grafana

```bash
# Install kube-prometheus-stack
helm install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace

# Access Grafana
kubectl port-forward -n monitoring svc/kube-prometheus-stack-grafana 3000:80

# Default credentials: admin / prom-operator
```

### Application Metrics

Each service exposes metrics at `/metrics`:
- Request rate, latency, error rate
- Database connection pool stats
- Custom business metrics

### Logging with Loki

```bash
# Install Loki stack
helm install loki grafana/loki-stack \
  --namespace monitoring

# View logs in Grafana > Explore > Loki
```

## CI/CD Pipeline

### GitHub Actions Workflow

```yaml
name: Build and Deploy

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm test

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: docker/build-push-action@v4
        with:
          context: ./services/auth-service
          push: true
          tags: myregistry/auth-service:${{ github.sha }}
      # ... build other services

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: kubectl apply -k kubernetes/overlays/prod
```

## Testing

### Run Tests

```bash
# Unit tests for all services
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage report
npm run test:coverage
```

## Troubleshooting

### Common Issues

**1. Database Connection Failed**
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Test connection
psql postgresql://k8sassessment:devpassword@localhost:5432/k8sassessment
```

**2. Services Not Starting**
```bash
# Check logs
docker-compose logs auth-service

# In Kubernetes
kubectl logs -n k8s-assessment deployment/auth-service
```

**3. JWT Token Issues**
```bash
# Verify JWT_SECRET is set consistently across all services
kubectl get secret -n k8s-assessment k8s-assessment-secrets -o yaml
```

**4. Frontend Cannot Connect to Backend**
```bash
# Check API_URL environment variable
echo $VITE_API_URL

# Verify ingress is working
kubectl get ingress -n k8s-assessment
```

## Performance Optimization

### Database Indexing

All critical columns are indexed:
- `users.email` (unique index)
- `questions.category_id` (foreign key index)
- `assessments.user_id`, `assessments.organization_id`
- `assessment_responses.assessment_id`

### Caching Strategy

- **Redis** for session storage and JWT token blacklist
- **HTTP caching** with appropriate Cache-Control headers
- **Query result caching** for frequently accessed data

### Resource Limits

```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "250m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

## Security Hardening

### Production Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT secret (32+ characters)
- [ ] Enable HTTPS/TLS on ingress
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Set up network policies
- [ ] Run security scanning on images
- [ ] Enable pod security policies
- [ ] Set up secrets management (Vault)
- [ ] Enable audit logging
- [ ] Configure backup strategy
- [ ] Set up disaster recovery

## Backup & Recovery

### Database Backup

```bash
# Backup PostgreSQL
kubectl exec -n k8s-assessment postgres-0 -- pg_dump -U k8sassessment k8sassessment > backup.sql

# Restore
kubectl exec -i -n k8s-assessment postgres-0 -- psql -U k8sassessment k8sassessment < backup.sql
```

### Velero for Kubernetes Backups

```bash
# Install Velero
helm install velero vmware-tanzu/velero \
  --namespace velero \
  --create-namespace

# Backup entire namespace
velero backup create k8s-assessment --include-namespaces k8s-assessment

# Restore
velero restore create --from-backup k8s-assessment
```

## Scaling

### Horizontal Pod Autoscaling

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: auth-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: auth-service
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

### Database Scaling

- Use connection pooling (pg-pool)
- Enable read replicas for PostgreSQL
- Consider partitioning for large tables
- Implement caching layer with Redis

## Cost Optimization

### Resource Right-sizing

```bash
# Check actual resource usage
kubectl top pods -n k8s-assessment

# Adjust requests/limits accordingly
```

### Spot Instances

- Use spot/preemptible instances for non-critical workloads
- Implement proper pod disruption budgets

## Next Steps

1. **Customize Branding**: Update logo, colors in frontend
2. **Add More Questions**: Expand the question bank
3. **Email Integration**: Add email notifications
4. **SSO Integration**: Add OAuth/SAML support
5. **Advanced Analytics**: Add ML-based insights
6. **Mobile App**: Build React Native app
7. **API Documentation**: Add Swagger/OpenAPI docs

## Support

For issues or questions:
- Create an issue in the repository
- Review the architecture documentation
- Check the troubleshooting section

## License

MIT License - Free to use for workshops and commercial purposes
