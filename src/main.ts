import './style.css';
import { Game } from './ui';
import { createInitialState } from './logic';
import { rngFromUrl } from './rng';
import { loadGame } from './save';

const rng = rngFromUrl(window.location.search);
const loaded = loadGame(window.localStorage);
const state = loaded.state ?? createInitialState(rng);
const message =
  loaded.status === 'corrupt'
    ? 'Your save was damaged. A backup copy was kept and a new game was started.'
    : undefined;

new Game(document.getElementById('app')!, state, window.localStorage, rng, message);
