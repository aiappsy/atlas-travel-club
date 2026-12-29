import os

# 1. Update terms/page.tsx
terms_file = r"C:\Users\paul\.gemini\antigravity\scratch\atlastravelnewfromaistudio\src\app\terms\page.tsx"
with open(terms_file, "r", encoding="utf-8") as f:
    c = f.read()

# Replace Section 3 guarantee text
old_terms_guarantee = """              <strong>{locale === 'no' ? '30-dagers prisgaranti:' : '30-Day Rate Parity Guarantee:'}</strong>{' '}
              {locale === 'no'
                ? 'Dersom du innen 30 dager finner en lavere åpen offentlig pris for et identisk rom og vilkår på Expedia eller Booking.com som ATLAS ikke slår, refunderer vi 100% av din årlige medlemskontingent.'
                : 'If, within 30 days of joining, you find a lower publicly available retail rate for an identical room, dates, and cancellation terms on Expedia or Booking.com that ATLAS cannot beat at wholesale, ATLAS will refund 100% of your annual membership fee upon verification.'}"""

new_terms_guarantee = """              <strong>{locale === 'no' ? '100% Verdigaranti (knyttet til gjennomført reise):' : '100% Money-Back Value Guarantee (Requires Active Booking & Travel):'}</strong>{' '}
              {locale === 'no'
                ? 'Garantien er strengt knyttet til aktiv bestilling og fullført reise. Dersom dine verifiserte engros-besparelser sammenlignet med åpne kommersielle bestillingsportaler (enten på ditt første 2+ netters hotellopphold eller samlet gjennom året) ikke overstiger den årlige medlemskontingenten, refunderer ATLAS 100% av medlemskontingenten. Garantien krever faktisk gjennomført reise.'
                : 'The guarantee is strictly tied to completed travel through ATLAS. If the verified wholesale savings on completed bookings (either on the first 2+ night stay or cumulatively across the membership year) compared to major commercial retail booking portals do not exceed the annual membership fee, ATLAS refunds 100% of the membership fee. The guarantee cannot be claimed without booking and completing travel.'}"""

c = c.replace(old_terms_guarantee.replace('\n', '\r\n'), new_terms_guarantee.replace('\n', '\r\n'))
c = c.replace(old_terms_guarantee, new_terms_guarantee)

# Replace Section 4 to include flat clearing fee
old_terms_s4 = """              <strong>{locale === 'no' ? 'Leverandørnettverk:' : 'Fulfillment:'}</strong>{' '}
              {locale === 'no'
                ? 'Hotellbestillinger, villaer og flybilletter formidles gjennom direkte integrerte B2B Bedbanks, GDS-strømmer og partnernettverk (inkludert RateHawk, WebBeds og Amadeus).'
                : 'Hotel bookings, luxury villas, nomad colivings, and jet charters are fulfilled through integrated direct B2B Bedbanks, GDS feeds, and partner networks (including RateHawk, WebBeds, and Amadeus).'}"""

new_terms_s4 = """              <strong>{locale === 'no' ? 'Leverandørnettverk & Oppgjørsgebyr:' : 'Fulfillment & Institutional Clearing Fee:'}</strong>{' '}
              {locale === 'no'
                ? 'Hotellbestillinger og fly formidles gjennom direkte integrerte B2B Bedbanks og institusjonelle feeds med 0 kr i klubbpåslag. For å dekke transaksjons- og kortkostnader påløper et fast institusjonelt oppgjørs- og API-gebyr på 59 kr (€4.90 / $5.00) per fullført reservasjon.'
                : 'Hotel bookings and flights are fulfilled through integrated direct B2B Bedbanks and institutional networks at 0% club markup. To recover payment gateway and banking transaction costs, a flat institutional clearing and API dispatch fee of €4.90 (59 NOK / $5.00) applies per completed reservation.'}"""

c = c.replace(old_terms_s4.replace('\n', '\r\n'), new_terms_s4.replace('\n', '\r\n'))
c = c.replace(old_terms_s4, new_terms_s4)

with open(terms_file, "w", encoding="utf-8") as f:
    f.write(c)
print("Updated terms/page.tsx")


# 2. Update rate-parity-compliance/page.tsx
rpc_file = r"C:\Users\paul\.gemini\antigravity\scratch\atlastravelnewfromaistudio\src\app\legal\rate-parity-compliance\page.tsx"
with open(rpc_file, "r", encoding="utf-8") as f:
    rc = f.read()

rc = rc.replace('ATLAS VIP Platform Inc. ("ATLAS")', 'HARD ROCK CAPITAL LTD (trading as "ATLAS")')
rc = rc.replace('Expedia Group and Booking Holdings', 'major commercial booking portals and retail middlemen')

with open(rpc_file, "w", encoding="utf-8") as f:
    f.write(rc)
print("Updated rate-parity-compliance/page.tsx")


# 3. Update eu-norway-compliance/page.tsx
eunc_file = r"C:\Users\paul\.gemini\antigravity\scratch\atlastravelnewfromaistudio\src\app\legal\eu-norway-compliance\page.tsx"
with open(eunc_file, "r", encoding="utf-8") as f:
    ec = f.read()

ec = ec.replace('Online Travel Agencies (including Booking.com)', 'major commercial booking portals and retail middlemen')
ec = ec.replace('(Expedia, Hotels.com, Agoda)', '(major commercial retail booking portals)')

with open(eunc_file, "w", encoding="utf-8") as f:
    f.write(ec)
print("Updated eu-norway-compliance/page.tsx")


# 4. Update atlasprelaunch/src/components/ComplianceModal.tsx
cm_file = r"C:\Users\paul\.gemini\antigravity\scratch\atlasprelaunch\src\components\ComplianceModal.tsx"
with open(cm_file, "r", encoding="utf-8") as f:
    cc = f.read()

old_cm_perk = """                {isNorwegian
                  ? 'Medlemmer som benytter verdigarantien beholder sin utstedte Europeisk hotellopphold-kupong (verdi 4 500 kr) og alle opptjente poeng i Rewards Vault. Ingen gebyrer trekkes.'
                  : 'Members exeResort Allotment Networksing the guarantee retain their issued European Hotel Break voucher (€400 value) and all earned Rewards Vault points. Zero exit penalties apply.'}"""

new_cm_perk = """                {isNorwegian
                  ? 'Medlemmer som benytter verdigarantien beholder sin €50 reisekreditt og alle opptjente poeng i Rewards Vault. Ingen gebyrer trekkes.'
                  : 'Members exercising the guarantee retain their €50 travel credit and all earned Rewards Vault points. Zero exit penalties apply.'}"""

cc = cc.replace(old_cm_perk.replace('\n', '\r\n'), new_cm_perk.replace('\n', '\r\n'))
cc = cc.replace(old_cm_perk, new_cm_perk)

with open(cm_file, "w", encoding="utf-8") as f:
    f.write(cc)
print("Updated ComplianceModal.tsx")

print("All legal documents and policies patched successfully.")
