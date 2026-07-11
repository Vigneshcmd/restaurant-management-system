# Grill & Bake — System Administrator & Operations Guide
**Role**: Principal Systems Administrator & Lead Security Engineer  
**Security Level**: Admin Core Access Only  

---

## 1. System Maintenance & User Management
As a Grill & Bake administrator, user security and role-based access management are under your direct control.

### 1.1 Role Permissions Matrix (RBAC)

| System Panel | Admin | Manager | Chef | Cashier | Guest |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Audit Logs Viewer** | 🟢 | 🔴 | 🔴 | 🔴 | 🔴 |
| **Inventory Threshold Adjuster** | 🟢 | 🟢 | 🔴 | 🔴 | 🔴 |
| **POS Billing Panel** | 🟢 | 🟢 | 🔴 | 🟢 | 🔴 |
| **Kitchen Tickets (KDS)** | 🟢 | 🔴 | 🟢 | 🔴 | 🔴 |
| **AI Demand Forecast retrainer** | 🟢 | 🟢 | 🔴 | 🔴 | 🔴 |
| **Dine-In Customer Self-Checkout** | 🔴 | 🔴 | 🔴 | 🔴 | 🟢 |

---

## 2. Database Administration
The PostgreSQL database stores all transaction records, inventory thresholds, menu items, categories, and audit logs.

### 2.1 Schema Management (Drizzle / SQL)
The schema is defined in `/database/schema.sql`. Any structural modifications must be done through formal SQL migrations or by editing schema files.
* To perform a backup of the local PostgreSQL instance:
```bash
pg_dump -h localhost -U postgres -d grill_bake_db -F c -b -v -f /backups/grill_bake_db_$(date +%Y%m%d).bak
```
* To restore a backup to a fresh Postgres database:
```bash
pg_restore -h localhost -U postgres -d grill_bake_db -v /backups/grill_bake_db_20260625.bak
```

---

## 3. Machine Learning Model Retraining (MLOps)
To maintain high prediction accuracy, the XGBoost demand forecasting models must be regularly retrained as new customer order datasets accumulate.

### 3.1 Triggering Model Retraining
To trigger a fresh model training run, run the python training file inside `/ai_service`:
```bash
python /ai_service/training.py
```
This script will:
1. Reload historical transaction records.
2. Re-engineer seasonal lag features and moving averages.
3. Train Model A (XGBoost Sales Volume Regressor) and Model B (XGBoost macro food waste risk model).
4. Evaluate test metrics against validation partitions.
5. Export the trained binary files (`restaurant_model.joblib` and `food_waste_model.joblib`).
6. Append the active metrics and metadata to the MLOps Model Registry `/ai_service/model_registry.json`.

---

## 4. Security Audit Logging & Compliance
Every high-impact state change (such as price changes, auth attempts, large bulk inventory updates) writes a secure audit log.

### 4.1 Audit Logs Schema & View
* **Access URL**: Accessible strictly via the Administrator Dashboard under "Audit Logs".
* **Logging Adapter**: Handled via the express server. All log events record:
  * **Timestamp** (UTC ISO format)
  * **User Identity / Role**
  * **Action Type** (e.g. `AUTH_LOGIN_SUCCESS`, `INVENTORY_UPDATE`, `PRICE_REVISION`)
  * **Status** (Success / Fail)
  * **IP Address & User Agent**

---

## 5. Troubleshooting & Maintenance Playbooks

### 5.1 Playbook: Redis Analytical Cache Outage
* **Symptoms**: Billing dashboards are loading slowly; POS subtotal calculations lag.
* **Resolution**:
  1. Check Redis process status:
     ```bash
     redis-cli ping
     ```
  2. If down, restart the Redis container or daemon:
     ```bash
     docker-compose restart redis
     ```

### 5.2 Playbook: WebSockets Real-time Lag
* **Symptoms**: Tickets marked ready on KDS do not instantly update the cashiers' POS screen.
* **Resolution**:
  1. Check Socket.IO connection pooling logs in `/server/socket.ts`.
  2. Verify network firewalls allow WebSocket handshake protocols (`ws://` and `wss://`).
  3. Ensure HMR (Hot Module Replacement) is disabled (`DISABLE_HMR=true`) on the development container to prevent socket disruption.

---

## 6. Consolidated Enterprise Role Matrix

This section maps all user identities, privileges, access points, and operations inside the platform.

### 6.1 Administrator (System Owner)
* **What They Can Access**: Unrestricted access. All UI panels including active KDS, POS, Sockets Monitor, Inventory threshold Adjustments, and the exclusive **Audit Logs Viewer** panel.
* **What They Cannot Access**: None.
* **How & Where They Log In**: Authenticate via the secure **Lock Icon** popup card in the top right corner of the main dashboard header.
* **Credentials**: Username `admin` / Password `admin123`.
* **Actions They Can Perform**: View and export system security logs, adjust critical ingredient restock limits, change menu pricing and recipes, view real-time WebSocket connection pools, trigger dual-model ML retraining, and process payments.

### 6.2 Operations Manager
* **What They Can Access**: Dashboard metrics, inventory stock list, KDS queue monitor, POS Billing Panel, and AI Demand Forecasting graphs.
* **What They Cannot Access**: Strictly barred from viewing administrative **Audit Logs** and modifying system parameters.
* **How & Where They Log In**: Authenticate via the secure **Lock Icon** popup card in the top right corner of the main dashboard header.
* **Credentials**: Username `manager` / Password `manager123`.
* **Actions They Can Perform**: Trigger ingredient restocks, view low-stock warning alerts, inspect demand forecasts for tomorrow, monitor the real-time order queue, and check billing tables.

### 6.3 Chef / Kitchen Line Cook
* **What They Can Access**: Kitchen Display System (KDS), preparation queues, low-stock warnings, and forecast sheets.
* **What They Cannot Access**: Strictly denied access to POS Billing, Audit logs, system configurations, and price controls.
* **How & Where They Log In**: Authenticate via the secure **Lock Icon** popup card in the top right corner of the main dashboard header.
* **Credentials**: Username `chef` / Password `chef123`.
* **Actions They Can Perform**: Modify active order states (shift status from *Placed* to *Preparing* to *Ready*), view recipe ratios, and check the daily food-waste mitigation report.

### 6.4 Cashier / Front-of-House Staff
* **What They Can Access**: POS Billing Panel, active table seating maps, print-ready checkout receipt interfaces, and active order registers.
* **What They Cannot Access**: Denied access to Inventory stock counts, AI forecasts, audit tables, and configurations.
* **How & Where They Log In**: Authenticate via the secure **Lock Icon** popup card in the top right corner of the main dashboard header.
* **Credentials**: Username `cashier` / Password `cashier123`.
* **Actions They Can Perform**: Track active dining tables, compile taxes (CGST and SGST), generate print-ready customer receipts, process payments, and clear tables to vacant states.

### 6.5 Customer / Table Diner
* **What They Can Access**: Table-specific public dining menus, interactive shopping cart, custom preparation note inputs, and active order checkers.
* **What They Cannot Access**: Completely blocked from all back-office dashboard panels, metrics, logs, and database controls.
* **How & Where They Log In**: **No authentication or account registration is required**. Access is automatically granted by scanning a table-specific QR code or navigating directly to `/table/:id` (e.g. `/table/03`).
* **Credentials**: Public guest access (unauthenticated).
* **Actions They Can Perform**: Select items from the digital menu, customize orders, add chef notes, submit carts to the kitchen, and track active order states.

