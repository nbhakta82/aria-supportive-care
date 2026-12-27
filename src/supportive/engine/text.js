// The marks the documents use (as ARIA's Markdown does): **bold**, ^superscript^, [words](address). A bare web
// address, as in the references, also becomes a link.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = (text) => text.replace(/[&<>"']/g, (c) => ESCAPES[c])
const LINK = /\[((?:\*\*)?[^\]]+?(?:\*\*)?)\]\((https?:\/\/[^\s)]+)\)/g
const BARE = /(^|[\s(])(https?:\/\/[^\s<()]*[^\s<().,;])/g
const anchor = (address, words) => `<a href="${address}" target="_blank" rel="noopener noreferrer">${words}<span class="visually-hidden"> (opens in a new window)</span></a>`

export function toHtml(text) {
  if (!text) return ''
  return escape(String(text))
    .replace(BARE, (_, before, address) => `${before}${anchor(address, address)}`)
    .replace(LINK, (_, words, address) => anchor(address, words))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\^([^^]+)\^/g, '<sup>$1</sup>')
    .replace(/\n/g, '<br>')
}

export const plainText = (text) => String(text || '').replace(LINK, '$1').replace(/\*\*|\^[^^]*\^/g, '')
