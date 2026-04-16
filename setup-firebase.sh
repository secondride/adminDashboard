#!/bin/bash

# Script to setup Firebase environment variables for admin dashboard
# This extracts Firebase Web SDK config values from your Firebase project

echo "🔥 Firebase Admin Dashboard Setup"
echo ""
echo "This script will help you create the .env.local file for the admin dashboard."
echo ""
echo "You need to get these values from Firebase Console:"
echo "1. Go to: https://console.firebase.google.com"
echo "2. Select your project"
echo "3. Click the gear icon → Project settings"
echo "4. Scroll to 'Your apps' section"
echo "5. If you don't have a web app, click 'Add app' → Web"
echo "6. Copy the config values"
echo ""

# Get Firebase Project ID from backend .env if available
BACKEND_PROJECT_ID=$(grep "^FIREBASE_PROJECT_ID=" ../.env 2>/dev/null | cut -d'=' -f2 | tr -d '"')

if [ -n "$BACKEND_PROJECT_ID" ] && [ "$BACKEND_PROJECT_ID" != "your-project-id" ]; then
    echo "✅ Found Firebase Project ID from backend: $BACKEND_PROJECT_ID"
    echo ""
    DEFAULT_PROJECT_ID=$BACKEND_PROJECT_ID
    DEFAULT_AUTH_DOMAIN="${BACKEND_PROJECT_ID}.firebaseapp.com"
else
    DEFAULT_PROJECT_ID=""
    DEFAULT_AUTH_DOMAIN=""
fi

# Prompt for values
read -p "Firebase API Key: " API_KEY
read -p "Firebase Auth Domain [$DEFAULT_AUTH_DOMAIN]: " AUTH_DOMAIN
AUTH_DOMAIN=${AUTH_DOMAIN:-$DEFAULT_AUTH_DOMAIN}
read -p "Firebase Project ID [$DEFAULT_PROJECT_ID]: " PROJECT_ID
PROJECT_ID=${PROJECT_ID:-$DEFAULT_PROJECT_ID}

# API URL
echo ""
echo "Backend API URL:"
echo "1. Production: https://backend.secondride.in/api/v1"
echo "2. Local: /api/v1 (uses proxy)"
read -p "Enter backend URL [1]: " API_CHOICE

if [ "$API_CHOICE" = "2" ]; then
    API_URL="/api/v1"
else
    API_URL="https://backend.secondride.in/api/v1"
fi

# Create .env.local file
cat > .env.local << EOF
# Firebase Web Configuration
VITE_FIREBASE_API_KEY=$API_KEY
VITE_FIREBASE_AUTH_DOMAIN=$AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID=$PROJECT_ID

# Backend API URL
VITE_API_BASE_URL=$API_URL
EOF

echo ""
echo "✅ Created .env.local file with your configuration"
echo ""
echo "📋 Configuration:"
echo "  Project ID: $PROJECT_ID"
echo "  Auth Domain: $AUTH_DOMAIN"
echo "  API URL: $API_URL"
echo ""
echo "🔄 Next steps:"
echo "1. Restart the dev server: npm run dev"
echo "2. Refresh the browser"
echo "3. Login with your Firebase email/password"
echo ""
