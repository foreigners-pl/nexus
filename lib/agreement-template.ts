export interface AgreementInstallmentInput {
  amount: number
  due_date?: string | null
  discount_amount?: number | null
  discount_reason?: string | null
  gross_amount?: number | null
}

export interface AgreementDiscountInput {
  amount: number
  reason: string
}

export interface AgreementRenderData {
  serviceName?: string | null
  totalFee?: number | null
  baseFee?: number | null
  discounts?: AgreementDiscountInput[] | null
  installments?: AgreementInstallmentInput[] | null
  clientName?: string | null
  clientBirthDate?: string | null
  clientNationality?: string | null
  clientAddress?: string | null
  clientEmail?: string | null
  purposeOfResidence?: string | null
  caseNumber?: string | null
  authority?: string | null
  city?: string | null
  selectedPackage?: string | null
  dataProtectionContact?: string | null
  signedAt?: string | null
}

const DATA_PROTECTION_CONTACT = 'connect@foreigners.pl'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function blank(value: string | null | undefined, underscores = 28) {
  const v = (value || '').trim()
  if (v) return `<span class="filled">${escapeHtml(v)}</span>`
  return `<span class="blank">${'_'.repeat(underscores)}</span>`
}

function money(value: number | null | undefined, locale: 'pl' | 'en') {
  const n = Number(value || 0)
  return new Intl.NumberFormat(locale === 'pl' ? 'pl-PL' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

function dateLike(value?: string | null) {
  if (!value) return ''
  const d = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  if (Number.isNaN(d.getTime())) return value
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}.${mm}.${d.getFullYear()}`
}

function dateTimeLike(value?: string | null) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

function installmentRows(installments: AgreementInstallmentInput[] | null | undefined, locale: 'pl' | 'en') {
  const rows = (installments || [])
    .filter(i => Number(i.amount) > 0)
    .map((inst, idx) => {
      const letter = LETTERS[idx] || String(idx + 1)
      const numeral = ROMAN[idx] || String(idx + 1)
      const amount = money(inst.amount, locale)
      const due = dateLike(inst.due_date)
      const text = locale === 'pl'
        ? `${letter}) ${numeral} rata: ${amount} PLN – płatna ${due || 'zgodnie z fakturą'}${due ? ' r.' : ''};`
        : `${letter}) ${numeral} installment: PLN ${amount} – due on ${due || 'the invoice due date'};`
      return `<div class="installment-line">${text}</div>`
    })
  if (rows.length) return rows.join('')
  return locale === 'pl'
    ? '<div class="installment-line">płatne jednorazowo zgodnie z fakturą.</div>'
    : '<div class="installment-line">payable in one payment according to the invoice.</div>'
}

function feeBreakdown(
  baseFee: number,
  discounts: AgreementDiscountInput[],
  finalFee: number,
  locale: 'pl' | 'en'
) {
  const rows: string[] = []
  rows.push(`<div class="fee-line"><span>${locale === 'pl' ? 'Wynagrodzenie podstawowe brutto' : 'Base gross fee'}:</span> <strong>${money(baseFee, locale)} PLN</strong></div>`)

  if (discounts.length) {
    for (const discount of discounts) {
      const label = locale === 'pl' ? 'Rabat' : 'Discount'
      rows.push(`<div class="fee-line discount-line"><span>${label} — ${escapeHtml(discount.reason)}:</span> <strong>−${money(discount.amount, locale)} PLN</strong></div>`)
    }
  } else {
    rows.push(`<div class="fee-line discount-line"><span>${locale === 'pl' ? 'Rabaty' : 'Discounts'}:</span> <strong>${locale === 'pl' ? 'brak' : 'none'}</strong></div>`)
  }

  rows.push(`<div class="fee-line fee-final"><span>${locale === 'pl' ? 'Wynagrodzenie końcowe brutto' : 'Final gross fee'}:</span> <strong>${money(finalFee, locale)} PLN</strong></div>`)
  return `<div class="fee-breakdown">${rows.join('')}</div>`
}

/** Staff-authored HTML is trusted, but strip active content before rendering it publicly. */
export function sanitizeAgreementTemplate(html: string) {
  return html
    .replace(/<\s*script[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*(iframe|object|embed|form)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'>\s]*\2/gi, '$1="#"')
}

/** Substitutes contract variables. Client-supplied values are always escaped. */
export function renderAgreementHtml(templateHtml: string, data: AgreementRenderData) {
  const discounts = (data.discounts || [])
    .map(d => ({ amount: Math.round(Number(d.amount) * 100) / 100, reason: (d.reason || '').trim() }))
    .filter(d => Number.isFinite(d.amount) && d.amount > 0 && d.reason)
  const discountTotal = discounts.reduce((sum, d) => sum + d.amount, 0)
  const storedFinalFee = data.totalFee == null ? null : Math.round(Number(data.totalFee) * 100) / 100
  const finalFee = storedFinalFee != null
    ? storedFinalFee
    : Math.max(0, Math.round((Number(data.baseFee || 0) - discountTotal) * 100) / 100)
  const baseFee = data.baseFee == null
    ? Math.round((finalFee + discountTotal) * 100) / 100
    : Math.round(Number(data.baseFee) * 100) / 100
  const balanceDue = finalFee

  const values: Record<string, string> = {
    service_name: blank(data.serviceName, 24),
    service_name_text: escapeHtml(data.serviceName || 'Selected service'),
    total_fee_pl: money(finalFee, 'pl'),
    total_fee_en: money(finalFee, 'en'),
    base_fee_pl: money(baseFee, 'pl'),
    base_fee_en: money(baseFee, 'en'),
    final_fee_pl: money(finalFee, 'pl'),
    final_fee_en: money(finalFee, 'en'),
    fee_breakdown_pl: feeBreakdown(baseFee, discounts, finalFee, 'pl'),
    fee_breakdown_en: feeBreakdown(baseFee, discounts, finalFee, 'en'),
    balance_due_pl: money(balanceDue, 'pl'),
    balance_due_en: money(balanceDue, 'en'),
    installments_pl: installmentRows(data.installments, 'pl'),
    installments_en: installmentRows(data.installments, 'en'),
    client_name: blank(data.clientName),
    client_birth_date: blank(data.clientBirthDate ? dateLike(data.clientBirthDate) : null, 12),
    client_nationality: blank(data.clientNationality, 12),
    client_address: blank(data.clientAddress, 36),
    client_email: blank(data.clientEmail, 24),
    purpose_of_residence: blank(data.purposeOfResidence, 28),
    case_number: blank(data.caseNumber, 24),
    authority: blank(data.authority, 24),
    city: blank(data.city, 24),
    selected_package: blank(data.selectedPackage, 24),
    data_protection_contact: escapeHtml(data.dataProtectionContact || DATA_PROTECTION_CONTACT),
    acceptance_datetime: blank(data.signedAt ? dateTimeLike(data.signedAt) : null, 24),
  }

  let out = sanitizeAgreementTemplate(templateHtml)
  for (const [key, value] of Object.entries(values)) {
    out = out.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), value)
  }
  // Any unknown placeholder becomes a visible blank rather than raw template syntax.
  out = out.replace(/{{\s*[a-z0-9_]+\s*}}/gi, '<span class="blank">____________________________</span>')
  return out
}

export function defaultTemplateForService(serviceName?: string | null) {
  if ((serviceName || '').toLowerCase().includes('trc takeover')) return TRC_TAKEOVER_TEMPLATE_HTML
  return GENERIC_SERVICE_TEMPLATE_HTML
}

export const DATA_PROTECTION_CONTACT_DEFAULT = DATA_PROTECTION_CONTACT

export const TRC_TAKEOVER_TEMPLATE_HTML = `
<div class="agreement-contract">
<table class="bilingual"><tbody>
<tr class="brand-row"><td>
  <div class="brand">FOREIGNERS.PL sp. z o.o.</div>
  <div>ul. 3 Maja 31/4, 40-097 Katowice</div>
  <div>KRS 0001124675 | NIP 6343044313</div>
</td><td class="lang-head"><span>POLSKI</span><span>ENGLISH</span></td></tr>
<tr class="title-row"><td><h1>UMOWA O ŚWIADCZENIE USŁUG DORADCZO-ADMINISTRACYJNYCH</h1></td><td><h1>ADVISORY AND ADMINISTRATIVE SERVICES AGREEMENT</h1></td></tr>
<tr><td>Umowa udostępniona do akceptacji elektronicznej; data zawarcia to data i czas zarejestrowane przy kliknięciu „Akceptuję”.</td><td>This Agreement is presented for electronic acceptance; its date is the date and time recorded when the Client clicks “I agree”.</td></tr>
<tr><td><p><strong>FOREIGNERS.PL spółka z ograniczoną odpowiedzialnością</strong>, ul. 3 Maja 31/4, 40-097 Katowice, Polska, KRS 0001124675, NIP 6343044313, REGON 529550774, reprezentowana przez Marcela Wieczorkowskiego, dalej „Usługodawca”,</p><p class="center">oraz</p></td><td><p><strong>FOREIGNERS.PL spółka z ograniczoną odpowiedzialnością</strong>, ul. 3 Maja 31/4, 40-097 Katowice, Poland, KRS 0001124675, NIP 6343044313, REGON 529550774, represented by Marcel Wieczorkowski, the “Service Provider”,</p><p class="center">and</p></td></tr>
<tr><td>
  Imię i nazwisko: {{client_name}}<br>
  Data urodzenia: {{client_birth_date}} Obywatelstwo: {{client_nationality}}<br>
  Adres: {{client_address}}<br>
  E-mail: {{client_email}}, dalej „Klient”.
</td><td>
  Full name: {{client_name}}<br>
  Date of birth: {{client_birth_date}} Nationality: {{client_nationality}}<br>
  Address: {{client_address}}<br>
  Email: {{client_email}}, the “Client”.
</td></tr>
<tr class="case-rows"><td>
  <strong>Przejęcie sprawy o pobyt czasowy | TRC Takeover</strong><br>
  Cel pobytu: {{purpose_of_residence}}.<br>
  Numer sprawy: {{case_number}}.<br>
  Organ: {{authority}}.<br>
  Wybrany pakiet: {{selected_package}}.
</td><td>
  <strong>Temporary residence case takeover | TRC Takeover</strong><br>
  Purpose of residence: {{purpose_of_residence}}.<br>
  Case number: {{case_number}}.<br>
  Authority: {{authority}}.<br>
  Selected package: {{selected_package}}.
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy usługę przejęcia i dalszego prowadzenia jednej istniejącej sprawy o zezwolenie na pobyt czasowy (TRC Takeover). Wstępna konsultacja z prawnikiem online (Google Meet) rozpoczyna obsługę sprawy. Weryfikacja obejmuje cel i legalność pobytu, sytuację finansową (stosownie do celu, orientacyjnie środki na 3 miesiące utrzymania i wyjazd), aktywny PESEL i Profil Zaufany, dostęp do komputera oraz numer sprawy, jeśli został nadany.</li>
<li>Pakiet podstawowy obejmuje: (a) konsultację wstępną; (b) weryfikację sprawy; (c) korektę sprawy, jeśli dotyczy; (d) umówienie wizyty na pobranie danych biometrycznych, jeśli dotyczy; (e) odbiór decyzji; (f) wsparcie przy odbiorze karty po decyzji pozytywnej; (g) sprawdzanie statusu sprawy co 3 miesiące.</li>
<li>Usługodawca przygotowuje spersonalizowane pełnomocnictwo i działa w jego granicach oraz w zakresie Umowy. Klient stawia się osobiście, gdy wymagają tego przepisy lub organ.</li>
<li>Dodatkowe składanie dokumentów (poza uzgodnioną korektą sprawy), przeniesienie sprawy do innego województwa, wizyty przedstawiciela w urzędzie, dodatkowe konsultacje i skargi wymagają odrębnego uzgodnienia, chyba że objęto je wybranym pakietem zgodnie z § 3. Odwołania, opłaty urzędowe, tłumaczenia i koszty zewnętrzne nie są wliczone.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider takes over and continues handling one existing temporary residence permit case (TRC Takeover). An initial online consultation with a lawyer (Google Meet) starts case handling. Verification covers the purpose and legality of residence, financial circumstances (depending on the purpose, indicative funds for three months of living expenses and departure), an active PESEL and Trusted Profile, access to a computer and the case number, if assigned.</li>
<li>The standard package includes: (a) initial consultation; (b) case verification; (c) case correction, if applicable; (d) arranging a biometrics appointment, if applicable; (e) decision collection; (f) assistance with card collection if approved; (g) case status follow-up every three months.</li>
<li>The Service Provider prepares a personalized power of attorney and acts within its scope and this Agreement. The Client appears in person where required by law or the authority.</li>
<li>Additional document submissions (beyond agreed case correction), transfer to another voivodeship, representative’s office visits, additional consultations and complaints require separate agreement unless covered by the selected package under § 3. Appeals, official fees, translations and external costs are excluded.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca działa z należytą starannością i informuje Klienta o istotnych czynnościach oraz korespondencji dotyczącej sprawy.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz dokumenty: ważny paszport, wizę (jeśli dotyczy pierwszego TRC), umowę o pracę lub zaświadczenie o przyjęciu na studia, akt małżeństwa lub dokument dotyczący opieki, dowód zakwaterowania lub umowę najmu, stosownie do celu pobytu. Klient odnawia paszport, jeśli traci ważność, współpracuje i stawia się osobiście, gdy jest to wymagane.</li>
<li>Brak współpracy lub opóźnienie Klienta może wpłynąć na termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider acts with due care and informs the Client of material steps and correspondence concerning the case.</li>
<li>The Client supplies truthful and complete information and documents: a valid passport, visa (for first-time TRC, if applicable), employment contract or school acceptance letter, marriage certificate or custody document, proof of accommodation or rental agreement, as relevant to the purpose of residence. The Client renews the passport if it expires, cooperates and appears in person where required.</li>
<li>The Client’s delay or lack of cooperation may affect the timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie brutto za wybrany pakiet: TRC Takeover – 2 299,00 PLN; TRC Takeover + skarga – 3 600,00 PLN; All Inclusive – 6 399,00 PLN. Płatność zgodnie z fakturą i uzgodnioną metodą płatności.</li>
<li>Usługi dodatkowe (ceny brutto): złożenie dodatkowych dokumentów – 199,00 PLN; przeniesienie do innego województwa – 399,00 PLN; osobista wizyta przedstawiciela w urzędzie – 799,00 PLN + koszty; dodatkowa konsultacja – 199,00 PLN; procedura skargowa – 2 599,00 PLN. Wymagają odrębnej akceptacji Klienta.</li>
<li>All Inclusive obejmuje wszystkie etapy podstawowe, złożenie 3 dodatkowych dokumentów, ewentualne jedno przeniesienie sprawy, 2 wizyty przedstawiciela w urzędzie oraz 3 dodatkowe konsultacje. Skarga nie jest objęta tym pakietem.</li>
<li>Opłaty urzędowe i koszty zewnętrzne, w tym koszty podróży i pobytu przy wizytach, ponosi Klient po uprzednim poinformowaniu o ich przewidywanej wysokości.</li>
<li>Wynagrodzenie brutto za wybrany pakiet przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="6">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>Gross fee for the selected package: TRC Takeover – PLN 2,299.00; TRC Takeover + complaint – PLN 3,600.00; All Inclusive – PLN 6,399.00. Payment follows the invoice and agreed payment method.</li>
<li>Optional services (gross prices): additional document submission – PLN 199.00; transfer to another voivodeship – PLN 399.00; representative’s in-person office visit – PLN 799.00 + costs; additional consultation – PLN 199.00; complaint procedure – PLN 2,599.00. Separate Client approval is required.</li>
<li>All Inclusive covers all mandatory stages, submission of 3 additional documents, one potential case transfer, 2 representative’s office visits and 3 additional consultations. Complaints are not included in this package.</li>
<li>Official fees and external costs, including travel and accommodation for visits, are borne by the Client after being informed of their expected amount.</li>
<li>The gross fee for the selected package is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="6">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje wydania zezwolenia, pozytywnej decyzji ani określonego terminu rozpatrzenia sprawy.</li>
<li>Decyzję podejmuje właściwy organ. Usługodawca nie odpowiada za decyzje lub opóźnienia organów ani skutki nieprawdziwych, niekompletnych lub spóźnionych informacji lub dokumentów Klienta. Nie ogranicza to odpowiedzialności, której nie można wyłączyć na mocy bezwzględnie obowiązujących przepisów.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory, organizational and administrative. The Service Provider does not guarantee a permit, positive decision or a particular processing time.</li>
<li>The competent authority makes the decision. The Service Provider is not responsible for decisions or delays by authorities or consequences of false, incomplete or late information or documents from the Client. This does not limit liability that cannot be excluded under mandatory law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia „Akceptuję” i obowiązuje do otrzymania karty pobytu przez Klienta lub przedstawienia Klientowi decyzji negatywnej. Ewentualne odwołanie wymaga odrębnego uzgodnienia. Po pozytywnym zakończeniu Klient otrzyma możliwość przekazania opinii.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenckich i innych bezwzględnie obowiązujących przepisów. Nadpłata podlega zwrotowi, a należność za wykonane usługi pozostaje wymagalna.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” and continues until the Client receives the residence card or is presented with a negative decision. Any appeal requires separate agreement. Following successful completion, the Client will be offered an opportunity to provide feedback.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties settle services performed in proportion to the work completed, subject to consumer rights and other mandatory law. Any overpayment will be refunded, and payment for services already performed remains due.</li>
</ol></td></tr>
<tr><td><h2>§ 6. Poufność i dane osobowe</h2>
<ol>
<li>Strony zachowują poufność informacji uzyskanych w związku z Umową, z wyjątkiem ujawnienia wymaganego prawem lub niezbędnego do wykonania usługi.</li>
<li>Administratorem danych osobowych Klienta jest FOREIGNERS.PL sp. z o.o. Dane będą przetwarzane w celu zawarcia i wykonania Umowy, obsługi sprawy oraz wypełnienia obowiązków prawnych. Szczegółowa informacja wymagana przez RODO zostanie przekazana Klientowi przed zawarciem Umowy lub wraz z nią. Kontakt w sprawach danych: {{data_protection_contact}}.</li>
<li>Klient przekazuje dane i dokumenty wyłącznie w zakresie niezbędnym do realizacji usługi.</li>
</ol></td><td><h2>§ 6. Confidentiality and personal data</h2>
<ol>
<li>The parties will keep confidential information obtained in connection with this Agreement, except where disclosure is required by law or necessary to perform the service.</li>
<li>FOREIGNERS.PL sp. z o.o. is the controller of the Client’s personal data. The data will be processed to conclude and perform this Agreement, handle the case, and comply with legal obligations. The detailed information required by the GDPR will be provided to the Client before or together with this Agreement. Data-protection contact: {{data_protection_contact}}.</li>
<li>The Client provides data and documents only to the extent necessary to perform the service.</li>
</ol></td></tr>
<tr><td><h2>§ 7. Akceptacja elektroniczna</h2>
<ol>
<li>Klient zawiera Umowę przez kliknięcie przycisku „Akceptuję” w systemie elektronicznym. Zapis systemu obejmujący datę, godzinę i identyfikację Klienta stanowi potwierdzenie akceptacji. Usługodawca udostępni Klientowi kopię Umowy w formie elektronicznej na wskazany adres e-mail.</li>
<li>Bezwzględnie obowiązujące prawa konsumenckie Klienta pozostają nienaruszone. Jeżeli przepisy wymagają przekazania przed zawarciem Umowy informacji o prawie odstąpienia, wzoru formularza lub żądania wcześniejszego rozpoczęcia usługi, Usługodawca przekaże je Klientowi odrębnie przed kliknięciem przycisku „Akceptuję”.</li>
</ol></td><td><h2>§ 7. Electronic acceptance</h2>
<ol>
<li>The Client accepts this Agreement by clicking the “I agree” button in the electronic system. The system record of the date, time and Client identification is the acceptance record. The Service Provider will provide the Client with an electronic copy of the Agreement at the email address provided.</li>
<li>The Client’s mandatory consumer rights remain unaffected. If the law requires pre-contract information about a right to withdraw, a model form or a request for early commencement, the Service Provider will provide it separately before the Client clicks “I agree”.</li>
</ol></td></tr>
<tr><td><h2>§ 8. Postanowienia końcowe</h2>
<ol>
<li>W sprawach nieuregulowanych Umową stosuje się prawo polskie, z zastrzeżeniem bezwzględnie obowiązujących przepisów chroniących konsumenta, które mają zastosowanie do Klienta.</li>
<li>Zmiany Umowy wymagają utrwalenia w formie dokumentowej, w tym w wiadomości e-mail, chyba że przepisy wymagają formy szczególnej.</li>
<li>Spory będą rozstrzygane przez sąd właściwy zgodnie z przepisami prawa. W razie rozbieżności między wersjami językowymi rozstrzygająca jest wersja polska.</li>
<li>Umowę sporządzono w wersji polskiej i angielskiej w jednym elektronicznym dokumencie. Usługodawca udostępni Klientowi kopię Umowy na trwałym nośniku.</li>
</ol></td><td><h2>§ 8. Final provisions</h2>
<ol>
<li>Matters not covered by this Agreement are governed by Polish law, subject to mandatory consumer-protection rules applicable to the Client.</li>
<li>Amendments must be recorded in documentary form, including by email, unless the law requires a specific form.</li>
<li>Disputes will be heard by the court with jurisdiction under applicable law. If the language versions differ, the Polish version prevails.</li>
<li>This Agreement is made in Polish and English in a single electronic document. The Service Provider will provide the Client with a copy on a durable medium.</li>
</ol></td></tr>
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – TRC Takeover</td></tr>
</tbody></table>
</div>
`

export const GENERIC_SERVICE_TEMPLATE_HTML = `
<div class="agreement-contract">
<table class="bilingual"><tbody>
<tr class="brand-row"><td><div class="brand">FOREIGNERS.PL sp. z o.o.</div><div>ul. 3 Maja 31/4, 40-097 Katowice</div><div>KRS 0001124675 | NIP 6343044313</div></td><td class="lang-head"><span>POLSKI</span><span>ENGLISH</span></td></tr>
<tr class="title-row"><td><h1>UMOWA O ŚWIADCZENIE USŁUG DORADCZO-ADMINISTRACYJNYCH</h1></td><td><h1>ADVISORY AND ADMINISTRATIVE SERVICES AGREEMENT</h1></td></tr>
<tr><td>Umowa udostępniona do akceptacji elektronicznej; data zawarcia to data i czas zarejestrowane przy kliknięciu „Akceptuję”.</td><td>This Agreement is presented for electronic acceptance; its date is the date and time recorded when the Client clicks “I agree”.</td></tr>
<tr><td><strong>FOREIGNERS.PL spółka z ograniczoną odpowiedzialnością</strong>, ul. 3 Maja 31/4, 40-097 Katowice, Polska, KRS 0001124675, NIP 6343044313, REGON 529550774, reprezentowana przez Marcela Wieczorkowskiego, dalej „Usługodawca”, oraz</td><td><strong>FOREIGNERS.PL spółka z ograniczoną odpowiedzialnością</strong>, ul. 3 Maja 31/4, 40-097 Katowice, Poland, KRS 0001124675, NIP 6343044313, REGON 529550774, represented by Marcel Wieczorkowski, the “Service Provider”, and</td></tr>
<tr><td>Imię i nazwisko: {{client_name}}<br>Data urodzenia: {{client_birth_date}} Obywatelstwo: {{client_nationality}}<br>Adres: {{client_address}}<br>E-mail: {{client_email}}, dalej „Klient”.</td><td>Full name: {{client_name}}<br>Date of birth: {{client_birth_date}} Nationality: {{client_nationality}}<br>Address: {{client_address}}<br>Email: {{client_email}}, the “Client”.</td></tr>
<tr class="case-rows"><td>Usługa: {{service_name}}.<br>Cel pobytu / sprawy: {{purpose_of_residence}}.<br>Numer sprawy: {{case_number}}.<br>Organ: {{authority}}.<br>Wybrany pakiet: {{selected_package}}.</td><td>Service: {{service_name}}.<br>Purpose of residence / case: {{purpose_of_residence}}.<br>Case number: {{case_number}}.<br>Authority: {{authority}}.<br>Selected package: {{selected_package}}.</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2><ol><li>Usługodawca świadczy usługę: {{service_name}}. Zakres czynności zostanie potwierdzony w korespondencji lub panelu sprawy i wykonany z należytą starannością.</li><li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje decyzji organu, wydania dokumentu ani określonego terminu.</li><li>Klient przekazuje prawdziwe i kompletne informacje oraz dokumenty, współpracuje i stawia się osobiście, gdy jest to wymagane.</li></ol></td><td><h2>§ 1. Subject and scope of the service</h2><ol><li>The Service Provider will provide the service: {{service_name}}. The scope of work will be confirmed in correspondence or the case panel and performed with due care.</li><li>The service is advisory, organizational and administrative. The Service Provider does not guarantee an authority’s decision, issuance of a document, or a particular processing time.</li><li>The Client supplies truthful and complete information and documents, cooperates, and appears in person where required.</li></ol></td></tr>
<tr><td><h2>§ 2. Wynagrodzenie i płatności</h2><ol><li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li></ol>{{fee_breakdown_pl}}<ol start="2"><li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić zgodnie z harmonogramem:</li></ol>{{installments_pl}}<ol start="3"><li>Opłaty urzędowe, tłumaczenia i koszty zewnętrzne nie są wliczone, chyba że strony uzgodniły inaczej w formie dokumentowej.</li></ol></td><td><h2>§ 2. Fee and payment</h2><ol><li>The gross fee for the service is as follows:</li></ol>{{fee_breakdown_en}}<ol start="2"><li>The final gross amount of PLN {{final_fee_en}} is payable according to this schedule:</li></ol>{{installments_en}}<ol start="3"><li>Official fees, translations and external costs are excluded unless the parties agree otherwise in documentary form.</li></ol></td></tr>
<tr><td><h2>§ 3. Poufność i dane osobowe</h2><ol><li>Strony zachowują poufność informacji uzyskanych w związku z Umową, z wyjątkiem ujawnienia wymaganego prawem lub niezbędnego do wykonania usługi.</li><li>Administratorem danych osobowych Klienta jest FOREIGNERS.PL sp. z o.o. Dane będą przetwarzane w celu zawarcia i wykonania Umowy, obsługi sprawy oraz wypełnienia obowiązków prawnych. Kontakt w sprawach danych: {{data_protection_contact}}.</li></ol></td><td><h2>§ 3. Confidentiality and personal data</h2><ol><li>The parties will keep confidential information obtained in connection with this Agreement, except where disclosure is required by law or necessary to perform the service.</li><li>FOREIGNERS.PL sp. z o.o. is the controller of the Client’s personal data. The data will be processed to conclude and perform this Agreement, handle the case, and comply with legal obligations. Data-protection contact: {{data_protection_contact}}.</li></ol></td></tr>
<tr><td><h2>§ 4. Akceptacja elektroniczna i postanowienia końcowe</h2><ol><li>Klient zawiera Umowę przez kliknięcie przycisku „Akceptuję” w systemie elektronicznym. Zapis systemu obejmujący datę, godzinę i identyfikację Klienta stanowi potwierdzenie akceptacji.</li><li>W sprawach nieuregulowanych stosuje się prawo polskie. W razie rozbieżności między wersjami językowymi rozstrzygająca jest wersja polska.</li><li>Umowę sporządzono w wersji polskiej i angielskiej w jednym elektronicznym dokumencie. Usługodawca udostępni Klientowi kopię Umowy na trwałym nośniku.</li></ol></td><td><h2>§ 4. Electronic acceptance and final provisions</h2><ol><li>The Client accepts this Agreement by clicking the “I agree” button in the electronic system. The system record of the date, time and Client identification is the acceptance record.</li><li>Matters not covered are governed by Polish law. If the language versions differ, the Polish version prevails.</li><li>This Agreement is made in Polish and English in a single electronic document. The Service Provider will provide the Client with a copy on a durable medium.</li></ol></td></tr>
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – {{service_name_text}}</td></tr>
</tbody></table>
</div>
`
