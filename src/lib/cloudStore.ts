import type { User } from '@supabase/supabase-js'
import { defaultCategories } from '../data'
import type { AppData } from '../types'
import { supabase } from './supabase'

const savesByUser = new Map<string, Promise<void>>()

// Dữ liệu bắt đầu riêng cho từng tài khoản; không chia sẻ dữ liệu mẫu giữa người dùng.
export function newAccountData(): AppData {
  return {
    version: 1,
    categories: defaultCategories.map((category) => ({ ...category })),
    transactions: [],
    budgets: [],
    debts: [],
    fixedExpenses: [],
    savings: [],
    birthdays: [],
    settings: { theme: 'light', defaultTaxRate: 0 },
  }
}

export async function loadAccountData(user: User): Promise<AppData> {
  const client = supabase
  if (!client) throw new Error('Dịch vụ lưu trữ chưa được cấu hình.')

  const { data, error } = await client
    .from('account_data')
    .select('data')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) throw error
  if (!data) return newAccountData()
  if (!isValidAccountData(data.data)) {
    throw new Error('Dữ liệu tài khoản không đúng định dạng. Hãy khôi phục từ bản sao lưu.')
  }
  return {
    ...data.data,
    debts: Array.isArray(data.data.debts) ? data.data.debts : [],
    fixedExpenses: Array.isArray(data.data.fixedExpenses) ? data.data.fixedExpenses : [],
    savings: Array.isArray(data.data.savings) ? data.data.savings : [],
    birthdays: Array.isArray(data.data.birthdays) ? data.data.birthdays : [],
    settings: {
      theme: data.data.settings?.theme || 'light',
      defaultTaxRate: data.data.settings?.defaultTaxRate ?? 0,
    },
  }
}

// Tuần tự hóa các lần ghi để thay đổi mới nhất không bị request cũ ghi đè.
export async function saveAccountData(user: User, value: AppData): Promise<void> {
  const client = supabase
  if (!client) throw new Error('Dịch vụ lưu trữ chưa được cấu hình.')
  const previous = savesByUser.get(user.id) ?? Promise.resolve()
  const current = previous.catch(() => undefined).then(async () => {
    const { error } = await client
      .from('account_data')
      .upsert(
        { user_id: user.id, data: value, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      )
    if (error) throw error
  })
  savesByUser.set(user.id, current)
  try {
    await current
  } finally {
    if (savesByUser.get(user.id) === current) savesByUser.delete(user.id)
  }
}

function isValidAccountData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<AppData>
  return candidate.version === 1 &&
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.transactions) &&
    Array.isArray(candidate.budgets) &&
    Boolean(candidate.settings)
}
