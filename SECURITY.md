# Security and privacy

Version 0.2.1.

| | |
|---|---|
| Patient data | None. The pages ask for none |
| Stored data | The module stores nothing. The test site's question form keeps a reviewer's own answers, name and role in their browser until they delete them ("Delete my answers"); sending does not remove them |
| Network | The module makes no requests of its own. Links open ARIA, Together, clinical tools and public guideline PDFs in new windows (`rel="noopener"`). The test site's question form (not part of the module) sends a reviewer's answers, only when they press Send, through a small service on Cloudflare to a private inbox only the director can read |
| Text from documents | Escaped before display (`engine/text.js`); only `http` and `https` links are made |
| Pathway drawing | Inserted as markup; written by `scripts/pathway.mjs`, which escapes all text. Publish only drawings from this pipeline |
| The preview file | One HTML file with its script inline; opens from disk. It is not for a web server with a strict policy |
| Repository | Public, with its website, by the director's decision (27 December 2026): it holds unpublished drafts and the CPR PDFs, not the CPR Word files; the one Word file it holds is the list for the team that a program writes (`docs/Missing-from-the-drawings.docx`, the director's decision of 29 December 2026). Add no other confidential document without the director |
| Who can change the live version | Everybody through a pull request with green checks; force-push and deletion of `main` are blocked for all. Nickhill may also commit straight to `main` (29 December 2026). The limit: an AI agent working through his account could too, though the rules forbid it |
| Contributor names | The CPR names its authors as it will be published; no personal contact details are stored |

## Checklist before ARIA production

- [ ] Routes behind ARIA's sign-in (`meta.requiresAuth`)
- [ ] Drawings reviewed before they are loaded, or built into the app
- [ ] `review` option left out
- [ ] Dependencies are ARIA's own versions
