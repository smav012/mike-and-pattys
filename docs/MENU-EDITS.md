# Menu edits — review pass, 2026-12-04

Seena's notes on the print menus, triaged. Sorted by **who can answer**, not by
menu, because most notes repeat across locations and all of them land on the
same place: the masters in the Figma file "Menus" (`docs/MENUS.md`). Change a
master once and every menu follows.

Status: **pending Justin's agreement.** Nothing below has been changed yet.

---

## 0. The thing the notes assume, which isn't true yet

The notes ask for consistency across "screens, online ordering, 3rd party
menus, A frames". Those do **not** share a source today:

| Surface | Source of truth |
|---|---|
| Print menus, screens, A-frames | Figma masters |
| mikeandpattys.com menu page | **Square** — `site/data/menu.json` is regenerated from the live Square menu nightly |
| Online ordering | **Square** |
| Toast (High Street Place) | **Toast** — its own list, `site/data/toast-hsp.txt` |
| Third-party apps | Each platform's own dashboard |

So every copy decision below has to be applied in **at least two places**:
Figma *and* Square. Changing a Figma master does not change what a customer
reads when ordering online, and changing Square does not change the printed
menu. HSP is a third, because it is on Toast rather than Square.

Worth deciding now whether that is acceptable, or whether Square should become
the single source that Figma reads from. The second is real work; the first is
a standing cost paid every time copy changes.

---

## 1. Needs Justin — blocking, cannot be done without an answer

1. **"Add bacon" vs "Add even more bacon".** One wording, every item, every
   menu, every location. Seena's note flags Grilled Crack as the odd one out.
   Worth asking whether the variant is deliberate — "even more bacon" reads as
   a joke that only works on an item already full of bacon. If it is
   deliberate, it is a rule ("even more" only where bacon is already in the
   build), not an inconsistency, and should be written down as one.
2. **Rib eye spelling.** Three spellings in play. **Square already says
   "rib eye"** (two words) in both Hot Box items — Steak Bomb and Philly
   Cheesesteak. Cheapest answer is to match Square, which makes the printed
   menu agree with the live ordering copy and needs no Square edit. If Justin
   prefers "ribeye", it is a change in both places.
3. **Vermont butter on the cinnamon roll / cookie.** Seena has not seen VT
   butter in the commissary. **Square's own description does not mention it** —
   Milk Bread Cinnamon Roll reads "Cinnamon brown sugar and cream cheese
   frosting". So the Figma copy is claiming an ingredient the live menu does
   not. Kitchen question: is it used? If not, drop it from Figma.
4. **Hot Box wrap: offer "make it a sub +2"?** M&P menus offer it, Hot Box's
   wrap does not, and the bread is there. Business call, not a copy fix.
5. **Pastries on both the front and back of the FHB and HSP menus.** Decide
   which side owns them, then delete the other.
6. **"No more seasonal cookies/muffins" on the FHB back menu** — confirm these
   are discontinued rather than just out of season, then remove.

## 2. Already answered — evidence in hand, no meeting needed

1. **Does Bay sell bottled water? Yes.** Square lists Bottled Water at all five
   ordering locations, Bay Village included. It is missing from the Bay print
   menu, so this is an omission to fix, not a question. **Check the Bay price
   before setting it** — the note assumes 2.50 from the Lex menu, and the
   synced data does not carry prices.
2. **Rib eye** — see above, Square has already picked a spelling.
3. **Cinnamon roll description** — Square's version is written and has no
   Vermont butter in it.
4. **Caesar wrap price has trailing zeros.** Not a decision: `docs/MENUS.md`
   already sets the house rule — prices use the short form, `2.5` and `11.5`,
   never `2.50`. The Caesar wrap simply breaks an existing rule. Fix it.

## 3. Mechanical once decided — master edits, every menu follows

1. **Pastry descriptions** (Bay, Bow, FHB, HSP, JMP). Lex has them, so the copy
   exists. If the other menus lack them, those instances are detached or
   predate the copy; relinking to the master is the fix, not retyping.
2. **Asterisk on "(add egg)"**, to match the other egg items. One pass over the
   masters.
3. **Descriptions under Soda Can and San Pellegrino**, shaped like the milk
   line. **Square has no description for either** (both are bare names), so
   this copy has to be written fresh rather than copied across — and then
   added to Square too, where today they are nameless items in a list.
   Needed before drafting: the exact milk line from Figma, to match its shape
   and length.

## 4. Scope note

"All menus" in these notes means: JMP, BAY, HSP, BOW, LEX, FHB print menus,
the register screens, the A-frames, and the Hot Box print menu. Per
`docs/MENUS.md` the A-frames list sandos only, so the drinks and pastry notes
do not touch them.
