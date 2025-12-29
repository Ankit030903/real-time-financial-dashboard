# Real-Time Financial Insights Dashboard []

A full-stack real-time financial monitoring platform that provides live market data, portfolio tracking, alerts, and secure authentication.

This project demonstrates real-world backend architecture, WebSocket-based streaming, database integration, and frontend development using React (Vite).

# Features
# Authentication

Google OAuth login

JWT-based session handling

Secure user authentication

Persistent login across sessions

# Real-Time Market Data

Live stock prices using Finnhub API

WebSocket-based data streaming

Auto-refreshing market data

Designed for real-time updates (no polling)

# Portfolio Management

Users can:

Create portfolios

Add stock holdings

Track investments

View real-time portfolio value

Portfolio data is linked to authenticated users.

⏱ Time-Series Data Handling

TimescaleDB integrated for storing market price data

Optimized for:

Time-based queries

Historical analysis

Future ML forecasting

# Alerts System

Alert system architecture implemented

Designed to trigger alerts based on live market data

Easily extendable to email or push notifications

# Dashboard UI

Built with React + Vite

Clean and responsive UI

Interactive market view

Modular dashboard layout

# Tech Stack
Frontend

React (Vite)

JavaScript

WebSocket

CSS

Backend

FastAPI

Python

WebSockets

SQLAlchemy ORM

JWT Authentication

Google OAuth

# Databases
Purpose	Database
Users & Portfolios	PostgreSQL
Market Time-Series Data	TimescaleDB
# System Architecture

Frontend (React + Vite)
↓
REST + WebSocket
↓
Backend (FastAPI)
│
├── Auth (JWT + Google OAuth)
├── Portfolio Management
├── Market WebSocket Engine
├── Alerts System
├── PostgreSQL (Users, Portfolios)
└── TimescaleDB (Market Prices)

# Authentication Flow

User clicks Sign in with Google

Google OAuth verifies identity

Backend generates JWT

JWT stored on frontend

User redirected to dashboard

 # WebSocket Flow

User Dashboard
↓
WebSocket Connection
↓
Backend subscribes to Finnhub
↓
Live price received
↓
Broadcast to frontend
↓
Dashboard updates in real time

# Portfolio Calculation Logic

Live prices received from Finnhub

Holdings stored in PostgreSQL

Portfolio value = price × quantity

Updates dynamically when prices change


# Notes & Assumptions

Finnhub provides live data during market hours

OAuth requires browser cookies enabled

Alerts currently logged (extendable to email/SMS)

TimescaleDB prepared for historical analytics

Designed with scalability in mind

  # Tested Features

✔ Google OAuth Login
✔ JWT Authentication
✔ WebSocket Streaming
✔ Portfolio Integration
✔ Live Price Updates
✔ Database Connectivity

 # Future Enhancements

Email & push notifications

AI-based investment insights

Historical trend analysis

Docker deployment

Redis caching

Advanced portfolio analytics


 # How to Run

Backend
cd backend
venv\Scripts\activate
uvicorn main:app --reload


Frontend
cd frontend
npm install
npm run dev