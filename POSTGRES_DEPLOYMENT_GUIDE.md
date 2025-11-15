# PostgreSQL StatefulSet Deployment Guide

## Overview

This guide provides comprehensive instructions for deploying and managing the PostgreSQL StatefulSet in the K8s Operations Assessment application. It addresses the common challenges with StatefulSet immutable fields and provides safe deployment strategies.

## Table of Contents

1. [Understanding StatefulSet Immutability](#understanding-statefulset-immutability)
2. [Initial Deployment](#initial-deployment)
3. [Updating Existing StatefulSets](#updating-existing-statefulsets)
4. [Safe Deletion and Recreation](#safe-deletion-and-recreation)
5. [Troubleshooting](#troubleshooting)
6. [Best Practices](#best-practices)

## Understanding StatefulSet Immutability

### Immutable Fields

The following StatefulSet fields **CANNOT** be changed after creation:
- `spec.serviceName` - The headless service name
- `spec.selector` - Pod selector labels
- `spec.volumeClaimTemplates` - PVC templates (including storageClassName, accessModes, storage size)
- `spec.podManagementPolicy` - Pod creation/deletion order policy

### Mutable Fields

The following fields **CAN** be updated in-place:
- `spec.replicas` - Number of pod replicas
- `spec.template` - Pod template (container specs, volumes, etc.)
- `spec.updateStrategy` - Update strategy configuration
- `spec.revisionHistoryLimit` - Number of revisions to keep
- `spec.minReadySeconds` - Minimum seconds before pod is ready
- `spec.persistentVolumeClaimRetentionPolicy` - PVC retention policy (K8s 1.23+)
- `spec.ordinals` - Ordinal configuration (K8s 1.26+)

### Common Error

```
The StatefulSet 'postgres' is invalid: spec: Forbidden: updates to statefulset spec 
for fields other than 'replicas', 'ordinals', 'template', 'updateStrategy', 
'revisionHistoryLimit', 'persistentVolumeClaimRetentionPolicy' and 'minReadySeconds' 
are forbidden
```

This error occurs when attempting to modify immutable fields. The solution is to delete and recreate the StatefulSet.

## Initial Deployment

### Prerequisites

1. Kubernetes cluster (1.19+)
2. kubectl configured with cluster access
3. Sufficient cluster resources (1Gi memory, 1 CPU, 10Gi storage)

### Deployment Steps

#### Option 1: Using Kustomize (Recommended)

```bash
# Deploy the entire application stack
kubectl apply -k kubernetes/base

# Or deploy just PostgreSQL
kubectl apply -f kubernetes/base/postgres/statefulset.yaml
```

#### Option 2: Using the Deployment Script

```bash
# Deploy to Kind cluster
./scripts/deploy-to-kind-statefulset.sh
```

### Verification

```bash
# Check StatefulSet status
kubectl get statefulset postgres -n k8s-assessment

# Check pod status
kubectl get pods -n k8s-assessment -l app=postgres

# Check PVC status
kubectl get pvc -n k8s-assessment

# Check logs
kubectl logs -n k8s-assessment postgres-0

# Test database connection
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -c "SELECT version();"
```

Expected output:
```
NAME       READY   AGE
postgres   1/1     2m

NAME          READY   STATUS    RESTARTS   AGE
postgres-0    1/1     Running   0          2m

NAME                              STATUS   VOLUME                                     CAPACITY
postgres-data-postgres-0          Bound    pvc-xxxxx                                  10Gi
```

## Updating Existing StatefulSets

### Safe Updates (Mutable Fields)

You can safely update these fields without deletion:

```bash
# Scale replicas (if needed for HA setup)
kubectl scale statefulset postgres -n k8s-assessment --replicas=3

# Update container image
kubectl set image statefulset/postgres postgres=postgres:15-alpine -n k8s-assessment

# Apply changes to template (resources, environment variables, etc.)
kubectl apply -f kubernetes/base/postgres/statefulset.yaml
```

### Updates Requiring Deletion (Immutable Fields)

If you need to change immutable fields (serviceName, selector, volumeClaimTemplates), you must:

1. **Use the migration script** (Recommended):
   ```bash
   ./scripts/postgres-migrate.sh
   ```

2. **Manual process** (See [Safe Deletion and Recreation](#safe-deletion-and-recreation))

## Safe Deletion and Recreation

### Important Warnings

⚠️ **WARNING**: Deleting a StatefulSet does NOT delete the PVCs by default. Your data is preserved.

⚠️ **CAUTION**: Always backup your data before performing deletion operations.

⚠️ **NOTE**: The recreation process will cause temporary downtime (typically 1-3 minutes).

### Step-by-Step Manual Recreation

#### 1. Backup Database (Critical!)

```bash
# Create a backup using pg_dump
kubectl exec -n k8s-assessment postgres-0 -- pg_dump -U k8sassessment k8sassessment > postgres-backup-$(date +%Y%m%d-%H%M%S).sql

# Or backup the entire data directory
kubectl exec -n k8s-assessment postgres-0 -- tar czf /tmp/pgdata-backup.tar.gz -C /var/lib/postgresql/data .
kubectl cp k8s-assessment/postgres-0:/tmp/pgdata-backup.tar.gz ./pgdata-backup-$(date +%Y%m%d-%H%M%S).tar.gz
```

#### 2. Document Current State

```bash
# Save current StatefulSet configuration
kubectl get statefulset postgres -n k8s-assessment -o yaml > postgres-statefulset-backup.yaml

# Save PVC information
kubectl get pvc -n k8s-assessment -l app=postgres -o yaml > postgres-pvc-backup.yaml

# List current data
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -c "\dt"
```

#### 3. Scale Down Applications

```bash
# Scale down services that depend on PostgreSQL
kubectl scale deployment -n k8s-assessment --all --replicas=0

# Wait for pods to terminate
kubectl wait --for=delete pod -n k8s-assessment -l app!=postgres --timeout=60s
```

#### 4. Delete StatefulSet (Preserve PVCs)

```bash
# Delete StatefulSet but keep PVCs
kubectl delete statefulset postgres -n k8s-assessment --cascade=orphan

# Verify StatefulSet is deleted
kubectl get statefulset postgres -n k8s-assessment
# Should show: Error from server (NotFound)

# Verify PVCs are still present
kubectl get pvc -n k8s-assessment -l app=postgres
# Should show: postgres-data-postgres-0   Bound
```

#### 5. Update and Recreate StatefulSet

```bash
# Edit the StatefulSet manifest with new configuration
# (Update immutable fields in kubernetes/base/postgres/statefulset.yaml)

# Apply the updated StatefulSet
kubectl apply -f kubernetes/base/postgres/statefulset.yaml

# Monitor recreation
kubectl rollout status statefulset postgres -n k8s-assessment
```

#### 6. Verify Database

```bash
# Wait for pod to be ready
kubectl wait --for=condition=ready pod postgres-0 -n k8s-assessment --timeout=300s

# Check logs for successful startup
kubectl logs -n k8s-assessment postgres-0 --tail=50

# Verify database connectivity
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -c "SELECT version();"

# Verify tables are intact
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -c "\dt"

# Check data integrity
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -c "SELECT COUNT(*) FROM users;"
```

#### 7. Scale Up Applications

```bash
# Restore application deployments
kubectl scale deployment -n k8s-assessment --all --replicas=1

# Monitor application health
kubectl get pods -n k8s-assessment -w
```

### Alternative: Complete Reset (Deletes Data)

⚠️ **WARNING**: This will delete all data! Only use for development/testing.

```bash
# Delete StatefulSet and PVCs
kubectl delete statefulset postgres -n k8s-assessment
kubectl delete pvc postgres-data-postgres-0 -n k8s-assessment

# Recreate from scratch
kubectl apply -f kubernetes/base/postgres/statefulset.yaml
```

## Troubleshooting

### Issue: Pod Stuck in Pending State

**Symptoms:**
```bash
$ kubectl get pods -n k8s-assessment
NAME         READY   STATUS    RESTARTS   AGE
postgres-0   0/1     Pending   0          5m
```

**Diagnosis:**
```bash
# Check pod events
kubectl describe pod postgres-0 -n k8s-assessment

# Check PVC status
kubectl get pvc -n k8s-assessment
```

**Common Causes:**
1. No storage class available
2. Insufficient storage resources
3. PVC binding issues

**Solutions:**
```bash
# Check available storage classes
kubectl get storageclass

# For development (dynamic provisioning not available), remove storageClassName
# Edit kubernetes/base/postgres/statefulset.yaml:
# volumeClaimTemplates:
# - metadata:
#     name: postgres-data
#   spec:
#     accessModes: [ "ReadWriteOnce" ]
#     # storageClassName: standard  # <-- Comment this out
#     resources:
#       requests:
#         storage: 10Gi
```

### Issue: Database Connection Errors

**Symptoms:**
- Applications cannot connect to PostgreSQL
- Connection timeout errors

**Diagnosis:**
```bash
# Check service
kubectl get svc postgres postgres-lb -n k8s-assessment

# Check endpoints
kubectl get endpoints postgres -n k8s-assessment

# Test connectivity from another pod
kubectl run -it --rm debug --image=postgres:15-alpine --restart=Never -- psql -h postgres.k8s-assessment.svc.cluster.local -U k8sassessment -d k8sassessment
```

**Solutions:**
1. Verify service selectors match pod labels
2. Check network policies
3. Verify credentials in secrets

### Issue: PVC Already Exists Error

**Symptoms:**
```
Error: PVC postgres-data-postgres-0 already exists
```

**Solution:**
This is expected when recreating a StatefulSet. The existing PVC will be reused automatically.

### Issue: Data Loss After Recreation

**Diagnosis:**
```bash
# Check if PVC was preserved
kubectl get pvc -n k8s-assessment

# Check PV status
kubectl get pv
```

**Prevention:**
- Always use `--cascade=orphan` when deleting StatefulSets
- Backup data before operations
- Verify PVC status after deletion

**Recovery:**
If backup exists:
```bash
# Restore from SQL dump
kubectl cp postgres-backup.sql k8s-assessment/postgres-0:/tmp/
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -f /tmp/postgres-backup.sql
```

### Issue: Init Script Not Running

**Symptoms:**
- Database exists but tables are missing
- Init.sql not executed

**Solution:**
```bash
# Manually run init script
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -f /docker-entrypoint-initdb.d/init.sql

# Or copy and run from local
kubectl cp database/init.sql k8s-assessment/postgres-0:/tmp/
kubectl exec -n k8s-assessment postgres-0 -- psql -U k8sassessment -d k8sassessment -f /tmp/init.sql
```

## Best Practices

### 1. Use UpdateStrategy

Always define an updateStrategy in your StatefulSet:

```yaml
spec:
  updateStrategy:
    type: RollingUpdate
    rollingUpdate:
      partition: 0  # Update all pods (0 means no partition)
```

### 2. Set minReadySeconds

Add a delay before marking pods as ready:

```yaml
spec:
  minReadySeconds: 10  # Wait 10 seconds before considering pod ready
```

### 3. Implement Proper Health Checks

```yaml
livenessProbe:
  exec:
    command:
    - /bin/sh
    - -c
    - pg_isready -U $POSTGRES_USER -d $POSTGRES_DB
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 3

readinessProbe:
  exec:
    command:
    - /bin/sh
    - -c
    - pg_isready -U $POSTGRES_USER -d $POSTGRES_DB
  initialDelaySeconds: 10
  periodSeconds: 5
  timeoutSeconds: 3
  failureThreshold: 3
```

### 4. Resource Management

Set appropriate resource requests and limits:

```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "250m"
  limits:
    memory: "1Gi"
    cpu: "1000m"
```

### 5. Regular Backups

Implement automated backup strategy:

```bash
# Cron job example for daily backups
0 2 * * * kubectl exec -n k8s-assessment postgres-0 -- pg_dump -U k8sassessment k8sassessment | gzip > /backups/postgres-$(date +\%Y\%m\%d).sql.gz
```

### 6. High Availability Considerations

For production environments:

1. **Use PostgreSQL Replication**
   - Consider PostgreSQL streaming replication
   - Use a StatefulSet with multiple replicas
   - Implement read-only replicas

2. **Use Operators**
   - Consider using [Zalando Postgres Operator](https://github.com/zalando/postgres-operator)
   - Or [CrunchyData PGO](https://github.com/CrunchyData/postgres-operator)

3. **External Database**
   - For production, consider managed PostgreSQL (AWS RDS, Google Cloud SQL, Azure Database)
   - Use the StatefulSet only for development/testing

### 7. Monitoring and Alerting

Implement monitoring for:
- Database connectivity
- Resource utilization
- Query performance
- Replication lag (if using HA)
- Backup success/failure

### 8. Security Best Practices

```yaml
# Use strong passwords
stringData:
  POSTGRES_PASSWORD: <generate-strong-password>

# Restrict network access
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        fsGroup: 999  # postgres group

# Use network policies
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: postgres-network-policy
spec:
  podSelector:
    matchLabels:
      app: postgres
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          access: postgres  # Only allow pods with this label
    ports:
    - protocol: TCP
      port: 5432
```

### 9. Capacity Planning

- Monitor PVC usage: `kubectl exec -n k8s-assessment postgres-0 -- df -h /var/lib/postgresql/data`
- Plan for growth: Consider increasing storage size in advance
- Note: Expanding PVCs requires storage class support for volume expansion

### 10. Documentation

Maintain documentation for:
- Connection strings and credentials
- Backup and restore procedures
- Disaster recovery plan
- Maintenance windows
- Change management process

## Migration Script Usage

For automated StatefulSet recreation, use the provided migration script:

```bash
./scripts/postgres-migrate.sh
```

The script handles:
- Automated backup
- Safe deletion with PVC preservation
- StatefulSet recreation
- Validation checks
- Rollback capabilities

See `scripts/postgres-migrate.sh` for detailed usage.

## Related Documentation

- [Kubernetes StatefulSet Documentation](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/)
- [PostgreSQL Official Documentation](https://www.postgresql.org/docs/)
- [K8s Operations Assessment README](./README.md)
- [Errors and Fixes](./ERRORS_AND_FIXES.md)

## Support and Troubleshooting

For issues or questions:
1. Check this guide's troubleshooting section
2. Review ERRORS_AND_FIXES.md
3. Check pod logs: `kubectl logs -n k8s-assessment postgres-0`
4. Describe resources: `kubectl describe statefulset postgres -n k8s-assessment`
5. Open an issue in the project repository

---

**Last Updated**: 2025-11-15  
**Version**: 1.0.0
