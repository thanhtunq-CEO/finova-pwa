export type TransactionType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: TransactionType
  icon: string
  color: string
}

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  categoryId: string
  date: string
  note: string
  createdAt: string
  counterparty?: string
  handledBy?: string
  source?: string
  taxRate?: number
  paymentMethod?: string
  referenceNo?: string
  receiptPath?: string
  receiptPreview?: string
}

export interface Budget {
  categoryId: string
  amount: number
}

export interface Debt {
  id: string
  type: 'receivable' | 'payable'
  person: string
  amount: number
  date: string
  dueDate: string
  note: string
  status: 'paid' | 'unpaid'
  createdAt: string
}

export interface FixedExpense {
  id: string
  name: string
  amount: number
  dueDay: number
  note: string
}

export interface Saving {
  id: string
  name: string
  amount: number
  date: string
  note: string
}

export interface FamilyBirthday {
  id: string
  name: string
  relationship: string
  birthDate: string
  remindDays: number
  note: string
}

export interface AppData {
  version: 1
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  debts: Debt[]
  fixedExpenses: FixedExpense[]
  savings: Saving[]
  birthdays: FamilyBirthday[]
  settings: {
    theme: 'light' | 'dark'
    defaultTaxRate?: number
  }
}
