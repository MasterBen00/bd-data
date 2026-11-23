// Applies the saved theme and language before first paint (external file so the CSP can forbid inline scripts).
;(function () {
  try {
    var t = localStorage.getItem('bd-data-theme')
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t)
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches)
      document.documentElement.setAttribute('data-theme', 'light')
    var l = localStorage.getItem('bd-data-lang')
    if (l === 'bn') document.documentElement.setAttribute('lang', 'bn')
  } catch (e) {}
})()
