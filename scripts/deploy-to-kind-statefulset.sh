#!/bin/bash

# Deploy K8s Operations Maturity Assessment to Kind using StatefulSets
# This version uses official PostgreSQL and Redis images without Bitnami Helm charts
set -e

echo "🚀 Deploying K8s Operations Maturity Assessment to Kind (StatefulSet version)..."

# Check if Kind cluster exists
if ! kind get clusters | grep -q "k8s-assessment"; then
    echo "❌ Kind cluster 'k8s-assessment' not found. Run ./scripts/setup-kind.sh first"
    exit 1
fi

# Switch to Kind context
kubectl config use-context kind-k8s-assessment

# Create namespace if it doesn't exist
echo "📦 Creating namespace..."
kubectl apply -f kubernetes/base/namespace.yaml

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

# Execute the init script
kubectl exec -it postgres-0 -n k8s-assessment -- \
  psql -U k8sassessment -d k8sassessment -f /tmp/init.sql

echo "✅ Database schema initialized!"

# Test Redis connection
echo "🔍 Testing Redis connection..."
kubectl exec -it redis-0 -n k8s-assessment -- redis-cli ping

echo "✅ Redis is working!"

# Build and load Docker images
echo ""
echo "🐳 Building Docker images..."
REGISTRY="k8s-assessment"
TAG="latest"

# Note: This assumes you have the actual service code implemented
# For now, we'll skip building images until the code is implemented

echo ""
echo "⚠️  Note: Application services (auth, user, organization, assessment, results)"
echo "   need to be implemented and built. Once code is ready, run:"
echo "   ./scripts/build-images.sh"
echo "   Then load into Kind with:"
echo "   kind load docker-image k8s-assessment/auth-service:latest --name k8s-assessment"
echo ""

# Deploy application services (when ready)
# echo "🎯 Deploying application services..."
# kubectl apply -k kubernetes/overlays/local

echo ""
echo "✅ Infrastructure deployment complete!"
echo ""
echo "📝 Next steps:"
echo "1. Implement backend services (auth, user, organization, assessment, results)"
echo "2. Build Docker images: ./scripts/build-images.sh"
echo "3. Load images into Kind"
echo "4. Deploy application: kubectl apply -k kubernetes/overlays/local"
echo "5. Access via port-forward or ingress"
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
