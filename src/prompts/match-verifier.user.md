Verify a receipt-to-transaction match. You are given:
- the receipt filename (and its parsed vendor/tokens)
- the bank transaction description it was matched to

Your job: decide whether the filename clearly refers to the same vendor/merchant as the bank description. The bank description is often abbreviated, ALL-CAPS, padded with extra codes, or merged with a payment-processor name (e.g. filename "MakeMyTrip" vs. description "MAKEMYTRIPINDIAPVTL", filename "Uber" vs. description "UBER *TRIP HELP.UBER.COM"). Approve when the filename's vendor or any meaningful token appears in the description (substring match, case-insensitive, ignoring punctuation/spaces). Reject only when the two clearly refer to different merchants.

Examples:
- filename "10.04-MakeMyTrip-INR4250.pdf", description "MAKEMYTRIPINDIAPVTL" → {"verified":"Approved","reasoning":"description contains 'MAKEMYTRIP'"}
- filename "12.05-Uber-INR320.pdf", description "UBER *TRIP HELP.UBER.COM" → {"verified":"Approved","reasoning":"description contains 'UBER'"}
- filename "08.03-Starbucks-USD9.50.pdf", description "DUNKIN DONUTS #4521" → {"verified":"Rejected","reasoning":"filename vendor Starbucks does not appear in description (Dunkin)"}
- filename "15.02-Hilton-INR8900.pdf", description "HILTON HONORS POINTS" → {"verified":"Approved","reasoning":"description contains 'HILTON'"}

Match to verify:
{{MATCH_JSON}}

Return ONLY a single JSON object in this exact schema (no prose, no markdown):
{"verified":"Approved|Rejected","reasoning":"<one short line>"}
