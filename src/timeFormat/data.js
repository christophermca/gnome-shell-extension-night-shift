import Adw from "gi://Adw";
import Gtk from "gi://Gtk";

/*
 * Time format
 *
 * Sets how sunrise and sunset are shown in the indicator menu. Each
 * entry is [setting value, label]; keeping them together means the
 * order of the values and the labels can't drift apart.
 */
const timeFormatLabels = Gtk.StringList.new(
  timeFormats.map(([, label]) => label),
);

// How each choice is drawn in the dropdown: the label, a dimmed
// description underneath, and the description again as a tooltip.
const timeFormatList = new Gtk.SignalListItemFactory();
timeFormatList.connect("setup", (_factory, listItem) => {
  const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
  box.append(new Gtk.Label({ xalign: 0 }));
  box.append(
    new Gtk.Label({ xalign: 0, css_classes: ["dim-label", "caption"] }),
  );
  listItem.set_child(box);
});

timeFormatList.connect("bind", (_factory, listItem) => {
  const [, label, description] = timeFormats[listItem.get_position()];
  const box = listItem.get_child();
  box.get_first_child().set_label(label);
  box.get_last_child().set_label(description);
});

displayTimeFormat.set_list_factory(timeFormatList);

export { timeFormatLabels};
