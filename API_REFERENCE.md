# API Reference Manual — Grill & Bake Enterprise SaaS

This document is the official API specification for the **Grill & Bake** full-stack web backend.

---

## 🔐 1. Authentication Endpoints

### `POST /api/auth/login`
- **Description**: Authenticates user credentials and issues JWT tokens.
- **Auth Required**: None (Public).
- **Request Body**:
  ```json
  {
    "username": "admin",
    "password": "password"
  }
  ```
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "csrfToken": "CSRF_SECURE_TOKEN_559281",
    "user": {
      "id": "u-1",
      "username": "admin",
      "email": "admin@grillbake.com",
      "role": "Admin"
    }
  }
  ```

### `POST /api/auth/logout`
- **Description**: Revokes active session tokens.
- **Auth Required**: None.
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Logged out successfully"
  }
  ```

---

## 🔮 2. AI Forecasting & MLOps Metrics

### `GET /api/ai/forecast`
- **Description**: Queries tomorrow's predicted menu demand and raw ingredient procurement weights.
- **Auth Required**: Yes.
- **Role Required**: `Admin`, `Manager`, `Chef`.
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "date": "2026-06-26",
    "predictions": {
      "menu-item-1": 42,
      "menu-item-2": 18
    },
    "predictedIngredients": {
      "ing-1": 15.2,
      "ing-2": 18.0
    },
    "estimatedSavings": 42.50,
    "recommendations": [
      "Expected Chicken Waste: 4.2 kg. Recommendation: Reduce purchase by 15%. Expected Savings: ₹1,050."
    ]
  }
  ```

### `GET /api/ai/reports`
- **Description**: Fetches MLOps evaluation metrics, training history, and SHAP explainability variables from the FastAPI microservice.
- **Auth Required**: Yes.
- **Role Required**: `Admin`.
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "active_model": {
      "version": "v3.0.0-RestaurantDemand",
      "metrics": {
        "r2_test": 0.895,
        "rmse_test": 1.42
      }
    }
  }
  ```

---

## 🍔 3. Interactive Menu Catalog

### `GET /api/menu`
- **Description**: Returns all cataloged dishes and recipes.
- **Auth Required**: None (Public).
- **Success Response (`200 OK`)**:
  ```json
  [
    {
      "id": "item-1",
      "name": "Classic Sourdough Pizza",
      "price": 450.00,
      "description": "Baked in a wood-fired oven",
      "isAvailable": true
    }
  ]
  ```

### `POST /api/menu`
- **Description**: Registers a new menu item.
- **Auth Required**: Yes.
- **Role Required**: `Admin`.
- **Request Body**:
  ```json
  {
    "name": "Gourmet Angus Burger",
    "description": "Premium aged beef patty with cheddar cheese",
    "price": 350.00,
    "categoryId": "cat-2",
    "ingredients": [
      { "ingredientId": "ing-4", "quantityNeeded": 0.2 }
    ]
  }
  ```
- **Success Response (`201 Created`)**:
  ```json
  {
    "id": "item-102",
    "name": "Gourmet Angus Burger",
    "price": 350.00,
    "isAvailable": true
  }
  ```

---

## 📦 4. Inventory Stock Management

### `GET /api/inventory`
- **Description**: Lists all raw stock materials, units, and safety thresholds.
- **Auth Required**: Yes.
- **Success Response (`200 OK`)**:
  ```json
  [
    {
      "id": "ing-1",
      "name": "Aromatic Basmati Rice",
      "unit": "KG",
      "currentStock": 150.0,
      "minimumThreshold": 15.0
    }
  ]
  ```

### `PUT /api/inventory/:id`
- **Description**: Restocks raw items.
- **Auth Required**: Yes.
- **Role Required**: `Admin`, `Manager`, `Chef`.
- **Request Body**:
  ```json
  {
    "quantity": 50.0
  }
  ```
- **Success Response (`200 OK`)**:
  ```json
  {
    "id": "ing-1",
    "name": "Aromatic Basmati Rice",
    "currentStock": 200.0
  }
  ```

---

## 🧑‍🍳 5. Active Order Operations

### `POST /api/orders/checkout`
- **Description**: Registers a new order placed by customers or staff.
- **Auth Required**: None (Public for table QR self-ordering).
- **Request Body**:
  ```json
  {
    "tableNumber": "03",
    "customerName": "Ananya",
    "items": [
      { "menuItemId": "item-1", "quantity": 2 }
    ]
  }
  ```
- **Success Response (`201 Created`)**:
  ```json
  {
    "id": "ord-qr-99827",
    "tableNumber": "03",
    "status": "Placed",
    "total": 900.00,
    "customerName": "Ananya"
  }
  ```

### `PUT /api/orders/:id/status`
- **Description**: Updates order prep statuses in the kitchen display queue.
- **Auth Required**: Yes.
- **Role Required**: `Admin`, `Manager`, `Chef`.
- **Request Body**:
  ```json
  {
    "status": "Preparing"
  }
  ```
- **Success Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "id": "ord-qr-99827",
    "status": "Preparing"
  }
  ```
