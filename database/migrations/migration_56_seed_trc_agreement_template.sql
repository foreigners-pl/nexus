-- Migration 56: Seed the production TRC Takeover agreement template
-- Seed the first production-ready template. Other migrated services are
-- auto-seeded with the generic template the first time they are generated.
INSERT INTO agreement_templates (service_id, name, html)
SELECT s.id, 'TRC Takeover service agreement', $template$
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
<li>W przypadku pakietu TRC Takeover od wynagrodzenia brutto w wysokości {{total_fee_pl}} PLN odlicza się pełną wartość konsultacji, tj. 349,00 PLN, obejmującą 249,00 PLN faktycznie zapłacone przez Klienta oraz 100,00 PLN rabatu udzielonego z uwagi na udział dwóch klientów w konsultacji. Do zapłaty pozostaje {{balance_due_pl}} PLN brutto, w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>Gross fee for the selected package: TRC Takeover – PLN 2,299.00; TRC Takeover + complaint – PLN 3,600.00; All Inclusive – PLN 6,399.00. Payment follows the invoice and agreed payment method.</li>
<li>Optional services (gross prices): additional document submission – PLN 199.00; transfer to another voivodeship – PLN 399.00; representative’s in-person office visit – PLN 799.00 + costs; additional consultation – PLN 199.00; complaint procedure – PLN 2,599.00. Separate Client approval is required.</li>
<li>All Inclusive covers all mandatory stages, submission of 3 additional documents, one potential case transfer, 2 representative’s office visits and 3 additional consultations. Complaints are not included in this package.</li>
<li>Official fees and external costs, including travel and accommodation for visits, are borne by the Client after being informed of their expected amount.</li>
<li>For the TRC Takeover package, the full standard consultation fee of PLN 349.00 is deducted from the gross fee of PLN {{total_fee_en}}, comprising PLN 249.00 actually paid by the Client and a PLN 100.00 discount granted because two clients participated in the consultation. The outstanding gross amount of PLN {{balance_due_en}} is payable in installments:</li>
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
$template$
FROM services s
WHERE s.name = 'TRC Takeover'
  AND NOT EXISTS (
    SELECT 1 FROM agreement_templates t WHERE t.service_id = s.id
  );
