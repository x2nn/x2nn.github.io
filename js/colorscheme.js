// colorscheme.js
let switchHandle = document.querySelector('#switch-color-scheme')
let themeIcon = document.querySelector('#theme-icon')
var html = document.documentElement

const switchMode = () => {
    let attr = html.getAttribute('color-mode')
    let colorMode = 'light'
    if (attr === 'light') {
        html.setAttribute('color-mode', 'dark')
        themeIcon.classList = 'iconfont icon-sun'
        colorMode = 'dark'
    } else {
        html.setAttribute('color-mode', 'light')
        themeIcon.classList = 'iconfont icon-moon'
        colorMode = 'light'
    }
    switchHandle.setAttribute('aria-pressed', String(colorMode === 'dark'))
    localStorage.setItem('color-mode', colorMode)
}

switchHandle.addEventListener('click', switchMode, false)

const darkMode = html.getAttribute('color-mode') === 'dark'
switchHandle.setAttribute('aria-pressed', String(darkMode))
themeIcon.className = darkMode ? 'iconfont icon-sun' : 'iconfont icon-moon'
