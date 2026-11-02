# FWFS Story Lab — Source-Preservation Audit (2026-11-02)

**Scope:** This report compares the saved reading pack against GitHub files on the repository default branch. It does *not* certify plot-to-prose continuity, the emotional progression of scenes, or completeness of unfinished story beats.

## Verification results

| Published board episodes | Original source checked | Comparison | Result |
| --- | --- | --- | --- |
| EP01–EP06 | `data/stories/e01_all_seven_parts_continuous_reader_v1.json` | Exact string equality for every block matched by source ID | **946/946 identical**; 0 missing IDs; 0 duplicate IDs; 0 modified block texts |
| EP08 | `data/stories/fwfs_e02_integrated_reader_data_20261026.json` | Exact string equality for the 15 saved scene HTML strings | **15/15 identical** |
| EP12 | 12 individual Markdown manuscripts named in the reading pack | Exact string equality, including whitespace, for the 12 `rawText` values | **12/12 identical** |

### Source identity

- E01 seven-part source blob SHA: `0917528cf32cff08b8ce36cb8394557047b09aeb`
- Saved reading pack blob SHA: `2036bde8d21f3b0ab45f5836022518d7338e3618`
- E02 integrated dinner source blob SHA: `4849bd82eb05922bee98b204d8d29400c6c75f6a`

The comparison proves **saved-source text preservation** in the reading pack, **not** visual/HTML fidelity in the new scene reader. Text formatting may be simplified in the UI.

## Numbering and ordering caution

The original seven-part E01 manuscript has been **recut into new EP01–EP06**. The strings are unchanged, but their overall presentation order differs from the source archive: seven source-index order regressions were detected when traversing the recut pack. They are not proof of seven continuity mistakes; each reordered section requires context review before publishing the sequence as final.

**New EP06** includes 275 copied text blocks across seven editorial sections. Its plot contains transitional beats labeled `EXISTING_PLUS_PROPOSED_BRIDGE` and a final beat labeled `PROPOSED_ONLY`; those plot notes must **not** be represented as finished prose.

The director board moves the `06.07` post-visit Tuesday evening beat out of EP06 planning, whereas the 946-block reading pack was independently copied from the existing original source. Its episode boundary and continuity still need a direct editor review. Do not assume an approved replacement scene exists.

EP08 Scene 01 was previously reconstructed from approved beats because its original nine-line wording was unavailable. The exact HTML-match claim compares the **saved reconstructed version** to its current copy, not to any unrecovered source.

## Written-versus-planned availability

- Source-backed written episodes in the recut: **EP01–EP06, EP08, EP12**.
- No finished-prose pack entries for **EP07, EP09–EP11, EP13–EP15**.
- Plot-only episodes should show **PLOT ONLY** and never be presented as written chapters.

## What this audit cannot establish

1. Whether all proposed director plot beats have corresponding approved prose.
2. Whether events and knowledge states are chronologically consistent across the recut.
3. Whether a requested emotional escalation was delivered to the director's intended standard.
4. Whether every previous draft was explicitly accepted or rejected.
5. Whether older separately saved reader manuscripts outside the selected source pack are the correct canonical version.

## Rules for all subsequent revisions

1. Reading UI draws only from source-backed prose, never silently from a director outline.
2. Preserve original manuscript verbatim; do not rewrite text while reorganizing.
3. Separate **copied prose**, **proposed bridge**, **missing scene**, and **continuity conflict**.
4. Publish a source-text change log and a plot-to-prose coverage check before declaring an episode complete.
5. Keep obsolete drafts out of public navigation until a canonical decision exists; retain files and Git history rather than irreversibly deleting possible original evidence.

**Current audit status:** Text-preservation **PASS** for the checked source sets; episode continuity, plot coverage and prose fidelity **NOT YET VERIFIED**.
