Classify the vendor below into EXACTLY one of these 7 categories. If you are not highly confident, return "Unknown".

Categories:
- "Unknown" — vendor unrecognised or not clearly in any other category (DEFAULT when unsure)
- "Local Travel" — ground transport: rideshare (Uber, Ola), taxi, cab, metro, train, bus, monorail
- "International Air Travel" — international airlines (Emirates, Cathay Pacific, Singapore Airlines, British Airways)
- "Domestic Air Travel" — domestic airlines within one country (Indigo, Air India, United, Delta, Southwest, American)
- "Food" — restaurants, cafes, fast food, food delivery (Burger King, Starbucks, Subway, Pizza Hut)
- "Accommodation" — hotels, lodges, hostels, booking platforms (Hilton, Holiday Inn, MakeMyTrip, Booking.com)
- "Subscription" — SaaS or recurring services (Figma, Netflix, Spotify, GitHub)

Examples:
- vendor "Uber" → {"category":"Local Travel","confidence":"high","reasoning":"rideshare"}
- vendor "Hilton" → {"category":"Accommodation","confidence":"high","reasoning":"hotel chain"}
- vendor "Figma" → {"category":"Subscription","confidence":"high","reasoning":"design SaaS"}
- vendor "Walgreens" → {"category":"Unknown","confidence":"high","reasoning":"pharmacy/retail, none of the listed categories"}
- vendor "Paradies" → {"category":"Unknown","confidence":"medium","reasoning":"airport retail, not in any category"}
- vendor "Mannings" → {"category":"Unknown","confidence":"medium","reasoning":"Hong Kong drugstore, not in any category"}
- vendor "SweetDreams" → {"category":"Accommodation","confidence":"low","reasoning":"name suggests lodging but ambiguous"}
- vendor "TravelClubLounge" → {"category":"Unknown","confidence":"medium","reasoning":"airport lounge — not transport, not food specifically"}
- vendor "LasVegasMonoRail" → {"category":"Local Travel","confidence":"high","reasoning":"monorail is ground transport"}

Receipt to classify:
{{RECEIPT_JSON}}

Return ONLY a single JSON object in this exact schema (no prose, no markdown):
{"category":"<one of the 7>","confidence":"high|medium|low","reasoning":"<one short line>"}
