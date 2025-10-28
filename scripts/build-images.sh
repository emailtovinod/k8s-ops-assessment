#!/bin/bash

# Build all Docker images for K8s Operations Maturity Assessment
set -e

echo "🐳 Building Docker images..."

# Docker registry (change this for your registry)
REGISTRY=${DOCKER_REGISTRY:-"k8s-assessment"}
TAG=${IMAGE_TAG:-"latest"}

# Services to build
SERVICES=(
  "auth-service"
  "user-service"
  "organization-service"
  "assessment-service"
  "results-service"
)

# Build backend services
for service in "${SERVICES[@]}"; do
  echo "📦 Building $service..."
  docker build \
    -t "$REGISTRY/$service:$TAG" \
    -f "./services/$service/Dockerfile" \
    "./services/$service"
  echo "✅ Built $REGISTRY/$service:$TAG"
done

# Build frontend applications
echo "📦 Building user-portal..."
docker build \
  -t "$REGISTRY/user-portal:$TAG" \
  -f "./frontend/user-portal/Dockerfile" \
  "./frontend/user-portal"
echo "✅ Built $REGISTRY/user-portal:$TAG"

echo "📦 Building admin-portal..."
docker build \
  -t "$REGISTRY/admin-portal:$TAG" \
  -f "./frontend/admin-portal/Dockerfile" \
  "./frontend/admin-portal"
echo "✅ Built $REGISTRY/admin-portal:$TAG"

echo ""
echo "✅ All images built successfully!"
echo ""
echo "To push images to registry:"
echo "  docker push $REGISTRY/auth-service:$TAG"
echo "  docker push $REGISTRY/user-service:$TAG"
echo "  # ... etc"
echo ""
echo "To load images into Kind:"
echo "  kind load docker-image $REGISTRY/auth-service:$TAG --name k8s-assessment"
echo "  kind load docker-image $REGISTRY/user-service:$TAG --name k8s-assessment"
echo "  # ... etc"
echo ""
echo "Or use the deploy script: ./scripts/deploy-to-kind.sh"
