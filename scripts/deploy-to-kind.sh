#!/bin/bash

# Deploy K8s Operations Maturity Assessment to Kind cluster
# Updated: Uses StatefulSets instead of deprecated Bitnami Helm charts
set -e

echo "🚀 Deploying K8s Operations Maturity Assessment to Kind..."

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

# Deploy PostgreSQL using StatefulSet (no Helm required)
echo "🐘 Deploying PostgreSQL with StatefulSet..."
kubectl apply -f kubernetes/base/postgres/statefulset.yaml

# Deploy Redis using StatefulSet (no Helm required)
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

# Execute the init script without requesting an interactive TTY so the script can
# run non-interactively in CI/CD pipelines
kubectl exec -n k8s-assessment postgres-0 -- \
  psql -U k8sassessment -d k8sassessment -f /tmp/init.sql

echo "✅ Database schema initialized!"

# Test Redis connection
echo "🔍 Testing Redis connection..."
kubectl exec -n k8s-assessment redis-0 -- redis-cli ping

echo "✅ Redis is working!"

# Build and load Docker images (when application code is ready)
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

# Deploy application services (when manifests are ready)
echo "🎯 Deploying application services..."
kubectl apply -k kubernetes/overlays/local

# Wait for deployments (if they exist)
echo "⏳ Waiting for application deployments..."
kubectl wait --for=condition=available deployment \
  --all \
  --namespace=k8s-assessment \
  --timeout=300s 2>/dev/null || echo "No application deployments found yet"

echo ""
echo "✅ Infrastructure deployment complete!"
echo ""
echo "📝 Access the application:"
echo "  User Portal:  kubectl port-forward -n k8s-assessment svc/user-portal 3100:80"
echo "  Admin Portal: kubectl port-forward -n k8s-assessment svc/admin-portal 3200:80"
echo ""
echo "Or configure /etc/hosts for ingress:"
echo "  127.0.0.1 k8s-assessment.local"
echo "  Then access: http://k8s-assessment.local"
echo ""
echo "🔗 Access PostgreSQL locally:"
echo "  kubectl port-forward -n k8s-assessment svc/postgres-lb 5432:5432"
echo "  psql postgresql://k8sassessment:$POSTGRES_PASSWORD@localhost:5432/k8sassessment"
echo ""
echo "🔗 Access Redis locally:"
echo "  kubectl port-forward -n k8s-assessment svc/redis-lb 6379:6379"
echo "  redis-cli -h localhost -p 6379 ping"
echo ""
echo "📊 Default admin credentials:"
echo "  Email: admin@k8sassessment.local"
echo "  Password: Admin123!"
echo ""
echo "📊 Check deployment status:"
echo "  kubectl get all -n k8s-assessment"
echo "  kubectl logs -n k8s-assessment postgres-0"
echo "  kubectl logs -n k8s-assessment redis-0"
