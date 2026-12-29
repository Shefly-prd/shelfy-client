import { apiFetch } from '../lib/api'

export interface AdminStats {
  sellers: number
  stores: number
  /** Only the owner can invite and remove admins. */
  is_owner: boolean
}

export interface AdminPerson {
  id: string
  email: string
  /** Has a Shefly account with this email, verified. */
  joined: boolean
}

export const getAdminStats = async () => apiFetch('/admin/stats') as Promise<AdminStats>

export const getAdmins = async () => apiFetch('/admin/admins') as Promise<{ owner: string; admins: AdminPerson[] }>

/** `emailed` is false when the person was added but the invite couldn't be sent. */
export const inviteAdmin = async (email: string) =>
  apiFetch('/admin/admins', { method: 'POST', body: JSON.stringify({ email }) }) as Promise<{ email: string; emailed: boolean }>

export const removeAdmin = async (id: string) => apiFetch(`/admin/admins/${id}`, { method: 'DELETE' })
