# Campus Lost and Found Portal

A simple campus portal for reporting, finding, and claiming lost items.

The application includes a web interface, a Node.js/Express API, and MongoDB storage.

## Features

- Register and log in
- Report lost or found items
- Search and filter items
- Submit claims with proof of ownership
- Manage personal listings and claims
- Admin dashboard for reviewing claims and item statistics

## Technologies

- Frontend: HTML, CSS, and JavaScript
- Backend: Node.js and Express
- Database: MongoDB with Mongoose
- Authentication: JSON Web Tokens

## Setup

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Create an environment file

Create a `.env` file in the project root:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
```

### 3. Add sample data

From the `backend` folder, run:

```bash
npm run seed
```

This creates an admin account, a demo student account, and sample items.

Demo student login:

```text
Email: demo.student@example.com
Password: Student123
```

### 4. Start the application

```bash
npm start
```

Keep the terminal running, then open [http://localhost:5000] in your browser.
