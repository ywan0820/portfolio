const track = document.querySelector('.track');
const stage = document.querySelector('.stage');
const projects = document.querySelector('.works');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.max(0, Math.min(1, value));
function update() {
  const progress = clamp(-track.getBoundingClientRect().top / Math.max(1, track.offsetHeight - stage.offsetHeight));
  const reveal = reduced.matches ? 1 : clamp((progress - .36) / .5);
  stage.style.setProperty('--p', progress);
  stage.style.setProperty('--intro', clamp(1 - progress * 3));
  stage.style.setProperty('--works', reveal);
  projects.inert = reveal < .45;
}
function jump() {
  if (!reduced.matches) scrollTo(0, document.documentElement.scrollHeight - innerHeight);
  else projects.scrollIntoView();
  update();
  projects.querySelector('a').focus({preventScroll:true});
}
function setup() {
  document.documentElement.classList.toggle('animated', !reduced.matches);
  update();
}
setup();
addEventListener('scroll', update, {passive:true});
addEventListener('resize', update);
reduced.addEventListener('change', setup);
document.querySelector('header a').addEventListener('click', event => {
  event.preventDefault();
  history.replaceState(null, '', '#projects');
  jump();
});
if (location.hash === '#projects') addEventListener('load', jump);
