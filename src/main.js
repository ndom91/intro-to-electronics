import './styles/tokens.css';
import './styles/components.css';
import './styles/widgets.css';
import './styles/responsive.css';

import { initGround } from './widgets/ground.js';
import { initProbe } from './widgets/probe.js';
import { initUnits } from './widgets/units.js';
import { initLed } from './widgets/led.js';
import { initPullup } from './widgets/pullup.js';
import { initDivider } from './widgets/divider.js';
import { initRinging } from './widgets/ringing.js';
import { initSpotter } from './widgets/spotter.js';
import { initDecoupling } from './widgets/decoupling.js';
import { initRc } from './widgets/rc.js';
import { initRegulator } from './widgets/regulator.js';
import { initBudget } from './widgets/budget.js';
import { initSag } from './widgets/sag.js';
import { initMosfet } from './widgets/mosfet.js';
import { initBjt } from './widgets/bjt.js';
import { initPwm } from './widgets/pwm.js';
import { initFlyback } from './widgets/flyback.js';
import { initBuck } from './widgets/buck.js';
import { initLevels } from './widgets/levels.js';
import { initPerfboard } from './widgets/perfboard.js';
import { initDatasheet } from './widgets/datasheet.js';
import { initDebug } from './widgets/debug.js';
import { initProgress } from './features/progress.js';
import { initControls } from './features/controls.js';
import { initNavigation } from './features/navigation.js';

// 1. Initialize widgets first so sliders/segments settle at default values.
initGround();
initProbe();
initUnits();
initLed();
initPullup();
initDivider();
initRinging();
initSpotter();
initDecoupling();
initRc();
initRegulator();
initBudget();
initSag();
initMosfet();
initBjt();
initPwm();
initFlyback();
initBuck();
initLevels();
initPerfboard();
initDatasheet();
initDebug();

// 2. Initialize self-check quizzes, hero circuit progress, Try/Reset glue, and nav.
initProgress();
initControls();
initNavigation();
