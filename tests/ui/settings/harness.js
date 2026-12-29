/** The settings dialog on the fake browser, with callbacks that note what was asked. */
import { settingsHarness } from 'pips-engine/testing/settings.js';
import { getLocale, setLocale } from '../../../src/i18n/index.js';
import { createSettings } from '../../../src/ui/settings/index.js';

export const { freshSave, solveSum, typeSum, setUp } = settingsHarness({ createSettings, getLocale, setLocale });
