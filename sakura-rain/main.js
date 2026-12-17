import { SakuraRain } from 'sakura-rain'

new SakuraRain({ count: 200, wind: 0.5 })

const badge = document.getElementById('badge')
document.getElementById('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText('npm install sakura-rain')
  badge.textContent = 'Copied!'
  setTimeout(() => (badge.textContent = 'Copy'), 1500)
})
