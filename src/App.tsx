import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Car,
  ChevronDown,
  Download,
  Ellipsis,
  HeartPulse,
  Home,
  Landmark,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  Store,
  Target,
  Trash2,
  Upload,
  Users,
  Utensils,
  WalletCards,
  X,
  Pencil,
  CircleDollarSign,
  SlidersHorizontal,
  LogOut,
  ImagePlus,
  CalendarRange,
  Percent,
  Wrench,
  Gamepad2,
  PiggyBank,
  NotebookTabs,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AppData, Category, Debt, FamilyBirthday, FixedExpense, Saving, Transaction, TransactionType } from './types'
import { createDemoData } from './data'
import { loadAccountData, saveAccountData } from './lib/cloudStore'
import { getReceiptUrl, removeReceipt, uploadReceipt, validateImage } from './lib/receiptStore'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import {
  exportCSV,
  exportJSON,
  calculateTax,
  formatMoney,
  parseISODate,
  toISODate,
  validateImportedData,
} from './utils'
import './App.css'
import { ClockBadge, GamesPage, UtilitiesPage, WeatherBadge } from './ExtraPages'
import { useWeather } from './useWeather'

type Page = 'overview' | 'transactions' | 'budgets' | 'debts' | 'categories' | 'settings' | 'utilities' | 'games'
type Modal = 'transaction' | 'category' | 'debt' | null

const iconMap = {
  briefcase: BriefcaseBusiness,
  store: Store,
  wallet: WalletCards,
  utensils: Utensils,
  car: Car,
  receipt: ReceiptText,
  shopping: ShoppingBag,
  heart: HeartPulse,
  users: Users,
  dots: Ellipsis,
}

const iconOptions = Object.keys(iconMap)
const iconColors = ['#5b61e6', '#18a77a', '#f59e0b', '#ec4899', '#8b5cf6', '#ef6a67', '#14b8a6', '#94a3b8']

function App() {
  const [demoMode, setDemoMode] = useState(false)
  const exitDemo = () => setDemoMode(false)
  if (demoMode) {
    return <FinanceApp key="demo" user={null} initialData={createDemoData()} demo onExitDemo={exitDemo} />
  }
  if (!isSupabaseConfigured || !supabase) return <SetupScreen onDemo={() => setDemoMode(true)} />
  return <AuthGate onDemo={() => setDemoMode(true)} />
}

function AuthGate({ onDemo }: { onDemo: () => void }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recoveringPassword, setRecoveringPassword] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let active = true
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active) {
        setUser(session?.user ?? null)
        if (event === 'PASSWORD_RECOVERY') setRecoveringPassword(true)
        setLoading(false)
        setError('')
      }
    })
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError('Không thể kiểm tra phiên đăng nhập. Hãy tải lại trang.')
      setUser(data.session?.user ?? null)
      setLoading(false)
    }).catch(() => {
      if (active) {
        setError('Không kết nối được dịch vụ đăng nhập. Hãy thử lại.')
        setLoading(false)
      }
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  if (loading) return <FullScreenMessage title="Đang kiểm tra phiên đăng nhập..." />
  if (error && !user) return <FullScreenMessage title={error} action="Tải lại" onAction={() => window.location.reload()} />
  if (recoveringPassword) return <PasswordUpdateScreen onDone={() => setRecoveringPassword(false)} />
  if (!user) return <AuthScreen onDemo={onDemo} />
  return <AccountDataGate key={user.id} user={user} />
}

function PasswordUpdateScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (password.length < 12) {
      setError('Mật khẩu mới cần có ít nhất 12 ký tự.')
      return
    }
    if (password !== confirmation) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }
    if (!supabase) return
    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setSuccess(true)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Không thể cập nhật mật khẩu.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page"><section className="auth-card">
      <div className="auth-brand"><div className="brand-mark"><Home size={21} /></div><div><strong>ThanhtunqCEO</strong><span>Đặt lại mật khẩu</span></div></div>
      <h1>Mật khẩu mới</h1>
      <p className="auth-description">Chọn mật khẩu riêng, dài ít nhất 12 ký tự.</p>
      {success ? <><div className="auth-notice">Mật khẩu đã được cập nhật.</div><button className="primary-button auth-submit" onClick={onDone}>Tiếp tục</button></> : (
        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          <label>Mật khẩu mới<input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} required /></label>
          <label>Nhập lại mật khẩu<input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</button>
        </form>
      )}
    </section></div>
  )
}

function SetupScreen({ onDemo }: { onDemo: () => void }) {
  return (
    <div className="auth-page">
      <section className="auth-card setup-card">
        <div className="brand-mark"><Home size={21} /></div>
        <p className="auth-eyebrow">BƯỚC CẤU HÌNH BAN ĐẦU</p>
        <h1>Kết nối dịch vụ tài khoản</h1>
        <p className="auth-description">Để hỗ trợ đăng nhập nhiều tài khoản an toàn, ứng dụng cần kết nối dự án Supabase. Không nhập service-role key vào ứng dụng.</p>
        <ol className="setup-steps">
          <li>Tạo dự án Supabase và chạy <code>supabase/schema.sql</code> trong SQL Editor.</li>
          <li>Đặt <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> trong file <code>.env.local</code> và biến môi trường Netlify.</li>
          <li>Khởi động lại Vite; cấu hình URL xác nhận email trong Supabase Auth.</li>
        </ol>
        <button className="primary-button setup-demo-button" onClick={onDemo}>Trải nghiệm bản demo</button>
        <p className="security-note">Chỉ dùng public anon/publishable key ở client. RLS trong database cô lập dữ liệu theo tài khoản.</p>
      </section>
    </div>
  )
}

function AuthScreen({ onDemo }: { onDemo: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!supabase) return
    if (mode === 'signup' && password.length < 12) {
      setError('Mật khẩu cần có ít nhất 12 ký tự.')
      return
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }
    setBusy(true)
    try {
      const redirectUrl = new URL(import.meta.env.BASE_URL, window.location.origin).toString()
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectUrl },
        })
        if (authError) throw authError
        setNotice(data.session
          ? 'Tài khoản đã được tạo và đăng nhập.'
          : 'Đã gửi thư xác nhận. Mở email để kích hoạt tài khoản.')
      } else if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (authError) throw authError
      } else {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: redirectUrl,
        })
        if (authError) throw authError
        setNotice('Nếu email có tài khoản, liên kết đặt lại mật khẩu sẽ được gửi.')
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Không thể hoàn tất yêu cầu. Thử lại sau.')
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Tạo tài khoản' : mode === 'reset' ? 'Đặt lại mật khẩu' : 'Đăng nhập'
  return (
    <div className="auth-page">
      <section className="auth-card">
        <div className="auth-brand"><div className="brand-mark"><Home size={21} /></div><div><strong>ThanhtunqCEO</strong><span>Quản lý tài chính</span></div></div>
        <p className="auth-eyebrow">KHÔNG GIAN TÀI CHÍNH CỦA BẠN</p>
        <h1>{title}</h1>
        <p className="auth-description">{mode === 'signup' ? 'Mỗi tài khoản có không gian dữ liệu riêng, đồng bộ an toàn giữa các thiết bị.' : mode === 'reset' ? 'Nhập email đã đăng ký để nhận liên kết khôi phục.' : 'Đăng nhập để truy cập dữ liệu tài chính riêng của bạn.'}</p>
        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ban@email.com" required /></label>
          {mode !== 'reset' && <label>Mật khẩu<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'signup' ? 'Tối thiểu 12 ký tự' : 'Nhập mật khẩu'} minLength={mode === 'signup' ? 12 : undefined} required /></label>}
          {mode === 'signup' && <label>Nhập lại mật khẩu<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Nhập lại mật khẩu" required /></label>}
          {mode === 'login' && <button className="text-button forgot-link" type="button" onClick={() => { setMode('reset'); setError(''); setNotice('') }}>Quên mật khẩu?</button>}
          {error && <div className="auth-error" role="alert">{error}</div>}
          {notice && <div className="auth-notice" role="status">{notice}</div>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Đang xử lý...' : title}</button>
        </form>
        {mode === 'reset' ? (
          <button className="text-button auth-switch" onClick={() => { setMode('login'); setError(''); setNotice('') }}>Quay lại đăng nhập</button>
        ) : (
          <p className="auth-switch">{mode === 'signup' ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <button className="text-button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); setNotice('') }}>{mode === 'signup' ? 'Đăng nhập' : 'Tạo tài khoản'}</button></p>
        )}
        <button className="demo-link" onClick={onDemo}>Dùng thử với dữ liệu mẫu</button>
        <p className="auth-footnote">Mật khẩu được xác thực bởi Supabase Auth, không lưu trong dữ liệu ứng dụng.</p>
      </section>
    </div>
  )
}

function FullScreenMessage({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="auth-page"><section className="auth-card status-card"><div className="brand-mark"><Home size={21} /></div><h1>{title}</h1>{action && onAction && <button className="primary-button" onClick={onAction}>{action}</button>}</section></div>
  )
}

function AccountDataGate({ user }: { user: User }) {
  const [initialData, setInitialData] = useState<AppData | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadAccountData(user).then((value) => {
      if (active) setInitialData(value)
    }).catch(() => {
      if (active) setError('Không tải được dữ liệu tài khoản. Kiểm tra cấu hình RLS/kết nối rồi thử lại.')
    })
    return () => { active = false }
  }, [user, attempt])

  if (error) return <FullScreenMessage title={error} action="Thử lại" onAction={() => { setError(''); setAttempt((value) => value + 1) }} />
  if (!initialData) return <FullScreenMessage title="Đang tải dữ liệu an toàn..." />
  return <FinanceApp user={user} initialData={initialData} />
}

function FinanceApp({ user, initialData, demo = false, onExitDemo }: { user: User | null; initialData: AppData; demo?: boolean; onExitDemo?: () => void }) {
  const [data, setData] = useState<AppData>(initialData)
  const [today] = useState(() => new Date())
  const [now, setNow] = useState(() => new Date())
  const [page, setPage] = useState<Page>('overview')
  const [budgetSection, setBudgetSection] = useState<'fixed' | 'saving' | null>(null)
  const [focusBirthdays, setFocusBirthdays] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [modal, setModal] = useState<Modal>(null)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null)
  const [toast, setToast] = useState('')
  const [syncStatus, setSyncStatus] = useState<'saving' | 'saved' | 'error' | 'demo'>(demo ? 'demo' : 'saving')
  const [syncAttempt, setSyncAttempt] = useState(0)
  const [receiptUrls, setReceiptUrls] = useState<Record<string, string | null>>({})
  const importInputRef = useRef<HTMLInputElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const avatarKey = `finova-avatar:${demo ? 'demo' : user?.id || 'guest'}`
  const [avatar, setAvatar] = useState(() => {
    try {
      return localStorage.getItem(avatarKey) || ''
    } catch {
      return ''
    }
  })
  const weather = useWeather()
  const openBirthdayDetails = useCallback(() => {
    setFocusBirthdays(true)
    setPage('utilities')
  }, [])
  const clearBirthdayFocus = useCallback(() => setFocusBirthdays(false), [])

  const updateData = (updater: (current: AppData) => AppData) => {
    if (!demo) setSyncStatus('saving')
    setData(updater)
  }

  useEffect(() => {
    if (demo || !user) return
    let active = true
    const account = user
    const timer = window.setTimeout(() => {
      saveAccountData(account, data).then(() => {
        if (active) setSyncStatus('saved')
      }).catch(() => {
        if (active) {
          setSyncStatus('error')
          setToast('Không đồng bộ được dữ liệu. Kiểm tra kết nối và thử lại.')
        }
      })
    }, 350)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [data, user, demo, syncAttempt])

  useEffect(() => {
    if (demo || !user) return
    let active = true
    const paths = [...new Set(data.transactions.map((item) => item.receiptPath).filter((path): path is string => Boolean(path)))]
    Promise.all(paths.map(async (path) => {
      try {
        return [path, await getReceiptUrl(path)] as const
      } catch {
        return [path, null] as const
      }
    })).then((entries) => {
      if (active) setReceiptUrls(Object.fromEntries(entries))
    })
    return () => { active = false }
  }, [data.transactions, demo, user])

  const visibleSyncStatus = syncStatus

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme
  }, [data.settings.theme])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message: string) => setToast(message)
  const saveAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      notify('Ảnh đại diện cần là tệp hình ảnh tối đa 5 MB.')
      return
    }
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      const size = 256
      canvas.width = size
      canvas.height = size
      const scale = Math.max(size / bitmap.width, size / bitmap.height)
      const width = bitmap.width * scale
      const height = bitmap.height * scale
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Không xử lý được ảnh trên thiết bị này.')
      context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height)
      bitmap.close()
      const image = canvas.toDataURL('image/jpeg', 0.78)
      localStorage.setItem(avatarKey, image)
      setAvatar(image)
      notify('Đã cập nhật ảnh đại diện trên thiết bị này.')
    } catch (avatarError) {
      notify(avatarError instanceof Error ? avatarError.message : 'Không thể lưu ảnh đại diện.')
    }
  }

  const retrySync = () => {
    setSyncStatus('saving')
    setSyncAttempt((value) => value + 1)
  }
  const signOut = async () => {
    if (demo) {
      onExitDemo?.()
      return
    }
    const { error } = await supabase!.auth.signOut()
    if (error) notify('Không thể đăng xuất. Hãy thử lại.')
  }

  const openNewTransaction = () => {
    setEditingTransaction(null)
    setModal('transaction')
  }

  const openEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setModal('transaction')
  }

  const openNewCategory = () => {
    setEditingCategory(null)
    setModal('category')
  }

  const openEditCategory = (category: Category) => {
    setEditingCategory(category)
    setModal('category')
  }

  const openNewDebt = () => {
    setEditingDebt(null)
    setModal('debt')
  }

  const openEditDebt = (debt: Debt) => {
    setEditingDebt(debt)
    setModal('debt')
  }

  const saveDebt = (debt: Debt) => {
    updateData((current) => ({
      ...current,
      debts: editingDebt
        ? current.debts.map((item) => item.id === debt.id ? debt : item)
        : [debt, ...current.debts],
    }))
    setModal(null)
    notify(editingDebt ? 'Đã cập nhật khoản ghi nợ' : 'Đã thêm khoản ghi nợ')
  }

  const deleteDebt = (id: string) => {
    updateData((current) => ({ ...current, debts: current.debts.filter((item) => item.id !== id) }))
    notify('Đã xóa khoản ghi nợ')
  }

  const saveTransaction = async (transaction: Transaction, receipt?: File) => {
    let updated = transaction
    if (receipt) {
      validateImage(receipt)
      if (demo) {
        updated = { ...transaction, receiptPreview: await fileToDataUrl(receipt), receiptPath: undefined }
      } else {
        if (!user) throw new Error('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.')
        const path = await uploadReceipt(user, transaction.id, receipt)
        updated = { ...transaction, receiptPath: path, receiptPreview: undefined }
      }
    }

    updateData((current) => ({
      ...current,
      transactions: editingTransaction
        ? current.transactions.map((item) => item.id === updated.id ? updated : item)
        : [updated, ...current.transactions],
    }))
    setModal(null)
    notify(editingTransaction ? 'Đã cập nhật giao dịch' : 'Đã thêm giao dịch mới')
    if (!demo && editingTransaction?.receiptPath && editingTransaction.receiptPath !== updated.receiptPath) {
      try {
        await removeReceipt(editingTransaction.receiptPath)
      } catch {
        notify('Đã lưu ảnh mới nhưng không xóa được ảnh chứng từ cũ.')
      }
    }
  }

  const deleteTransaction = async (id: string) => {
    const transaction = data.transactions.find((item) => item.id === id)
    if (transaction?.receiptPath && !demo) {
      try {
        await removeReceipt(transaction.receiptPath)
      } catch {
        notify('Không xóa được ảnh chứng từ; giao dịch vẫn được giữ lại.')
        return
      }
    }
    updateData((current) => ({
      ...current,
      transactions: current.transactions.filter((item) => item.id !== id),
    }))
    notify('Đã xóa giao dịch')
  }

  const saveCategory = (category: Category) => {
    updateData((current) => {
      if (!editingCategory) return { ...current, categories: [...current.categories, category] }
      const categories = current.categories.map((item) => item.id === category.id ? category : item)
      const transactions = current.transactions.map((item) =>
        item.categoryId === category.id ? { ...item, type: category.type } : item,
      )
      const budgets = category.type === 'expense'
        ? current.budgets
        : current.budgets.filter((item) => item.categoryId !== category.id)
      return { ...current, categories, transactions, budgets }
    })
    setModal(null)
    notify(editingCategory ? 'Đã cập nhật danh mục' : 'Đã thêm danh mục')
  }

  const deleteCategory = (id: string) => {
    const inUse = data.transactions.some((item) => item.categoryId === id)
    if (inUse) {
      notify('Danh mục đang được sử dụng trong giao dịch')
      return
    }
    updateData((current) => ({
      ...current,
      categories: current.categories.filter((item) => item.id !== id),
      budgets: current.budgets.filter((item) => item.categoryId !== id),
    }))
    notify('Đã xóa danh mục')
  }

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        if (file.name.toLowerCase().endsWith('.csv')) {
          const text = String(reader.result).replace(/^\ufeff/, '')
          const lines = text.split(/\r?\n/).filter(Boolean)
          const rows = lines.slice(1).map((line) => {
            const cells = Array.from(line.matchAll(/"((?:[^"]|"")*)"/g)).map((match) => match[1].replaceAll('""', '"'))
            return cells
          })
          const categoryMap = new Map(data.categories.map((category) => [category.name.toLowerCase(), category.id]))
          const transactions: Transaction[] = rows.filter((row) => row.length >= 5).map((row, index) => {
            const categoryId = categoryMap.get(row[2].trim().toLowerCase()) || data.categories.find((category) => category.type === (row[0] === 'Thu' ? 'income' : 'expense'))?.id || 'other-expense'
            return {
              id: `import-${Date.now()}-${index}`,
              type: row[0] === 'Thu' ? 'income' : 'expense',
              date: /^\d{4}-\d{2}-\d{2}$/.test(row[1]) ? row[1] : toISODate(new Date()),
              categoryId,
              amount: Number(String(row[3]).replace(/[^\d]/g,'')) || 0,
              note: row[4] || '',
              createdAt: new Date().toISOString(),
              counterparty: row[5] || '',
              handledBy: row[6] || '',
              source: row[7] || '',
              taxRate: Number(row[8]) || 0,
              paymentMethod: row[9] || '',
              referenceNo: row[10] || '',
            }
          })
          updateData((current) => ({ ...current, transactions: [...transactions, ...current.transactions] }))
          notify(`Đã nhập ${transactions.length} giao dịch từ CSV`)
        } else {
          const imported = JSON.parse(String(reader.result))
          if (!validateImportedData(imported)) throw new Error('invalid')
          updateData(() => ({
            ...imported,
            debts: Array.isArray(imported.debts) ? imported.debts : [],
            fixedExpenses: Array.isArray(imported.fixedExpenses) ? imported.fixedExpenses : [],
            savings: Array.isArray(imported.savings) ? imported.savings : [],
            birthdays: Array.isArray(imported.birthdays) ? imported.birthdays : [],
          }))
          notify('Đã khôi phục dữ liệu JSON')
        }
      } catch {
        notify('Tệp dữ liệu không hợp lệ')
      } finally {
        event.target.value = ''
      }
    }
    reader.readAsText(file)
  }

  const navItems: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'transactions', label: 'Giao dịch', icon: ReceiptText },
    { id: 'budgets', label: 'Ngân sách', icon: Target },
    { id: 'debts', label: 'Sổ ghi nợ', icon: NotebookTabs },
    { id: 'utilities', label: 'Tiện ích', icon: Wrench },
    { id: 'games', label: 'Trò chơi', icon: Gamepad2 },
    { id: 'categories', label: 'Danh mục', icon: SlidersHorizontal },
  ]
  const pageGuides: Record<Page, string> = {
    overview: 'Xem tổng thu, chi và số dư theo tháng. Chọn kỳ báo cáo ở phía trên; dùng “Thêm giao dịch” để ghi khoản thu hoặc chi.',
    transactions: 'Dùng bộ lọc để tìm giao dịch theo thời gian, loại hoặc danh mục. Nhấn biểu tượng bút để sửa, thùng rác để xóa.',
    budgets: 'Nhập hạn mức chi tiêu tháng cho từng danh mục rồi nhấn Lưu. Thanh màu giúp bạn theo dõi mức đã sử dụng.',
    debts: 'Ghi các khoản phải thu hoặc phải trả. Chọn ngày phát sinh, ngày đến hạn và cập nhật trạng thái đã trả hoặc chưa trả.',
    categories: 'Tạo hoặc sửa danh mục thu chi để sổ giao dịch phù hợp hơn với nhu cầu của bạn.',
    settings: 'Chọn giao diện, cài tỷ lệ thuế ước tính và xuất/nhập bản sao lưu dữ liệu.',
    utilities: 'Thời tiết cần quyền vị trí; QR cần quyền camera và HTTPS. Tỷ giá cần Internet. Nhắc giờ chỉ hoạt động khi trang này đang mở.',
    games: 'Chọn đáp án trong trò đố vui, thử gợi ý thơ theo chủ đề hoặc bấm để đọc câu châm ngôn khác.',
  }

  return (
    <div className="app-shell">
      <aside className={mobileMenu ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <div className="brand-mark"><Home size={21} /></div>
          <div><strong>ThanhtunqCEO</strong><span>Quản lý tài chính</span></div>
          <button className="mobile-close" onClick={() => setMobileMenu(false)}><X size={20} /></button>
        </div>
        <nav>
          <p className="nav-label">MENU CHÍNH</p>
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button key={item.id} className={page === item.id ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(item.id); setMobileMenu(false) }}>
                <Icon size={19} /><span>{item.label}</span>
              </button>
            )
          })}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setPage('settings')}><Settings size={19} /><span>Cài đặt & Sao lưu</span></button>
          <button className="nav-item" onClick={() => updateData((current) => ({ ...current, settings: { theme: current.settings.theme === 'light' ? 'dark' : 'light' } }))}>
            {data.settings.theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            <span>{data.settings.theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}</span>
          </button>
          <div className="profile">
            <button className="avatar-button" onClick={() => avatarInputRef.current?.click()} title="Thay đổi ảnh đại diện" aria-label="Thay đổi ảnh đại diện">
              {avatar ? <img className="avatar" src={avatar} alt="" /> : <span className="avatar">{demo ? 'DE' : (user?.email || 'U').slice(0, 2).toUpperCase()}</span>}
              <span className="avatar-edit"><ImagePlus size={12} /></span>
            </button>
            <div><strong>{demo ? 'Tài khoản dùng thử' : user?.email}</strong><span>{demo ? 'Dữ liệu mẫu · chỉ trong phiên này' : 'Tài khoản Supabase'}</span></div>
            <input ref={avatarInputRef} className="avatar-file-input" type="file" accept="image/*" onChange={(event) => void saveAvatar(event)} />
          </div>
          <button className="nav-item signout-button" onClick={() => { void signOut() }}><LogOut size={19} /><span>{demo ? 'Thoát dùng thử' : 'Đăng xuất'}</span></button>
        </div>
      </aside>
      {mobileMenu && <button className="overlay" onClick={() => setMobileMenu(false)} aria-label="Đóng menu" />}

      <main>
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileMenu(true)}><Menu size={21} /></button>
          <div className="top-title">
            <span>{new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(today)}</span>
            <strong>{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(today)}</strong>
          </div>
          <ClockBadge now={now} />
          <WeatherBadge controller={weather} />
          <button className={`sync-indicator ${visibleSyncStatus}`} onClick={() => visibleSyncStatus === 'error' && retrySync()} title={visibleSyncStatus === 'error' ? 'Bấm để thử đồng bộ lại' : undefined}>
            <i />{visibleSyncStatus === 'demo' ? 'Bản demo · không lưu dữ liệu' : visibleSyncStatus === 'saving' ? 'Đang đồng bộ...' : visibleSyncStatus === 'error' ? 'Lỗi đồng bộ · Thử lại' : 'Đã đồng bộ'}
          </button>
          <button className="top-add" onClick={openNewTransaction}><Plus size={18} /><span>Thêm giao dịch</span></button>
        </header>

        <details className="beginner-guide">
          <summary><span>Hướng dẫn nhanh cho người mới</span><span className="guide-page">{navItems.find((item) => item.id === page)?.label || 'Cài đặt'}</span></summary>
          <p>{pageGuides[page]}</p>
        </details>

        {page === 'overview' && <Overview
          data={data}
          onAdd={openNewTransaction}
          onPage={setPage}
          onBudgetSection={(section) => {
            setBudgetSection(section)
            setPage('budgets')
          }}
          birthdays={data.birthdays || []}
          onBirthdayDetails={openBirthdayDetails}
          onEdit={openEditTransaction}
        />}
        {page === 'transactions' && <TransactionsPage data={data} receiptUrls={receiptUrls} onAdd={openNewTransaction} onEdit={openEditTransaction} onDelete={deleteTransaction} onExportCSV={(transactions) => exportCSV({ ...data, transactions })} />}
        {page === 'budgets' && <BudgetsPage initialSection={budgetSection} onClearSection={() => setBudgetSection(null)} data={data} onSave={(categoryId, amount) => {
          updateData((current) => {
            const budgets = current.budgets.filter((item) => item.categoryId !== categoryId)
            if (amount > 0) budgets.push({ categoryId, amount })
            return { ...current, budgets }
          })
          notify('Đã cập nhật hạn mức')
        }} onFixedSave={(fixed) => updateData((current) => {
          const fixedExpenses = current.fixedExpenses.some((item) => item.id === fixed.id)
            ? current.fixedExpenses.map((item) => item.id === fixed.id ? fixed : item)
            : [fixed, ...current.fixedExpenses]
          notify('Đã lưu chi tiêu cố định')
          return { ...current, fixedExpenses }
        })} onFixedDelete={(id) => {
          updateData((current) => ({ ...current, fixedExpenses: current.fixedExpenses.filter((item) => item.id !== id) }))
          notify('Đã xóa chi tiêu cố định')
        }} onSavingSave={(saving) => updateData((current) => {
          const savings = current.savings.some((item) => item.id === saving.id)
            ? current.savings.map((item) => item.id === saving.id ? saving : item)
            : [saving, ...current.savings]
          notify('Đã lưu tiền tiết kiệm')
          return { ...current, savings }
        })} onSavingDelete={(id) => {
          updateData((current) => ({ ...current, savings: current.savings.filter((item) => item.id !== id) }))
          notify('Đã xóa khoản tiết kiệm')
        }} />}
        {page === 'debts' && <DebtsPage data={data} onAdd={openNewDebt} onEdit={openEditDebt} onDelete={deleteDebt} onToggleStatus={(id) => updateData((current) => ({
          ...current,
          debts: current.debts.map((item) => item.id === id ? { ...item, status: item.status === 'paid' ? 'unpaid' : 'paid' } : item),
        }))} />}
        {page === 'categories' && <CategoriesPage data={data} onAdd={openNewCategory} onEdit={openEditCategory} onDelete={deleteCategory} />}
        {page === 'utilities' && <UtilitiesPage
          weather={weather}
          birthdays={data.birthdays || []}
          focusBirthdays={focusBirthdays}
          onBirthdayFocusHandled={clearBirthdayFocus}
          onBirthdaySave={(birthday) => updateData((current) => ({
            ...current,
            birthdays: (current.birthdays || []).some((item) => item.id === birthday.id)
              ? (current.birthdays || []).map((item) => item.id === birthday.id ? birthday : item)
              : [birthday, ...(current.birthdays || [])],
          }))}
          onBirthdayDelete={(id) => updateData((current) => ({
            ...current,
            birthdays: (current.birthdays || []).filter((item) => item.id !== id),
          }))}
        />}
        {page === 'games' && <GamesPage />}
        {page === 'settings' && (
          <SettingsPage
            data={data}
            onTheme={(theme) => updateData((current) => ({ ...current, settings: { ...current.settings, theme } }))}
            onTaxRate={(defaultTaxRate) => updateData((current) => ({ ...current, settings: { ...current.settings, defaultTaxRate } }))}
            onExportJSON={() => { exportJSON(data); notify('Đã xuất dữ liệu JSON') }}
            onExportCSV={() => { exportCSV(data); notify('Đã xuất dữ liệu CSV') }}
            onImport={() => importInputRef.current?.click()}
          />
        )}

        <input ref={importInputRef} type="file" accept=".json,.csv" hidden onChange={importData} />

        <nav className="mobile-nav">
          {navItems.map((item) => {
            const Icon = item.icon
            return <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => setPage(item.id)}><Icon size={20} /><span>{item.label}</span></button>
          })}
        </nav>
      </main>

      {modal === 'transaction' && (
        <TransactionModal
          data={data}
          transaction={editingTransaction}
          receiptUrl={editingTransaction?.receiptPath ? receiptUrls[editingTransaction.receiptPath] : undefined}
          onClose={() => setModal(null)}
          onSave={saveTransaction}
        />
      )}
      {modal === 'category' && (
        <CategoryModal
          category={editingCategory}
          onClose={() => setModal(null)}
          onSave={saveCategory}
        />
      )}
      {modal === 'debt' && (
        <DebtModal
          debt={editingDebt}
          onClose={() => setModal(null)}
          onSave={saveDebt}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function birthdayDaysRemaining(birthday: FamilyBirthday, today: Date) {
  const [, month, day] = birthday.birthDate.split('-').map(Number)
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  let nextDate = new Date(now.getFullYear(), month - 1, day)
  if (nextDate < now) nextDate = new Date(now.getFullYear() + 1, month - 1, day)
  return Math.round((nextDate.getTime() - now.getTime()) / 86400000)
}

function Overview({ data, onAdd, onPage, onBudgetSection, birthdays, onBirthdayDetails, onEdit }: {
  data: AppData
  onAdd: () => void
  onPage: (page: Page) => void
  onBudgetSection: (section: 'fixed' | 'saving') => void
  birthdays: FamilyBirthday[]
  onBirthdayDetails: () => void
  onEdit: (transaction: Transaction) => void
}) {
  const [today] = useState(() => new Date())
  const [selectedYear, setSelectedYear] = useState(String(today.getFullYear()))
  const [selectedMonth, setSelectedMonth] = useState(String(today.getMonth() + 1))
  const years = useMemo(() => [...new Set([String(today.getFullYear()), ...data.transactions.map((item) => item.date.slice(0, 4))])].sort().reverse(), [data.transactions, today])

  const scopedTransactions = useMemo(() => data.transactions.filter((item) => {
    const itemYear = item.date.slice(0, 4)
    const itemMonth = String(Number(item.date.slice(5, 7)))
    return (selectedYear === 'all' || itemYear === selectedYear) &&
      (selectedMonth === 'all' || itemMonth === selectedMonth)
  }), [data.transactions, selectedYear, selectedMonth])

  const totals = useMemo(() => scopedTransactions.reduce((result, item) => {
    result[item.type] += item.amount
    result.tax += calculateTax(item)
    return result
  }, { income: 0, expense: 0, tax: 0 }), [scopedTransactions])

  const categoryTotals = useMemo(() => data.categories
    .filter((category) => category.type === 'expense')
    .map((category) => ({
      name: category.name,
      value: scopedTransactions.filter((item) => item.type === 'expense' && item.categoryId === category.id).reduce((sum, item) => sum + item.amount, 0),
      color: category.color,
    }))
    .filter((item) => item.value > 0), [data.categories, scopedTransactions])

  const trendChart = useMemo(() => {
    const buckets = new Map<string, { income: number; expense: number }>()
    scopedTransactions.forEach((item) => {
      const key = selectedMonth === 'all'
        ? `${item.date.slice(0, 7)}`
        : selectedYear === 'all' ? `${item.date.slice(0, 4)}-${item.date.slice(8, 10)}` : item.date.slice(8, 10)
      const value = buckets.get(key) || { income: 0, expense: 0 }
      value[item.type] += item.amount
      buckets.set(key, value)
    })
    return Array.from(buckets.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({
      label: selectedMonth === 'all'
        ? `${key.slice(5, 7)}/${key.slice(0, 4)}`
        : selectedYear === 'all' ? `Ngày ${key.slice(5, 7)}/${selectedMonth}/${key.slice(0, 4)}` : `Ngày ${key}`,
      ...value,
    }))
  }, [scopedTransactions, selectedMonth, selectedYear])
  const upcomingBirthdays = useMemo(
    () => [...birthdays]
      .sort((a, b) => birthdayDaysRemaining(a, today) - birthdayDaysRemaining(b, today))
      .slice(0, 5),
    [birthdays, today],
  )

  return (
    <div className="content">
      <div className="page-heading">
        <div><p>TỔNG QUAN TÀI CHÍNH</p><h1>Sổ thu chi & doanh thu</h1></div>
        <div className="heading-actions">
          <div className="dashboard-period"><CalendarRange size={16} /><select aria-label="Năm báo cáo" value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)}><option value="all">Tất cả năm</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select><select aria-label="Tháng báo cáo" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}><option value="all">Tất cả tháng</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>Tháng {index + 1}</option>)}</select></div>
          <button className="desktop-add" onClick={onAdd}><Plus size={18} /> Thêm giao dịch</button>
        </div>
      </div>
      <section className="summary-grid">
        <button type="button" className="summary-card overview-link" onClick={() => onPage('transactions')}><div className="summary-icon green"><ArrowDownLeft size={20} /></div><div><span>Tổng doanh thu</span><strong>{formatMoney(totals.income)}</strong><small>Trong kỳ đã chọn · Xem giao dịch</small></div></button>
        <button type="button" className="summary-card overview-link" onClick={() => onPage('transactions')}><div className="summary-icon red"><ArrowUpRight size={20} /></div><div><span>Tổng chi</span><strong>{formatMoney(totals.expense)}</strong><small>Trong kỳ đã chọn · Xem giao dịch</small></div></button>
        <button type="button" className="summary-card tax-summary overview-link" onClick={() => onPage('transactions')}><div className="summary-icon orange"><Percent size={20} /></div><div><span>Thuế ước tính</span><strong>{formatMoney(totals.tax)}</strong><small>Tính theo tỷ lệ từng khoản thu · Chi tiết</small></div></button>
        <button type="button" className="summary-card balance overview-link" onClick={() => onPage('transactions')}><div className="summary-icon purple"><CircleDollarSign size={20} /></div><div><span>Số dư sau thuế dự kiến</span><strong>{formatMoney(totals.income - totals.expense - totals.tax)}</strong><small>{totals.income - totals.expense - totals.tax >= 0 ? 'Thu trừ chi và thuế ước tính' : 'Cần kiểm soát chi tiêu'} · Mở sổ cái</small></div></button>
      </section>

      <section className="finance-planner-grid">
        <button type="button" className="planner-card receivable overview-link" onClick={() => onPage('debts')}>
          <div className="planner-icon"><NotebookTabs size={20} /></div>
          <div><span>Nợ phải thu</span><strong>{formatMoney(data.debts.filter((item) => item.type === 'receivable' && item.status === 'unpaid').reduce((sum, item) => sum + item.amount, 0))}</strong><small>{data.debts.filter((item) => item.type === 'receivable' && item.status === 'unpaid').length} khoản chưa thu</small></div>
        </button>
        <button type="button" className="planner-card payable overview-link" onClick={() => onPage('debts')}>
          <div className="planner-icon"><WalletCards size={20} /></div>
          <div><span>Nợ phải trả</span><strong>{formatMoney(data.debts.filter((item) => item.type === 'payable' && item.status === 'unpaid').reduce((sum, item) => sum + item.amount, 0))}</strong><small>{data.debts.filter((item) => item.type === 'payable' && item.status === 'unpaid').length} khoản chưa trả</small></div>
        </button>
        <button type="button" className="planner-card fixed-expense overview-link" onClick={() => onBudgetSection('fixed')}>
          <div className="planner-icon"><CalendarRange size={20} /></div>
          <div><span>Chi cố định / tháng</span><strong>{formatMoney(data.fixedExpenses.reduce((sum, item) => sum + item.amount, 0))}</strong><small>{data.fixedExpenses.length} khoản đã nhập</small></div>
        </button>
        <button type="button" className="planner-card saving overview-link" onClick={() => onBudgetSection('saving')}>
          <div className="planner-icon"><PiggyBank size={20} /></div>
          <div><span>Tiền tiết kiệm</span><strong>{formatMoney(data.savings.reduce((sum, item) => sum + item.amount, 0))}</strong><small>{data.savings.length} khoản đã tiết kiệm</small></div>
        </button>
      </section>

      <section className="panel overview-birthdays">
        <div className="panel-head">
          <div><span>NHẮC NGÀY QUAN TRỌNG</span><strong>Sinh nhật gia đình</strong></div>
          <button type="button" onClick={onBirthdayDetails}>Quản lý sinh nhật <ArrowUpRight size={15} /></button>
        </div>
        {upcomingBirthdays.length ? (
          <div className="overview-birthday-list">
            {upcomingBirthdays.map((birthday) => {
              const days = birthdayDaysRemaining(birthday, today)
              const [, month, day] = birthday.birthDate.split('-').map(Number)
              return (
                <button type="button" className="overview-birthday-row" key={birthday.id} onClick={onBirthdayDetails}>
                  <span className="overview-birthday-icon"><CalendarRange size={18} /></span>
                  <span className="overview-birthday-name"><strong>{birthday.name}</strong><small>{birthday.relationship || 'Gia đình'} · {String(day).padStart(2, '0')}/{String(month).padStart(2, '0')}</small></span>
                  <strong className="overview-birthday-count">{days === 0 ? 'Hôm nay' : `Còn ${days} ngày`}</strong>
                  <ArrowUpRight size={16} />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="overview-birthday-empty">
            <span>Chưa có sinh nhật được lưu.</span>
            <button type="button" onClick={onBirthdayDetails}>Thêm sinh nhật</button>
          </div>
        )}
      </section>

      <section className="charts-grid">
        <article className="panel expense-chart">
          <div className="panel-head"><div><span>Chi tiêu theo danh mục</span><strong>Cơ cấu chi tiêu</strong></div><button onClick={() => onPage('budgets')}>Ngân sách <ChevronDown size={14} /></button></div>
          {categoryTotals.length ? (
            <div className="donut-layout">
              <div className="donut">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={categoryTotals} innerRadius={68} outerRadius={91} paddingAngle={3} dataKey="value" stroke="none">{categoryTotals.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip formatter={(value) => formatMoney(Number(value))} /></PieChart>
                </ResponsiveContainer>
                <div className="donut-center"><strong>{formatMoney(totals.expense)}</strong><span>Tổng chi</span></div>
              </div>
              <div className="legend">{categoryTotals.map((item) => <div className="legend-row" key={item.name}><i style={{ background: item.color }} /><span>{item.name}</span><strong>{formatMoney(item.value)}</strong></div>)}</div>
            </div>
          ) : <EmptyState title="Chưa có chi tiêu" text="Thêm giao dịch chi để xem biểu đồ" onAdd={onAdd} />}
        </article>

        <article className="panel bar-chart-card">
          <div className="panel-head"><div><span>{selectedMonth === 'all' ? 'So sánh theo tháng' : 'So sánh theo ngày'}</span><strong>Doanh thu & chi phí</strong></div><div className="chart-legend"><i className="income-dot" /> Thu <i className="expense-dot" /> Chi</div></div>
          {trendChart.length ? (
            <div className="bar-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={trendChart} margin={{ top: 18, right: 8, left: -12, bottom: 0 }}><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--line)" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--muted)' }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--muted)' }} tickFormatter={(value) => `${value / 1000000}tr`} /><Tooltip formatter={(value) => formatMoney(Number(value))} /><Bar dataKey="income" name="Doanh thu" fill="#5b61e6" radius={[5, 5, 0, 0]} maxBarSize={18} /><Bar dataKey="expense" name="Chi phí" fill="#f59e0b" radius={[5, 5, 0, 0]} maxBarSize={18} /></BarChart></ResponsiveContainer></div>
          ) : <EmptyState title="Chưa có dữ liệu" text="Thêm thu hoặc chi để xem biểu đồ" onAdd={onAdd} />}
        </article>
      </section>

      <section className="panel recent-panel">
        <div className="panel-head"><div><span>Hoạt động gần đây</span><strong>Giao dịch mới nhất</strong></div><button onClick={() => onPage('transactions')}>Xem tất cả <ArrowUpRight size={15} /></button></div>
        <div className="transaction-list">
          {data.transactions.slice(0, 6).map((item) => {
            const category = data.categories.find((category) => category.id === item.categoryId)
            const Icon = category ? iconMap[category.icon as keyof typeof iconMap] || Ellipsis : Ellipsis
            return (
              <button className="transaction-row" key={item.id} onClick={() => onEdit(item)}>
                <div className="transaction-icon" style={{ color: category?.color, background: `${category?.color}16` }}><Icon size={18} /></div>
                <div className="transaction-name"><strong>{item.note || category?.name}</strong><span>{category?.name} · {item.counterparty || item.source || 'Chưa ghi đối tác'} · {item.handledBy || 'Chưa ghi người phụ trách'}{item.paymentMethod ? ` · ${item.paymentMethod}` : ''}</span></div>
                <strong className={item.type === 'income' ? 'income amount' : 'expense amount'}>{item.type === 'income' ? '+' : '-'}{formatMoney(item.amount)}</strong>
              </button>
            )
          })}
          {!data.transactions.length && <EmptyState title="Chưa có giao dịch" text="Bắt đầu bằng giao dịch đầu tiên" onAdd={onAdd} />}
        </div>
      </section>
    </div>
  )
}

function TransactionsPage({ data, receiptUrls, onAdd, onEdit, onDelete, onExportCSV }: { data: AppData; receiptUrls: Record<string, string | null>; onAdd: () => void; onEdit: (transaction: Transaction) => void; onDelete: (id: string) => void; onExportCSV: (transactions: Transaction[]) => void }) {
  const [today] = useState(() => new Date())
  const [search, setSearch] = useState('')
  const [type, setType] = useState<'all' | TransactionType>('all')
  const [category, setCategory] = useState('all')
  const [period, setPeriod] = useState('month')
  const [year, setYear] = useState(String(today.getFullYear()))
  const [month, setMonth] = useState(String(today.getMonth() + 1))
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const years = useMemo(() => [...new Set([String(today.getFullYear()), ...data.transactions.map((item) => item.date.slice(0, 4))])].sort().reverse(), [data.transactions, today])

  const filtered = useMemo(() => data.transactions.filter((item) => {
    const categoryName = data.categories.find((category) => category.id === item.categoryId)?.name || ''
    const searchable = `${item.note} ${categoryName} ${item.counterparty || ''} ${item.handledBy || ''} ${item.source || ''} ${item.referenceNo || ''}`.toLowerCase()
    const matchesSearch = searchable.includes(search.toLowerCase())
    const matchesType = type === 'all' || item.type === type
    const matchesCategory = category === 'all' || item.categoryId === category
    const today = toISODate(new Date())
    const dateNow = new Date()
    const weekStart = new Date(dateNow.getFullYear(), dateNow.getMonth(), dateNow.getDate() - 6)
    let matchesPeriod = true
    if (period === 'today') matchesPeriod = item.date === today
    if (period === 'week') matchesPeriod = item.date >= toISODate(weekStart) && item.date <= today
    if (period === 'month') matchesPeriod = item.date.slice(0, 4) === year && Number(item.date.slice(5, 7)) === Number(month)
    if (period === 'year') matchesPeriod = item.date.slice(0, 4) === year
    if (period === 'custom') matchesPeriod = (!startDate || item.date >= startDate) && (!endDate || item.date <= endDate)
    return matchesSearch && matchesType && matchesCategory && matchesPeriod
  }), [data, search, type, category, period, year, month, startDate, endDate])

  const totals = useMemo(() => filtered.reduce((result, item) => {
    result[item.type] += item.amount
    result.tax += calculateTax(item)
    return result
  }, { income: 0, expense: 0, tax: 0 }), [filtered])

  return (
    <div className="content">
      <div className="page-heading"><div><p>SỔ THU CHI</p><h1>Giao dịch & sổ cái</h1></div><div className="heading-actions"><button className="secondary-button export-button" onClick={() => onExportCSV(filtered)}><Download size={15} />Xuất CSV</button><button className="desktop-add" onClick={onAdd}><Plus size={18} /> Thêm giao dịch</button></div></div>
      <section className="panel filter-panel">
        <div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo ghi chú hoặc danh mục" /></div>
        <select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="today">Hôm nay</option><option value="week">7 ngày gần đây</option><option value="month">Tháng / năm</option><option value="year">Cả năm</option><option value="custom">Tùy chọn ngày</option><option value="all">Tất cả thời gian</option></select>
        {period === 'month' && <><select aria-label="Tháng" value={month} onChange={(event) => setMonth(event.target.value)}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>Tháng {index + 1}</option>)}</select><select aria-label="Năm" value={year} onChange={(event) => setYear(event.target.value)}>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select></>}
        {period === 'year' && <select aria-label="Năm" value={year} onChange={(event) => setYear(event.target.value)}>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select>}
        {period === 'custom' && <div className="date-range"><label>Từ<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>Đến<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></div>}
        <select value={type} onChange={(event) => setType(event.target.value as 'all' | TransactionType)}><option value="all">Tất cả loại</option><option value="income">Khoản thu</option><option value="expense">Khoản chi</option></select>
        <select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Tất cả danh mục</option>{data.categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
      </section>
      <section className="panel table-panel">
        <div className="ledger-summary"><span><strong>{filtered.length}</strong> giao dịch</span><span>Thu <b className="income">{formatMoney(totals.income)}</b></span><span>Chi <b className="expense">{formatMoney(totals.expense)}</b></span><span>Thuế ước tính <b className="tax-text">{formatMoney(totals.tax)}</b></span></div>
        {filtered.length ? (
          <div className="table-wrap"><table><thead><tr><th>Diễn giải</th><th>Danh mục / nguồn</th><th>Người thu / chi</th><th>Ngày</th><th>Loại</th><th className="right">Số tiền</th><th className="right">Thuế</th><th>Chứng từ</th><th /></tr></thead><tbody>
            {filtered.map((item) => {
              const itemCategory = data.categories.find((categoryItem) => categoryItem.id === item.categoryId)
              const Icon = itemCategory ? iconMap[itemCategory.icon as keyof typeof iconMap] || Ellipsis : Ellipsis
              return (
                <tr key={item.id}>
                  <td><div className="table-name"><div className="transaction-icon" style={{ color: itemCategory?.color, background: `${itemCategory?.color}16` }}><Icon size={17} /></div><strong>{item.note || itemCategory?.name}</strong></div></td>
                  <td><strong className="table-secondary">{item.source || item.counterparty || '—'}</strong><small className="table-subtext">{itemCategory?.name}{item.counterparty && item.source ? ` · ${item.counterparty}` : ''}{item.paymentMethod ? ` · ${item.paymentMethod}` : ''}{item.referenceNo ? ` · ${item.referenceNo}` : ''}</small></td>
                  <td>{item.handledBy || '—'}</td>
                  <td>{item.date.split('-').reverse().join('/')}</td>
                  <td><span className={`status ${item.type}`}>{item.type === 'income' ? 'Thu' : 'Chi'}</span></td>
                  <td className={`right ${item.type === 'income' ? 'income amount' : 'expense amount'}`}>{item.type === 'income' ? '+' : '-'}{formatMoney(item.amount)}</td>
                  <td className="right tax-text">{item.type === 'income' && item.taxRate ? `${formatMoney(calculateTax(item))} (${item.taxRate}%)` : '—'}</td>
                  <td><ReceiptLink path={item.receiptPath} preview={item.receiptPreview} url={item.receiptPath ? receiptUrls[item.receiptPath] : undefined} /></td>
                  <td><div className="row-actions"><button onClick={() => onEdit(item)} aria-label="Sửa"><Pencil size={15} /></button><button onClick={() => { void onDelete(item.id) }} aria-label="Xóa"><Trash2 size={15} /></button></div></td>
                </tr>
              )
            })}
          </tbody></table></div>
        ) : <EmptyState title="Không tìm thấy giao dịch" text="Thử thay đổi bộ lọc hoặc thêm giao dịch mới" onAdd={onAdd} />}
      </section>
    </div>
  )
}

function BudgetsPage({
  data,
  initialSection,
  onClearSection,
  onSave,
  onFixedSave,
  onFixedDelete,
  onSavingSave,
  onSavingDelete,
}: {
  data: AppData
  initialSection: 'fixed' | 'saving' | null
  onClearSection: () => void
  onSave: (categoryId: string, amount: number) => void
  onFixedSave: (fixed: FixedExpense) => void
  onFixedDelete: (id: string) => void
  onSavingSave: (saving: Saving) => void
  onSavingDelete: (id: string) => void
}) {
  const expenseCategories = data.categories.filter((category) => category.type === 'expense')
  const [month] = useState(() => new Date())
  const [fixedName, setFixedName] = useState('')
  const [fixedAmount, setFixedAmount] = useState('')
  const [fixedDueDay, setFixedDueDay] = useState('1')
  const [fixedNote, setFixedNote] = useState('')
  const [editingFixedId, setEditingFixedId] = useState('')
  const [savingName, setSavingName] = useState('')
  const [savingAmount, setSavingAmount] = useState('')
  const [savingDate, setSavingDate] = useState(() => toISODate(new Date()))
  const [savingNote, setSavingNote] = useState('')
  const [editingSavingId, setEditingSavingId] = useState('')
  const fixedRef = useRef<HTMLElement>(null)
  const savingRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!initialSection) return
    const frame = window.requestAnimationFrame(() => {
      const target = initialSection === 'fixed' ? fixedRef.current : savingRef.current
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      target?.classList.add('planner-highlight')
      window.setTimeout(() => target?.classList.remove('planner-highlight'), 1400)
      onClearSection()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [initialSection, onClearSection])

  return (
    <div className="content">
      <div className="page-heading"><div><p>KIỂM SOÁT CHI TIÊU</p><h1>Ngân sách & kế hoạch tháng</h1></div></div>
      <section className="budget-grid">
        {expenseCategories.map((category) => {
          const budget = data.budgets.find((item) => item.categoryId === category.id)?.amount || 0
          const spent = data.transactions
            .filter((item) => item.type === 'expense' && item.categoryId === category.id && parseISODate(item.date).getMonth() === month.getMonth() && parseISODate(item.date).getFullYear() === month.getFullYear())
            .reduce((sum, item) => sum + item.amount, 0)
          const percent = budget ? Math.min((spent / budget) * 100, 100) : 0
          const Icon = iconMap[category.icon as keyof typeof iconMap] || Ellipsis
          return (
            <article className="panel budget-card" key={category.id}>
              <div className="budget-head"><div className="budget-icon" style={{ color: category.color, background: `${category.color}16` }}><Icon size={20} /></div><div><strong>{category.name}</strong><span>{spent ? `${percent.toFixed(0)}% đã sử dụng` : 'Chưa phát sinh chi tiêu'}</span></div></div>
              <div className="budget-values"><strong>{formatMoney(spent)}</strong><span>/ {budget ? formatMoney(budget) : 'Chưa đặt hạn mức'}</span></div>
              <div className="progress"><i className={percent >= 90 ? 'danger' : percent >= 70 ? 'warning' : ''} style={{ width: `${percent}%`, background: percent >= 90 ? '#ef6a67' : percent >= 70 ? '#f59e0b' : category.color }} /></div>
              <BudgetEditor categoryId={category.id} amount={budget} onSave={onSave} />
            </article>
          )
        })}
      </section>

      <section className="planner-section-grid">
        <article ref={fixedRef} className="panel planner-panel" id="fixed-expenses">
          <div className="panel-head"><div><span>Chi định kỳ hàng tháng</span><strong>Chi tiêu cố định</strong></div><span className="planner-total">{formatMoney(data.fixedExpenses.reduce((sum, item) => sum + item.amount, 0))}</span></div>
          <form className="planner-form" onSubmit={(event) => {
            event.preventDefault()
            const amount = Number(fixedAmount)
            if (!fixedName.trim() || amount < 1) return
            onFixedSave({
              id: editingFixedId || `fixed-${Date.now()}`,
              name: fixedName.trim(),
              amount,
              dueDay: Math.max(1, Math.min(31, Number(fixedDueDay) || 1)),
              note: fixedNote.trim(),
            })
            setFixedName('')
            setFixedAmount('')
            setFixedDueDay('1')
            setFixedNote('')
            setEditingFixedId('')
          }}>
            <input value={fixedName} onChange={(event) => setFixedName(event.target.value)} placeholder="Tên khoản cố định" required />
            <input type="number" min="1" value={fixedAmount} onChange={(event) => setFixedAmount(event.target.value)} placeholder="Số tiền" required />
            <input type="number" min="1" max="31" value={fixedDueDay} onChange={(event) => setFixedDueDay(event.target.value)} aria-label="Ngày thanh toán" />
            <input value={fixedNote} onChange={(event) => setFixedNote(event.target.value)} placeholder="Ghi chú (tùy chọn)" />
            <button type="submit">{editingFixedId ? <Pencil size={16} /> : <Plus size={16} />}{editingFixedId ? 'Cập nhật' : 'Lưu chi tiêu'}</button>
          </form>
          <div className="planner-list">
            {data.fixedExpenses.map((item) => (
              <div className="planner-row" key={item.id}>
                <div className="planner-row-icon purple"><CalendarRange size={17} /></div>
                <div><strong>{item.name}</strong><span>Ngày {item.dueDay} hàng tháng{item.note ? ` · ${item.note}` : ''}</span></div>
                <b>{formatMoney(item.amount)}</b>
                <div className="row-actions">
                  <button onClick={() => {
                    setEditingFixedId(item.id)
                    setFixedName(item.name)
                    setFixedAmount(String(item.amount))
                    setFixedDueDay(String(item.dueDay))
                    setFixedNote(item.note)
                  }} aria-label={`Sửa ${item.name}`}><Pencil size={15} /></button>
                  <button onClick={() => onFixedDelete(item.id)} aria-label={`Xóa ${item.name}`}><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
            {!data.fixedExpenses.length && <div className="small-empty">Chưa có chi tiêu cố định</div>}
          </div>
        </article>

        <article ref={savingRef} className="panel planner-panel" id="savings">
          <div className="panel-head"><div><span>Quỹ tích lũy cá nhân</span><strong>Tiền tiết kiệm</strong></div><span className="planner-total">{formatMoney(data.savings.reduce((sum, item) => sum + item.amount, 0))}</span></div>
          <form className="planner-form saving-form" onSubmit={(event) => {
            event.preventDefault()
            const amount = Number(savingAmount)
            if (!savingName.trim() || amount < 1) return
            onSavingSave({
              id: editingSavingId || `saving-${Date.now()}`,
              name: savingName.trim(),
              amount,
              date: savingDate,
              note: savingNote.trim(),
            })
            setSavingName('')
            setSavingAmount('')
            setSavingNote('')
            setEditingSavingId('')
          }}>
            <input value={savingName} onChange={(event) => setSavingName(event.target.value)} placeholder="Tên quỹ hoặc mục tiêu" required />
            <input type="number" min="1" value={savingAmount} onChange={(event) => setSavingAmount(event.target.value)} placeholder="Số tiền" required />
            <input type="date" value={savingDate} onChange={(event) => setSavingDate(event.target.value)} aria-label="Ngày tiết kiệm" />
            <input value={savingNote} onChange={(event) => setSavingNote(event.target.value)} placeholder="Ghi chú (tùy chọn)" />
            <button type="submit">{editingSavingId ? <Pencil size={16} /> : <Plus size={16} />}{editingSavingId ? 'Cập nhật' : 'Lưu tiết kiệm'}</button>
          </form>
          <div className="planner-list">
            {data.savings.map((item) => (
              <div className="planner-row" key={item.id}>
                <div className="planner-row-icon green"><PiggyBank size={17} /></div>
                <div><strong>{item.name}</strong><span>{parseISODate(item.date).toLocaleDateString('vi-VN')}{item.note ? ` · ${item.note}` : ''}</span></div>
                <b>{formatMoney(item.amount)}</b>
                <div className="row-actions">
                  <button onClick={() => {
                    setEditingSavingId(item.id)
                    setSavingName(item.name)
                    setSavingAmount(String(item.amount))
                    setSavingDate(item.date)
                    setSavingNote(item.note)
                  }} aria-label={`Sửa ${item.name}`}><Pencil size={15} /></button>
                  <button onClick={() => onSavingDelete(item.id)} aria-label={`Xóa ${item.name}`}><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
            {!data.savings.length && <div className="small-empty">Chưa có tiền tiết kiệm</div>}
          </div>
        </article>
      </section>
    </div>
  )
}

function DebtsPage({
  data,
  onAdd,
  onEdit,
  onDelete,
  onToggleStatus,
}: {
  data: AppData
  onAdd: () => void
  onEdit: (debt: Debt) => void
  onDelete: (id: string) => void
  onToggleStatus: (id: string) => void
}) {
  const [filter, setFilter] = useState<'all' | Debt['type']>('all')
  const [status, setStatus] = useState<'all' | Debt['status']>('all')
  const [search, setSearch] = useState('')
  const filtered = data.debts.filter((item) => {
    const matchesType = filter === 'all' || item.type === filter
    const matchesStatus = status === 'all' || item.status === status
    const matchesSearch = `${item.person} ${item.note}`.toLowerCase().includes(search.toLowerCase())
    return matchesType && matchesStatus && matchesSearch
  })
  const receivable = data.debts.filter((item) => item.type === 'receivable' && item.status === 'unpaid').reduce((sum, item) => sum + item.amount, 0)
  const payable = data.debts.filter((item) => item.type === 'payable' && item.status === 'unpaid').reduce((sum, item) => sum + item.amount, 0)

  return (
    <div className="content">
      <div className="page-heading">
        <div><p>THEO DÕI CÔNG NỢ</p><h1>Sổ ghi nợ</h1></div>
        <button className="desktop-add" onClick={onAdd}><Plus size={18} /> Thêm khoản nợ</button>
      </div>
      <section className="debt-summary-grid">
        <article className="debt-summary receivable"><div className="planner-icon"><NotebookTabs size={20} /></div><div><span>Nợ phải thu còn lại</span><strong>{formatMoney(receivable)}</strong></div></article>
        <article className="debt-summary payable"><div className="planner-icon"><WalletCards size={20} /></div><div><span>Nợ phải trả còn lại</span><strong>{formatMoney(payable)}</strong></div></article>
        <article className="debt-summary balance"><div className="planner-icon"><CircleDollarSign size={20} /></div><div><span>Chênh lệch công nợ</span><strong>{formatMoney(receivable - payable)}</strong></div></article>
      </section>
      <section className="panel debt-panel">
        <div className="debt-toolbar">
          <div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm người hoặc ghi chú" /></div>
          <select value={filter} onChange={(event) => setFilter(event.target.value as 'all' | Debt['type'])}><option value="all">Tất cả loại nợ</option><option value="receivable">Nợ phải thu</option><option value="payable">Nợ phải trả</option></select>
          <select value={status} onChange={(event) => setStatus(event.target.value as 'all' | Debt['status'])}><option value="all">Tất cả trạng thái</option><option value="unpaid">Chưa trả</option><option value="paid">Đã trả</option></select>
        </div>
        {filtered.length ? (
          <div className="debt-list">
            {filtered.map((item) => (
              <article className="debt-row" key={item.id}>
                <div className={`debt-kind ${item.type}`}><span>{item.type === 'receivable' ? 'Phải thu' : 'Phải trả'}</span></div>
                <div className="debt-main"><strong>{item.person}</strong><span>{item.note || 'Không có ghi chú'}</span></div>
                <div className="debt-dates"><span>Ngày ghi: {parseISODate(item.date).toLocaleDateString('vi-VN')}</span><span>Đến hạn: {item.dueDate ? parseISODate(item.dueDate).toLocaleDateString('vi-VN') : 'Không đặt'}</span></div>
                <strong className="debt-amount">{formatMoney(item.amount)}</strong>
                <button className={`debt-status ${item.status}`} onClick={() => onToggleStatus(item.id)}>{item.status === 'paid' ? 'Đã trả' : 'Chưa trả'}</button>
                <div className="row-actions"><button onClick={() => onEdit(item)} aria-label="Sửa khoản nợ"><Pencil size={15} /></button><button onClick={() => onDelete(item.id)} aria-label="Xóa khoản nợ"><Trash2 size={15} /></button></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state"><div><NotebookTabs size={24} /></div><strong>Chưa có khoản ghi nợ</strong><span>Thêm khoản phải thu hoặc phải trả để theo dõi</span><button onClick={onAdd}><Plus size={16} /> Thêm khoản nợ</button></div>
        )}
      </section>
    </div>
  )
}

function DebtModal({ debt, onClose, onSave }: { debt: Debt | null; onClose: () => void; onSave: (debt: Debt) => void }) {
  const [type, setType] = useState<Debt['type']>(debt?.type || 'receivable')
  const [person, setPerson] = useState(debt?.person || '')
  const [amount, setAmount] = useState(debt ? String(debt.amount) : '')
  const [date, setDate] = useState(debt?.date || toISODate(new Date()))
  const [dueDate, setDueDate] = useState(debt?.dueDate || '')
  const [note, setNote] = useState(debt?.note || '')
  const [status, setStatus] = useState<Debt['status']>(debt?.status || 'unpaid')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const numericAmount = Number(amount)
    if (!person.trim() || numericAmount < 1) return
    onSave({
      id: debt?.id || `debt-${Date.now()}`,
      type,
      person: person.trim(),
      amount: numericAmount,
      date,
      dueDate,
      note: note.trim(),
      status,
      createdAt: debt?.createdAt || new Date().toISOString(),
    })
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal debt-modal" onSubmit={submit}>
        <div className="modal-head"><div><span>{debt ? 'Chỉnh sửa công nợ' : 'Thêm công nợ mới'}</span><h2>Sổ ghi nợ</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>
        <div className="type-switch">
          <button type="button" className={type === 'receivable' ? 'active income' : ''} onClick={() => setType('receivable')}><ArrowDownLeft size={17} />Nợ phải thu</button>
          <button type="button" className={type === 'payable' ? 'active expense' : ''} onClick={() => setType('payable')}><ArrowUpRight size={17} />Nợ phải trả</button>
        </div>
        <label>Tên người / đơn vị<input value={person} onChange={(event) => setPerson(event.target.value)} placeholder="Ví dụ: Anh Nam, Công ty ABC" required /></label>
        <label>Số tiền (VNĐ)<input className="amount-input" type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" required /></label>
        <div className="accounting-fields">
          <label>Ngày ghi nợ<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
          <label>Ngày đến hạn<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
        </div>
        <label>Ghi chú<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: Tiền mua hàng..." /></label>
        <label>Trạng thái<select value={status} onChange={(event) => setStatus(event.target.value as Debt['status'])}><option value="unpaid">Chưa trả</option><option value="paid">Đã trả</option></select></label>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Hủy</button><button type="submit" className="primary-button">Lưu khoản nợ</button></div>
      </form>
    </div>
  )
}

function BudgetEditor({ categoryId, amount, onSave }: { categoryId: string; amount: number; onSave: (categoryId: string, amount: number) => void }) {
  const [value, setValue] = useState(amount ? String(amount) : '')
  return (
    <div className="budget-editor">
      <input type="number" min="0" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Hạn mức tháng" />
      <button onClick={() => onSave(categoryId, Number(value) || 0)}>Lưu</button>
    </div>
  )
}

function CategoriesPage({ data, onAdd, onEdit, onDelete }: { data: AppData; onAdd: () => void; onEdit: (category: Category) => void; onDelete: (id: string) => void }) {
  return (
    <div className="content">
      <div className="page-heading"><div><p>TÙY CHỈNH</p><h1>Danh mục</h1></div><button className="desktop-add" onClick={onAdd}><Plus size={18} /> Thêm danh mục</button></div>
      <div className="category-columns">
        {(['expense', 'income'] as TransactionType[]).map((type) => (
          <section className="panel category-section" key={type}>
            <div className="panel-head"><div><span>{type === 'expense' ? 'Khoản chi' : 'Khoản thu'}</span><strong>{type === 'expense' ? 'Danh mục chi tiêu' : 'Nguồn thu nhập'}</strong></div></div>
            <div className="category-list">
              {data.categories.filter((category) => category.type === type).map((category) => {
                const Icon = iconMap[category.icon as keyof typeof iconMap] || Ellipsis
                return (
                  <div className="category-row" key={category.id}>
                    <div className="category-icon" style={{ color: category.color, background: `${category.color}16` }}><Icon size={18} /></div>
                    <strong>{category.name}</strong>
                    <div className="row-actions"><button onClick={() => onEdit(category)}><Pencil size={15} /></button><button onClick={() => onDelete(category.id)}><Trash2 size={15} /></button></div>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function SettingsPage({ data, onTheme, onTaxRate, onExportJSON, onExportCSV, onImport }: { data: AppData; onTheme: (theme: 'light' | 'dark') => void; onTaxRate: (rate: number) => void; onExportJSON: () => void; onExportCSV: () => void; onImport: () => void }) {
  return (
    <div className="content">
      <div className="page-heading"><div><p>HỆ THỐNG</p><h1>Cài đặt & Sao lưu</h1></div></div>
      <section className="settings-grid">
        <article className="panel settings-card"><div className="settings-icon"><Moon size={20} /></div><div className="settings-copy"><strong>Giao diện</strong><span>Chuyển đổi chế độ sáng hoặc tối</span></div><div className="theme-switch"><button className={data.settings.theme === 'light' ? 'active' : ''} onClick={() => onTheme('light')}><Sun size={15} />Sáng</button><button className={data.settings.theme === 'dark' ? 'active' : ''} onClick={() => onTheme('dark')}><Moon size={15} />Tối</button></div></article>
        <article className="panel settings-card tax-settings"><div className="settings-icon tax-icon"><Percent size={20} /></div><div className="settings-copy"><strong>Thuế mặc định cho doanh thu</strong><span>Được gợi ý khi nhập khoản thu; có thể chỉnh riêng từng giao dịch.</span></div><label className="tax-rate-control"><input type="number" min="0" max="100" step="0.1" value={data.settings.defaultTaxRate ?? 0} onChange={(event) => onTaxRate(Math.max(0, Math.min(100, Number(event.target.value))))} /><span>%</span></label><p className="tax-disclaimer">Chỉ là ước tính theo tỷ lệ bạn nhập trên doanh thu gộp, không thay thế tư vấn hoặc tờ khai thuế.</p></article>
        <article className="panel settings-card wide"><div className="settings-icon"><Landmark size={20} /></div><div className="settings-copy"><strong>Lưu trữ dữ liệu</strong><span>Dữ liệu đồng bộ riêng theo tài khoản. Ảnh chứng từ lưu trong kho riêng; JSON/CSV không chứa tệp ảnh.</span></div><div className="backup-actions"><button onClick={onExportJSON}><Download size={16} />Xuất JSON</button><button onClick={onExportCSV}><Download size={16} />Xuất CSV</button><button onClick={onImport}><Upload size={16} />Nhập dữ liệu</button></div></article>
      </section>
    </div>
  )
}

function TransactionModal({ data, transaction, receiptUrl, onClose, onSave }: { data: AppData; transaction: Transaction | null; receiptUrl?: string | null; onClose: () => void; onSave: (transaction: Transaction, receipt?: File) => Promise<void> }) {
  const [type, setType] = useState<TransactionType>(transaction?.type || 'expense')
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '')
  const [categoryId, setCategoryId] = useState(transaction?.categoryId || data.categories.find((item) => item.type === (transaction?.type || 'expense'))?.id || '')
  const [date, setDate] = useState(() => transaction?.date || toISODate(new Date()))
  const [note, setNote] = useState(transaction?.note || '')
  const [counterparty, setCounterparty] = useState(transaction?.counterparty || '')
  const [handledBy, setHandledBy] = useState(transaction?.handledBy || '')
  const [source, setSource] = useState(transaction?.source || '')
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod || '')
  const [referenceNo, setReferenceNo] = useState(transaction?.referenceNo || '')
  const [taxRate, setTaxRate] = useState(String(transaction?.taxRate ?? 0))
  const [taxRateTouched, setTaxRateTouched] = useState(transaction?.taxRate !== undefined)
  const [receiptFile, setReceiptFile] = useState<File | undefined>()
  const [receiptPreview, setReceiptPreview] = useState(transaction?.receiptPreview || receiptUrl || '')
  const [removeExistingReceipt, setRemoveExistingReceipt] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const categories = data.categories.filter((item) => item.type === type)
  const selectedCategoryId = categories.some((item) => item.id === categoryId) ? categoryId : categories[0]?.id || ''
  const effectiveTaxRate = !transaction && !taxRateTouched && selectedCategoryId === 'business'
    ? String(data.settings.defaultTaxRate ?? 0)
    : taxRate

  useEffect(() => () => {
    if (receiptPreview.startsWith('blob:')) URL.revokeObjectURL(receiptPreview)
  }, [receiptPreview])

  const chooseReceipt = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      validateImage(file)
      setReceiptFile(file)
      setReceiptPreview(URL.createObjectURL(file))
      setRemoveExistingReceipt(false)
      setError('')
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : 'Ảnh không hợp lệ.')
      event.target.value = ''
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const numericAmount = Number(amount)
    const numericTaxRate = Number(effectiveTaxRate)
    if (!numericAmount || numericAmount < 1 || !selectedCategoryId) {
      setError('Vui lòng nhập số tiền hợp lệ và chọn danh mục.')
      return
    }
    if (type === 'income' && (numericTaxRate < 0 || numericTaxRate > 100)) {
      setError('Tỷ lệ thuế phải nằm trong khoảng 0–100%.')
      return
    }
    const value: Transaction = {
      id: transaction?.id || `tx-${Date.now()}`,
      type,
      amount: numericAmount,
      categoryId: selectedCategoryId,
      date,
      note,
      counterparty: counterparty.trim(),
      handledBy: handledBy.trim(),
      source: type === 'income' ? source.trim() : '',
      taxRate: type === 'income' ? numericTaxRate : 0,
      paymentMethod,
      referenceNo: referenceNo.trim(),
      receiptPath: removeExistingReceipt ? undefined : transaction?.receiptPath,
      receiptPreview: removeExistingReceipt ? undefined : transaction?.receiptPreview,
      createdAt: transaction?.createdAt || new Date().toISOString(),
    }
    setBusy(true)
    try {
      await onSave(value, receiptFile)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu giao dịch. Hãy thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal transaction-modal" onSubmit={(event) => void submit(event)}>
        <div className="modal-head"><div><span>{transaction ? 'Chỉnh sửa giao dịch' : 'Giao dịch mới'}</span><h2>{type === 'expense' ? 'Thêm khoản chi' : 'Thêm khoản thu'}</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>
        <div className="type-switch"><button type="button" className={type === 'expense' ? 'active expense' : ''} onClick={() => setType('expense')}><ArrowUpRight size={17} />Khoản chi</button><button type="button" className={type === 'income' ? 'active income' : ''} onClick={() => setType('income')}><ArrowDownLeft size={17} />Khoản thu</button></div>
        <label>Số tiền (VNĐ)<input className="amount-input" type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" required /></label>
        <div className="quick-amounts">{(type === 'income' ? [500000, 1000000, 2000000, 5000000] : [50000, 100000, 200000, 500000]).map((value) => <button type="button" key={value} onClick={() => setAmount(String(value))}>{value >= 1000000 ? `${value / 1000000}tr` : `${value / 1000}k`}</button>)}</div>
        <label>Danh mục
          <div className="category-picker">
            {categories.map((item) => {
              const Icon = iconMap[item.icon as keyof typeof iconMap] || Ellipsis
              return <button type="button" key={item.id} className={selectedCategoryId === item.id ? 'active' : ''} onClick={() => setCategoryId(item.id)}><span style={{ color: item.color, background: `${item.color}16` }}><Icon size={18} /></span><b>{item.name}</b></button>
            })}
          </div>
        </label>
        <label>Ngày giao dịch<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
        <div className="accounting-fields">
          <label>{type === 'income' ? 'Khách hàng / bên trả tiền' : 'Nhà cung cấp / nơi chi'}<input value={counterparty} onChange={(event) => setCounterparty(event.target.value)} placeholder={type === 'income' ? 'Tên khách hàng hoặc đối tác' : 'Tên cửa hàng / người nhận tiền'} /></label>
          <label>{type === 'income' ? 'Người thu / ghi nhận' : 'Người thực hiện chi'}<input value={handledBy} onChange={(event) => setHandledBy(event.target.value)} placeholder="Tên nhân viên / người phụ trách" /></label>
        </div>
        {type === 'income' && (
          <>
            <label>Nguồn doanh thu<input value={source} onChange={(event) => setSource(event.target.value)} placeholder="Ví dụ: Bán tại cửa hàng, đơn online..." /></label>
            <label>Tỷ lệ thuế ước tính (%)<input type="number" min="0" max="100" step="0.1" value={effectiveTaxRate} onChange={(event) => { setTaxRateTouched(true); setTaxRate(event.target.value) }} /></label>
            <div className="tax-preview">Thuế ước tính: <strong>{formatMoney(Math.round((Number(amount) || 0) * (Number(effectiveTaxRate) || 0) / 100))}</strong><span> tính trên doanh thu gộp</span></div>
          </>
        )}
        <label>Ghi chú<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: Ăn trưa, mua thuốc..." /></label>
        <details className="advanced-fields"><summary>Thông tin đối soát thêm</summary><div className="accounting-fields"><label>Phương thức thanh toán<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="">Chưa chọn</option><option>Tiền mặt</option><option>Chuyển khoản</option><option>Thẻ</option><option>Ví điện tử</option><option>Khác</option></select></label><label>Mã hóa đơn / tham chiếu<input value={referenceNo} onChange={(event) => setReferenceNo(event.target.value)} placeholder="Ví dụ: HD-00125" /></label></div></details>
        <label className="receipt-upload-label"><span>Ảnh chứng từ <small>JPG, PNG hoặc WebP · tối đa 5 MB</small></span><span className="receipt-select"><ImagePlus size={17} />Chọn ảnh hoặc chụp</span><input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={chooseReceipt} /></label>
        {receiptPreview && !removeExistingReceipt && <div className="receipt-preview"><img src={receiptPreview} alt="Ảnh chứng từ xem trước" /><button type="button" onClick={() => { setReceiptPreview(''); setReceiptFile(undefined); setRemoveExistingReceipt(true) }}><Trash2 size={14} />Gỡ ảnh</button></div>}
        {transaction?.receiptPath && !receiptPreview && !removeExistingReceipt && <div className="receipt-current"><ReceiptLink path={transaction.receiptPath} preview={transaction.receiptPreview} url={receiptUrl} /><button type="button" onClick={() => { setRemoveExistingReceipt(true); setReceiptPreview('') }}>Gỡ ảnh hiện tại</button></div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Hủy</button><button type="submit" className="primary-button" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu giao dịch'}</button></div>
      </form>
    </div>
  )
}

function ReceiptLink({ path, preview, url }: { path?: string; preview?: string; url?: string | null }) {
  const imageUrl = preview || url
  if (imageUrl) return <a className="receipt-link" href={imageUrl} target="_blank" rel="noreferrer"><img src={imageUrl} alt="Chứng từ giao dịch" /><span>Xem ảnh</span></a>
  if (path && url === null) return <span className="receipt-unavailable">Không tải được</span>
  if (path) return <span className="receipt-loading">Đang tải ảnh…</span>
  return <span className="receipt-none">—</span>
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Không đọc được ảnh chứng từ.'))
    reader.onerror = () => reject(new Error('Không đọc được ảnh chứng từ.'))
    reader.readAsDataURL(file)
  })
}

function CategoryModal({ category, onClose, onSave }: { category: Category | null; onClose: () => void; onSave: (category: Category) => void }) {
  const [name, setName] = useState(category?.name || '')
  const [type, setType] = useState<TransactionType>(category?.type || 'expense')
  const [icon, setIcon] = useState(category?.icon || 'dots')
  const [color, setColor] = useState(category?.color || iconColors[0])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    onSave({
      id: category?.id || `category-${Date.now()}`,
      name: name.trim(),
      type,
      icon,
      color,
    })
  }
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal" onSubmit={submit}>
        <div className="modal-head"><div><span>{category ? 'Chỉnh sửa' : 'Tạo mới'}</span><h2>Danh mục</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>
        <label>Tên danh mục<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ví dụ: Giáo dục" required /></label>
        <label>Loại<select value={type} onChange={(event) => setType(event.target.value as TransactionType)}><option value="expense">Khoản chi</option><option value="income">Khoản thu</option></select></label>
        <label>Biểu tượng<div className="icon-picker">{iconOptions.map((option) => { const Icon = iconMap[option as keyof typeof iconMap]; return <button type="button" key={option} className={icon === option ? 'active' : ''} onClick={() => setIcon(option)}><Icon size={18} /></button> })}</div></label>
        <label>Màu sắc<div className="color-picker">{iconColors.map((option) => <button type="button" key={option} className={color === option ? 'active' : ''} style={{ background: option }} onClick={() => setColor(option)} />)}</div></label>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Hủy</button><button type="submit" className="primary-button">Lưu danh mục</button></div>
      </form>
    </div>
  )
}

function EmptyState({ title, text, onAdd }: { title: string; text: string; onAdd: () => void }) {
  return <div className="empty-state"><div><ReceiptText size={24} /></div><strong>{title}</strong><span>{text}</span><button onClick={onAdd}><Plus size={16} /> Thêm giao dịch</button></div>
}

export default App
