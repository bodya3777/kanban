import { apiRequest } from './client'

export interface AuthTokenResponse {
  access_token: string
  token_type: string
}

export interface UserRead {
  id: number
  email: string
  created_at: string
}

export function register(email: string, password: string): Promise<UserRead> {
  return apiRequest<UserRead>('/auth/register', {
    method: 'POST',
    body: { email, password },
  })
}

export function login(email: string, password: string): Promise<AuthTokenResponse> {
  return apiRequest<AuthTokenResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}
