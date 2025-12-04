# Project  — Observability Stack + Application Tracing

Tech stack:
- Node.js service with OpenTelemetry (traces + metrics + correlation IDs)
- OpenTelemetry Collector (OTLP in, Prometheus metrics out)
- Prometheus + Grafana (kube-prometheus-stack)
- Kubernetes (Minikube or EKS)

High-level flow:
1. Build and containerize a Node.js service with OTel instrumentation.
2. Deploy the service and OTel Collector to Kubernetes.
3. Install kube-prometheus-stack (Prometheus, Grafana, Alertmanager).
4. Scrape metrics from the OTel Collector.
5. Build Grafana dashboards and Prometheus alert rules.

---

### Step 1 – Prepare Your Environment

```bash
# Create project folders
mkdir -p ~/devops-projects/observability-otel-prometheus-grafana/{app,k8s,otel,monitoring}
cd ~/devops-projects/observability-otel-prometheus-grafana

# Init git and connect to GitHub
git init
git remote add origin <YOUR_GITHUB_REPO_URL>

# Start local Kubernetes (Minikube example)
minikube start

# Check cluster
kubectl get nodes

# Create namespace for the project
kubectl create namespace observability-demo
kubectl get ns
```

---

### Step 2 – Create a Simple Node.js HTTP API

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/app

# Init Node.js project
npm init -y

# Install Express
npm install express

# Run the app locally
node index.js

# Test endpoints (from another terminal)
curl http://localhost:3000/health
curl http://localhost:3000/api/items
```

---

### Step 3 – Add OpenTelemetry Tracing, Metrics & Correlation IDs

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/app

# Install OpenTelemetry libraries (example set)
npm install \
  @opentelemetry/api \
  @opentelemetry/sdk-node \
  @opentelemetry/auto-instrumentations-node \
  @opentelemetry/exporter-trace-otlp-http \
  @opentelemetry/exporter-metrics-otlp-http

# Run app with tracing bootstrap
node -r ./tracing.js index.js

# Send some test requests
curl http://localhost:3000/health
curl http://localhost:3000/api/items
```

---

### Step 4 – Containerize the App & Push to Docker Hub

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/app

# (Optional) login to Docker Hub
docker login

# Build and tag image
docker build -t <DOCKERHUB_USER>/otel-demo-app:v1 .

# Push image
docker push <DOCKERHUB_USER>/otel-demo-app:v1
```

---

### Step 5 – Deploy the Instrumented App to Kubernetes

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/k8s

# Apply Deployment and Service
kubectl apply -f deployment.yaml -n observability-demo
kubectl apply -f service.yaml -n observability-demo

# Check pod status
kubectl get pods -n observability-demo

# View app logs
kubectl logs -n observability-demo <APP_POD_NAME>

# (Optional) Port-forward to test from local machine
kubectl port-forward svc/observability-demo-service 8080:3000 -n observability-demo

# Test through Kubernetes Service
curl http://localhost:8080/health
curl http://localhost:8080/api/items
```

---

### Step 6 – Deploy OpenTelemetry Collector

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/otel

# Add OTel Helm repo (once)
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
helm repo update

# Install / upgrade OTel Collector with custom values
helm upgrade --install otel-collector open-telemetry/opentelemetry-collector \
  -n observability-demo \
  -f collector-values.yaml

# Create Service for Prometheus to scrape OTel metrics
kubectl apply -f otel-collector-metrics-service.yaml

# Check pods and services
kubectl get pods -n observability-demo
kubectl get svc -n observability-demo
kubectl describe svc otel-collector-metrics -n observability-demo
```

---

### Step 7 – Install Prometheus + Grafana (kube-prometheus-stack)

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/monitoring

# Add Prometheus community Helm repo (once)
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Create monitoring namespace
kubectl create namespace monitoring
kubectl apply -f slack-webhook-secret.yaml -n monitoring
kubectl apply -f alertmanager-config.yaml -n monitoring

# Install kube-prometheus-stack with custom values
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack \
  -n monitoring \
  -f kube-prometheus-values.yaml

# Apply ServiceMonitor for OTel Collector
kubectl apply -f servicemonitor-otel.yaml -n monitoring

# Check that components are running
kubectl get pods -n monitoring
kubectl get svc -n monitoring

# Port-forward Prometheus and Grafana
kubectl port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090 -n monitoring
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

---

### Step 8 – Build Grafana Dashboards for the Service

```bash
# Reuse existing port-forward for Grafana
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

*(Dashboard creation itself is done through the Grafana UI.)*

---

### 🟦 Overall Request Rate (how many requests per second)

```promql
sum(
  rate(
    http_server_duration_milliseconds_count{
      exported_job="observability-demo-service"
    }[5m]
  )
)
```

---

### 🔴 5xx Error Rate (how many 5xx per second)

```promql
sum(
  rate(
    http_server_duration_milliseconds_count{
      exported_job="observability-demo-service",
      http_status_code=~"5.."
    }[5m]
  )
)
```

---

### 🟠 p95 Request Latency (ms)

```promql
histogram_quantile(
  0.95,
  sum(
    rate(
      http_server_duration_milliseconds_bucket{
        exported_job="observability-demo-service"
      }[5m]
    )
  ) by (le)
)
```

---

### 🟡 Pod Restart Count (app + collector)

```promql
sum by (pod) (
  kube_pod_container_status_restarts_total{
    namespace="observability-demo"
  }
)
```

In Grafana, for each panel you:

1. Click **Add panel** → **Edit**
2. Choose **Prometheus** as data source
3. Paste one of the expressions above into the **Query** box
4. Save the dashboard as `OTel Demo – Service Overview`


---

### Step 9 – Configure Prometheus Alert Rules

```bash
cd ~/devops-projects/observability-otel-prometheus-grafana/monitoring

# Apply alert rules
kubectl apply -f alerts.yaml -n monitoring

# Check PrometheusRule
kubectl get prometheusrule -n monitoring
kubectl describe prometheusrule observability-alert-rules -n monitoring

# Port-forward Alertmanager (for alert view)
kubectl port-forward svc/monitoring-kube-prometheus-alertmanager 9093:9093 -n monitoring
```

---

### Step 10 – Simulate Incidents & Practice On-Call

```bash
# Port-forward app Service
kubectl port-forward svc/observability-demo-service 8080:3000 -n observability-demo

# Generate load + 5xx errors and slow requests
while true; do
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/items
  sleep 1
done
```

---

### Most Challenging Issue – OTel Collector CrashLoopBackOff

```bash
# Check OTel Collector pod status and logs
kubectl get pods -n observability-demo
kubectl logs otel-collector-opentelemetry-collector-XXXX -n observability-demo

# Apply fixed collector config
cd ~/devops-projects/observability-otel-prometheus-grafana/otel
helm upgrade otel-collector open-telemetry/opentelemetry-collector \
  -n observability-demo -f collector-values.yaml

# Create Service so Prometheus can scrape OTel metrics
kubectl apply -f otel-collector-metrics-service.yaml
kubectl get svc -n observability-demo
```

---
---

## Runbook: Troublesbleshooting Slow Requests & High Error Rates

This is how I debug slow requests or many `5xx` errors in this project.

### 1. Check alerts

1. Open Prometheus **Alerts** page.
2. Look for:
   - `HighLatencyP95` (slow requests)
   - `HighErrorRate` (many 5xx errors)
3. Check if they are **Firing**, and since when.

### 2. Look at dashboards

1. Open Grafana.
2. Go to the service dashboard for `observability-demo-service`.
3. Check:
   - Request rate (RPS)
   - Error rate (5xx)
   - p95 / p99 latency
4. Note the **time** when the problem started (for example, “around 14:05”).

### 3. Check pod and logs

1. List pods:

   ```bash
   kubectl get pods -n observability-demo
````

2. Look at logs for the app pod:

   ```bash
   kubectl logs <app-pod-name> -n observability-demo
   ```

3. Search for:

   * `cid=` (correlation ID)
   * very high `dbDelay` values
   * `status=500` / error messages

### 4. Trace one bad or slow request

1. Pick one log line with:

   * high `dbDelay` **or**
   * a 500 error.
2. Copy the `cid` (correlation ID).
3. Go back to Grafana:

   * Zoom into the time around that request.
   * Confirm that latency or error graphs spike at the same time.

### 5. Find and fix the cause

Examples of possible fixes:

* If `dbDelay` is always very high → check or fix the fake DB call / real DB call in the code.
* If many 500 errors → check recent code changes, config, or external dependencies.

After changing the code:

1. Build and push a new image.
2. Update the Kubernetes Deployment.
3. Wait for the new pods to be **Running**.

### 6. Confirm that things are back to normal

1. Prometheus Alerts:

   * `HighLatencyP95` / `HighErrorRate` should go from **Firing** to **Inactive**.
2. Grafana:

   * Latency and error rate should go back to normal levels.
3. Logs:

   * Fewer or no 500 errors.
   * `dbDelay` back to normal range.


### 7. Write a short incident note

After the issue is fixed, I write down:

* What happened
* What caused it
* How I found it
* What I changed to fix it
* How to avoid it next time

```
