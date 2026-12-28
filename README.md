🌾 Khetrakshak AI

Intelligent Crop Health & Weather Risk Advisory Platform

Detect. Predict. Protect. Empower Farmers.

Khetrakshak AI is an AI-powered agricultural support platform designed to help farmers identify crop diseases, understand weather-related risks, and access practical crop protection guidance.

Our goal is to make agricultural intelligence more accessible through machine learning, weather data, and multilingual AI assistance.

🚀 Key Features

1. AI-Based Crop Disease Detection

Image-based crop disease classification using MobileNetV2.

17 trained disease and healthy-leaf classes.

Currently supports Apple, Potato, and Tomato.

Confidence scores and alternative predictions.

Uncertain predictions are handled with confidence thresholds.

2. Weather Intelligence

Weather information using Open-Meteo.

Location-based weather insights.

Weather-aware agricultural guidance.

3. Frost & Crop Risk Advisory

Risk-oriented crop protection guidance.

Red, Yellow, and Green risk communication.

Practical recommendations to help farmers prepare for adverse weather.

4. Multilingual AI Assistance

Designed to make agricultural guidance accessible.

English, Hindi, and Marathi support.

🧠 Machine Learning

Component

Implementation

Architecture

MobileNetV2

Dataset

PlantVillage

Supported crops

Apple, Potato, Tomato

Classification classes

17

Input image size

224 × 224

Model format

Keras

Inference service

Python FastAPI

The reported model evaluation accuracy is approximately 97% on the PlantVillage test dataset. This is dataset performance, not a guarantee of real-world field accuracy.

Current limitation: Disease classification is available only for the three trained crops. Other crops require additional validated datasets and model training.

🏗️ Technology Stack

Frontend

React

TypeScript

Vite

Tailwind CSS

Backend

Node.js

Express

TypeScript

REST APIs

Machine Learning

Python

TensorFlow / Keras

MobileNetV2

FastAPI

External Data

Open-Meteo Weather API

Gemini AI integration

Development & Deployment

Docker

Git and GitHub

🔄 System Architecture

Farmer → Web Application → Express Backend → FastAPI ML Service → MobileNetV2 Model → Prediction & Advisory

Weather information and AI-generated guidance are integrated into the agricultural support workflow.

💻 Local Setup

Prerequisites

Node.js 22.12.0 or newer compatible version

Python environment for ML service

Docker Desktop

Git

Frontend and Backend

npm install
npm run dev

Configure the required environment variables in your local .env file using .env.example as a reference.

ML Service

Build the Docker image:

docker build -t khetrakshak-ml-service ./ml-service

Run the service:

docker run --rm --name khetrakshak-ml -p 8000:8000 -e ML_INFERENCE_API_KEY="your-local-key" khetrakshak-ml-service

Health endpoint:

http://localhost:8000/health

Keep the frontend/backend ML configuration aligned with the ML service URL and API key.

🔐 Security & Reliability

Server-side API key handling.

Image validation and upload size limits.

Crop compatibility checks.

Confidence-based uncertainty handling.

Request timeout and error handling.

No fabricated disease predictions for unsupported crops.

🎯 Vision

Khetrakshak AI aims to bridge the gap between agricultural challenges and accessible technology by combining machine learning, weather intelligence, and practical advisory support.

Building smarter agricultural support for a more resilient farming future.

Project: Khetrakshak AI
Repository: Khetrakshak-AI-OpenVerse
Development: OpenVerse '26
