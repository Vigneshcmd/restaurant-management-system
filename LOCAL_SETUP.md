# Grill & Bake — Local Development Setup & Operations Guide

**Role**: Principal DevOps Architect & Technical Lead  
**Scope**: Full Stack Multi-Service Local Installation  

This guide provides step-by-step instructions to install, configure, and launch the complete **Grill & Bake** application suite on your local development machine.

---

## 🛠️ 1. Required Software & Runtime Environments

Ensure your local operating system has the following core engines installed:

* **Node.js**: `v20.x.x` or `v18.x.x` (LTS recommended)
* **Python**: `3.10.x` or `3.11.x`
* **PostgreSQL**: `v15` or higher (standard relational database)
* **Redis**: `v7.x.x` (analytical cache and token rate limiter)
* **Git**: Modern git client (to clone and publish code)

---

## 🗂️ 2. Environment Variables Configuration

Create a `.env` file in the root directory of the project. Copy the template below and configure it with your local credentials:

```env
# Node.js Express Configuration
NODE_ENV=development
PORT=3000
JWT_SECRET=grill_bake_super_secure_secret_key_102938!
SESSION_SECRET=cookie_secret_long_random_hash_string!

# PostgreSQL Database Adapter
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/grill_bake_db

# Redis Analytical Cache
REDIS_URL=redis://127.0.0.1:6379

# AWS S3 Cloud Storage (Optional - falls back to local storage)
S3_BUCKET_NAME=grill-bake-production-bucket
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# Python FastAPI Microservice Endpoint
FASTAPI_SERVICE_URL=http://localhost:5000
```

---

## 🚀 3. Multi-Service Installation Steps

Follow this exact sequence to bootstrap all modules:

### Step A: Clone & Install Node.js Dependencies
1. Navigate to the cloned repository root:
   ```bash
   cd grill-bake-platform
   ```
2. Install all core Node.js packages (Vite, React, Material UI, Express, Socket.IO, pg, ioredis):
   ```bash
   npm install
   ```

### Step B: Initialize the PostgreSQL Database
1. Launch your PostgreSQL CLI or GUI tool (e.g., pgAdmin, DBeaver) and create a fresh database named `grill_bake_db`:
   ```sql
   CREATE DATABASE grill_bake_db;
   ```
2. Execute the pre-compiled seed schema file to configure tables, indexes, and primary constraints:
   ```bash
   psql -h localhost -U postgres -d grill_bake_db -f database/schema.sql
   ```

### Step C: Configure & Install Python AI Microservice
1. Navigate to the `/ai_service` directory:
   ```bash
   cd ai_service
   ```
2. Create a clean Python Virtual Environment:
   ```bash
   python -m venv venv
   ```
3. Activate the virtual environment:
   * **Mac / Linux**:
     ```bash
     source venv/bin/activate
     ```
   * **Windows (CMD/PowerShell)**:
     ```bash
     venv\Scripts\activate
     ```
4. Install all machine learning, modeling, and FastAPI server libraries:
   ```bash
   pip install -r requirements.txt
   ```

---

## 🚥 4. Launching the Services locally

To run the complete platform, you must launch three processes. Open separate terminal tabs/windows for each process:

### Terminal A: Docker Infrastructure Services (Optional)
If you prefer running Postgres and Redis in container isolation rather than direct OS installs, you can launch them using the bundled compose file:
```bash
docker-compose up -d postgres redis
```

### Terminal B: Start the Python FastAPI AI Microservice
1. Navigate to `/ai_service` and activate your virtual environment.
2. Initialize model training to fit the XGBoost estimators and generate the binary joblib model files:
   ```bash
   python training.py
   ```
3. Launch the FastAPI server on port `5000`:
   ```bash
   uvicorn main:app --host 127.0.0.1 --port 5000 --reload
   ```

### Terminal C: Start the Full-Stack Node.js Application
1. In the root folder, launch the joint Express backend + Vite client dev server:
   ```bash
   npm run dev
   ```
2. The web client will build in-memory and launch on **`http://localhost:3000`**.

---

## 📦 5. Compiling the Production Release Build

To prepare the application for production hosting, execute the single unified compiler command:
```bash
npm run build
```
This compiler command runs two actions:
1. Bundles and minifies the React SPA client to standard, optimized static assets inside the `/dist` directory.
2. Bundles the Express TypeScript backend into a single self-contained CommonJS `/dist/server.cjs` file using `esbuild` to bypass ES Module import runtime checks.

To test the production-built bundle locally:
```bash
npm run start
```

---

## 📈 6. Expected Running URLs & Access Ports

* **React Frontend Client & Express API**: `http://localhost:3000`
* **Express API Health Check Route**: `http://localhost:3000/api/health`
* **Python FastAPI Microservice Docs**: `http://localhost:5000/docs`
* **Python API Prediction Endpoint**: `http://localhost:5000/predict`
* **Dine-In Public QR Simulator**: `http://localhost:3000/table/03`

---

## 🩹 7. Troubleshooting & Common Errors

### Error: "Please wait while your application starts..." loads indefinitely
* **Cause**: The Express server is stuck attempting to connect to PostgreSQL or Redis during bootstrapping.
* **Solution**: Verify that your Postgres and Redis engines are actively running. Check your `.env` variables and verify you can connect using a standard CLI client.

### Error: "Failed to fetch AI forecasts — Loading math fallback." on Manager Dashboard
* **Cause**: Node cannot communicate with the FastAPI service.
* **Solution**: Ensure your FastAPI server is active on `http://localhost:5000`. Verify that the `FASTAPI_SERVICE_URL` variable inside `.env` correctly points to port `5000`.

### Error: "Failed to locate model files." at FastAPI startup
* **Cause**: The XGBoost joblib model binaries have not been generated yet.
* **Solution**: Navigate to `/ai_service` and run `python training.py` to compile features, fit estimators, and write model binaries to disk.
