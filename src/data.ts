import type { AppData, Category, Transaction } from './types'

export const defaultCategories: Category[] = [
  { id: 'salary', name: 'Lương', type: 'income', icon: 'briefcase', color: '#5b61e6' },
  { id: 'business', name: 'Doanh thu', type: 'income', icon: 'store', color: '#18a77a' },
  { id: 'other-income', name: 'Thu nhập khác', type: 'income', icon: 'wallet', color: '#14b8a6' },
  { id: 'food', name: 'Ăn uống', type: 'expense', icon: 'utensils', color: '#f59e0b' },
  { id: 'transport', name: 'Di chuyển', type: 'expense', icon: 'car', color: '#5b61e6' },
  { id: 'bills', name: 'Hóa đơn', type: 'expense', icon: 'receipt', color: '#ec4899' },
  { id: 'shopping', name: 'Mua sắm', type: 'expense', icon: 'shopping', color: '#8b5cf6' },
  { id: 'health', name: 'Sức khỏe', type: 'expense', icon: 'heart', color: '#ef6a67' },
  { id: 'family', name: 'Gia đình', type: 'expense', icon: 'users', color: '#14b8a6' },
  { id: 'other-expense', name: 'Khác', type: 'expense', icon: 'dots', color: '#94a3b8' },
]

export function createDemoData(): AppData {
  const now = new Date()
  const monthDate = (day: number) => {
    const date = new Date(now.getFullYear(), now.getMonth(), day)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }
  const transactions: Transaction[] = [
    { id: 'demo-1', type: 'income', amount: 18500000, categoryId: 'salary', date: monthDate(1), note: 'Lương tháng này', createdAt: monthDate(1), handledBy: 'Minh Anh', source: 'Công ty An Phát', paymentMethod: 'Chuyển khoản' },
    { id: 'demo-2', type: 'income', amount: 4200000, categoryId: 'business', date: monthDate(4), note: 'Bán hàng cuối tuần', createdAt: monthDate(4), handledBy: 'Thanh Tùng', counterparty: 'Khách lẻ', source: 'Cửa hàng trực tiếp', taxRate: 1.5, paymentMethod: 'Tiền mặt', referenceNo: 'HD-0004' },
    { id: 'demo-3', type: 'expense', amount: 1250000, categoryId: 'food', date: monthDate(3), note: 'Đi chợ và siêu thị', createdAt: monthDate(3), handledBy: 'Thanh Tùng', counterparty: 'Siêu thị WinMart', paymentMethod: 'Thẻ' },
    { id: 'demo-4', type: 'expense', amount: 420000, categoryId: 'transport', date: monthDate(5), note: 'Xăng xe và gửi xe', createdAt: monthDate(5), handledBy: 'Minh Anh', counterparty: 'Cửa hàng xăng dầu' },
    { id: 'demo-5', type: 'expense', amount: 1680000, categoryId: 'bills', date: monthDate(8), note: 'Điện, nước, internet', createdAt: monthDate(8), handledBy: 'Thanh Tùng', counterparty: 'Điện lực' },
    { id: 'demo-6', type: 'expense', amount: 890000, categoryId: 'shopping', date: monthDate(11), note: 'Đồ dùng gia đình', createdAt: monthDate(11), handledBy: 'Minh Anh', counterparty: 'Cửa hàng gia dụng' },
    { id: 'demo-7', type: 'expense', amount: 350000, categoryId: 'food', date: monthDate(13), note: 'Ăn tối cùng gia đình', createdAt: monthDate(13), handledBy: 'Thanh Tùng', counterparty: 'Quán ăn gia đình' },
    { id: 'demo-8', type: 'income', amount: 750000, categoryId: 'other-income', date: monthDate(15), note: 'Hoàn tiền mua hàng', createdAt: monthDate(15), handledBy: 'Minh Anh', source: 'Hoàn tiền từ nhà cung cấp' },
  ]

  return {
    version: 1,
    categories: defaultCategories.map((category) => ({ ...category })),
    transactions,
    budgets: [
      { categoryId: 'food', amount: 3000000 },
      { categoryId: 'transport', amount: 1200000 },
      { categoryId: 'bills', amount: 2500000 },
      { categoryId: 'shopping', amount: 2000000 },
    ],
    debts: [],
    fixedExpenses: [],
    savings: [],
    birthdays: [],
    settings: { theme: 'light', defaultTaxRate: 1.5 },
  }
}
