// Held upright, a phone gets the taller cut of the assembly film, with larger text.
const film = document.querySelector('#assembly-film video');
if (matchMedia('(max-width: 600px) and (orientation: portrait)').matches) {
  film.classList.add('portrait');
  film.poster = 'media/assembly-phone-cover.jpg';
  film.src = 'media/o3Chords-Assembly-Phone.mp4';
}
