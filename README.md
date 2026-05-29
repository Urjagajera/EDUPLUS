# EDUPLUS — Adaptive Learning Platform

A real-product, revenue-grade adaptive learning platform.

## Tech Stack
- **Frontend**: React, Tailwind CSS, Vite, React Router v6, Axios, Lucide React, Recharts
- **Backend**: FastAPI, Python 3.11, PostgreSQL, SQLAlchemy (Async), Uvicorn
- **ML**: Scikit-Learn, Pandas, NumPy
- **Infrastructure**: Docker, Docker Compose

## Repository Structure
```
eduplus/
├── frontend/                  # React app (Vite)
├── backend/                   # FastAPI app & DB models
├── ml/                        # ML pipelines & models
├── docker-compose.yml         # Container orchestration
├── .gitignore
└── README.md
```

## Running the Application

### Option 1: Docker Compose (Recommended)
To spin up all services (Database + Backend API):
```bash
docker compose up --build
```
The Backend API will be available at [http://localhost:8000](http://localhost:8000).
The Health check endpoint is at [http://localhost:8000/health](http://localhost:8000/health).

### Option 2: Running Frontend Locally
To run the frontend dev server:
```bash
cd frontend
npm install
npm run dev
```
The Frontend will be available at [http://localhost:5173](http://localhost:5173).

## API Documentation

OpenAPI docs are available at [http://localhost:8000/docs](http://localhost:8000/docs) in development.

## Running Tests

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```
