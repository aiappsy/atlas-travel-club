# ATLAS Travel Club — System Rules & Operational Standards

> **PRIMARY DIRECTIVES & LEGAL IDENTITY**:
> 1. **Operating Entity**: **HARD ROCK CAPITAL LTD** (UK Company #16833237, 71-75 Shelton Street, Covent Garden, London, WC2H 9JQ, United Kingdom).
> 2. **Founder & Managing Director**: **Pål Juritzen** (`paljuritzen@gmail.com`, `+47 40059493`).
> 3. **Business Objective**: Flawless, verified credibility to drive signups, delight members with authentic wholesale rates (0 kr markup), and rebate 100% of commissions as Rewards Vault points.
> 4. **Membership Model**: Private annual subscription travel club (€110 / 1 290 NOK per year). Never use "Costco" in member-facing copy or audio scripts.
> 5. **Core Model**: 0 kr Retail Markup on wholesale net hotels, flights, and cars. 100% Commission Rebate on luxury cruises and resorts.
> 6. 5. **100% Money-Back Value Guarantee (Requires Active Booking & Travel)**: The guarantee is strictly tied to completed travel. A member must actually book and travel through ATLAS. If the verified wholesale savings on their completed bookings do not exceed their annual membership fee, ATLAS refunds 100% of their dues. Inactive members who do not book travel cannot claim the guarantee.
> 7. **Strict Points Liquidity Guard**: Points earned from travel bookings are `🟡 Pending (In Escrow)` until partner commissions physically clear in our bank account (30–60 days). Only cleared points can be redeemed.
> 8. **FORBIDDEN**: NEVER use "Atlas Global AS" or "ATLAS VIP Platform Inc." under any circumstances.
> 9. **FORBIDDEN TRADEMARKS**: NEVER mention "Connex", "Holiday Plus", "Awardit", or specific unpartnered resort/hotel brand names anywhere in code, copy, or customer comms.

---

## 1. Navigation Flow (Zero External Redirects from Search)
* In `LiveHotelSearch.tsx`, clicking ANY hotel card, image, title, or OTA rate card (Booking.com, Expedia, Hotels.com, Agoda) **MUST ALWAYS open the Audit Modal (`setAuditingHotel(hotel)`)**.
* Never redirect the user off-site from the search feed. All external comparisons occur ONLY inside the Audit Modal.
* Clicking "Lock In Wholesale Rate" must remain 100% inside ATLAS to complete the booking.

## 2. Direct OTA Verification Links
Inside `GoogleMarketAuditModal.tsx`, clicking an OTA button must link directly to that brand's official website:
* **Expedia** ➔ `https://www.expedia.com/Hotel-Search?destination=...`
* **Hotels.com** ➔ `https://www.hotels.com/Hotel-Search?destination=...`
* **Agoda** ➔ `https://www.agoda.com/en-us/search?text=...`
* **Booking.com** ➔ `https://www.booking.com/searchresults.html?ss=...`
* **Kayak** ➔ `https://www.kayak.com/hotels/...`
* **Google Hotels** ➔ Only when user specifically clicks "Google Hotels".
* **NEVER** route Expedia, Hotels.com, or Agoda to Google Travel or any third party.

## 3. Query Sanitization
* Never duplicate city names in search queries (e.g. `"The Plaza Hotel New York New York"` is forbidden; use `"The Plaza Hotel, New York"`).
* Never append OTA brand names (e.g. `"Expedia"`, `"Hotels.com"`) to hotel search queries.

## 4. Pricing Integrity & Math Invariants
* Landmark hotels (The Plaza, St. Regis, Burj Al Arab, Ritz Paris) must have authentic baseline rates (\$1,600–\$2,100/nt) reflecting live Booking.com prices.
* ATLAS Wholesale rate must ALWAYS remain **28% to 42% below** public retail.
* Member savings and taxes must ALWAYS be positive. Negative figures are strictly prohibited.

## 5. Scope Containment & Zero Unsolicited "Refactoring"
* Modify only the exact files and lines requested.
* Never "refactor", "optimize", or change working components without explicit request.
* If an external API is down or quota-exhausted, notify the user immediately. Never invent silent workarounds.

## 6. Verification Protocol Before Declaring Done
* Run `npx tsc --noEmit` with 0 errors.
* Run end-to-end tests and show exact URLs and prices as proof before declaring completion.

## 7. Dual Remote Git Synchronization
* Always push commits to both `origin` (atlastravelnewfromaistudio) and `atlas-repo` (atlas-travel-club).
