// Seed data for demo mode: a believable mid-deal snapshot so the product
// can be pitched with zero infrastructure.

// btoa only accepts Latin1; route through UTF-8 bytes so any character is safe.
const toBase64 = (s) => btoa(unescape(encodeURIComponent(s)))

// Builds a minimal but valid single-page PDF with correct xref offsets,
// returned as a data URL, so the secure viewer has real PDFs to render.
function makeSamplePdf(title, lines = []) {
  // PDF literal strings must be ASCII (standard font encoding, and the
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

const daysAgo = (n, h = 10, min = 15) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(h, min, 0, 0)
  return d.toISOString()
}

const daysAhead = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString()
}

export function buildSeed() {
  const users = [
    { id: 'u1', name: 'Naledi Kgosi', email: 'admin@smartshare.demo', password: 'demo1234', role: 'admin', title: 'Managing Director', status: 'active', createdAt: daysAgo(60), lastActive: daysAgo(0, 8) },
    { id: 'u2', name: 'Thabo Molefe', email: 'thabo@smartshare.demo', password: 'demo1234', role: 'contributor', title: 'Head of Finance', status: 'active', createdAt: daysAgo(55), lastActive: daysAgo(0, 9) },
    { id: 'u3', name: 'Lesego Phiri', email: 'lesego@smartshare.demo', password: 'demo1234', role: 'viewer', title: 'External Counsel — Phiri & Partners', status: 'active', createdAt: daysAgo(40), lastActive: daysAgo(1, 16) },
    { id: 'u4', name: 'Amara Sechele', email: 'amara@smartshare.demo', password: 'demo1234', role: 'viewer', title: 'Investment Analyst', status: 'active', createdAt: daysAgo(30), lastActive: daysAgo(2, 11) },
    { id: 'u5', name: 'Kabo Ntsima', email: 'kabo@smartshare.demo', password: 'demo1234', role: 'contributor', title: 'Corporate Development', status: 'active', createdAt: daysAgo(21), lastActive: daysAgo(1, 13) },
    { id: 'u6', name: 'Refilwe Dube', email: 'refilwe@thebeholdings.co.bw', password: 'demo1234', role: 'viewer', title: 'Thebe Holdings — CFO Office', status: 'pending', createdAt: daysAgo(1, 15), lastActive: null },
  ]

  const rooms = [
    { id: 'r1', name: 'Project Thebe — Acquisition', description: 'Due diligence for the Thebe Holdings acquisition. Restricted to the deal team and external counsel.', color: '#3d66e6', createdAt: daysAgo(45), createdBy: 'u1', archived: false, watermark: true, allowDownload: true, expiresAt: daysAhead(30) },
    { id: 'r2', name: 'Finance & Compliance', description: 'Quarterly financials, audit reports and regulatory filings for the group.', color: '#0d8a63', createdAt: daysAgo(38), createdBy: 'u1', archived: false, watermark: true, allowDownload: true, expiresAt: null },
    { id: 'r3', name: 'HR Confidential', description: 'Executive contracts, policies and confidential HR documentation.', color: '#cf3f56', createdAt: daysAgo(24), createdBy: 'u1', archived: false, watermark: true, allowDownload: false, expiresAt: null },
    { id: 'r4', name: 'Board Pack — Q2 2026', description: 'Papers, minutes and resolutions for the Q2 board sitting.', color: '#6d4fc4', createdAt: daysAgo(12), createdBy: 'u1', archived: false, watermark: true, allowDownload: true, expiresAt: null },
    { id: 'r5', name: 'Project Kalahari — Closed', description: 'Completed disposal of the Kalahari logistics unit. Retained for record.', color: '#8591ad', createdAt: daysAgo(58), createdBy: 'u1', archived: true, watermark: true, allowDownload: false, expiresAt: null },
  ]

  const members = [
    { roomId: 'r1', userId: 'u1', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r1', userId: 'u2', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r1', userId: 'u3', canView: true, canDownload: false, canUpload: false },
    { roomId: 'r1', userId: 'u5', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r2', userId: 'u1', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r2', userId: 'u2', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r2', userId: 'u4', canView: true, canDownload: false, canUpload: false },
    { roomId: 'r3', userId: 'u1', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r4', userId: 'u1', canView: true, canDownload: true, canUpload: true },
    { roomId: 'r4', userId: 'u2', canView: true, canDownload: true, canUpload: false },
    { roomId: 'r4', userId: 'u4', canView: true, canDownload: false, canUpload: false },
    { roomId: 'r5', userId: 'u1', canView: true, canDownload: true, canUpload: true },
  ]

  // Files carry plain dataUrl here; the demo adapter encrypts them (AES-GCM)
  // on first load before anything is persisted.
  const items = [
    { id: 'f1', roomId: 'r1', parentId: null, type: 'folder', name: 'Legal', createdAt: daysAgo(44), uploadedBy: 'u1' },
    { id: 'f2', roomId: 'r1', parentId: null, type: 'folder', name: 'Financials', createdAt: daysAgo(44), uploadedBy: 'u1' },
    { id: 'f4', roomId: 'r1', parentId: null, type: 'folder', name: 'Commercial', createdAt: daysAgo(40), uploadedBy: 'u5' },
    { id: 'd1', roomId: 'r1', parentId: 'f1', type: 'file', name: 'Share Purchase Agreement.pdf', mime: 'application/pdf', size: 482130, dataUrl: makeSamplePdf('Share Purchase Agreement', ['DRAFT 4 - Privileged and confidential.', 'Between Thebe Holdings and the Purchaser.', 'Watermarked per viewer. Signature via DocuSign.']), createdAt: daysAgo(42), uploadedBy: 'u1', views: 63, downloads: 11 },
    { id: 'd2', roomId: 'r1', parentId: 'f1', type: 'file', name: 'Disclosure Letter.pdf', mime: 'application/pdf', size: 221100, dataUrl: makeSamplePdf('Disclosure Letter', ['Schedule of disclosures against warranties.']), createdAt: daysAgo(38), uploadedBy: 'u2', views: 31, downloads: 4 },
    { id: 'd8', roomId: 'r1', parentId: 'f1', type: 'file', name: 'Warranty Schedule.pdf', mime: 'application/pdf', size: 158220, dataUrl: makeSamplePdf('Warranty Schedule', ['Warranties and indemnities - draft 2.']), createdAt: daysAgo(20), uploadedBy: 'u3', views: 12, downloads: 0 },
    { id: 'd3', roomId: 'r1', parentId: 'f2', type: 'file', name: 'FY2025 Management Accounts.pdf', mime: 'application/pdf', size: 918340, dataUrl: makeSamplePdf('FY2025 Management Accounts', ['Revenue: BWP 148.2m', 'EBITDA: BWP 31.7m', 'Net debt: BWP 12.4m']), createdAt: daysAgo(36), uploadedBy: 'u2', views: 74, downloads: 16 },
    { id: 'd9', roomId: 'r1', parentId: 'f2', type: 'file', name: 'Working Capital Analysis.pdf', mime: 'application/pdf', size: 402210, dataUrl: makeSamplePdf('Working Capital Analysis', ['Normalised working capital: BWP 9.1m', 'Prepared by Corporate Development.']), createdAt: daysAgo(15), uploadedBy: 'u5', views: 22, downloads: 3 },
    { id: 'd10', roomId: 'r1', parentId: 'f4', type: 'file', name: 'Customer Concentration Memo.pdf', mime: 'application/pdf', size: 96110, dataUrl: makeSamplePdf('Customer Concentration Memo', ['Top 5 customers = 43 percent of revenue.']), createdAt: daysAgo(9), uploadedBy: 'u5', views: 17, downloads: 2 },
    { id: 'd4', roomId: 'r1', parentId: null, type: 'file', name: 'Deal Team Contacts.txt', mime: 'text/plain', size: 512, dataUrl: textDataUrl('Deal team contacts\n\n- Naledi Kgosi (Lead)\n- Thabo Molefe (Finance)\n- Kabo Ntsima (Corp Dev)\n- Lesego Phiri (External counsel)\n'), createdAt: daysAgo(30), uploadedBy: 'u1', views: 19, downloads: 2 },
    { id: 'f3', roomId: 'r2', parentId: null, type: 'folder', name: 'Q1 2026', createdAt: daysAgo(37), uploadedBy: 'u1' },
    { id: 'd5', roomId: 'r2', parentId: 'f3', type: 'file', name: 'Q1 2026 Financial Report.pdf', mime: 'application/pdf', size: 644500, dataUrl: makeSamplePdf('Q1 2026 Financial Report', ['Prepared by Group Finance.', 'For internal distribution only.']), createdAt: daysAgo(34), uploadedBy: 'u2', views: 45, downloads: 8 },
    { id: 'd6', roomId: 'r2', parentId: null, type: 'file', name: 'Audit Engagement Letter.pdf', mime: 'application/pdf', size: 301220, dataUrl: makeSamplePdf('Audit Engagement Letter', ['External audit engagement terms, FY2026.']), createdAt: daysAgo(22), uploadedBy: 'u1', views: 14, downloads: 2 },
    { id: 'd11', roomId: 'r2', parentId: null, type: 'file', name: 'Regulatory Filing Tracker.txt', mime: 'text/plain', size: 340, dataUrl: textDataUrl('Regulatory filings\n\n- BURS quarterly VAT: submitted\n- NBFIRA annual return: due 30 Sep\n'), createdAt: daysAgo(6), uploadedBy: 'u2', views: 8, downloads: 0 },
    { id: 'd7', roomId: 'r3', parentId: null, type: 'file', name: 'Executive Employment Contract.pdf', mime: 'application/pdf', size: 412080, dataUrl: makeSamplePdf('Executive Employment Contract', ['Strictly confidential.']), createdAt: daysAgo(18), uploadedBy: 'u1', views: 7, downloads: 0 },
    { id: 'd12', roomId: 'r4', parentId: null, type: 'file', name: 'Q2 Board Pack.pdf', mime: 'application/pdf', size: 1224500, dataUrl: makeSamplePdf('Q2 2026 Board Pack', ['Agenda, CEO report, financials and resolutions.']), createdAt: daysAgo(10), uploadedBy: 'u1', views: 29, downloads: 6 },
    { id: 'd13', roomId: 'r4', parentId: null, type: 'file', name: 'Draft Resolutions.pdf', mime: 'application/pdf', size: 88210, dataUrl: makeSamplePdf('Draft Resolutions', ['Resolution 1: Approve FY2026 budget.', 'Resolution 2: Authorise Project Thebe signing.']), createdAt: daysAgo(8), uploadedBy: 'u1', views: 18, downloads: 3 },
    { id: 'd14', roomId: 'r5', parentId: null, type: 'file', name: 'Completion Statement.pdf', mime: 'application/pdf', size: 205400, dataUrl: makeSamplePdf('Completion Statement', ['Project Kalahari - completed 2025.']), createdAt: daysAgo(50), uploadedBy: 'u1', views: 40, downloads: 9 },
  ]

  const comments = [
    { id: 'c1', itemId: 'd1', roomId: 'r1', userId: 'u3', userName: 'Lesego Phiri', text: 'Clause 8.2 (restrictive covenants) still references the old territory definition — needs to match the disclosure letter.', ts: daysAgo(5, 9, 40) },
    { id: 'c2', itemId: 'd1', roomId: 'r1', userId: 'u1', userName: 'Naledi Kgosi', text: 'Agreed. Thabo, please align with the FY2025 accounts before we circulate draft 5.', ts: daysAgo(5, 11, 5) },
    { id: 'c3', itemId: 'd1', roomId: 'r1', userId: 'u2', userName: 'Thabo Molefe', text: 'Updated territory schedule attached in Financials. Draft 5 ready for signature flow.', ts: daysAgo(3, 15, 20) },
    { id: 'c4', itemId: 'd3', roomId: 'r1', userId: 'u4', userName: 'Amara Sechele', text: 'EBITDA bridge on page 4 is very helpful — mirrors the working capital analysis.', ts: daysAgo(4, 10, 10) },
    { id: 'c5', itemId: 'd12', roomId: 'r4', userId: 'u2', userName: 'Thabo Molefe', text: 'Final figures locked. Resolutions reference the correct budget line.', ts: daysAgo(2, 9, 30) },
  ]

  const questions = [
    { id: 'q1', roomId: 'r1', userId: 'u3', userName: 'Lesego Phiri', text: 'Has the competition authority filing been submitted, and is the clearance condition reflected in the SPA?', ts: daysAgo(6, 10), status: 'answered' },
    { id: 'q2', roomId: 'r1', userId: 'u4', userName: 'Amara Sechele', text: 'Do the FY2025 management accounts include the Maun branch disposal as a discontinued operation?', ts: daysAgo(4, 14), status: 'answered' },
    { id: 'q3', roomId: 'r1', userId: 'u3', userName: 'Lesego Phiri', text: 'Please confirm whether any change-of-control consents are outstanding for the top five customer contracts.', ts: daysAgo(1, 11), status: 'open' },
  ]

  const answers = [
    { id: 'ans1', questionId: 'q1', userId: 'u1', userName: 'Naledi Kgosi', text: 'Filed on the 3rd. Clearance is condition precedent 2.1(b) in the SPA — see clause 4 of the disclosure letter.', ts: daysAgo(5, 16) },
    { id: 'ans2', questionId: 'q2', userId: 'u2', userName: 'Thabo Molefe', text: 'Yes — restated as discontinued from note 14 onward. The bridge is in the Working Capital Analysis.', ts: daysAgo(4, 16, 30) },
  ]

  const shares = [
    { id: 's1', itemId: 'd1', roomId: 'r1', createdBy: 'u1', createdByName: 'Naledi Kgosi', token: 'thebe-spa-4f8a2c', expiresAt: daysAhead(7), allowDownload: false, revoked: false, views: 5, createdAt: daysAgo(3, 12) },
    { id: 's2', itemId: 'd3', roomId: 'r1', createdBy: 'u2', createdByName: 'Thabo Molefe', token: 'fy25-accounts-9b1d3e', expiresAt: daysAgo(1, 0), allowDownload: true, revoked: false, views: 12, createdAt: daysAgo(9, 9) },
  ]

  const integrations = [
    { provider: 'email', connected: true, connectedBy: 'Naledi Kgosi', connectedAt: daysAgo(40), config: { fromAddress: 'vault@smartshare.demo', notifyUploads: true, notifyQA: true, dailyDigest: false } },
    { provider: 'docusign', connected: true, connectedBy: 'Naledi Kgosi', connectedAt: daysAgo(20), config: { account: 'Thebe Deal Team', environment: 'demo' } },
    { provider: 'office365', connected: false, connectedBy: null, connectedAt: null, config: {} },
  ]

  const envelopes = [
    { id: 'e1', itemId: 'd6', itemName: 'Audit Engagement Letter.pdf', roomId: 'r2', recipient: 'partners@auditfirm.co.bw', status: 'completed', sentBy: 'Naledi Kgosi', sentAt: daysAgo(14, 11), completedAt: daysAgo(12, 15) },
    { id: 'e2', itemId: 'd1', itemName: 'Share Purchase Agreement.pdf', roomId: 'r1', recipient: 'cfo@thebeholdings.co.bw', status: 'sent', sentBy: 'Naledi Kgosi', sentAt: daysAgo(1, 9), completedAt: null },
  ]

  const settings = {
    orgName: 'SmartShare',
    requireApproval: true,
    sessionTimeoutMins: 60,
    watermarkDefault: true,
    emailNotifications: true,
    passwordMinLength: 8,
  }

  // ---- audit trail: ~2 weeks of believable, deterministic activity ----
  const userName = (id) => users.find((u) => u.id === id)?.name || 'Unknown'
  const audit = []
  let aid = 0
  const log = (day, hour, userId, action, roomId, detail, min = 0) => {
    audit.push({ id: `a${++aid}`, ts: daysAgo(day, hour, min || (aid * 7) % 55), userId, userName: userName(userId), action, roomId, detail })
  }

  const viewTargets = [
    ['u3', 'r1', 'Share Purchase Agreement.pdf'],
    ['u2', 'r1', 'FY2025 Management Accounts.pdf'],
    ['u4', 'r2', 'Q1 2026 Financial Report.pdf'],
    ['u5', 'r1', 'Working Capital Analysis.pdf'],
    ['u4', 'r4', 'Q2 Board Pack.pdf'],
    ['u3', 'r1', 'Warranty Schedule.pdf'],
    ['u2', 'r4', 'Draft Resolutions.pdf'],
    ['u5', 'r1', 'Customer Concentration Memo.pdf'],
  ]
  for (let d = 13; d >= 0; d--) {
    const [vu, vr, vf] = viewTargets[d % viewTargets.length]
    log(d, 8 + (d % 3), vu, 'auth.login', null, 'Signed in')
    log(d, 9 + (d % 4), vu, 'file.view', vr, `Viewed "${vf}"`)
    if (d % 2 === 0) {
      const [wu, wr, wf] = viewTargets[(d + 3) % viewTargets.length]
      log(d, 11, wu, 'file.view', wr, `Viewed "${wf}"`)
    }
    if (d % 3 === 0) log(d, 14, 'u2', 'file.download', 'r1', 'Downloaded "FY2025 Management Accounts.pdf"')
    if (d % 5 === 0) log(d, 15, 'u1', 'auth.login', null, 'Signed in')
  }
  log(9, 10, 'u5', 'file.upload', 'r1', 'Uploaded "Customer Concentration Memo.pdf"')
  log(8, 9, 'u1', 'room.create', 'r4', 'Created room "Board Pack — Q2 2026"')
  log(6, 10, 'u3', 'qa.ask', 'r1', 'Asked a question in Project Thebe')
  log(5, 16, 'u1', 'qa.answer', 'r1', 'Answered a question in Project Thebe')
  log(5, 9, 'u3', 'comment.add', 'r1', 'Commented on "Share Purchase Agreement.pdf"')
  log(4, 14, 'u4', 'qa.ask', 'r1', 'Asked a question in Project Thebe')
  log(3, 12, 'u1', 'share.create', 'r1', 'Created share link for "Share Purchase Agreement.pdf"')
  log(3, 15, 'u2', 'comment.add', 'r1', 'Commented on "Share Purchase Agreement.pdf"')
  log(2, 9, 'u1', 'permission.change', 'r1', 'Set Lesego Phiri to view-only in Project Thebe')
  log(1, 9, 'u1', 'integration.docusign', 'r1', 'Sent "Share Purchase Agreement.pdf" for signature')
  log(1, 15, 'u6', 'auth.register', null, 'Requested access (pending approval)')
  log(0, 8, 'u1', 'auth.login', null, 'Signed in')

  // Day-0 entries can land later than "now" depending on when the demo is
  // seeded — drop anything from the future so timelines always read sane.
  const cutoff = Date.now()
  const pastAudit = audit
    .filter((a) => new Date(a.ts).getTime() <= cutoff)
    .sort((a, b) => new Date(b.ts) - new Date(a.ts))

  return { users, rooms, members, items, comments, questions, answers, shares, integrations, envelopes, settings, audit: pastAudit }
}
