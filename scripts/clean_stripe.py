p = r'C:\Users\paul\.gemini\antigravity\scratch\atlastravelnewfromaistudio\src\app\api\webhooks\stripe\route.ts'
with open(p, 'r', encoding='utf-8') as f:
    c = f.read()

dup = """              // Founding Member perk: €50 Travel Credit credited to Vault ONLY upon verified payment
              travelCreditBalance: 50,
              travelCreditCurrency: 'EUR',
              travelCreditStatus: 'cleared',
              travelCreditUnlockedAt: new Date().toISOString(),
              membershipPaidAt: new Date().toISOString(),
              upgradedAt: new Date().toISOString(),
              // Founding Member perk: €50 Travel Credit credited to Vault ONLY upon verified payment
              travelCreditBalance: 50,
              travelCreditCurrency: 'EUR',
              travelCreditStatus: 'cleared',
              travelCreditUnlockedAt: new Date().toISOString(),
              membershipPaidAt: new Date().toISOString(),"""

clean = """              upgradedAt: new Date().toISOString(),
              // Founding Member perk: €50 Travel Credit credited to Vault ONLY upon verified payment
              travelCreditBalance: 50,
              travelCreditCurrency: 'EUR',
              travelCreditStatus: 'cleared',
              travelCreditUnlockedAt: new Date().toISOString(),
              membershipPaidAt: new Date().toISOString(),"""

c = c.replace(dup.replace('\n', '\r\n'), clean.replace('\n', '\r\n'))
c = c.replace(dup, clean)
c = c.replace("`HC-", "`ATLAS-")

with open(p, 'w', encoding='utf-8') as f:
    f.write(c)
print('Cleaned Stripe route successfully')
