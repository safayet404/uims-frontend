// App-styled replacement for window.confirm: `if (!await ask(message, options)) return`.
// ConfirmDialog (mounted once in app.vue) shows the request and resolves the promise.
//   options: { title, confirmLabel, danger }  (texts are translated by the dialog)
export const useConfirm = () => {
  const request = useState('confirm-request', () => null)

  const ask = (message, options = {}) => new Promise((resolve) => {
    request.value?.resolve(false)   // a dialog still open counts as cancelled
    request.value = { message, ...options, resolve }
  })

  const answer = (ok) => {
    const r = request.value
    request.value = null
    r?.resolve(ok)
  }

  return { request, ask, answer }
}
