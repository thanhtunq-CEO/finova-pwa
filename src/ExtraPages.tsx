import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeftRight,
  Camera,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Cake,
  Gift,
  MapPin,
  Moon,
  Music2,
  QrCode,
  RefreshCw,
  Sun,
  Volume2,
  X,
} from 'lucide-react'
import type { WeatherController } from './useWeather'
import type { FamilyBirthday } from './types'

function weatherLabel(code: number) {
  if (code === 0) return 'Trời quang'
  if (code <= 3) return 'Có mây'
  if (code <= 48) return 'Sương mù'
  if (code <= 57) return 'Mưa phùn'
  if (code <= 67) return 'Mưa'
  if (code <= 77) return 'Tuyết'
  if (code <= 82) return 'Mưa rào'
  if (code <= 86) return 'Mưa tuyết'
  return 'Dông'
}

function WeatherIcon({ code, size = 25 }: { code: number; size?: number }) {
  const Icon = code === 0 ? Sun
    : code <= 3 ? CloudSun
      : code <= 48 ? Cloud
        : code <= 57 ? CloudDrizzle
          : code <= 67 ? CloudRain
            : code <= 77 ? CloudSnow
              : code <= 82 ? CloudRain
                : code <= 86 ? CloudSnow : CloudLightning
  return <Icon size={size} />
}

function WeatherCard({ controller }: { controller: WeatherController }) {
  const { weather, loading, error, refresh } = controller
  return (
    <article className="panel extra-card weather-card">
      <div className="extra-card-heading">
        <div className="extra-icon weather-icon"><CloudSun size={21} /></div>
        <div><span>THỜI TIẾT HIỆN TẠI</span><h2>Thời tiết quanh bạn</h2></div>
        <button className="extra-icon-button" onClick={refresh} aria-label="Cập nhật thời tiết" disabled={loading}><RefreshCw size={17} className={loading ? 'spinning' : ''} /></button>
      </div>
      {weather ? (
        <div className="weather-result">
          <div className="weather-place"><MapPin size={15} />{weather.place}</div>
          <div className="weather-current"><WeatherIcon code={weather.code} size={39} /><strong>{Math.round(weather.temperature)}°</strong><span>{weatherLabel(weather.code)}</span></div>
          <div className="weather-meta"><span>Cảm giác như <strong>{Math.round(weather.apparentTemperature)}°C</strong></span><span>Độ ẩm <strong>{weather.humidity}%</strong></span></div>
        </div>
      ) : (
        <div className="weather-empty">
          <p>{loading ? 'Đang lấy vị trí và cập nhật thời tiết…' : error || 'Cho phép vị trí để xem thời tiết tại khu vực của bạn.'}</p>
          {!loading && <button className="secondary-button" onClick={refresh}><MapPin size={16} />Thử lại / cấp quyền vị trí</button>}
        </div>
      )}
      <small>Dữ liệu thời tiết miễn phí từ Open-Meteo. Vị trí chỉ dùng để lấy dự báo.</small>
    </article>
  )
}

const currencies = ['VND', 'USD', 'EUR', 'JPY', 'CNY', 'KRW', 'SGD', 'THB', 'GBP', 'AUD', 'CAD']

function CurrencyCard() {
  const [amount, setAmount] = useState('100000')
  const [from, setFrom] = useState('VND')
  const [to, setTo] = useState('USD')
  const [result, setResult] = useState<number | null>(null)
  const [rate, setRate] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const convert = async (event: FormEvent) => {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Nhập số tiền lớn hơn 0 để quy đổi.')
      return
    }
    if (from === to) {
      setRate(1)
      setResult(value)
      setError('')
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`https://open.er-api.com/v6/latest/${from}`)
      if (!response.ok) throw new Error('Không lấy được tỷ giá. Hãy thử lại sau.')
      const data = await response.json() as { result?: string; rates?: Record<string, number> }
      const exchangeRate = data.rates?.[to]
      if (data.result !== 'success' || !exchangeRate) throw new Error('Không có tỷ giá cho loại tiền đã chọn.')
      setRate(exchangeRate)
      setResult(value * exchangeRate)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể quy đổi tiền tệ.')
    } finally {
      setLoading(false)
    }
  }

  const swap = () => {
    setFrom(to)
    setTo(from)
    setResult(null)
    setRate(null)
  }

  return (
    <article className="panel extra-card">
      <div className="extra-card-heading"><div className="extra-icon currency-icon"><ArrowLeftRight size={21} /></div><div><span>QUY ĐỔI TỶ GIÁ</span><h2>Chuyển đổi tiền tệ</h2></div></div>
      <form className="currency-form" onSubmit={(event) => void convert(event)}>
        <label>Số tiền<input inputMode="decimal" type="number" min="0.01" step="any" value={amount} onChange={(event) => setAmount(event.target.value)} required /></label>
        <div className="currency-pair">
          <label>Từ<select value={from} onChange={(event) => { setFrom(event.target.value); setResult(null) }}>{currencies.map((currency) => <option key={currency}>{currency}</option>)}</select></label>
          <button type="button" className="swap-button" onClick={swap} aria-label="Đổi chiều quy đổi"><ArrowLeftRight size={18} /></button>
          <label>Sang<select value={to} onChange={(event) => { setTo(event.target.value); setResult(null) }}>{currencies.map((currency) => <option key={currency}>{currency}</option>)}</select></label>
        </div>
        <button className="primary-button" disabled={loading}>{loading ? 'Đang lấy tỷ giá…' : 'Quy đổi'}</button>
      </form>
      {error && <p className="extra-error" role="alert">{error}</p>}
      {result !== null && rate !== null && <div className="currency-result"><span>Kết quả tham khảo</span><strong>{new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(result)} {to}</strong><small>1 {from} = {new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 }).format(rate)} {to} · tỷ giá trực tuyến</small></div>}
      <small>Tỷ giá tham khảo, có thể khác mức phí và tỷ giá tại ngân hàng.</small>
    </article>
  )
}

function julianDay(day: number, month: number, year: number) {
  const a = Math.floor((14 - month) / 12)
  const y = year + 4800 - a
  const m = month + 12 * a - 3
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045
}

function newMoonDay(k: number, timezone: number) {
  const t = k / 1236.85
  const t2 = t * t
  const t3 = t2 * t
  const dr = Math.PI / 180
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3
  jd += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * dr)
  const m = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3
  const mPrime = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3
  const f = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3
  let correction = (0.1734 - 0.000393 * t) * Math.sin(m * dr) + 0.0021 * Math.sin(2 * m * dr)
  correction -= 0.4068 * Math.sin(mPrime * dr) + 0.0161 * Math.sin(2 * mPrime * dr)
  correction -= 0.0004 * Math.sin(3 * mPrime * dr)
  correction += 0.0104 * Math.sin(2 * f * dr) - 0.0051 * Math.sin((m + mPrime) * dr)
  correction -= 0.0074 * Math.sin((m - mPrime) * dr) + 0.0004 * Math.sin((2 * f + m) * dr)
  correction -= 0.0004 * Math.sin((2 * f - m) * dr) - 0.0006 * Math.sin((2 * f + mPrime) * dr)
  correction += 0.0010 * Math.sin((2 * f - mPrime) * dr) + 0.0005 * Math.sin((2 * mPrime + m) * dr)
  const deltaT = t < -11
    ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
    : -0.000278 + 0.000265 * t + 0.000262 * t2
  return Math.floor(jd + correction - deltaT + 0.5 + timezone / 24)
}

function sunLongitude(day: number, timezone: number) {
  const t = (day - 2451545.5 - timezone / 24) / 36525
  const t2 = t * t
  const dr = Math.PI / 180
  const m = 357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2
  const l0 = 280.46645 + 36000.76983 * t + 0.0003032 * t2
  const dl = (1.914600 - 0.004817 * t - 0.000014 * t2) * Math.sin(dr * m)
    + (0.019993 - 0.000101 * t) * Math.sin(2 * dr * m) + 0.000290 * Math.sin(3 * dr * m)
  let longitude = (l0 + dl) * dr
  longitude -= 2 * Math.PI * Math.floor(longitude / (2 * Math.PI))
  return Math.floor(longitude / Math.PI * 6)
}

function lunarMonth11(year: number, timezone: number) {
  const off = julianDay(31, 12, year) - 2415021
  const k = Math.floor(off / 29.530588853)
  let month = newMoonDay(k, timezone)
  if (sunLongitude(month, timezone) >= 9) month = newMoonDay(k - 1, timezone)
  return month
}

function leapMonthOffset(month11: number, timezone: number) {
  const k = Math.floor(0.5 + (month11 - 2415021.076998695) / 29.530588853)
  let last = 0
  let offset = 1
  let arc = sunLongitude(newMoonDay(k + offset, timezone), timezone)
  do {
    last = arc
    offset += 1
    arc = sunLongitude(newMoonDay(k + offset, timezone), timezone)
  } while (arc !== last && offset < 14)
  return offset - 1
}

function lunarDate(date: Date) {
  const timezone = 7
  const dayNumber = julianDay(date.getDate(), date.getMonth() + 1, date.getFullYear())
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853)
  let monthStart = newMoonDay(k + 1, timezone)
  if (monthStart > dayNumber) monthStart = newMoonDay(k, timezone)
  let a11 = lunarMonth11(date.getFullYear(), timezone)
  let b11 = a11
  let year = date.getFullYear()
  if (a11 >= monthStart) {
    a11 = lunarMonth11(year - 1, timezone)
  } else {
    b11 = lunarMonth11(year + 1, timezone)
    year += 1
  }
  const lunarDay = dayNumber - monthStart + 1
  const diff = Math.floor((monthStart - a11) / 29)
  let month = diff + 11
  let leap = false
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11, timezone)
    if (diff >= leapDiff) {
      month = diff + 10
      if (diff === leapDiff) leap = true
    }
  }
  if (month > 12) month -= 12
  if (month >= 11 && diff < 4) year -= 1
  return { day: lunarDay, month, leap, year }
}

function CalendarCard() {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [luckyMode, setLuckyMode] = useState(false)
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const [todayKey] = useState(() => new Date().toDateString())
  const gridStart = new Date(year, monthIndex, 1 - firstOffset)
  const cells = Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index))
  const shift = (amount: number) => setMonth(new Date(year, monthIndex + amount, 1))
  const selectedLunar = lunarDate(selectedDate)
  const canChi = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý']
  const chi = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi']
  const lunarYearName = `${canChi[selectedLunar.year % 10]} ${chi[selectedLunar.year % 12]}`
  const solarDayName = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(selectedDate)
  const lunarMonthName = `Tháng ${selectedLunar.month}${selectedLunar.leap ? ' nhuận' : ''}`
  const monthHeading = `THÁNG ${monthIndex + 1}, ${year}`
  const dayChiIndex = (Math.floor((julianDay(selectedDate.getDate(), selectedDate.getMonth() + 1, selectedDate.getFullYear()) - 8) % 12) + 12) % 12
  const monthChiIndex = (selectedLunar.month + 1) % 12
  const yearChiIndex = selectedLunar.year % 12

  return (
    <article className="panel extra-card calendar-card vietnam-calendar">
      <div className="extra-card-heading"><div className="extra-icon calendar-icon"><CalendarDays size={21} /></div><div><span>NGÀY DƯƠNG & ÂM LỊCH</span><h2>LỊCH VIỆT</h2></div></div>
      <div className="calendar-controls"><button type="button" onClick={() => shift(-1)} aria-label="Tháng trước"><ChevronLeft size={20} /></button><strong>{monthHeading}</strong><button type="button" onClick={() => shift(1)} aria-label="Tháng sau"><ChevronRight size={20} /></button></div>
      <div className="calendar-grid">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
        {cells.map((date, index) => {
          const lunar = date ? lunarDate(date) : null
          const outOfMonth = date.getMonth() !== monthIndex
          const isToday = date.toDateString() === todayKey
          const isSelected = date.toDateString() === selectedDate.toDateString()
          return (
            <button
              type="button"
              className={`calendar-day${outOfMonth ? ' out-month' : ''}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}${date.getDay() === 0 ? ' sunday' : ''}`}
              key={`${date.toISOString()}-${index}`}
              aria-label={`${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}, ngày âm ${lunar?.day} tháng ${lunar?.month}`}
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedDate(date)
                if (outOfMonth) setMonth(new Date(date.getFullYear(), date.getMonth(), 1))
              }}
            >
              <strong>{date.getDate()}</strong>
              <small>{lunar?.day === 1 ? `${lunar.month}/${lunar.year}` : lunar?.day}</small>
              {lunar?.day === 1 && <i className="lunar-dot green-dot" />}
            </button>
          )
        })}
      </div>
      <div className="calendar-selected">
        <div className="lunar-day-block"><span>{solarDayName}</span><strong>{selectedDate.getDate()}</strong><small>{new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(selectedDate)}</small><b>Dương lịch</b></div>
        <div className="lunar-info-block">
          <button className={luckyMode ? 'lucky-toggle active' : 'lucky-toggle'} type="button" onClick={() => setLuckyMode((value) => !value)}>Hoàng đạo</button>
          <strong>Ngày {selectedLunar.day} {lunarMonthName}</strong>
          <span>Năm {lunarYearName} Âm lịch</span>
          <small>Ngày {canChi[(selectedLunar.year + 5) % 10]} {chi[dayChiIndex]}, Tháng {canChi[(selectedLunar.year * 12 + selectedLunar.month + 3) % 10]} {chi[monthChiIndex]}, Năm {canChi[selectedLunar.year % 10]} {chi[yearChiIndex]}</small>
          {luckyMode && <p className="lucky-note">Thông tin tham khảo; lịch hoàng đạo có thể khác nhau theo nguồn và địa phương.</p>}
        </div>
      </div>
      <p className="calendar-note"><Moon size={14} /> Chọn một ngày để xem thông tin dương lịch và âm lịch.</p>
    </article>
  )
}

interface BarcodeDetectorInstance {
  detect(source: HTMLVideoElement | ImageBitmap): Promise<Array<{ rawValue: string }>>
}
interface BarcodeDetectorConstructor {
  new(options?: { formats: string[] }): BarcodeDetectorInstance
}
interface BarcodeWindow extends Window {
  BarcodeDetector?: BarcodeDetectorConstructor
}

function QrCard() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const frameRef = useRef<number | null>(null)
  const detectorRef = useRef<BarcodeDetectorInstance | null>(null)
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  const stop = () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setScanning(false)
  }

  const scanFrame = async () => {
    const video = videoRef.current
    const detector = detectorRef.current
    if (!video || !detector || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      frameRef.current = requestAnimationFrame(() => { void scanFrame() })
      return
    }
    try {
      const codes = await detector.detect(video)
      if (codes[0]?.rawValue) {
        setResult(codes[0].rawValue)
        stop()
        return
      }
    } catch {
      setError('Không đọc được hình ảnh từ camera. Hãy thử lại hoặc kiểm tra quyền camera.')
      stop()
      return
    }
    frameRef.current = requestAnimationFrame(() => { void scanFrame() })
  }

  const start = async () => {
    setError('')
    setResult('')
    const Detector = (window as BarcodeWindow).BarcodeDetector
    if (!Detector) {
      setError('Trình duyệt chưa hỗ trợ quét QR. Hãy thử Chrome hoặc Edge mới nhất.')
      return
    }
    try {
      detectorRef.current = new Detector({ formats: ['qr_code'] })
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      if (videoRef.current) {
        videoRef.current.srcObject = streamRef.current
        await videoRef.current.play()
        setScanning(true)
        frameRef.current = requestAnimationFrame(() => { void scanFrame() })
      }
    } catch (scanError) {
      stop()
      setError(scanError instanceof Error && scanError.name === 'NotAllowedError'
        ? 'Bạn chưa cấp quyền camera. Hãy bật quyền camera trong cài đặt trình duyệt.'
        : 'Không mở được camera. Hãy dùng ứng dụng qua HTTPS và thử lại.')
    }
  }

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  const resultUrl = (() => {
    try {
      const url = new URL(result)
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
    } catch {
      return null
    }
  })()

  return (
    <article className="panel extra-card qr-card">
      <div className="extra-card-heading"><div className="extra-icon qr-icon"><QrCode size={21} /></div><div><span>QUÉT MÃ QR</span><h2>Mở máy ảnh để quét</h2></div></div>
      <video className={scanning ? 'qr-video visible' : 'qr-video'} ref={videoRef} muted playsInline />
      {scanning
        ? <button className="secondary-button qr-action" onClick={stop}><X size={16} />Dừng quét</button>
        : <button className="primary-button qr-action" onClick={() => void start()}><Camera size={17} />Bắt đầu quét</button>}
      {error && <p className="extra-error" role="alert">{error}</p>}
      {result && <div className="qr-result"><strong>Kết quả quét</strong><p>{result}</p>{resultUrl && <a href={resultUrl} target="_blank" rel="noreferrer">Mở liên kết (hãy kiểm tra trước)</a>}</div>}
      <small>Camera chỉ bật khi bạn nhấn nút. Kiểm tra nội dung QR trước khi mở liên kết.</small>
    </article>
  )
}

async function playChime(customRingtone?: string) {
  if (customRingtone) {
    const audio = new Audio(customRingtone)
    audio.volume = 1
    await audio.play()
    return
  }
  const AudioContextType = window.AudioContext
  if (!AudioContextType) throw new Error('Thiết bị không hỗ trợ âm thanh thông báo.')
  const context = new AudioContextType()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = 880
  gain.gain.setValueAtTime(0.0001, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.42)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + 0.44)
  await new Promise<void>((resolve) => oscillator.addEventListener('ended', () => resolve(), { once: true }))
  await context.close()
}

function daysUntilBirthday(birthDate: string, today = new Date()) {
  const [, month, day] = birthDate.split('-').map(Number)
  if (!month || !day) return 999
  const current = new Date(today.getFullYear(), month - 1, day)
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (current < now) current.setFullYear(today.getFullYear() + 1)
  return Math.round((current.getTime() - now.getTime()) / 86400000)
}

function BirthdayCard({
  birthdays,
  onSave,
  onDelete,
}: {
  birthdays: FamilyBirthday[]
  onSave: (birthday: FamilyBirthday) => void
  onDelete: (id: string) => void
}) {
  const [name, setName] = useState('')
  const [relationship, setRelationship] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [remindDays, setRemindDays] = useState('7')
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState('')
  const [birthdayAlertEnabled, setBirthdayAlertEnabled] = useState(false)
  const [birthdayMessage, setBirthdayMessage] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !birthDate) return
    onSave({
      id: editingId || `birthday-${Date.now()}`,
      name: name.trim(),
      relationship: relationship.trim(),
      birthDate,
      remindDays: Math.max(0, Math.min(365, Number(remindDays) || 0)),
      note: note.trim(),
    })
    setName('')
    setRelationship('')
    setBirthDate('')
    setRemindDays('7')
    setNote('')
    setEditingId('')
  }

  const sorted = [...birthdays].sort((a, b) => daysUntilBirthday(a.birthDate) - daysUntilBirthday(b.birthDate))

  useEffect(() => {
    if (!birthdayAlertEnabled) return
    const check = () => {
      const upcoming = sorted.filter((birthday) => {
        const remaining = daysUntilBirthday(birthday.birthDate)
        return remaining >= 0 && remaining <= birthday.remindDays
      })
      if (!upcoming.length) return
      const key = `finova-birthday-${new Date().toDateString()}-${upcoming.map((item) => item.id).join(',')}`
      try {
        if (sessionStorage.getItem('finova-birthday-last') === key) return
        sessionStorage.setItem('finova-birthday-last', key)
      } catch {
        return
      }
      const text = upcoming.map((item) => {
        const remaining = daysUntilBirthday(item.birthDate)
        return `${item.name}: ${remaining === 0 ? 'sinh nhật hôm nay' : `còn ${remaining} ngày`}`
      }).join('\n')
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Nhắc sinh nhật gia đình', { body: text })
      }
      let ringtone = ''
      try { ringtone = localStorage.getItem('finova-ringtone') || '' } catch { ringtone = '' }
      void playChime(ringtone).catch(() => undefined)
    }
    check()
    const timer = window.setInterval(check, 60 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [birthdayAlertEnabled, sorted])

  const enableBirthdayAlerts = async () => {
    if (!('Notification' in window)) {
      setBirthdayMessage('Trình duyệt này không hỗ trợ thông báo.')
      return
    }
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      setBirthdayMessage('Hãy cấp quyền thông báo trong trình duyệt để nhận nhắc sinh nhật.')
      return
    }
    setBirthdayAlertEnabled(true)
    setBirthdayMessage('Đã bật nhắc sinh nhật khi ứng dụng đang mở.')
  }

  return (
    <article className="panel extra-card birthday-card" id="family-birthdays">
      <div className="extra-card-heading"><div className="extra-icon birthday-icon"><Cake size={21} /></div><div><span>NHẮC NGÀY QUAN TRỌNG</span><h2>Sinh nhật gia đình</h2></div></div>
      <div className="birthday-alert-actions">
        <button type="button" className={birthdayAlertEnabled ? 'secondary-button' : 'primary-button'} onClick={() => birthdayAlertEnabled ? setBirthdayAlertEnabled(false) : void enableBirthdayAlerts()}>{birthdayAlertEnabled ? 'Tắt thông báo sinh nhật' : 'Cấp quyền & bật nhắc sinh nhật'}</button>
        {birthdayMessage && <small>{birthdayMessage}</small>}
      </div>
      <form className="birthday-form" onSubmit={submit}>
        <label>Tên người<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ví dụ: Mẹ, Bố, anh Nam" required /></label>
        <label>Mối quan hệ<input value={relationship} onChange={(event) => setRelationship(event.target.value)} placeholder="Bố, mẹ, con, anh..." /></label>
        <label>Ngày sinh<input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} required /></label>
        <label>Nhắc trước (ngày)<input type="number" min="0" max="365" value={remindDays} onChange={(event) => setRemindDays(event.target.value)} /></label>
        <label>Ghi chú<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Quà, món ăn, địa điểm..." /></label>
        <button className="primary-button" type="submit">{editingId ? 'Cập nhật sinh nhật' : 'Lưu sinh nhật'}</button>
      </form>
      <div className="birthday-list">
        {sorted.map((birthday) => {
          const remaining = daysUntilBirthday(birthday.birthDate)
          const [year, month, day] = birthday.birthDate.split('-')
          const status = remaining === 0 ? 'Sinh nhật hôm nay'
            : remaining <= birthday.remindDays ? `Còn ${remaining} ngày`
              : `Ngày sinh: ${day}/${month}/${year}`
          return (
            <div className="birthday-row" key={birthday.id}>
              <div className="birthday-icon"><Gift size={16} /></div>
              <div><strong>{birthday.name}</strong><span>{birthday.relationship || 'Gia đình'} · {status}</span>{birthday.note && <small>{birthday.note}</small>}</div>
              <div className="row-actions">
                <button type="button" onClick={() => {
                  setEditingId(birthday.id)
                  setName(birthday.name)
                  setRelationship(birthday.relationship)
                  setBirthDate(birthday.birthDate)
                  setRemindDays(String(birthday.remindDays))
                  setNote(birthday.note)
                }} aria-label={`Sửa sinh nhật ${birthday.name}`}>Sửa</button>
                <button type="button" onClick={() => onDelete(birthday.id)} aria-label={`Xóa sinh nhật ${birthday.name}`}>Xóa</button>
              </div>
            </div>
          )
        })}
        {!birthdays.length && <div className="small-empty">Chưa có sinh nhật gia đình</div>}
      </div>
    </article>
  )
}

function ReminderCard() {
  const [time, setTime] = useState('08:00')
  const [enabled, setEnabled] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [ringtoneName, setRingtoneName] = useState(() => {
    try { return localStorage.getItem('finova-ringtone-name') || '' } catch { return '' }
  })
  const [ringtoneData, setRingtoneData] = useState(() => {
    try { return localStorage.getItem('finova-ringtone') || '' } catch { return '' }
  })

  const chooseRingtone = (file: File) => {
    setError('')
    if (!file.type.startsWith('audio/')) {
      setError('Hãy chọn file âm thanh MP3, WAV, M4A hoặc OGG.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Nhạc chuông cần nhỏ hơn 2 MB để lưu trên thiết bị.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const data = String(reader.result)
      try {
        localStorage.setItem('finova-ringtone', data)
        localStorage.setItem('finova-ringtone-name', file.name)
        setRingtoneData(data)
        setRingtoneName(file.name)
        setMessage('Đã lưu nhạc chuông trên thiết bị.')
      } catch {
        setError('Trình duyệt không đủ dung lượng để lưu file âm thanh này.')
      }
    }
    reader.readAsDataURL(file)
  }

  const enable = async () => {
    setError('')
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        const permission = await Notification.requestPermission()
        if (permission === 'denied') {
          setError('Thông báo đang bị chặn. Bạn vẫn có thể dùng âm báo khi trang Tiện ích đang mở.')
        }
      } catch {
        setError('Không thể xin quyền thông báo. Âm báo vẫn có thể dùng khi trang Tiện ích đang mở.')
      }
    }
    setEnabled(true)
    setMessage('Nhắc nhở chỉ hoạt động khi trang Tiện ích còn mở.')
  }

  useEffect(() => {
    if (!enabled) return
    const check = () => {
      const now = new Date()
      const key = `${now.toDateString()}-${time}`
      if (`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` !== time) return
      try {
        if (sessionStorage.getItem('finova-reminder-last') === key) return
        sessionStorage.setItem('finova-reminder-last', key)
      } catch {
        setError('Trình duyệt không cho lưu trạng thái nhắc giờ trong phiên này.')
        return
      }
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('ThanhtunqCEO nhắc bạn', { body: 'Đã đến giờ xem lại kế hoạch hôm nay.' })
      }
      void playChime(ringtoneData).catch((playError: unknown) => setError(playError instanceof Error ? playError.message : 'Không phát được âm báo.'))
    }
    const timer = window.setInterval(check, 15000)
    return () => window.clearInterval(timer)
  }, [enabled, time, ringtoneData])

  const test = () => {
    setError('')
    void playChime(ringtoneData).then(() => setMessage(ringtoneName ? `Đã phát: ${ringtoneName}` : 'Âm báo mặc định đã phát.')).catch((playError: unknown) => setError(playError instanceof Error ? playError.message : 'Không phát được âm báo.'))
  }

  return (
    <article className="panel extra-card reminder-card">
      <div className="extra-card-heading"><div className="extra-icon reminder-icon"><Music2 size={21} /></div><div><span>NHẮC NHỞ CÁ NHÂN</span><h2>Âm báo & thông báo</h2></div></div>
      <label className="reminder-time">Giờ nhắc mỗi ngày<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
      <label className="ringtone-picker">Nhạc chuông trong thiết bị
        <input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" onChange={(event) => { const file = event.target.files?.[0]; if (file) chooseRingtone(file); event.target.value = '' }} />
      </label>
      {ringtoneName && <small className="ringtone-name">Đang dùng: {ringtoneName}</small>}
      <div className="reminder-actions"><button className={enabled ? 'secondary-button' : 'primary-button'} onClick={() => enabled ? setEnabled(false) : void enable()}>{enabled ? 'Tắt nhắc nhở' : 'Bật nhắc nhở'}</button><button className="secondary-button" onClick={test}><Volume2 size={16} />Thử âm báo</button></div>
      {message && <p className="extra-success">{message}</p>}
      {error && <p className="extra-error" role="alert">{error}</p>}
      <small>Nhắc giờ và chuông chỉ hoạt động khi ứng dụng đang mở. Trình duyệt không cho PWA ghi file thành chuông hệ thống; bạn có thể chọn file âm thanh đã tải trong thiết bị.</small>
    </article>
  )
}

export function UtilitiesPage({
  weather,
  birthdays,
  onBirthdaySave,
  onBirthdayDelete,
  focusBirthdays,
  onBirthdayFocusHandled,
}: {
  weather: WeatherController
  birthdays: FamilyBirthday[]
  onBirthdaySave: (birthday: FamilyBirthday) => void
  onBirthdayDelete: (id: string) => void
  focusBirthdays: boolean
  onBirthdayFocusHandled: () => void
}) {
  useEffect(() => {
    if (!focusBirthdays) return
    const frame = requestAnimationFrame(() => {
      document.getElementById('family-birthdays')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      onBirthdayFocusHandled()
    })
    return () => cancelAnimationFrame(frame)
  }, [focusBirthdays, onBirthdayFocusHandled])

  return (
    <div className="content extra-page">
      <div className="page-heading"><div><p>CÔNG CỤ HẰNG NGÀY</p><h1>Tiện ích</h1><span className="page-subtitle">Lịch, tỷ giá, thời tiết, QR và nhắc nhở ở cùng một nơi.</span></div></div>
      <div className="extra-grid">
        <WeatherCard controller={weather} />
        <CalendarCard />
        <CurrencyCard />
        <QrCard />
        <ReminderCard />
        <BirthdayCard birthdays={birthdays} onSave={onBirthdaySave} onDelete={onBirthdayDelete} />
      </div>
    </div>
  )
}

const questions = [
  { question: 'Một năm thường có bao nhiêu tháng?', options: ['10 tháng', '12 tháng', '14 tháng'], answer: 1 },
  { question: 'Hành tinh nào được gọi là Hành tinh Đỏ?', options: ['Sao Hỏa', 'Sao Kim', 'Sao Thổ'], answer: 0 },
  { question: 'Một tuần có bao nhiêu ngày?', options: ['5 ngày', '6 ngày', '7 ngày'], answer: 2 },
  { question: 'Thủ đô của Việt Nam là thành phố nào?', options: ['Huế', 'Hà Nội', 'Đà Nẵng'], answer: 1 },
  { question: 'Nước đóng băng ở khoảng bao nhiêu độ C?', options: ['0°C', '50°C', '100°C'], answer: 0 },
]

const quotes = [
  'Hành trình ngàn dặm bắt đầu từ một bước chân.',
  'Kiên trì mỗi ngày sẽ tạo nên những thay đổi lớn.',
  'Hãy tập trung vào điều bạn có thể làm tốt hôm nay.',
  'Thành công là đi từ thất bại này đến thất bại khác mà không mất đi nhiệt huyết.',
  'Một lời tử tế có thể làm sáng cả ngày của ai đó.',
]

const poemLines = [
  ['Nắng lên nhẹ bước chân vui', 'Gom từng hy vọng, vun bồi ngày mai'],
  ['Dẫu đường xa vẫn miệt mài', 'Tâm an, chí vững, ngày mai rạng ngời'],
  ['Một ngày gieo chút yêu thương', 'Mai sau hoa nở trên đường ta đi'],
  ['Mây trôi qua phía chân trời', 'Giữ lòng bình thản, nụ cười nở hoa'],
]

export function GamesPage() {
  const [questionIndex, setQuestionIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [topic, setTopic] = useState('')
  const [poem, setPoem] = useState<string[]>([])
  const [quoteIndex, setQuoteIndex] = useState(() => Math.floor(Math.random() * quotes.length))
  const question = questions[questionIndex]

  const answer = (index: number) => {
    if (selected !== null) return
    setSelected(index)
    if (index === question.answer) setScore((value) => value + 1)
  }

  const nextQuestion = () => {
    setQuestionIndex((value) => (value + 1) % questions.length)
    setSelected(null)
  }

  const createPoem = (event: FormEvent) => {
    event.preventDefault()
    const lines = poemLines[Math.floor(Math.random() * poemLines.length)]
    setPoem([`${topic.trim() || 'Niềm vui'} — một điều dịu dàng`, ...lines, 'Bình yên bắt đầu từ đây.'])
  }

  return (
    <div className="content extra-page">
      <div className="page-heading"><div><p>GIẢI TRÍ & CẢM HỨNG</p><h1>Trò chơi & thư giãn</h1><span className="page-subtitle">Thử một câu đố nhanh, viết vài dòng thơ hoặc đọc châm ngôn hôm nay.</span></div></div>
      <div className="extra-grid games-grid">
        <article className="panel extra-card quiz-card">
          <div className="extra-card-heading"><div className="extra-icon quiz-icon"><span>?</span></div><div><span>ĐỐ VUI NHANH</span><h2>Câu {questionIndex + 1} / {questions.length}</h2></div><span className="quiz-score">Điểm: {score}</span></div>
          <p className="quiz-question">{question.question}</p>
          <div className="quiz-options">{question.options.map((option, index) => <button key={option} className={selected === index ? (index === question.answer ? 'correct' : 'incorrect') : selected !== null && index === question.answer ? 'correct' : ''} disabled={selected !== null} onClick={() => answer(index)}>{option}</button>)}</div>
          {selected !== null && <div className={selected === question.answer ? 'quiz-feedback correct-text' : 'quiz-feedback'}>{selected === question.answer ? 'Chính xác! Làm tốt lắm.' : `Đáp án đúng: ${question.options[question.answer]}.`}</div>}
          <button className="primary-button game-next" onClick={nextQuestion}>{selected === null ? 'Bỏ qua câu này' : 'Câu tiếp theo'}</button>
          <small>Chọn một đáp án để xem kết quả; điểm được tính trong phiên chơi này.</small>
        </article>
        <article className="panel extra-card quote-card">
          <div className="extra-card-heading"><div className="extra-icon quote-icon"><Sun size={21} /></div><div><span>MỖI NGÀY MỘT CÂU</span><h2>Châm ngôn đời sống</h2></div></div>
          <blockquote>“{quotes[quoteIndex]}”</blockquote>
          <button className="secondary-button" onClick={() => setQuoteIndex((value) => (value + 1) % quotes.length)}><RefreshCw size={16} />Câu khác</button>
        </article>
        <article className="panel extra-card poem-card">
          <div className="extra-card-heading"><div className="extra-icon poem-icon"><span>文</span></div><div><span>GÓC SÁNG TẠO</span><h2>Làm thơ theo chủ đề</h2></div></div>
          <form onSubmit={createPoem} className="poem-form"><label>Chủ đề bạn thích<input value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={40} placeholder="Ví dụ: gia đình, mùa hè, hy vọng" /></label><button className="primary-button">Gợi ý bài thơ</button></form>
          {poem.length > 0 && <div className="poem-result" aria-live="polite">{poem.map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}</div>}
          <small>Thơ được ghép từ mẫu có sẵn trên thiết bị, không gửi chủ đề của bạn đi đâu.</small>
        </article>
      </div>
    </div>
  )
}

export function WeatherBadge({ controller }: { controller: WeatherController }) {
  const { weather, loading, error } = controller
  if (weather) return <div className="weather-badge" title={`${weather.place} · ${weatherLabel(weather.code)}`}><WeatherIcon code={weather.code} size={17} /><strong>{Math.round(weather.temperature)}°</strong><span>{weather.place}</span></div>
  if (loading) return <div className="weather-badge muted-weather"><CloudSun size={16} /><span>Đang tải thời tiết</span></div>
  if (error) return <div className="weather-badge muted-weather" title={error}><CloudSun size={16} /><span>Thời tiết · Tiện ích</span></div>
  return null
}

export function ClockBadge({ now }: { now: Date }) {
  return <div className="clock-badge"><span>Giờ hiện tại</span><strong>{new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now)}</strong></div>
}
