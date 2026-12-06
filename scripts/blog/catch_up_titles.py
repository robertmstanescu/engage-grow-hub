"""Search titles capped at 41 characters (buildPageTitle adds ' | The Magic Coffin' and clips at 60)."""
T = {
 1: "Layoff by email: a last-working-day note",
 2: "Dutch flex-work law: temp pay from 2026",
 3: "California SB 947 and SB 951: AI firing",
 4: "Under 35% of staff report good wellness",
 5: "Portugal parental leave 2027: 100% pay",
 6: "China's AI jobs plan: notice before cuts",
 7: "Booking.com return to office ruling",
 8: "Texas AI law TRAIGA: new AG, layoffs",
 9: "AI and boards: only 6% talk about trust",
 10: "Change fatigue: Gartner's risk for 2027",
 11: "Sweden's gender pay gap: 4.4% unexplained",
 12: "AI layoffs: 28% of US job cuts, November",
 13: "NYC AI enforcement: no algorithm defence",
 14: "Mobley v. Workday: who owns AI hiring?",
 15: "Salary history ruled pay discrimination",
 16: "Hong Kong workers and AI: PwC survey",
 17: "Burnout: half of managers did nothing",
 18: "Spain election: what PP-Vox could change",
}
for k, v in T.items():
    print(k, len(v), v)
