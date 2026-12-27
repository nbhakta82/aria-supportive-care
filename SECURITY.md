# Security and privacy

Version 0.1.0.

| | |
|---|---|
| Patient data | None. The pages ask for none |
| Stored data | The module stores nothing. The test site's question form keeps a reviewer's own answers and name in their browser until they send or delete them |
| Network | The module makes no requests of its own. Links open ARIA, Together, clinical tools and public guideline PDFs in new windows (`rel="noopener"`) |
| Text from documents | Escaped before display (`engine/text.js`); only `http` and `https` links are made |
| Pathway drawing | Inserted as markup; written by `scripts/pathway.mjs`, which escapes all text. Publish only drawings from this pipeline |
| The preview file | One HTML file with its script inline; opens from disk. It is not for a web server with a strict policy |
| Repository | Private: unpublished CPRs. Do not fork it, copy it to a public place or publish a website from it without the director |
| Contributor names | The CPR names its authors as it will be published; no personal contact details are stored |

## Checklist before ARIA production

- [ ] Routes behind ARIA's sign-in (`meta.requiresAuth`)
- [ ] Drawings reviewed before they are loaded, or built into the app
- [ ] `review` option left out
- [ ] Dependencies are ARIA's own versions
