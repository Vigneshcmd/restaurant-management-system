# Restaurant Management System

Restaurant Management System is a full-stack restaurant operations platform for managing menus, inventory, kitchen workflows, billing, customer feedback, and AI-assisted demand forecasting from a single secure workspace.

## Features

- Multi-tenant restaurant management
- Secure authentication
- Role-based access control
- Employee management
- Inventory management
- Menu management
- Kitchen display system
- Billing and receipts
- QR ordering experience
- Customer feedback tracking
- Demand forecasting
- Food waste reduction insights
- AI restaurant operations assistant
- Audit logs
- PostgreSQL persistence
- JWT authentication

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- Material UI
- Tailwind CSS
- Recharts

### Backend
- Node.js
- Express
- Socket.IO
- REST APIs

### Database
- PostgreSQL
- Redis

### Authentication
- JWT
- Password hashing with bcrypt

### AI
- Python AI microservice
- FastAPI
- XGBoost-based forecasting
- Gemini integration support

## Project Structure

- src/ — frontend React application
- src/components/ — UI panels for dashboard modules
- server/ — backend services and API logic
- database/ — SQL schema and database bootstrap files
- ai_service/ — Python forecasting and AI service
- tests/ — backend verification tests

## Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL 15+
- Docker (optional, for containerized setup)

## Environment Variables

Create a .env file based on .env.example and configure:

- NODE_ENV
- PORT
- APP_URL
- DATABASE_URL
- JWT_SECRET
- JWT_REFRESH_SECRET
- REDIS_URL
- FASTAPI_SERVICE_URL
- GEMINI_API_KEY
- AWS_ACCESS_KEY_ID
- AWS_SECRET_ACCESS_KEY
- AWS_REGION
- AWS_S3_BUCKET

## Installation

1. Install Node.js and npm.
2. Install PostgreSQL and create a database.
3. Clone or unzip the project.
4. Open a terminal in the project root.
5. Install dependencies:

   npm install

6. Copy the environment template:

   cp .env.example .env

7. Update .env with your local values.
8. Initialize the database schema:

   psql -U postgres -f database/schema.sql

   If you are using Docker, start the stack with:

   docker compose up -d

9. Start the backend and frontend:

   npm run dev

10. Open the application at http://localhost:3000.

## Usage

1. Create a restaurant profile.
2. Sign in with your admin or staff credentials.
3. Add employees, menu items, and ingredients.
4. Process kitchen orders and billing.
5. Review inventory and AI forecasting insights.

## Troubleshooting

- If the backend cannot connect to PostgreSQL, verify DATABASE_URL and ensure PostgreSQL is running.
- If the AI service fails, confirm FASTAPI_SERVICE_URL and the Python dependencies in ai_service/requirements.txt.
- If the app does not start, run npm install again and verify Node.js 20+ is installed.

## License

This project is licensed under the MIT License.
