# StockFlow – Inventory Management System

A MERN stack-based inventory management application designed to help small businesses manage products, monitor stock levels, and track inventory movements.

## Features

- **User Authentication:** Secure registration and login using JWT and bcrypt.
- **Product Management:** Add and view inventory products.
- **Stock Management:** Manage Stock IN and Stock OUT operations.
- **Low Stock Alerts:** Identify products that need restocking.
- **Dashboard Analytics:** View total products, available stock, low-stock items, and inventory value.
- **Stock Movement History:** Track stock transactions with dates and quantities.
- **Database Persistence:** Store application data in MongoDB.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| API Communication | Axios |
| Icons | Lucide React |
| Testing | Postman |
| Development Tools | VS Code, Git, GitHub, Code0 |

## Project Structure

```text
StockFlow/
├── client/
│   └── src/
│       ├── pages/
│       ├── services/
│       ├── components/
│       └── App.jsx
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd StockFlow
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the server folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

Backend runs at `http://localhost:5000`.

### 3. Frontend Setup

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |
| GET | /api/products | Get products |
| POST | /api/products | Add product |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Delete product |
| POST | /api/stock-movements | Stock IN / OUT |
| GET | /api/stock-movements/history | View stock history |

Protected endpoints require JWT Bearer Token authentication.

## Application Screenshots

Add your actual application screenshots here.

- Login Page
- Dashboard
- Product Management
- Stock Management
- Stock Movement History

## AI-Assisted Development – Code0

Code0 was used as a development assistance tool during the project.

Document the actual tasks you completed with Code0:

## AI-Assisted Development – Code0

Code0 was used during development to review the StockFlow application and identify potential security and validation improvements.

### Task 1: Product Controller Security Review
- Reviewed product creation and validation.
- Identified duplicate SKU handling and numeric validation issues.
- Reviewed user ownership checks.
- Documented findings in `SECURITY-REVIEW.md`.
- Verified findings against the product controller and model.

### Task 2: Authentication Security Review
- Reviewed user registration and login.
- Examined bcrypt password hashing and JWT generation.
- Identified rate-limiting, input-validation, and password-protection improvements.
- Documented findings in `SECURITY-REVIEW.md`.

### Task 3: Frontend Security and Code Quality Review

- Reviewed React frontend authentication and JWT token handling.
- Inspected protected routes, API requests, product management, and stock movement components.
- Checked form validation, error handling, and sensitive information exposure.
- Identified a React effect lint issue in `Dashboard.jsx`.
- Documented the findings in `SECURITY-REVIEW.md`.
- Verified the review findings against the frontend source code.


**Outcome:** Code0 helped identify potential improvements without modifying the working application. Findings were reviewed and documented.

AI-generated suggestions were reviewed, tested, and integrated during development.

## Application Screenshots

### Login Page
![StockFlow Login](Screenshots/login.png.png)

### Dashboard
![StockFlow Dashboard](Screenshots/dashboard.png.png)

### Inventory Overview
![Inventory Overview](Screenshots/overview.png.png)

### Add Product
![Add Product](Screenshots/addproduct.png.png)

### Stock In
![Stock In](Screenshots/stockIN.png.png)

### Stock Out
![Stock Out](Screenshots/stockOUT.png.png)

## Future Improvements

- Edit and delete products through the frontend.
- Search and filter inventory.
- Export inventory reports.
- Add advanced analytics and charts.
- Improve role-based access for administrators and staff.

## Author

**Shyfal F**

Computer Science and Engineering

GitHub: https://github.com/shyfal

---

**StockFlow – Simplifying Inventory Management.**