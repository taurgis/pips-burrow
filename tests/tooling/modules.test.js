/** Every module of docs/architecture.md section 2 exists and keeps its interface. */
import { moduleRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

const MODULES = {
  'shared/hill.js': ['readLevel', 'crewOf', 'familyOf'],
  'shared/layout.js': ['layoutOf'],
  'shared/campaign.js': ['LEVELS_PER_PART', 'PARTS', 'partOf', 'placeOf', 'levelAt', 'isOpen', 'nextLevel', 'otherLevel'],
  'shared/guests.js': ['GUESTS'],
  'core/push.js': ['pushed', 'whyNot', 'pushes', 'keyOf'],
  'core/homes.js': ['isRight', 'rightHomes', 'isWon'],
  'core/rules.js': ['start', 'peek', 'act', 'pushed', 'whyNot', 'pushes', 'keyOf', 'isRight', 'rightHomes', 'isWon'],
  'core/lamps.js': ['litHomes', 'lampChanges', 'peekLamps'],
  'core/solver.js': ['createStudy'],
  'core/session.js': ['createSession'],
  'core/help.js': ['nextHelp'],
  'core/feats.js': ['FEATS', 'createVisit', 'earn'],
  'levels/index.js': ['LEVELS'],
  'render/engine/Engine.js': ['createEngine'],
  'render/travel/index.js': ['planPush', 'planBack', 'leanOf', 'restOf'],
  'render/travel/body.js': ['ballsOf'],
  'render/figures/index.js': ['createAnimals', 'createMarks'],
  'render/places/index.js': ['placeFor'],
  'render/guests/index.js': ['createGuest', 'guestSteps'],
  'render/pip/Pip.js': ['createPip', 'pipSteps'],
  'render/scene/BoardScene.js': ['createBoard'],
  'render/stage/StageView.js': ['createStage'],
  'input/HoldInput.js': ['createHoldInput'],
  'ui/play/index.js': ['createPlayUi'],
  'ui/play/coach.js': ['createCoach'],
  'ui/home/index.js': ['createHome'],
  'ui/settings/index.js': ['createSettings'],
  'audio/index.js': ['createAudio'],
};

moduleRules({ repo, modules: MODULES, functions: false });
