import Gio from "gi://Gio";
import GLib from "gi://GLib";

Gio._promisify(Gio.Subprocess.prototype, "communicate_utf8_async");

const PROGRAM = "gnome-night-shift";

// Where the program is: on PATH, or in ~/.local/bin, where pipx puts it.
// The preferences window is started by GNOME, whose PATH often leaves out
// ~/.local/bin, so look there too.
function findProgram() {
  const onPath = GLib.find_program_in_path(PROGRAM);
  if (onPath) return onPath;
  const local = GLib.build_filenamev([
    GLib.get_home_dir(),
    ".local",
    "bin",
    PROGRAM,
  ]);
  return GLib.file_test(local, GLib.FileTest.IS_EXECUTABLE) ? local : null;
}

// The installed version ("2.2.1"), or null if it isn't installed.
// Throws if it's installed but doesn't run.
export async function installedVersion() {
  const path = findProgram();
  if (!path) return null;

  const proc = Gio.Subprocess.new(
    [path, "--version"],
    Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE,
  );
  const [stdout, stderr] = await proc.communicate_utf8_async(null, null);
  if (!proc.get_successful())
    throw new Error(stderr.trim() || `exited with ${proc.get_exit_status()}`);

  // "gnome-night-shift 2.2.1" → "2.2.1"
  return stdout.trim().split(/\s+/).pop();
}
