# Issue 13 — q supplemental data

`data.json` is an additive module for the integrated app’s existing `PRO.subjects[].cards` and `quiz` shape. It adds only supplemental practice items; it does not replace the app’s existing data. `compare` entries use the app’s existing compare-table concept (the integrated app represents rows as `{subj,left,right,rule,trap}`; this package retains additional provenance fields, which an importer can discard when mapping).

## Evidence and boundaries

- Political constitutional rules cite the Republic of Korea Constitution by article and the official Korean Law Information Center URL (`https://www.law.go.kr/법령/대한민국헌법`). The article references are provided for verification; no textbook page/passage or school exam prompt is claimed.
- The English items are explicitly **AI-authored supplementary grammar practice**, not textbook quotations or confirmed Lesson 3/4 passage content. Examples are original short sentences. The requested textbook pages and exact lesson text were not available to this subtask; none are reconstructed.
- Existing app code already has card 🚩 bookmarks, automatic wrong-answer bookmarking, bookmark aggregation, and wrong-only retry (`src/js/03-study.js`, `src/js/05-tools.js`). This contribution does not duplicate those features.
- Political card notes use constitutional clauses. Broader textbook classifications and jurisdictional details are intentionally not expanded where exact prescribed wording could vary.

## Run tests

```sh
python3 validate.py
```

The validator checks JSON syntax, required fields, unique IDs, supported quiz shapes/answer indexes, all item source labels, article references for constitutional items, and that English items carry the AI-authored/non-textbook caveat. It also checks counts and key trap contrasts. No external network access is required.
