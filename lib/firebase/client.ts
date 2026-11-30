'use client'

import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'

let cachedAuth: Auth | null = null

function normalizedHost(value: string) {
  return value.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '')
}

export function getFirebaseAuth() {
  if (cachedAuth) return cachedAuth

  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: normalizedHost(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? ''),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: normalizedHost(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? ''),
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  }

  const missingConfig = Object.entries(config).find(([, value]) => !value)
  if (missingConfig) throw new Error(`Firebase is missing ${missingConfig[0]}.`)

  const app = getApps().length ? getApp() : initializeApp(config)
  cachedAuth = getAuth(app)
  return cachedAuth
}
