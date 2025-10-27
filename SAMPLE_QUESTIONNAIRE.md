# Kubernetes Operations Maturity Assessment - Sample Questionnaire

## Overview

This document contains a sample of assessment questions across all 10 categories. Each question has **4 options** representing different maturity levels.

**Scoring:**
- Option 1 (Level 1 - Initial): 25 points
- Option 2 (Level 2 - Developing): 50 points
- Option 3 (Level 3 - Defined): 75 points
- Option 4 (Level 4 - Optimizing): 100 points

**Total Questions**: 85 questions across 10 categories

---

## Category 1: Container & Image Management (10 questions)

### Question 1.1: Container Image Registry

**Question**: How do you manage container image storage and distribution?

**Options**:
1. **Initial** (25 pts): We pull images directly from public Docker Hub with no private registry
2. **Developing** (50 pts): We use a private registry (Harbor, Artifactory, ECR) for some images, but no consistent policy
3. **Defined** (75 pts): All images are stored in a private registry with image scanning and access controls
4. **Optimizing** (100 pts): Enterprise-grade registry with automated scanning, vulnerability management, signing/verification, and multi-region replication

---

### Question 1.2: Image Security Scanning

**Question**: How do you scan container images for vulnerabilities?

**Options**:
1. **Initial** (25 pts): No automated security scanning; manual checks only or not done
2. **Developing** (50 pts): Scanning is done occasionally on select images using tools like Trivy or Clair
3. **Defined** (75 pts): Automated scanning integrated in CI/CD with policies to block high-severity vulnerabilities
4. **Optimizing** (100 pts): Continuous scanning with runtime monitoring, automated patching workflows, and compliance reporting

---

### Question 1.3: Image Tag Management

**Question**: How do you manage image tags and versions?

**Options**:
1. **Initial** (25 pts): We use `:latest` tag for most deployments
2. **Developing** (50 pts): We use semantic versioning but it's not consistently applied across all images
3. **Defined** (75 pts): Strict tagging policy with semantic versioning, git commit SHAs, and immutable tags
4. **Optimizing** (100 pts): Automated tag management with promotion workflows (dev → staging → prod) and full traceability

---

### Question 1.4: Base Image Management

**Question**: How do you manage base images for your containers?

**Options**:
1. **Initial** (25 pts): Teams use various base images from different sources with no standardization
2. **Developing** (50 pts): We have recommended base images but enforcement is manual
3. **Defined** (75 pts): Standardized, hardened base images with regular updates and patching schedule
4. **Optimizing** (100 pts): Automated base image pipeline with security hardening, minimal images, and automatic rebuild triggers

---

### Question 1.5: Multi-stage Builds

**Question**: How do you optimize container image builds?

**Options**:
1. **Initial** (25 pts): Single-stage builds with build tools and runtime in the same image
2. **Developing** (50 pts): Some images use multi-stage builds to reduce size
3. **Defined** (75 pts): Multi-stage builds are standard practice with documented build patterns
4. **Optimizing** (100 pts): Optimized multi-stage builds with caching strategies, layer optimization, and automated size monitoring

---

## Category 2: Cluster Architecture & Configuration (10 questions)

### Question 2.1: High Availability

**Question**: How is high availability implemented for your Kubernetes control plane?

**Options**:
1. **Initial** (25 pts): Single master node with no redundancy
2. **Developing** (50 pts): Multiple master nodes but manual failover or untested HA setup
3. **Defined** (75 pts): Highly available control plane with automated failover and regular DR drills
4. **Optimizing** (100 pts): Multi-zone/region control plane with automated recovery, load balancing, and 99.99%+ uptime SLA

---

### Question 2.2: Cluster Upgrades

**Question**: How do you handle Kubernetes cluster upgrades?

**Options**:
1. **Initial** (25 pts): No regular upgrade schedule; running outdated versions
2. **Developing** (50 pts): Upgrades done occasionally with significant downtime and manual processes
3. **Defined** (75 pts): Regular upgrade schedule (quarterly) with documented runbooks and testing in non-prod
4. **Optimizing** (100 pts): Blue-green cluster upgrades or in-place rolling updates with zero downtime and automated rollback capabilities

---

### Question 2.3: Node Management

**Question**: How do you manage Kubernetes worker nodes?

**Options**:
1. **Initial** (25 pts): Manually provisioned nodes with inconsistent configurations
2. **Developing** (50 pts): Nodes provisioned via IaC but patching and upgrades are manual
3. **Defined** (75 pts): Automated node lifecycle management with node pools and regular patching
4. **Optimizing** (100 pts): Fully automated node management with auto-healing, auto-upgrades, and predictive scaling

---

### Question 2.4: Multi-tenancy

**Question**: How do you implement multi-tenancy in your clusters?

**Options**:
1. **Initial** (25 pts): Single namespace or no isolation between teams/applications
2. **Developing** (50 pts): Namespace-based separation but limited policy enforcement
3. **Defined** (75 pts): Hard multi-tenancy with namespaces, RBAC, resource quotas, and network policies
4. **Optimizing** (100 pts): Advanced multi-tenancy with hierarchical namespaces, policy as code, and tenant-level isolation guarantees

---

### Question 2.5: Configuration Management

**Question**: How do you manage Kubernetes configuration files and manifests?

**Options**:
1. **Initial** (25 pts): Manual kubectl apply with YAML files stored locally
2. **Developing** (50 pts): Configurations in Git but no templating or environment management
3. **Defined** (75 pts): Helm charts or Kustomize with version control and environment-specific overlays
4. **Optimizing** (100 pts): GitOps-based deployment with automated sync, drift detection, and policy enforcement

---

## Category 3: Networking & Service Mesh (10 questions)

### Question 3.1: Container Network Interface (CNI)

**Question**: What CNI plugin do you use and how is it managed?

**Options**:
1. **Initial** (25 pts): Default CNI (kubenet) with basic networking only
2. **Developing** (50 pts): Production CNI (Calico, Cilium, etc.) but not fully configured for advanced features
3. **Defined** (75 pts): Enterprise CNI with network policies, encryption, and monitoring
4. **Optimizing** (100 pts): Advanced CNI with eBPF, zero-trust networking, and application-aware policies

---

### Question 3.2: Ingress Controller

**Question**: How do you expose services externally?

**Options**:
1. **Initial** (25 pts): NodePort or LoadBalancer services with no ingress controller
2. **Developing** (50 pts): Basic ingress controller (NGINX, Traefik) for HTTP routing
3. **Defined** (75 pts): Production-grade ingress with TLS termination, rate limiting, and WAF integration
4. **Optimizing** (100 pts): API Gateway with advanced traffic management, mTLS, observability, and multi-cluster routing

---

### Question 3.3: Service Mesh

**Question**: Do you use a service mesh and to what extent?

**Options**:
1. **Initial** (25 pts): No service mesh; direct service-to-service communication
2. **Developing** (50 pts): Service mesh deployed but only for select applications
3. **Defined** (75 pts): Service mesh (Istio, Linkerd) with mTLS, traffic management, and observability
4. **Optimizing** (100 pts): Full service mesh adoption with advanced features like circuit breaking, fault injection, and multi-cluster mesh

---

### Question 3.4: Network Policies

**Question**: How do you control pod-to-pod communication?

**Options**:
1. **Initial** (25 pts): No network policies; all pods can communicate freely
2. **Developing** (50 pts): Basic network policies for some critical applications
3. **Defined** (75 pts): Comprehensive network policies with default deny and explicit allows
4. **Optimizing** (100 pts): Zero-trust network architecture with automated policy generation and continuous compliance verification

---

### Question 3.5: DNS Management

**Question**: How is DNS configured and managed in your clusters?

**Options**:
1. **Initial** (25 pts): Default CoreDNS with no customization or monitoring
2. **Developing** (50 pts): CoreDNS with basic customization and some monitoring
3. **Defined** (75 pts): Optimized DNS with caching, custom zones, and performance monitoring
4. **Optimizing** (100 pts): Advanced DNS with global load balancing, query analytics, and automated troubleshooting

---

## Category 4: Security & Compliance (15 questions)

### Question 4.1: RBAC Implementation

**Question**: How is Role-Based Access Control (RBAC) implemented in your Kubernetes clusters?

**Options**:
1. **Initial** (25 pts): No RBAC configured; all users have cluster-admin access or use default service accounts
2. **Developing** (50 pts): Basic RBAC with namespace-level roles for different teams, but no regular audits
3. **Defined** (75 pts): Comprehensive RBAC with principle of least privilege, regularly audited, and documented
4. **Optimizing** (100 pts): Advanced RBAC with automated policy enforcement, SSO/IdP integration, continuous compliance monitoring, and audit logging

---

### Question 4.2: Secrets Management

**Question**: How do you manage secrets in Kubernetes?

**Options**:
1. **Initial** (25 pts): Secrets in plaintext ConfigMaps or hardcoded in images
2. **Developing** (50 pts): Kubernetes Secrets API but base64 encoded only
3. **Defined** (75 pts): External secrets management (Vault, AWS Secrets Manager) with encryption at rest
4. **Optimizing** (100 pts): Enterprise secrets management with rotation, dynamic secrets, audit trails, and just-in-time access

---

### Question 4.3: Pod Security

**Question**: How do you enforce pod security standards?

**Options**:
1. **Initial** (25 pts): No pod security policies or standards enforced
2. **Developing** (50 pts): Some pod security admission controls but inconsistently applied
3. **Defined** (75 pts): Pod Security Standards (baseline or restricted) enforced cluster-wide
4. **Optimizing** (100 pts): Advanced policy enforcement with OPA/Gatekeeper, custom policies, and automated remediation

---

### Question 4.4: Image Pull Policies

**Question**: How do you ensure only authorized images are deployed?

**Options**:
1. **Initial** (25 pts): No restrictions; any image can be pulled and deployed
2. **Developing** (50 pts): Image pull secrets configured but no enforcement of allowed registries
3. **Defined** (75 pts): Image pull policies with allowed registries and basic validation
4. **Optimizing** (100 pts): Image admission with signature verification, vulnerability checks, and policy-based deployment gates

---

### Question 4.5: Runtime Security

**Question**: How do you monitor and protect running containers?

**Options**:
1. **Initial** (25 pts): No runtime security monitoring
2. **Developing** (50 pts): Basic monitoring with alerts for suspicious activity
3. **Defined** (75 pts): Runtime security tools (Falco, Aqua) with behavioral analysis
4. **Optimizing** (100 pts): Comprehensive runtime protection with anomaly detection, automated response, and threat intelligence integration

---

### Question 4.6: Compliance Frameworks

**Question**: Do you comply with security frameworks (PCI DSS, HIPAA, SOC 2, etc.)?

**Options**:
1. **Initial** (25 pts): No compliance requirements or frameworks followed
2. **Developing** (50 pts): Working towards compliance but no formal certification
3. **Defined** (75 pts): Certified for one or more compliance frameworks with regular audits
4. **Optimizing** (100 pts): Multi-framework compliance with continuous compliance monitoring and automated evidence collection

---

### Question 4.7: Audit Logging

**Question**: How do you audit Kubernetes API access and changes?

**Options**:
1. **Initial** (25 pts): No audit logging enabled
2. **Developing** (50 pts): Audit logs enabled but not regularly reviewed
3. **Defined** (75 pts): Comprehensive audit logging with centralized storage and regular reviews
4. **Optimizing** (100 pts): Advanced audit analytics with anomaly detection, alerting, and compliance reporting

---

## Category 5: Observability & Monitoring (10 questions)

### Question 5.1: Metrics Collection

**Question**: How do you collect and visualize metrics from your Kubernetes clusters?

**Options**:
1. **Initial** (25 pts): No metrics collection or basic kubectl top usage
2. **Developing** (50 pts): Metrics server deployed but limited visualization
3. **Defined** (75 pts): Prometheus + Grafana with dashboards for cluster and application metrics
4. **Optimizing** (100 pts): Full observability stack with custom metrics, SLIs/SLOs, and predictive analytics

---

### Question 5.2: Logging Infrastructure

**Question**: How do you collect, aggregate, and analyze logs?

**Options**:
1. **Initial** (25 pts): No centralized logging; kubectl logs only
2. **Developing** (50 pts): Basic log aggregation (Fluentd/Fluent Bit) with limited retention
3. **Defined** (75 pts): Centralized logging (ELK, Loki) with structured logs and query capabilities
4. **Optimizing** (100 pts): Advanced log analytics with ML-based anomaly detection, log correlation, and long-term retention

---

### Question 5.3: Distributed Tracing

**Question**: Do you implement distributed tracing for microservices?

**Options**:
1. **Initial** (25 pts): No distributed tracing implemented
2. **Developing** (50 pts): Tracing for select services but not standardized
3. **Defined** (75 pts): Distributed tracing (Jaeger, Zipkin) across all services with sampling
4. **Optimizing** (100 pts): Full-stack tracing with automatic instrumentation, trace analytics, and dependency mapping

---

### Question 5.4: Alerting

**Question**: How do you alert on issues in your Kubernetes environment?

**Options**:
1. **Initial** (25 pts): No alerting; issues discovered reactively
2. **Developing** (50 pts): Basic alerts configured but many false positives
3. **Defined** (75 pts): Well-tuned alerts for critical metrics with proper escalation
4. **Optimizing** (100 pts): Intelligent alerting with ML-based anomaly detection, alert correlation, and automated remediation

---

### Question 5.5: Application Performance Monitoring (APM)

**Question**: How do you monitor application performance in Kubernetes?

**Options**:
1. **Initial** (25 pts): No APM tools; basic health checks only
2. **Developing** (50 pts): APM tools deployed for some applications
3. **Defined** (75 pts): Comprehensive APM with transaction tracing and code-level insights
4. **Optimizing** (100 pts): Full-stack APM with user experience monitoring, business metrics, and predictive analytics

---

## Category 6: CI/CD & GitOps (10 questions)

### Question 6.1: CI/CD Pipeline Integration

**Question**: How is your CI/CD pipeline integrated with Kubernetes?

**Options**:
1. **Initial** (25 pts): Manual deployments with kubectl apply
2. **Developing** (50 pts): Basic CI/CD with automated builds but manual deployments
3. **Defined** (75 pts): Fully automated CI/CD with GitOps practices (ArgoCD, Flux)
4. **Optimizing** (100 pts): Advanced CI/CD with progressive delivery, automated testing, and deployment verification

---

### Question 6.2: Deployment Strategies

**Question**: What deployment strategies do you use?

**Options**:
1. **Initial** (25 pts): Recreate deployments with downtime
2. **Developing** (50 pts): Rolling updates but no advanced strategies
3. **Defined** (75 pts): Blue-green or canary deployments for critical services
4. **Optimizing** (100 pts): Progressive delivery with automated canary analysis, traffic splitting, and automatic rollback

---

### Question 6.3: GitOps Practices

**Question**: How do you manage infrastructure and application configuration?

**Options**:
1. **Initial** (25 pts): Manual configuration changes directly in cluster
2. **Developing** (50 pts): Some configurations in Git but manual sync
3. **Defined** (75 pts): GitOps with automated sync and drift detection
4. **Optimizing** (100 pts): Full GitOps with policy as code, automated compliance checks, and self-healing

---

## Category 7: Resource Management & Optimization (8 questions)

### Question 7.1: Resource Requests and Limits

**Question**: How do you set resource requests and limits for pods?

**Options**:
1. **Initial** (25 pts): No resource requests or limits defined
2. **Developing** (50 pts): Some pods have requests/limits but many don't
3. **Defined** (75 pts): All pods have appropriate requests and limits based on profiling
4. **Optimizing** (100 pts): Automated resource right-sizing with VPA and continuous optimization

---

### Question 7.2: Horizontal Pod Autoscaling

**Question**: How do you scale applications based on demand?

**Options**:
1. **Initial** (25 pts): Fixed replica counts with manual scaling
2. **Developing** (50 pts): HPA configured for some applications but basic metrics only
3. **Defined** (75 pts): HPA with custom metrics and proper configuration
4. **Optimizing** (100 pts): Advanced autoscaling with KEDA, predictive scaling, and cost optimization

---

### Question 7.3: Vertical Pod Autoscaling

**Question**: Do you use Vertical Pod Autoscaling (VPA)?

**Options**:
1. **Initial** (25 pts): No VPA; resource requests never adjusted
2. **Developing** (50 pts): VPA in recommendation mode only
3. **Defined** (75 pts): VPA actively updating pod resources for non-critical workloads
4. **Optimizing** (100 pts): VPA fully integrated with HPA and proper orchestration to prevent conflicts

---

### Question 7.4: Resource Quotas

**Question**: How do you prevent resource overconsumption?

**Options**:
1. **Initial** (25 pts): No resource quotas or limits at namespace level
2. **Developing** (50 pts): Basic resource quotas for some namespaces
3. **Defined** (75 pts): Comprehensive resource quotas with monitoring and alerts
4. **Optimizing** (100 pts): Dynamic resource quotas based on usage patterns with chargeback/showback

---

## Category 8: Disaster Recovery & Business Continuity (8 questions)

### Question 8.1: Backup Strategy

**Question**: How do you back up Kubernetes resources and persistent data?

**Options**:
1. **Initial** (25 pts): No backup strategy; relying on source control only
2. **Developing** (50 pts): Manual backups done occasionally
3. **Defined** (75 pts): Automated backups with Velero or similar tools
4. **Optimizing** (100 pts): Comprehensive backup solution with automated testing, cross-region replication, and rapid recovery

---

### Question 8.2: Persistent Volume Backups

**Question**: How do you back up persistent volumes?

**Options**:
1. **Initial** (25 pts): No PV backups; data loss risk
2. **Developing** (50 pts): Manual snapshots when remembered
3. **Defined** (75 pts): Automated PV snapshots with retention policies
4. **Optimizing** (100 pts): Application-consistent backups with point-in-time recovery and cross-region replication

---

### Question 8.3: Disaster Recovery Testing

**Question**: How often do you test disaster recovery procedures?

**Options**:
1. **Initial** (25 pts): No DR testing; untested recovery procedures
2. **Developing** (50 pts): DR tested once a year or less
3. **Defined** (75 pts): Quarterly DR drills with documented procedures
4. **Optimizing** (100 pts): Monthly automated DR tests with metrics, chaos engineering, and continuous improvement

---

### Question 8.4: Multi-Cluster/Multi-Region

**Question**: How is your Kubernetes deployment distributed geographically?

**Options**:
1. **Initial** (25 pts): Single cluster in one availability zone
2. **Developing** (50 pts): Single cluster across multiple AZs
3. **Defined** (75 pts): Multiple clusters in different regions with manual failover
4. **Optimizing** (100 pts): Multi-region active-active with automated failover, global load balancing, and data replication

---

## Category 9: Multi-tenancy & Governance (7 questions)

### Question 9.1: Namespace Management

**Question**: How do you organize and manage namespaces?

**Options**:
1. **Initial** (25 pts): Few namespaces with mixed workloads
2. **Developing** (50 pts): Namespaces per team but no governance
3. **Defined** (75 pts): Structured namespace strategy with naming conventions and RBAC
4. **Optimizing** (100 pts): Hierarchical namespaces with automated provisioning and policy inheritance

---

### Question 9.2: Policy Enforcement

**Question**: How do you enforce organizational policies?

**Options**:
1. **Initial** (25 pts): No automated policy enforcement
2. **Developing** (50 pts): Manual policy checks during code review
3. **Defined** (75 pts): Admission controllers with basic policy enforcement
4. **Optimizing** (100 pts): Policy as code with OPA/Gatekeeper, automated remediation, and compliance reporting

---

### Question 9.3: Tenant Isolation

**Question**: How do you isolate tenants in shared clusters?

**Options**:
1. **Initial** (25 pts): No isolation; shared namespaces
2. **Developing** (50 pts): Namespace-based isolation only
3. **Defined** (75 pts): Strong isolation with RBAC, network policies, and resource quotas
4. **Optimizing** (100 pts): Hard multi-tenancy with virtual clusters, isolated control planes, and guaranteed SLAs

---

## Category 10: FinOps & Cost Optimization (7 questions)

### Question 10.1: Cost Visibility

**Question**: How do you track Kubernetes infrastructure costs?

**Options**:
1. **Initial** (25 pts): No cost visibility; total cloud bill only
2. **Developing** (50 pts): Basic cost allocation by cluster
3. **Defined** (75 pts): Cost visibility per namespace/team with tagging
4. **Optimizing** (100 pts): Real-time cost analytics with showback/chargeback, forecasting, and optimization recommendations

---

### Question 10.2: Resource Optimization

**Question**: How do you identify and eliminate waste?

**Options**:
1. **Initial** (25 pts): No resource optimization efforts
2. **Developing** (50 pts): Manual review of underutilized resources quarterly
3. **Defined** (75 pts): Regular optimization using cost tools (Kubecost, Fairwinds)
4. **Optimizing** (100 pts): Automated optimization with policy-driven rightsizing and proactive recommendations

---

### Question 10.3: Spot/Preemptible Instances

**Question**: Do you use spot or preemptible instances for cost savings?

**Options**:
1. **Initial** (25 pts): All on-demand instances
2. **Developing** (50 pts): Experimenting with spot instances for dev/test
3. **Defined** (75 pts): Spot instances for fault-tolerant workloads with proper handling
4. **Optimizing** (100 pts): Optimized mix of on-demand, spot, and reserved/savings plans with automated management

---

### Question 10.4: Cluster Autoscaling

**Question**: How do you scale cluster capacity?

**Options**:
1. **Initial** (25 pts): Fixed cluster size, manually scaled
2. **Developing** (50 pts): Cluster autoscaler enabled but basic configuration
3. **Defined** (75 pts): Optimized cluster autoscaler with multiple node pools
4. **Optimizing** (100 pts): Advanced autoscaling with bin-packing optimization, priority-based scheduling, and cost-aware policies

---

## Scoring Summary

| Category | Weight | # Questions | Max Score |
|----------|--------|-------------|-----------|
| Container & Image Management | 1.0 | 10 | 1,000 |
| Cluster Architecture | 1.0 | 10 | 1,000 |
| Networking & Service Mesh | 1.0 | 10 | 1,000 |
| Security & Compliance | 1.5 | 15 | 1,500 |
| Observability & Monitoring | 1.2 | 10 | 1,200 |
| CI/CD & GitOps | 1.0 | 10 | 1,000 |
| Resource Management | 1.0 | 8 | 800 |
| Disaster Recovery | 1.3 | 8 | 1,040 |
| Multi-tenancy & Governance | 0.8 | 7 | 560 |
| FinOps & Cost Optimization | 0.7 | 7 | 490 |
| **TOTAL** | **10.5** | **85** | **9,590** |

**Weighted Overall Score Calculation:**
```
Overall Score = Σ (Category Score × Category Weight) / Σ (Category Weight)
```

**Maturity Level Thresholds:**
- Level 1 (Initial): 0-20%
- Level 2 (Developing): 21-40%
- Level 3 (Defined): 41-60%
- Level 4 (Managed): 61-80%
- Level 5 (Optimizing): 81-100%

---

## JSON Format for Database Import

```json
{
  "categories": [...],
  "questions": [
    {
      "id": "q1-1",
      "categoryId": "container-image",
      "questionText": "How do you manage container image storage and distribution?",
      "description": "Assess your container registry maturity",
      "displayOrder": 1,
      "options": [
        {
          "optionText": "We pull images directly from public Docker Hub with no private registry",
          "maturityLevel": 1,
          "score": 25,
          "description": "Initial - Security and reliability risks",
          "displayOrder": 1
        },
        ...
      ]
    }
  ]
}
```

---

This questionnaire provides a comprehensive assessment across all critical areas of Kubernetes operations!
