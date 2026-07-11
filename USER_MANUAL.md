# Grill & Bake — Platform Operations & User Manual

**Role**: Product Owner & Principal Technical Writer  
**Version**: v3.0.0 (Enterprise Gold Release)  

This manual guides restaurant employees (Admins, Managers, Chefs, Cashiers) and guests on how to navigate, interact with, and leverage the **Grill & Bake** system to optimize daily operations.

---

## 🗺️ 1. Executive Product Overview
**Grill & Bake** is a restaurant operations platform designed to boost profit margins, decrease food waste, and speed up table turnarounds.

By connecting front-of-house guest ordering with back-of-house kitchen displays and warehouse inventories, the platform removes administrative friction. In addition, the **XGBoost machine learning engines** analyze sales trends and food category waste scores, letting managers purchase and prepare exact quantities.

---

## 🔑 2. Login Credentials & Dashboard Views
To access staff interfaces, click the **Lock Icon** on the upper right corner of the dashboard header and input one of the following validated credentials:

* **Administrator** (`admin` / `admin123`): Unrestricted access. Full access to security audit logs, settings, and database configurations.
* **Manager** (`manager` / `manager123`): Access to Sockets Monitor, Inventory stocking, Forecasting Dashboard, POS Billing, and KDS View.
* **Chef** (`chef` / `chef123`): Access to the Kitchen Display System (KDS), preparation queues, low-stock triggers, and forecast sheets.
* **Cashier** (`cashier` / `cashier123`): Access to the POS Billing screen, active table trackers, and print-ready receipts.
* **Customer** (*No Login*): Direct access to the digital menu via table-specific QR scans.

---

## 📱 3. Customer QR Self-Ordering Workflow
Customers can place orders instantly on their phones:
1. **QR Scan**: The customer scans the table QR code (e.g. at Table 03), which opens the RESTful path `/table/03`.
2. **Digital Menu**: The page displays categories and dishes with real-time prices.
3. **Cart Assembly**: The guest adds items to their cart, selects quantities, and types preparation notes (e.g. *"Double cheese, extra spicy"*).
4. **Checkout**: Clicking **Place Order** transmits the ticket to the kitchen, starts ingredient deductions, and updates the table's billing state.

---

## 🧑‍🍳 4. Kitchen Display System (KDS) Workflow
The KDS coordinates incoming orders for line cooks:
1. **Live Feed**: Incoming orders are pushed to kitchen screens in real-time.
2. **Urgency Color Coding**: Tickets change color based on how long they have been in the queue (Green for newly placed, Amber for preparing, Red for delayed tickets).
3. **Cook Operations**:
   * The line cook clicks **Start Prep** to move the order to "Preparing".
   * Once plated, the cook clicks **Mark Ready** to notify cashiers and update the customer's tracker.

---

## 📦 5. Warehouse Inventory & Recipe Deductions
The platform keeps stock levels accurate automatically:
1. **Recipe Mapping**: Every menu item is mapped to specific raw ingredient weights (e.g., Pizza uses 0.2kg Flour, 0.1kg Cheese).
2. **Real-Time Deductions**: Placing a QR order subtracts those exact raw stocks from the inventory.
3. **Stock Alerts**: The inventory dashboard displays low-stock indicators when items drop below safety thresholds, helping managers restock before running out.

---

## 💳 6. Point-of-Sale (POS) Billing & Payments
The checkout terminal keeps billing accurate and fast:
1. **Billing Queue**: Once the kitchen marks an order "Ready", the cashier's screen lists the table.
2. **Tax Compilation**: The POS terminal automatically calculates **2.5% CGST** and **2.5% SGST** on the subtotal.
3. **Invoice Printing**: Cashiers click **Generate Invoice** to view a print-ready receipt.
4. **Payment Completion**: The cashier processes the transaction (Cash, Card, or UPI), clearing the table state back to "Vacant".

---

## 🔮 7. AI Forecasting & Procurement Workflow
Managers can use AI to guide ingredient buying:
1. **Demand Prediction**: The **Model A XGBoost sales engine** forecasts next-day sales for each dish.
2. **Safe Prep Limit**: The panel displays the upper **95% Confidence Bound**. Chefs use this limit for high-cost proteins to avoid running out, while using the lower bound for long-life ingredients.
3. **Waste Warning Overlay**: **Model B XGBoost** scans categories to warn managers about fresh items with high waste risks (like seafood), helping them scale down purchases on slow days.
4. **Interactive Explanations**: The dashboard displays SHAP bar charts showing the exact factors (like weather or weekend multipliers) that influenced the AI's forecasts.
