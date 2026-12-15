-- Migration 59: Replace the fixed TRC consultation-credit wording with an
-- itemized base fee / discount / final fee breakdown.

UPDATE agreement_templates
SET service_name = 'TRC Takeover'
WHERE service_id = 'b1f4e2a0-0000-4000-8000-000000000002'
  AND service_name IS NULL;

UPDATE agreement_templates
SET html = replace(
  replace(
    html,
    $oldpl$<li>W przypadku pakietu TRC Takeover od wynagrodzenia brutto w wysokości {{total_fee_pl}} PLN odlicza się pełną wartość konsultacji, tj. 349,00 PLN, obejmującą 249,00 PLN faktycznie zapłacone przez Klienta oraz 100,00 PLN rabatu udzielonego z uwagi na udział dwóch klientów w konsultacji. Do zapłaty pozostaje {{balance_due_pl}} PLN brutto, w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>$oldpl$,
    $newpl$<li>Wynagrodzenie brutto za wybrany pakiet przedstawia się następująco:</li>
</ol>{{fee_breakdown_pl}}<ol start="6">
<li>Kwotę końcową {{final_fee_pl}} PLN brutto należy uiścić w ratach:</li>
</ol>{{installments_pl}}</td><td><h2>§ 3. Fee and payment</h2>$newpl$
  ),
  $olden$<li>For the TRC Takeover package, the full standard consultation fee of PLN 349.00 is deducted from the gross fee of PLN {{total_fee_en}}, comprising PLN 249.00 actually paid by the Client and a PLN 100.00 discount granted because two clients participated in the consultation. The outstanding gross amount of PLN {{balance_due_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>$olden$,
  $newen$<li>The gross fee for the selected package is as follows:</li>
</ol>{{fee_breakdown_en}}<ol start="6">
<li>The final gross amount of PLN {{final_fee_en}} is payable in installments:</li>
</ol>{{installments_en}}</td></tr>$newen$
), updated_at = now()
WHERE service_id = 'b1f4e2a0-0000-4000-8000-000000000002';
