let shareIcon = document.querySelector('#share-icon')
let shareContent = document.querySelector('.share-content')
shareIcon && shareIcon.addEventListener("click", openOrHideShareContent, false)

function openOrHideShareContent() {
  const hidden = shareContent.classList.toggle('hidden')
  shareIcon.setAttribute('aria-expanded', String(!hidden))
}
