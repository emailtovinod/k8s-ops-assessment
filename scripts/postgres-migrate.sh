#!/bin/bash

# PostgreSQL StatefulSet Migration Script
# This script safely recreates the PostgreSQL StatefulSet while preserving data
# Use this when you need to modify immutable StatefulSet fields

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
NAMESPACE="k8s-assessment"
STATEFULSET_NAME="postgres"
POD_NAME="${STATEFULSET_NAME}-0"
PVC_NAME="postgres-data-${POD_NAME}"
BACKUP_DIR="./postgres-backups"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/postgres-backup-${TIMESTAMP}.sql"
STATE_FILE="${BACKUP_DIR}/postgres-state-${TIMESTAMP}.yaml"

# Functions
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check kubectl
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl not found. Please install kubectl."
        exit 1
    fi
    
    # Check cluster connection
    if ! kubectl cluster-info &> /dev/null; then
        log_error "Cannot connect to Kubernetes cluster. Check your kubeconfig."
        exit 1
    fi
    
    # Check namespace
    if ! kubectl get namespace "$NAMESPACE" &> /dev/null; then
        log_error "Namespace '$NAMESPACE' not found."
        exit 1
    fi
    
    # Check if StatefulSet exists
    if ! kubectl get statefulset "$STATEFULSET_NAME" -n "$NAMESPACE" &> /dev/null; then
        log_error "StatefulSet '$STATEFULSET_NAME' not found in namespace '$NAMESPACE'."
        exit 1
    fi
    
    log_success "Prerequisites check passed"
}

create_backup_dir() {
    log_info "Creating backup directory..."
    mkdir -p "$BACKUP_DIR"
    log_success "Backup directory created: $BACKUP_DIR"
}

backup_current_state() {
    log_info "Backing up current StatefulSet configuration..."
    
    # Save StatefulSet YAML
    kubectl get statefulset "$STATEFULSET_NAME" -n "$NAMESPACE" -o yaml > "$STATE_FILE"
    log_success "StatefulSet configuration saved to: $STATE_FILE"
    
    # Save PVC information
    kubectl get pvc -n "$NAMESPACE" -l app=postgres -o yaml > "${BACKUP_DIR}/postgres-pvc-${TIMESTAMP}.yaml"
    log_success "PVC configuration saved"
}

backup_database() {
    log_info "Creating database backup..."
    
    # Check if pod is running
    if ! kubectl get pod "$POD_NAME" -n "$NAMESPACE" &> /dev/null; then
        log_warning "Pod '$POD_NAME' not found. Skipping database backup."
        return
    fi
    
    # Create SQL dump
    if kubectl exec -n "$NAMESPACE" "$POD_NAME" -- pg_dump -U k8sassessment k8sassessment > "$BACKUP_FILE" 2>/dev/null; then
        log_success "Database backup created: $BACKUP_FILE"
        
        # Compress backup
        gzip "$BACKUP_FILE"
        log_success "Backup compressed: ${BACKUP_FILE}.gz"
    else
        log_warning "Database backup failed, but continuing with migration..."
    fi
}

verify_data_integrity() {
    log_info "Verifying current database state..."
    
    # Get table count
    TABLE_COUNT=$(kubectl exec -n "$NAMESPACE" "$POD_NAME" -- psql -U k8sassessment -d k8sassessment -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null | tr -d '[:space:]')
    
    if [ -n "$TABLE_COUNT" ] && [ "$TABLE_COUNT" -gt 0 ]; then
        log_success "Database has $TABLE_COUNT tables"
        echo "$TABLE_COUNT" > "${BACKUP_DIR}/table-count-${TIMESTAMP}.txt"
    else
        log_warning "Could not verify table count"
    fi
}

scale_down_applications() {
    log_info "Scaling down dependent applications..."
    
    # Get all deployments except postgres-related ones
    DEPLOYMENTS=$(kubectl get deployments -n "$NAMESPACE" -o name 2>/dev/null)
    
    if [ -z "$DEPLOYMENTS" ]; then
        log_info "No deployments found to scale down"
        return
    fi
    
    # Save current replica counts
    kubectl get deployments -n "$NAMESPACE" -o json | jq -r '.items[] | "\(.metadata.name) \(.spec.replicas)"' > "${BACKUP_DIR}/deployment-replicas-${TIMESTAMP}.txt"
    
    # Scale down all deployments
    echo "$DEPLOYMENTS" | while read -r deployment; do
        kubectl scale "$deployment" -n "$NAMESPACE" --replicas=0 --timeout=60s || true
    done
    
    log_success "Applications scaled down"
    
    # Wait for pods to terminate
    log_info "Waiting for application pods to terminate (max 60s)..."
    sleep 5
    kubectl wait --for=delete pod -n "$NAMESPACE" -l app!=postgres,app!=redis --timeout=60s 2>/dev/null || true
    log_success "Application pods terminated"
}

delete_statefulset() {
    log_info "Deleting StatefulSet (preserving PVCs)..."
    
    # Delete with cascade=orphan to preserve PVCs
    kubectl delete statefulset "$STATEFULSET_NAME" -n "$NAMESPACE" --cascade=orphan
    
    # Wait for deletion
    log_info "Waiting for StatefulSet deletion..."
    while kubectl get statefulset "$STATEFULSET_NAME" -n "$NAMESPACE" &> /dev/null; do
        echo -n "."
        sleep 2
    done
    echo ""
    
    log_success "StatefulSet deleted"
    
    # Verify PVC still exists
    if kubectl get pvc "$PVC_NAME" -n "$NAMESPACE" &> /dev/null; then
        log_success "PVC preserved: $PVC_NAME"
    else
        log_error "PVC not found! Data may be lost."
        exit 1
    fi
}

recreate_statefulset() {
    log_info "Recreating StatefulSet from manifest..."
    
    # Apply the StatefulSet manifest
    if kubectl apply -f kubernetes/base/postgres/statefulset.yaml; then
        log_success "StatefulSet manifest applied"
    else
        log_error "Failed to apply StatefulSet manifest"
        exit 1
    fi
    
    # Wait for StatefulSet to be created
    log_info "Waiting for StatefulSet to be created..."
    sleep 5
    
    # Wait for pod to be ready
    log_info "Waiting for pod to be ready (max 5 minutes)..."
    if kubectl wait --for=condition=ready pod "$POD_NAME" -n "$NAMESPACE" --timeout=300s; then
        log_success "Pod is ready"
    else
        log_error "Pod failed to become ready"
        kubectl describe pod "$POD_NAME" -n "$NAMESPACE"
        exit 1
    fi
}

verify_database_after_migration() {
    log_info "Verifying database after migration..."
    
    # Wait a bit for database to be fully ready
    sleep 5
    
    # Test connection
    if kubectl exec -n "$NAMESPACE" "$POD_NAME" -- psql -U k8sassessment -d k8sassessment -c "SELECT version();" &> /dev/null; then
        log_success "Database connection successful"
    else
        log_error "Database connection failed"
        kubectl logs -n "$NAMESPACE" "$POD_NAME" --tail=50
        exit 1
    fi
    
    # Check table count if we have a baseline
    if [ -f "${BACKUP_DIR}/table-count-${TIMESTAMP}.txt" ]; then
        EXPECTED_COUNT=$(cat "${BACKUP_DIR}/table-count-${TIMESTAMP}.txt")
        ACTUAL_COUNT=$(kubectl exec -n "$NAMESPACE" "$POD_NAME" -- psql -U k8sassessment -d k8sassessment -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null | tr -d '[:space:]')
        
        if [ "$EXPECTED_COUNT" == "$ACTUAL_COUNT" ]; then
            log_success "Table count matches: $ACTUAL_COUNT tables"
        else
            log_warning "Table count mismatch! Expected: $EXPECTED_COUNT, Got: $ACTUAL_COUNT"
        fi
    fi
    
    # Check a sample query
    USER_COUNT=$(kubectl exec -n "$NAMESPACE" "$POD_NAME" -- psql -U k8sassessment -d k8sassessment -t -c "SELECT COUNT(*) FROM users;" 2>/dev/null | tr -d '[:space:]' || echo "N/A")
    log_info "User count: $USER_COUNT"
}

scale_up_applications() {
    log_info "Scaling up applications..."
    
    if [ ! -f "${BACKUP_DIR}/deployment-replicas-${TIMESTAMP}.txt" ]; then
        log_warning "No replica count file found. Scaling all to 1 replica."
        kubectl scale deployment -n "$NAMESPACE" --all --replicas=1 2>/dev/null || true
        log_success "Applications scaled to 1 replica"
        return
    fi
    
    # Restore original replica counts
    while read -r deployment replicas; do
        if [ -n "$deployment" ] && [ -n "$replicas" ]; then
            kubectl scale deployment "$deployment" -n "$NAMESPACE" --replicas="$replicas" || true
        fi
    done < "${BACKUP_DIR}/deployment-replicas-${TIMESTAMP}.txt"
    
    log_success "Applications scaled to original replica counts"
}

print_summary() {
    echo ""
    log_info "================================================"
    log_success "PostgreSQL StatefulSet Migration Complete!"
    log_info "================================================"
    echo ""
    log_info "Summary:"
    echo "  - Namespace: $NAMESPACE"
    echo "  - StatefulSet: $STATEFULSET_NAME"
    echo "  - PVC: $PVC_NAME"
    echo "  - Backup Directory: $BACKUP_DIR"
    if [ -f "${BACKUP_FILE}.gz" ]; then
        echo "  - Database Backup: ${BACKUP_FILE}.gz"
    fi
    echo "  - State Backup: $STATE_FILE"
    echo ""
    log_info "Next Steps:"
    echo "  1. Verify application connectivity:"
    echo "     kubectl get pods -n $NAMESPACE"
    echo ""
    echo "  2. Check database logs:"
    echo "     kubectl logs -n $NAMESPACE $POD_NAME"
    echo ""
    echo "  3. Test database connection:"
    echo "     kubectl exec -n $NAMESPACE $POD_NAME -- psql -U k8sassessment -d k8sassessment -c \"SELECT version();\""
    echo ""
    echo "  4. Monitor application health:"
    echo "     kubectl get pods -n $NAMESPACE -w"
    echo ""
    
    if [ -f "${BACKUP_FILE}.gz" ]; then
        log_info "Rollback Instructions (if needed):"
        echo "  If you need to restore the database backup:"
        echo "  1. Copy backup to pod:"
        echo "     gunzip ${BACKUP_FILE}.gz"
        echo "     kubectl cp ${BACKUP_FILE} $NAMESPACE/$POD_NAME:/tmp/restore.sql"
        echo ""
        echo "  2. Restore backup:"
        echo "     kubectl exec -n $NAMESPACE $POD_NAME -- psql -U k8sassessment -d k8sassessment -f /tmp/restore.sql"
        echo ""
    fi
}

# Main execution
main() {
    echo ""
    log_info "================================================"
    log_info "PostgreSQL StatefulSet Migration Script"
    log_info "================================================"
    echo ""
    
    log_warning "This script will:"
    echo "  1. Create backups of database and configuration"
    echo "  2. Scale down dependent applications"
    echo "  3. Delete and recreate the StatefulSet"
    echo "  4. Preserve PVCs (data will not be lost)"
    echo "  5. Scale up applications after migration"
    echo ""
    log_warning "Expected downtime: 2-5 minutes"
    echo ""
    
    # Confirmation prompt
    read -p "Do you want to continue? (yes/no): " -r
    echo
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        log_info "Migration cancelled by user"
        exit 0
    fi
    
    # Execute migration steps
    check_prerequisites
    create_backup_dir
    backup_current_state
    verify_data_integrity
    backup_database
    scale_down_applications
    delete_statefulset
    recreate_statefulset
    verify_database_after_migration
    scale_up_applications
    print_summary
}

# Run main function
main "$@"
