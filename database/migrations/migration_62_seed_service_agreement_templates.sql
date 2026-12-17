-- Migration 62: Seed production agreement templates for Visa Arrangement,
-- General Consultation, TRC Full Service, TRC Submission and both driving licence services.
-- Templates freeze onto agreements at generation time, so replacing them here is safe.

DELETE FROM agreement_templates WHERE service_id IN ('6accdf82-6156-4c82-a310-3cfbaaaaf5a5','e8c9abc7-6c2a-47f3-8631-307e54aef322','88c6bfe0-4499-4391-944d-09493dbdeefc','b1f4e2a0-0000-4000-8000-000000000001','b1f4e2a0-0000-4000-8000-000000000003','10a15b50-6067-4d1d-9cb9-d97366d2b271','bf716b90-63e9-47d7-8452-f4ea72baf867','5f008ac2-90ec-4eb8-823e-ba5a27154abc');

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('6accdf82-6156-4c82-a310-3cfbaaaaf5a5', 'Visa Arrangement service agreement', 'Visa Arrangement', $tpl$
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
  <strong>Obsługa wizowa | Visa Arrangement</strong><br>
  Rodzaj wizy (C/D) i cel: {{purpose_of_residence}}.<br>
  Właściwy konsulat/organ: {{authority}}.
</td><td>
  <strong>Obsługa wizowa | Visa Arrangement</strong><br>
  Visa type (C/D) and purpose: {{purpose_of_residence}}.<br>
  Competent consulate/authority: {{authority}}.
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy usługę doradczo-administracyjną dotyczącą jednej sprawy wizowej Klienta (Visa Arrangement), w zakresie uzgodnionego rodzaju i celu wizy.</li>
<li>Usługa obejmuje: (a) konsultację; (b) przygotowanie i złożenie wniosku online w zakresie dopuszczonym przez właściwy system; (c) pomoc w umówieniu rozmowy wizowej; (d) wsparcie dotyczące decyzji wizowej.</li>
<li>Weryfikacja obejmuje okoliczności istotne dla sprawy, w tym karalność oraz zakazy wjazdu do UE lub strefy Schengen, które mogą zwiększyć ryzyko odmowy. Klient osobiście wykonuje czynności wymagane przez organ, w tym stawia się na rozmowę i pobranie danych biometrycznych, jeżeli są wymagane.</li>
<li>Dokumenty wymagane zależnie od rodzaju wizy i organu obejmują paszport, aktualne kolorowe zdjęcie biometryczne 35 × 45 mm, ubezpieczenie medyczne (zgodnie z wymaganiami, w protokole 30 000 EUR), potwierdzenie zakwaterowania, transportu i środków finansowych. Szczegółowe wymagania, w tym ważność paszportu, podlegają weryfikacji dla danej sprawy.</li>
<li>Opłaty wizowe, tłumaczenia, ubezpieczenie, transport, zakwaterowanie, odwołania i inne czynności poza zakresem usługi wymagają odrębnego uzgodnienia lub są ponoszone przez Klienta.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider provides advisory and administrative assistance for one visa case (Visa Arrangement), for the agreed visa type and purpose.</li>
<li>The service includes: (a) consultation; (b) preparation and online submission of the application to the extent permitted by the relevant system; (c) assistance with arranging a visa interview; (d) assistance concerning the visa decision.</li>
<li>Verification covers relevant circumstances, including criminal records and EU or Schengen entry bans, which may increase the risk of refusal. The Client personally completes steps required by the authority, including attending interviews and providing biometrics where required.</li>
<li>Documents required depending on visa type and authority include a passport, a recent colour biometric photo (35 × 45 mm), medical insurance (as required; EUR 30,000 in the protocol), proof of accommodation, transport and financial means. Detailed requirements, including passport validity, are checked for the individual case.</li>
<li>Visa fees, translations, insurance, transport, accommodation, appeals and other activities outside the service scope require separate agreement or are borne by the Client.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca wykonuje usługę z należytą starannością, informuje Klienta o wymaganych dokumentach i istotnych czynnościach dotyczących sprawy.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz czytelne i aktualne dokumenty, informuje o zmianach, współpracuje w rozsądnym terminie i stawia się osobiście, gdy jest to wymagane.</li>
<li>Usługodawca może oprzeć się na informacjach przekazanych przez Klienta. Brak współpracy może wpłynąć na termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider performs the service with due care and informs the Client about required documents and material steps concerning the case.</li>
<li>The Client supplies truthful and complete information and legible, current documents, reports changes, cooperates within a reasonable time and appears in person where required.</li>
<li>The Service Provider may rely on information supplied by the Client. Lack of cooperation may affect the timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="2">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}<ol start="3">
<li>Płatność przelewem następuje na rachunek wskazany na fakturze lub w odrębnej informacji.</li>
<li>Koszty wskazane w § 1 ust. 5 nie są wliczone w wynagrodzenie. Dodatkowe usługi wymagają uprzedniego uzgodnienia ceny i zakresu.</li>
</ol></td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The gross fee for the service is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="2">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}<ol start="3">
<li>Bank transfers are made to the account stated on the invoice or in separate payment instructions.</li>
<li>Costs listed in § 1(5) are excluded from the fee. Additional services require prior agreement on price and scope.</li>
</ol></td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje wydania wizy, dostępności terminu rozmowy ani określonego terminu rozpatrzenia sprawy.</li>
<li>Decyzję podejmuje właściwy organ. Usługodawca nie odpowiada za decyzje lub opóźnienia organów ani za skutki nieprawdziwych, niekompletnych lub spóźnionych informacji Klienta. Nie ogranicza to odpowiedzialności, której nie można wyłączyć na mocy prawa.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory, organizational and administrative. The Service Provider does not guarantee visa issuance, interview availability or a particular processing time.</li>
<li>The competent authority makes the decision. The Service Provider is not responsible for decisions or delays by authorities or consequences of false, incomplete or late information from the Client. This does not limit liability that cannot be excluded by law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia „Akceptuję” i obowiązuje do przekazania Klientowi informacji o wyniku postępowania wizowego oraz wykonania uzgodnionego wsparcia dotyczącego decyzji. Odwołania nie są objęte zakresem.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenta. Nadpłata podlega zwrotowi, a należność za wykonane usługi pozostaje wymagalna.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” and continues until the Client is informed of the visa outcome and the agreed decision-related assistance is completed. Appeals are outside the scope.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties settle services performed in proportion to the work completed, subject to consumer rights. Any overpayment will be refunded and payment for services already performed remains due.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – Visa Arrangement</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('e8c9abc7-6c2a-47f3-8631-307e54aef322', 'General Consultation service agreement', 'General Consultation', $tpl$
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
  <strong>Konsultacja ogólna | General Consultation</strong><br>
  Przedmiot konsultacji: {{purpose_of_residence}}.
</td><td>
  <strong>Konsultacja ogólna | General Consultation</strong><br>
  Consultation topic: {{purpose_of_residence}}.
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy na rzecz Klienta usługę doradczą (General Consultation) w formie jednej konsultacji online trwającej 60 minut.</li>
<li>Usługa obejmuje: (a) rozpoznanie dostępnych rozwiązań i potencjalnych ryzyk; (b) wyjaśnienie procedur prawnych lub wymaganych usług; (c) opracowanie planu działania wraz z rekomendowanymi kolejnymi krokami.</li>
<li>Dodatkowa analiza prawna może zostać wykonana w razie potrzeby po odrębnym uzgodnieniu zakresu, terminu i wynagrodzenia z Klientem.</li>
<li>Usługa nie obejmuje prowadzenia postępowania, reprezentacji przed organami, składania wniosków ani innych czynności wykonawczych. Ich realizacja wymaga odrębnego uzgodnienia.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider provides the Client with an advisory service (General Consultation) in the form of one 60-minute online consultation.</li>
<li>The service includes: (a) identifying available solutions and potential risks; (b) explaining legal procedures or required services; (c) drafting an action plan with recommended next steps.</li>
<li>Additional legal research may be carried out where needed, subject to separate agreement with the Client on scope, timing and fee.</li>
<li>The service excludes case handling, representation before authorities, application submissions and other implementation activities. These require a separate agreement.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca wykonuje usługę z należytą starannością w oparciu o informacje przekazane przez Klienta.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz dokumenty istotne dla konsultacji i zapewnia możliwość udziału w spotkaniu online w uzgodnionym terminie.</li>
<li>Brak współpracy lub niekompletne informacje mogą wpłynąć na zakres i termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider performs the service with due care based on information supplied by the Client.</li>
<li>The Client supplies truthful and complete information and documents relevant to the consultation and ensures availability for the online meeting at the agreed time.</li>
<li>Lack of cooperation or incomplete information may affect the scope and timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie brutto za konsultację (w tym VAT według właściwej stawki) przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="2">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić zgodnie z fakturą i uzgodnioną metodą płatności, w ratach:</li>
</ol>{{installments_pl}}<ol start="3">
<li>Dodatkowa analiza prawna nie jest objęta wynagrodzeniem podstawowym. Jej cena i zakres wymagają uprzedniej akceptacji Klienta.</li>
<li>Inne usługi oraz koszty zewnętrzne nie są wliczone w wynagrodzenie.</li>
</ol></td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The gross consultation fee (including VAT at the applicable rate) is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="2">
<li>The final gross amount of PLN {{final_fee_en}} is payable in accordance with the invoice and agreed payment method, in installments:</li>
</ol>{{installments_en}}<ol start="3">
<li>Additional legal research is not included in the standard fee. Its price and scope require prior Client approval.</li>
<li>Other services and external costs are not included in the fee.</li>
</ol></td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy. Rekomendacje opierają się na informacjach dostępnych w czasie konsultacji. Usługodawca nie gwarantuje określonego wyniku ani decyzji organu.</li>
<li>Usługodawca nie odpowiada za skutki nieprawdziwych lub niekompletnych informacji przekazanych przez Klienta. Postanowienie to nie ogranicza odpowiedzialności, której nie można wyłączyć na mocy bezwzględnie obowiązujących przepisów.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory. Recommendations are based on information available at the time of consultation. The Service Provider does not guarantee any particular outcome or authority decision.</li>
<li>The Service Provider is not responsible for consequences of false or incomplete information supplied by the Client. This clause does not limit liability that cannot be excluded under mandatory law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia przez Klienta przycisku „Akceptuję” i obowiązuje do przeprowadzenia konsultacji oraz przekazania planu działania, a w razie uzgodnienia dodatkowej analizy – do jej wykonania.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenckich i innych bezwzględnie obowiązujących przepisów. Nadpłata podlega zwrotowi.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” and continues until the consultation has been held and the action plan provided, and, if additional research is agreed, until it is completed.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties settle services performed in proportion to the work completed, subject to consumer rights and other mandatory law. Any overpayment will be refunded.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – General Consultation</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('88c6bfe0-4499-4391-944d-09493dbdeefc', 'TRC Service service agreement', 'TRC Service', $tpl$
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
  <strong>Pełna obsługa sprawy o pobyt czasowy | TRC Full Service</strong><br>
  Cel pobytu: {{purpose_of_residence}}.<br>
  Organ: {{authority}}.<br>
  Wybrany pakiet: {{selected_package}}.
</td><td>
  <strong>Pełna obsługa sprawy o pobyt czasowy | TRC Full Service</strong><br>
  Purpose of residence: {{purpose_of_residence}}.<br>
  Authority: {{authority}}.<br>
  Selected package: {{selected_package}}.
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy usługę pełnej obsługi jednej sprawy o zezwolenie na pobyt czasowy (TRC Full Service). Wstępna konsultacja z prawnikiem online (Google Meet) rozpoczyna obsługę sprawy. Weryfikacja obejmuje cel i legalność pobytu, sytuację finansową (stosownie do celu, orientacyjnie środki na 3 miesiące utrzymania i wyjazd), aktywny PESEL i Profil Zaufany oraz dostęp do komputera.</li>
<li>Pakiet podstawowy obejmuje: (a) konsultację wstępną; (b) przygotowanie i złożenie wniosku; (c) umówienie wizyty na pobranie danych biometrycznych; (d) odbiór decyzji; (e) wsparcie przy odbiorze karty po decyzji pozytywnej; (f) sprawdzanie statusu sprawy co 3 miesiące.</li>
<li>Usługodawca przygotowuje spersonalizowane pełnomocnictwo i działa w jego granicach oraz w zakresie Umowy. Klient stawia się osobiście, gdy wymagają tego przepisy lub organ.</li>
<li>Dodatkowe składanie dokumentów, przeniesienie sprawy do innego województwa, wizyty przedstawiciela w urzędzie, dodatkowe konsultacje i skargi wymagają odrębnego uzgodnienia, chyba że objęto je wybranym pakietem zgodnie z § 3. Odwołania, opłaty urzędowe, tłumaczenia i koszty zewnętrzne nie są wliczone.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider provides full support for one temporary residence permit case (TRC Full Service). An initial online consultation with a lawyer (Google Meet) starts case handling. Verification covers the purpose and legality of residence, financial circumstances (depending on the purpose, indicative funds for three months of living expenses and departure), an active PESEL and Trusted Profile and access to a computer.</li>
<li>The standard package includes: (a) initial consultation; (b) preparation and submission of the application; (c) arranging a biometrics appointment; (d) decision collection; (e) assistance with card collection if approved; (f) case status follow-up every three months.</li>
<li>The Service Provider prepares a personalized power of attorney and acts within its scope and this Agreement. The Client appears in person where required by law or the authority.</li>
<li>Additional document submissions, transfer to another voivodeship, representative’s office visits, additional consultations and complaints require separate agreement unless covered by the selected package under § 3. Appeals, official fees, translations and external costs are excluded.</li>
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
<li>Wynagrodzenie brutto za wybrany pakiet: TRC Full Service – 2 599,00 PLN; TRC Full Service + skarga – 3 999,00 PLN; All Inclusive – 6 399,00 PLN. Płatność zgodnie z fakturą i uzgodnioną metodą płatności.</li>
<li>Usługi dodatkowe (ceny brutto): złożenie dodatkowych dokumentów – 199,00 PLN; przeniesienie do innego województwa – 399,00 PLN; osobista wizyta przedstawiciela w urzędzie – 799,00 PLN + koszty; dodatkowa konsultacja – 199,00 PLN; procedura skargowa – 2 599,00 PLN. Wymagają odrębnej akceptacji Klienta.</li>
<li>All Inclusive obejmuje wszystkie etapy podstawowe, złożenie 3 dodatkowych dokumentów, ewentualne jedno przeniesienie sprawy, 2 wizyty przedstawiciela w urzędzie oraz 3 dodatkowe konsultacje. Skarga nie jest objęta tym pakietem.</li>
<li>Opłaty urzędowe i koszty zewnętrzne, w tym koszty podróży i pobytu przy wizytach, ponosi Klient po uprzednim poinformowaniu o ich przewidywanej wysokości.</li>
<li>Wynagrodzenie brutto za wybrany pakiet przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="6">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>Gross fee for the selected package: TRC Full Service – PLN 2,599.00; TRC Full Service + complaint – PLN 3,999.00; All Inclusive – PLN 6,399.00. Payment follows the invoice and agreed payment method.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – TRC Full Service</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('b1f4e2a0-0000-4000-8000-000000000001', 'TRC Submission service agreement', 'TRC Submission', $tpl$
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
  <strong>Złożenie wniosku o pobyt czasowy | TRC Submission</strong><br>
  Cel pobytu: {{purpose_of_residence}}. Miasto prowadzenia sprawy: {{city}}.<br>
  
</td><td>
  <strong>Złożenie wniosku o pobyt czasowy | TRC Submission</strong><br>
  Purpose of residence: {{purpose_of_residence}}. City handling the case: {{city}}.<br>
  
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy usługę doradczo-administracyjną dotyczącą przygotowania i złożenia jednego wniosku o zezwolenie na pobyt czasowy (TRC Submission). Wstępna konsultacja z prawnikiem odbywa się online (Google Meet) i rozpoczyna obsługę sprawy. Weryfikacja obejmuje cel i legalność pobytu, sytuację finansową (w zależności od celu, orientacyjnie środki na 3 miesiące utrzymania oraz wyjazd), aktywny PESEL i Profil Zaufany oraz dostęp do komputera.</li>
<li>Usługa podstawowa obejmuje: (a) konsultację wstępną; (b) przygotowanie spersonalizowanego pełnomocnictwa; (c) przygotowanie i złożenie wniosku online lub pocztą, zależnie od właściwej procedury; (d) wskazówki dotyczące dalszych etapów przekazane podczas składania wniosku.</li>
<li>Klient dokonuje czynności osobiście, gdy jest to wymagane. Usługodawca działa wyłącznie w granicach udzielonego pełnomocnictwa i zakresu Umowy.</li>
<li>Pakiet nie obejmuje dalszej obsługi sprawy, uzupełniania dokumentów, przeniesienia sprawy, wizyt w urzędzie, dodatkowych konsultacji, odwołań ani skarg. Opłaty urzędowe, tłumaczenia, koszty podróży, pobytu i inne koszty zewnętrzne nie są wliczone. Dodatkowe usługi wymagają uprzedniego uzgodnienia.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider provides advisory and administrative assistance with preparing and filing one temporary residence permit application (TRC Submission). An initial online consultation with a lawyer (Google Meet) starts the case. Eligibility verification covers the purpose and legality of residence, financial circumstances (depending on the purpose, indicative funds for three months of living expenses and departure costs), an active PESEL and Trusted Profile, and access to a computer.</li>
<li>The standard service includes: (a) an initial consultation; (b) preparation of a personalized power of attorney; (c) preparation and initial filing of the application online or by post, depending on the applicable procedure; (d) advice on subsequent steps provided during initial submission.</li>
<li>The Client must act in person where required. The Service Provider acts only within the scope of the granted power of attorney and this Agreement.</li>
<li>The package excludes subsequent case handling, additional document submissions, case transfers, office visits, additional consultations, appeals and complaints. Official fees, translations, travel, accommodation and other external costs are excluded. Additional services require prior agreement.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca działa z należytą starannością i informuje Klienta o istotnych czynnościach w ramach usługi.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz dokumenty: ważny paszport, wizę (przy pierwszym TRC, jeśli dotyczy), umowę o pracę lub zaświadczenie o przyjęciu na studia, akt małżeństwa lub dokument dotyczący opieki, dowód zakwaterowania lub umowę najmu, stosownie do celu pobytu. Klient odnawia paszport, jeśli traci ważność w toku sprawy, współpracuje i stawia się osobiście, gdy jest to wymagane.</li>
<li>Brak współpracy lub opóźnienie Klienta może wpłynąć na termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider acts with due care and informs the Client of material steps within the service.</li>
<li>The Client provides truthful and complete information and documents: a valid passport, visa (for first-time TRC, where applicable), employment contract or school acceptance letter, marriage certificate or custody document, proof of accommodation or rental agreement, as relevant to the purpose of residence. The Client renews the passport if it expires during the case, cooperates and appears in person where required.</li>
<li>The Client’s delay or lack of cooperation may affect the timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="2">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić zgodnie z fakturą i uzgodnioną metodą płatności, w ratach:</li>
</ol>{{installments_pl}}<ol start="3">
<li>Usługi dodatkowe (ceny brutto): złożenie dodatkowych dokumentów na wniosek Klienta lub wezwanie urzędu – 199,00 PLN; przeniesienie sprawy do innego miasta – 399,00 PLN; osobiste stawiennictwo przedstawiciela w urzędzie – 799,00 PLN plus koszty podróży i pobytu; dodatkowa konsultacja dotycząca sprawy – 199,00 PLN. Usługi te wymagają odrębnej akceptacji Klienta.</li>
<li>Opłaty urzędowe i koszty wskazane w § 1 ust. 4 ponosi Klient po uprzednim poinformowaniu o ich przewidywanej wysokości.</li>
</ol></td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The gross fee for the service is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="2">
<li>The final gross amount of PLN {{final_fee_en}} is payable according to the invoice and agreed payment method, in installments:</li>
</ol>{{installments_en}}<ol start="3">
<li>Optional services (gross prices): submission of additional documents at the Client’s or authority’s request – PLN 199.00; transfer of the case to another city – PLN 399.00; representative’s in-person attendance at the authority – PLN 799.00 plus travel and accommodation costs; additional consultation concerning the case – PLN 199.00. These services require separate Client approval.</li>
<li>Official fees and costs listed in § 1(4) are borne by the Client after being informed of their expected amount.</li>
</ol></td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje wydania zezwolenia, pozytywnej decyzji ani określonego terminu rozpatrzenia sprawy.</li>
<li>Decyzję podejmuje właściwy organ administracji. Usługodawca nie odpowiada za decyzje lub opóźnienia organów ani za skutki nieprawdziwych, niekompletnych lub spóźnionych informacji lub dokumentów Klienta. Postanowienie to nie ogranicza odpowiedzialności, której nie można wyłączyć na mocy bezwzględnie obowiązujących przepisów.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory, organizational and administrative. The Service Provider does not guarantee that a permit will be issued, a positive decision or a particular processing time.</li>
<li>The competent public authority makes the decision. The Service Provider is not responsible for decisions or delays by authorities or for the consequences of false, incomplete or late information or documents from the Client. This clause does not limit liability that cannot be excluded under mandatory law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia przez Klienta przycisku „Akceptuję” i obowiązuje do skutecznego złożenia wniosku. Dalsze prowadzenie postępowania nie jest objęte pakietem. Klient otrzyma możliwość przekazania opinii o usłudze.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane do tego czasu świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenckich i innych bezwzględnie obowiązujących przepisów. Nadpłata podlega zwrotowi, a należność za wykonane usługi pozostaje wymagalna.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” and continues until the application is successfully submitted. Subsequent case handling is outside the package. The Client will be offered an opportunity to provide feedback.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties will settle services performed up to that point in proportion to the work completed, subject to consumer rights and other mandatory law. Any overpayment will be refunded, and payment for services already performed remains due.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – TRC Submission</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('b1f4e2a0-0000-4000-8000-000000000003', 'Driving License - Conversion service agreement', 'Driving License - Conversion', $tpl$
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
  <strong>Wymiana zagranicznego prawa jazdy na polskie | Foreign driving licence exchange</strong><br>
  Sprawa dotyczy wymiany zagranicznego prawa jazdy. Miasto prowadzenia sprawy: {{city}}. 
</td><td>
  <strong>Wymiana zagranicznego prawa jazdy na polskie | Foreign driving licence exchange</strong><br>
  The case concerns the exchange of a foreign driving licence. City handling the case: {{city}}. 
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy na rzecz Klienta usługę doradczo-administracyjną dotyczącą wymiany zagranicznego prawa jazdy na polskie, w ramach jednej sprawy. Wstępna weryfikacja obejmuje pobyt w Polsce przez co najmniej 6 miesięcy, dokumenty potwierdzające pobyt oraz, w razie konieczności zdawania egzaminu, znajomość języka akceptowanego na egzaminie.</li>
<li>Usługa podstawowa obejmuje: (a) przygotowanie wniosku; (b) indywidualne instrukcje dotyczące procedury w mieście Klienta; (c) przygotowanie pełnomocnictwa; (d) obsługę przychodzącej korespondencji dotyczącej sprawy.</li>
<li>Klient stawia się osobiście przed organem, jeśli jest to wymagane. Usługodawca działa jako pełnomocnik wyłącznie w zakresie odrębnie udzielonego pełnomocnictwa.</li>
<li>Usługi dodatkowe, po uzgodnieniu z Klientem, obejmują tłumaczenie prawa jazdy i umówienie badania lekarskiego. Wynagrodzenie podstawowe nie obejmuje opłat urzędowych, kosztów badań i egzaminów, tłumaczeń, podróży, kuriera, odwołań ani skarg. Inne usługi wymagają odrębnego uzgodnienia.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider will provide advisory and administrative assistance with exchanging a foreign driving licence for a Polish licence, for one case. Initial eligibility verification covers residence in Poland for at least 6 months, evidence of residence and, where an examination is required, knowledge of a language accepted for that examination.</li>
<li>The standard service includes: (a) application preparation; (b) instructions tailored to the procedure in the Client’s city; (c) preparation of a power of attorney; (d) handling incoming correspondence concerning the case.</li>
<li>The Client must appear before the authority in person where required. The Service Provider acts as representative only within the scope of a separately granted power of attorney.</li>
<li>Optional services, subject to agreement with the Client, include driving licence translation and scheduling a medical examination. The standard fee excludes official fees, medical and examination costs, translations, travel, courier costs, appeals and complaints. Other services require separate agreement.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca działa z należytą starannością i informuje Klienta o istotnych czynnościach i korespondencji.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz wymagane dokumenty: aktualne prawo jazdy, tłumaczenie na język polski, zaświadczenie lekarskie, ważny paszport, ważną kartę pobytu, zdjęcie biometryczne oraz dowód pobytu w Polsce (np. umowę najmu lub zameldowanie), stosownie do wymagań sprawy. Klient współpracuje, informuje o zmianach i stawia się osobiście, gdy jest to wymagane.</li>
<li>Brak współpracy lub opóźnienie Klienta może wpłynąć na termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider acts with due care and informs the Client of material steps and correspondence.</li>
<li>The Client provides truthful and complete information and required documents: current driving licence, Polish translation, medical certificate, valid passport, valid residence card, biometric photo and evidence of residence in Poland (e.g. tenancy agreement or address registration), as applicable to the case. The Client cooperates, reports changes and appears in person where required.</li>
<li>The Client’s delay or lack of cooperation may affect the timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie za usługę podstawową wynosi {{base_fee_pl}} PLN brutto. Płatność następuje zgodnie z wystawioną fakturą, wybraną i uzgodnioną z Klientem metodą płatności.</li>
<li>Usługi dodatkowe: tłumaczenie aktualnego prawa jazdy (języki standardowe) – 249,00 PLN brutto; umówienie badania lekarskiego – 199,00 PLN brutto. Usługi te są realizowane wyłącznie po akceptacji przez Klienta ich zakresu i ceny. Cena tłumaczenia innych języków wymaga odrębnego uzgodnienia.</li>
<li>Opłaty urzędowe i pozostałe koszty wskazane w § 1 ust. 4 nie są wliczone w wynagrodzenie podstawowe. Klient ponosi je po uprzednim poinformowaniu o ich przewidywanej wysokości.</li>
<li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="5">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The standard service fee is PLN {{base_fee_en}} gross. Payment is made in accordance with the invoice, using the payment method selected and agreed with the Client.</li>
<li>Optional services: translation of the current driving licence (standard languages) – PLN 249.00 gross; scheduling a medical examination – PLN 199.00 gross. These services are performed only after the Client accepts their scope and price. Translation prices for other languages require separate agreement.</li>
<li>Official fees and other costs listed in § 1(4) are not included in the standard fee. The Client bears them after being informed of their expected amount.</li>
<li>The gross fee for the service is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="5">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje wydania polskiego prawa jazdy, pozytywnej decyzji ani określonego terminu rozpatrzenia sprawy.</li>
<li>Decyzję podejmuje właściwy organ administracji. Usługodawca nie odpowiada za decyzje lub opóźnienia organów ani za skutki nieprawdziwych, niekompletnych lub spóźnionych informacji lub dokumentów Klienta. Postanowienie to nie ogranicza odpowiedzialności, której nie można wyłączyć na mocy bezwzględnie obowiązujących przepisów.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory, organizational and administrative. The Service Provider does not guarantee that a Polish driving licence will be issued, that the decision will be positive, or that the case will be decided within a particular time.</li>
<li>The competent public authority makes the decision. The Service Provider is not responsible for decisions or delays by authorities or for the consequences of false, incomplete or late information or documents from the Client. This clause does not limit liability that cannot be excluded under mandatory law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia przez Klienta przycisku „Akceptuję” w systemie elektronicznej akceptacji i obowiązuje do odbioru polskiego prawa jazdy lub, w razie jego niewydania, do zakończenia postępowania objętego Umową. Zakres nie obejmuje postępowania odwoławczego.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane do tego czasu świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenckich i innych bezwzględnie obowiązujących przepisów. Nadpłata podlega zwrotowi, a należność za wykonane usługi pozostaje wymagalna.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” in the electronic acceptance system and continues until the Polish driving licence is collected or, if it is not issued, until the procedure covered by this Agreement concludes. Appeals are outside the agreed scope.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties will settle services performed up to that point in proportion to the work completed, subject to consumer rights and other mandatory law. Any overpayment will be refunded, and payment for services already performed remains due.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – Driving licence exchange</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('10a15b50-6067-4d1d-9cb9-d97366d2b271', 'Driving License Conversion (EU) service agreement', 'Driving License Conversion (EU)', $tpl$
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
  <strong>Wymiana zagranicznego prawa jazdy na polskie | Foreign driving licence exchange</strong><br>
  Sprawa dotyczy wymiany zagranicznego prawa jazdy. Miasto prowadzenia sprawy: {{city}}. 
</td><td>
  <strong>Wymiana zagranicznego prawa jazdy na polskie | Foreign driving licence exchange</strong><br>
  The case concerns the exchange of a foreign driving licence. City handling the case: {{city}}. 
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy na rzecz Klienta usługę doradczo-administracyjną dotyczącą wymiany zagranicznego prawa jazdy na polskie, w ramach jednej sprawy. Wstępna weryfikacja obejmuje pobyt w Polsce przez co najmniej 6 miesięcy, dokumenty potwierdzające pobyt oraz, w razie konieczności zdawania egzaminu, znajomość języka akceptowanego na egzaminie.</li>
<li>Usługa podstawowa obejmuje: (a) przygotowanie wniosku; (b) indywidualne instrukcje dotyczące procedury w mieście Klienta; (c) przygotowanie pełnomocnictwa; (d) obsługę przychodzącej korespondencji dotyczącej sprawy.</li>
<li>Klient stawia się osobiście przed organem, jeśli jest to wymagane. Usługodawca działa jako pełnomocnik wyłącznie w zakresie odrębnie udzielonego pełnomocnictwa.</li>
<li>Usługi dodatkowe, po uzgodnieniu z Klientem, obejmują tłumaczenie prawa jazdy i umówienie badania lekarskiego. Wynagrodzenie podstawowe nie obejmuje opłat urzędowych, kosztów badań i egzaminów, tłumaczeń, podróży, kuriera, odwołań ani skarg. Inne usługi wymagają odrębnego uzgodnienia.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider will provide advisory and administrative assistance with exchanging a foreign driving licence for a Polish licence, for one case. Initial eligibility verification covers residence in Poland for at least 6 months, evidence of residence and, where an examination is required, knowledge of a language accepted for that examination.</li>
<li>The standard service includes: (a) application preparation; (b) instructions tailored to the procedure in the Client’s city; (c) preparation of a power of attorney; (d) handling incoming correspondence concerning the case.</li>
<li>The Client must appear before the authority in person where required. The Service Provider acts as representative only within the scope of a separately granted power of attorney.</li>
<li>Optional services, subject to agreement with the Client, include driving licence translation and scheduling a medical examination. The standard fee excludes official fees, medical and examination costs, translations, travel, courier costs, appeals and complaints. Other services require separate agreement.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca działa z należytą starannością i informuje Klienta o istotnych czynnościach i korespondencji.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz wymagane dokumenty: aktualne prawo jazdy, tłumaczenie na język polski, zaświadczenie lekarskie, ważny paszport, ważną kartę pobytu, zdjęcie biometryczne oraz dowód pobytu w Polsce (np. umowę najmu lub zameldowanie), stosownie do wymagań sprawy. Klient współpracuje, informuje o zmianach i stawia się osobiście, gdy jest to wymagane.</li>
<li>Brak współpracy lub opóźnienie Klienta może wpłynąć na termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider acts with due care and informs the Client of material steps and correspondence.</li>
<li>The Client provides truthful and complete information and required documents: current driving licence, Polish translation, medical certificate, valid passport, valid residence card, biometric photo and evidence of residence in Poland (e.g. tenancy agreement or address registration), as applicable to the case. The Client cooperates, reports changes and appears in person where required.</li>
<li>The Client’s delay or lack of cooperation may affect the timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie za usługę podstawową wynosi {{base_fee_pl}} PLN brutto. Płatność następuje zgodnie z wystawioną fakturą, wybraną i uzgodnioną z Klientem metodą płatności.</li>
<li>Usługi dodatkowe: tłumaczenie aktualnego prawa jazdy (języki standardowe) – 249,00 PLN brutto; umówienie badania lekarskiego – 199,00 PLN brutto. Usługi te są realizowane wyłącznie po akceptacji przez Klienta ich zakresu i ceny. Cena tłumaczenia innych języków wymaga odrębnego uzgodnienia.</li>
<li>Opłaty urzędowe i pozostałe koszty wskazane w § 1 ust. 4 nie są wliczone w wynagrodzenie podstawowe. Klient ponosi je po uprzednim poinformowaniu o ich przewidywanej wysokości.</li>
<li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="5">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The standard service fee is PLN {{base_fee_en}} gross. Payment is made in accordance with the invoice, using the payment method selected and agreed with the Client.</li>
<li>Optional services: translation of the current driving licence (standard languages) – PLN 249.00 gross; scheduling a medical examination – PLN 199.00 gross. These services are performed only after the Client accepts their scope and price. Translation prices for other languages require separate agreement.</li>
<li>Official fees and other costs listed in § 1(4) are not included in the standard fee. The Client bears them after being informed of their expected amount.</li>
<li>The gross fee for the service is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="5">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje wydania polskiego prawa jazdy, pozytywnej decyzji ani określonego terminu rozpatrzenia sprawy.</li>
<li>Decyzję podejmuje właściwy organ administracji. Usługodawca nie odpowiada za decyzje lub opóźnienia organów ani za skutki nieprawdziwych, niekompletnych lub spóźnionych informacji lub dokumentów Klienta. Postanowienie to nie ogranicza odpowiedzialności, której nie można wyłączyć na mocy bezwzględnie obowiązujących przepisów.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory, organizational and administrative. The Service Provider does not guarantee that a Polish driving licence will be issued, that the decision will be positive, or that the case will be decided within a particular time.</li>
<li>The competent public authority makes the decision. The Service Provider is not responsible for decisions or delays by authorities or for the consequences of false, incomplete or late information or documents from the Client. This clause does not limit liability that cannot be excluded under mandatory law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia przez Klienta przycisku „Akceptuję” w systemie elektronicznej akceptacji i obowiązuje do odbioru polskiego prawa jazdy lub, w razie jego niewydania, do zakończenia postępowania objętego Umową. Zakres nie obejmuje postępowania odwoławczego.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane do tego czasu świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenckich i innych bezwzględnie obowiązujących przepisów. Nadpłata podlega zwrotowi, a należność za wykonane usługi pozostaje wymagalna.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” in the electronic acceptance system and continues until the Polish driving licence is collected or, if it is not issued, until the procedure covered by this Agreement concludes. Appeals are outside the agreed scope.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties will settle services performed up to that point in proportion to the work completed, subject to consumer rights and other mandatory law. Any overpayment will be refunded, and payment for services already performed remains due.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – Driving licence exchange</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('bf716b90-63e9-47d7-8452-f4ea72baf867', 'Driving License Conversion (Non-EU) service agreement', 'Driving License Conversion (Non-EU)', $tpl$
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
  <strong>Wymiana zagranicznego prawa jazdy na polskie | Foreign driving licence exchange</strong><br>
  Sprawa dotyczy wymiany zagranicznego prawa jazdy. Miasto prowadzenia sprawy: {{city}}. 
</td><td>
  <strong>Wymiana zagranicznego prawa jazdy na polskie | Foreign driving licence exchange</strong><br>
  The case concerns the exchange of a foreign driving licence. City handling the case: {{city}}. 
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy na rzecz Klienta usługę doradczo-administracyjną dotyczącą wymiany zagranicznego prawa jazdy na polskie, w ramach jednej sprawy. Wstępna weryfikacja obejmuje pobyt w Polsce przez co najmniej 6 miesięcy, dokumenty potwierdzające pobyt oraz, w razie konieczności zdawania egzaminu, znajomość języka akceptowanego na egzaminie.</li>
<li>Usługa podstawowa obejmuje: (a) przygotowanie wniosku; (b) indywidualne instrukcje dotyczące procedury w mieście Klienta; (c) przygotowanie pełnomocnictwa; (d) obsługę przychodzącej korespondencji dotyczącej sprawy.</li>
<li>Klient stawia się osobiście przed organem, jeśli jest to wymagane. Usługodawca działa jako pełnomocnik wyłącznie w zakresie odrębnie udzielonego pełnomocnictwa.</li>
<li>Usługi dodatkowe, po uzgodnieniu z Klientem, obejmują tłumaczenie prawa jazdy i umówienie badania lekarskiego. Wynagrodzenie podstawowe nie obejmuje opłat urzędowych, kosztów badań i egzaminów, tłumaczeń, podróży, kuriera, odwołań ani skarg. Inne usługi wymagają odrębnego uzgodnienia.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider will provide advisory and administrative assistance with exchanging a foreign driving licence for a Polish licence, for one case. Initial eligibility verification covers residence in Poland for at least 6 months, evidence of residence and, where an examination is required, knowledge of a language accepted for that examination.</li>
<li>The standard service includes: (a) application preparation; (b) instructions tailored to the procedure in the Client’s city; (c) preparation of a power of attorney; (d) handling incoming correspondence concerning the case.</li>
<li>The Client must appear before the authority in person where required. The Service Provider acts as representative only within the scope of a separately granted power of attorney.</li>
<li>Optional services, subject to agreement with the Client, include driving licence translation and scheduling a medical examination. The standard fee excludes official fees, medical and examination costs, translations, travel, courier costs, appeals and complaints. Other services require separate agreement.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca działa z należytą starannością i informuje Klienta o istotnych czynnościach i korespondencji.</li>
<li>Klient przekazuje prawdziwe i kompletne informacje oraz wymagane dokumenty: aktualne prawo jazdy, tłumaczenie na język polski, zaświadczenie lekarskie, ważny paszport, ważną kartę pobytu, zdjęcie biometryczne oraz dowód pobytu w Polsce (np. umowę najmu lub zameldowanie), stosownie do wymagań sprawy. Klient współpracuje, informuje o zmianach i stawia się osobiście, gdy jest to wymagane.</li>
<li>Brak współpracy lub opóźnienie Klienta może wpłynąć na termin wykonania usługi.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider acts with due care and informs the Client of material steps and correspondence.</li>
<li>The Client provides truthful and complete information and required documents: current driving licence, Polish translation, medical certificate, valid passport, valid residence card, biometric photo and evidence of residence in Poland (e.g. tenancy agreement or address registration), as applicable to the case. The Client cooperates, reports changes and appears in person where required.</li>
<li>The Client’s delay or lack of cooperation may affect the timing of the service.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie za usługę podstawową wynosi {{base_fee_pl}} PLN brutto. Płatność następuje zgodnie z wystawioną fakturą, wybraną i uzgodnioną z Klientem metodą płatności.</li>
<li>Usługi dodatkowe: tłumaczenie aktualnego prawa jazdy (języki standardowe) – 249,00 PLN brutto; umówienie badania lekarskiego – 199,00 PLN brutto. Usługi te są realizowane wyłącznie po akceptacji przez Klienta ich zakresu i ceny. Cena tłumaczenia innych języków wymaga odrębnego uzgodnienia.</li>
<li>Opłaty urzędowe i pozostałe koszty wskazane w § 1 ust. 4 nie są wliczone w wynagrodzenie podstawowe. Klient ponosi je po uprzednim poinformowaniu o ich przewidywanej wysokości.</li>
<li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="5">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The standard service fee is PLN {{base_fee_en}} gross. Payment is made in accordance with the invoice, using the payment method selected and agreed with the Client.</li>
<li>Optional services: translation of the current driving licence (standard languages) – PLN 249.00 gross; scheduling a medical examination – PLN 199.00 gross. These services are performed only after the Client accepts their scope and price. Translation prices for other languages require separate agreement.</li>
<li>Official fees and other costs listed in § 1(4) are not included in the standard fee. The Client bears them after being informed of their expected amount.</li>
<li>The gross fee for the service is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="5">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługa ma charakter doradczy, organizacyjny i administracyjny. Usługodawca nie gwarantuje wydania polskiego prawa jazdy, pozytywnej decyzji ani określonego terminu rozpatrzenia sprawy.</li>
<li>Decyzję podejmuje właściwy organ administracji. Usługodawca nie odpowiada za decyzje lub opóźnienia organów ani za skutki nieprawdziwych, niekompletnych lub spóźnionych informacji lub dokumentów Klienta. Postanowienie to nie ogranicza odpowiedzialności, której nie można wyłączyć na mocy bezwzględnie obowiązujących przepisów.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The service is advisory, organizational and administrative. The Service Provider does not guarantee that a Polish driving licence will be issued, that the decision will be positive, or that the case will be decided within a particular time.</li>
<li>The competent public authority makes the decision. The Service Provider is not responsible for decisions or delays by authorities or for the consequences of false, incomplete or late information or documents from the Client. This clause does not limit liability that cannot be excluded under mandatory law.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa zostaje zawarta z chwilą kliknięcia przez Klienta przycisku „Akceptuję” w systemie elektronicznej akceptacji i obowiązuje do odbioru polskiego prawa jazdy lub, w razie jego niewydania, do zakończenia postępowania objętego Umową. Zakres nie obejmuje postępowania odwoławczego.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w innych przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane do tego czasu świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenckich i innych bezwzględnie obowiązujących przepisów. Nadpłata podlega zwrotowi, a należność za wykonane usługi pozostaje wymagalna.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement is concluded when the Client clicks “I agree” in the electronic acceptance system and continues until the Polish driving licence is collected or, if it is not issued, until the procedure covered by this Agreement concludes. Appeals are outside the agreed scope.</li>
<li>This Agreement may be ended by mutual agreement or in other cases provided by law. If it ends early, the parties will settle services performed up to that point in proportion to the work completed, subject to consumer rights and other mandatory law. Any overpayment will be refunded, and payment for services already performed remains due.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – Driving licence exchange</td></tr>
</tbody></table>
</div>
$tpl$);

INSERT INTO agreement_templates (service_id, name, service_name, html) VALUES ('5f008ac2-90ec-4eb8-823e-ba5a27154abc', 'Driving License - New service agreement', 'Driving License - New', $tpl$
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
  <strong>Uzyskanie prawa jazdy – pośrednictwo</strong><br>Miasto: {{city}}
</td><td>
  <strong>New driving licence – intermediation</strong><br>City: {{city}}
</td></tr>
<tr><td><h2>§ 1. Przedmiot i zakres usługi</h2>
<ol>
<li>Usługodawca świadczy usługę pośrednictwa oraz wsparcia doradczo-administracyjnego w procesie uzyskania po raz pierwszy polskiego prawa jazdy. Nie prowadzi szkolenia kierowców.</li>
<li>Usługa obejmuje: (a) przygotowanie wniosku o Profil Kandydata na Kierowcę (PKK) i wsparcie w jego uzyskaniu; (b) indywidualne instrukcje dla miasta Klienta; (c) przygotowanie pełnomocnictwa; (d) obsługę przychodzącej korespondencji w zakresie usługi; (e) skierowanie Klienta do niezależnego ośrodka szkolenia kierowców (OSK); (f) pomoc w umawianiu egzaminów państwowych.</li>
<li>Szkolenie teoretyczne i praktyczne, organizacja jazd, instruktorzy oraz dokumentacja szkolenia należą do OSK, z którym Klient zawiera odrębną umowę. Usługodawca nie jest stroną tej umowy. Dane OSK i warunki jego usługi zostaną przekazane przed zawarciem umowy szkoleniowej.</li>
<li>Weryfikacja obejmuje spełnienie warunków pobytu w Polsce, w tym co do zasady 185 dni, oraz dostępność odpowiedniego języka egzaminu. Klient dostarcza paszport, ważną kartę pobytu lub inne właściwe potwierdzenie statusu, orzeczenie lekarskie, zdjęcie biometryczne i wymagane dowody pobytu.</li>
<li>Szkolenie, badania lekarskie, opłaty egzaminacyjne i urzędowe, tłumaczenia oraz inne usługi osób trzecich nie są objęte wynagrodzeniem Usługodawcy.</li>
</ol></td><td><h2>§ 1. Subject and scope of the service</h2>
<ol>
<li>The Service Provider provides intermediation and advisory and administrative assistance in obtaining a Polish driving licence for the first time. It does not provide driver training.</li>
<li>The service includes: (a) preparation of the Driver Candidate Profile (PKK) application and assistance in obtaining it; (b) instructions tailored to the Client’s city; (c) preparation of a power of attorney; (d) handling incoming correspondence within the service scope; (e) referral to an independent driving school (OSK); (f) assistance with booking state examinations.</li>
<li>The driving school is responsible for theoretical and practical training, driving lessons, instructors and training records under a separate agreement with the Client. The Service Provider is not a party to that agreement. School details and service terms will be provided before the training agreement is concluded.</li>
<li>Verification covers residence requirements in Poland, generally 185 days, and availability of an appropriate examination language. The Client supplies a passport, valid residence card or other appropriate proof of status, medical certificate, biometric photo and required proof of residence.</li>
<li>Training, medical examinations, examination and official fees, translations and other third-party services are excluded from the Service Provider’s fee.</li>
</ol></td></tr>
<tr><td><h2>§ 2. Obowiązki Stron</h2>
<ol>
<li>Usługodawca wykonuje własne czynności z należytą starannością, informuje o wymaganiach i przekazuje Klientowi istotną korespondencję. Działa na podstawie pełnomocnictwa, gdy jest ono wymagane i dopuszczalne.</li>
<li>Klient przekazuje prawdziwe i aktualne dokumenty, współpracuje, osobiście uczestniczy w szkoleniu, badaniach i egzaminach oraz dokonuje wymaganych opłat.</li>
<li>OSK odpowiada za własne świadczenia na podstawie odrębnej umowy. Reklamacje dotyczące szkolenia Klient kieruje do OSK, a dotyczące pośrednictwa lub obsługi administracyjnej do Usługodawcy.</li>
</ol></td><td><h2>§ 2. Parties’ obligations</h2>
<ol>
<li>The Service Provider performs its own tasks with due care, informs the Client of requirements and forwards material correspondence. It acts under a power of attorney where required and permitted.</li>
<li>The Client provides truthful and current documents, cooperates, personally attends training, medical examinations and tests, and pays required fees.</li>
<li>The driving school is responsible for its own services under a separate agreement. The Client addresses training complaints to the school and intermediation or administrative complaints to the Service Provider.</li>
</ol></td></tr>
<tr><td><h2>§ 3. Wynagrodzenie i płatności</h2>
<ol>
<li>Wynagrodzenie Usługodawcy wynosi {{base_fee_pl}} PLN brutto (w tym VAT według właściwej stawki). Opcjonalne umówienie badania lekarskiego kosztuje 199 PLN brutto; nie obejmuje kosztu badania.</li>
<li>Płatność następuje zgodnie z fakturą lub odrębną informacją.</li>
<li>Cena szkolenia jest ustalana odrębnie przez OSK i płatna na jego rzecz. Koszty wskazane w § 1 ust. 5 Klient ponosi oddzielnie. Dodatkowe czynności wymagają uprzedniego uzgodnienia ceny i zakresu.</li>
<li>Wynagrodzenie brutto za usługę przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="5">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>
<ol>
<li>The Service Provider’s fee is PLN {{base_fee_en}} gross (including VAT at the applicable rate). Optional medical examination scheduling costs PLN 199 gross; the examination itself is excluded.</li>
<li>Payment is made according to the invoice or separate instructions.</li>
<li>Training fees are separately set by and payable to the driving school. The Client separately bears costs listed in § 1(5). Additional tasks require prior agreement on price and scope.</li>
<li>The gross fee for the service is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="5">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>
<tr><td><h2>§ 4. Brak gwarancji wyniku</h2>
<ol>
<li>Usługodawca nie gwarantuje uzyskania PKK, dostępności terminów, zdania egzaminów ani wydania prawa jazdy. Egzaminy przeprowadza właściwy WORD, a dokument wydaje właściwy organ.</li>
<li>Usługodawca nie odpowiada za niezależne działania OSK, WORD ani organów, z wyjątkiem odpowiedzialności wynikającej z własnych działań lub zaniechań albo obowiązujących przepisów. Nie ogranicza to praw konsumenta ani odpowiedzialności, której nie można wyłączyć.</li>
</ol></td><td><h2>§ 4. No guarantee of outcome</h2>
<ol>
<li>The Service Provider does not guarantee issuance of a PKK, appointment availability, passing examinations or issuance of a driving licence. The competent state examination centre (WORD) conducts tests and the competent authority issues the licence.</li>
<li>The Service Provider is not responsible for independent actions of the school, WORD or authorities, except for liability arising from its own acts or omissions or applicable law. This does not restrict consumer rights or liability that cannot be excluded.</li>
</ol></td></tr>
<tr><td><h2>§ 5. Czas trwania i zakończenie</h2>
<ol>
<li>Umowa obowiązuje od kliknięcia „Akceptuję” do wykonania uzgodnionych czynności administracyjnych, przekazania Klienta do OSK i pomocy w umówieniu egzaminów, o ile etap ten jest możliwy. W razie przeszkód Strony uzgadniają dalsze czynności; samo przekazanie do OSK nie kończy niewykonanych obowiązków Usługodawcy.</li>
<li>Umowa może zostać rozwiązana za porozumieniem Stron lub w przypadkach przewidzianych prawem. Przy wcześniejszym zakończeniu Strony rozliczą wykonane świadczenia proporcjonalnie do ich zakresu, z poszanowaniem praw konsumenta. Nadpłata podlega zwrotowi.</li>
</ol></td><td><h2>§ 5. Term and ending the service</h2>
<ol>
<li>This Agreement runs from clicking “I agree” until the agreed administrative tasks, referral to the school and examination booking assistance are completed, where that stage is possible. If obstacles arise, the parties agree on further steps; referral alone does not end outstanding obligations of the Service Provider.</li>
<li>This Agreement may be ended by mutual agreement or as provided by law. On early termination, the parties settle services in proportion to the work completed, subject to consumer rights. Any overpayment will be refunded.</li>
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
<tr class="footer-row"><td>FOREIGNERS.PL sp. z o.o.</td><td>Service agreement – New Driving Licence</td></tr>
</tbody></table>
</div>
$tpl$);
