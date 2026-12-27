// The marks the documents use (as ARIA's Markdown does): **bold**, ^superscript^, [words](address). A bare web
// address, as in the references, also becomes a link.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = (text) => text.replace(/[&<>"']/g, (c) => ESCAPES[c])
const LINK = /\[((?:\*\*)?[^\]]+?(?:\*\*)?)\]\((https?:\/\/[^\s)]+)\)/g
const BARE = /(^|[\s(])(https?:\/\/[^\s<()]*[^\s<().,;])/g
const LINK_OR_BARE = new RegExp(`${LINK.source}|${BARE.source}`, 'g')
const anchor = (address, words) => `<a href="${address}" target="_blank" rel="noopener noreferrer">${words}<span class="visually-hidden"> (opens in a new window)</span></a>`

export function toHtml(text) {
  if (!text) return ''
  // One pass, so that the address inside a named link is not turned into a link of its own first
  return escape(String(text))
    .replace(LINK_OR_BARE, (_, words, address, before, bare) => (address ? anchor(address, words) : `${before}${anchor(bare, bare)}`))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\^([^^]+)\^/g, '<sup>$1</sup>')
    .replace(/\n/g, '<br>')
}

export const plainText = (text) => String(text || '').replace(LINK, '$1').replace(/\*\*|\^[^^]*\^/g, '')
