#!/bin/bash

# Setup Kind cluster for K8s Operations Maturity Assessment
set -e

echo "🚀 Setting up Kind cluster for K8s Operations Maturity Assessment..."

# Check if Kind is installed
if ! command -v kind &> /dev/null; then
    echo "❌ Kind is not installed. Please install Kind first:"
    echo "   https://kind.sigs.k8s.io/docs/user/quick-start/#installation"
    exit 1
fi

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl is not installed. Please install kubectl first:"
    echo "   https://kubernetes.io/docs/tasks/tools/"
    exit 1
fi

# Create Kind cluster configuration
cat <<EOF > /tmp/kind-config.yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
name: k8s-assessment
nodes:
- role: control-plane
  kubeadmConfigPatches:
  - |
    kind: InitConfiguration
    nodeRegistration:
      kubeletExtraArgs:
        node-labels: "ingress-ready=true"
  extraPortMappings:
  - containerPort: 80
    hostPort: 80
    protocol: TCP
  - containerPort: 443
    hostPort: 443
    protocol: TCP
- role: worker
- role: worker
EOF

echo "📝 Creating Kind cluster..."
kind create cluster --config /tmp/kind-config.yaml

echo "⏳ Waiting for cluster to be ready..."
kubectl wait --for=condition=Ready nodes --all --timeout=300s

echo "🔧 Installing NGINX Ingress Controller..."
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml

echo "⏳ Waiting for ingress controller to be ready..."
kubectl wait --namespace ingress-nginx \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/component=controller \
  --timeout=300s

echo "📦 Creating application namespace..."
kubectl create namespace k8s-assessment --dry-run=client -o yaml | kubectl apply -f -

echo "✅ Kind cluster setup complete!"
echo ""
echo "Cluster info:"
kubectl cluster-info --context kind-k8s-assessment
echo ""
echo "Next steps:"
echo "1. Deploy PostgreSQL: helm install postgres bitnami/postgresql -n k8s-assessment"
echo "2. Deploy Redis: helm install redis bitnami/redis -n k8s-assessment"
echo "3. Deploy application: ./scripts/deploy-to-kind.sh"
echo "4. Or use Helm: helm install k8s-assessment ./kubernetes/helm-charts/k8s-assessment -n k8s-assessment"
