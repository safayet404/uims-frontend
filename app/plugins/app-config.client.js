// Before the first render: which institution this browser works with
// (a link may name it: /login?institution=green-valley), and what the API
// says about it (name, type, demo roles)
export default defineNuxtPlugin(async () => {
  const { setCode, load, useUserInstitution } = useInstitution()

  const fromLink = new URLSearchParams(window.location.search).get('institution')
  const user = JSON.parse(localStorage.getItem('unicore_user') || 'null')

  // Signed in: the user's own institution, whatever a link says
  if (user?.institution) setCode(user.institution.slug)
  else if (fromLink) setCode(fromLink)

  await load()
  if (user) useUserInstitution(user)
})
