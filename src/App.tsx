import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  Building2,
  Copy,
  Download,
  Landmark,
  MessageCircle,
  Percent,
  Printer,
  RefreshCcw,
  Settings2,
  TrendingDown,
  WalletCards,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import './App.css'

type Employment = 'Salaried' | 'Self Employed'
type RateType = 'Fixed' | 'Floating'

type Bank = {
  name: string
  baseRate: number
  processingFee: number
  maxTenure: number
  ltv: number
  foir: number
  rateType: RateType
}

const initialBanks: Bank[] = [
  { name: 'SBI', baseRate: 8.50, processingFee: 0.35, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'HDFC Bank', baseRate: 8.75, processingFee: 0.50, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'ICICI Bank', baseRate: 8.75, processingFee: 0.50, maxTenure: 30, ltv: 90, foir: 55, rateType: 'Floating' },
  { name: 'Axis Bank', baseRate: 8.75, processingFee: 0.50, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'Bank of Baroda', baseRate: 8.40, processingFee: 0.25, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'PNB', baseRate: 8.50, processingFee: 0.35, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'Canara Bank', baseRate: 8.40, processingFee: 0.25, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'Union Bank', baseRate: 8.50, processingFee: 0.25, maxTenure: 30, ltv: 90, foir: 50, rateType: 'Floating' },
  { name: 'LIC Housing Finance', baseRate: 8.65, processingFee: 0.50, maxTenure: 30, ltv: 80, foir: 55, rateType: 'Floating' },
  { name: 'Other Banks / NBFCs', baseRate: 9.25, processingFee: 1.00, maxTenure: 25, ltv: 80, foir: 45, rateType: 'Floating' },
]

const cibilSlabs = [
  { label: '800+', min: 800, adjustment: -0.25 },
  { label: '750–799', min: 750, adjustment: 0 },
  { label: '700–749', min: 700, adjustment: 0.25 },
  { label: '650–699', min: 650, adjustment: 0.75 },
  { label: 'Below 650', min: 0, adjustment: 1.50 },
]

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.max(0, value))

const compactMoney = (value: number) => {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)} L`
  return money(value)
}

function emi(principal: number, annualRate: number, years: number) {
  if (principal <= 0 || years <= 0) return 0
  const monthlyRate = annualRate / 12 / 100
  const months = years * 12
  if (monthlyRate === 0) return principal / months
  return principal * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1)
}

function App() {
  const [customerName, setCustomerName] = useState('')
  const [cibil, setCibil] = useState<number | ''>('')
  const [income, setIncome] = useState<number | ''>('')
  const [employment, setEmployment] = useState<Employment | ''>('')
  const [existingEmi, setExistingEmi] = useState<number | ''>('')
  const [age, setAge] = useState<number | ''>('')
  const [loanAmount, setLoanAmount] = useState<number | ''>('')
  const [propertyValue, setPropertyValue] = useState<number | ''>('')
  const [downPayment, setDownPayment] = useState<number | ''>('')
  const [tenure, setTenure] = useState<number | ''>('')
  const [roiOverride, setRoiOverride] = useState<number | ''>('')
  const [ltvOverride, setLtvOverride] = useState<number | ''>('')
  const [foirOverride, setFoirOverride] = useState<number | ''>('')
  const [propertyLocation, setPropertyLocation] = useState('')
  const [loanType, setLoanType] = useState('')
  const [banks, setBanks] = useState(initialBanks)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [scheduleView, setScheduleView] = useState<'monthly' | 'yearly'>('monthly')
  const [copyLabel, setCopyLabel] = useState('Copy Summary')
  const [schedulePage, setSchedulePage] = useState(0)
  const [hasLoadedSavedData, setHasLoadedSavedData] = useState(false)

  const numericCibil = cibil === '' ? 0 : cibil
  const numericIncome = income === '' ? 0 : income
  const numericExistingEmi = existingEmi === '' ? 0 : existingEmi
  const numericAge = age === '' ? 0 : age
  const numericLoanAmount = loanAmount === '' ? 0 : loanAmount
  const numericPropertyValue = propertyValue === '' ? 0 : propertyValue
  const numericTenure = tenure === '' ? 0 : tenure
  const numericLtvOverride = ltvOverride === '' ? 0 : ltvOverride
  const numericFoirOverride = foirOverride === '' ? 0 : foirOverride

  useEffect(() => {
    try {
      const saved = localStorage.getItem('homeloan-pro-draft')
      if (saved) {
        const draft = JSON.parse(saved) as Record<string, unknown>
        if ('customerName' in draft) setCustomerName(String(draft.customerName ?? ''))
        if ('cibil' in draft) setCibil(draft.cibil === '' || draft.cibil === null ? '' : Number(draft.cibil))
        if ('income' in draft) setIncome(draft.income === '' || draft.income === null ? '' : Number(draft.income))
        if ('employment' in draft) setEmployment(draft.employment === 'Salaried' || draft.employment === 'Self Employed' ? draft.employment : '')
        if ('existingEmi' in draft) setExistingEmi(draft.existingEmi === '' || draft.existingEmi === null ? '' : Number(draft.existingEmi))
        if ('age' in draft) setAge(draft.age === '' || draft.age === null ? '' : Number(draft.age))
        if ('loanAmount' in draft) setLoanAmount(draft.loanAmount === '' || draft.loanAmount === null ? '' : Number(draft.loanAmount))
        if ('propertyValue' in draft) setPropertyValue(draft.propertyValue === '' || draft.propertyValue === null ? '' : Number(draft.propertyValue))
        if ('downPayment' in draft) setDownPayment(draft.downPayment === '' || draft.downPayment === null ? '' : Number(draft.downPayment))
        if ('tenure' in draft) setTenure(draft.tenure === '' || draft.tenure === null ? '' : Number(draft.tenure))
        if ('roiOverride' in draft) setRoiOverride(draft.roiOverride === '' || draft.roiOverride === null ? '' : Number(draft.roiOverride))
        if ('ltvOverride' in draft) setLtvOverride(draft.ltvOverride === '' || draft.ltvOverride === null ? '' : Number(draft.ltvOverride))
        if ('foirOverride' in draft) setFoirOverride(draft.foirOverride === '' || draft.foirOverride === null ? '' : Number(draft.foirOverride))
        if ('propertyLocation' in draft) setPropertyLocation(String(draft.propertyLocation ?? ''))
        if ('loanType' in draft) setLoanType(String(draft.loanType ?? ''))
        if (Array.isArray(draft.banks)) setBanks(draft.banks as Bank[])
      }
    } finally {
      setHasLoadedSavedData(true)
    }
  }, [])

  useEffect(() => {
    if (!hasLoadedSavedData) return
    localStorage.setItem('homeloan-pro-draft', JSON.stringify({
      customerName, cibil, income, employment, existingEmi, age, loanAmount,
      propertyValue, downPayment, tenure, roiOverride, ltvOverride, foirOverride,
      propertyLocation, loanType, banks,
    }))
  }, [customerName, cibil, income, employment, existingEmi, age, loanAmount, propertyValue,
    downPayment, tenure, roiOverride, ltvOverride, foirOverride, propertyLocation, loanType,
    banks, hasLoadedSavedData])

  useEffect(() => {
    setSchedulePage(0)
  }, [numericTenure, numericLoanAmount])

  const cibilAdjustment = useMemo(() => {
    if (numericCibil === 0) return 0
    if (numericCibil >= 800) return -0.25
    if (numericCibil >= 750) return 0
    if (numericCibil >= 700) return 0.25
    if (numericCibil >= 650) return 0.75
    return 1.5
  }, [numericCibil])

  const bankResults = useMemo(() => banks.map((bank) => {
    const employmentAdjustment = employment === 'Self Employed' ? 0.25 : 0
    const ageAdjustment = numericAge >= 60 ? 0.25 : 0
    const roi = roiOverride !== '' && roiOverride > 0
      ? roiOverride
      : bank.baseRate + cibilAdjustment + employmentAdjustment + ageAdjustment
    const ageLimitedTenure = numericAge > 0 ? Math.max(0, 75 - numericAge) : bank.maxTenure
    const effectiveMaxTenure = Math.min(bank.maxTenure, ageLimitedTenure)
    const effectiveTenure = Math.min(numericTenure, effectiveMaxTenure)
    const monthlyEmi = emi(numericLoanAmount, roi, effectiveTenure)
    const months = effectiveTenure * 12
    const totalRepayment = monthlyEmi * months
    const totalInterest = Math.max(0, totalRepayment - numericLoanAmount)
    const processingFeeAmount = numericLoanAmount * bank.processingFee / 100
    const effectiveLtv = numericLtvOverride > 0 ? numericLtvOverride : bank.ltv
    const effectiveFoir = numericFoirOverride > 0 ? numericFoirOverride : bank.foir
    const ltvAmount = numericPropertyValue * effectiveLtv / 100
    const foirLimit = numericIncome * effectiveFoir / 100
    const availableEmi = Math.max(0, foirLimit - numericExistingEmi)
    const affordabilityLoan = availableEmi > 0 && months > 0
      ? roi === 0
        ? availableEmi * months
        : (availableEmi * (Math.pow(1 + roi / 1200, months) - 1)) / ((roi / 1200) * Math.pow(1 + roi / 1200, months))
      : 0
    const eligible = Math.max(0, Math.min(ltvAmount, affordabilityLoan, numericLoanAmount))
    return { ...bank, roi, effectiveLtv, effectiveFoir, effectiveMaxTenure, monthlyEmi, totalInterest, totalRepayment, processingFeeAmount, eligible }
  }), [banks, cibilAdjustment, employment, numericAge, numericLoanAmount, numericTenure, numericPropertyValue, numericIncome, numericExistingEmi, roiOverride, numericLtvOverride, numericFoirOverride])

  const bestBank = useMemo(() => [...bankResults].sort((a, b) => {
    const aScore = a.eligible >= numericLoanAmount ? 0 : -1
    const bScore = b.eligible >= numericLoanAmount ? 0 : -1
    if (aScore !== bScore) return bScore - aScore
    return (a.monthlyEmi + a.processingFeeAmount / Math.max(1, numericTenure)) - (b.monthlyEmi + b.processingFeeAmount / Math.max(1, numericTenure))
  })[0], [bankResults, numericLoanAmount, numericTenure])

  const mainRoi = roiOverride !== '' && roiOverride > 0 ? roiOverride : (bestBank?.roi || 0)
  const currentEmi = emi(numericLoanAmount, mainRoi, numericTenure)
  const months = numericTenure * 12
  const totalRepayment = currentEmi * months
  const totalInterest = Math.max(0, totalRepayment - numericLoanAmount)
  const processingFee = bestBank?.processingFeeAmount || 0
  const foir = numericIncome > 0 ? ((numericExistingEmi + currentEmi) / numericIncome) * 100 : 0
  const foirLimit = bestBank?.effectiveFoir || bestBank?.foir || 50
  const requiredIncome = (numericExistingEmi + currentEmi) / (foirLimit / 100)
  const ltvAmount = numericPropertyValue * (bestBank?.effectiveLtv || bestBank?.ltv || 90) / 100
  const maxLoanEligibility = Math.max(0, ltvAmount)
  const customerLtv = numericPropertyValue > 0 ? (numericLoanAmount / numericPropertyValue) * 100 : 0
  const bankFoirLimitAmount = numericIncome * (foirLimit / 100)
  const foirHeadroom = Math.max(0, bankFoirLimitAmount - numericExistingEmi - currentEmi)
  const downPaymentPercent = numericPropertyValue > 0 ? (downPayment === '' ? 0 : downPayment) / numericPropertyValue * 100 : 0
  const totalLoanCost = numericLoanAmount + totalInterest + processingFee

  const validationWarnings = useMemo(() => {
    const warnings: string[] = []
    if (numericCibil > 0 && (numericCibil < 300 || numericCibil > 900)) warnings.push('CIBIL score should be between 300 and 900.')
    if (numericAge > 0 && (numericAge < 18 || numericAge > 75)) warnings.push('Customer age should be between 18 and 75.')
    if (numericTenure > 0 && numericAge > 0 && numericAge + numericTenure > 75) warnings.push('Age plus tenure exceeds 75; eligible tenure may be reduced.')
    if (numericPropertyValue > 0 && numericLoanAmount > numericPropertyValue) warnings.push('Loan amount cannot exceed property value.')
    if (numericPropertyValue > 0 && downPayment !== '' && downPayment > numericPropertyValue) warnings.push('Down payment cannot exceed property value.')
    if (numericLoanAmount === 0) warnings.push('Enter the required loan amount.')
    if (numericPropertyValue === 0) warnings.push('Enter the property value.')
    if (numericIncome === 0) warnings.push('Enter the monthly net income.')
    if (numericTenure === 0) warnings.push('Enter a loan tenure.')
    if (numericCibil === 0) warnings.push('Enter CIBIL score for a CIBIL-adjusted ROI.')
    return warnings
  }, [numericCibil, numericAge, numericTenure, numericLoanAmount, numericPropertyValue, numericIncome, downPayment])

  const tenureRows = useMemo(() => [5, 10, 15, 20, 25, 30].map((years) => {
    const rowEmi = emi(numericLoanAmount, mainRoi, years)
    const repayment = rowEmi * years * 12
    return { years, emi: rowEmi, interest: Math.max(0, repayment - numericLoanAmount), repayment, difference: repayment - (numericTenure === years ? repayment : 0) }
  }), [numericLoanAmount, mainRoi, numericTenure])

  const amortization = useMemo(() => {
    const schedule = []
    let balance = numericLoanAmount
    const monthlyRate = mainRoi / 12 / 100
    for (let month = 1; month <= numericTenure * 12; month++) {
      const interest = balance * monthlyRate
      const principal = Math.min(balance, currentEmi - interest)
      const opening = balance
      balance = Math.max(0, balance - principal)
      schedule.push({ month, opening, emi: currentEmi, principal, interest, closing: balance })
    }
    return schedule
  }, [numericLoanAmount, mainRoi, numericTenure, currentEmi])

  const yearlySchedule = useMemo(() => {
    return amortization.reduce<Array<{ year: number; opening: number; emi: number; principal: number; interest: number; closing: number }>>((rows, row) => {
      const yearIndex = Math.ceil(row.month / 12)
      const existing = rows.find((item) => item.year === yearIndex)
      if (existing) {
        existing.emi += row.emi
        existing.principal += row.principal
        existing.interest += row.interest
        existing.closing = row.closing
      } else {
        rows.push({ year: yearIndex, opening: row.opening, emi: row.emi, principal: row.principal, interest: row.interest, closing: row.closing })
      }
      return rows
    }, [])
  }, [amortization])

  const chartData = tenureRows.map((row) => ({ name: `${row.years}Y`, emi: Math.round(row.emi), interest: Math.round(row.interest) }))

  const updateBank = (index: number, field: keyof Bank, value: string | number) => {
    setBanks((current) => current.map((bank, i) => i === index ? { ...bank, [field]: typeof value === 'number' ? value : value } as Bank : bank))
  }

  const reset = () => {
    setCustomerName('')
    setCibil('')
    setIncome('')
    setEmployment('')
    setExistingEmi('')
    setAge('')
    setLoanAmount('')
    setPropertyValue('')
    setDownPayment('')
    setTenure('')
    setRoiOverride('')
    setLtvOverride('')
    setFoirOverride('')
    setPropertyLocation('')
    setLoanType('')
    setSchedulePage(0)
    localStorage.removeItem('homeloan-pro-draft')
  }

  const buildSummary = () => `*Home Loan Summary${customerName ? ` — ${customerName}` : ''}*

*CIBIL:* ${cibil || 'Not provided'}
*Loan Amount:* ${money(numericLoanAmount)}
*Property Value:* ${money(numericPropertyValue)}
*Tenure:* ${numericTenure || 'Not provided'} years
*Indicative ROI:* ${mainRoi.toFixed(2)}%
*Monthly EMI:* ${money(currentEmi)}
*Loan Eligibility:* ${money(bestBank?.eligible || 0)}
*Customer LTV:* ${customerLtv.toFixed(1)}%
*FOIR:* ${foir.toFixed(1)}%
*Total Interest:* ${money(totalInterest)}
*Total Repayment:* ${money(totalRepayment)}
*Processing Fee:* ${money(processingFee)}
*Best Suitable Bank:* ${bestBank?.name || 'N/A'}

*Indicative quotation — subject to bank verification.*`

  const copySummary = async () => {
    const summary = buildSummary()
    await navigator.clipboard.writeText(summary)
    setCopyLabel('Copied!')
    window.setTimeout(() => setCopyLabel('Copy Summary'), 1600)
  }

  const createPdfDoc = () => {
    const doc = new jsPDF()
    doc.setProperties({
      title: `Home Loan Quotation - ${customerName || 'Customer'}`,
      subject: 'Indicative home loan calculation',
      author: 'Loan Calculator',
    })
    doc.setFillColor(11, 31, 58)
    doc.rect(0, 0, 210, 38, 'F')
    doc.setFillColor(22, 125, 115)
    doc.rect(0, 38, 210, 3, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(20)
    doc.text('HOME LOAN QUOTATION', 14, 17)
    doc.setFontSize(9)
    doc.text('Live indicative calculation | For discussion purposes only', 14, 27)
    doc.setTextColor(143, 166, 194)
    doc.text(new Date().toLocaleDateString('en-IN'), 196, 27, { align: 'right' })

    doc.setTextColor(25, 42, 70)
    doc.setFontSize(12)
    doc.text('Customer & Property Details', 14, 52)
    doc.setDrawColor(225, 232, 240)
    doc.roundedRect(14, 57, 182, 31, 2, 2)
    doc.setFontSize(9)
    doc.text(`Customer Name: ${customerName || 'Not provided'}`, 20, 67)
    doc.text(`CIBIL Score: ${cibil || 'Not provided'}`, 110, 67)
    doc.text(`Employment: ${employment || 'Not provided'}`, 20, 76)
    doc.text(`Loan Tenure: ${numericTenure || 'Not provided'} years`, 110, 76)
    doc.text(`Loan Amount: ${money(numericLoanAmount)}`, 20, 84)
    doc.text(`Property Value: ${money(numericPropertyValue)}`, 110, 84)

    doc.setFontSize(12)
    doc.text('Loan Summary', 14, 101)
    autoTable(doc, {
      startY: 106,
      head: [['Loan Metric', 'Calculated Value']],
      body: [
        ['Best Indicative ROI', `${mainRoi.toFixed(2)}%`],
        ['Monthly EMI', money(currentEmi)],
        ['Loan Eligibility', money(bestBank?.eligible || 0)],
        ['Total Interest', money(totalInterest)],
        ['Total Repayment', money(totalRepayment)],
        ['Processing Fee', money(processingFee)],
        ['Customer LTV', `${customerLtv.toFixed(1)}%`],
        ['FOIR', `${foir.toFixed(1)}%`],
        ['Total Loan Cost', money(totalLoanCost)],
        ['Best Suitable Bank', bestBank?.name || 'N/A'],
      ],
      margin: { left: 14, right: 14 },
      theme: 'grid',
      headStyles: { fillColor: [11, 31, 58] },
      alternateRowStyles: { fillColor: [247, 249, 252] },
    })

    const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 110
    doc.setFontSize(12)
    doc.setTextColor(25, 42, 70)
    doc.text('Bank-wise Comparison', 14, finalY + 12)
    autoTable(doc, {
      startY: finalY + 16,
      head: [['Bank', 'ROI', 'EMI', 'Interest', 'Fee', 'LTV', 'FOIR', 'Eligibility']],
      body: bankResults.map((bank) => [bank.name, `${bank.roi.toFixed(2)}%`, money(bank.monthlyEmi), money(bank.totalInterest), money(bank.processingFeeAmount), `${bank.effectiveLtv}%`, `${bank.effectiveFoir}%`, money(bank.eligible)]),
      styles: { fontSize: 7 },
      headStyles: { fillColor: [22, 125, 115] },
      alternateRowStyles: { fillColor: [247, 249, 252] },
      margin: { left: 14, right: 14 },
    })

    const pageCount = doc.getNumberOfPages()
    for (let page = 1; page <= pageCount; page++) {
      doc.setPage(page)
      doc.setFillColor(244, 247, 251)
      doc.rect(0, 284, 210, 13, 'F')
      doc.setTextColor(110, 125, 145)
      doc.setFontSize(7)
      doc.text('Indicative rates and eligibility are subject to bank policy, credit assessment and document verification.', 14, 291)
      doc.text(`Page ${page} of ${pageCount}`, 196, 291, { align: 'right' })
    }
    const filename = `Home-Loan-Quotation-${customerName || 'Customer'}.pdf`
    return { doc, filename }
  }

  const downloadPdf = () => {
    const { doc, filename } = createPdfDoc()
    doc.save(filename)
  }

  const shareOnWhatsApp = async () => {
    const { doc, filename } = createPdfDoc()
    const pdfBlob = doc.output('blob')
    const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' })
    const shareNavigator = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean
      share?: (data: ShareData) => Promise<void>
    }

    if (shareNavigator.share && (!shareNavigator.canShare || shareNavigator.canShare({ files: [pdfFile] }))) {
      try {
        await shareNavigator.share({
          title: `Home Loan Quotation${customerName ? ` - ${customerName}` : ''}`,
          text: 'Please find my indicative home loan quotation.',
          files: [pdfFile],
        })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }

    doc.save(filename)
    window.open(`https://wa.me/?text=${encodeURIComponent(buildSummary())}`, '_blank', 'noopener,noreferrer')
  }

  const lowestEmi = [...bankResults].sort((a, b) => a.monthlyEmi - b.monthlyEmi)[0]
  const lowestInterest = [...bankResults].sort((a, b) => a.totalInterest - b.totalInterest)[0]
  const lowestFee = [...bankResults].sort((a, b) => a.processingFeeAmount - b.processingFeeAmount)[0]

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Landmark size={22} /></div>
          <div>
            <strong><span>Loan</span> Calculator</strong>
            <small>Live Calculator & Bank Comparison</small>
          </div>
        </div>
        <div className="header-actions">
          <button className="icon-button" title="Reset calculator" onClick={reset}><RefreshCcw size={18} /></button>
          <button className="settings-button" onClick={() => setSettingsOpen(!settingsOpen)}><Settings2 size={17} /> Bank Settings</button>
        </div>
      </header>

      {settingsOpen && (
        <section className="settings-panel card">
          <div className="section-heading">
            <div><h2>Bank & Rate Configuration</h2><p>Manually enter verified bank rules. Indicative values are not live offers.</p></div>
            <button className="text-button" onClick={() => setSettingsOpen(false)}>Close</button>
          </div>
          <div className="settings-grid">
            {banks.map((bank, index) => (
              <div className="bank-setting" key={bank.name}>
                <strong>{bank.name}</strong>
                <label>ROI %<input type="number" step="0.05" value={bank.baseRate} onChange={(e) => updateBank(index, 'baseRate', Number(e.target.value))} /></label>
                <label>Fee %<input type="number" step="0.05" value={bank.processingFee} onChange={(e) => updateBank(index, 'processingFee', Number(e.target.value))} /></label>
                <label>LTV %<input type="number" step="1" value={bank.ltv} onChange={(e) => updateBank(index, 'ltv', Number(e.target.value))} /></label>
                <label>FOIR %<input type="number" step="1" value={bank.foir} onChange={(e) => updateBank(index, 'foir', Number(e.target.value))} /></label>
              </div>
            ))}
          </div>
          <div className="cibil-config">
            <strong>CIBIL adjustment (percentage points)</strong>
            {cibilSlabs.map((slab) => <span key={slab.label}>{slab.label}: {slab.adjustment > 0 ? '+' : ''}{slab.adjustment}%</span>)}
          </div>
        </section>
      )}

      <main className="main-grid">
        <aside className="input-panel card">
          <div className="section-heading compact">
            <div><span className="eyebrow">Customer Profile</span><h2>Loan Details</h2></div>
            <span className="live-pill"><i /> Live</span>
          </div>

          {validationWarnings.length > 0 && (
            <div className="validation-panel" role="status" aria-live="polite">
              <strong>Check these details</strong>
              <ul>{validationWarnings.slice(0, 4).map((warning) => <li key={warning}>{warning}</li>)}</ul>
            </div>
          )}

          <div className="form-grid">
            <label className="span-2">Customer Name <span>Optional</span><input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Enter customer name" /></label>
            <label>CIBIL Score<div className="input-with-unit"><input type="number" min="300" max="900" value={cibil} placeholder="Enter CIBIL" onChange={(e) => setCibil(e.target.value === '' ? '' : Number(e.target.value))} /><small>{numericCibil >= 750 ? 'Excellent' : numericCibil >= 650 ? 'Good' : numericCibil ? 'Review' : ''}</small></div></label>
            <label>Monthly Net Income<div className="input-prefix"><b>₹</b><input type="number" value={income} placeholder="Enter income" onChange={(e) => setIncome(e.target.value === '' ? '' : Number(e.target.value))} /></div></label>
            <label>Employment Type<select value={employment} onChange={(e) => setEmployment(e.target.value as Employment | '')}><option value="">Select employment</option><option>Salaried</option><option>Self Employed</option></select></label>
            <label>Existing Monthly EMI<div className="input-prefix"><b>₹</b><input type="number" value={existingEmi} placeholder="Enter EMI" onChange={(e) => setExistingEmi(e.target.value === '' ? '' : Number(e.target.value))} /></div></label>
            <label>Customer Age<div className="input-with-unit"><input type="number" min="18" max="75" value={age} placeholder="Enter age" onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))} /><small>years</small></div></label>
            <label>Loan Tenure<div className="input-with-unit"><input type="number" min="1" max="30" value={tenure} placeholder="Enter tenure" onChange={(e) => setTenure(e.target.value === '' ? '' : Math.min(30, Number(e.target.value)))} /><small>years</small></div></label>
            <label>Applicable ROI <span>Optional override</span><div className="input-with-unit"><input type="number" min="1" max="25" step="0.05" value={roiOverride} placeholder="Enter custom ROI" onChange={(e) => setRoiOverride(e.target.value === '' ? '' : Number(e.target.value))} /><small>%</small></div></label>
            <label>Applicable LTV <span>Optional override</span><div className="input-with-unit"><input type="number" min="1" max="100" step="1" value={ltvOverride} placeholder="Enter LTV" onChange={(e) => setLtvOverride(e.target.value === '' ? '' : Number(e.target.value))} /><small>%</small></div></label>
            <label>Applicable FOIR <span>Optional override</span><div className="input-with-unit"><input type="number" min="1" max="100" step="1" value={foirOverride} placeholder="Enter FOIR" onChange={(e) => setFoirOverride(e.target.value === '' ? '' : Number(e.target.value))} /><small>%</small></div></label>
            <label>Required Loan Amount<div className="input-prefix"><b>₹</b><input type="number" value={loanAmount} placeholder="Enter loan amount" onChange={(e) => setLoanAmount(e.target.value === '' ? '' : Number(e.target.value))} /></div></label>
            <label>Property Value<div className="input-prefix"><b>₹</b><input type="number" value={propertyValue} placeholder="Enter property value" onChange={(e) => setPropertyValue(e.target.value === '' ? '' : Number(e.target.value))} /></div></label>
            <label>Down Payment<div className="input-prefix"><b>₹</b><input type="number" value={downPayment} placeholder="Enter down payment" onChange={(e) => setDownPayment(e.target.value === '' ? '' : Number(e.target.value))} /></div></label>
            <label>Property Location<input value={propertyLocation} onChange={(e) => setPropertyLocation(e.target.value)} placeholder="City / State" /></label>
            <label>Loan Type<select value={loanType} onChange={(e) => setLoanType(e.target.value)}><option value="">Select loan type</option><option>Purchase</option><option>Plot + Construction</option><option>Balance Transfer</option><option>Top-up</option><option>Under Construction</option></select></label>
          </div>
        </aside>

        <section className="results-column">
          <div className="call-panel card">
            <div className="call-panel-top">
              <div>
                <span className="eyebrow light">Customer Call Mode</span>
                <h2>{customerName || 'Customer Loan Snapshot'}</h2>
              </div>
              <div className="cibil-badge"><span>CIBIL</span><strong>{cibil}</strong></div>
            </div>
            <div className="hero-metrics">
              <div className="hero-rate"><span>Best Indicative ROI</span><strong>{mainRoi.toFixed(2)}<small>%</small></strong><em>{bestBank?.name}</em></div>
              <div className="hero-emi"><span>Monthly EMI</span><strong>{compactMoney(currentEmi)}</strong><em>{tenure} year tenure</em></div>
            </div>
            <div className="call-metrics">
              <div><span>Loan Eligibility</span><strong>{compactMoney(bestBank?.eligible || 0)}</strong></div>
              <div><span>Total Interest</span><strong>{compactMoney(totalInterest)}</strong></div>
              <div><span>Total Repayment</span><strong>{compactMoney(totalRepayment)}</strong></div>
            </div>
          </div>

          <div className="metric-grid">
            <div className="metric-card card"><div className="metric-icon blue"><WalletCards size={18} /></div><div><span>Total Loan Amount</span><strong>{compactMoney(numericLoanAmount)}</strong></div></div>
            <div className="metric-card card"><div className="metric-icon teal"><Percent size={18} /></div><div><span>Processing Fee</span><strong>{money(processingFee)}</strong></div></div>
            <div className="metric-card card"><div className="metric-icon amber"><BarChart3 size={18} /></div><div><span>FOIR (EMI / Income)</span><strong>{foir.toFixed(1)}%</strong></div></div>
            <div className="metric-card card"><div className="metric-icon blue"><Building2 size={18} /></div><div><span>Customer LTV</span><strong>{customerLtv.toFixed(1)}%</strong></div></div>
            <div className="metric-card card"><div className="metric-icon teal"><WalletCards size={18} /></div><div><span>Down Payment</span><strong>{downPaymentPercent.toFixed(1)}%</strong></div></div>
            <div className="metric-card card"><div className="metric-icon purple"><Percent size={18} /></div><div><span>FOIR EMI Headroom</span><strong>{compactMoney(foirHeadroom)}</strong></div></div>
            <div className="metric-card card"><div className="metric-icon amber"><WalletCards size={18} /></div><div><span>Total Loan Cost</span><strong>{compactMoney(totalLoanCost)}</strong></div></div>
            <div className="metric-card card"><div className="metric-icon purple"><TrendingDown size={18} /></div><div><span>Required Income</span><strong>{compactMoney(requiredIncome)}</strong></div></div>
            <div className="metric-card card"><div className="metric-icon blue"><Building2 size={18} /></div><div><span>Max Eligibility</span><strong>{compactMoney(maxLoanEligibility)}</strong></div></div>
            <div className="metric-card card"><div className="metric-icon teal"><Landmark size={18} /></div><div><span>Eligible Loan Amount</span><strong>{compactMoney(bestBank?.eligible || 0)}</strong></div></div>
          </div>
        </section>
      </main>

      <section className="action-row">
        <button className="primary-button" onClick={downloadPdf}><Download size={17} /> Download PDF Quotation</button>
        <button className="secondary-button" onClick={() => window.print()}><Printer size={17} /> Print Quotation</button>
        <button className="secondary-button" onClick={copySummary}><Copy size={17} /> {copyLabel}</button>
        <button className="whatsapp-button" onClick={shareOnWhatsApp}><MessageCircle size={17} /> Share PDF on WhatsApp</button>
      </section>

      <section className="comparison-section card">
        <div className="section-heading">
          <div><span className="eyebrow">Side-by-side offers</span><h2>Bank-wise Home Loan Comparison</h2></div>
          <div className="disclaimer">Indicative · Editable in Bank Settings</div>
        </div>
        <div className="highlight-grid">
          <div className="highlight-card"><span>Lowest EMI</span><strong>{lowestEmi?.name}</strong><em>{money(lowestEmi?.monthlyEmi || 0)}/month</em></div>
          <div className="highlight-card"><span>Lowest Interest</span><strong>{lowestInterest?.name}</strong><em>{compactMoney(lowestInterest?.totalInterest || 0)} total</em></div>
          <div className="highlight-card"><span>Lowest Fee</span><strong>{lowestFee?.name}</strong><em>{money(lowestFee?.processingFeeAmount || 0)}</em></div>
          <div className="highlight-card best"><span>Best Suitable</span><strong>{bestBank?.name}</strong><em>{bestBank?.roi.toFixed(2)}% indicative ROI</em></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Bank</th><th>Indicative ROI</th><th>Monthly EMI</th><th>Total Interest</th><th>Total Repayment</th><th>Processing Fee</th><th>LTV</th><th>FOIR</th><th>Max Tenure</th><th>Eligibility</th><th>Rate Type</th></tr></thead>
            <tbody>{bankResults.map((bank) => (
              <tr key={bank.name} className={bank.name === bestBank?.name ? 'best-row' : ''}>
                <td><strong>{bank.name}</strong>{bank.name === bestBank?.name && <span className="best-tag">Best</span>}</td>
                <td>{bank.roi.toFixed(2)}%</td><td>{money(bank.monthlyEmi)}</td><td>{compactMoney(bank.totalInterest)}</td><td>{compactMoney(bank.totalRepayment)}</td><td>{money(bank.processingFeeAmount)}</td><td>{bank.effectiveLtv}%</td><td>{bank.effectiveFoir}%</td><td>{bank.maxTenure} yrs</td><td>{compactMoney(bank.eligible)}</td><td><span className="rate-tag">{bank.rateType}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="lower-grid">
        <div className="tenure-section card">
          <div className="section-heading compact"><div><span className="eyebrow">Repayment scenarios</span><h2>Tenure Comparison</h2></div></div>
          <div className="tenure-chart">
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={chartData} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf3" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#75859a' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#75859a' }} tickFormatter={(v) => `${Math.round(v / 1000)}K`} />
                <Tooltip formatter={(value) => money(Number(value))} />
                <Bar dataKey="emi" fill="#167d73" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="table-wrap small-table">
            <table><thead><tr><th>Tenure</th><th>EMI</th><th>Total Interest</th><th>Repayment</th></tr></thead><tbody>{tenureRows.map((row) => (
              <tr key={row.years} className={row.years === numericTenure ? 'selected-row' : ''}><td>{row.years} Years</td><td>{money(row.emi)}</td><td>{compactMoney(row.interest)}</td><td>{compactMoney(row.repayment)}</td></tr>
            ))}</tbody></table>
          </div>
        </div>

        <div className="amortization-section card">
          <div className="section-heading compact">
            <div><span className="eyebrow">Repayment breakdown</span><h2>Amortization Schedule</h2></div>
            <div className="segment-control"><button className={scheduleView === 'monthly' ? 'active' : ''} onClick={() => setScheduleView('monthly')}>Monthly</button><button className={scheduleView === 'yearly' ? 'active' : ''} onClick={() => setScheduleView('yearly')}>Yearly</button></div>
          </div>
          <div className="table-wrap amortization-table">
            {scheduleView === 'monthly' ? (
              <table><thead><tr><th>Month</th><th>Opening Balance</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Closing Balance</th></tr></thead><tbody>{amortization.slice(schedulePage * 12, schedulePage * 12 + 12).map((row) => (
                <tr key={row.month}><td>{row.month}</td><td>{money(row.opening)}</td><td>{money(row.emi)}</td><td>{money(row.principal)}</td><td>{money(row.interest)}</td><td>{money(row.closing)}</td></tr>
              ))}</tbody></table>
            ) : (
              <table><thead><tr><th>Year</th><th>Opening Balance</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Closing Balance</th></tr></thead><tbody>{yearlySchedule.map((row) => (
                <tr key={row.year}><td>{row.year}</td><td>{money(row.opening)}</td><td>{money(row.emi)}</td><td>{money(row.principal)}</td><td>{money(row.interest)}</td><td>{money(row.closing)}</td></tr>
              ))}</tbody></table>
            )}
          </div>
          {scheduleView === 'monthly' && (
            <div className="schedule-pagination">
              <button type="button" disabled={schedulePage === 0} onClick={() => setSchedulePage((page) => Math.max(0, page - 1))}>Previous</button>
              <span>Months {Math.min(schedulePage * 12 + 1, amortization.length)}–{Math.min(schedulePage * 12 + 12, amortization.length)} of {amortization.length}</span>
              <button type="button" disabled={(schedulePage + 1) * 12 >= amortization.length} onClick={() => setSchedulePage((page) => page + 1)}>Next</button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default App
