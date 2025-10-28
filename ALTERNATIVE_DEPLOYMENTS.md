# Alternative Deployment Options for PostgreSQL and Redis

> **⚠️ Important Update:** Bitnami has deprecated many of their free public Helm charts. This guide provides production-ready alternatives using official images, Kubernetes operators, and cloud-managed services.

This guide provides multiple alternatives for deploying PostgreSQL and Redis in Kubernetes without relying on Bitnami Helm charts.

## Why Alternatives are Needed

Bitnami has announced the deprecation of their public Helm chart repository, affecting many users who relied on these charts for database deployments. This guide provides better, more maintainable alternatives:

- **StatefulSets**: Direct deployment using official PostgreSQL and Redis images
- **Operators**: Cloud-native operators with advanced features (HA, backup, PITR)
- **Managed Services**: Cloud provider managed databases
- **Other Helm Charts**: Alternative community or vendor-supported charts

## Table of Contents

1. [PostgreSQL Alternatives](#postgresql-alternatives)
2. [Redis Alternatives](#redis-alternatives)
3. [Comparison Matrix](#comparison-matrix)
4. [Recommendations](#recommendations)

---

## PostgreSQL Alternatives

### Option 1: Official PostgreSQL with StatefulSet (Recommended for Local/Dev)

**Pros:**
- Official PostgreSQL image
- Full control over configuration
- No external dependencies
- Lightweight
- Production-ready

**Cons:**
- Manual backup/recovery setup
- No built-in HA/replication
- More configuration needed

#### Implementation

**File: `kubernetes/base/postgres/statefulset.yaml`**

```yaml
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: postgres-config
  namespace: k8s-assessment
data:
  POSTGRES_DB: k8sassessment
  POSTGRES_USER: k8sassessment
  PGDATA: /var/lib/postgresql/data/pgdata

---
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secret
  namespace: k8s-assessment
type: Opaque
stringData:
  POSTGRES_PASSWORD: changeme-in-production

---
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: k8s-assessment
  labels:
    app: postgres
spec:
  ports:
  - port: 5432
    name: postgres
    targetPort: 5432
  clusterIP: None
  selector:
    app: postgres

---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: k8s-assessment
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        ports:
        - containerPort: 5432
          name: postgres
        envFrom:
        - configMapRef:
            name: postgres-config
        - secretRef:
            name: postgres-secret
        volumeMounts:
        - name: postgres-data
          mountPath: /var/lib/postgresql/data
        - name: postgres-init
          mountPath: /docker-entrypoint-initdb.d
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
        livenessProbe:
          exec:
            command:
            - /bin/sh
            - -c
            - pg_isready -U $POSTGRES_USER -d $POSTGRES_DB
          initialDelaySeconds: 30
          periodSeconds: 10
          timeoutSeconds: 5
        readinessProbe:
          exec:
            command:
            - /bin/sh
            - -c
            - pg_isready -U $POSTGRES_USER -d $POSTGRES_DB
          initialDelaySeconds: 10
          periodSeconds: 5
          timeoutSeconds: 3
      volumes:
      - name: postgres-init
        configMap:
          name: postgres-init-script
  volumeClaimTemplates:
  - metadata:
      name: postgres-data
    spec:
      accessModes: [ "ReadWriteOnce" ]
      storageClassName: standard
      resources:
        requests:
          storage: 10Gi

---
apiVersion: v1
kind: ConfigMap
metadata:
  name: postgres-init-script
  namespace: k8s-assessment
data:
  init.sql: |
    -- Your init.sql content here
    -- Copy from database/init.sql
```

**Deploy:**
```bash
kubectl apply -f kubernetes/base/postgres/statefulset.yaml
```

---

### Option 2: CloudNativePG Operator (Recommended for Production)

**Pros:**
- Cloud-native PostgreSQL operator
- Built-in HA, backup, and recovery
- Automatic failover
- Connection pooling (PgBouncer)
- Monitoring integration
- Point-in-time recovery
- Production-grade

**Cons:**
- Additional operator to manage
- More complex setup
- Requires learning operator concepts

#### Implementation

**Install CloudNativePG Operator:**

```bash
kubectl apply -f https://raw.githubusercontent.com/cloudnative-pg/cloudnative-pg/release-1.21/releases/cnpg-1.21.0.yaml
```

**File: `kubernetes/base/postgres/cloudnativepg-cluster.yaml`**

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: postgres-cluster
  namespace: k8s-assessment
spec:
  instances: 3
  imageName: ghcr.io/cloudnative-pg/postgresql:15

  postgresql:
    parameters:
      max_connections: "200"
      shared_buffers: "256MB"
      effective_cache_size: "1GB"
      work_mem: "16MB"

  bootstrap:
    initdb:
      database: k8sassessment
      owner: k8sassessment
      secret:
        name: postgres-app-user

  storage:
    size: 10Gi
    storageClass: standard

  resources:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "1Gi"
      cpu: "1000m"

  monitoring:
    enabled: true
    podMonitorEnabled: true

  backup:
    barmanObjectStore:
      destinationPath: s3://my-backups/postgres
      s3Credentials:
        accessKeyId:
          name: aws-creds
          key: ACCESS_KEY_ID
        secretAccessKey:
          name: aws-creds
          key: ACCESS_SECRET_KEY
      wal:
        compression: gzip
        maxParallel: 2
    retentionPolicy: "30d"

---
apiVersion: v1
kind: Secret
metadata:
  name: postgres-app-user
  namespace: k8s-assessment
type: kubernetes.io/basic-auth
stringData:
  username: k8sassessment
  password: changeme-in-production
```

**Deploy:**
```bash
kubectl apply -f kubernetes/base/postgres/cloudnativepg-cluster.yaml

# Get connection info
kubectl get secret postgres-cluster-app -n k8s-assessment -o jsonpath='{.data.password}' | base64 -d
```

**Connection String:**
```
postgresql://k8sassessment:password@postgres-cluster-rw:5432/k8sassessment
```

---

### Option 3: Zalando Postgres Operator

**Pros:**
- Battle-tested at Zalando
- Connection pooling
- Built-in backup to S3
- Monitoring with Patroni
- Automatic failover

**Cons:**
- Opinionated configuration
- Requires Spilo image

#### Implementation

```bash
# Install operator
helm repo add postgres-operator-charts https://opensource.zalando.com/postgres-operator/charts/postgres-operator
helm install postgres-operator postgres-operator-charts/postgres-operator -n k8s-assessment
```

**File: `kubernetes/base/postgres/zalando-cluster.yaml`**

```yaml
apiVersion: "acid.zalan.do/v1"
kind: postgresql
metadata:
  name: postgres-cluster
  namespace: k8s-assessment
spec:
  teamId: "k8s-assessment"
  volume:
    size: 10Gi
  numberOfInstances: 2
  users:
    k8sassessment:
    - superuser
    - createdb
  databases:
    k8sassessment: k8sassessment
  postgresql:
    version: "15"
  resources:
    requests:
      cpu: 500m
      memory: 512Mi
    limits:
      cpu: "1"
      memory: 1Gi
```

---

### Option 4: Managed Cloud Services (Recommended for Production)

**AWS RDS PostgreSQL:**

```yaml
# Use AWS RDS and connect via endpoint
apiVersion: v1
kind: ConfigMap
metadata:
  name: database-config
  namespace: k8s-assessment
data:
  DATABASE_URL: "postgresql://user:pass@mydb.abc123.us-east-1.rds.amazonaws.com:5432/k8sassessment"
```

**Google Cloud SQL:**

```yaml
# Use Cloud SQL Proxy sidecar
apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth-service
spec:
  template:
    spec:
      containers:
      - name: auth-service
        image: k8s-assessment/auth-service:latest
      - name: cloud-sql-proxy
        image: gcr.io/cloudsql-docker/gce-proxy:latest
        command:
        - "/cloud_sql_proxy"
        - "-instances=PROJECT:REGION:INSTANCE=tcp:5432"
```

**Azure Database for PostgreSQL:**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: database-secret
type: Opaque
stringData:
  DATABASE_URL: "postgresql://user@server:pass@server.postgres.database.azure.com:5432/k8sassessment?sslmode=require"
```

---

### Option 5: Crunchy Data PostgreSQL Operator

**Pros:**
- Enterprise-grade
- Advanced backup/restore
- Built-in pgAdmin
- pgBouncer connection pooling
- Monitoring with pgMonitor

**Install:**

```bash
kubectl apply -k https://github.com/CrunchyData/postgres-operator-examples/kustomize/install/namespace
kubectl apply -k https://github.com/CrunchyData/postgres-operator-examples/kustomize/install/default
```

**Cluster Definition:**

```yaml
apiVersion: postgres-operator.crunchydata.com/v1beta1
kind: PostgresCluster
metadata:
  name: postgres-cluster
  namespace: k8s-assessment
spec:
  image: registry.developers.crunchydata.com/crunchydata/crunchy-postgres:ubi8-15.4-0
  postgresVersion: 15
  instances:
    - name: instance1
      replicas: 2
      dataVolumeClaimSpec:
        accessModes:
        - "ReadWriteOnce"
        resources:
          requests:
            storage: 10Gi
  backups:
    pgbackrest:
      image: registry.developers.crunchydata.com/crunchydata/crunchy-pgbackrest:ubi8-2.47-0
      repos:
      - name: repo1
        volume:
          volumeClaimSpec:
            accessModes:
            - "ReadWriteOnce"
            resources:
              requests:
                storage: 20Gi
  users:
    - name: k8sassessment
      databases:
        - k8sassessment
```

---

## Redis Alternatives

### Option 1: Official Redis with StatefulSet (Recommended for Local/Dev)

**Pros:**
- Official Redis image
- Simple setup
- Full control
- Lightweight

**Cons:**
- No built-in HA
- Manual cluster setup

#### Implementation

**File: `kubernetes/base/redis/statefulset.yaml`**

```yaml
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: redis-config
  namespace: k8s-assessment
data:
  redis.conf: |
    maxmemory 256mb
    maxmemory-policy allkeys-lru
    save ""
    appendonly yes
    appendfsync everysec

---
apiVersion: v1
kind: Service
metadata:
  name: redis
  namespace: k8s-assessment
  labels:
    app: redis
spec:
  ports:
  - port: 6379
    name: redis
    targetPort: 6379
  clusterIP: None
  selector:
    app: redis

---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redis
  namespace: k8s-assessment
spec:
  serviceName: redis
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        command:
        - redis-server
        - /usr/local/etc/redis/redis.conf
        ports:
        - containerPort: 6379
          name: redis
        volumeMounts:
        - name: redis-data
          mountPath: /data
        - name: redis-config
          mountPath: /usr/local/etc/redis
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
        livenessProbe:
          tcpSocket:
            port: 6379
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          exec:
            command:
            - redis-cli
            - ping
          initialDelaySeconds: 5
          periodSeconds: 5
      volumes:
      - name: redis-config
        configMap:
          name: redis-config
  volumeClaimTemplates:
  - metadata:
      name: redis-data
    spec:
      accessModes: [ "ReadWriteOnce" ]
      storageClassName: standard
      resources:
        requests:
          storage: 5Gi
```

**Deploy:**
```bash
kubectl apply -f kubernetes/base/redis/statefulset.yaml
```

---

### Option 2: Redis Operator by Spotahome (Recommended for Production)

**Pros:**
- Redis Sentinel for HA
- Automatic failover
- Easy Redis Cluster setup
- Production-ready

**Cons:**
- Additional operator

#### Implementation

**Install Operator:**

```bash
helm repo add spotahome https://spotahome.github.io/redis-operator
helm install redis-operator spotahome/redis-operator -n k8s-assessment
```

**File: `kubernetes/base/redis/redis-failover.yaml`**

```yaml
apiVersion: databases.spotahome.com/v1
kind: RedisFailover
metadata:
  name: redis-cluster
  namespace: k8s-assessment
spec:
  sentinel:
    replicas: 3
    resources:
      requests:
        cpu: 100m
        memory: 128Mi
      limits:
        cpu: 500m
        memory: 256Mi
  redis:
    replicas: 3
    resources:
      requests:
        cpu: 100m
        memory: 256Mi
      limits:
        cpu: 500m
        memory: 512Mi
    storage:
      persistentVolumeClaim:
        metadata:
          name: redis-data
        spec:
          accessModes:
            - ReadWriteOnce
          resources:
            requests:
              storage: 5Gi
    customConfig:
      - "maxmemory 256mb"
      - "maxmemory-policy allkeys-lru"
      - "save ''"
```

**Connection:**
```
redis://redis-cluster:6379
```

---

### Option 3: Redis Cluster (Multi-Node)

**For high availability with automatic sharding:**

**File: `kubernetes/base/redis/redis-cluster.yaml`**

```yaml
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: redis-cluster-config
  namespace: k8s-assessment
data:
  redis.conf: |
    cluster-enabled yes
    cluster-config-file /data/nodes.conf
    cluster-node-timeout 5000
    appendonly yes
    maxmemory 256mb
    maxmemory-policy allkeys-lru

---
apiVersion: v1
kind: Service
metadata:
  name: redis-cluster
  namespace: k8s-assessment
spec:
  type: ClusterIP
  ports:
  - port: 6379
    targetPort: 6379
    name: client
  - port: 16379
    targetPort: 16379
    name: gossip
  selector:
    app: redis-cluster

---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redis-cluster
  namespace: k8s-assessment
spec:
  serviceName: redis-cluster
  replicas: 6
  selector:
    matchLabels:
      app: redis-cluster
  template:
    metadata:
      labels:
        app: redis-cluster
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        command:
        - redis-server
        - /conf/redis.conf
        ports:
        - containerPort: 6379
          name: client
        - containerPort: 16379
          name: gossip
        volumeMounts:
        - name: conf
          mountPath: /conf
        - name: data
          mountPath: /data
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
      volumes:
      - name: conf
        configMap:
          name: redis-cluster-config
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: [ "ReadWriteOnce" ]
      storageClassName: standard
      resources:
        requests:
          storage: 5Gi

---
apiVersion: batch/v1
kind: Job
metadata:
  name: redis-cluster-init
  namespace: k8s-assessment
spec:
  template:
    spec:
      containers:
      - name: redis-cluster-init
        image: redis:7-alpine
        command:
        - /bin/sh
        - -c
        - |
          redis-cli --cluster create \
            redis-cluster-0.redis-cluster:6379 \
            redis-cluster-1.redis-cluster:6379 \
            redis-cluster-2.redis-cluster:6379 \
            redis-cluster-3.redis-cluster:6379 \
            redis-cluster-4.redis-cluster:6379 \
            redis-cluster-5.redis-cluster:6379 \
            --cluster-replicas 1 \
            --cluster-yes
      restartPolicy: OnFailure
```

---

### Option 4: Managed Cloud Services

**AWS ElastiCache:**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: redis-config
  namespace: k8s-assessment
data:
  REDIS_URL: "redis://my-cluster.abc123.0001.use1.cache.amazonaws.com:6379"
```

**Google Cloud Memorystore:**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: redis-config
  namespace: k8s-assessment
data:
  REDIS_HOST: "10.0.0.3"
  REDIS_PORT: "6379"
```

**Azure Cache for Redis:**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: redis-secret
  namespace: k8s-assessment
type: Opaque
stringData:
  REDIS_URL: "rediss://:password@myredis.redis.cache.windows.net:6380/0"
```

---

## Comparison Matrix

### PostgreSQL Options

| Option | Setup Complexity | HA/Failover | Backup/Restore | Production Ready | Cost |
|--------|-----------------|-------------|----------------|------------------|------|
| **StatefulSet** | Low | Manual | Manual | Dev/Test | Free |
| **CloudNativePG** | Medium | Automatic | Built-in | Production | Free |
| **Zalando Operator** | Medium | Automatic | Built-in | Production | Free |
| **Crunchy Operator** | Medium | Automatic | Advanced | Enterprise | Free/Paid |
| **AWS RDS** | Low | Automatic | Automatic | Production | $$$ |
| **GCP Cloud SQL** | Low | Automatic | Automatic | Production | $$$ |
| **Azure Database** | Low | Automatic | Automatic | Production | $$$ |
| **Bitnami Chart** | Low | Manual | Manual | Dev/Test | Free |

### Redis Options

| Option | Setup Complexity | HA/Failover | Clustering | Production Ready | Cost |
|--------|-----------------|-------------|------------|------------------|------|
| **StatefulSet** | Low | No | No | Dev/Test | Free |
| **Spotahome Operator** | Medium | Sentinel | Yes | Production | Free |
| **Redis Cluster** | High | Automatic | Built-in | Production | Free |
| **AWS ElastiCache** | Low | Automatic | Yes | Production | $$$ |
| **GCP Memorystore** | Low | Automatic | No | Production | $$$ |
| **Azure Cache** | Low | Automatic | Yes | Production | $$$ |
| **Bitnami Chart** | Low | Optional | Optional | Dev/Test | Free |

---

## Recommendations

### For Local Development (Kind/Minikube)
✅ **PostgreSQL**: Official StatefulSet
✅ **Redis**: Official StatefulSet
**Why**: Simple, fast, no external dependencies

### For Production (Self-Hosted Kubernetes)
✅ **PostgreSQL**: CloudNativePG Operator
✅ **Redis**: Spotahome Redis Operator
**Why**: Production-grade HA, backup, monitoring

### For Cloud Production
✅ **PostgreSQL**: Managed service (RDS/Cloud SQL/Azure)
✅ **Redis**: Managed service (ElastiCache/Memorystore/Azure Cache)
**Why**: Fully managed, automatic updates, backups

### For Enterprise with Compliance Requirements
✅ **PostgreSQL**: Crunchy Data Operator
✅ **Redis**: Redis Enterprise Operator
**Why**: Advanced features, support, compliance certifications

---

## Updated Deployment Scripts

### Update `scripts/deploy-to-kind.sh`

Replace the Bitnami deployment section with:

```bash
# Deploy PostgreSQL using StatefulSet
echo "🐘 Deploying PostgreSQL..."
kubectl apply -f kubernetes/base/postgres/statefulset.yaml

# Wait for PostgreSQL
kubectl wait --for=condition=ready pod \
  --selector=app=postgres \
  --namespace=k8s-assessment \
  --timeout=300s

# Deploy Redis using StatefulSet
echo "💾 Deploying Redis..."
kubectl apply -f kubernetes/base/redis/statefulset.yaml

# Wait for Redis
kubectl wait --for=condition=ready pod \
  --selector=app=redis \
  --namespace=k8s-assessment \
  --timeout=300s
```

### Or for CloudNativePG (Production):

```bash
# Install CloudNativePG Operator
echo "📦 Installing CloudNativePG Operator..."
kubectl apply -f https://raw.githubusercontent.com/cloudnative-pg/cloudnative-pg/release-1.21/releases/cnpg-1.21.0.yaml

# Deploy PostgreSQL Cluster
echo "🐘 Deploying PostgreSQL Cluster..."
kubectl apply -f kubernetes/base/postgres/cloudnativepg-cluster.yaml

# Install Redis Operator
echo "📦 Installing Redis Operator..."
helm repo add spotahome https://spotahome.github.io/redis-operator
helm install redis-operator spotahome/redis-operator -n k8s-assessment

# Deploy Redis Failover
echo "💾 Deploying Redis Cluster..."
kubectl apply -f kubernetes/base/redis/redis-failover.yaml
```

---

## Connection Strings for Each Option

### PostgreSQL

```bash
# StatefulSet
DATABASE_URL=postgresql://k8sassessment:changeme@postgres-0.postgres:5432/k8sassessment

# CloudNativePG
DATABASE_URL=postgresql://k8sassessment:changeme@postgres-cluster-rw:5432/k8sassessment

# Zalando
DATABASE_URL=postgresql://k8sassessment:changeme@postgres-cluster:5432/k8sassessment

# AWS RDS
DATABASE_URL=postgresql://user:pass@mydb.abc123.us-east-1.rds.amazonaws.com:5432/k8sassessment
```

### Redis

```bash
# StatefulSet
REDIS_URL=redis://redis-0.redis:6379

# Spotahome Operator
REDIS_URL=redis://redis-cluster:6379

# Redis Cluster
REDIS_URL=redis://redis-cluster:6379

# AWS ElastiCache
REDIS_URL=redis://my-cluster.abc123.0001.use1.cache.amazonaws.com:6379
```

---

## Quick Start with StatefulSets

For immediate deployment without Bitnami:

```bash
# Create PostgreSQL and Redis using StatefulSets
kubectl apply -f kubernetes/base/postgres/statefulset.yaml
kubectl apply -f kubernetes/base/redis/statefulset.yaml

# Wait for ready
kubectl wait --for=condition=ready pod -l app=postgres -n k8s-assessment --timeout=300s
kubectl wait --for=condition=ready pod -l app=redis -n k8s-assessment --timeout=300s

# Initialize database
kubectl exec -it postgres-0 -n k8s-assessment -- psql -U k8sassessment -d k8sassessment -f /docker-entrypoint-initdb.d/init.sql
```

---

## Summary

**Best Options by Use Case:**

1. **Local Development**: Official images with StatefulSets
2. **Production (Self-hosted)**: CloudNativePG + Redis Operator
3. **Production (Cloud)**: Managed services (RDS, ElastiCache, etc.)
4. **Enterprise**: Crunchy Data + Redis Enterprise

All alternatives avoid Bitnami and provide more control, better HA, or managed solutions!
