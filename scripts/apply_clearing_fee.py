file_path = r"C:\Users\paul\.gemini\antigravity\scratch\atlastravelnewfromaistudio\src\app\hotels\[id]\page.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    c = f.read()

# 1. Update calculation of finalMemberPrice to include clearingFee
old_calc = """  // Dynamic Discount Voucher Calculation & Handlers
  const voucherDiscount = appliedVoucher ? appliedVoucher.discountAmount : 0;
  const finalMemberPrice = Math.max(0, totalWholesale - voucherDiscount);
  const combinedTotalSavings = totalSavings + voucherDiscount;"""

new_calc = """  // Dynamic Clearing Fee & Discount Voucher Calculation
  const clearingFee = currency === 'NOK' ? 59 : currency === 'USD' ? 5.00 : 4.90;
  const voucherDiscount = appliedVoucher ? appliedVoucher.discountAmount : 0;
  const finalMemberPrice = Math.max(0, totalWholesale + clearingFee - voucherDiscount);
  const combinedTotalSavings = Math.max(0, totalRetail - finalMemberPrice);"""

c = c.replace(old_calc.replace('\n', '\r\n'), new_calc.replace('\n', '\r\n'))
c = c.replace(old_calc, new_calc)

# 2. Add clearingFee line in the checkout breakdown box
old_markup_box = """                <div className="flex justify-between text-xs py-1">
                  <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <span>Atlas Bookinggebyr &amp; Påslag</span>
                  </span>
                  <span className="font-mono text-emerald-700 font-bold">0 kr (0.00% gebyr)</span>
                </div>"""

new_markup_box = """                <div className="flex justify-between text-xs py-1">
                  <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <span>{locale === 'no' ? 'Atlas Klubb-påslag' : 'Atlas Club Markup'}</span>
                  </span>
                  <span className="font-mono text-emerald-700 font-bold">0 kr (0.00%)</span>
                </div>
                <div className="flex justify-between text-xs py-1">
                  <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <span>{locale === 'no' ? 'Institusjonelt Oppgjørs- & API-gebyr' : 'Institutional Clearing & API Fee'}</span>
                  </span>
                  <span className="font-mono text-slate-900 font-bold">{formatPrice(clearingFee)}</span>
                </div>"""

c = c.replace(old_markup_box.replace('\n', '\r\n'), new_markup_box.replace('\n', '\r\n'))
c = c.replace(old_markup_box, new_markup_box)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(c)

print("Updated HotelDetailPage with flat clearing fee.")
