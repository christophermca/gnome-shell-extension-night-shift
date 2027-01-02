import Adw from "gi://Adw";

import {
  ExtensionPreferences,
  gettext,
} from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

import {
  locationGroup,
  statusGroup,
  generalGroup,
  aboutGroup,
} from "./preferences/index.js";

export default class NightShiftPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    window._settings = this.getSettings();
    window.set_default_size(710, 660);
    window.title = `${gettext("Preferences")}`;

    const page = new Adw.PreferencesPage({
      title: gettext("General"),
      icon_name: "dialog-information-symbolic",
    });

    page.add(generalGroup(window._settings));
    page.add(locationGroup(window._settings));
    page.add(statusGroup());
    page.add(aboutGroup(this));

    window.add(page);
  }
}
