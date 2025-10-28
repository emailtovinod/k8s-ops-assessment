#!/bin/bash

# Deploy K8s Operations Maturity Assessment to Kind cluster
set -e

echo "🚀 Deploying K8s Operations Maturity Assessment to Kind..."

# Check if Kind cluster exists
if ! kind get clusters | grep -q "k8s-assessment"; then
    echo "❌ Kind cluster 'k8s-assessment' not found. Run ./scripts/setup-kind.sh first"
    exit 1
fi

# Switch to Kind context
kubectl config use-context kind-k8s-assessment

# Build images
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
  kind load docker-image "$REGISTRY/$image:$TAG" --name k8s-assessment
done

# Add Helm repositories
echo "📦 Adding Helm repositories..."
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Deploy PostgreSQL
echo "🐘 Deploying PostgreSQL..."
helm upgrade --install postgres bitnami/postgresql \
  --namespace k8s-assessment \
  --set auth.username=k8sassessment \
  --set auth.password=devpassword \
  --set auth.database=k8sassessment \
  --set primary.persistence.size=1Gi \
  --wait

# Deploy Redis
echo "💾 Deploying Redis..."
helm upgrade --install redis bitnami/redis \
  --namespace k8s-assessment \
  --set auth.enabled=false \
  --set master.persistence.size=1Gi \
  --wait

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
kubectl wait --for=condition=ready pod \
  --selector=app.kubernetes.io/name=postgresql \
  --namespace=k8s-assessment \
  --timeout=300s

# Run database migrations
echo "🗄️ Running database migrations..."
kubectl run -it --rm pg-migrate \
  --namespace=k8s-assessment \
  --image=postgres:15-alpine \
  --restart=Never \
  --env="PGPASSWORD=devpassword" \
  -- psql -h postgres-postgresql -U k8sassessment -d k8sassessment -f /migrations/init.sql || true

# Deploy application using Kustomize
echo "🎯 Deploying application services..."
kubectl apply -k kubernetes/overlays/local

# Wait for deployments
echo "⏳ Waiting for deployments to be ready..."
kubectl wait --for=condition=available deployment \
  --all \
  --namespace=k8s-assessment \
  --timeout=300s

# Get service URLs
echo ""
echo "✅ Deployment complete!"
echo ""
echo "Access the application:"
echo "  User Portal:  kubectl port-forward -n k8s-assessment svc/user-portal 3100:80"
echo "  Admin Portal: kubectl port-forward -n k8s-assessment svc/admin-portal 3200:80"
echo ""
echo "Or configure /etc/hosts for ingress:"
echo "  127.0.0.1 k8s-assessment.local"
echo "  Then access: http://k8s-assessment.local"
echo ""
echo "Default admin credentials:"
echo "  Email: admin@k8sassessment.local"
echo "  Password: Admin123!"
echo ""
echo "Monitor deployment:"
echo "  kubectl get pods -n k8s-assessment -w"
echo "  kubectl logs -n k8s-assessment -l app=auth-service"
