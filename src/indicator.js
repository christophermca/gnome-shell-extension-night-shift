import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";
import * as PopupMenu from "resource:///org/gnome/shell/ui/popupMenu.js";

import Clutter from "gi://Clutter";
import GObject from "gi://GObject";
import St from "gi://St";
import Gio from "gi://Gio";
import { gettext as _ } from "resource:///org/gnome/shell/extensions/extension.js";

import { resolveHourCycle, FormatSunTime } from "./timeFormat/timeFormat.js";

// A menu row of columns: an optional icon, the location's column, a thin
// divider line, then the local column. Every row gets the same column
// classes, so the columns line up like a table.
function columnsRow(iconName, styleClass) {
  const item = new PopupMenu.PopupBaseMenuItem({
    reactive: false,
    can_focus: false,
    activate: false,
    style_class: `night-shift-row ${styleClass}`,
  });

  // Every row has an icon (the heading's too), so the columns start at
  // the same place on every row. A row without an icon name gets an
  // invisible one of the same size.
  const icon = new St.Icon({
    icon_name: iconName ?? "daytime-sunrise-symbolic",
    style_class: "popup-menu-icon night-shift-row-icon",
    opacity: iconName ? 255 : 0,
  });

  const location = columnLabel("night-shift-column");
  const divider = new St.Widget({
    style_class: "night-shift-column-divider",
    y_expand: true, // full height of the row
  });
  const local = columnLabel("night-shift-column night-shift-local");

  item.add_child(icon);
  item.add_child(location);
  item.add_child(divider);
  item.add_child(local);
  return { item, location, divider, local };
}

// A column's label: text starts at the left edge of the column
function columnLabel(styleClass) {
  return new St.Label({
    style_class: styleClass,
    x_align: Clutter.ActorAlign.START,
    y_align: Clutter.ActorAlign.CENTER,
  });
}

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

      // One column (the location's time) when its UTC offset is the same
      // as this computer's; a second column (local time) when it differs.
      this._header = columnsRow("find-location-symbolic", "night-shift-header");
      this._sunrise = columnsRow(
        "daytime-sunrise-symbolic",
        "night-shift-time",
      );
      this._sunset = columnsRow("daytime-sunset-symbolic", "night-shift-time");

      this.menu.addMenuItem(this._header.item);
      this.menu.addMenuItem(this._sunrise.item);
      this.menu.addMenuItem(this._sunset.item);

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

    // Handles Displaying time(s) in the format selected by the user [timeFormat].
    // This will also handle displaying multiple timezones if your system
    // timezone differs from the selected location.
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

      // null for the schema default ("sunrise", "sunset"), saved until the
      // first fetch
      const sunriseObject = formatter.sunTimeParts(sunrise, tzid);
      const sunsetObject = formatter.sunTimeParts(sunset, tzid);

      if (sunriseObject === null || sunsetObject === null) {
        this._header.location.text = _("Timezone");
        this._sunrise.location.text = _("Loading data...");
        this._sunset.location.text = _("Loading data...");
        this._showLocalColumn(false);
        return;
      }

      // Two columns when this computer's offset differs from the location's.
      // Offsets, not zone names: geoclue can place you just over a border
      // (Detroit -> Windsor, "America/Toronto"), where the name changes but
      // the offset, and so the time, doesn't.
      const twoColumns =
        sunriseObject.local !== null || sunsetObject.local !== null;

      this._header.location.text = sunriseObject.offset || _("Timezone");
      this._header.local.text = `${_("Local")} ${sunriseObject.localOffset}`;

      this._sunrise.location.text = sunriseObject.time;
      this._sunset.location.text = sunsetObject.time;
      this._sunrise.local.text = [
        sunriseObject.local ?? sunriseObject.time,
        sunriseObject.days,
      ]
        .filter(Boolean)
        .join(" ");
      this._sunset.local.text = [
        sunsetObject.local ?? sunsetObject.time,
        sunsetObject.days,
      ]
        .filter(Boolean)
        .join(" ");

      this._showLocalColumn(twoColumns);
    }

    // The divider and the local column only show when they're needed
    _showLocalColumn(visible) {
      for (const row of [this._header, this._sunrise, this._sunset]) {
        row.divider.visible = visible;
        row.local.visible = visible;
      }
    }
  },
);
