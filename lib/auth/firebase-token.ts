import 'server-only'

import { createRemoteJWKSet, jwtVerify } from 'jose'

export class FirebaseTokenError extends Error {
  constructor() {
    super('The Firebase identity token is invalid or expired.')
    this.name = 'FirebaseTokenError'
  }
}

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | null = null

function firebaseKeys() {
  if (!remoteJwks) {
    remoteJwks = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
  }
  return remoteJwks
}

export async function verifyFirebaseIdToken(token: string) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('Firebase project configuration is missing.')

  try {
    const { payload } = await jwtVerify(token, firebaseKeys(), {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ['RS256'],
    })

    if (
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||
      typeof payload.email !== 'string' ||
      payload.email.length > 254 ||
      payload.email_verified !== true
    ) {
      throw new FirebaseTokenError()
    }

    return { uid: payload.sub, email: payload.email.trim().toLowerCase() }
  } catch (error) {
    if (error instanceof FirebaseTokenError) throw error
    if (error instanceof TypeError || (error instanceof Error && error.name === 'JWKSTimeout')) throw error
    throw new FirebaseTokenError()
  }
}
