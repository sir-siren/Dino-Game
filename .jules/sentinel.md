## 2024-05-30 - Added Content Security Policy (CSP)
**Vulnerability:** The application was missing a Content-Security-Policy header in index.html, which is a key defense-in-depth mechanism against Cross-Site Scripting (XSS) and other code injection attacks.
**Learning:** Even static/client-side only React applications need CSP to mitigate risks from compromised dependencies or unexpected injection vectors.
**Prevention:** Always include a strict CSP by default in the HTML template of Vite/React projects.
