import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { DEJAVU_SANS_BASE64 } from '@/lib/pdf-font'

export interface AgreementPdfMeta {
  signerName?: string | null
  signerEmail?: string | null
  birthDate?: string | null
  nationality?: string | null
  address?: string | null
  signedAt?: string | null
  ip?: string | null
  userAgent?: string | null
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

  const colW = (PAGE_W - MARGIN_X * 2 - GUTTER) / 2
  const xLeft = MARGIN_X
  const xRight = MARGIN_X + colW + GUTTER
  const usableH = PAGE_H - MARGIN_TOP - MARGIN_BOTTOM
  const black = rgb(0.08, 0.08, 0.08)
  const gray = rgb(0.42, 0.42, 0.42)

  let page = pdfDoc.addPage([PAGE_W, PAGE_H])
  let y = PAGE_H - MARGIN_TOP
  const newPage = () => {
    page = pdfDoc.addPage([PAGE_W, PAGE_H])
    y = PAGE_H - MARGIN_TOP
  }

  const rows = extractRows(renderedHtml)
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
      drawLines(page, left.slice(offset, offset + count), xLeft, y, font, FONT_SIZE, black)
      drawLines(page, right.slice(offset, offset + count), xRight, y, font, FONT_SIZE, black)
      y -= count * LINE_H + ROW_GAP
      offset += count
      if (offset < maxLines) newPage()
    }
  })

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
