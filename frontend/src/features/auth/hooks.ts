import { useMutation } from '@tanstack/react-query'

import { login as apiLogin, register as apiRegister } from '../../api/auth'
import { useAuth } from './useAuth'

export function useRegister() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      apiRegister(email, password),
  })
}

export function useLogin() {
  const { login } = useAuth()
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      apiLogin(email, password),
    onSuccess: (data) => {
      login(data.access_token)
    },
  })
}
