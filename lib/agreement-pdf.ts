import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { DEJAVU_SANS_BASE64 } from '@/lib/pdf-font'
import { AGREEMENT_LOGO_PNG_BASE64 } from '@/lib/agreement-logo'

export interface AgreementPdfMeta {
  signerName?: string | null
  signerEmail?: string | null
  birthDate?: string | null
  nationality?: string | null
  address?: string | null
  signedAt?: string | null
  ip?: string | null
  userAgent?: string | null
  serviceName?: string | null
  signatureData?: string | null
}

const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN_X = 40
const MARGIN_TOP = 38
const MARGIN_BOTTOM = 44
const GUTTER = 18
const FONT_SIZE = 8.1
const LINE_H = 10.4
const ROW_GAP = 9

function decodeEntities(text: string) {
  const entities: Record<string, string> = {
    '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&ndash;': '–', '&mdash;': '—', '&hellip;': '…', '&oacute;': 'ó',
  }
  return text.replace(/&[a-zA-Z0-9#]+;/g, m => entities[m] ?? m)
}

function numberLists(html: string) {
  return html.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner) => {
    let n = 0
    return inner.replace(/<li[^>]*>/gi, () => `${++n}. `)
  })
}

function htmlToText(html: string) {
  let s = numberLists(html)
  s = s
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|li|ol|ul)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
  s = decodeEntities(s)
  return s
    .replace(/\r/g, '')
    .replace(/[\t ]+\n/g, '\n')
    .replace(/\n[\t ]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map(l => l.replace(/[\t ]+/g, ' ').trim())
    .join('\n')
    .trim()
}

function extractRows(html: string): [string, string][] {
  const rows: [string, string][] = []
  const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi
  let tr: RegExpExecArray | null
  while ((tr = trRe.exec(html))) {
    const cells: string[] = []
    const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi
    let td: RegExpExecArray | null
    while ((td = tdRe.exec(tr[1]))) cells.push(td[1])
    if (cells.length >= 2) rows.push([cells[0], cells[1]])
  }
  if (rows.length) return rows
  return [[html, '']]
}

function wrapText(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    if (!para.trim()) {
      lines.push('')
      continue
    }
    let line = ''
    for (const word of para.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(candidate, size) <= width) {
        line = candidate
      } else {
        if (line) lines.push(line)
        // Extremely long single words are hard-truncated rather than dropped.
        if (font.widthOfTextAtSize(word, size) > width) {
          let part = ''
          for (const ch of word) {
            if (font.widthOfTextAtSize(part + ch, size) > width) {
              lines.push(part)
              part = ch
            } else part += ch
          }
          line = part
        } else {
          line = word
        }
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

function drawLines(page: PDFPage, lines: string[], x: number, y: number, font: PDFFont, size: number, color = rgb(0.08, 0.08, 0.08)) {
  lines.forEach((line, idx) => {
    if (line) page.drawText(line, { x, y: y - idx * LINE_H, size, font, color })
  })
}

function hasSectionHeading(html: string) {
  return /<h2[\s>]/i.test(html)
}

function fmtDateTime(value?: string | null) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })
}

/**
 * Builds an archival PDF from the same bilingual table structure used by the
 * HTML template. The browser print view remains the pixel-perfect copy; this
 * generated PDF is the stored, immutable signed copy.
 */
export async function buildAgreementPdf(renderedHtml: string, meta: AgreementPdfMeta = {}) {
  const pdfDoc = await PDFDocument.create()
  pdfDoc.registerFontkit(fontkit)
  const fontBytes = new Uint8Array(Buffer.from(DEJAVU_SANS_BASE64, 'base64'))
  const font = await pdfDoc.embedFont(fontBytes, { subset: true })

  let logoImage = null as Awaited<ReturnType<typeof pdfDoc.embedPng>> | null
  try {
    logoImage = await pdfDoc.embedPng(new Uint8Array(Buffer.from(AGREEMENT_LOGO_PNG_BASE64, 'base64')))
  } catch {
    logoImage = null
  }

  const colW = (PAGE_W - MARGIN_X * 2 - GUTTER) / 2
  const xLeft = MARGIN_X
  const xRight = MARGIN_X + colW + GUTTER
  const usableH = PAGE_H - MARGIN_TOP - MARGIN_BOTTOM
  const black = rgb(0.08, 0.08, 0.08)
  const gray = rgb(0.42, 0.42, 0.42)
  const navy = rgb(23 / 255, 35 / 255, 61 / 255)
  const red = rgb(169 / 255, 29 / 255, 42 / 255)
  const white = rgb(1, 1, 1)

  const centered = (text: string, size: number) => (PAGE_W - font.widthOfTextAtSize(text, size)) / 2

  let page = pdfDoc.addPage([PAGE_W, PAGE_H])
  let y = PAGE_H - MARGIN_TOP

  const continuationHeader = () => {
    if (logoImage) {
      const w = 92
      page.drawImage(logoImage, { x: MARGIN_X, y: PAGE_H - 31, width: w, height: w * logoImage.height / logoImage.width })
    } else {
      page.drawText('FOREIGNERS.PL', { x: MARGIN_X, y: PAGE_H - 28, size: 8, font, color: navy })
    }
    y = PAGE_H - 46
  }

  const firstHeader = () => {
    if (logoImage) {
      const w = 142
      page.drawImage(logoImage, { x: MARGIN_X, y: PAGE_H - 68, width: w, height: w * logoImage.height / logoImage.width })
    } else {
      page.drawText('FOREIGNERS.PL', { x: MARGIN_X, y: PAGE_H - 52, size: 15, font, color: navy })
    }
    const companyLines = ['FOREIGNERS.PL sp. z o.o.', 'ul. 3 Maja 31/4, 40-097 Katowice', 'KRS 0001124675 | NIP 6343044313']
    companyLines.forEach((line, idx) => {
      page.drawText(line, { x: PAGE_W - MARGIN_X - font.widthOfTextAtSize(line, 6.8), y: PAGE_H - 40 - idx * 9, size: 6.8, font, color: navy })
    })
    y = PAGE_H - 92
    page.drawText('UMOWA O ŚWIADCZENIE USŁUG DORADCZO-ADMINISTRACYJNYCH', { x: centered('UMOWA O ŚWIADCZENIE USŁUG DORADCZO-ADMINISTRACYJNYCH', 12.5), y, size: 12.5, font, color: navy })
    y -= 17
    page.drawText('ADVISORY AND ADMINISTRATIVE SERVICES AGREEMENT', { x: centered('ADVISORY AND ADMINISTRATIVE SERVICES AGREEMENT', 8.7), y, size: 8.7, font, color: red })
    y -= 15
    const rawService = meta.serviceName || 'Service agreement'
    const service = rawService.toLowerCase().includes('trc takeover') ? `Przejęcie sprawy o pobyt czasowy | ${rawService}` : rawService
    page.drawText(service, { x: Math.max(MARGIN_X, centered(service, 7.5)), y, size: 7.5, font, color: gray })
    y -= 15
    page.drawRectangle({ x: MARGIN_X, y: y - 4, width: PAGE_W - MARGIN_X * 2, height: 14, color: navy })
    page.drawText('POLSKI', { x: MARGIN_X + colW / 2 - font.widthOfTextAtSize('POLSKI', 6) / 2, y, size: 6, font, color: white })
    page.drawText('ENGLISH', { x: xRight + colW / 2 - font.widthOfTextAtSize('ENGLISH', 6) / 2, y, size: 6, font, color: white })
    y -= 18
  }

  const newPage = () => {
    page = pdfDoc.addPage([PAGE_W, PAGE_H])
    y = PAGE_H - MARGIN_TOP
    continuationHeader()
  }

  firstHeader()

  // Branding/title chrome is drawn by this PDF builder; remove the editable
  // template's plain-text fallback rows so they are not duplicated.
  const contentHtml = renderedHtml
    .replace(/<tr[^>]*class=["'][^"']*brand-row[^"']*["'][^>]*>[\s\S]*?<\/tr>/gi, '')
    .replace(/<tr[^>]*class=["'][^"']*title-row[^"']*["'][^>]*>[\s\S]*?<\/tr>/gi, '')
  const rows = extractRows(contentHtml)
  rows.forEach(([leftHtml, rightHtml]) => {
    const left = wrapText(htmlToText(leftHtml), font, FONT_SIZE, colW)
    const right = wrapText(htmlToText(rightHtml), font, FONT_SIZE, colW)
    const maxLines = Math.max(left.length, right.length, 1)
    const needed = maxLines * LINE_H + ROW_GAP
    if (needed <= usableH && needed > y - MARGIN_BOTTOM) newPage()

    let offset = 0
    while (offset < maxLines) {
      let availableLines = Math.floor((y - MARGIN_BOTTOM - ROW_GAP) / LINE_H)
      if (availableLines < 3) {
        newPage()
        availableLines = Math.floor((y - MARGIN_BOTTOM - ROW_GAP) / LINE_H)
      }
      const count = Math.max(1, Math.min(availableLines, maxLines - offset))
      const sectionStart = offset === 0 && hasSectionHeading(leftHtml) && hasSectionHeading(rightHtml)
      if (sectionStart) {
        page.drawRectangle({ x: xLeft - 3, y: y - 2, width: colW + 5, height: LINE_H, color: navy })
        page.drawRectangle({ x: xRight - 3, y: y - 2, width: colW + 5, height: LINE_H, color: navy })
        const leftRest = left.slice(offset + 1, offset + count)
        const rightRest = right.slice(offset + 1, offset + count)
        if (left[offset]) page.drawText(left[offset], { x: xLeft + 2, y, size: FONT_SIZE, font, color: white })
        if (right[offset]) page.drawText(right[offset], { x: xRight + 2, y, size: FONT_SIZE, font, color: white })
        drawLines(page, leftRest, xLeft, y - LINE_H, font, FONT_SIZE, black)
        drawLines(page, rightRest, xRight, y - LINE_H, font, FONT_SIZE, black)
      } else {
        drawLines(page, left.slice(offset, offset + count), xLeft, y, font, FONT_SIZE, black)
        drawLines(page, right.slice(offset, offset + count), xRight, y, font, FONT_SIZE, black)
      }
      y -= count * LINE_H + ROW_GAP
      offset += count
      if (offset < maxLines) newPage()
    }
  })

  // Client signature at the bottom-right of the contract body.
  if (meta.signatureData?.startsWith('data:image/')) {
    try {
      const pngBytes = new Uint8Array(Buffer.from(meta.signatureData.split(',')[1] || '', 'base64'))
      const img = await pdfDoc.embedPng(pngBytes)
      const maxW = 155
      const maxH = 54
      const scale = Math.min(maxW / img.width, maxH / img.height)
      const drawW = img.width * scale
      const drawH = img.height * scale
      const needed = drawH + 48
      if (y < MARGIN_BOTTOM + needed + 150) newPage()
      y -= 8
      const x = PAGE_W - MARGIN_X - drawW
      page.drawImage(img, { x, y: y - drawH, width: drawW, height: drawH })
      y -= drawH + 7
      page.drawLine({
        start: { x: PAGE_W - MARGIN_X - 178, y },
        end: { x: PAGE_W - MARGIN_X, y },
        thickness: 0.6,
        color: navy,
      })
      y -= 10
      const caption = 'Podpis Klienta / Client signature'
      page.drawText(caption, {
        x: PAGE_W - MARGIN_X - font.widthOfTextAtSize(caption, 6.4),
        y,
        size: 6.4,
        font,
        color: gray,
      })
      y -= 11
      if (meta.signerName) {
        page.drawText(meta.signerName, {
          x: Math.max(MARGIN_X, PAGE_W - MARGIN_X - font.widthOfTextAtSize(meta.signerName, 7.4)),
          y,
          size: 7.4,
          font,
          color: black,
        })
        y -= 9
      }
    } catch {
      // A malformed client image must not prevent archival PDF generation.
    }
  }

  // Acceptance certificate — the system record referenced by §7.
  if (meta.signerName || meta.signedAt) {
    if (y < MARGIN_BOTTOM + 165) newPage()
    y -= 8
    page.drawLine({ start: { x: MARGIN_X, y }, end: { x: PAGE_W - MARGIN_X, y }, thickness: 0.8, color: black })
    y -= 24
    page.drawText('Zapis akceptacji elektronicznej / Electronic acceptance record', {
      x: MARGIN_X, y, size: 12, font, color: black,
    })
    y -= 20
    const rows: [string, string][] = [
      ['Imię i nazwisko / Full name', meta.signerName || ''],
      ['E-mail', meta.signerEmail || ''],
      ['Data urodzenia / Date of birth', meta.birthDate || ''],
      ['Obywatelstwo / Nationality', meta.nationality || ''],
      ['Adres / Address', meta.address || ''],
      ['Data i czas akceptacji / Acceptance date and time', fmtDateTime(meta.signedAt)],
      ['Adres IP / IP address', meta.ip || '—'],
    ]
    for (const [label, value] of rows) {
      if (!value) continue
      page.drawText(label, { x: MARGIN_X, y, size: 7.2, font, color: gray })
      const wrapped = wrapText(value, font, 8.5, 285)
      drawLines(page, wrapped, MARGIN_X + 220, y, font, 8.5, black)
      y -= Math.max(1, wrapped.length) * 11 + 4
    }
    if (meta.userAgent) {
      page.drawText('User agent', { x: MARGIN_X, y, size: 7.2, font, color: gray })
      const wrapped = wrapText(meta.userAgent, font, 7.2, 285).slice(0, 4)
      drawLines(page, wrapped, MARGIN_X + 220, y, font, 7.2, gray)
      y -= wrapped.length * 9 + 4
    }
  }

  const pages = pdfDoc.getPages()
  pages.forEach((p, idx) => {
    p.drawText(`FOREIGNERS.PL | ${idx + 1}`, {
      x: PAGE_W - MARGIN_X - 80,
      y: 22,
      size: 7,
      font,
      color: gray,
    })
  })

  return pdfDoc.save()
}
