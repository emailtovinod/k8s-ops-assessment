# PostgreSQL StatefulSet Best Practices

This document outlines best practices for running PostgreSQL in Kubernetes using StatefulSets, specifically for the K8s Operations Assessment application.

## Table of Contents

1. [Architecture Patterns](#architecture-patterns)
2. [Backup and Restore](#backup-and-restore)
3. [High Availability](#high-availability)
4. [Performance Tuning](#performance-tuning)
5. [Security](#security)
6. [Monitoring and Alerting](#monitoring-and-alerting)
7. [Maintenance](#maintenance)
8. [Disaster Recovery](#disaster-recovery)

## Architecture Patterns

### Single Instance (Current Implementation)

**Use Case**: Development, testing, small deployments

**Pros**:
- Simple setup and management
- Lower resource requirements
- Suitable for development environments

**Cons**:
- Single point of failure
- No read scaling
- Downtime during updates

**Configuration**:
```yaml
spec:
  replicas: 1
  serviceName: postgres
```

### Primary-Replica with Streaming Replication

**Use Case**: Production environments requiring high availability

**Pros**:
- Automatic failover capability
- Read scaling via replicas
- Better data durability

**Cons**:
- More complex setup
- Higher resource usage
- Requires external tools (operators)

**Recommendation**: Use [Zalando Postgres Operator](https://github.com/zalando/postgres-operator) or [CrunchyData PGO](https://github.com/CrunchyData/postgres-operator)

### External Managed Database

**Use Case**: Production environments with strict SLA requirements

**Options**:
- AWS RDS for PostgreSQL
- Google Cloud SQL for PostgreSQL
- Azure Database for PostgreSQL
- Heroku Postgres

**Pros**:
- Fully managed (backups, updates, HA)
- Better reliability and support
- Reduced operational burden

**Cons**:
- Higher cost
- Less control over configuration
- Potential vendor lock-in

## Backup and Restore

### Backup Strategy

#### 1. Automated Daily Backups

**Using pg_dump**:

```bash
#!/bin/bash
# Daily backup script
BACKUP_DIR="/backups"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
NAMESPACE="k8s-assessment"
POD="postgres-0"

# Create logical backup
kubectl exec -n $NAMESPACE $POD -- \
  pg_dump -U k8sassessment k8sassessment | \
  gzip > "${BACKUP_DIR}/postgres-${TIMESTAMP}.sql.gz"

# Retain only last 7 days
find $BACKUP_DIR -name "postgres-*.sql.gz" -mtime +7 -delete
```

**Schedule with Kubernetes CronJob**:

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: postgres-backup
  namespace: k8s-assessment
spec:
  schedule: "0 2 * * *"  # 2 AM daily
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: postgres:15-alpine
            command:
            - /bin/sh
            - -c
            - |
              pg_dump -h postgres -U k8sassessment k8sassessment | \
              gzip > /backups/backup-$(date +%Y%m%d-%H%M%S).sql.gz
            env:
            - name: PGPASSWORD
              valueFrom:
                secretKeyRef:
                  name: postgres-secret
                  key: POSTGRES_PASSWORD
            volumeMounts:
            - name: backup-storage
              mountPath: /backups
          volumes:
          - name: backup-storage
            persistentVolumeClaim:
              claimName: postgres-backups
          restartPolicy: OnFailure
```

#### 2. Continuous Archiving with WAL

For production environments, implement Write-Ahead Log (WAL) archiving:

```yaml
# Add to postgres container env
env:
- name: POSTGRES_ARCHIVE_MODE
  value: "on"
- name: POSTGRES_ARCHIVE_COMMAND
  value: "test ! -f /archive/%f && cp %p /archive/%f"
- name: POSTGRES_WAL_LEVEL
  value: "replica"

# Add archive volume
volumeMounts:
- name: wal-archive
  mountPath: /archive

volumes:
- name: wal-archive
  persistentVolumeClaim:
    claimName: postgres-wal-archive
```

#### 3. Snapshot-Based Backups

Use volume snapshots (requires CSI driver support):

```yaml
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: postgres-snapshot-$(date +%Y%m%d)
  namespace: k8s-assessment
spec:
  volumeSnapshotClassName: csi-snapclass
  source:
    persistentVolumeClaimName: postgres-data-postgres-0
```

### Restore Procedures

#### From SQL Dump:

```bash
# 1. Copy backup to pod
kubectl cp backup.sql.gz k8s-assessment/postgres-0:/tmp/

# 2. Decompress and restore
kubectl exec -n k8s-assessment postgres-0 -- bash -c \
  "gunzip < /tmp/backup.sql.gz | psql -U k8sassessment -d k8sassessment"

# 3. Verify restore
kubectl exec -n k8s-assessment postgres-0 -- \
  psql -U k8sassessment -d k8sassessment -c "SELECT COUNT(*) FROM users;"
```

#### From WAL Archive (Point-in-Time Recovery):

```bash
# 1. Stop PostgreSQL
kubectl scale statefulset postgres -n k8s-assessment --replicas=0

# 2. Restore base backup and replay WAL
# (Complex procedure - use operator tools or pg_basebackup)

# 3. Start PostgreSQL
kubectl scale statefulset postgres -n k8s-assessment --replicas=1
```

### Backup Testing

**Regular restore testing is critical!**

```bash
# Monthly restore test procedure
1. Create a test namespace
2. Deploy PostgreSQL from backup
3. Verify data integrity
4. Document results
5. Clean up test environment
```

## High Availability

### Options for HA PostgreSQL

#### 1. Using Operators (Recommended)

**Zalando Postgres Operator**:

```yaml
apiVersion: acid.zalan.do/v1
kind: postgresql
metadata:
  name: k8s-assessment-postgres
  namespace: k8s-assessment
spec:
  teamId: "k8s-assessment"
  volume:
    size: 10Gi
  numberOfInstances: 3
  users:
    k8sassessment:
      - superuser
      - createdb
  databases:
    k8sassessment: k8sassessment
  postgresql:
    version: "15"
  patroni:
    initdb:
      encoding: "UTF8"
      locale: "en_US.UTF-8"
```

Benefits:
- Automatic failover
- Connection pooling
- Backup automation
- Rolling updates

#### 2. Manual Streaming Replication

Requires custom configuration:
- Primary/standby setup
- Replication slots
- Failover management
- VIP or service switching

**Not recommended for production** without dedicated PostgreSQL expertise.

#### 3. External HA Solutions

- **Patroni**: Template-based HA with etcd/consul
- **Stolon**: Cloud-native PostgreSQL HA
- **pgpool-II**: Connection pooling and load balancing

### Connection Pooling

Use PgBouncer for connection pooling:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pgbouncer
  namespace: k8s-assessment
spec:
  replicas: 2
  selector:
    matchLabels:
      app: pgbouncer
  template:
    metadata:
      labels:
        app: pgbouncer
    spec:
      containers:
      - name: pgbouncer
        image: pgbouncer/pgbouncer:latest
        ports:
        - containerPort: 5432
        volumeMounts:
        - name: config
          mountPath: /etc/pgbouncer
      volumes:
      - name: config
        configMap:
          name: pgbouncer-config
```

## Performance Tuning

### PostgreSQL Configuration

Key parameters to tune:

```yaml
# Add to postgres ConfigMap
data:
  # Memory settings
  POSTGRES_SHARED_BUFFERS: "256MB"  # 25% of RAM
  POSTGRES_EFFECTIVE_CACHE_SIZE: "768MB"  # 75% of RAM
  POSTGRES_WORK_MEM: "16MB"
  POSTGRES_MAINTENANCE_WORK_MEM: "64MB"
  
  # Connection settings
  POSTGRES_MAX_CONNECTIONS: "100"
  
  # Write-ahead log
  POSTGRES_WAL_BUFFERS: "16MB"
  POSTGRES_CHECKPOINT_COMPLETION_TARGET: "0.9"
  POSTGRES_MAX_WAL_SIZE: "1GB"
  POSTGRES_MIN_WAL_SIZE: "80MB"
  
  # Query planner
  POSTGRES_DEFAULT_STATISTICS_TARGET: "100"
  POSTGRES_RANDOM_PAGE_COST: "1.1"  # For SSD
  POSTGRES_EFFECTIVE_IO_CONCURRENCY: "200"  # For SSD
```

### Resource Allocation

**Development**:
```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "250m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

**Production (Single Instance)**:
```yaml
resources:
  requests:
    memory: "2Gi"
    cpu: "1000m"
  limits:
    memory: "4Gi"
    cpu: "2000m"
```

**Production (HA Setup)**:
```yaml
resources:
  requests:
    memory: "4Gi"
    cpu: "2000m"
  limits:
    memory: "8Gi"
    cpu: "4000m"
```

### Storage Performance

**Storage Class Selection**:

```yaml
# For production, use high-performance storage
volumeClaimTemplates:
- metadata:
    name: postgres-data
  spec:
    accessModes: [ "ReadWriteOnce" ]
    storageClassName: fast-ssd  # or gp3, premium-ssd, etc.
    resources:
      requests:
        storage: 100Gi
```

**IOPS Requirements**:
- Development: 100-500 IOPS
- Production (small): 1,000-3,000 IOPS
- Production (medium): 3,000-10,000 IOPS
- Production (large): 10,000+ IOPS

### Query Optimization

Enable query monitoring:

```sql
-- Enable pg_stat_statements
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- View slow queries
SELECT 
  query,
  calls,
  total_exec_time,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

## Security

### Network Policies

Restrict database access:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: postgres-network-policy
  namespace: k8s-assessment
spec:
  podSelector:
    matchLabels:
      app: postgres
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          db-access: "true"
    ports:
    - protocol: TCP
      port: 5432
  egress:
  - to:
    - podSelector: {}
    ports:
    - protocol: TCP
      port: 53  # DNS
```

### Pod Security

```yaml
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 999
        fsGroup: 999
        seccompProfile:
          type: RuntimeDefault
      containers:
      - name: postgres
        securityContext:
          allowPrivilegeEscalation: false
          capabilities:
            drop:
            - ALL
          readOnlyRootFilesystem: false  # postgres needs write access
```

### Encryption

**In-Transit**:

```yaml
# Enable SSL in PostgreSQL
env:
- name: POSTGRES_SSL_MODE
  value: "require"

# Mount SSL certificates
volumeMounts:
- name: ssl-certs
  mountPath: /var/lib/postgresql/ssl
  readOnly: true
```

**At-Rest**:
- Use encrypted storage class
- Enable volume encryption in cloud provider
- Consider dm-crypt for on-premises

### Password Management

**Use strong passwords**:
```bash
# Generate strong password
openssl rand -base64 32

# Update secret
kubectl create secret generic postgres-secret \
  --from-literal=POSTGRES_PASSWORD="$(openssl rand -base64 32)" \
  --namespace k8s-assessment \
  --dry-run=client -o yaml | kubectl apply -f -
```

**Rotate passwords regularly**:
```sql
-- In PostgreSQL
ALTER USER k8sassessment WITH PASSWORD 'new_strong_password';
```

### Audit Logging

Enable PostgreSQL audit logging:

```yaml
env:
- name: POSTGRES_LOG_CONNECTIONS
  value: "on"
- name: POSTGRES_LOG_DISCONNECTIONS
  value: "on"
- name: POSTGRES_LOG_STATEMENT
  value: "all"  # or 'ddl', 'mod'
- name: POSTGRES_LOG_DURATION
  value: "on"
```

## Monitoring and Alerting

### Metrics to Monitor

1. **Database Health**:
   - Connection count
   - Active queries
   - Idle connections
   - Transaction rate

2. **Performance**:
   - Query duration
   - Cache hit ratio
   - Index usage
   - Lock waits

3. **Resource Usage**:
   - CPU utilization
   - Memory usage
   - Disk space
   - IOPS

4. **Replication** (if HA):
   - Replication lag
   - WAL generation rate
   - Replica connection status

### Prometheus Exporter

Deploy postgres_exporter:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres-exporter
  namespace: k8s-assessment
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres-exporter
  template:
    metadata:
      labels:
        app: postgres-exporter
      annotations:
        prometheus.io/scrape: "true"
        prometheus.io/port: "9187"
    spec:
      containers:
      - name: postgres-exporter
        image: prometheuscommunity/postgres-exporter:latest
        ports:
        - containerPort: 9187
        env:
        - name: DATA_SOURCE_NAME
          value: "postgresql://k8sassessment:password@postgres:5432/k8sassessment?sslmode=disable"
```

### Key Alerts

```yaml
# Example Prometheus alerts
groups:
- name: postgres
  rules:
  - alert: PostgreSQLDown
    expr: pg_up == 0
    for: 5m
    annotations:
      summary: "PostgreSQL is down"
      
  - alert: PostgreSQLTooManyConnections
    expr: sum(pg_stat_activity_count) > 80
    for: 5m
    annotations:
      summary: "Too many PostgreSQL connections"
      
  - alert: PostgreSQLSlowQueries
    expr: rate(pg_stat_activity_max_tx_duration[5m]) > 60
    for: 5m
    annotations:
      summary: "PostgreSQL has slow queries"
      
  - alert: PostgreSQLDiskUsage
    expr: (node_filesystem_avail_bytes{mountpoint="/var/lib/postgresql/data"} / node_filesystem_size_bytes{mountpoint="/var/lib/postgresql/data"}) < 0.1
    for: 5m
    annotations:
      summary: "PostgreSQL disk usage > 90%"
```

## Maintenance

### Routine Maintenance Tasks

#### 1. VACUUM

```bash
# Full VACUUM (locks tables)
kubectl exec -n k8s-assessment postgres-0 -- \
  psql -U k8sassessment -d k8sassessment -c "VACUUM FULL;"

# VACUUM ANALYZE (no locks)
kubectl exec -n k8s-assessment postgres-0 -- \
  psql -U k8sassessment -d k8sassessment -c "VACUUM ANALYZE;"
```

Enable autovacuum:
```yaml
env:
- name: POSTGRES_AUTOVACUUM
  value: "on"
- name: POSTGRES_AUTOVACUUM_MAX_WORKERS
  value: "3"
```

#### 2. Index Maintenance

```sql
-- Rebuild indexes
REINDEX DATABASE k8sassessment;

-- Identify unused indexes
SELECT schemaname, tablename, indexname, idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY tablename, indexname;
```

#### 3. Statistics Update

```sql
-- Update table statistics
ANALYZE;

-- For specific table
ANALYZE users;
```

### Upgrade Strategy

**Minor Version Upgrades** (15.1 -> 15.2):
```bash
# 1. Update image in StatefulSet
kubectl set image statefulset/postgres postgres=postgres:15.2-alpine -n k8s-assessment

# 2. Monitor rollout
kubectl rollout status statefulset postgres -n k8s-assessment
```

**Major Version Upgrades** (14 -> 15):
1. Backup database
2. Test upgrade in staging
3. Use pg_upgrade or dump/restore
4. Plan for downtime
5. Update and verify

## Disaster Recovery

### RPO and RTO Targets

**Recovery Point Objective (RPO)**:
- Development: 24 hours
- Staging: 4 hours
- Production: 15 minutes (with WAL archiving)

**Recovery Time Objective (RTO)**:
- Development: 4 hours
- Staging: 1 hour
- Production: 15 minutes (with HA setup)

### DR Procedures

#### 1. Complete Cluster Loss

```bash
# 1. Provision new cluster
# 2. Restore from latest backup
# 3. Apply WAL archives (if available)
# 4. Update DNS/endpoints
# 5. Verify data integrity
# 6. Resume operations
```

#### 2. Data Corruption

```bash
# 1. Stop writes immediately
# 2. Identify corruption extent
# 3. Restore from known good backup
# 4. Apply transaction logs
# 5. Verify integrity
# 6. Resume operations
```

#### 3. Accidental Deletion

```bash
# Use Point-in-Time Recovery
# 1. Stop PostgreSQL
# 2. Restore base backup
# 3. Create recovery.conf:
#    restore_command = 'cp /archive/%f %p'
#    recovery_target_time = '2025-11-15 10:30:00'
# 4. Start PostgreSQL
# 5. Verify recovery
# 6. Promote to primary
```

### DR Testing Schedule

- **Monthly**: Restore test in dev environment
- **Quarterly**: Full DR drill with RTO measurement
- **Annually**: Complete disaster scenario simulation

## Quick Reference

### Essential Commands

```bash
# Connection
kubectl exec -it postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment

# Backup
kubectl exec postgres-0 -n k8s-assessment -- pg_dump -U k8sassessment k8sassessment > backup.sql

# Restore
kubectl exec -i postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment < backup.sql

# Check connections
kubectl exec postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment -c "SELECT count(*) FROM pg_stat_activity;"

# Check database size
kubectl exec postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment -c "SELECT pg_size_pretty(pg_database_size('k8sassessment'));"

# Check table sizes
kubectl exec postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment -c "SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size FROM pg_tables ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC LIMIT 10;"
```

## Additional Resources

- [PostgreSQL Official Documentation](https://www.postgresql.org/docs/)
- [Kubernetes StatefulSet Best Practices](https://kubernetes.io/docs/tutorials/stateful-application/basic-stateful-set/)
- [Zalando Postgres Operator](https://github.com/zalando/postgres-operator)
- [CrunchyData PGO](https://github.com/CrunchyData/postgres-operator)
- [PostgreSQL HA Cookbook](https://github.com/pgsql-io/pgsql-cookbook)

---

**Document Version**: 1.0.0  
**Last Updated**: 2025-11-15  
**Maintained By**: K8s Operations Assessment Team
