import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";
import * as PopupMenu from "resource:///org/gnome/shell/ui/popupMenu.js";

import GObject from "gi://GObject";
import St from "gi://St";
import Gio from "gi://Gio";
import { gettext as _ } from "resource:///org/gnome/shell/extensions/extension.js";

import {
  resolveHourCycle,
  FormatSunTime,
  gmtOffset,
  validTimeZone,
} from "./timeFormat.js";

export const NightShiftIndicator = GObject.registerClass(
  class NightShiftIndicator extends PanelMenu.Button {
    constructor(settings, name, fileIcon, openPreferences) {
      super(0.0, name, false);
      this._settings = settings;
      this.add_style_class_name("night-shift-indicator");

      let icon = new St.Icon({
        gicon: fileIcon,
        style_class: "system-status-icon night-shift-icon",
      });

      this.add_child(icon);

      this._headerRow = new PopupMenu.PopupMenuItem("Timezone", {
        reactive: false,
        can_focus: false,
        activate: false,
      });

      this._sunrise = new PopupMenu.PopupImageMenuItem(
        "Initializing...",
        "daytime-sunrise-symbolic",
        { reactive: false, can_focus: false, activate: false },
      );

      this._sunset = new PopupMenu.PopupImageMenuItem(
        "Initializing...",
        "daytime-sunset-symbolic",
        { reactive: false, can_focus: false, activate: false },
      );

      // this._headerRow.add_style_class_name("night-shift-header");
      // this._sunrise.add_style_class_name("night-shift-time");
      // this._sunset.add_style_class_name("night-shift-time");
      this.menu.addMenuItem(this._headerRow);

      // Sunrise
      this.menu.addMenuItem(this._sunrise);

      // sunset
      this.menu.addMenuItem(this._sunset);
      // Horizontal separator line
      this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
      this.menu.addAction(_("Preferences"), () => openPreferences());

      this.initialize();
    }

    initialize() {
      this._settings.bind(
        "show-indicator",
        this,
        "visible",
        Gio.SettingsBindFlags.DEFAULT,
      );

      // GNOME's own 12h/24h clock setting, used when time-format is "system".
      // Created first: _showTimes() below reads it.
      this._interfaceSettings = new Gio.Settings({
        schema_id: "org.gnome.desktop.interface",
      });

      this._clockFormatId = this._interfaceSettings.connect(
        "changed::clock-format",
        () => this._showTimes(),
      );

      // Runs once
      this._showTimes();

      // Dynamically update
      this._updateTimesId = this._settings.connect(
        "changed::times",
        (set, key) => this._showTimes(),
      );

      this._updateTzid = this._settings.connect("changed::tzid", (set, key) =>
        this._showTimes(),
      );

      this._timeFormat = this._settings.connect("changed::time-format", () => {
        this._showTimes();
      });
    }

    get header() {
      return this._headerRow;
    }

    get sunrise() {
      return this._sunrise;
    }

    get sunset() {
      return this._sunset;
    }

    destroy() {
      if (this._clockFormatId) {
        this._interfaceSettings.disconnect(this._clockFormatId);
        this._clockFormatId = null;
        this._interfaceSettings = null;
      }

      if (this._timeFormat) {
        this._settings.disconnect(this._timeFormat);
        this._timeFormat = null;
      }

      if (this._updateTzid) {
        this._settings.disconnect(this._updateTzid);
        this._updateTzid = null;
      }

      if (this._updateTimesId) {
        this._settings.disconnect(this._updateTimesId);
        this._updateTimesId = null;
      }

      super.destroy();
    }

    _showTimes() {
      const formatter = new FormatSunTime(
        resolveHourCycle(
          this._settings.get_string("time-format"),
          this._interfaceSettings.get_string("clock-format"),
        ),
      );
      const [sunrise, sunset] = this._settings
        .get_value("times")
        .recursiveUnpack();
      const tzid = this._settings.get_string("tzid");

      // formatSunTime returns null for the schema default ("sunrise",
      // "sunset"), which is saved until the first fetch
      this.sunrise.label.text =
        formatter.formatSunTime(sunrise, tzid) ?? "Loading data...";

      this.sunset.label.text =
        formatter.formatSunTime(sunset, tzid) ?? "Loading data...";

      // The location's UTC offset, not its zone name: geoclue can place you
      // just over a border (Detroit -> Windsor, "America/Toronto") where the
      // name changes but the offset doesn't. Worked out at sunrise, so it
      // follows daylight saving time.
      const zone = validTimeZone(tzid);
      const at = new Date(sunrise);
      this.header.label.text =
        zone && !Number.isNaN(at.getTime()) ? gmtOffset(at, zone) : "Timezone";
    }
  },
);
