// Seed data for demo mode. Generates a small in-browser "database" so the
// prototype can be pitched with zero infrastructure.

// btoa only accepts Latin1; route through UTF-8 bytes so any character is safe.
const toBase64 = (s) => btoa(unescape(encodeURIComponent(s)))

// Builds a minimal but valid single-page PDF with correct xref offsets,
// returned as a data URL, so the secure viewer has real PDFs to render.
function makeSamplePdf(title, lines = []) {
  // PDF literal strings here must be ASCII (standard font encoding, and the
  // /Length key counts bytes) — swap anything else for a plain dash.
  const ascii = (s) => s.replace(/[()\\]/g, '').replace(/[^\x20-\x7E]/g, '-')
  const textOps = [
    `BT /F1 20 Tf 72 720 Td (${ascii(title)}) Tj ET`,
    ...lines.map((l, i) => `BT /F1 12 Tf 72 ${688 - i * 20} Td (${ascii(l)}) Tj ET`),
  ].join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${textOps.length} >>\nstream\n${textOps}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = []
  objects.forEach((body, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const xrefStart = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  offsets.forEach((o) => {
    pdf += `${String(o).padStart(10, '0')} 00000 n \n`
  })
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  return 'data:application/pdf;base64,' + toBase64(pdf)
}

const textDataUrl = (text) => 'data:text/plain;base64,' + toBase64(text)

const daysAgo = (n, h = 10) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(h, 15, 0, 0)
  return d.toISOString()
}

export function buildSeed() {
  const users = [
    { id: 'u1', name: 'Naledi Kgosi', email: 'admin@smartshare.demo', password: 'demo1234', role: 'admin', createdAt: daysAgo(30), lastActive: daysAgo(0) },
    { id: 'u2', name: 'Thabo Molefe', email: 'thabo@smartshare.demo', password: 'demo1234', role: 'contributor', createdAt: daysAgo(28), lastActive: daysAgo(1) },
    { id: 'u3', name: 'Lesego Phiri', email: 'lesego@smartshare.demo', password: 'demo1234', role: 'viewer', createdAt: daysAgo(21), lastActive: daysAgo(2) },
    { id: 'u4', name: 'Amara Sechele', email: 'amara@smartshare.demo', password: 'demo1234', role: 'viewer', createdAt: daysAgo(14), lastActive: daysAgo(3) },
  ]

  const rooms = [
    { id: 'r1', name: 'Project Thebe — Acquisition', description: 'Due diligence documents for the Thebe acquisition. Restricted to the deal team.', color: '#1A3A6B', createdAt: daysAgo(25), createdBy: 'u1' },
    { id: 'r2', name: 'Finance & Compliance', description: 'Quarterly financials, audit reports and regulatory filings.', color: '#0F6E56', createdAt: daysAgo(20), createdBy: 'u1' },
    { id: 'r3', name: 'HR Confidential', description: 'Contracts, policies and confidential HR documentation.', color: '#E63946', createdAt: daysAgo(12), createdBy: 'u1' },
  ]

  const members = [
    { roomId: 'r1', userId: 'u1', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r1', userId: 'u2', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r1', userId: 'u3', canView: true, canDownload: false, canUpload: false },
    { roomId: 'r2', userId: 'u1', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r2', userId: 'u2', canView: true, canDownload: false, canUpload: true },
    { roomId: 'r2', userId: 'u4', canView: true, canDownload: false, canUpload: false },
    { roomId: 'r3', userId: 'u1', canView: true, canDownload: true, canUpload: true },
  ]

  const items = [
    { id: 'f1', roomId: 'r1', parentId: null, type: 'folder', name: 'Legal', createdAt: daysAgo(24), uploadedBy: 'u1' },
    { id: 'f2', roomId: 'r1', parentId: null, type: 'folder', name: 'Financials', createdAt: daysAgo(24), uploadedBy: 'u1' },
    { id: 'd1', roomId: 'r1', parentId: 'f1', type: 'file', name: 'Share Purchase Agreement.pdf', mime: 'application/pdf', size: 48213, dataUrl: makeSamplePdf('Share Purchase Agreement', ['DRAFT — Privileged and confidential.', 'Between Thebe Holdings and the Purchaser.', 'This document is watermarked per viewer.']), createdAt: daysAgo(22), uploadedBy: 'u1', views: 34, downloads: 6 },
    { id: 'd2', roomId: 'r1', parentId: 'f1', type: 'file', name: 'Disclosure Letter.pdf', mime: 'application/pdf', size: 22110, dataUrl: makeSamplePdf('Disclosure Letter', ['Schedule of disclosures against warranties.']), createdAt: daysAgo(20), uploadedBy: 'u2', views: 18, downloads: 2 },
    { id: 'd3', roomId: 'r1', parentId: 'f2', type: 'file', name: 'FY2025 Management Accounts.pdf', mime: 'application/pdf', size: 91834, dataUrl: makeSamplePdf('FY2025 Management Accounts', ['Revenue: BWP 148.2m', 'EBITDA: BWP 31.7m']), createdAt: daysAgo(18), uploadedBy: 'u2', views: 41, downloads: 9 },
    { id: 'd4', roomId: 'r1', parentId: null, type: 'file', name: 'Deal Team Contact List.txt', mime: 'text/plain', size: 512, dataUrl: textDataUrl('SmartShare demo file\n\nDeal team contacts:\n- Naledi Kgosi (Lead)\n- Thabo Molefe (Finance)\n'), createdAt: daysAgo(15), uploadedBy: 'u1', views: 12, downloads: 1 },
    { id: 'f3', roomId: 'r2', parentId: null, type: 'folder', name: 'Q1 2026', createdAt: daysAgo(19), uploadedBy: 'u1' },
    { id: 'd5', roomId: 'r2', parentId: 'f3', type: 'file', name: 'Q1 2026 Financial Report.pdf', mime: 'application/pdf', size: 64450, dataUrl: makeSamplePdf('Q1 2026 Financial Report', ['Prepared by Group Finance.', 'For internal distribution only.']), createdAt: daysAgo(17), uploadedBy: 'u2', views: 27, downloads: 4 },
    { id: 'd6', roomId: 'r2', parentId: null, type: 'file', name: 'Audit Engagement Letter.pdf', mime: 'application/pdf', size: 30122, dataUrl: makeSamplePdf('Audit Engagement Letter', ['External audit engagement terms.']), createdAt: daysAgo(10), uploadedBy: 'u1', views: 9, downloads: 1 },
    { id: 'd7', roomId: 'r3', parentId: null, type: 'file', name: 'Executive Employment Contract.pdf', mime: 'application/pdf', size: 41208, dataUrl: makeSamplePdf('Executive Employment Contract', ['Strictly confidential.']), createdAt: daysAgo(8), uploadedBy: 'u1', views: 5, downloads: 0 },
  ]

  const auditSeedActions = [
    { ts: daysAgo(4, 9), userId: 'u2', action: 'file.view', roomId: 'r1', detail: 'Viewed "FY2025 Management Accounts.pdf"' },
    { ts: daysAgo(4, 11), userId: 'u3', action: 'file.view', roomId: 'r1', detail: 'Viewed "Share Purchase Agreement.pdf"' },
    { ts: daysAgo(3, 10), userId: 'u2', action: 'file.download', roomId: 'r1', detail: 'Downloaded "FY2025 Management Accounts.pdf"' },
    { ts: daysAgo(3, 14), userId: 'u4', action: 'file.view', roomId: 'r2', detail: 'Viewed "Q1 2026 Financial Report.pdf"' },
    { ts: daysAgo(2, 9), userId: 'u1', action: 'permission.change', roomId: 'r1', detail: 'Set Lesego Phiri to view-only in Project Thebe' },
    { ts: daysAgo(2, 15), userId: 'u2', action: 'file.upload', roomId: 'r2', detail: 'Uploaded "Q1 2026 Financial Report.pdf"' },
    { ts: daysAgo(1, 10), userId: 'u3', action: 'auth.login', detail: 'Signed in' },
    { ts: daysAgo(1, 16), userId: 'u1', action: 'room.create', roomId: 'r3', detail: 'Created room "HR Confidential"' },
  ]

  const userName = (id) => users.find((u) => u.id === id)?.name || 'Unknown'
  const audit = auditSeedActions.map((a, i) => ({ id: `a${i + 1}`, userName: userName(a.userId), ...a }))

  return { users, rooms, members, items, audit }
}
