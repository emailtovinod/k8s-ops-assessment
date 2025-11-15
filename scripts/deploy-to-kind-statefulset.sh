#!/bin/bash

# Deploy K8s Operations Maturity Assessment to Kind using StatefulSets
# This version uses official PostgreSQL and Redis images without Bitnami Helm charts
set -e

echo "🚀 Deploying K8s Operations Maturity Assessment to Kind (StatefulSet version)..."

# Colors for output
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Kind cluster exists
if ! kind get clusters | grep -q "k8s-assessment"; then
    echo "❌ Kind cluster 'k8s-assessment' not found. Run ./scripts/setup-kind.sh first"
    exit 1
fi

# Switch to Kind context
kubectl config use-context kind-k8s-assessment

# Check if StatefulSets already exist
POSTGRES_EXISTS=$(kubectl get statefulset postgres -n k8s-assessment 2>/dev/null | wc -l)
if [ "$POSTGRES_EXISTS" -gt 0 ]; then
    echo ""
    echo -e "${YELLOW}⚠️  WARNING: PostgreSQL StatefulSet already exists!${NC}"
    echo ""
    echo "If you need to modify immutable fields (serviceName, selector, volumeClaimTemplates),"
    echo "you must delete and recreate the StatefulSet."
    echo ""
    echo "Options:"
    echo "  1. Skip PostgreSQL deployment (continue with services only)"
    echo "  2. Use the migration script: ./scripts/postgres-migrate.sh"
    echo "  3. Manual deletion: kubectl delete statefulset postgres -n k8s-assessment --cascade=orphan"
    echo ""
    echo "See POSTGRES_DEPLOYMENT_GUIDE.md for detailed instructions."
    echo ""
    read -p "Continue deployment (will skip StatefulSet recreation)? (yes/no): " -r
    echo
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        echo "Deployment cancelled. Use ./scripts/postgres-migrate.sh to safely recreate StatefulSets."
        exit 0
    fi
    SKIP_STATEFULSETS=true
else
    SKIP_STATEFULSETS=false
fi

# Create namespace if it doesn't exist
echo "📦 Creating namespace..."
kubectl apply -f kubernetes/base/namespace.yaml

if [ "$SKIP_STATEFULSETS" = false ]; then

# Deploy PostgreSQL using StatefulSet
echo "🐘 Deploying PostgreSQL with StatefulSet..."
kubectl apply -f kubernetes/base/postgres/statefulset.yaml

# Deploy Redis using StatefulSet
echo "💾 Deploying Redis with StatefulSet..."
kubectl apply -f kubernetes/base/redis/statefulset.yaml

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
kubectl wait --for=condition=ready pod \
  --selector=app=postgres \
  --namespace=k8s-assessment \
  --timeout=300s

echo "✅ PostgreSQL is ready!"

# Wait for Redis to be ready
echo "⏳ Waiting for Redis to be ready..."
kubectl wait --for=condition=ready pod \
  --selector=app=redis \
  --namespace=k8s-assessment \
  --timeout=300s

echo "✅ Redis is ready!"

# Get PostgreSQL connection info
echo ""
echo "📊 Database Connection Information:"
POSTGRES_PASSWORD=$(kubectl get secret postgres-secret -n k8s-assessment -o jsonpath='{.data.POSTGRES_PASSWORD}' | base64 -d)
echo "  Host: postgres-lb.k8s-assessment.svc.cluster.local"
echo "  Port: 5432"
echo "  Database: k8sassessment"
echo "  User: k8sassessment"
echo "  Password: $POSTGRES_PASSWORD"
echo ""
echo "  Connection String:"
echo "  postgresql://k8sassessment:$POSTGRES_PASSWORD@postgres-lb:5432/k8sassessment"
echo ""

# Initialize database with schema
echo "🗄️ Initializing database schema..."
echo "Copying init.sql to PostgreSQL pod..."

# Copy the init.sql file to the pod
kubectl cp database/init.sql k8s-assessment/postgres-0:/tmp/init.sql

# Execute the init script without requiring an interactive TTY so it works in CI pipelines
kubectl exec -n k8s-assessment postgres-0 -- \
  psql -U k8sassessment -d k8sassessment -f /tmp/init.sql

echo "✅ Database schema initialized!"

# Test Redis connection
echo "🔍 Testing Redis connection..."
kubectl exec -n k8s-assessment redis-0 -- redis-cli ping

echo "✅ Redis is working!"

else
    echo ""
    echo "⏭️  Skipping StatefulSet deployment (already exists)"
    echo "   Using existing PostgreSQL and Redis instances"
    echo ""
fi

# Build and load Docker images
echo ""
echo "🐳 Building Docker images..."
./scripts/build-images.sh

# Load images into Kind
echo "📥 Loading images into Kind cluster..."
REGISTRY="k8s-assessment"
TAG="latest"

IMAGES=(
  "auth-service"
  "user-service"
  "organization-service"
  "assessment-service"
  "results-service"
  "user-portal"
  "admin-portal"
)

for image in "${IMAGES[@]}"; do
  echo "Loading $image..."
  kind load docker-image "$REGISTRY/$image:$TAG" --name k8s-assessment || echo "Image $image not found, skipping..."
done

# Deploy application services
echo "🎯 Deploying application services..."
kubectl apply -k kubernetes/overlays/local

# Wait for deployments to become available (if any exist)
echo "⏳ Waiting for application deployments..."
kubectl wait --for=condition=available deployment \
  --all \
  --namespace=k8s-assessment \
  --timeout=300s 2>/dev/null || echo "No application deployments found yet"

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📝 Access the application:"
echo "  User Portal:  kubectl port-forward -n k8s-assessment svc/user-portal 3100:80"
echo "  Admin Portal: kubectl port-forward -n k8s-assessment svc/admin-portal 3200:80"
echo ""
echo "🔗 Access PostgreSQL locally:"
echo "   kubectl port-forward -n k8s-assessment svc/postgres-lb 5432:5432"
echo "   psql postgresql://k8sassessment:$POSTGRES_PASSWORD@localhost:5432/k8sassessment"
echo ""
echo "🔗 Access Redis locally:"
echo "   kubectl port-forward -n k8s-assessment svc/redis-lb 6379:6379"
echo "   redis-cli -h localhost -p 6379 ping"
echo ""
echo "📊 Check deployment status:"
echo "   kubectl get all -n k8s-assessment"
echo "   kubectl logs -n k8s-assessment postgres-0"
echo "   kubectl logs -n k8s-assessment redis-0"
